-- Editing a customer from the app (Stage 4, phone-test fixes; plan D4).
-- 1. update_customer_contact: changes only name, phone and WhatsApp consent. Unlike
--    update_customer, it never clears email, zone or notes that the app does not show.
-- 2. Every change of name, phone or consent shows in the activity feed as
--    customer_updated, with which fields changed but never the old or new phone.

alter table public.activity_log drop constraint activity_log_type_check;
alter table public.activity_log add constraint activity_log_type_check check (
    type in (
        'sale', 'legacy_balance', 'payment', 'void', 'restock', 'adjustment',
        'product_created', 'customer_created', 'reminder', 'customer_updated'
    )
);

create or replace function private.log_customer_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_fields text[] := '{}';
begin
    if old.name is distinct from new.name then
        v_fields := array_append(v_fields, 'name');
    end if;
    if old.phone_e164 is distinct from new.phone_e164 then
        v_fields := array_append(v_fields, 'phone');
    end if;
    if old.whatsapp_opt_in is distinct from new.whatsapp_opt_in then
        v_fields := array_append(v_fields, 'whatsapp');
    end if;

    perform private.log_activity(
        new.business_id, 'customer_updated', 'customer', new.id, null,
        jsonb_build_object('customer_name', new.name, 'fields', to_jsonb(v_fields))
    );
    return null;
end;
$$;

create trigger trg_customers_log_update after update on public.customers
for each row
when (
    old.name is distinct from new.name
    or old.phone_e164 is distinct from new.phone_e164
    or old.whatsapp_opt_in is distinct from new.whatsapp_opt_in
)
execute function private.log_customer_update();

create or replace function public.update_customer_contact(
    p_id uuid,
    p_name text,
    p_phone text,
    p_whatsapp_opt_in boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_business_id uuid;
    v_name text;
    v_phone text;
    v_other_id uuid;
begin
    perform private.require_permission('customers.edit');
    v_business_id := private.current_business_id();

    if not exists (select 1 from public.customers where id = p_id and business_id = v_business_id) then
        perform private.raise_business_error('customer_required', jsonb_build_object('customer_id', p_id));
    end if;

    v_name := private.validate_customer_name(p_name);
    v_phone := private.normalize_phone(p_phone);

    -- RN-01: one customer per phone. Offer the one that already has it.
    select c.id into v_other_id
    from public.customers as c
    where c.business_id = v_business_id and c.phone_e164 = v_phone and c.id <> p_id;
    if v_other_id is not null then
        return jsonb_build_object('status', 'exists', 'customer', private.customer_json(v_other_id));
    end if;

    update public.customers
    set
        name = v_name,
        phone_e164 = v_phone,
        whatsapp_opt_in = coalesce(p_whatsapp_opt_in, false),
        whatsapp_opt_in_at = case
            when not coalesce(p_whatsapp_opt_in, false) then null
            else coalesce(whatsapp_opt_in_at, now())
        end
    where id = p_id;

    return jsonb_build_object('status', 'ok', 'customer', private.customer_json(p_id));
end;
$$;

revoke execute on function public.update_customer_contact(uuid, text, text, boolean) from public, anon;
grant execute on function public.update_customer_contact(uuid, text, text, boolean) to authenticated;
