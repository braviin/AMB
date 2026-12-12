# Gestão de Resíduos — BRAViin

Plataforma para gerir resíduos produzidos em estabelecimentos próprios e em obras/instalações de clientes, as e-GAR que os acompanham e o orçamento disponível.

## Tecnologia

- **Frontend:** HTML, CSS e JavaScript simples (sem passo de compilação).
- **Base de dados e login:** [Supabase](https://supabase.com) (Postgres + Auth).
- **Código:** GitHub.

## Estrutura

```
index.html          Página principal (barra lateral + área central)
css/styles.css      Estilos e cores da marca
js/config.js        URL e chave pública do Supabase
js/app.js           Menu, navegação, login e páginas
assets/             Logótipos
supabase/migrations Scripts SQL da base de dados (por ordem)
```

## Acesso

Plataforma de uso próprio, no projeto Supabase **AMB**.

- `autorizados` — contas que podem usar a app. Quem não estiver nesta lista não vê nenhum dado, mesmo que tenha conta no Supabase.
- `organizacao` — dados do produtor/detentor (uma linha).
- As tabelas de dados usam a regra RLS `private.autorizado()`.

Para dar acesso a uma conta (criada em *Authentication → Users*):

```sql
insert into public.autorizados (user_id)
select id from auth.users where email = 'email@exemplo.pt';
```

## Configuração

1. `js/config.js` tem o **Project URL** e a chave pública (anon) do Supabase.
2. Os scripts de `supabase/migrations/` são aplicados por ordem.
3. No Supabase, em *Authentication → Sign In / Providers*, desativar novos registos; os utilizadores são criados em *Authentication → Users*.
4. Abrir `index.html` no browser.
