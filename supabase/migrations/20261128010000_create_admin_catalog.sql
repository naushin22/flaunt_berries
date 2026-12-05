create table if not exists public.catalog_entries (
  section text not null check (section in ('fashion', 'health', 'healing')),
  id text not null,
  slug text not null,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (section, id)
);

create index if not exists catalog_entries_section_slug_idx
  on public.catalog_entries (section, slug);

alter table public.catalog_entries enable row level security;

revoke all on public.catalog_entries from anon, authenticated;
grant select on public.catalog_entries to anon, authenticated;
grant insert, update, delete on public.catalog_entries to authenticated;

drop policy if exists "Catalog entries are publicly readable" on public.catalog_entries;
create policy "Catalog entries are publicly readable"
  on public.catalog_entries
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage catalog entries" on public.catalog_entries;
create policy "Admins can manage catalog entries"
  on public.catalog_entries
  for all
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'catalog-images',
  'catalog-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Catalog images are publicly readable" on storage.objects;
create policy "Catalog images are publicly readable"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'catalog-images');

drop policy if exists "Admins can upload catalog images" on storage.objects;
create policy "Admins can upload catalog images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'catalog-images'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com'
  );

drop policy if exists "Admins can update catalog images" on storage.objects;
create policy "Admins can update catalog images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'catalog-images'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com'
  )
  with check (
    bucket_id = 'catalog-images'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com'
  );

drop policy if exists "Admins can delete catalog images" on storage.objects;
create policy "Admins can delete catalog images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'catalog-images'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com'
  );
