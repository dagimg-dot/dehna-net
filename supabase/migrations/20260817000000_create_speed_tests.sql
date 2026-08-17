-- Create speed_tests table
create table if not exists public.speed_tests (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  latitude double precision not null,
  longitude double precision not null,
  geohash text not null,
  city text,
  country text,
  download_mbps numeric(7, 2) not null check (download_mbps >= 0 and download_mbps <= 10000),
  upload_mbps numeric(7, 2) not null check (upload_mbps >= 0 and upload_mbps <= 10000),
  ping_ms integer not null check (ping_ms >= 0 and ping_ms <= 5000),
  jitter_ms integer check (jitter_ms >= 0 and jitter_ms <= 2000),
  network_type text not null check (network_type in ('wifi', '5g', '4g', 'fiber', 'starlink', 'cable', 'lte', 'dsl', 'other')),
  isp_name text,
  client_hash text not null
);

-- Indices for performance
create index if not exists idx_speed_tests_geohash on public.speed_tests (geohash);
create index if not exists idx_speed_tests_network on public.speed_tests (network_type);
create index if not exists idx_speed_tests_created_at on public.speed_tests (created_at desc);
create index if not exists idx_speed_tests_lat_lng on public.speed_tests (latitude, longitude);

-- Enable Row Level Security (RLS)
alter table public.speed_tests enable row level security;

-- Allow public read access to everyone
create policy "Allow public read on speed_tests"
  on public.speed_tests
  for select
  using (true);

-- Allow anonymous insertion with client-side rate limits
create policy "Allow anonymous insert on speed_tests"
  on public.speed_tests
  for insert
  with check (true);

-- Enable Realtime
alter publication supabase_realtime add table public.speed_tests;
