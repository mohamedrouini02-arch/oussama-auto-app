-- Step 2 of 2. Run only after the updated website and app are live:
-- the old website reads these tables directly and the old app uses public file links.

-- Orders: the public can submit one, and look one up through track_order().
drop policy if exists "Allow anonymous order tracking" on public.orders;
drop policy if exists "Tracking is viewable" on public.order_tracking;

-- Stock: the website sees only the columns it displays, never buying prices or buyers.
drop policy if exists "Public can view car inventory" on public.car_inventory;
create policy "Website can view stock" on public.car_inventory
    for select to anon using (true);
revoke all on public.car_inventory from anon;
grant select (id, brand, model, year, trim, energy, transmission, country_of_origin,
              color, mileage, vin, vin_number, selling_price, currency, location, status,
              photos_urls, photos, video_url, notes, created_at)
    on public.car_inventory to anon;

-- Table privileges for the public match what the website needs.
revoke all on public.orders, public.shipping_forms, public.documents, public.contacts,
    public.shipment_batches, public.financial_transactions, public.financial_summaries,
    public.profiles, public.settings, public.employees, public.attendance_logs,
    public.order_tracking from anon;
grant insert on public.orders, public.shipping_forms, public.documents, public.contacts to anon;

-- ID cards, passports and shipping PDFs open only through short-lived links made by the app.
update storage.buckets set public = false
    where id in ('documents', 'shipping', 'shipping-docs', 'shipping-photos');
