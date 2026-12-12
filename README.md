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

## Modelo multi-cliente

A app é vendida a vários clientes a partir de um único projeto Supabase (**AMB**).

- `organizacoes` — cada cliente é uma organização (NIF, nome, tipo de produtor, plano, ativo).
- `membros` — utilizadores de cada organização, com papel `admin`, `editor` ou `leitor`.
- `plataforma_admins` — administradores da plataforma (BRAViin), que criam e gerem organizações.
- Todas as tabelas de dados terão `organizacao_id`; as regras RLS garantem que cada cliente só vê os seus dados.
- Uma organização com `ativo = false` perde o acesso (ex.: subscrição terminada).

## Configuração

1. `js/config.js` tem o **Project URL** e a chave pública (anon) do Supabase.
2. Os scripts de `supabase/migrations/` são aplicados por ordem.
3. No Supabase, em *Authentication → Sign In / Providers*, desativar novos registos; os utilizadores são criados em *Authentication → Users*.
4. Abrir `index.html` no browser.
