-- Cars that arrive as folders in the Google Drive folder "Oussama Auto".

-- One row per Drive folder. It stays when the car is deleted from the stock, so the car is not created again.
create table if not exists public.drive_cars (
    folder_id text primary key,
    folder_name text not null,
    car_id uuid references public.car_inventory (id) on delete set null,
    -- Drive file id -> address of the copy in the stock
    files jsonb not null default '{}'::jsonb,
    status text not null default 'waiting' check (status in ('waiting', 'added')),
    question text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- A short-lived pass: which Drive files may be read and which stock files may be written.
create table if not exists public.drive_import_passes (
    token uuid primary key default gen_random_uuid(),
    file_ids text[] not null default '{}',
    upload_paths text[] not null default '{}',
    expires_at timestamptz not null default now() + interval '2 hours'
);

alter table public.drive_cars enable row level security;
alter table public.drive_import_passes enable row level security;
revoke all on public.drive_cars, public.drive_import_passes from anon, authenticated;
grant select on public.drive_cars to authenticated;
create policy "Staff read drive cars" on public.drive_cars for select to authenticated using (public.is_staff());
