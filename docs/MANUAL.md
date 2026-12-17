# Manual de cotação - Zelo

## Acesso

1. Abra o endereço publicado do sistema.
2. Entre com o e-mail e a senha recebidos da administração.
3. Após o login, você verá o painel inicial com os atalhos para negociações, cotações e funil.

O sistema não possui cadastro público. Vendedores usam apenas os dados da própria carteira; administradores também veem configuração e usuários.

Depois do login, abra **Como cotar** no menu lateral ou acesse `/manual` para ver o guia interativo dentro do sistema.

### Contas de teste

No ambiente de teste, use o e-mail correspondente ao perfil:

- Vendedor: `zelo.vendedor.teste@example.com`
- Administrador: `zelo.admin.teste@example.com`

As senhas devem ser obtidas por um canal privado; não são incluídas neste manual.

## Criar uma negociação

1. Acesse **Negociações** e clique em **Nova negociação**.
2. Preencha nome, celular e e-mail do cliente.
3. Preencha placa, tipo de veículo, marca, modelo, ano, valor FIPE, UF de circulação e base de atendimento.
4. Use a busca FIPE quando disponível. Caso a API esteja indisponível, digite os dados e o valor FIPE manualmente.
5. Clique em **Calcular planos disponíveis**.

Campos obrigatórios são validados antes do cálculo. Trocar veículo, UF, base ou FIPE invalida a simulação anterior para evitar emissão com valor desatualizado.

## Comparar e ajustar os planos

Depois do cálculo, compare mensalidade, adesão, participação, serviços e exigência de rastreador.

- Escolha um plano usando **Escolher este plano**.
- Marque os adicionais desejados.
- Informe uma adesão combinada, se necessário.
- Aplique cupom de 5%, 10% ou 15% quando houver.

Os valores são recalculados automaticamente após uma pausa curta em qualquer ajuste. O indicador mostra **Atualizando valores** e depois **Valores atualizados**. Não é necessário clicar em um botão extra para atualizar.

## Gerar e compartilhar a proposta

Quando os valores estiverem atualizados, use **Gerar cotação e proposta**. O botão mostra uma animação de envio enquanto salva e confirma quando a proposta foi gerada.

A cotação recebe um número e grava um retrato imutável: mudanças futuras nas tabelas não alteram a proposta já emitida. Na confirmação, você pode copiar o link público, abrir a proposta, enviar pelo WhatsApp ou voltar para as negociações.

O link público não exige login, vale por sete dias e mostra cliente, veículo, valores, adesão, participação, serviços e condições do plano.

## Veículo fora da tabela

Quando não houver cobertura, o veículo estiver acima do teto ou não existir plano aplicável, a tela explica o motivo. Use **Registrar negociação fora da tabela** para manter o caso no funil, mesmo sem proposta de preço.

## Acompanhar no funil

1. Acesse **Funil**.
2. Arraste o card para outra coluna ou selecione uma etapa no campo do card.
3. A mudança é salva imediatamente.
4. Clique em **Ver detalhes** para abrir a negociação.

A tela de detalhes reúne cliente, veículo, etapa, FIPE, número da cotação, plano escolhido, mensalidade, adesão, participação e validade. Use **Abrir proposta** para consultar o documento público a partir desse registro.

## Perfis e administração

- **Vendedor:** cota e acompanha as próprias negociações na base atribuída.
- **Administrador:** também configura regionais, bases, planos, tabelas, serviços, adicionais e cria acessos.

Para criar um usuário, acesse **Configuração > Usuários e permissões**. Vendedores precisam de base; a senha inicial deve ter ao menos 10 caracteres.

## Situações comuns

- **FIPE não respondeu:** informe marca, modelo, ano e valor manualmente.
- **Base incompatível:** confirme a UF de circulação e a base do perfil.
- **Sem plano:** leia o motivo exibido e registre a negociação para acompanhamento.
- **Valores recalculando:** aguarde **Valores atualizados** antes de gerar a proposta.
- **Sem acesso à configuração:** solicite uma conta de administrador.

## Conferência antes de enviar uma proposta

- Cliente, veículo, FIPE, UF e base conferidos;
- Plano, adicionais, cupom e adesão revisados;
- Indicador exibindo **Valores atualizados**;
- Proposta aberta em nova aba e link público copiado;
- Etapa do funil atualizada conforme o andamento comercial.
