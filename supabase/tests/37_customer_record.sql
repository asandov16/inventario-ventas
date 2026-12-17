-- Customer record: v_customers_list and get_customer_detail (RF-CLI-01/02, Stage 4 plan PR 5).
begin;
select plan(20);

-- Another business with its own customer, created as the database owner.
select private.create_business('Otro Negocio') as other_business \gset
insert into public.customers (business_id, name, phone_e164)
values (:'other_business', 'Cliente Ajeno', '+50612309902')
returning id as foreign_customer \gset

select
    (select id from public.products where code = 'BIS-001') as earrings_id,
    (select id from public.products where code = 'PER-003') as citrus_id,
    (select id from public.products where code = 'PER-004') as vanilla_id,
    (select id from public.payment_methods where name = 'SINPE Móvil' and business_id <> :'other_business') as sinpe_id \gset

select tests.authenticate_as('vendedor@test.local');

select public.create_customer('Cliente Ficha Prueba', '12309901') -> 'customer' ->> 'id' as customer_id \gset

-- Cash today: 2 earrings (13 000).
select public.register_sale(
    gen_random_uuid(), :'customer_id', 'cash',
    jsonb_build_array(jsonb_build_object('product_id', :'earrings_id', 'qty', 2)),
    :'sinpe_id', 13000
) ->> 'status' as cash_status \gset

-- Installments 100 days ago: 22 000 over 3 months, so all three installments are already due.
select public.register_sale(
    gen_random_uuid(), :'customer_id', 'installments',
    jsonb_build_array(jsonb_build_object('product_id', :'citrus_id', 'qty', 1)),
    null, 22000, p_months => 3, p_client_created_at => now() - interval '100 days'
) -> 'sale' ->> 'id' as plan_sale \gset

select amount as i1_amount, due_date as i1_due
from public.v_installment_status where sale_id = :'plan_sale' and number = 1 \gset
select amount as i2_amount, due_date as i2_due
from public.v_installment_status where sale_id = :'plan_sale' and number = 2 \gset
select amount as i3_amount
from public.v_installment_status where sale_id = :'plan_sale' and number = 3 \gset

-- Installment 1 paid the day before it was due; installment 2 paid 5 days late; 3 unpaid.
select public.register_payment(
    gen_random_uuid(), :'plan_sale', :i1_amount, :'sinpe_id',
    p_client_created_at => (:'i1_due'::date - 1)::timestamp at time zone 'America/Costa_Rica' + interval '12 hours'
) ->> 'status' as p1_status \gset
select public.register_payment(
    gen_random_uuid(), :'plan_sale', :i2_amount, :'sinpe_id',
    -- Same amount as the first payment minutes ago: confirm it is not a duplicate (RN-18).
    p_confirm_duplicate => true,
    p_client_created_at => (:'i2_due'::date + 5)::timestamp at time zone 'America/Costa_Rica' + interval '12 hours'
) ->> 'status' as p2_status \gset

-- A sale that is later voided counts for nothing.
select public.register_sale(
    gen_random_uuid(), :'customer_id', 'cash',
    jsonb_build_array(jsonb_build_object('product_id', :'vanilla_id', 'qty', 1)),
    :'sinpe_id', 31000
) -> 'sale' ->> 'id' as voided_sale \gset
select tests.clear_authentication();
select tests.authenticate_as('admin@test.local');
select public.void_sale(:'voided_sale', 'Prueba de la ficha') ->> 'status' as void_status \gset
select tests.clear_authentication();

select is(
    array[:'cash_status', :'p1_status', :'p2_status', :'void_status'],
    array['ok', 'ok', 'ok', 'ok'],
    'setup: the sales, payments and void were saved'
);

-- The list, as the Vendedor.
select tests.authenticate_as('vendedor@test.local');
select is(
    (select purchases from public.v_customers_list where id = :'customer_id'),
    2, 'the list counts purchases without the voided sale'
);
select is(
    (select total_bought from public.v_customers_list where id = :'customer_id'),
    35000, 'the list adds what the customer bought without the voided sale'
);
select is(
    (select balance from public.v_customers_list where id = :'customer_id'),
    :i3_amount, 'the list shows what the customer still owes'
);
select is(
    (select overdue_amount from public.v_customers_list where id = :'customer_id'),
    :i3_amount, 'the list shows what is overdue'
);
select ok(
    (select last_purchase_at > now() - interval '1 hour' from public.v_customers_list where id = :'customer_id'),
    'the last purchase is the most recent sale that was not voided'
);
select is(
    (select count(*)::int from public.v_customers_list where id = :'foreign_customer'),
    0, 'customers of another business are not listed'
);

-- The record, as the Vendedor (sales.read).
select public.get_customer_detail(:'customer_id') as detail \gset
select is(:'detail'::jsonb ->> 'status', 'ok', 'a seller can open the customer record');
select is(:'detail'::jsonb -> 'customer' ->> 'name', 'Cliente Ficha Prueba', 'the record has the customer');
select is(
    :'detail'::jsonb -> 'stats',
    jsonb_build_object(
        'purchases', 2, 'cash_count', 1, 'installments_count', 1, 'total_bought', 35000,
        'first_purchase_at', :'detail'::jsonb -> 'stats' -> 'first_purchase_at',
        'last_purchase_at', :'detail'::jsonb -> 'stats' -> 'last_purchase_at'
    ),
    'stats count cash and installment sales without the voided one'
);
select is(
    (select array_agg(e ->> 'name' order by o) from jsonb_array_elements(:'detail'::jsonb -> 'top_products') with ordinality as t (e, o)),
    array['Aretes argolla dorada', 'Citrus Brisa EDT 100 ml'],
    'top products come by quantity and leave out the voided sale'
);
select is(
    (:'detail'::jsonb -> 'top_products' -> 0 ->> 'qty')::int, 2, 'top products carry the quantity bought'
);
select is(
    jsonb_array_length(:'detail'::jsonb -> 'recent_sales'), 3, 'recent sales include the voided one'
);
select is(
    :'detail'::jsonb -> 'recent_sales' -> 0 ->> 'status', 'voided', 'recent sales come newest first'
);
select is(
    :'detail'::jsonb -> 'on_time',
    jsonb_build_object('paid_on_time', 1, 'counted', 3),
    'one installment paid on time, one late and one unpaid: 1 of 3 on time'
);
select is(
    (:'detail'::jsonb -> 'customer' ->> 'balance')::int, :i3_amount, 'the record has the balance'
);
select ok(
    position('cost' in :'detail') = 0, 'the record carries no costs'
);

-- Rejections.
select throws_ok(
    format($$select public.get_customer_detail(%L)$$, :'foreign_customer'),
    'P0001', 'customer_not_found', 'a customer of another business cannot be opened'
);
select throws_ok(
    format($$select public.get_customer_detail(%L)$$, gen_random_uuid()),
    'P0001', 'customer_not_found', 'an unknown customer is reported'
);

select tests.clear_authentication();
set local role anon;
select throws_ok(
    format($$select public.get_customer_detail(%L)$$, :'customer_id'),
    '42501', null, 'anon cannot open customer records'
);
reset role;

select * from finish();
rollback;
