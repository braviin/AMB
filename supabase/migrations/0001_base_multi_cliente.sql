-- =========================================================
-- 0001 · Base da plataforma (multi-cliente / SaaS)
-- Projeto Supabase: AMB
--
-- - organizacoes:      cada cliente que compra a app
-- - membros:           utilizadores de cada organização (admin/editor/leitor)
-- - plataforma_admins: administradores da plataforma (BRAViin)
--
-- Todas as tabelas de dados futuras têm organizacao_id e usam
-- private.tem_acesso(...) nas regras RLS, para que cada cliente
-- só veja os seus dados. Visitantes sem login não têm acesso.
-- =========================================================

-- ---------- Utilitários ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------- Administradores da plataforma (BRAViin) ----------
create table public.plataforma_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.plataforma_admins enable row level security;

-- ---------- Organizações (clientes) ----------
create table public.organizacoes (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null,
  nif            text,
  tipo_produtor  text,
  morada         text,
  ano_referencia smallint default extract(year from now())::smallint,
  plano          text not null default 'base',
  ativo          boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger organizacoes_updated_at
  before update on public.organizacoes
  for each row execute function public.set_updated_at();
alter table public.organizacoes enable row level security;

-- ---------- Membros de cada organização ----------
create table public.membros (
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade,
  nome           text,
  papel          text not null default 'editor' check (papel in ('admin', 'editor', 'leitor')),
  created_at     timestamptz not null default now(),
  primary key (organizacao_id, user_id)
);
create index membros_user_id_idx on public.membros (user_id);
alter table public.membros enable row level security;

-- ---------- Funções de verificação (esquema privado, fora da API) ----------
create or replace function private.is_plataforma_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plataforma_admins a where a.user_id = (select auth.uid()));
$$;

-- É membro (ativo) da organização, com um dos papéis indicados (se dados)?
create or replace function private.tem_acesso(org uuid, papeis text[] default null)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.membros m
    join public.organizacoes o on o.id = m.organizacao_id and o.ativo
    where m.organizacao_id = org
      and m.user_id = (select auth.uid())
      and (papeis is null or m.papel = any (papeis))
  );
$$;

revoke execute on function private.is_plataforma_admin() from public, anon;
revoke execute on function private.tem_acesso(uuid, text[]) from public, anon;
grant execute on function private.is_plataforma_admin() to authenticated;
grant execute on function private.tem_acesso(uuid, text[]) to authenticated;

-- ---------- Permissões base (o acesso por linha é decidido pelo RLS) ----------
grant select on public.plataforma_admins to authenticated;
grant select, insert, update, delete on public.organizacoes to authenticated;
grant select, insert, update, delete on public.membros to authenticated;
revoke all on public.plataforma_admins, public.organizacoes, public.membros from anon;

-- ---------- Regras de acesso (RLS) ----------
create policy "plataforma_admins: ver o próprio"
  on public.plataforma_admins for select to authenticated
  using (user_id = (select auth.uid()));

create policy "organizacoes: ver"
  on public.organizacoes for select to authenticated
  using ((select private.tem_acesso(id)) or (select private.is_plataforma_admin()));
create policy "organizacoes: criar (plataforma)"
  on public.organizacoes for insert to authenticated
  with check ((select private.is_plataforma_admin()));
create policy "organizacoes: alterar (admin)"
  on public.organizacoes for update to authenticated
  using ((select private.tem_acesso(id, array['admin'])) or (select private.is_plataforma_admin()))
  with check ((select private.tem_acesso(id, array['admin'])) or (select private.is_plataforma_admin()));
create policy "organizacoes: apagar (plataforma)"
  on public.organizacoes for delete to authenticated
  using ((select private.is_plataforma_admin()));

create policy "membros: ver"
  on public.membros for select to authenticated
  using ((select private.tem_acesso(organizacao_id)) or (select private.is_plataforma_admin()));
create policy "membros: criar (admin)"
  on public.membros for insert to authenticated
  with check ((select private.tem_acesso(organizacao_id, array['admin'])) or (select private.is_plataforma_admin()));
create policy "membros: alterar (admin)"
  on public.membros for update to authenticated
  using ((select private.tem_acesso(organizacao_id, array['admin'])) or (select private.is_plataforma_admin()))
  with check ((select private.tem_acesso(organizacao_id, array['admin'])) or (select private.is_plataforma_admin()));
create policy "membros: apagar (admin)"
  on public.membros for delete to authenticated
  using ((select private.tem_acesso(organizacao_id, array['admin'])) or (select private.is_plataforma_admin()));
