create table if not exists public.journals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tanggal date not null default current_date,
  kegiatan text not null,
  catatan text,
  status text not null default 'hadir' check (status in ('hadir', 'izin', 'sakit', 'libur')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists journals_user_tanggal_idx
  on public.journals (user_id, tanggal desc);

alter table public.journals enable row level security;

create policy "Users can view own journals"
  on public.journals for select
  using (auth.uid() = user_id);

create policy "Users can insert own journals"
  on public.journals for insert
  with check (auth.uid() = user_id);

create policy "Users can update own journals"
  on public.journals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own journals"
  on public.journals for delete
  using (auth.uid() = user_id);

alter table public.journals add column if not exists image_url text;

-- Jalankan juga untuk membuat Storage bucket khusus foto lampiran:
-- insert into storage.buckets (id, name, public) values ('journal-images', 'journal-images', true) on conflict do nothing;
