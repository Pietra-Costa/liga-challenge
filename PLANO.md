# Plano de desenvolvimento — Motor de cotações Liga

Esta revisão transforma os requisitos do playbook, de `dados.json`, do PDF do desafio e das instruções de revisão final em um roteiro executável. O playbook e os dados reais são a referência principal para regras e resultados; o PDF é referência dos casos/visuais e deve ser confrontado com os casos versionados em `dados.json` antes de fechar qualquer divergência. Instruções de planejamento (arquitetura, componentes e cronograma) vêm da solicitação do usuário; requisitos funcionais e critérios de reprovação vêm do desafio. Decisões técnicas neste documento são propostas, não regras do negócio.

**Escopo deste arquivo:** planejamento técnico revisado com base no playbook, dados reais, PDF de teste e revisão final. A estimativa considera a data atual de 16/12/2026, entrega em 17/12/2026 às 19h de Brasília e disponibilidade limitada em 16/12. O brand kit foi localizado e inspecionado; seus assets reais e as lacunas encontradas estão registrados na seção 15 e em `docs/BRAND-ASSETS.md`.

## 1. Resultado esperado

Entregar um sistema web utilizável para o vendedor conduzir uma negociação desde o cadastro do cliente e do veículo até uma proposta pública, responsiva e compartilhável. O sistema deve persistir negociações e cotações imutáveis, calcular preços usando os dados reais de `dados.json`, permitir gestão administrativa autenticada e publicar o app e seu repositório público dentro do prazo indicado no material do teste.

### Requisitos que não podem ser negociados

- A negociação percorre cliente → veículo → cotação → ajustes → proposta → funil sem bloqueios artificiais.
- Todo controle acionável tem comportamento real, estado de carregamento e retorno de sucesso ou erro.
- Nenhum usuário não autenticado pode ver nem alterar Configuração; nenhuma chave privilegiada chega ao navegador.
- Todos os dados de operação fornecidos são importados: 5 regionais, 8 bases, 6 categorias, 26 serviços, 5 adicionais, 3 planos, 6 tabelas e as listas de veículos (aproximadamente 16 mil modelos), além dos casos de conferência.
- Todo valor monetário é armazenado e calculado em centavos inteiros; datas de negócio são `AAAA-MM-DD`.
- Os 10 casos de conferência e casos adicionais das regras devem passar ao centavo.
- Uma cotação gravada, inclusive uma fora da tabela, é um retrato que não é recalculado quando a configuração mudar.
- A proposta abre sem login, funciona no celular, tem identidade de marca e validade de sete dias.
- Entregar aplicação publicada, repositório GitHub público, manual curto com imagens, acessos de teste por perfil quando aplicável, README e observações de escopo.
- Os commits devem registrar Claude ou Codex como autor ou coautor. Nunca versionar `.env`, segredos ou chave de serviço Supabase.

## 2. Decisões técnicas propostas

Como o repositório de trabalho está inicialmente vazio, recomenda-se uma aplicação única para reduzir integração e simplificar publicação. A identidade visual já foi criada pelo usuário; o trabalho de design é integrá-la, nunca recriá-la:

- **Aplicação:** Next.js com TypeScript, React e App Router; páginas e endpoints no mesmo deploy.
- **Persistência e autenticação:** Supabase (Postgres + Auth), com políticas RLS; chave `service_role` apenas em código de servidor e variáveis de ambiente.
- **Validação:** schemas TypeScript compartilhados (por exemplo, Zod) na fronteira de formulários e endpoints.
- **Estilo:** CSS Modules ou Tailwind mapeado aos tokens encontrados no brand kit; não escolher paleta/tipografia genérica antes de inspecionar o material.
- **Hospedagem:** Vercel ou serviço equivalente compatível com Next.js; Supabase para banco e autenticação.
- **Integração FIPE:** chamadas a `https://fipe.parallelum.com.br/api/v2` do servidor, com tratamento de limite/indisponibilidade; edição manual de valor FIPE sempre disponível.

Essas são escolhas recomendadas, não exigências do desafio. Antes da implementação, verificar versões atuais compatíveis e disponibilidade de contas/serviços. Não acoplar o motor de cálculo ao framework, ao banco ou à API FIPE.

## 3. Arquitetura de pastas

```text
src/
  app/
    (auth)/login/page.tsx
    (app)/layout.tsx
    (app)/inicio/page.tsx
    (app)/negociacoes/page.tsx
    (app)/negociacoes/nova/page.tsx
    (app)/negociacoes/[id]/page.tsx
    (app)/cotacoes/page.tsx
    (app)/configuracao/{regionais,bases,servicos,adicionais,planos,tabelas,usuarios}/page.tsx
    proposta/[token]/page.tsx
    api/fipe/**/route.ts
    api/negociacoes/**/route.ts
    api/cotacoes/**/route.ts
  sections/             # composição visual grande, específica de uma rota
    dashboard/
    negotiations/
    customers/
    vehicles/
    quotations/
    proposals/
    pipeline/
    settings/
  components/
    ui/                 # Button, Input, Select, Card, Modal, etc.
    forms/              # FormField e entradas reutilizáveis
    layout/             # Sidebar, Topbar, PageHeader, PageContainer
    data-display/       # DataTable, Pagination, StatCard, FilterBar
    feedback/           # LoadingState, ErrorState, EmptyState, Toast
    business/           # PlanCard, AddonSelector, ProposalDocument etc.
  features/             # orquestração de casos de uso/hooks por capacidade
    authentication/
    customers/
    vehicles/
    fipe/
    quotations/
    negotiations/
    proposals/
    pipeline/
    settings/
  domain/
    quotation/          # regras puras e resultado tipado
    pricing/             # dinheiro e políticas de cálculo
    vehicle/             # normalização e resolução de categoria
    customer/
    negotiation/
  hooks/                 # somente hooks compartilhados entre features
  lib/
    supabase/           # criação do cliente server/browser e sessão
    fipe/               # transporte/adaptador API, fora dos componentes
    format/              # formatadores puros de moeda/data
  db/migrations/
  types/
    database.ts
    api.ts
  styles/
    tokens/              # tokens mapeados do brand kit
    themes/
    globals.css
docs/
  MANUAL.md             # instruções concisas e imagens do fluxo
  imagens/
scripts/
  importar-dados.*
```

**Responsabilidade das pastas:** `app` contém rotas, layouts, loading/error boundaries e composição da página; regra de negócio não mora em `page.tsx`. `sections` contém grandes blocos de tela específicos de rota, compostos por features e componentes; não duplicam casos de uso. `components/ui` fornece controles visuais básicos; `forms` padroniza campos e controles de entrada; `layout` fornece estrutura compartilhada; `data-display` fornece tabelas/listas/cards de informação; `feedback` apresenta carregamento, erro, aviso, confirmação e vazio; `business` contém componentes reutilizáveis que representam conceitos de negócio, mas só apresentam dados e emitem callbacks. `features` orquestra casos de uso, estado e hooks específicos, valida entradas e chama serviços; `domain` contém políticas e cálculos puros independentes de React/Supabase; `hooks` só recebe lógica compartilhada por mais de uma feature. `lib` contém integrações de infraestrutura (Supabase, FIPE, formatação, datas); `types` guarda contratos compartilhados que não pertencem claramente a uma feature; tipos locais permanecem perto do módulo. `styles` contém tokens, temas, estilos globais e fontes provenientes do kit. `db/migrations` guarda esquema; `scripts` guarda importação/reconciliação de dados. Não duplicar responsabilidade entre `sections` e `features`: sections compõem UI; features executam interação/caso de uso.

## 4. Componentes e limites de responsabilidade

- **UI base:** componentes acessíveis e reaproveitáveis com foco/teclado, estados disabled/loading/error e variantes visuais consistentes.
- **Formulário de negociação:** agrupa cliente e veículo, valida por etapa, preserva valores ao voltar e não cria cotação implicitamente.
- **Busca FIPE:** selects encadeados para tipo/marca/modelo/ano e preenchimento do valor; campo manual com indicação de origem do valor. API indisponível não impede a negociação.
- **Comparador de planos:** recebe resultado do motor já calculado; exibe mensalidade, adesão, participação, rastreador, serviços e adicionais exatamente na ordem recebida.
- **Ajustes de cotação:** adicionais independentes por plano, cupom nas opções permitidas e adesão negociada por plano; não permite editar mensalidade.
- **Documento de proposta:** renderiza exclusivamente o snapshot persistido, com identidade visual, validade, dados do veículo, opções e CTA de contato/WhatsApp com mensagem preenchida.
- **Funil:** cartões por etapa, ações acessíveis para mover etapa e abrir detalhes; cada mudança salva no servidor e informa falha.
- **Administração:** formulários de edição para regionais/UFs, bases/regionais, serviços, adicionais/preços, planos/composições regionais e tabelas/vigências/faixas. Importação/lista de veículos pode permanecer sem editor, conforme permitido.
- **Serviços de aplicação:** orquestram autorização, persistência e transações; não duplicam cálculo.

## 5. Modelo de dados sugerido

Normalizar os dados editáveis em tabelas relacionais e manter a lista de veículos numa estrutura consultável por tabela e categoria. Adicionar índices para consultas frequentes e chaves estrangeiras para consistência.

| Entidade | Dados principais e observações |
|---|---|
| `profiles` | ID vinculado ao Supabase Auth, nome, perfil `admin` ou `vendedor`, ativo. |
| `regionals` / `regional_ufs` | ID, nome, conjunto único de UFs. |
| `bases` / `base_regionals` | Nome, público e regionais atendidas. |
| `categories` | ID, tipo de veículo e valor de desempate. |
| `services` | ID, nome e tipo. |
| `add_ons` | ID, nome, preço padrão em centavos e conflitos. |
| `plans` / `plan_regions` / `plan_services` / `plan_add_ons` | Plano, ordem, regionais, composição e preços por regional; preservar ordem e detalhes. |
| `price_tables` | ID, regional, vigência inclusiva, adesão padrão, lista associada e tetos. |
| `price_tiers` | Tabela, categoria, limites FIPE, adesão opcional, participação, rastreador e mensalidades por plano. |
| `vehicle_lists` / `vehicle_entries` | Versões e famílias, categoria, marca, ano mínimo, lista/tabela de origem. Importar sem truncar nem perder acentos originais. |
| `negotiations` | Cliente, contato, veículo, vendedor, base, UF, etapa de funil, estado/categoria/motivo corrente e timestamps. |
| `quotes` | Número sequencial, negociação, autor, data/hora, validade, status, JSONB imutável de snapshot e token público aleatório não sequencial. |
| `quote_plans` (opcional) | Alternativa relacional para indexação; snapshot JSONB ainda é a fonte de verdade do documento histórico. |
| `pipeline_events` (opcional) | Histórico de etapa, autor, data e etapa anterior/nova para auditoria. |

Garantir unicidade do número de cotação via sequence/identity transacional; não gerar número no navegador. Restringir leitura pública a uma função/rota que busque a proposta pelo token e devolva apenas campos públicos do snapshot. Nunca expor dados de contato além do necessário para exibir/enviar a proposta.

## 6. Motor de cotação isolado (R1–R26)

Implementar `calculateQuote(input, catalog): QuoteResult` como função pura, determinística e sem acesso à rede/DB. Recebe cópias dos dados relevantes e devolve um resultado tipado: `erro`, `fora_da_tabela` ou `ok`. Erros têm códigos (`uf_sem_regional`, `uf_obrigatoria`, `regional_fora_da_base`, `base_inexistente`, `sem_tabela_vigente`, `sem_plano_na_faixa`, `plano_indisponivel`, `adicionais_conflitantes`, `entrada_invalida`) e mensagem de apresentação separada.

Ordem a implementar e preservar:

1. Validar a entrada, base e tipo. Resolver regional pela UF sem diferenciar caixa; sem UF, aceitar apenas base de uma regional; validar que a base atende a regional (R1–R3).
2. Encontrar tabela da regional cuja vigência inclusiva contém a data; selecionar `vigente_de` mais recente em caso de sobreposição; falhar sem tabela (R4).
3. Para caminhão, atribuir categoria caminhão diretamente. Para carro/moto, procurar apenas nas categorias permitidas e na lista vinculada à tabela selecionada (R5–R6).
4. Normalizar marca/modelo removendo diacríticos, convertendo para maiúsculas e removendo tudo menos letras/números. Priorizar versão exata sobre família; entre famílias, maior prefixo; entre categorias, menor desempate. Respeitar ano mínimo quando ano informado (R7–R9).
5. Distinguir categoria não coberta, categoria sem faixa e valor acima do teto. Localizar faixa com limites inclusivos e nunca substituir valor acima do teto pelo teto (R10–R11).
6. Expor apenas planos com preço na faixa e região atendida, ordenados por `ordem`; validar plano escolhido (R12–R13).
7. Determinar adesão da faixa ou padrão da tabela; calcular participação fixa ou percentual em bps sobre FIPE com divisão inteira e arredondamento meio centavo para cima; passar rastreador como booleano informativo (R14–R17).
8. Montar serviços e adicionais pela composição do plano na regional. Ignorar IDs marcados que não estejam nessa composição; validar conflitos entre adicionais disponíveis; somar somente adicionais daquele plano (R18–R21).
9. Validar cupom em `5 | 10 | 15`; aplicá-lo sobre mensalidade de tabela mais adicionais e arredondar meio centavo para cima. Nunca alterar adesão ou participação. Validar adesão combinada não negativa, guardando original e final por plano. Mensalidade permanece somente derivada (R22–R24).
10. Calcular validade pela data da cotação + 7 dias, usando calendário/datas sem deslocamento de fuso. Na persistência, capturar todos os dados e textos exibidos em snapshot imutável, inclusive para fora da tabela (R25–R26).

Para arredondar sem ponto flutuante, usar inteiro: `floor((numerador + denominador / 2) / denominador)` para numeradores não negativos. A participação percentual usa `FIPE_centavos * bps / 10_000`; cupom usa `subtotal_centavos * (100 - cupom_pct) / 100`. Centralizar a função de cálculo monetário e não formatar/parsear valores monetários entre etapas.

Mapa de saída e testes: R1–R3 ficam no resolvedor base/regional, com códigos de erro de mesmo nome; R4 no resolvedor de tabela com `sem_tabela_vigente`; R5–R9 no resolvedor de veículo, com `nao_coberto` e `ano_nao_coberto` como motivos fora da tabela (ano ausente não reprova o veículo); R10–R11 no resolvedor de categoria/faixa, com `sem_faixa` e `acima_do_teto` mais teto; R12–R13 no seletor de plano (`sem_plano_na_faixa`, `plano_indisponivel`); R14–R17 no serviço monetário (`participacao` com valor e bps ou valor fixo; `cobra_rastreador` sem custo); R18–R21 no montador de composição/validador (`adicionais_conflitantes`, IDs fora da composição ignorados); R22–R24 no cálculo de valores (`entrada_invalida` para cupom fora da lista/adesão negativa, mensalidade apenas derivada); R25 no validador de validade de calendário; R26 no caso de uso transacional de persistência. Cada grupo tem teste unitário de sucesso, borda e erro, e R26 tem integração de leitura após mutação do catálogo.

Na R8, versão exata ganha de toda família; entre famílias candidatas ganha a chave normalizada mais longa; persistindo empate entre categorias, menor `categorias[].desempate`. Se houver versão exata em mais de uma categoria, usar desempate entre essas categorias. Em R9, só validar ano mínimo se ano foi informado. Resultado fora da tabela é distinto de erro de entrada/negócio e precisa ser gravado sem planos conforme R26.

## 7. Contratos de aplicação

- `POST /api/negociacoes`: validar e criar negociação e veículo associados ao usuário autenticado.
- `POST /api/cotacoes/simular`: executar cálculo sem persistir, para atualizar a comparação quando ajustes mudarem.
- `POST /api/negociacoes/:id/cotacoes`: recalcular/validar no servidor e gravar snapshot imutável em transação, com número sequencial e token público; nunca confiar no resultado calculado pelo browser.
- `GET /api/propostas/:token`: retornar snapshot público da proposta sem sessão. Token aleatório, não enumerável e com entropia suficiente.
- `PATCH /api/negociacoes/:id/etapa`: validar transição/etapa e autorização; persistir para refletir no funil.
- Rotas de configuração: somente admin; validar permissões no servidor além de RLS. Mutação de configuração cria novos valores/versionamento sem editar snapshots antigos.
- Rotas FIPE: proxy com timeout, validação de parâmetros, tratamento de rate limit e mensagens acionáveis. Campo manual segue disponível.

Toda rota deve validar autenticação/permissão no servidor, schema de entrada, limites de paginação, erros conhecidos e logs sem PII desnecessária. Operações que geram cotação precisam ser idempotentes quando houver retry, para não criar cópias acidentais.

## 8. Fluxo de telas do vendedor

1. **Login:** autenticação, recuperação de sessão e saída. Sem sessão, redirecionar para login; tela pública de proposta é exceção intencional.
2. **Início:** contagens derivadas das negociações reais do usuário/equipe e atalhos para nova negociação, funil e histórico.
3. **Nova negociação — cliente:** nome obrigatório, celular e e-mail validados; aceitar telefone como canal principal conforme decisão de produto.
4. **Veículo:** placa, tipo, marca, modelo, ano, UF de circulação e FIPE. UF recebe destaque e contexto, pois determina regional. Busca API e entrada manual suportadas.
5. **Simulação:** erros e fora da tabela explicados com motivo; em sucesso, planos lado a lado em desktop e empilhados em celular.
6. **Ajustes:** selecionar plano, escolher adicionais por plano, cupom válido e adesão negociada; atualização de totais imediata, sempre confirmada pelo servidor ao gravar.
7. **Revisão e emissão:** confirmar valores e dados; criar cotação gravada uma única vez; exibir número e link público copiado/compartilhado.
8. **Proposta:** documento visual com marca, cliente/veículo, data/validade, plano selecionado, cobertura, valores, participação e rastreador. Mensagem de WhatsApp deve usar URL codificada e ação real.
9. **Funil/histórico:** localizar negociação/cotação, abrir proposta, avançar etapa e consultar snapshot original.

Adicionar estados vazios úteis, confirmação para ações que alterem estágio, prevenção de duplo clique, feedback de cópia/compartilhamento e layout responsivo. As telas administrativas recebem tabelas com busca/filtros, formulário de criação/edição, validação, salvamento e confirmação clara.

## 9. Integração do brand kit e experiência

**Não criar naming, posicionamento, logotipo ou identidade visual.** O brand kit Zelo já foi inspecionado: usar as variações reais de logo, símbolo, ícone/favicon e padrão de fluxo, mapear as cores e tipografia oficiais em tokens e aplicar a identidade na área autenticada e na proposta pública. Os arquivos disponíveis foram copiados para `public/brand/`; as fontes tipográficas não vieram no kit e precisam ser obtidas/licenciadas antes de usar os nomes Manrope e DM Sans em produção. Não inventar assets substitutos nem afirmar vínculo com seguradora.

Mapear valores reais para CSS custom properties/tokens tipados, por exemplo `--color-brand-*`, `--font-*`, `--space-*`, `--radius-*`, `--shadow-*`; os nomes e valores definitivos dependem do kit. Componentes consomem tokens, nunca valores repetidos hard-coded. A proposta deve ter aparência de documento comercial, hierarquia clara, preços em BRL, validade destacada e versão para impressão, usando os assets oficiais. Não prometer cobertura que não conste dos serviços/composição.

Desenhar mobile-first: formulários com alvos de toque adequados, comparador em cartões sem rolagem horizontal obrigatória, CTAs persistentes apenas quando não ocultarem conteúdo, tipografia legível e estados de erro junto aos campos. Seguir semântica HTML e acessibilidade básica (labels, foco visível, contraste, navegação por teclado).

## 10. Sequência de implementação

### Fase 0 — Fundação e validação de dados

- Confirmar stack e contas disponíveis, criar Next.js/TypeScript, lint/format, `.env.example`, README inicial e migrations.
- Inspecionar `dados.json`, registrar versão/hash, validar estrutura e referências; preparar importador repetível e idempotente.
- Confirmar o inventário já realizado do brand kit, validar tokens e aplicar os assets fornecidos (não redesenhar a marca); definir modelos de domínio e contratos de erro.

**Saída:** app inicia localmente, banco migra, importador carrega dados sem duplicar, contagens e integridade conferidas.

### Fase 1 — Domínio de cotação

- Implementar normalização, seleção de regional/tabela/categoria/faixa/plano, cálculo centavo a centavo e snapshots.
- Incluir todos os 10 casos fornecidos como testes de regressão e casos-limite por regra (vigência inclusiva e sobreposição, limites de faixa, ano mínimo, conflitos, cupom e arredondamentos, UF ausente/desconhecida, veículo sem cobertura, caminhão/van).
- Comparar cada campo de saída importante, não apenas o status ou os valores principais.

**Saída:** motor puro, determinístico e coberto por exemplos de negócio. Bloqueador: não iniciar fluxo visual como substituto do cálculo correto.

### Fase 2 — Autenticação, autorização e dados reais

- Criar login e perfis admin/vendedor; políticas RLS por proprietário/equipe e por função.
- Importar categorias, regionais, bases, composições, preços e listas; permitir reimportação segura.
- Proteger rotas/ações no servidor e confirmar isolamento entre sessão pública, vendedor e administrador.

**Saída:** aplicação autenticada, catálogo consultável, configuração inacessível a anônimos e vendedores sem permissão.

### Fase 3 — Negociação ponta a ponta

- Criar dashboard mínimo, cadastro de cliente/veículo, busca FIPE com fallback manual, simulação e ajuste dos planos.
- Persistir negociação e cotação snapshot em transação; incluir resposta fora da tabela sem planos e motivo.
- Implementar proposta pública responsiva, compartilhamento WhatsApp/link e ações de funil.

**Saída:** percurso completo reproduzível sem dados fixos de demonstração.

### Fase 4 — Configuração administrativa

- Entregar CRUDs editáveis exigidos e validação para vigências/faixas/composições.
- Garantir que alterações só afetam cotações novas; adicionar confirmação e mensagens em ações de salvamento/exclusão.

**Saída:** administrador consegue manter os dados editáveis pela interface sem intervenção no código.

### Fase 5 — Acabamento, documentação e publicação

- Integrar a identidade visual existente, responsividade, proposta imprimível, empty/error/loading states e revisão de cada botão.
- Escrever README para instalação/configuração/importação/execução e manual de uso com screenshots reais.
- Implantar banco e app, importar dados de produção, criar usuários avaliadores por perfil, testar acesso anônimo e link público.
- Conferir repositório público, commits com Codex/Claude como autor ou coautor e ausência de segredos.

**Saída:** pacote de entrega completo conforme checklist do teste.

## 11. Plano de verificação e critérios de aceite

| Área | Aceite verificável |
|---|---|
| Importação | Contagens esperadas e referências válidas; reimportação não duplica; listas de veículos consultáveis por tabela/categoria/marca. |
| Regras | P01–P10 passam ao centavo; testes adicionais exercitam todas R1–R26 e os erros nomeados. |
| Snapshot | Depois de alterar tabela/plano/adicional, proposta/cotação antiga mantém os mesmos valores, rótulos e serviços. |
| Segurança | Anônimo não acessa aplicação/configuração; vendedor não altera configuração; admin autorizado; token público dá acesso apenas à proposta específica; nenhum segredo no bundle/repositório. |
| Fluxo | Usuário autenticado cria cliente+veículo, cota, ajusta, emite, abre e compartilha proposta e encontra negociação no funil. |
| Interação | Cada botão/link/controle altera estado, navega ou executa ação documentada; erros de rede/salvamento ficam visíveis e permitem recuperação. |
| Proposta | Abre sem login, não vaza outros registros, mostra marca, validade, valores corretos e lê bem em viewport móvel. |
| Publicação | Link abre em janela anônima, credenciais de teste funcionam, tabelas carregadas, README e manual disponíveis, GitHub público. |

Verificação manual de cada fluxo é necessária além dos testes automatizados; não marcar item como concluído só porque a rota ou componente existe.

## 12. Riscos e mitigação

- **Dataset grande/listas textuais:** evitar carregá-las integralmente em cada consulta; indexar marca normalizada e selecionar apenas tabela/categorias relevantes. Importador deve detectar linhas/referências inválidas.
- **Limite da FIPE:** timeout, mensagens úteis e valor manual; a cotação não depende da API para funcionar.
- **Arredondamento e bordas:** centavos inteiros, limites inclusivos e testes explícitos; proibir `Number` com frações monetárias.
- **Fuso horário:** tratar data de cotação como data local de negócio e timestamp de criação como instante UTC; validade por data-calendário sem conversão que desloque o dia.
- **Alteração futura de catálogo:** snapshot completo imutável; associar tabela/faixa de origem e versionar migrações/configuração.
- **Acesso público:** token criptograficamente aleatório, rate limiting razoável e payload mínimo; não usar ID sequencial como URL pública.
- **Prazo:** entregar primeiro motor, segurança, fluxo essencial e proposta; administração completa e refinamento vêm após caminho crítico, sem remover as exigências do manual.

## 13. Revisão crítica do plano anterior

### Manter

- Next.js + TypeScript + Supabase continua uma escolha direta para rotas autenticadas, Postgres, Auth, RLS e proposta pública no mesmo deploy.
- Motor de cotação puro, em centavos, snapshot histórico, fallback manual da FIPE, importador idempotente e separação entre UI/domínio/infra permanecem centrais.
- A estrutura precisa continuar enxuta: não criar microsserviços, filas, CQRS, event sourcing ou camadas de repositório cerimoniais para este prazo.

### Corrigir

- O plano anterior propunha criar uma marca; isso conflita com a informação de que a identidade já foi criada. Agora prevê apenas inspecionar/integrar o ZIP real.
- O plano citava componentes sem especificar contratos. A seção 17 detalha as props, callbacks e controle dos componentes necessários.
- Administração e identidade tinham risco de parecer acabamento. O desafio exige CRUD editável de configuração e o brand kit deve ser integrado; não tratar os requisitos de reprovação como opcionais.
- Não usar suposta importação em tabelas relacionais para cada detalhe se JSONB/estrutura existente resolver sem perda. A decisão recomendada é relacional para catálogo editável e snapshot JSONB imutável para histórico.
- Sequência de banco não garante numeração comercial sem lacunas. O número sequencial é identificador crescente, com lacunas permitidas; não prometer consecutividade sem lacunas.

### Simplificar/remover

- Remover `quote_plans` e `pipeline_events` do caminho P0 salvo necessidade demonstrada: snapshot completo em `quotes` e campos `stage/updated_at` cobrem o fluxo essencial. Histórico detalhado do pipeline fica P2.
- Não implementar abstração genérica de CRUD ou filtros para todas as páginas. Construir formulários explícitos para o conjunto requerido, reaproveitando controles e validação comuns.
- Não manter tipos e schemas duplicados em `types`, `features` e `domain`: tipo de domínio perto do domínio; tipo de tela/DTO perto da feature; `types` só para contratos realmente compartilhados.

## 14. Contratos tipados de componentes

Os tipos a seguir definem a API pública planejada, não são código do sistema. Regra geral: componentes de campo e seletores são controlados (`value/checked` + callback); não oferecer `value` e `defaultValue` simultaneamente. Componentes compostos mantêm apenas estado efêmero de interação (ex.: modal aberto quando controlado, foco, menu); estado de negócio pertence à feature. Todos recebem props explícitas e callbacks com valores específicos. Ícones são `React.ReactNode`; todos os controles devem encaminhar atributos acessíveis, `id`, `aria-*` e `className` quando pertinente, sem espalhar eventos DOM se um valor simples bastar.

### Tipos compartilhados de apresentação

```ts
type IconNode = React.ReactNode;
type FieldChange = (value: string) => void;
type FieldSize = 'sm' | 'md' | 'lg';
type FieldError = string | undefined;
type SelectOption = { label: string; value: string; disabled?: boolean };
type BreadcrumbItem = { label: string; href?: string };
type UserSummary = { id: string; name: string; email: string; role: 'admin' | 'seller' };
```

### UI básica e formulário

| Componente e responsabilidade | Interface pública e comportamento |
|---|---|
| `Button` — ação acessível, variantes da identidade | `type ButtonProps = { children: React.ReactNode; variant?: 'primary'|'secondary'|'outline'|'ghost'|'danger'; size?: FieldSize; type?: 'button'|'submit'|'reset'; disabled?: boolean; loading?: boolean; fullWidth?: boolean; leftIcon?: IconNode; rightIcon?: IconNode; onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void; className?: string }`. Defaults: `primary`, `md`, `button`, false nos booleanos. Loading implica `disabled`, `aria-busy=true`, spinner e bloqueio de repetição; manter nome acessível. |
| `Input` — texto/valor simples controlado | `type InputProps = { id: string; name: string; label: string; value: string; onChange: FieldChange; onBlur?: () => void; placeholder?: string; type?: React.HTMLInputTypeAttribute; error?: FieldError; helperText?: string; disabled?: boolean; readOnly?: boolean; required?: boolean; leftIcon?: IconNode; rightIcon?: IconNode; maxLength?: number; autoComplete?: string; className?: string }`. Default `type='text'`. Label sempre ligado ao `id`; erro liga via `aria-describedby`. Não há `defaultValue` no componente controlado. |
| `Textarea` — texto multilinha | `type TextareaProps = { id: string; name: string; label: string; value: string; onChange: FieldChange; placeholder?: string; rows?: number; maxLength?: number; error?: FieldError; helperText?: string; disabled?: boolean; required?: boolean; resize?: 'none'|'vertical'|'horizontal'|'both' }`. Defaults `rows=4`, `resize='vertical'`. |
| `Select` — seleção de valor tipado como string | `type SelectProps = { id: string; name: string; label: string; value: string; options: readonly SelectOption[]; onChange: (value: string) => void; placeholder?: string; error?: FieldError; helperText?: string; disabled?: boolean; required?: boolean; clearable?: boolean }`. Callback recebe valor selecionado (ou `''` ao limpar), nunca objeto de evento; placeholder é opção vazia e não valor válido quando `required`. |
| `Checkbox` — escolha booleana controlada | `type CheckboxProps = { id: string; name: string; checked: boolean; onChange: (checked: boolean) => void; label: string; description?: string; disabled?: boolean; error?: FieldError }`. Callback recebe boolean. |
| `Badge` — estado/etiqueta curta | `type BadgeProps = { children: React.ReactNode; variant?: 'default'|'success'|'warning'|'danger'|'info'; size?: 'sm'|'md'; className?: string }`. Default `default`, `sm`; não interativo. |
| `Card` — contêiner visual composável | `type CardProps = { children: React.ReactNode; title?: string; description?: string; header?: React.ReactNode; footer?: React.ReactNode; variant?: 'default'|'outlined'|'elevated'; padding?: 'none'|'sm'|'md'|'lg'; className?: string }`. Defaults `default`, `md`; `header` substitui composição automática title/description quando fornecido. |
| `Modal` — diálogo controlado | `type ModalProps = { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode; size?: 'sm'|'md'|'lg'|'full'; closeOnOverlayClick?: boolean; closeOnEscape?: boolean; loading?: boolean }`. Defaults `md`, close on overlay/Escape true. Toda solicitação de fechar chama `onOpenChange(false)`; com loading bloqueia fechamento acidental/ações concorrentes. Deve gerir foco, `role=dialog`, `aria-modal` e retorno de foco. |
| `Tooltip` — dica complementar | `type TooltipProps = { content: React.ReactNode; children: React.ReactElement; side?: 'top'|'right'|'bottom'|'left'; disabled?: boolean }`. Default `top`; conteúdo disponível por foco/hover, nunca única fonte de informação essencial. |
| `Separator` — separador semântico | `type SeparatorProps = { orientation?: 'horizontal'|'vertical'; className?: string }`. Default horizontal; semântica `separator`. |
| `FormField` — rótulo, descrição, erro e controle | `type FormFieldProps = { label: string; htmlFor: string; description?: string; error?: FieldError; required?: boolean; children: React.ReactNode }`. Controlado pelo input filho; gera ids de descrição/erro para associação acessível. Evitar duplicar rótulo interno do Input; convenção: `FormField` possui label e input recebe `ariaLabel` ou usa variante sem label. |
| `CurrencyInput` — editar dinheiro sem float | `type CurrencyInputProps = { id: string; name: string; label: string; value: number|null; onChange: (centavos: number|null) => void; currency?: 'BRL'; locale?: 'pt-BR'; error?: FieldError; helperText?: string; disabled?: boolean; readOnly?: boolean; required?: boolean; min?: number; max?: number }`. `value`, `min`, `max` e callback em centavos inteiros; texto formatado apenas na camada de exibição. Default BRL/pt-BR. Digitação inválida não emite valor falso; valida mínimo/máximo sem arredondar valores fracionários de centavo. |
| `PhoneInput` — celular com máscara amigável | `type PhoneInputProps = { id: string; name: string; label: string; value: string; onChange: FieldChange; error?: FieldError; disabled?: boolean; required?: boolean }`. Callback em dígitos E.164/nacional normalizado conforme validação de domínio; input exibe máscara brasileira. |
| `PlateInput` — placa Mercosul/antiga | `type PlateInputProps = { id: string; name: string; label: string; value: string; onChange: FieldChange; error?: FieldError; disabled?: boolean; required?: boolean }`. Callback uppercase alfanumérico normalizado; aceitar formatos válidos antigo e Mercosul, não inventar dígitos. |
| `DateInput` — data de calendário | `type DateInputProps = { id: string; name: string; label: string; value: string; onChange: (isoDate: string) => void; min?: string; max?: string; error?: FieldError; disabled?: boolean }`. Interno `YYYY-MM-DD`; apresentação local `DD/MM/AAAA`; não converter data de negócio a timestamp UTC. |

### Layout, dados e feedback

```ts
type PageHeaderProps = {
  title: string; description?: string; breadcrumb?: readonly BreadcrumbItem[];
  actions?: React.ReactNode; className?: string;
};
type PageContainerProps = {
  children: React.ReactNode; maxWidth?: 'sm'|'md'|'lg'|'xl'|'full';
  padding?: 'none'|'sm'|'md'|'lg'; className?: string;
};
type NavItem = {
  id: string; label: string; href: string; icon: IconNode;
  requiredRole?: 'admin'|'seller';
};
type SidebarProps = {
  items: readonly NavItem[]; activeItem: string; collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void; user: UserSummary;
  onLogout: () => void;
};
type TopbarProps = {
  user: UserSummary; title: string; breadcrumbs?: readonly BreadcrumbItem[];
  actions?: React.ReactNode; onMenuClick?: () => void;
};
type EmptyStateProps = {
  title: string; description: string; icon?: IconNode; actionLabel?: string;
  onAction?: () => void;
};
type LoadingStateProps = { label: string; size?: 'sm'|'md'|'lg'; fullScreen?: boolean };
type ErrorStateProps = {
  title: string; description: string; onRetry?: () => void; retryLabel?: string;
};
```

Defaults: `PageContainer.maxWidth='xl'`, padding `md`; `LoadingState.size='md'`, `fullScreen=false`; `Sidebar` state is controlled by parent. EmptyState `actionLabel` and `onAction` devem ser ambos presentes ou ambos ausentes. `ErrorState` mostra retry apenas quando callback recebido. `PageHeader.actions` e `Topbar.actions` usam ReactNode para composição, não recebem handlers arbitrários.

Estados visuais comuns por contrato: campos precisam de normal/foco/disabled/read-only/required/error; botões normal/hover/focus/disabled/loading; cartões normal/selecionado/disabled quando selecionáveis; tabelas loading/vazia/com dados/erro e linha focável quando clicável; paginação normal/desabilitada nas bordas; filtros com valor/limpar/desabilitado; modal aberto/fechamento/loading; feedback loading/error/empty com ações condicionais. Acessibilidade inclui label persistente, erro anunciado com `aria-describedby`, foco visível, teclado e estados `aria-*`. Props opcionais têm default declarado na interface/descrição adjacente; campos semanticamente obrigatórios (ex.: `loading`, `disabled` de controle) não ficam opcionais sem razão.

```ts
type Align = 'left'|'center'|'right';
type SortDirection = 'asc'|'desc';
type SortState = { columnId: string; direction: SortDirection } | null;
type PaginationState = { page: number; pageSize: number; totalItems: number };
type ColumnDef<T, K extends keyof T = keyof T> = {
  id: string;
  header: string;
  accessor?: (row: T) => T[K] | string | number | null;
  render?: (row: T) => React.ReactNode;
  align?: Align;
  width?: string;
  sortable?: boolean;
};
type DataTableProps<T> = {
  data: readonly T[];
  columns: readonly ColumnDef<T>[];
  getRowId: (row: T) => string;
  loading: boolean;
  emptyState: React.ReactNode;
  onRowClick?: (row: T) => void;
  pagination?: PaginationState;
  onPaginationChange?: (page: number, pageSize: number) => void;
  sorting?: SortState;
  onSortingChange?: (sort: SortState) => void;
  className?: string;
};
type StatCardProps = {
  title: string; value: string|number; description?: string; icon?: IconNode;
  trend?: { label: string; direction: 'up'|'down'|'flat' };
  variant?: 'default'|'success'|'warning'|'danger';
};
type PaginationProps = {
  currentPage: number; totalPages: number; onPageChange: (page: number) => void;
  disabled?: boolean;
};
type SearchInputProps = {
  value: string; onChange: (value: string) => void; placeholder?: string;
  debounceMs?: number; disabled?: boolean;
};
type FilterDefinition =
  | { id: string; label: string; kind: 'select'; options: readonly SelectOption[] }
  | { id: string; label: string; kind: 'dateRange' }
  | { id: string; label: string; kind: 'text' };
type FilterValue = string | { from: string; to: string } | null;
type FilterValues = Readonly<Record<string, FilterValue>>;
type FilterBarProps = {
  filters: readonly FilterDefinition[]; values: FilterValues;
  onChange: (id: string, value: FilterValue) => void; onClear: () => void;
};
```

`DataTable<T>` é controlada para dados, paginação e ordenação; não faz fetch nem mutação. IDs de coluna únicos; se `sortable`, o pai executa ordenação/fetch. O debounce de `SearchInput` ocorre no próprio controle antes de chamar `onChange`, default 300 ms, e nunca chama API. Em mudança do texto, manter campo imediato e emitir valor debounced. `FilterBar` valida `values` contra os filtros declarados e não aceita schema arbitrário.

### Componentes de negócio

```ts
type CustomerValues = { name: string; phone: string; email: string };
type CustomerFormProps = {
  initialValues: CustomerValues;
  onSubmit: (values: CustomerValues) => void|Promise<void>;
  onCancel: () => void; loading: boolean; mode: 'create'|'edit';
};
type VehicleType = 'carro'|'moto'|'caminhao';
type VehicleValues = {
  plate: string; type: VehicleType; brand: string; model: string; version: string;
  modelYear: number|null; fipeValueCentavos: number|null; circulationUf: string;
};
type FipeOption = {
  brandCode: string; modelCode: string; yearCode: string;
  brand: string; model: string; yearLabel: string; modelYear: number|null;
  valueCentavos: number|null; referenceMonth?: string;
};
type VehicleFormProps = {
  initialValues: VehicleValues;
  onSubmit: (values: VehicleValues) => void|Promise<void>;
  onCancel: () => void; loading: boolean; mode: 'create'|'edit';
  onFipeSearch: (query: { type: VehicleType; brandCode?: string; modelCode?: string; yearCode?: string }) => void;
  fipeLoading: boolean;
};
type FipeSearchProps = {
  vehicleType: VehicleType; brand: FipeOption|null; model: FipeOption|null;
  year: FipeOption|null; onSearch: (query: { type: VehicleType; brandCode?: string; modelCode?: string; yearCode?: string }) => void;
  onSelect: (option: FipeOption) => void; loading: boolean; error?: string;
};
type MoneyView = { amountCentavos: number; label?: string };
type PlanServiceView = { id: string; name: string; detail?: string };
type AddonView = { id: string; name: string; description?: string; priceCentavos: number; conflictsWith: readonly string[] };
type PlanView = {
  id: string; name: string; description?: string; order: number;
  services: readonly PlanServiceView[]; availableAddons: readonly AddonView[];
};
type PlanCardProps = {
  plan: PlanView; selected: boolean; onSelect: (planId: string) => void;
  disabled?: boolean; monthlyAmount: MoneyView; adhesionAmount: MoneyView;
  participationAmount: MoneyView;
};
type AddonSelectorProps = {
  availableAddons: readonly AddonView[]; selectedAddons: readonly string[];
  onChange: (selectedAddonIds: readonly string[]) => void; disabled: boolean;
};
type CustomerSummary = { name: string; phone: string; email: string };
type VehicleSummary = Pick<VehicleValues, 'plate'|'type'|'brand'|'model'|'modelYear'|'circulationUf'|'fipeValueCentavos'>;
type CouponPercent = 5|10|15;
type QuotationSummaryProps = {
  customer: CustomerSummary; vehicle: VehicleSummary; selectedPlan: PlanView;
  selectedAddons: readonly AddonView[]; monthlyOriginal: MoneyView; monthlyFinal: MoneyView;
  adhesionOriginal: MoneyView; adhesionFinal: MoneyView; participationAmount: MoneyView;
  coupon: CouponPercent|null; validUntil: string;
};
type NegotiatedAdhesionInputProps = {
  originalAmountCentavos: number; negotiatedAmountCentavos: number;
  onChange: (amountCentavos: number) => void; min?: number; error?: string; disabled?: boolean;
};
type CouponSelectorProps = {
  value: CouponPercent|null; onChange: (value: CouponPercent|null) => void;
  availableDiscounts: readonly CouponPercent[]; disabled: boolean; error?: string;
};
type ProposalPlanSnapshot = {
  id: string; name: string; selected: boolean; services: readonly PlanServiceView[];
  addons: readonly (AddonView & { selected: boolean })[];
  monthlyOriginalCentavos: number; monthlyFinalCentavos: number;
  adhesionOriginalCentavos: number; adhesionFinalCentavos: number;
  couponPercent: CouponPercent|null;
};
type ProposalSnapshot = {
  quoteNumber: string; createdAt: string; validUntil: string; customer: CustomerSummary;
  vehicle: VehicleSummary; regionalName: string; tableName: string;
  categoryName: string|null; fipeValueCentavos: number;
  participation: { kind: 'fixed'|'percent'; valueCentavos: number; bps: number|null }|null;
  trackerRequired: boolean|null; selectedPlanId: string|null;
  plans: readonly ProposalPlanSnapshot[]; status: 'ok'|'outside_table'; reason?: string;
};
type ProposalDocumentProps = { proposal: ProposalSnapshot; brandAssets: { logoSrc: string; logoAlt: string } };
type PipelineStage = 'new_lead'|'quoted'|'negotiating'|'won'|'lost';
type PipelineNegotiation = {
  id: string; customerName: string; phone: string; vehicleLabel: string;
  stage: PipelineStage; quoteNumber?: string; updatedAt: string;
};
type PipelineColumnProps = {
  stage: PipelineStage; items: readonly PipelineNegotiation[];
  onItemClick: (negotiationId: string) => void;
  onMoveItem: (negotiationId: string, target: PipelineStage) => void;
  loading: boolean;
};
type PipelineCardProps = {
  negotiation: PipelineNegotiation; onClick: (negotiationId: string) => void;
  onMove: (negotiationId: string, target: PipelineStage) => void;
  onMenuAction: (negotiationId: string, action: 'open'|'copy_proposal'|'mark_won'|'mark_lost') => void;
};
```

Todos os formulários são controlados pelo estado da feature, mostram erros por campo e preservam valores ao voltar. `CustomerForm` envia nome/telefone/e-mail validados; modo altera rótulo e verbo, não o formato. `VehicleForm` deixa o valor FIPE manual e marca sua origem; a consulta FIPE não bloqueia envio. `FipeSearch` seleciona hierarquicamente marca/modelo/ano e devolve `FipeOption` tipada; códigos da API não vazam para o domínio de cotação salvo como informação de referência. `PlanCard` só apresenta e chama `onSelect`, nunca calcula. `AddonSelector` só devolve IDs, sinaliza conflitos do resultado do domínio e não é autoridade final. `QuotationSummary` e `ProposalDocument` só renderizam valores/snapshot do servidor. `NegotiatedAdhesionInput` recebe/emite centavos e bloqueia negativos; `CouponSelector` só permite os três descontos e `null`. Pipeline tem ação de transição explícita; etapa final não deve ser alterada sem ação deliberada.

Validação permanece na feature/domínio e é repetida no servidor; o componente só impede estados inválidos óbvios para UX. Formulários exibem mensagens por campo e erro geral de submit, preservam conteúdo em falha e bloqueiam submit duplicado durante `loading`. Nenhum componente de apresentação acessa Supabase, chama FIPE diretamente ou recalcula mensalidade.

### Exemplos de uso previstos

```tsx
<CustomerForm
  mode="create"
  initialValues={{ name: '', phone: '', email: '' }}
  loading={savingCustomer}
  onCancel={goBack}
  onSubmit={createCustomer}
/>

<PlanCard
  plan={plan}
  selected={selectedPlanId === plan.id}
  onSelect={setSelectedPlanId}
  monthlyAmount={{ amountCentavos: planQuote.monthlyFinalCentavos }}
  adhesionAmount={{ amountCentavos: planQuote.adhesionFinalCentavos }}
  participationAmount={{ amountCentavos: quote.participation.valueCentavos }}
/>

<AddonSelector
  availableAddons={plan.availableAddons}
  selectedAddons={selectedAddonIds[plan.id] ?? []}
  onChange={(ids) => setSelectedAddonIds((current) => ({ ...current, [plan.id]: ids }))}
  disabled={isSaving}
/>

<CurrencyInput
  id="fipe-value"
  name="fipeValue"
  label="Valor FIPE"
  value={vehicle.fipeValueCentavos}
  onChange={(centavos) => setVehicle({ ...vehicle, fipeValueCentavos: centavos })}
  required
/>

<DataTable<CustomerRow>
  data={customers}
  columns={customerColumns}
  getRowId={(row) => row.id}
  loading={loading}
  emptyState={<EmptyState title="Sem clientes" description="Cadastre o primeiro cliente." />}
  onRowClick={(row) => openCustomer(row.id)}
/>
```

## 15. Tokens e inspeção do brand kit

Pasta proposta: `src/styles/tokens/` recebe tokens CSS/TS gerados ou mapeados dos arquivos reais (`colors`, `typography`, `spacing`, `radius`, `shadows`, `index` somente se houver valores correspondentes); `themes/` aplica tema claro/escuro apenas se o kit/design realmente prever; `globals.css` importa fontes locais e define reset/variáveis globais. Preferir CSS custom properties como fonte única consumida pelos componentes. Não manter o mesmo valor duplicado em TS e CSS.

Inventário realizado: `logo-primary.svg`, `logo-light.svg`, `logo-symbol.svg`, `favicon.svg`, `app-icon-192.png` e `zelo-flow-pattern.svg`. O guia oficial especifica Forest `#0B2A20`, Copper `#D17A43`, Cream `#FCFAF6`, Ink `#17231D`, Manrope para títulos e DM Sans para interface. Os logos e o padrão estão aplicados no login, navegação, dashboard e proposta pública; CSS usa tokens de marca documentados. O ZIP não incluiu arquivos de fonte nem licença tipográfica: não incorporar fontes baixadas sem autorização; registrar essa lacuna e manter fallback coerente até receber os arquivos licenciados. A lista e origem dos assets ficam em `docs/BRAND-ASSETS.md` e `docs-brand-guidelines.md`.

## 16. Modelo de dados, contratos de serviços e APIs

### Relacionamentos mínimos

- `auth.users 1:1 profiles`; perfil controla permissões. Vendedor tem `base_id` (ou atribuição explícita de bases, se vendedores puderem cotar em várias).
- `regional 1:N price_tables`; `regional N:N UF` (UNIQUE por UF para garantir uma regional); `base N:N regional`.
- `plan N:N regional` com dados de composição/ordem de serviços e adicionais por regional. Serviços/adicionais são referenciados por ID; nomes/detalhes/preços são copiados no snapshot.
- `price_table 1:N price_tier`; tabela aponta para lista de veículos correspondente; categoria/tipo definidos por catálogo. Restrição de integridade impede limites invertidos e faixa duplicada/sobreposta acidental, salvo dados cuja sobreposição esteja explicitamente prevista.
- `vehicle_list 1:N vehicle_entry`; índice por lista, categoria e marca normalizada; entrada armazena formas originais e chave normalizada para busca rápida.
- `customer 1:N negotiation`; negociação aponta a cliente, veículo, vendedor, base, UF, etapa e metadados. `vehicle` pode ser registrado em negociação sem cadastro compartilhado se o fluxo ficar mais simples; não duplicar pessoa/contato dentro de várias entidades.
- `negotiation 1:N quotes`; `quotes` guarda número, timestamps, autor, token público, status e snapshot JSONB. Snapshot é fonte histórica e proposta pública; tabelas relacionais ficam para busca/filtragem e vínculos operacionais, não para reconstruir histórico.
- Opcional e fora do caminho essencial: `pipeline_events` para auditoria granular; caso não exista, atualizar etapa com `updated_at` e usuário executor.

Chaves primárias UUID para registros operacionais; códigos estáveis do JSON como chaves naturais/unique para catálogos importados. `quotes.quote_number` tem UNIQUE e gerador sequence/identity; lacunas são aceitáveis. Indexar FK e filtros frequentes (`negotiations.seller_id, stage, updated_at`; `quotes.negotiation_id, created_at`; hash/token público com índice único; tabelas por regional/vigência; faixas por tabela/categoria/limites; veículos por lista/categoria/marca normalizada). Dinheiro usa `BIGINT`/inteiro em centavos, nunca `float`; datas de vigência são `DATE`; criação é `TIMESTAMPTZ` UTC. Restrições incluem FK, valores não negativos, percentuais válidos, UF única, token único e campos obrigatórios por status.

### Importador de `dados.json`

Executar validação de schema e referências antes de gravar: versões, totais, IDs duplicados, UFs, regionais, associações, faixas, limites, mensalidades, listas e casos P01–P10. Importar em transação, upsert por códigos estáveis, remover/arquivar ausentes somente por política explícita; não apagar customizações existentes por acidente. Calcular hash do arquivo e registrar `seed_imports` (hash, versão, timestamp, resultado); mesma versão/hash torna a execução sem efeito duplicador. Importação de listas em lote com commit transacional; armazenar chave normalizada em campo derivado ao importar. Após importação, conferir contagens do playbook e executar validação referencial. Caso o formato PDF traga expectativa divergente, parar e documentar a reconciliação usando playbook + `casos_de_conferencia` como referência primária.

### Contratos de serviços internos

```ts
type AppErrorCode =
  | 'validation_error'|'not_found'|'forbidden'|'conflict'|'external_unavailable'
  | 'uf_sem_regional'|'uf_obrigatoria'|'regional_fora_da_base'|'base_inexistente'
  | 'sem_tabela_vigente'|'sem_plano_na_faixa'|'plano_indisponivel'
  | 'adicionais_conflitantes'|'entrada_invalida';
type OutsideTableReason = 'nao_coberto'|'ano_nao_coberto'|'sem_faixa'|'acima_do_teto';
type Result<T> = { ok: true; value: T } | { ok: false; error: { code: AppErrorCode; message: string; field?: string } };
type CustomerInput = { name: string; phone: string; email: string };
type VehicleInput = VehicleValues;
type NegotiationInput = { customerId: string; vehicle: VehicleInput; baseId: string; stage?: PipelineStage };
type QuoteInput = {
  negotiationId: string; quoteDate: string; baseId: string; uf: string|null;
  vehicle: VehicleInput; selectedPlanId: string|null;
  selectedAddonIdsByPlan: Readonly<Record<string, readonly string[]>>;
  negotiatedAdhesionByPlan: Readonly<Record<string, number>>;
  couponPercent: CouponPercent|null;
};
type QuoteCreated = { quoteId: string; quoteNumber: string; publicUrl: string; snapshot: ProposalSnapshot };
type QuoteCalculation =
  | { status: 'error'; code: AppErrorCode; message: string; field?: string }
  | { status: 'outside_table'; reason: OutsideTableReason; message: string; regionalId: string; tableId: string; categoryId: string|null; ceilingCentavos: number|null; coveredFromYear: number|null }
  | { status: 'ok'; regionalId: string; tableId: string; categoryId: string; tier: { fipeFromCentavos: number; fipeToCentavos: number }; participation: { kind: 'fixed'|'percent'; valueCentavos: number; bps: number|null }; trackerRequired: boolean; plans: readonly PlanCalculation[]; selectedPlanId: string|null; validUntil: string };
type PlanCalculation = {
  planId: string; planName: string; selected: boolean; services: readonly PlanServiceView[];
  addons: readonly (AddonView & { selected: boolean })[];
  monthlyOriginalCentavos: number; addonsCentavos: number; couponPercent: CouponPercent|null;
  monthlyFinalCentavos: number; adhesionOriginalCentavos: number; adhesionFinalCentavos: number;
};
type FipeQuery = { vehicleType: VehicleType; brandCode?: string; modelCode?: string; yearCode?: string };
type FipeResponse = { options: readonly FipeOption[]; referenceMonth?: string };
```

| Serviço/caso de uso | Contrato proposto | Erros/efeitos |
|---|---|---|
| `createCustomer` / `updateCustomer` | `CustomerInput` + sessão; retorna `Result<CustomerSummary & { id: string }>` | validação, conflito/duplicidade conforme política, forbidden; valida no servidor. |
| `createVehicle` / `updateVehicle` | `VehicleInput`; retorna veículo salvo | valida placa/tipo/ano/UF/FIPE; centavos inteiros positivos; mantém fonte FIPE/manual. |
| `searchFipe` | `FipeQuery` → `Promise<Result<FipeResponse>>` | `external_unavailable`, rate limit, timeout e entrada inválida; chama adaptador server-side. |
| `resolveRegionalAndBase` | `{ baseId: string; uf: string|null }` + catálogo → regional | `base_inexistente`, `uf_obrigatoria`, `uf_sem_regional`, `regional_fora_da_base`. |
| `findActivePriceTable` | `{ regionalId: string; date: string }` → tabela | `sem_tabela_vigente`; vigência inclusiva e mais recente. |
| `resolveVehicleCategory` | `{ tableId; type; brand; model; modelYear }` → categoria/matching metadata | resultado `nao_coberto`/`ano_nao_coberto`; versões exatas antes de famílias. |
| `calculateQuote` | `QuoteInput` + catálogo → `Result<QuoteCalculation>` | erros de regra; função pura sem DB/React. |
| `validateAddons` | `{ planId; regionalId; ids }` → IDs válidos/erro | ignora não oferecidos conforme R19; conflito elegível gera `adicionais_conflitantes`. |
| `applyCoupon` | `{ subtotalCentavos; couponPercent }` → inteiro centavos | `entrada_invalida` fora de 5/10/15; half-up. |
| `negotiateAdhesion` | `{ originalCentavos; negotiatedCentavos? }` → original/final | negativo gera `entrada_invalida`; default original. |
| `createQuote` | `QuoteInput` + usuário autenticado → `Result<QuoteCreated>` | recalcula no servidor, transaction, idempotency key, número único, snapshot e token aleatório. |
| `getPublicProposal` | token → snapshot público | token inválido/expirado não revela existência de outros registros; somente dados do snapshot. |
| `moveNegotiation` | `{ negotiationId; targetStage }` + sessão → negociação | forbidden, not_found, validation; update persistido e auditável. |

Endpoints de navegador: `GET /api/fipe/{vehicleType}/brands`, `GET /.../models?brand=`, `GET /.../years?brand=&model=`, `GET /.../price?brand=&model=&year=`; servidor adapta payload e converte moeda da API para centavos com parse decimal controlado. `POST /api/quotes/simulate` valida sessão e retorna cálculo sem gravar; `POST /api/negotiations` cria negócio; `POST /api/negotiations/:id/quotes` confirma snapshot; `GET /api/proposals/:token` é público e retorna payload mínimo; `PATCH /api/negotiations/:id/stage` move o funil; CRUDs de settings vivem em `/api/admin/...` e requerem admin. Respostas usam status HTTP coerentes e envelope `Result`; nunca aceitar da UI total mensalidade/participação como autoridade.

## 17. Fluxo ponta a ponta com participação de camadas

1. Login: `app/(auth)` → feature authentication → Supabase Auth; redirect seguro para dashboard.
2. Dashboard: seção dashboard pede agregados reais através de feature; componentes StatCard e PageHeader renderizam; sem contadores hard-coded.
3. Cliente: busca/lista ou `CustomerForm`; feature customers valida e salva. Criar/selecionar evita duplicação desnecessária.
4. Veículo: VehicleForm recebe placa, tipo, marca/modelo/ano, valor FIPE, UF; placa não substitui identidade do veículo. FipeSearch encadeia marca→modelo→ano→preço e o valor pode ser digitado manualmente.
5. Regional/base: vendedor escolhe base habilitada; UF de circulação determina regional; o usuário confirma UF com ajuda contextual. Domain R1–R3 retorna erro em campo apropriado.
6. Data e tabela vigente: serviço resolve data de cotação, regional e tabela R4; interface pode informar tabela/referência para transparência.
7. Veículo e faixa: engine consulta lista ligada à tabela, classe/teto/faixa, categoria e ano (R5–R11); fora da tabela é resultado registrável, não travamento.
8. Planos: engine devolve opções por ordem, serviços, adicionais regionais, adesão, participação e rastreador; PlanCard apenas mostra comparação.
9. Ajustes: seleção do plano e adicionais por plano; aplicação cupom permitido; adesão combinada; feature envia nova simulação ao motor para recalcular (R19–R24).
10. Resumo: `QuotationSummary` usa saída autoritativa do motor, mostra original/final e validade; confirmação informa que gerar grava snapshot.
11. Persistência: servidor valida de novo, cria número, salva cotação/snapshot imutável e token público em transação, vincula à negociação.
12. Proposta: rota pública consulta token, lê snapshot original sem recalcular, apresenta brand kit, data/validade, serviços, coberturas e valores; botão de WhatsApp monta mensagem codificada; copiar link confirma resultado.
13. Pipeline: negociação aparece na etapa correta; ação de mover chama feature/endpoint, atualiza e informa erro; histórico de cotação pode ser acessado sem alterar snapshot.

## 18. Administração e matriz de permissões

Entregar telas específicas para regionais/UFs, bases/regionais, serviços/categorias, adicionais/preços, planos/composição, tabelas/vigências/faixas e usuários. Compartilhar campos, botões, tabela e feedback; não construir CRUD universal. Lista de veículos pode ser importada sem editor.

| Ação | Anônimo | Vendedor | Administrador |
|---|---:|---:|---:|
| Ver tela autenticada/dashboard | Não | Sim, escopo permitido | Sim |
| Criar cliente/negociação/veículo/cotação | Não | Sim, conforme base/escopo | Sim |
| Ver negociações e cotações | Só proposta pelo token | Próprias/atribuídas à equipe conforme regra definida | Todas |
| Mover etapa do pipeline | Não | Sim, dentro do escopo | Sim |
| Abrir proposta pública | Somente com token válido | Sim | Sim |
| Ler configuração operacional | Não | Somente opções necessárias à cotação, read-only | Sim |
| Criar/editar/excluir configuração | Não | Não | Sim |
| Gerir usuários/perfis | Não | Não | Sim |

Decidir no início se dados de negociação são privados por vendedor ou compartilhados por base/equipe, e manter a mesma regra em queries, endpoints e RLS. Recomendação para demonstração: vendedor lê/escreve negociações de sua base; admin tem acesso global. Configuração sempre admin-only. Nunca considerar botão oculto como autorização.

## 19. Segurança e imutabilidade

- Supabase Auth para sessões; middleware protege área autenticada e cada mutação repete verificação no servidor. RLS ativa em todas tabelas expostas: policies por `auth.uid()`/perfil/base; operações privilegiadas ficam server-side. Chave `service_role` em secret de ambiente exclusivo do backend, nunca em `NEXT_PUBLIC_*`.
- Senhas por Auth; acesso de teste criado com menor privilégio. Não publicar credenciais reais em README/repositório aberto; entregar por campo seguro do teste.
- Público só acessa `GET /api/proposals/:token`: token gerado com CSPRNG, alta entropia; hash do token opcional em banco; endpoint retorna apenas snapshot público da cotação ligada àquele token. Não usar ID incremental. Respostas não revelam se ID/negociação aleatória existe. Limitar tentativas e evitar cache público cruzado.
- `quotes.snapshot` criado no servidor a partir de cálculo, catálogo e composição em transação. Persistir cópia literal de todos os campos e textos exibidos, IDs e nomes; status/motivo também. Endpoint público apenas desserializa/valida schema e renderiza; nunca consulta preço atual para reconstituir cotação.
- Imutabilidade garantida por ausência de update/delete em políticas/RPC para vendedor, função de inserção transacional e (opcional, se baixo custo) trigger que rejeita alteração de snapshot. Correções geram nova cotação. Mudança em negociação não altera snapshot da quote.
- Segredos somente env local/deploy; `.env*` no `.gitignore`, manter `.env.example` sem valores secretos; revisar histórico Git e bundle antes da entrega.

## 20. Estratégia de testes

1. **Unitários de domínio:** P01–P10 (entrada e cada campo relevante esperado) e testes R1–R26; normalização Unicode/acentos, exato versus prefixo, desempate, bordas inclusivas, ano mínimo, cálculo participação/cupom half-up, adicionais fora de composição e conflito, adesão negativa, plano/mensalidade não editável, validade calendário, estados erro/fora/ok. Casos base: UF desconhecida/ausente, base inexistente/incompatível, tabela ausente/sobreposta, categoria sem faixa, FIPE acima do teto.
2. **Integração:** importador idempotente e integridade referencial; endpoints c/ sessão, autorização/RLS; simulação contra banco; transação/idempotência na emissão; snapshot persiste depois de alterar tabela/plano/serviço; FIPE com mocks de sucesso, timeout e rate limit.
3. **Fluxo ponta a ponta:** login vendedor → criar cliente/veículo → FIPE ou manual → simular → ajustar → emitir → abrir link anônimo → localizar e mover funil. Admin entra e edita configuração; vendedor/anônimo não. Link inválido e tentativa de token de outro registro falham com payload mínimo.
4. **Verificação manual em produção:** janela anônima, celular, credenciais fornecidas, botões, cópia/WhatsApp, proposta e dados carregados. Automatização serve à regressão, não substitui isso.

Os testes de conferência devem ser consumidos diretamente do fixture `casos_de_conferencia` em `dados.json` (ou fixture versionado gerado a partir dele, nunca reescrito manualmente sem rastreio). Validar dimensões e valores, não só resultado do total. PDF e playbook precisam ser conferidos; se PDF acrescentar caso além dos 10 do JSON, adicionar fixture com fonte identificada.

## 21. Prioridade e cronograma até 17/12/2026 19h

O prazo é muito curto para iniciar do zero e concluir com robustez tudo que foi listado. O roteiro não finge que existe capacidade horária não informada: usa janelas e gates. Reservar o fim de 17/12 para publicação/entrega; não deixar deploy para os minutos finais. Se qualquer gate P0 falhar, suspender P2 e concentrar tempo em correção e caminho crítico. P0/P1/P2 descrevem prioridade de execução, mas requisitos obrigatórios do desafio continuam sendo aceite; qualquer lacuna precisa ser declarada, nunca apresentada como concluída.

### P0 — bloqueador de entrega (16/12 blocos disponíveis, 17/12 até aproximadamente 15h)

- Conferir repo/ambiente e inventário já feito do brand kit; confrontar PDF + playbook + JSON, congelar escopo de entrega e identificar lacunas de credenciais/deploy.
- Motor R1–R26 com os 10 P01–P10 ao centavo e casos de borda; importar os dados reais idempotentemente.
- Login/perfis, políticas essenciais, cadastro cliente/veículo, FIPE/fallback, base+UF, simulação, seleção de plano/addons/cupom/adesão, salvar snapshot, proposta pública e deployment.
- Criar migrations/seed, README operacional e usuário de avaliação; verificar production path antes de refinamentos.
- Gate: caminho cliente→proposta funciona em produção, proposta anônima, nenhuma chave client-side, testes críticos e dados carregados.

### P1 — obrigatório do desafio após caminho crítico (17/12 cedo e meio do dia)

- Pipeline funcional, histórico de cotações, estados visuais/loading/erro/vazio, responsividade, integração integral do brand kit.
- Telas editáveis de configurações exigidas e autorização admin; CRUD específico simples, sem abstração genérica. Administração completa faz parte do requisito e não pode ser declarada opcional. Se o tempo realmente não permitir, registrar honestamente a lacuna e seu impacto.
- Manual com screenshots reais, acesso de teste por perfil, revisão em aba anônima e checklist de cada ação.

### P2 — somente depois do aceite P0/P1 (17/12 antes do freeze)

- Animações, dashboard elaborado, filtros avançados, auditoria detalhada, refinamentos não necessários e abstrações adicionais.
- Ao chegar perto da janela final, freeze de feature; apenas correções de bloqueio, deploy e entrega.

### Agenda e gates

| Janela (Brasília) | Foco / saída obrigatória |
|---|---|
| 16/12 blocos disponíveis | Fechar fluxo vertical, validar regras/importação, identificar bloqueios de ambiente e preparar deploy assim que houver credenciais. |
| 16/12 disponibilidade limitada | Blocos autocontidos: fechar motor/testes e importação; implementar/validar login e API; deixar persistência de cotação e proposta em branch funcional. Evitar tarefas que exijam longos períodos síncronos; registrar próximo passo em README/checklist. |
| 17/12 manhã | Concluir fluxo ponta a ponta e CRUD admin necessário; integração de brand assets/responsividade; rodar regressão após mudanças. |
| 17/12 até 15h | Deploy/redeploy, seed de produção, validar credenciais, janela anônima, celular, link público e acessos. |
| 17/12 15h–17h | Criar manual/screenshots, revisar README/repo/commits/segredos, corrigir apenas blockers. |
| 17/12 17h–18h | Freeze; checklist de entrega, preencher observações, enviar app/repo/manual/credenciais. Até 19h é margem de segurança, não janela de desenvolvimento. |

Sem saber o total de horas disponíveis e o estado real de serviços/contas, a agenda é um plano de risco, não garantia de viabilidade. Como a janela de entrega é curta, atacar o fluxo vertical primeiro e tornar explícita qualquer funcionalidade obrigatória incompleta.

## 22. Riscos e pontos de atenção complementares

- **Fontes ausentes no brand kit:** manter fallbacks coerentes e usar Manrope/DM Sans apenas quando os arquivos/licenças oficiais estiverem disponíveis.
- **PDF/casos divergentes:** conferir os casos do PDF com `dados.json`; regra principal vem do playbook; registrar fonte e resolver discrepância antes de alterar expectativa.
- **Catálogo com 16 mil modelos:** importação em lote, índice por marca normalizada/categoria/lista, não enviar catálogo completo ao cliente nem carregar tudo por requisição.
- **Vigência e data:** calcular por `DATE` local da cotação; `created_at` UTC. Não derivar `validUntil` convertendo timestamp que cause troca de dia.
- **Financeiro:** função half-up integer-only; `Math.ceil` não é substituto. O parser de valor FIPE externo precisa converter string decimal sem perda.
- **Marca/modelo:** normalização remove diacríticos e todo caractere não alfanumérico Unicode após normalizar; garantir compatibilidade de letras latinas e caracteres de dados.
- **Histórico:** operação de edição administrativa pode criar versões ou alterar catálogo corrente, mas cotações antigas jamais dependem desses registros para apresentação.
- **Prazo/deploy:** testar credenciais e hosting cedo; permissões, DNS, limites de plano e seed de 16k itens podem consumir janela final.

## 23. Checklist final de aceite

- [ ] Arquitetura e componentes seguem responsabilidades desta revisão; sem lógica de cotação na UI, sem acesso Supabase distribuído em componentes e sem tipos vagos.
- [x] Brand kit inspecionado; recursos reais integrados em dashboard e proposta; fontes ausentes anotadas, identidade não recriada.
- [ ] Dados JSON validados, importação repetível e catálogos carregados.
- [ ] R1–R26 documentadas no motor/casos de teste, dinheiro inteiro, calendário correto e erros estáveis.
- [ ] P01–P10 e cenários de borda passam; resultados ao centavo.
- [ ] Cadastro/seleção de cliente e veículo, FIPE e fallback manual, simulação e todos os ajustes funcionam.
- [ ] Snapshot completo imutável, número único (lacunas permitidas), link público por token aleatório e proposta histórica exata.
- [ ] Admin/vendedor têm permissões corretas em UI, servidor e RLS; anônimo só acessa proposta por token.
- [ ] Configurações exigidas são editáveis apenas por admin; mudanças não reescrevem snapshots.
- [ ] Funil, histórico, dashboard útil e todas as ações têm feedback e resultado real.
- [ ] Proposta mobile/print, pública, válida até cotação + 7 dias, WhatsApp/link operacionais.
- [ ] App publicado abre em aba anônima; dados estão carregados e credenciais de avaliação funcionam.
- [ ] GitHub público, commits com Claude/Codex como autor ou coautor e nenhum segredo versionado.
- [ ] README, manual ilustrado, acessos e observações entregues antes do prazo.
