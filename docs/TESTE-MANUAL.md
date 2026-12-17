# Roteiro completo de teste - Motor de Cotações Zelo

Este roteiro cobre o fluxo de acesso, as páginas do sistema, os controles reutilizáveis, a cotação, os estados fora da tabela, o compartilhamento da proposta e os dez casos de conferência presentes no catálogo (`data/dados.json`).

## Antes de começar

1. Confirme que `.env.local` contém a URL e a chave pública do Supabase e a chave secreta apenas no servidor. O arquivo deve continuar ignorado pelo Git.
2. Inicie a aplicação com `npm run dev` e abra `http://localhost:3000`.
3. Para o cadastro público, aplique a migration `supabase/migrations/202612170001_registration_requests.sql` no SQL Editor do projeto Supabase. Ela cria cada novo perfil com `role = seller`, `active = false` e `base_id = null`; a conta não ganha acesso até um administrador atribuir uma base e ativá-la.
4. Em Supabase → Authentication → Settings, confirme que inscrições estão habilitadas e veja se a confirmação por e-mail está ligada. Em URL Configuration, permita o redirecionamento `http://localhost:3000/**` para o teste local. O texto final do cadastro depende da confirmação por e-mail.
5. Prepare uma conta de administrador. Em Authentication → Users, crie um usuário e copie seu UUID. No SQL Editor, associe o perfil:

   ```sql
   insert into public.profiles (id, name, role, base_id, active)
   values ('UUID_DO_USUARIO', 'Admin de teste', 'admin', null, true)
   on conflict (id) do update
   set name = excluded.name, role = 'admin', base_id = null, active = true;
   ```

6. Use dados fictícios de clientes e veículos. Não use dados reais de clientes durante os testes.

## Fluxos por página

### 1. Login - `/login`

- Sem sessão, abra a rota: a tela deve mostrar e-mail, senha, botão **Entrar** e link para solicitar cadastro.
- Envie os campos vazios: o navegador deve impedir o envio por serem obrigatórios.
- Use uma senha incorreta: deve aparecer mensagem genérica de falha, sem revelar se o e-mail existe.
- Entre com conta ativa: deve abrir `/inicio`.
- Entre com conta inativa ou sem perfil: deve voltar a apresentar erro de acesso pendente e encerrar a sessão.
- Clique em **Solicite seu cadastro**: deve abrir `/cadastro`.

### 2. Cadastro - `/cadastro`

- Preencha nome, e-mail, senha com pelo menos 10 caracteres e confirmação igual; envie uma única vez.
- Senhas diferentes devem mostrar erro e não criar usuário.
- Com confirmação de e-mail desligada, deve aparecer solicitação registrada e pendente de aprovação; a sessão criada é encerrada.
- Com confirmação ligada, deve solicitar confirmação por e-mail e informar que a aprovação do administrador ainda é necessária.
- Supabase → Authentication → Users deve mostrar o novo usuário e `profiles` deve conter o mesmo UUID, papel `seller`, `active = false`, `base_id = null`.
- Repita o cadastro com e-mail existente: deve aparecer uma mensagem genérica, sem criar perfil duplicado.
- Como admin, abra **Configuração → Usuários**, escolha a base, salve a base e só então ative o vendedor. A pessoa deve conseguir entrar após essa liberação.

### 3. Início - `/inicio`

- Como admin, verifique os indicadores, totais e listas recentes; sem dados o estado vazio deve ser legível.
- Depois de criar uma cotação, atualize a página: o novo registro deve aparecer nas contagens/listas aplicáveis.
- Como vendedor, os dados exibidos devem pertencer ao próprio perfil.

### 4. Negociações - `/negociacoes`

- A tabela deve listar cliente, veículo, base/etapa e permitir abrir uma negociação.
- A conta nova deve iniciar sem registros e mostrar estado vazio, sem erro de carregamento.
- Vendedor não deve ver registros de outro vendedor; admin pode acompanhar todos.
- Abra **Nova negociação** e confirme que os campos obrigatórios são indicados e que a UF determina a regional usada no cálculo.

### 5. Nova negociação - `/negociacoes/nova`

- Valide os campos reutilizáveis: cliente (nome, telefone e e-mail), placa, tipo, marca/modelo/ano, valor FIPE, UF e base.
- Placa deve ser normalizada para maiúsculas e aceitar padrão antigo ou Mercosul; nome/e-mail/telefone devem manter seus formatos.
- FIPE: escolha um veículo retornado e confirme preenchimento de marca, modelo, ano e valor. Se a API falhar, preencha manualmente.
- Use os casos P01 a P10 abaixo. Compare o status, regional, tabela, faixa, participação, planos, adicionais, cupom e adesão.
- Alterar tipo, veículo, valor, UF ou base invalida a simulação anterior; botão de gerar não pode usar valores desatualizados.
- Marque adicionais ou ajuste cupom/adesão: valores não devem ser emitidos até clicar em **Atualizar valores**.
- Gere uma cotação: deve mostrar número `ZL-AAAA-000001` (sequência crescente), link público e ações para copiar/abrir.
- Clique em **Copiar**: o link é copiado e uma confirmação aparece. **Abrir proposta** abre a página pública sem exigir sessão.
- Clique em gerar duas vezes rapidamente ou recarregue após uma repetição com a mesma chave: não deve duplicar a cotação.

### 6. Cotações - `/cotacoes`

- A lista deve mostrar número, cliente, veículo, status, validade e proposta associada.
- Abra uma proposta já salva e compare os valores ao snapshot emitido.
- Edite a tabela de preços (apenas no conjunto de teste) e confirme que a proposta existente conserva os valores originalmente gravados.
- Link expirado ou token inexistente deve mostrar aviso de indisponibilidade sem revelar dados privados.

### 7. Funil - `/pipeline`

- Encontre a negociação recém-criada e avance pelas etapas disponíveis: novo lead → cotação → em negociação → venda ou perdida.
- Cada mudança deve salvar imediatamente e continuar após atualizar a página.
- Vendedor só pode mudar as próprias negociações; admin pode acompanhar o conjunto permitido.
- Teste os estados vazios e de carregamento.

### 8. Configuração - `/configuracao`

- Como vendedor, acessar a rota ou tentar abrir o menu deve ser bloqueado/redirecionado.
- Como admin, confirme que as tabelas, bases e parâmetros carregam. Faça uma alteração reversível de teste, salve e confirme a persistência.
- Recarregue e confira que valores existentes não foram apagados por campos não alterados.

### 9. Usuários - `/configuracao/usuarios`

- Como admin, crie um vendedor, confira o perfil ativo e base atribuída.
- Crie um admin de teste apenas em ambiente controlado; confirme o perfil e o acesso administrativo.
- Um cadastro público novo aparece pendente. Selecione uma base e clique **Salvar base**; ative depois e confirme login.
- Tente ativar um vendedor sem base: deve ser bloqueado com instrução para atribuir a base primeiro.
- Desative um vendedor: a próxima navegação autenticada deve perder o acesso.
- Como vendedor, a rota e a API `/api/admin/users` devem responder como não autorizadas.

### 10. Proposta pública - `/proposta/[token]`

- Abra o link criado em janela anônima: deve exibir proposta, dados do veículo, plano, mensalidade, adesão, participação, serviços, validade e número.
- Não deve haver menu interno nem informações de outros clientes.
- Abra link inválido e link expirado: deve aparecer estado de proposta indisponível.
- Compartilhe o link por WhatsApp em ambiente de teste e confira que a URL gerada preserva o token.

## Casos numéricos do motor

Valores de entrada e resultado no catálogo estão em centavos; abaixo, os mesmos valores aparecem em reais. Os casos P01-P10 usam a data-base `14/12/2026` do material de conferência. Na tela, a data é a data atual de São Paulo; assim, a validade calculada pela interface será hoje + 7 dias. A aplicação atualmente não permite escolher uma data histórica; P08 deve ser conferido no motor diretamente, não no formulário visual.

| Caso | Dados para preencher | Resultado esperado |
| --- | --- | --- |
| **P01 - Carro nacional, SP** | `ligados-internos`, SP, carro, Hyundai Creta Attitude 1.6 16V Flex Aut., 2018, FIPE **R$ 77.829,00**, plano Principal. | `ok`, Sudeste / `sudeste-2026-09-30`, categoria carro, faixa R$ 70.000,01–80.000,00, participação 7% = **R$ 5.448,03**, rastreador não. Adesão R$ 249,99. Essencial: 19 serviços, **R$ 275,05/mês**; Principal: 21 serviços, **R$ 329,05/mês**, selecionado. Data-base do caso: validade 21/12/2026. |
| **P02 - Limite superior da faixa** | `ligados-071`, PR, carro, Renault Clio Authentique Hi-Flex 1.0 16V 5p, 2006, FIPE **R$ 15.000,00**, sem plano marcado. | `ok`, Sul / `sul-2026-09-30`, carro, faixa R$ 0,00–15.000,00 (valor de R$ 15 mil continua nela), participação fixa **R$ 1.500,00**, rastreador não. Adesão R$ 249,99. Essencial: 21 serviços, **R$ 82,00/mês**; Principal: 21 serviços, **R$ 121,92/mês**. |
| **P03 - Importado na Bahia** | `ligados-041`, BA, carro, Jeep COMPASS SPORT T270 1.3 TB 4x2 Flex Aut., 2022, FIPE **R$ 99.388,00**, Principal. | `ok`, Nordeste / `nordeste-2026-09-30`, importado, faixa R$ 90.000,01–100.000,00, participação 7% = **R$ 6.957,16**, rastreador não. Só Principal aparece: 21 serviços, **R$ 495,40/mês**. Adesão R$ 249,99. |
| **P04 - Caminhonete por família do modelo** | `ligados-externos-geral`, RS, carro, Ford Ranger XL 2.3 16v 137cv 4x2 CD Repower., 2008, FIPE **R$ 49.985,00**. | `ok`, Sul / `sul-2026-09-30`, categoria caminhonete/especial, faixa R$ 40.000,01–60.000,00, participação 7% = **R$ 3.498,95**, rastreador não. Principal: 21 serviços, **R$ 197,83/mês**. Adesão R$ 249,99. |
| **P05 - Moto** | `ligados-009`, PE, moto, HONDA CB 500F, 2018, FIPE **R$ 29.465,00**, plano Motocicleta. | `ok`, Nordeste / `nordeste-2026-09-30`, moto, faixa R$ 25.000,01–30.000,00, participação fixa **R$ 2.700,00**, rastreador não. Motocicleta: 18 serviços, **R$ 165,00/mês**. Adesão R$ 249,99. |
| **P06 - Importado acima do teto** | `ligados-internos`, SP, carro, BMW X2 SDRIVE 20i 2.0/2.0 TB A. Flex 16V Aut, 2021, FIPE **R$ 167.368,00**. | `fora_da_tabela`, Sudeste / `sudeste-2026-09-30`, categoria importado, motivo `acima_do_teto`, teto **R$ 150.000,00**. Nenhum plano/preço deve aparecer. Registrar negociação fora da tabela deve ser possível. |
| **P07 - Adicionais no Essencial** | `parceiros-a`, GO, carro, Toyota ETIOS XLS Sedan 1.5 Flex 16V 4p Mec., 2014, FIPE **R$ 42.985,00**, Essencial; marcar `vidros_75` e `carro_reserva_mais_15_dias`. | `ok`, Centro-Oeste / `centro_oeste-2026-09-30`, carro, faixa R$ 40.000,01–50.000,00, participação 7% = **R$ 3.008,95**. Essencial: 21 serviços; original **R$ 150,94**, adicionais **R$ 110,00**, final **R$ 260,94/mês**. Principal: 21 serviços, **R$ 219,39/mês**. Adesão R$ 249,99. |
| **P08 - Tabela histórica** | Caso de motor: `ligados-internos`, SP, carro, Mercedes-Benz CLA-200 Urban 1.6 TB 16V/Flex Aut., 2014, FIPE **R$ 92.361,00**, data `2026-09-25`. | `ok`, Sudeste / tabela histórica `sudeste-2026-09-18`, importado, faixa R$ 90.000,01–100.000,00, participação 7% = **R$ 6.465,27**, Principal **R$ 482,40/mês**, adesão R$ 249,99, validade 02/10/2026. Como a tela usa a data atual, confira este cenário pelo motor de domínio, não pelo formulário. |
| **P09 - Modelo não coberto** | `ligados-007`, SC, carro, BYD Dolphin Mini GS (Elétrico), 2027, FIPE **R$ 115.975,00**. | `fora_da_tabela`, Sul / `sul-2026-09-30`, motivo `nao_coberto`, sem categoria, teto ou plano. A mensagem explica que não há plano e permite registrar a negociação para acompanhamento. |
| **P10 - Cupom de 10%** | `ligados-internos`, PA, carro, VW - VolksWagen Polo Highline TSI 1.0 Flex 12V Aut., 2023, FIPE **R$ 90.954,00**, Principal, cupom 10%. | `ok`, Norte / `norte-2026-09-30`, carro, faixa R$ 90.000,01–100.000,00, participação 7% = **R$ 6.366,78**, rastreador não. Essencial **R$ 264,67 → R$ 238,20/mês**; Principal **R$ 330,90 → R$ 297,81/mês**. Adesão fica R$ 249,99. |

## Controles reutilizáveis

- **Botões**: estados normal, hover/foco, carregando e desabilitado; ao enviar formulário, deve impedir clique duplicado e comunicar carregamento.
- **Campos de texto**: rótulo associado, obrigatório, limite de tamanho, mensagem de erro junto ao campo e navegação por teclado.
- **Telefone/placa**: valores formatados/normalizados sem perder dados; testar telefone parcial, placa antiga e Mercosul.
- **Moeda**: entrada `77829,00` deve virar 7.782.900 centavos; testar vírgula, ponto, zero e valor inválido. Valores exibidos em BRL com duas casas.
- **Selects e radio buttons**: UF/regional/base/plano coerentes; só deve permitir os planos efetivamente retornados para a faixa.
- **Checkboxes de adicionais**: soma no valor mensal final, não no original; opções conflitantes não podem ser combinadas.
- **Cartões de plano, badges e listas**: plano escolhido fica visualmente indicado; quantidade de serviços e status correspondem ao resultado do motor.
- **Estados de interface**: testar carregamento, sucesso, vazio, fora de tabela, erro de API e telas estreitas; foco visível em teclado e alertas anunciados por leitor de tela.

## Fechamento do teste

- Confirme no Supabase `profiles`, `customers`, `vehicles`, `negotiations`, `quotes` e `app_catalog` os registros criados. As linhas devem respeitar `seller_id` e RLS.
- Proposta pública deve corresponder ao snapshot salvo e expirar após sete dias; a tabela atualizada não modifica o snapshot antigo.
- Encerre com **Sair da conta**; o próximo acesso às rotas privadas deve retornar ao login.
- Remova somente registros fictícios de teste. Não altere dados reais nem use uma chave secreta no navegador.
