-- Editing a customer from the app: update_customer_contact and customer_updated (plan D4).
begin;
select plan(14);

-- Setup as admin: a customer with notes and email the app does not show, and consent given.
select tests.authenticate_as('admin@test.local');
select (public.create_customer('Prueba Edición', '1230-0091', p_whatsapp_opt_in => true)
    -> 'customer' ->> 'id') as id \gset
select public.update_customer(
    :'id', 'Prueba Edición', '1230-0091', 'prueba@ejemplo.com', 'Centro', 'Llamar tarde', true
);

-- A seller can fix a typo in the phone and the name.
select tests.clear_authentication();
select tests.authenticate_as('vendedor@test.local');
select public.update_customer_contact(:'id', '  Prueba Edicion Corregida ', '1230-0092', true) as r \gset
select is(:'r'::jsonb ->> 'status', 'ok', 'a seller can correct a customer');
select is(:'r'::jsonb -> 'customer' ->> 'phone_e164', '+50612300092', 'the new phone is stored as E.164');
select is(:'r'::jsonb -> 'customer' ->> 'name', 'Prueba Edicion Corregida', 'the name is trimmed');

-- What the app does not show is kept.
select tests.clear_authentication();
select is(
    (select row(email, zone, notes, whatsapp_opt_in)::text from public.customers where id = :'id'),
    row('prueba@ejemplo.com', 'Centro', 'Llamar tarde', true)::text,
    'email, zone, notes and consent are kept'
);

-- The activity feed says who changed what, without the phone.
select is(
    (select data -> 'fields' from public.activity_log
     where type = 'customer_updated' and entity_id = :'id' order by id desc limit 1),
    '["name", "phone"]'::jsonb, 'customer_updated lists the changed fields'
);
select is(
    (select actor_id from public.activity_log
     where type = 'customer_updated' and entity_id = :'id' order by id desc limit 1),
    '00000000-0000-4000-8000-000000000003'::uuid, 'the seller is recorded as the author'
);
select ok(
    (select data::text not like '%1230%' from public.activity_log
     where type = 'customer_updated' and entity_id = :'id' order by id desc limit 1),
    'the activity entry carries no phone digits'
);

-- Withdrawing consent clears its date.
select tests.authenticate_as('vendedor@test.local');
select public.update_customer_contact(:'id', 'Prueba Edicion Corregida', '1230-0092', false);
select tests.clear_authentication();
select is(
    (select row(whatsapp_opt_in, whatsapp_opt_in_at)::text from public.customers where id = :'id'),
    row(false, null::timestamptz)::text, 'withdrawing consent clears its date'
);

-- Saving without changes writes nothing to the feed.
select count(*) as before from public.activity_log where entity_id = :'id' \gset
select tests.authenticate_as('vendedor@test.local');
select public.update_customer_contact(:'id', 'Prueba Edicion Corregida', '1230-0092', false);
select tests.clear_authentication();
select is(
    (select count(*) from public.activity_log where entity_id = :'id'), :'before'::bigint,
    'an edit without changes adds no activity'
);

-- RN-01: a phone that belongs to someone else offers that customer and changes nothing.
select tests.authenticate_as('vendedor@test.local');
select public.update_customer_contact(:'id', 'Prueba Edicion Corregida', '+50612300001', false) as r2 \gset
select is(:'r2'::jsonb ->> 'status', 'exists', 'a phone already in use is refused with the owner');
select is(:'r2'::jsonb -> 'customer' ->> 'name', 'Tamara Odio', 'exists names the customer that owns it');

select throws_ok(
    format($$select public.update_customer_contact(%L, 'Prueba', '1234', false)$$, :'id'),
    'P0001', 'invalid_phone', 'a phone without 8 digits is rejected'
);
select throws_ok(
    $$select public.update_customer_contact('40000000-0000-4000-8000-0000000000ff', 'Nadie', '12300093', false)$$,
    'P0001', 'customer_required', 'an unknown customer is rejected'
);

-- Closed to anyone without a session.
select tests.clear_authentication();
set local role anon;
select throws_ok(
    format($$select public.update_customer_contact(%L, 'Prueba', '12300094', false)$$, :'id'),
    '42501', null, 'anon cannot edit customers'
);

select * from finish();
rollback;
