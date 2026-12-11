-- Clone do Picsart (editor de fotos + IA) — primeira migration
-- Postgres no Supabase. Acesso: Row Level Security em todas as tabelas.
-- Todas as datas em timestamptz (UTC). Dinheiro em centavos + moeda.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- utilitário: updated_at automático
-- ---------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------
-- profiles: 1-1 com auth.users
-- ---------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  plan text not null default 'free' check (plan in ('free','pro','ultra')),
  storage_used_bytes bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on profiles
  for each row execute function set_updated_at();

-- cria o profile e dá os créditos iniciais quando o usuário se cadastra
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)));
  insert into credit_ledger (user_id, delta, reason)
  values (new.id, 20, 'signup_bonus');
  return new;
end $$;

-- ---------------------------------------------------------------
-- assets: qualquer imagem guardada (upload, gerada, máscara, exportação)
-- arquivo real no Supabase Storage, bucket "assets", pasta {user_id}/
-- ---------------------------------------------------------------
create table assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  storage_path text not null unique,
  kind text not null check (kind in ('upload','generated','ai_output','mask','export','thumbnail')),
  mime text not null check (mime in ('image/jpeg','image/png','image/webp')),
  width int not null check (width > 0 and width <= 8192),
  height int not null check (height > 0 and height <= 8192),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 30 * 1024 * 1024),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index assets_user_created on assets (user_id, created_at desc);
create trigger assets_updated before update on assets
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------
-- projects: uma edição salva. document = camadas + ajustes (json versionado)
-- ---------------------------------------------------------------
create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null default 'Sem título',
  base_asset_id uuid references assets(id) on delete set null,
  thumbnail_asset_id uuid references assets(id) on delete set null,
  document jsonb not null default '{"version":1,"width":0,"height":0,"layers":[]}',
  document_version int not null default 1,
  revision int not null default 0, -- trava otimista: cliente manda a revisão que leu
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user_updated on projects (user_id, updated_at desc);
create index projects_base_asset on projects (base_asset_id);
create index projects_thumb_asset on projects (thumbnail_asset_id);
create trigger projects_updated before update on projects
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------
-- ai_jobs: cada chamada de IA (remover fundo, objeto, melhorar, gerar...)
-- ---------------------------------------------------------------
create table ai_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  project_id uuid references projects(id) on delete set null,
  tool text not null check (tool in ('remove_bg','remove_object','enhance','replace','expand','generate')),
  model text not null,
  input_asset_id uuid references assets(id) on delete set null,
  mask_asset_id uuid references assets(id) on delete set null,
  output_asset_id uuid references assets(id) on delete set null,
  prompt text check (prompt is null or char_length(prompt) <= 1000),
  params jsonb not null default '{}',
  cost_credits int not null check (cost_credits >= 0),
  status text not null default 'queued'
    check (status in ('queued','running','succeeded','failed','refunded')),
  provider_request_id text,
  error text,
  idempotency_key text not null,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index ai_jobs_user_created on ai_jobs (user_id, created_at desc);
create index ai_jobs_status on ai_jobs (status) where status in ('queued','running');
create index ai_jobs_project on ai_jobs (project_id);
create index ai_jobs_input on ai_jobs (input_asset_id);
create index ai_jobs_mask on ai_jobs (mask_asset_id);
create index ai_jobs_output on ai_jobs (output_asset_id);
create unique index ai_jobs_provider_req on ai_jobs (provider_request_id) where provider_request_id is not null;
create trigger ai_jobs_updated before update on ai_jobs
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------
-- credit_ledger: extrato de créditos. Saldo = soma de delta. Nunca UPDATE.
-- ---------------------------------------------------------------
create table credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  delta int not null check (delta <> 0),
  reason text not null check (reason in
    ('signup_bonus','weekly_free','monthly_grant','top_up','ai_spend','ai_refund','admin')),
  ai_job_id uuid references ai_jobs(id) on delete set null,
  stripe_event_id text unique, -- idempotência de webhooks
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index credit_ledger_user_created on credit_ledger (user_id, created_at desc);
create index credit_ledger_job on credit_ledger (ai_job_id);
-- um gasto e no máximo um reembolso por job
create unique index credit_ledger_one_spend on credit_ledger (ai_job_id) where reason = 'ai_spend';
create unique index credit_ledger_one_refund on credit_ledger (ai_job_id) where reason = 'ai_refund';

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create view credit_balances with (security_invoker = true) as
  select user_id, coalesce(sum(delta),0)::int as balance
  from credit_ledger group by user_id;

-- gasto atômico: trava o usuário, confere saldo, cria job + débito na mesma transação
create or replace function start_ai_job(
  p_tool text, p_model text, p_idempotency_key text,
  p_input_asset uuid default null, p_mask_asset uuid default null,
  p_prompt text default null, p_params jsonb default '{}', p_project uuid default null
) returns ai_jobs
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_balance int;
  v_job ai_jobs;
  -- custo decidido aqui, nunca pelo cliente
  p_cost int := case p_tool
    when 'remove_bg' then 1 when 'remove_object' then 2 when 'enhance' then 2
    when 'replace' then 4 when 'expand' then 4 when 'generate' then 3 end;
begin
  if v_user is null then raise exception 'not_authenticated'; end if;
  if p_cost is null then raise exception 'unknown_tool'; end if;

  -- mesma chave = mesmo job (duplo clique, retry de rede)
  select * into v_job from ai_jobs where user_id = v_user and idempotency_key = p_idempotency_key;
  if found then return v_job; end if;

  -- assets precisam ser do próprio usuário
  if p_input_asset is not null and not exists (select 1 from assets where id = p_input_asset and user_id = v_user)
     or p_mask_asset is not null and not exists (select 1 from assets where id = p_mask_asset and user_id = v_user)
  then raise exception 'asset_not_found'; end if;

  perform pg_advisory_xact_lock(hashtext(v_user::text));
  select coalesce(sum(delta),0) into v_balance from credit_ledger where user_id = v_user;
  if v_balance < p_cost then raise exception 'insufficient_credits'; end if;

  insert into ai_jobs (user_id, project_id, tool, model, input_asset_id, mask_asset_id,
                       prompt, params, cost_credits, idempotency_key)
  values (v_user, p_project, p_tool, p_model, p_input_asset, p_mask_asset,
          p_prompt, p_params, p_cost, p_idempotency_key)
  returning * into v_job;

  if p_cost > 0 then
    insert into credit_ledger (user_id, delta, reason, ai_job_id)
    values (v_user, -p_cost, 'ai_spend', v_job.id);
  end if;
  return v_job;
end $$;

-- reembolso (chamado só pelo servidor com service_role quando o job falha)
create or replace function refund_ai_job(p_job uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_job ai_jobs;
begin
  update ai_jobs set status = 'refunded', finished_at = coalesce(finished_at, now())
   where id = p_job and status = 'failed' returning * into v_job;
  if not found then return; end if;
  if v_job.cost_credits > 0 then
    insert into credit_ledger (user_id, delta, reason, ai_job_id)
    values (v_job.user_id, v_job.cost_credits, 'ai_refund', v_job.id)
    on conflict do nothing;
  end if;
end $$;
revoke execute on function refund_ai_job(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- subscriptions: espelho do Stripe (só o webhook escreve)
-- ---------------------------------------------------------------
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles(id) on delete cascade,
  stripe_customer_id text not null unique,
  stripe_subscription_id text unique,
  plan text not null check (plan in ('pro','ultra')),
  period text not null check (period in ('monthly','annual')),
  status text not null check (status in ('trialing','active','past_due','canceled','incomplete')),
  price_cents int not null check (price_cents >= 0),
  currency text not null default 'brl' check (char_length(currency) = 3),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_status on subscriptions (status);
create trigger subscriptions_updated before update on subscriptions
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------
alter table profiles enable row level security;
alter table assets enable row level security;
alter table projects enable row level security;
alter table ai_jobs enable row level security;
alter table credit_ledger enable row level security;
alter table subscriptions enable row level security;

create policy "own profile read"   on profiles for select using (id = auth.uid());
create policy "own profile update" on profiles for update using (id = auth.uid())
  with check (id = auth.uid());
-- plan e storage_used_bytes não podem ser alterados pelo cliente:
revoke update on profiles from authenticated;
grant update (display_name, avatar_path) on profiles to authenticated;

create policy "own assets read"   on assets for select using (user_id = auth.uid());
create policy "own assets insert" on assets for insert with check (user_id = auth.uid());
create policy "own assets delete" on assets for delete using (user_id = auth.uid());

create policy "own projects all" on projects for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- jobs e créditos: cliente só lê; escrita via start_ai_job / servidor
create policy "own jobs read"    on ai_jobs for select using (user_id = auth.uid());
create policy "own ledger read"  on credit_ledger for select using (user_id = auth.uid());
create policy "own sub read"     on subscriptions for select using (user_id = auth.uid());

-- Storage: bucket privado "assets", cada usuário só na própria pasta
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('assets','assets', false, 31457280, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "own folder read" on storage.objects for select
  using (bucket_id = 'assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder write" on storage.objects for insert
  with check (bucket_id = 'assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder delete" on storage.objects for delete
  using (bucket_id = 'assets' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------
-- IA que roda no navegador (ex.: remover fundo com RMBG no aparelho):
-- o próprio cliente conclui o job. Só vale para modelos "*-browser".
-- ---------------------------------------------------------------
create or replace function complete_browser_job(p_job uuid, p_ok boolean, p_output_asset uuid default null, p_error text default null)
returns ai_jobs
language plpgsql security definer set search_path = public as $$
declare v_job ai_jobs;
begin
  select * into v_job from ai_jobs
   where id = p_job and user_id = auth.uid() and model like '%-browser' and status in ('queued','running')
   for update;
  if not found then raise exception 'job_not_found'; end if;

  if p_ok then
    if p_output_asset is null or not exists (select 1 from assets where id = p_output_asset and user_id = auth.uid())
    then raise exception 'asset_not_found'; end if;
    update ai_jobs set status = 'succeeded', output_asset_id = p_output_asset,
           finished_at = now(), started_at = coalesce(started_at, created_at)
     where id = p_job returning * into v_job;
  else
    update ai_jobs set status = 'failed', error = left(p_error, 500), finished_at = now() where id = p_job;
    perform refund_ai_job(p_job);
    select * into v_job from ai_jobs where id = p_job;
  end if;
  return v_job;
end $$;

revoke execute on function start_ai_job(text,text,text,uuid,uuid,text,jsonb,uuid) from public, anon;
revoke execute on function complete_browser_job(uuid,boolean,uuid,text) from public, anon;
grant execute on function start_ai_job(text,text,text,uuid,uuid,text,jsonb,uuid) to authenticated;
grant execute on function complete_browser_job(uuid,boolean,uuid,text) to authenticated;
