# Zelo — Motor de cotações

<p align="center">
  <img src="public/brand/zelo-readme-banner.svg" alt="Zelo — proteção veicular com quem te move" width="100%">
</p>

Aplicação web para registrar negociações de proteção veicular, calcular valores pela tabela operacional, gerar cotações imutáveis e compartilhar propostas públicas.

## Prévia do manual

<p align="center">
  <a href="docs/previews/manual-page-1.png"><img src="docs/previews/manual-page-1.png" alt="Capa do manual de cotação" width="30%"></a>
  <a href="docs/previews/manual-page-2.png"><img src="docs/previews/manual-page-2.png" alt="Manual: criar e ajustar uma cotação" width="30%"></a>
  <a href="docs/previews/manual-page-3.png"><img src="docs/previews/manual-page-3.png" alt="Manual: funil e administração" width="30%"></a>
</p>

## Tecnologias

- Next.js App Router, React e TypeScript
- Supabase Auth + PostgreSQL com Row Level Security
- Motor de cotação sem dependência de UI ou banco, com valores em centavos
- API pública FIPE com entrada manual como alternativa
- Identidade Zelo integrada do brand kit fornecido

## Pré-requisitos

- Node.js 22 ou superior
- Projeto Supabase com acesso ao SQL Editor e Auth
- npm

## Configuração local

1. Instale dependências com `npm install`.
2. Copie `.env.example` para `.env.local` e preencha:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA_CHAVE_ANON
   SUPABASE_SERVICE_ROLE_KEY=CHAVE_PRIVILEGIADA_SOMENTE_NO_SERVIDOR
   FIPE_API_URL=https://fipe.parallelum.com.br/api/v2
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

   `SUPABASE_SERVICE_ROLE_KEY` nunca recebe prefixo `NEXT_PUBLIC_` e nunca pode ser incluída no bundle do navegador.

3. No SQL Editor do Supabase, execute `supabase/migrations/202612160001_initial.sql`.
4. Importe os dados operacionais: `npm run seed`. O script calcula hash do `dados.json` e faz upsert no catálogo, então pode ser executado novamente sem duplicar registros.
5. Crie um usuário pelo Supabase Auth Dashboard. Para promover o primeiro administrador, execute uma vez no SQL Editor, substituindo e-mail e nome:

   ```sql
   insert into public.profiles (id, name, role, base_id, active)
   select id, 'Administrador Zelo', 'admin', null, true
   from auth.users where email = 'admin@seu-dominio.com'
   on conflict (id) do update set role = 'admin', active = true;
   ```

6. Inicie com `npm run dev` e acesse `http://localhost:3000`.

Os administradores podem criar contas de administrador e vendedor pela tela **Configuração → Usuários e permissões**. O vendedor fica associado a uma base.

### Contas de teste

No ambiente de teste, use as contas:

- Vendedor: `zelo.vendedor.teste@example.com`
- Administrador: `zelo.admin.teste@example.com`

As senhas são compartilhadas separadamente por um canal privado e não devem ser armazenadas neste repositório.

## Comandos

```bash
npm run dev       # desenvolvimento
npm run build     # build de produção
npm start         # servidor de produção depois do build
npm test          # casos P01–P10 e regras do motor
npm run lint      # lint do projeto
npm run seed      # importa/atualiza o catálogo do desafio
```

## Estrutura

- `src/app`: rotas, layouts e endpoints.
- `src/components`: shell e componentes de página reutilizáveis.
- `src/domain/quote-engine`: motor puro R1–R26 e testes de conferência.
- `src/server`: autenticação/perfil, criação de snapshot e acesso público à proposta.
- `src/lib`: cliente Supabase de servidor e navegador.
- `data/dados.json`: cópia de trabalho dos dados reais do desafio.
- `supabase/migrations`: esquema, RLS e RPC transacional de emissão.
- `public/brand`: logo, favicon, ícone e pattern copiados do kit Zelo.

## Segurança e proposta pública

Todas as rotas operacionais exigem sessão e perfil ativo. A configuração é restrita a administradores no servidor e no banco. O acesso público recebe um token aleatório; o banco guarda o hash para consulta pública e restringe o token em texto às consultas autenticadas. A rota pública devolve campos necessários para exibir a proposta e nunca reconsulta os preços atuais. Cotações têm snapshot imutável; correções criam nova cotação.

## Identidade e recursos pendentes

Foram integrados logotipos SVG, favicon, ícone de app, tokens de cor e pattern do brand kit. O kit recomenda Manrope e DM Sans, mas não inclui os arquivos `.woff/.woff2`; por isso, a interface declara essas famílias com fallback local. Os assets de imagem de apresentação e PDFs de marca permanecem como referência e não foram carregados no bundle.

## Publicação

Configure as variáveis no ambiente do hosting e no Supabase antes do deploy. Após deploy, importe o catálogo no banco de produção, crie usuários de teste pelos perfis e confira login, acesso anônimo à proposta, políticas RLS e FIPE. O repositório e o projeto de hosting ainda precisam de remote/contas próprios antes da publicação.

# Teste manual

O roteiro de login, páginas, componentes e casos numéricos está em [docs/TESTE-MANUAL.md](docs/TESTE-MANUAL.md). O sistema não oferece auto cadastro público: contas de teste são criadas pela administração e devem ter perfil ativo e base atribuída.
