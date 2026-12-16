-- Suppliers (Stage 4, real inventory load). Products keep their category (the line) and
-- also record who supplies them, chosen from a short list managed in Perfil → Negocio.
-- Same rules as payment methods: RLS, nothing is deleted, unique name per business.

create table public.suppliers (
    id uuid primary key default gen_random_uuid(),
    business_id uuid not null references public.businesses (id),
    name text not null check (length(trim(name)) between 2 and 60),
    active boolean not null default true,
    sort integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create unique index suppliers_business_name_key on public.suppliers (business_id, lower(name));

alter table public.suppliers enable row level security;

create policy suppliers_select on public.suppliers
for select to authenticated
using (business_id = (select private.current_business_id()));

grant select on public.suppliers to authenticated;

create trigger trg_suppliers_touch before update on public.suppliers
for each row execute function private.touch_updated_at();
create trigger trg_suppliers_no_delete before delete on public.suppliers
for each row execute function private.prevent_delete();
create trigger trg_suppliers_no_truncate before truncate on public.suppliers
for each statement execute function private.prevent_delete();

alter table public.products add column supplier_id uuid references public.suppliers (id);
create index idx_products_supplier_id on public.products (supplier_id);

-- A supplier the caller may assign: active and of the caller's business.
create or replace function private.require_supplier(p_business_id uuid, p_supplier_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
    if p_supplier_id is not null and not exists (
        select 1 from public.suppliers as s
        where s.id = p_supplier_id and s.business_id = p_business_id and s.active
    ) then
        perform private.raise_business_error('supplier_not_found', jsonb_build_object('supplier_id', p_supplier_id));
    end if;
end;
$$;

-- Perfil → Negocio: add, rename, activate or deactivate a supplier.
create or replace function public.save_supplier(
    p_name text,
    p_active boolean default true,
    p_sort integer default null,
    p_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_business_id uuid;
    v_id uuid := p_id;
begin
    perform private.require_permission('business.configure');
    v_business_id := private.current_business_id();

    if length(trim(coalesce(p_name, ''))) not between 2 and 60 then
        perform private.raise_business_error('invalid_name');
    end if;
    if exists (
        select 1 from public.suppliers
        where business_id = v_business_id and lower(name) = lower(trim(p_name)) and id is distinct from p_id
    ) then
        perform private.raise_business_error('name_taken');
    end if;

    if p_id is null then
        insert into public.suppliers (business_id, name, active, sort)
        values (
            v_business_id, trim(p_name), coalesce(p_active, true),
            coalesce(
                p_sort,
                (select coalesce(max(sort), 0) + 1 from public.suppliers where business_id = v_business_id)
            )
        )
        returning id into v_id;
    else
        update public.suppliers
        set name = trim(p_name), active = coalesce(p_active, active), sort = coalesce(p_sort, sort)
        where id = p_id and business_id = v_business_id;
        if not found then
            perform private.raise_business_error('supplier_not_found', jsonb_build_object('supplier_id', p_id));
        end if;
    end if;

    return jsonb_build_object(
        'status', 'ok',
        'supplier', (select to_jsonb(s) - 'business_id' from public.suppliers as s where s.id = v_id)
    );
end;
$$;

revoke execute on function public.save_supplier(text, boolean, integer, uuid) from public, anon;
grant execute on function public.save_supplier(text, boolean, integer, uuid) to authenticated;

create view public.v_suppliers
with (security_invoker = true) as
select
    s.id,
    s.business_id,
    s.name,
    s.active,
    s.sort
from public.suppliers as s;

grant select on public.v_suppliers to authenticated;

-- The product list and the sales catalog: the supplier, as new last columns. A view can
-- only gain columns at the end, so the simple ones follow the calculated ones here.
create or replace view public.v_products_status
with (security_invoker = true) as
select  -- noqa: ST06
    p.id as product_id,
    p.business_id,
    p.code,
    p.name,
    p.category_id,
    c.name as category_name,
    p.price,
    p.stock,
    p.min_stock,
    p.active,
    p.version,
    coalesce((
        select sum(si.qty)
        from public.sale_items as si
        inner join public.sales as s on si.sale_id = s.id
        where si.product_id = p.id and s.voided_at is null
    ), 0)::integer as units_sold,
    case
        when p.stock = 0 then 'out'
        when p.stock <= p.min_stock then 'low'
        else 'ok'
    end as stock_status,
    p.supplier_id,
    sp.name as supplier_name
from public.products as p
inner join public.categories as c on p.category_id = c.id
left join public.suppliers as sp on p.supplier_id = sp.id;

create or replace function private.product_json(p_product_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select jsonb_build_object(
        'id', p.id,
        'code', p.code,
        'name', p.name,
        'category_id', p.category_id,
        'category_name', c.name,
        'supplier_id', p.supplier_id,
        'supplier_name', sp.name,
        'price', p.price,
        'stock', p.stock,
        'min_stock', p.min_stock,
        'active', p.active,
        'version', p.version,
        'unit_cost', case when private.has_permission('costs.read') then pc.unit_cost end
    )
    from public.products as p
    inner join public.categories as c on p.category_id = c.id
    left join public.suppliers as sp on p.supplier_id = sp.id
    left join public.product_costs as pc on p.id = pc.product_id
    where p.id = p_product_id;
$$;

-- create_product and update_product gain the supplier. The old signatures are dropped so
-- PostgREST sees one function each; every existing call keeps working (new parameters
-- come last, with defaults).
drop function public.create_product(uuid, text, uuid, integer, integer, integer, integer, boolean, uuid);

create function public.create_product(
    p_idempotency_key uuid,
    p_name text,
    p_category_id uuid,
    p_price integer,
    p_min_stock integer,
    p_initial_qty integer,
    p_unit_cost integer,
    p_confirm_similar boolean default false,
    p_id uuid default null,
    p_supplier_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_business_id uuid;
    v_product_id uuid;
    v_code text;
    v_similar jsonb;
    v_movement_id uuid;
    v_qty integer := coalesce(p_initial_qty, 0);
begin
    perform private.require_permission('inventory.restock');
    v_business_id := private.current_business_id();
    perform private.lock_key('product:' || p_idempotency_key::text);

    select p.id into v_product_id
    from public.products as p
    where p.business_id = v_business_id and (p.idempotency_key = p_idempotency_key or p.id = p_id);
    if v_product_id is not null then
        return jsonb_build_object('status', 'replay', 'product', private.product_json(v_product_id));
    end if;

    perform private.validate_product_fields(p_name, p_price, p_min_stock, p_unit_cost);
    if v_qty < 0 then
        perform private.raise_business_error('invalid_quantity', jsonb_build_object('field', 'initial_qty'));
    end if;
    perform private.require_supplier(v_business_id, p_supplier_id);

    -- Same or very similar name: offer to restock the existing product instead (CU-10).
    if not coalesce(p_confirm_similar, false) then
        select jsonb_agg(jsonb_build_object('id', p.id, 'code', p.code, 'name', p.name, 'stock', p.stock))
        into v_similar
        from public.products as p
        where
            p.business_id = v_business_id
            and (
                private.search_text(p.name) = private.search_text(p_name)
                or extensions.similarity(private.search_text(p.name), private.search_text(p_name)) > 0.6
            );
        if v_similar is not null then
            return jsonb_build_object('status', 'similar', 'candidates', v_similar);
        end if;
    end if;

    -- Next code for the category, taken under a row lock.
    update public.categories
    set last_seq = last_seq + 1
    where id = p_category_id and business_id = v_business_id and active
    returning prefix || '-' || lpad(last_seq::text, 3, '0') into v_code;
    if v_code is null then
        perform private.raise_business_error('category_required');
    end if;

    insert into public.products (
        id, business_id, code, name, category_id, supplier_id, price, stock, min_stock, idempotency_key
    ) values (
        coalesce(p_id, gen_random_uuid()), v_business_id, v_code, trim(p_name), p_category_id,
        p_supplier_id, p_price, v_qty, p_min_stock, p_idempotency_key
    )
    returning id into v_product_id;

    insert into public.product_costs (product_id, unit_cost, updated_by)
    values (v_product_id, coalesce(p_unit_cost, 0), auth.uid());

    if v_qty > 0 then
        insert into public.inventory_movements (
            business_id, product_id, type, qty_delta, stock_after, reason, created_by
        ) values (v_business_id, v_product_id, 'initial', v_qty, v_qty, 'Producto nuevo', auth.uid())
        returning id into v_movement_id;

        if p_unit_cost is not null then
            insert into public.inventory_movement_costs (movement_id, unit_cost) values (v_movement_id, p_unit_cost);
        end if;
    end if;

    return jsonb_build_object('status', 'ok', 'product', private.product_json(v_product_id));
end;
$$;

revoke execute on function public.create_product(
    uuid, text, uuid, integer, integer, integer, integer, boolean, uuid, uuid
) from public, anon;
grant execute on function public.create_product(
    uuid, text, uuid, integer, integer, integer, integer, boolean, uuid, uuid
) to authenticated;

drop function public.update_product(uuid, integer, text, integer, integer, integer, integer, boolean);

-- p_set_supplier says whether this save changes the supplier, so that callers that do
-- not know about suppliers keep it, and a person can still clear it (p_supplier_id null).
create function public.update_product(
    p_product_id uuid,
    p_expected_version integer,
    p_name text,
    p_price integer,
    p_min_stock integer,
    p_unit_cost integer default null,
    p_counted_stock integer default null,
    p_active boolean default null,
    p_supplier_id uuid default null,
    p_set_supplier boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_business_id uuid;
    v_product public.products%rowtype;
    v_cost integer;
begin
    perform private.require_permission('products.edit');
    v_business_id := private.current_business_id();

    select p.* into v_product
    from public.products as p
    where p.id = p_product_id and p.business_id = v_business_id
    for update;
    if not found then
        perform private.raise_business_error('product_not_found');
    end if;
    if v_product.version <> p_expected_version then
        perform private.raise_business_error(
            'concurrent_update', jsonb_build_object('version', v_product.version)
        );
    end if;

    perform private.validate_product_fields(p_name, p_price, p_min_stock, p_unit_cost);
    if p_counted_stock is not null and p_counted_stock < 0 then
        perform private.raise_business_error('invalid_quantity', jsonb_build_object('field', 'counted_stock'));
    end if;
    if coalesce(p_set_supplier, false) then
        perform private.require_supplier(v_business_id, p_supplier_id);
    end if;

    update public.products
    set
        name = trim(p_name),
        price = p_price,
        min_stock = p_min_stock,
        stock = coalesce(p_counted_stock, stock),
        active = coalesce(p_active, active),
        supplier_id = case when coalesce(p_set_supplier, false) then p_supplier_id else supplier_id end,
        version = version + 1
    where id = v_product.id;

    -- A physical count different from the system is recorded as an adjustment (RN-12).
    if p_counted_stock is not null and p_counted_stock <> v_product.stock then
        insert into public.inventory_movements (
            business_id, product_id, type, qty_delta, stock_after, reason, created_by
        ) values (
            v_business_id, v_product.id, 'adjustment', p_counted_stock - v_product.stock, p_counted_stock,
            format('Ajuste de conteo: %s → %s', v_product.stock, p_counted_stock), auth.uid()
        );
    end if;

    if p_unit_cost is not null then
        insert into public.product_costs (product_id, unit_cost, updated_by)
        values (v_product.id, p_unit_cost, auth.uid())
        on conflict (product_id) do update
        set unit_cost = excluded.unit_cost, updated_by = excluded.updated_by;
    end if;

    select pc.unit_cost into v_cost from public.product_costs as pc where pc.product_id = v_product.id;

    return jsonb_build_object(
        'status', 'ok',
        'product', private.product_json(v_product.id),
        'stock_adjusted', case
            when p_counted_stock is not null and p_counted_stock <> v_product.stock
                then jsonb_build_object('from', v_product.stock, 'to', p_counted_stock)
        end,
        -- Non-blocking warning shown by the UI (CU-11).
        'price_below_cost', v_cost is not null and p_price < v_cost
    );
end;
$$;

revoke execute on function public.update_product(
    uuid, integer, text, integer, integer, integer, integer, boolean, uuid, boolean
) from public, anon;
grant execute on function public.update_product(
    uuid, integer, text, integer, integer, integer, integer, boolean, uuid, boolean
) to authenticated;

-- Product sheet: the supplier next to the category.
create or replace function public.get_product_detail(p_product_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_business_id uuid;
    v_can_cost boolean;
begin
    perform private.require_permission('inventory.read');
    v_business_id := private.current_business_id();
    v_can_cost := private.has_permission('costs.read');

    if not exists (
        select 1 from public.products as p
        where p.id = p_product_id and p.business_id = v_business_id
    ) then
        perform private.raise_business_error('product_not_found');
    end if;

    return (
        select jsonb_build_object(
            'status', 'ok',
            'product', jsonb_build_object(
                'id', ps.product_id,
                'code', ps.code,
                'name', ps.name,
                'category_id', ps.category_id,
                'category_name', ps.category_name,
                'supplier_id', ps.supplier_id,
                'supplier_name', ps.supplier_name,
                'price', ps.price,
                'stock', ps.stock,
                'min_stock', ps.min_stock,
                'active', ps.active,
                'version', ps.version,
                'units_sold', ps.units_sold,
                'stock_status', ps.stock_status,
                'unit_cost', case when v_can_cost then pc.unit_cost end
            ),
            'movements', coalesce((
                select jsonb_agg(mv.movement order by mv.created_at desc, mv.id desc)
                from (
                    select
                        m.id,
                        m.created_at,
                        jsonb_build_object(
                            'id', m.id,
                            'type', m.type,
                            'qty_delta', m.qty_delta,
                            'stock_after', m.stock_after,
                            'reason', m.reason,
                            'sale_id', m.sale_id,
                            'folio', ms.folio,
                            'created_by_name', mp.full_name,
                            'created_at', m.created_at,
                            'unit_cost', case when v_can_cost then mc.unit_cost end
                        ) as movement
                    from public.inventory_movements as m
                    left join public.sales as ms on m.sale_id = ms.id
                    left join public.profiles as mp on m.created_by = mp.id
                    left join public.inventory_movement_costs as mc on m.id = mc.movement_id
                    where m.product_id = ps.product_id
                    order by m.created_at desc, m.id desc
                    limit 20
                ) as mv
            ), '[]'::jsonb)
        )
        from public.v_products_status as ps
        left join public.product_costs as pc on ps.product_id = pc.product_id
        where ps.product_id = p_product_id
    );
end;
$$;

-- The backup file names the supplier of each product.
create or replace function public.export_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_business_id uuid;
begin
    perform private.require_permission('data.export');
    v_business_id := private.current_business_id();

    return jsonb_build_object(
        'status', 'ok',
        'generated_at', now(),
        'business', (select jsonb_build_object('name', b.name, 'timezone', b.timezone)
                     from public.businesses as b where b.id = v_business_id),
        'customers', coalesce((
            select jsonb_agg(to_jsonb(c) - 'business_id' order by c.name)
            from public.customers as c where c.business_id = v_business_id
        ), '[]'::jsonb),
        'suppliers', coalesce((
            select jsonb_agg(to_jsonb(s) - 'business_id' order by s.sort, s.name)
            from public.suppliers as s where s.business_id = v_business_id
        ), '[]'::jsonb),
        'products', coalesce((
            select jsonb_agg((to_jsonb(p) - 'business_id' - 'idempotency_key')
                || jsonb_build_object('unit_cost', pc.unit_cost) order by p.code)
            from public.products as p
            left join public.product_costs as pc on p.id = pc.product_id
            where p.business_id = v_business_id
        ), '[]'::jsonb),
        'sales', coalesce((
            select jsonb_agg(to_jsonb(s) - 'business_id' - 'idempotency_key' order by s.folio)
            from public.sales as s where s.business_id = v_business_id
        ), '[]'::jsonb),
        'sale_items', coalesce((
            select jsonb_agg(to_jsonb(si) || jsonb_build_object('unit_cost', sic.unit_cost) order by si.sale_id)
            from public.sale_items as si
            inner join public.sales as s on si.sale_id = s.id
            left join public.sale_item_costs as sic on si.id = sic.sale_item_id
            where s.business_id = v_business_id
        ), '[]'::jsonb),
        'installments', coalesce((
            select jsonb_agg(to_jsonb(i) order by i.sale_id, i.number)
            from public.installments as i
            inner join public.sales as s on i.sale_id = s.id
            where s.business_id = v_business_id
        ), '[]'::jsonb),
        'payments', coalesce((
            select jsonb_agg(to_jsonb(p) - 'business_id' - 'idempotency_key' order by p.client_created_at)
            from public.payments as p where p.business_id = v_business_id
        ), '[]'::jsonb),
        'inventory_movements', coalesce((
            select jsonb_agg((to_jsonb(m) - 'business_id' - 'idempotency_key')
                || jsonb_build_object('unit_cost', mc.unit_cost) order by m.created_at)
            from public.inventory_movements as m
            left join public.inventory_movement_costs as mc on m.id = mc.movement_id
            where m.business_id = v_business_id
        ), '[]'::jsonb)
    );
end;
$$;
