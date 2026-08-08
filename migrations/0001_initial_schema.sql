create extension if not exists "pgcrypto";

create type tenant_status as enum ('setup', 'active', 'paused', 'archived');
create type tenant_role as enum ('platform_admin', 'tenant_admin', 'manager', 'reviewer', 'operator');
create type agent_key as enum ('call_assist', 'call_intel', 'reactivate', 'audience_sync', 'network_view');
create type integration_kind as enum ('whatsapp', 'telephony', 'crm', 'storage', 'ads', 'model', 'workflow');

create table tenants (
  id uuid primary key default gen_random_uuid(),
  parent_tenant_id uuid references tenants(id) on delete restrict,
  name text not null,
  slug text not null unique,
  status tenant_status not null default 'setup',
  registration_number text,
  timezone text not null default 'Asia/Kolkata',
  retention_days integer not null default 365,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tenants_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$')
);

create table tenant_users (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  auth_user_id uuid not null,
  role tenant_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, auth_user_id)
);

create table tenant_entitlements (
  tenant_id uuid not null references tenants(id) on delete cascade,
  agent agent_key not null,
  is_enabled boolean not null default false,
  monthly_quota integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (tenant_id, agent)
);

create table tenant_configs (
  tenant_id uuid primary key references tenants(id) on delete cascade,
  model_provider text not null default 'local',
  model_name text not null default 'llama3.1',
  whatsapp_provider text not null default 'meta_cloud_api',
  telephony_provider text not null default 'asterisk',
  storage_bucket text not null default 'agent-platform',
  send_cap_daily integer not null default 250,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table integrations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  kind integration_kind not null,
  provider text not null,
  status text not null default 'not_connected',
  secret_ref text,
  settings jsonb not null default '{}'::jsonb,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, kind, provider)
);

create table catalog_documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  title text not null,
  storage_key text not null,
  content_type text not null,
  status text not null default 'uploaded',
  version integer not null default 1,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, storage_key)
);

create table contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  external_id text,
  phone_hash text,
  email_hash text,
  name text,
  consent_status text not null default 'unknown',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, external_id)
);

create table opt_outs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  contact_id uuid references contacts(id) on delete cascade,
  channel text not null,
  reason text,
  created_at timestamptz not null default now()
);

create table agent_runs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  agent agent_key not null,
  status text not null default 'queued',
  input_ref text,
  output_ref text,
  model_provider text,
  model_name text,
  latency_ms integer,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table usage_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  agent agent_key,
  event_type text not null,
  units integer not null default 1,
  provider text,
  cost_minor_units integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table audit_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete set null,
  actor_user_id uuid,
  action text not null,
  target_table text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index tenants_parent_tenant_id_idx on tenants(parent_tenant_id);
create index tenant_users_auth_user_id_idx on tenant_users(auth_user_id);
create index tenant_entitlements_agent_idx on tenant_entitlements(agent);
create index integrations_tenant_kind_idx on integrations(tenant_id, kind);
create index catalog_documents_tenant_status_idx on catalog_documents(tenant_id, status);
create index contacts_tenant_phone_hash_idx on contacts(tenant_id, phone_hash);
create index usage_events_tenant_created_at_idx on usage_events(tenant_id, created_at desc);
create index agent_runs_tenant_created_at_idx on agent_runs(tenant_id, created_at desc);
create index audit_events_tenant_created_at_idx on audit_events(tenant_id, created_at desc);

alter table tenants enable row level security;
alter table tenant_users enable row level security;
alter table tenant_entitlements enable row level security;
alter table tenant_configs enable row level security;
alter table integrations enable row level security;
alter table catalog_documents enable row level security;
alter table contacts enable row level security;
alter table opt_outs enable row level security;
alter table agent_runs enable row level security;
alter table usage_events enable row level security;
alter table audit_events enable row level security;
