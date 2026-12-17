-- Inicio as the dashboard: get_analytics for 1, 7 and 30 days (ADR-046, F11-T07).
-- Every check compares the numbers before and after the sales this test adds, so it
-- does not depend on what the seed sold.
begin;
select plan(20);

select
    (select id from public.products where code = 'BIS-001') as earrings_id,
    (select id from public.products where code = 'PER-005') as splash_id,
    (select id from public.products where code = 'BIS-004') as rings_id,
    (select id from public.payment_methods where name = 'SINPE Móvil') as sinpe_id \gset

select tests.authenticate_as('vendedor@test.local');
select public.create_customer('Cliente Tablero Prueba', '12309911') -> 'customer' ->> 'id' as customer_id \gset

select public.get_analytics(1) as before_1 \gset
select public.get_analytics(7) as before_7 \gset
select public.get_analytics(30) as before_30 \gset

-- Today: one cash sale of 2 earrings (13 000).
select public.register_sale(
    gen_random_uuid(), :'customer_id', 'cash',
    jsonb_build_array(jsonb_build_object('product_id', :'earrings_id', 'qty', 2)),
    :'sinpe_id', 13000
) ->> 'status' as today_status \gset

-- Today: a cash sale that is then voided (counts for nothing). Every sale here has its
-- own total, so none is taken for a repeat of the one before (RN-18).
select public.register_sale(
    gen_random_uuid(), :'customer_id', 'cash',
    jsonb_build_array(jsonb_build_object('product_id', :'rings_id', 'qty', 1)),
    :'sinpe_id', 7900
) -> 'sale' ->> 'id' as voided_sale \gset

-- Yesterday at this same moment: inside "Hoy"'s comparison (up to the same hour).
select public.register_sale(
    gen_random_uuid(), :'customer_id', 'cash',
    jsonb_build_array(jsonb_build_object('product_id', :'splash_id', 'qty', 1)),
    :'sinpe_id', 9500, p_client_created_at => now() - interval '1 day'
) ->> 'status' as yesterday_status \gset

-- Yesterday at 23:59:59 local: later than now, so outside "Hoy"'s comparison.
select public.register_sale(
    gen_random_uuid(), :'customer_id', 'cash',
    jsonb_build_array(jsonb_build_object('product_id', :'earrings_id', 'qty', 1)),
    :'sinpe_id', 6500,
    p_client_created_at => (
        ((now() at time zone 'America/Costa_Rica')::date - 1)::timestamp + interval '23:59:59'
    ) at time zone 'America/Costa_Rica'
) ->> 'status' as late_status \gset

-- Ten days ago: inside the 30 days and in the 7 days' previous period.
select public.register_sale(
    gen_random_uuid(), :'customer_id', 'cash',
    jsonb_build_array(jsonb_build_object('product_id', :'splash_id', 'qty', 2)),
    :'sinpe_id', 19000, p_client_created_at => now() - interval '10 days'
) ->> 'status' as old_status \gset

select tests.clear_authentication();
select tests.authenticate_as('admin@test.local');
select public.void_sale(:'voided_sale', 'Prueba del tablero') ->> 'status' as void_status \gset
select tests.clear_authentication();

select is(
    array[:'today_status', :'yesterday_status', :'late_status', :'old_status', :'void_status'],
    array['ok', 'ok', 'ok', 'ok', 'ok'],
    'setup: the sales and the void were saved'
);

-- As the Vendedor.
select tests.authenticate_as('vendedor@test.local');
select public.get_analytics(1) as after_1 \gset
select public.get_analytics(7) as after_7 \gset
select public.get_analytics(30) as after_30 \gset

-- Hoy.
select is(
    (:'after_1'::jsonb ->> 'sold')::int - (:'before_1'::jsonb ->> 'sold')::int,
    13000, 'Hoy adds today''s sale and not the voided one'
);
select is(
    (:'after_1'::jsonb ->> 'sales_count')::int - (:'before_1'::jsonb ->> 'sales_count')::int,
    1, 'Hoy counts one more sale'
);
select is(
    (:'after_1'::jsonb ->> 'sold_previous')::int - (:'before_1'::jsonb ->> 'sold_previous')::int,
    9500, 'Hoy compares with yesterday only up to the same hour'
);
select is(
    jsonb_array_length(:'after_1'::jsonb -> 'hourly'),
    extract(hour from now() at time zone 'America/Costa_Rica')::int + 1,
    'Hoy has one point per hour from midnight to now'
);
select is(
    (select sum((h ->> 'sold')::int)::int from jsonb_array_elements(:'after_1'::jsonb -> 'hourly') as h),
    (:'after_1'::jsonb ->> 'sold')::int,
    'the hours add up to what was sold today'
);
select is(
    (:'after_1'::jsonb -> 'mix' ->> 'cash_count')::int - (:'before_1'::jsonb -> 'mix' ->> 'cash_count')::int,
    1, 'the cash sales count goes up by one'
);
select is(
    (:'after_1'::jsonb ->> 'payments_count')::int - (:'before_1'::jsonb ->> 'payments_count')::int,
    1, 'the cash sale''s payment is counted; the voided one is not'
);
select ok(
    exists (
        select 1 from jsonb_array_elements(:'after_1'::jsonb -> 'by_category') as c
        where c ->> 'prefix' = 'BIS' and (c ->> 'units')::int >= 2 and c ? 'category_id'
    ),
    'categories carry their prefix, id and units'
);
select ok(:'after_1'::jsonb -> 'gross_profit' = 'null'::jsonb, 'the Vendedor gets no profit');
select ok((:'after_1'::jsonb ->> 'average_sale')::int > 0, 'the Vendedor gets the average sale');

-- 7 days: yesterday's two sales count; the one ten days ago is the previous period.
select is(
    (:'after_7'::jsonb ->> 'sold')::int - (:'before_7'::jsonb ->> 'sold')::int,
    13000 + 9500 + 6500, '7 days adds today and yesterday'
);
select is(
    (:'after_7'::jsonb ->> 'sold_previous')::int - (:'before_7'::jsonb ->> 'sold_previous')::int,
    19000, 'the sale ten days ago is in the 7 days before'
);
select ok(:'after_7'::jsonb -> 'hourly' = 'null'::jsonb, 'only Hoy has hours');
select is(jsonb_array_length(:'after_7'::jsonb -> 'daily'), 7, '7 days keeps one point per day');

-- 30 days: all four kept sales.
select is(
    (:'after_30'::jsonb ->> 'sold')::int - (:'before_30'::jsonb ->> 'sold')::int,
    13000 + 9500 + 6500 + 19000, '30 days adds all the sales that were not voided'
);
select is(
    (:'after_30'::jsonb ->> 'sold_previous')::int - (:'before_30'::jsonb ->> 'sold_previous')::int,
    0, 'nothing new in the 30 days before'
);

select throws_ok(
    $$select public.get_analytics(2)$$, 'P0001', 'invalid_period', 'only 1, 7 or 30 days'
);

-- As the Administrador: profit and margin for Hoy.
select tests.clear_authentication();
select tests.authenticate_as('admin@test.local');
select public.get_analytics(1) as admin_1 \gset
select ok((:'admin_1'::jsonb ->> 'gross_profit')::int > 0, 'the Administrador sees today''s profit');
select ok((:'admin_1'::jsonb ->> 'margin_pct')::numeric > 0, 'and the margin');

select * from finish();
rollback;
