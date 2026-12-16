-- Suppliers: catalog, RLS and the supplier of each product (Stage 4, real inventory load).
begin;
select plan(19);

-- Another business with its own supplier, created as the database owner.
select private.create_business('Otro Negocio') as other_business \gset
insert into public.suppliers (business_id, name) values (:'other_business', 'Proveedor Ajeno')
returning id as foreign_supplier \gset

select (select id from public.categories where prefix = 'PER' and business_id <> :'other_business') as per_id \gset

-- Only Administradores manage the list (business.configure).
select tests.authenticate_as('vendedor@test.local');
select throws_ok(
    $$select public.save_supplier('Proveedor Tres')$$,
    'P0001', 'permission_denied', 'a seller cannot add suppliers'
);

select tests.clear_authentication();
select tests.authenticate_as('admin@test.local');
select public.save_supplier('  Proveedor Uno ') as s1 \gset
select is(:'s1'::jsonb ->> 'status', 'ok', 'an admin adds a supplier');
select is(:'s1'::jsonb -> 'supplier' ->> 'name', 'Proveedor Uno', 'the name is trimmed');
select (:'s1'::jsonb -> 'supplier' ->> 'id') as supplier_id \gset
select public.save_supplier('Proveedor Dos') -> 'supplier' ->> 'id' as supplier2_id \gset

select throws_ok(
    $$select public.save_supplier('proveedor uno')$$,
    'P0001', 'name_taken', 'a name already in the list is refused, ignoring capitals'
);
select throws_ok(
    $$select public.save_supplier('X')$$,
    'P0001', 'invalid_name', 'a one-letter name is refused'
);

-- Every person of the business sees the list; nobody sees another business's.
select tests.clear_authentication();
select tests.authenticate_as('vendedor@test.local');
select is(
    (select count(*)::int from public.v_suppliers where name in ('Proveedor Uno', 'Proveedor Dos')), 2,
    'a seller reads the suppliers of the business'
);
select is(
    (select count(*)::int from public.suppliers where name = 'Proveedor Ajeno'), 0,
    'another business''s suppliers are invisible (RLS)'
);

-- A product created with its supplier.
select tests.clear_authentication();
select tests.authenticate_as('admin@test.local');
select public.create_product(
    gen_random_uuid(), 'Perfume Prueba Proveedor', :'per_id', 21000, 0, 2, 16154,
    p_supplier_id => :'supplier_id'
) as created \gset
select is(:'created'::jsonb ->> 'status', 'ok', 'a product is created with its supplier');
select is(:'created'::jsonb -> 'product' ->> 'supplier_name', 'Proveedor Uno', 'the product names its supplier');
select (:'created'::jsonb -> 'product' ->> 'id') as product_id \gset
select is(
    (select supplier_name from public.v_products_status where product_id = :'product_id'), 'Proveedor Uno',
    'the product list shows the supplier'
);

select throws_ok(
    format($$select public.create_product(gen_random_uuid(), 'Perfume Ajeno', %L, 21000, 0, 1, 1000,
        p_supplier_id => %L)$$, :'per_id', :'foreign_supplier'),
    'P0001', 'supplier_not_found', 'another business''s supplier cannot be used'
);

-- Editing: kept unless the save says otherwise; changed; cleared.
select public.update_product(:'product_id', 1, 'Perfume Prueba Proveedor', 22000, 0) as kept \gset
select is(:'kept'::jsonb -> 'product' ->> 'supplier_name', 'Proveedor Uno',
    'a save that does not touch the supplier keeps it');
select public.update_product(:'product_id', 2, 'Perfume Prueba Proveedor', 22000, 0,
    p_supplier_id => :'supplier2_id', p_set_supplier => true) as changed \gset
select is(:'changed'::jsonb -> 'product' ->> 'supplier_name', 'Proveedor Dos', 'the supplier can be changed');
select public.update_product(:'product_id', 3, 'Perfume Prueba Proveedor', 22000, 0,
    p_supplier_id => null, p_set_supplier => true) as cleared \gset
select ok((:'cleared'::jsonb -> 'product' ->> 'supplier_id') is null, 'the supplier can be cleared');

-- A deactivated supplier stays on old products but cannot be chosen again.
select public.save_supplier('Proveedor Dos', false, null, :'supplier2_id');
select throws_ok(
    format($$select public.update_product(%L, 4, 'Perfume Prueba Proveedor', 22000, 0,
        p_supplier_id => %L, p_set_supplier => true)$$, :'product_id', :'supplier2_id'),
    'P0001', 'supplier_not_found', 'a deactivated supplier cannot be chosen'
);

select is(
    public.get_product_detail(:'product_id') -> 'product' -> 'supplier_name', 'null'::jsonb,
    'the product sheet reflects the cleared supplier'
);
select ok(
    jsonb_array_length(public.export_data() -> 'suppliers') >= 2,
    'the backup includes the suppliers'
);

-- Nothing is deleted (RN-12), and anon has no access.
select tests.clear_authentication();
select throws_ok(
    format($$delete from public.suppliers where id = %L$$, :'supplier_id'),
    null, null, 'suppliers are never deleted'
);
set local role anon;
select throws_ok(
    $$select count(*) from public.suppliers$$,
    '42501', null, 'anon cannot read suppliers'
);

select * from finish();
rollback;
