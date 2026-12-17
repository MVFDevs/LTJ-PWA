-- LTJ APP · Esquema inicial Supabase (Postgres + RLS)
-- Ejecutar en el SQL Editor de tu proyecto Supabase.

create table if not exists public.obras (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  constructora text not null,
  email_contacto text,
  plazo_pago_dias integer not null default 30 check (plazo_pago_dias between 1 and 120),
  ventana_aviso_dias integer not null default 5 check (ventana_aviso_dias between 1 and 30),
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  fecha date not null,
  numero_report text not null unique,
  desde text not null,
  hasta text not null,
  valor_neto integer not null check (valor_neto > 0),
  numeros_guia text[] not null default '{}',
  comentarios text,
  anulado boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.edps (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  periodo text not null, -- YYYY-MM
  fecha_emision date not null default current_date,
  iva_porcentaje numeric(5,2) not null default 19.00,
  total_neto integer not null,
  total_iva integer not null,
  total_bruto integer not null,
  hes_numero text,
  hes_fecha date,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (obra_id, periodo)
);

create table if not exists public.edp_items (
  id uuid primary key default gen_random_uuid(),
  edp_id uuid not null references public.edps(id) on delete cascade,
  report_id uuid not null references public.reports(id) on delete restrict,
  fecha date not null,
  numero_report text not null,
  desde text not null,
  hasta text not null,
  valor_neto integer not null
);

create table if not exists public.edp_pdf (
  id uuid primary key default gen_random_uuid(),
  edp_id uuid not null references public.edps(id) on delete cascade,
  version integer not null default 1,
  storage_path text not null,
  sha256 text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.pagos (
  id uuid primary key default gen_random_uuid(),
  edp_id uuid not null references public.edps(id) on delete cascade,
  monto integer not null check (monto > 0),
  fecha_pago date not null default current_date,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  tabla text not null,
  registro_id uuid,
  accion text not null,
  valores_antes jsonb,
  valores_despues jsonb,
  user_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Habilitar RLS en todas las tablas (solo usuarios autenticados)
alter table public.obras enable row level security;
alter table public.reports enable row level security;
alter table public.edps enable row level security;
alter table public.edp_items enable row level security;
alter table public.edp_pdf enable row level security;
alter table public.pagos enable row level security;
alter table public.audit_log enable row level security;

create policy "auth_all_obras" on public.obras for all to authenticated using (true) with check (true);
create policy "auth_all_reports" on public.reports for all to authenticated using (true) with check (true);
create policy "auth_all_edps" on public.edps for all to authenticated using (true) with check (true);
create policy "auth_all_edp_items" on public.edp_items for all to authenticated using (true) with check (true);
create policy "auth_all_edp_pdf" on public.edp_pdf for all to authenticated using (true) with check (true);
create policy "auth_all_pagos" on public.pagos for all to authenticated using (true) with check (true);
create policy "auth_all_audit_log" on public.audit_log for all to authenticated using (true) with check (true);
