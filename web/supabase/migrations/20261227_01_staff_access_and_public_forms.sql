-- Step 1 of 2. Safe to run before the website and app are updated.
-- * New logins no longer become admins automatically.
-- * "Signed in" is no longer enough: a login needs a staff role in profiles.
-- * Customer files can no longer be listed by the public.
-- * The website's tracking, shipping form and document upload get narrow access.

-- ---------------------------------------------------------------- roles
alter table public.profiles alter column role set default 'pending';

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
    insert into public.profiles (id, role) values (new.id, 'pending')
    on conflict (id) do nothing;
    return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
    select exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role = 'admin'
    );
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
    select exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role in ('admin', 'manager', 'staff')
    );
$$;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated, service_role;

drop policy if exists "Allow authenticated full access to profiles" on public.profiles;
create policy "Users read own profile" on public.profiles
    for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "Admins manage profiles" on public.profiles
    for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------ tables used by the app
drop policy if exists "Allow authenticated insert car_inventory" on public.car_inventory;
drop policy if exists "Allow authenticated read car_inventory" on public.car_inventory;
create policy "Staff insert car_inventory" on public.car_inventory
    for insert to authenticated with check (public.is_staff());
create policy "Staff read car_inventory" on public.car_inventory
    for select to authenticated using (public.is_staff());

drop policy if exists "Allow authenticated insert orders" on public.orders;
drop policy if exists "Allow authenticated read orders" on public.orders;
create policy "Staff insert orders" on public.orders
    for insert to authenticated with check (public.is_staff());
create policy "Staff read orders" on public.orders
    for select to authenticated using (public.is_staff());

drop policy if exists "Allow authenticated insert shipping_forms" on public.shipping_forms;
drop policy if exists "Allow authenticated read shipping_forms" on public.shipping_forms;
create policy "Staff insert shipping_forms" on public.shipping_forms
    for insert to authenticated with check (public.is_staff());
create policy "Staff read shipping_forms" on public.shipping_forms
    for select to authenticated using (public.is_staff());

drop policy if exists "Allow all access on shipment_batches" on public.shipment_batches;
drop policy if exists "Allow public read access on shipment_batches" on public.shipment_batches;
create policy "Staff manage shipment_batches" on public.shipment_batches
    for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Allow authenticated full access documents" on public.documents;
create policy "Staff manage documents" on public.documents
    for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Allow authenticated full access settings" on public.settings;
create policy "Staff manage settings" on public.settings
    for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Allow authenticated insert exchange rates" on public.currency_exchange_rates;
drop policy if exists "Allow authenticated update exchange rates" on public.currency_exchange_rates;
drop policy if exists "Allow authenticated delete exchange rates" on public.currency_exchange_rates;
create policy "Staff manage exchange rates" on public.currency_exchange_rates
    for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Auth users can manage cars" on public.website_cars;
drop policy if exists "Auth users can read all cars" on public.website_cars;
create policy "Staff manage website cars" on public.website_cars
    for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Auth users can manage content" on public.website_content;
create policy "Staff manage website content" on public.website_content
    for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Auth users can manage media" on public.website_media;
create policy "Staff manage website media" on public.website_media
    for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "Staff read contacts" on public.contacts
    for select to authenticated using (public.is_staff());
create policy "Staff update contacts" on public.contacts
    for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- ------------------------------------------------ what the website may do
create or replace function public.order_reference_exists(p_reference text)
returns boolean language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.orders where reference_number = p_reference);
$$;
revoke execute on function public.order_reference_exists(text) from public;
grant execute on function public.order_reference_exists(text) to anon, authenticated, service_role;

-- Tracking: one order, by exact reference, without phone or email.
create or replace function public.track_order(p_reference text)
returns table (reference_number text, customer_name text, car_brand text,
               car_model text, status text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
    select o.reference_number,
           split_part(trim(o.customer_name), ' ', 1)
             || coalesce(' ' || left(nullif(split_part(trim(o.customer_name), ' ', 2), ''), 1) || '.', ''),
           o.car_brand, o.car_model, lower(o.status), o.created_at
    from public.orders o
    where o.reference_number = upper(trim(p_reference));
$$;
revoke execute on function public.track_order(text) from public;
grant execute on function public.track_order(text) to anon, authenticated, service_role;

drop policy if exists "Allow anonymous order insert" on public.orders;
create policy "Website can submit orders" on public.orders
    for insert to anon with check (
        lower(status) = 'pending' and added_by is null
        and assigned_car_id is null and order_data is null
        and length(reference_number) between 5 and 40
        and length(coalesce(customer_name, '')) between 1 and 200
        and length(coalesce(customer_phone, '')) between 1 and 60
        and length(coalesce(notes, '')) <= 5000
    );

create policy "Website can submit shipping forms" on public.shipping_forms
    for insert to anon with check (
        lower(status) = 'pending' and added_by is null
        and pdf_url is null and passport_photo_url is null
        and id_card_url is null and id_card_back_url is null
        and related_transaction_id is null
        and length(name) between 1 and 200 and length(phone) between 1 and 60
        and length(vehicle_model) between 1 and 200 and length(vin_number) between 1 and 60
        and length(address) <= 1000 and length(email) <= 200
        and (vehicle_photos_urls is null or vehicle_photos_urls ~
             '^https://lfvjgeeeozvamomgpsjc\.supabase\.co/storage/v1/object/public/customer-uploads/shipping/[A-Za-z0-9.-]+(,https://lfvjgeeeozvamomgpsjc\.supabase\.co/storage/v1/object/public/customer-uploads/shipping/[A-Za-z0-9.-]+)*$')
    );

create policy "Website can record uploaded documents" on public.documents
    for insert to anon with check (
        public.order_reference_exists(reference_number)
        and document_type in ('passport', 'id_card', 'residence', 'license', 'other')
        and upload_status = 'received'
        and cardinality(file_paths) = 1
        and file_paths[1] like 'orders/' || reference_number || '/%'
        and length(coalesce(document_data::text, '')) <= 1000
    );

-- ---------------------------------------------------------------- files
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('customer-uploads', 'customer-uploads', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do nothing;

create policy "Website can upload customer files" on storage.objects
    for insert to anon with check (
        bucket_id = 'customer-uploads'
        and (name ~ '^shipping/[A-Za-z0-9.-]+$'
             or (name ~ '^orders/[A-Z0-9-]+/[A-Za-z0-9._-]+$'
                 and public.order_reference_exists(split_part(name, '/', 2))))
    );

drop policy if exists "Allow public read documents" on storage.objects;
drop policy if exists "Allow public read shipping" on storage.objects;
drop policy if exists "Allow public read vehicle-photos" on storage.objects;
drop policy if exists "Allow authenticated upload documents" on storage.objects;
drop policy if exists "Allow authenticated upload shipping" on storage.objects;
drop policy if exists "Allow authenticated upload vehicle-photos" on storage.objects;
drop policy if exists "Allow authenticated upload car-media" on storage.objects;
drop policy if exists "Allow authenticated delete documents" on storage.objects;
drop policy if exists "Allow authenticated delete shipping" on storage.objects;
drop policy if exists "Allow authenticated delete vehicle-photos" on storage.objects;
drop policy if exists "Allow authenticated delete car-media" on storage.objects;
drop policy if exists "Auth users can upload website images" on storage.objects;
drop policy if exists "Auth users can update website images" on storage.objects;
drop policy if exists "Auth users can delete website images" on storage.objects;
create policy "Staff manage business files" on storage.objects
    for all to authenticated
    using (public.is_staff() and bucket_id in
           ('documents', 'shipping', 'customer-uploads', 'vehicle-photos', 'car-media', 'website-images'))
    with check (public.is_staff() and bucket_id in
           ('documents', 'shipping', 'customer-uploads', 'vehicle-photos', 'car-media', 'website-images'));
