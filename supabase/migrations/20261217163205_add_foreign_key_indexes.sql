-- Covering indexes for the foreign keys the Supabase performance advisor flagged
-- (F9-T05, lint 0001_unindexed_foreign_keys). Small tables today; they keep joins and
-- the "who did it" lookups fast as real data grows.

create index idx_activity_log_actor_id on public.activity_log (actor_id);
create index idx_customers_created_by on public.customers (created_by);
create index idx_inventory_movements_created_by on public.inventory_movements (created_by);
create index idx_notification_outbox_business_id on public.notification_outbox (business_id);
create index idx_payments_payment_method_id on public.payments (payment_method_id);
create index idx_payments_received_by on public.payments (received_by);
create index idx_product_costs_updated_by on public.product_costs (updated_by);
create index idx_products_category_id on public.products (category_id);
create index idx_reminders_business_id on public.reminders (business_id);
create index idx_reminders_customer_id on public.reminders (customer_id);
create index idx_reminders_outbox_id on public.reminders (outbox_id);
create index idx_reminders_sent_by on public.reminders (sent_by);
create index idx_role_permissions_permission_code on public.role_permissions (permission_code);
create index idx_sales_payment_method_id on public.sales (payment_method_id);
create index idx_sales_voided_by on public.sales (voided_by);
