-- Inicio as the dashboard (ADR-046, F11-T07): get_analytics accepts 1, 7 or 30 days
-- and adds the previous period, sales by hour for "Hoy", payment and sale counts and
-- units per category. Every earlier field is kept, so older app versions keep working.
create or replace function public.get_analytics(p_days integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_business_id uuid;
    v_timezone text;
    v_now_local timestamp;
    v_today date;
    v_from date;
    v_previous_from date;
    v_previous_to date;
    v_can_profit boolean;
begin
    perform private.require_permission('dashboard.read');
    if p_days is null or p_days not in (1, 7, 30) then
        perform private.raise_business_error('invalid_period', jsonb_build_object('days', p_days));
    end if;
    v_business_id := private.current_business_id();
    select b.timezone into v_timezone from public.businesses as b where b.id = v_business_id;
    v_now_local := now() at time zone v_timezone;
    v_today := v_now_local::date;
    v_from := v_today - (p_days - 1);
    -- The same number of days just before; for "Hoy", yesterday up to this local time.
    v_previous_to := v_from - 1;
    v_previous_from := v_from - p_days;
    v_can_profit := private.has_permission('analytics.profit');

    return (
        -- App sales only (carried-over balances are not sales of the period), with their local time.
        with app_sales as (
            select
                s.id,
                s.type,
                s.total,
                s.client_created_at at time zone v_timezone as local_at
            from public.sales as s
            where s.business_id = v_business_id and s.voided_at is null and s.source = 'app'
        ),

        period_sales as (
            select
                a.id,
                a.type,
                a.total,
                a.local_at,
                a.local_at::date as sale_date
            from app_sales as a
            where a.local_at::date between v_from and v_today
        ),

        previous_sales as (
            select a.total
            from app_sales as a
            where
                a.local_at::date between v_previous_from and v_previous_to
                and (p_days <> 1 or a.local_at::time <= v_now_local::time)
        ),

        period_payments as (
            -- Money really received in the period; carried-over payments excluded.
            select p.amount
            from public.payments as p
            inner join public.sales as s on p.sale_id = s.id
            where
                p.business_id = v_business_id and s.voided_at is null and p.kind <> 'legacy'
                and private.local_date(v_business_id, p.client_created_at) between v_from and v_today
        ),

        lines as (
            select
                si.product_id,
                si.product_name,
                si.qty,
                si.unit_price,
                sic.unit_cost
            from period_sales as ps
            inner join public.sale_items as si on ps.id = si.sale_id
            left join public.sale_item_costs as sic on si.id = sic.sale_item_id
        ),

        totals as (
            select
                coalesce(sum(ps.total), 0)::bigint as sold,
                count(*)::integer as sales_count
            from period_sales as ps
        ),

        profit as (
            select coalesce(sum(l.qty::bigint * (l.unit_price - coalesce(l.unit_cost, 0))), 0) as amount
            from lines as l
        )

        select jsonb_build_object(
            'status', 'ok',
            'days', p_days,
            'sold', t.sold,
            'sales_count', t.sales_count,
            'sold_previous', (select coalesce(sum(pv.total), 0)::bigint from previous_sales as pv),
            'sales_count_previous', (select count(*)::integer from previous_sales),
            'average_sale', case when t.sales_count > 0 then t.sold / t.sales_count else 0 end,
            'collected', (select coalesce(sum(pp.amount), 0) from period_payments as pp),
            'payments_count', (select count(*)::integer from period_payments),
            'gross_profit', case when v_can_profit then pr.amount end,
            'margin_pct', case when v_can_profit and t.sold > 0 then round(pr.amount * 100.0 / t.sold, 1) end,
            'daily', (
                select jsonb_agg(
                    jsonb_build_object(
                        'date', d.day::date,
                        'cash', coalesce((
                            select sum(ps.total) from period_sales as ps
                            where ps.sale_date = d.day::date and ps.type = 'cash'
                        ), 0),
                        'installments', coalesce((
                            select sum(ps.total) from period_sales as ps
                            where ps.sale_date = d.day::date and ps.type = 'installments'
                        ), 0)
                    )
                    order by d.day
                )
                from generate_series(v_from, v_today, interval '1 day') as d (day)
            ),
            -- "Hoy" only: one point per hour, from midnight to the current hour.
            'hourly', case when p_days = 1 then (
                select jsonb_agg(
                    jsonb_build_object(
                        'hour', h.hour,
                        'sold', coalesce((
                            select sum(ps.total) from period_sales as ps
                            where extract(hour from ps.local_at) = h.hour
                        ), 0)
                    )
                    order by h.hour
                )
                from generate_series(0, extract(hour from v_now_local)::integer) as h (hour)
            ) end,
            'mix', jsonb_build_object(
                'cash', (select coalesce(sum(ps.total), 0) from period_sales as ps where ps.type = 'cash'),
                'installments', (
                    select coalesce(sum(ps.total), 0) from period_sales as ps where ps.type = 'installments'
                ),
                'cash_count', (select count(*)::integer from period_sales as ps where ps.type = 'cash'),
                'installments_count', (
                    select count(*)::integer from period_sales as ps where ps.type = 'installments'
                )
            ),
            'top_products', coalesce((
                select jsonb_agg(tp order by tp.qty desc, tp.name)
                from (
                    select
                        l.product_id,
                        l.product_name as name,
                        sum(l.qty)::integer as qty,
                        sum(l.qty * l.unit_price)::integer as amount
                    from lines as l
                    group by l.product_id, l.product_name
                    order by qty desc, name
                    limit 5
                ) as tp
            ), '[]'::jsonb),
            'by_category', coalesce((
                select jsonb_agg(bc order by bc.amount desc, bc.category)
                from (
                    select
                        c.id as category_id,
                        c.name as category,
                        c.prefix,
                        sum(l.qty)::integer as units,
                        sum(l.qty * l.unit_price)::integer as amount
                    from lines as l
                    inner join public.products as p on l.product_id = p.id
                    inner join public.categories as c on p.category_id = c.id
                    group by c.id, c.name, c.prefix
                ) as bc
            ), '[]'::jsonb)
        )
        from totals as t
        cross join profit as pr
    );
end;
$$;

revoke execute on function public.get_analytics(integer) from public, anon;
grant execute on function public.get_analytics(integer) to authenticated;
