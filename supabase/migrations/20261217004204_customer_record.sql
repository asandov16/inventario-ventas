-- Customer record (RF-CLI-01/02, Stage 4 plan PR 5): the customer list and one customer's facts.
-- Facts only (plan D3): purchases, cash vs. installments, what they buy, balance and how many
-- installments were paid on time. No score, no costs: the Vendedor sees the same record.

-- One row per customer with their purchase totals and balance, for Historial → Clientes.
create view public.v_customers_list
with (security_invoker = true) as
with purchases as (
    select
        s.customer_id,
        count(*)::integer as purchases,
        sum(s.total)::integer as total_bought,
        max(s.client_created_at) as last_purchase_at
    from public.sales as s
    where s.voided_at is null
    group by s.customer_id
)

select
    c.id,
    c.business_id,
    c.name,
    c.phone_e164,
    c.whatsapp_opt_in,
    st.last_purchase_at,
    coalesce(st.purchases, 0) as purchases,
    coalesce(st.total_bought, 0) as total_bought,
    coalesce(b.balance, 0) as balance,
    coalesce(b.overdue_amount, 0) as overdue_amount
from public.customers as c
left join purchases as st on c.id = st.customer_id
left join public.v_customer_balances as b on c.id = b.customer_id;

grant select on public.v_customers_list to authenticated;

-- An installment counts as paid on time when, by the end of its due date (business time zone),
-- the sale's payments had reached what was owed up to it (the same rule as v_installment_status).
-- Only installments already due or already paid count.
create function public.get_customer_detail(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_business_id uuid;
    v_timezone text;
    v_today date;
    v_customer jsonb;
begin
    perform private.require_permission('sales.read');
    v_business_id := private.current_business_id();

    select private.customer_json(c.id) into v_customer
    from public.customers as c
    where c.id = p_id and c.business_id = v_business_id;
    if v_customer is null then
        perform private.raise_business_error('customer_not_found');
    end if;

    select b.timezone into v_timezone from public.businesses as b where b.id = v_business_id;
    v_today := private.business_today(v_business_id);

    return jsonb_build_object(
        'status', 'ok',
        'customer', v_customer,
        'stats', (
            select jsonb_build_object(
                'purchases', count(*),
                'cash_count', count(*) filter (where s.type = 'cash'),
                'installments_count', count(*) filter (where s.type = 'installments'),
                'total_bought', coalesce(sum(s.total), 0),
                'first_purchase_at', min(s.client_created_at),
                'last_purchase_at', max(s.client_created_at)
            )
            from public.sales as s
            where s.customer_id = p_id and s.voided_at is null
        ),
        'top_products', coalesce((
            select jsonb_agg(
                jsonb_build_object('product_id', t.product_id, 'name', t.name, 'qty', t.qty)
                order by t.qty desc, t.last_at desc
            )
            from (
                select
                    si.product_id,
                    p.name,
                    sum(si.qty)::integer as qty,
                    max(s.client_created_at) as last_at
                from public.sale_items as si
                inner join public.sales as s on si.sale_id = s.id
                inner join public.products as p on si.product_id = p.id
                where s.customer_id = p_id and s.voided_at is null
                group by si.product_id, p.name
                order by qty desc, last_at desc
                limit 3
            ) as t
        ), '[]'::jsonb),
        'recent_sales', coalesce((
            select jsonb_agg(
                jsonb_build_object(
                    'id', r.sale_id,
                    'folio', r.folio,
                    'type', r.type,
                    'source', r.source,
                    'total', r.total,
                    'balance', r.balance,
                    'status', r.status,
                    'client_created_at', r.client_created_at
                )
                order by r.client_created_at desc, r.folio desc
            )
            from (
                select
                    a.sale_id,
                    a.folio,
                    a.type,
                    a.source,
                    a.total,
                    a.balance,
                    a.status,
                    a.client_created_at
                from public.v_sale_accounts as a
                where a.customer_id = p_id
                order by a.client_created_at desc, a.folio desc
                limit 5
            ) as r
        ), '[]'::jsonb),
        'on_time', (
            select jsonb_build_object(
                'paid_on_time', count(*) filter (where d.on_time),
                'counted', count(*)
            )
            from (
                select
                    coalesce((
                        select sum(p.amount)
                        from public.payments as p
                        where
                            p.sale_id = st.sale_id
                            and (p.client_created_at at time zone v_timezone)::date <= st.due_date
                    ), 0) >= st.cum_due as on_time
                from public.v_installment_status as st
                inner join public.sales as s on st.sale_id = s.id
                where
                    s.customer_id = p_id
                    and st.status <> 'voided'
                    and (st.status = 'paid' or st.due_date < v_today)
            ) as d
        )
    );
end;
$$;

revoke execute on function public.get_customer_detail(uuid) from public, anon;
grant execute on function public.get_customer_detail(uuid) to authenticated;
