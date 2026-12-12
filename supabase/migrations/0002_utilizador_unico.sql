-- =========================================================
-- 0002 · Plataforma de uso próprio (uma organização)
-- Substitui a estrutura multi-cliente da 0001 (estava vazia).
--
-- - autorizados: lista de contas que podem usar a app
--   (por agora só a dona; dá para juntar colegas mais tarde).
--   Mesmo que alguém consiga criar conta no Supabase, sem estar
--   nesta lista não vê nada.
-- - organizacao: os dados do produtor/detentor (uma linha).
--
-- As tabelas futuras usam a regra: to authenticated using (private.autorizado())
-- =========================================================

drop table if exists public.membros cascade;
drop table if exists public.organizacoes cascade;
drop table if exists public.plataforma_admins cascade;
drop function if exists private.tem_acesso(uuid, text[]);
drop function if exists private.is_plataforma_admin();

-- ---------- Contas autorizadas ----------
create table public.autorizados (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.autorizados enable row level security;

create or replace function private.autorizado()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.autorizados a where a.user_id = (select auth.uid()));
$$;
revoke execute on function private.autorizado() from public, anon;
grant execute on function private.autorizado() to authenticated;

-- Cada conta só consegue ver se ela própria está autorizada
grant select on public.autorizados to authenticated;
revoke all on public.autorizados from anon;
create policy "autorizados: ver o próprio"
  on public.autorizados for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- Dados da organização (produtor/detentor) ----------
create table public.organizacao (
  id             smallint primary key default 1 check (id = 1),
  nome           text,
  nif            text,
  tipo_produtor  text,
  morada         text,
  ano_referencia smallint default extract(year from now())::smallint,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger organizacao_updated_at
  before update on public.organizacao
  for each row execute function public.set_updated_at();
insert into public.organizacao (id) values (1);

alter table public.organizacao enable row level security;
grant select, update on public.organizacao to authenticated;
revoke all on public.organizacao from anon;

create policy "organizacao: ler"
  on public.organizacao for select to authenticated
  using ((select private.autorizado()));
create policy "organizacao: alterar"
  on public.organizacao for update to authenticated
  using ((select private.autorizado())) with check ((select private.autorizado()));
