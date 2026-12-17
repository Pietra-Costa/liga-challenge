import Link from 'next/link';

export default function QuoteManualPage() {
  return (
    <article className="manual-guide">
      <header className="page-heading">
        <div>
          <p className="eyebrow">GUIA PRÁTICO</p>
          <h1>Como cotar no Zelo</h1>
          <p>
            Do cadastro do cliente ao compartilhamento da proposta, veja o que
            fazer em cada etapa.
          </p>
        </div>
        <Link className="button button-primary" href="/negociacoes/nova">
          Começar uma cotação <span aria-hidden="true">→</span>
        </Link>
      </header>

      <section className="manual-hero" aria-labelledby="manual-hero-title">
        <div>
          <p className="eyebrow">DO CADASTRO À PROPOSTA</p>
          <h2 id="manual-hero-title">Uma cotação em quatro etapas</h2>
          <p>
            Separe os dados do cliente e do veículo. O sistema calcula os
            planos válidos para a UF e a base selecionadas.
          </p>
        </div>
        <ol className="manual-route" aria-label="Etapas da cotação">
          <li><strong>01</strong><span>Dados</span></li>
          <li><strong>02</strong><span>Cálculo</span></li>
          <li><strong>03</strong><span>Planos</span></li>
          <li><strong>04</strong><span>Proposta</span></li>
        </ol>
      </section>

      <aside className="notice manual-note">
        <strong>Antes de começar</strong>
        <p>
          Tenha nome, celular e e-mail do cliente, além dos dados do veículo.
          Em demonstrações e testes, use dados fictícios.
        </p>
      </aside>

      <ol className="manual-step-list">
        <li className="card manual-step">
          <span className="manual-step-number" aria-hidden="true">1</span>
          <div className="manual-step-content">
            <p className="eyebrow">CLIENTE E VEÍCULO</p>
            <h2>Preencha os dados da negociação</h2>
            <p>
              No menu lateral, abra <strong>Negociações</strong> e selecione{' '}
              <strong>Nova negociação</strong>.
            </p>
            <ul>
              <li>Informe nome completo, celular e e-mail do cliente.</li>
              <li>Preencha placa, tipo, marca, modelo/versão e ano modelo.</li>
              <li>
                Selecione a UF onde o veículo circula; ela determina a regional
                e a tabela usadas no cálculo.
              </li>
              <li>
                Consulte a FIPE ou informe o valor manualmente se a busca não
                estiver disponível.
              </li>
              <li>
                Confira a base de atendimento. Para vendedores, ela pode vir
                definida pelo perfil.
              </li>
            </ul>
          </div>
        </li>

        <li className="card manual-step">
          <span className="manual-step-number" aria-hidden="true">2</span>
          <div className="manual-step-content">
            <p className="eyebrow">SIMULAÇÃO</p>
            <h2>Calcule os planos disponíveis</h2>
            <p>
              Revise os campos e clique em{' '}
              <strong>Calcular planos disponíveis</strong>. A tela mostra a
              regional, a tabela vigente e os planos aplicáveis.
            </p>
            <p>
              Se alterar veículo, valor FIPE, UF ou base, a simulação anterior
              deixa de valer. Faça um novo cálculo antes de emitir.
            </p>
          </div>
        </li>

        <li className="card manual-step">
          <span className="manual-step-number" aria-hidden="true">3</span>
          <div className="manual-step-content">
            <p className="eyebrow">PLANOS E CONDIÇÕES</p>
            <h2>Compare e ajuste a proposta</h2>
            <ul>
              <li>Compare mensalidade, adesão, participação e serviços.</li>
              <li>Escolha o plano e marque os adicionais que o cliente deseja.</li>
              <li>
                Se necessário, ajuste a adesão ou aplique um cupom de 5%, 10%
                ou 15%.
              </li>
            </ul>
            <p>
              Após cada ajuste, aguarde o indicador mudar de{' '}
              <strong>Atualizando valores</strong> para{' '}
              <strong>Valores atualizados</strong>. O botão de emissão fica
              indisponível enquanto o recálculo estiver em andamento.
            </p>
          </div>
        </li>

        <li className="card manual-step">
          <span className="manual-step-number" aria-hidden="true">4</span>
          <div className="manual-step-content">
            <p className="eyebrow">EMISSÃO E COMPARTILHAMENTO</p>
            <h2>Gere e envie a proposta</h2>
            <p>
              Com os valores atualizados, clique em{' '}
              <strong>Gerar cotação e proposta</strong>. Depois de salvar,
              copie o link, abra a proposta ou compartilhe pelo WhatsApp.
            </p>
            <p>
              A cotação salva um retrato dos valores e das condições; mudanças
              futuras na tabela não alteram a proposta emitida. O link público
              fica disponível por sete dias.
            </p>
          </div>
        </li>
      </ol>

      <div className="manual-summary">
        <section className="card card-pad">
          <p className="eyebrow">SEM PLANO DISPONÍVEL?</p>
          <h2>Registre a negociação mesmo assim</h2>
          <p>
            Se o veículo estiver fora da tabela, a tela informa o motivo.
            Use <strong>Registrar negociação fora da tabela</strong> para
            guardar o caso no funil; não será emitida uma proposta de preço.
          </p>
        </section>
        <section className="card card-pad">
          <p className="eyebrow">DEPOIS DE COTAR</p>
          <h2>Acompanhe o andamento</h2>
          <p>
            Consulte a cotação em <strong>Cotações</strong> ou acompanhe e
            atualize a etapa comercial em <strong>Funil</strong>.
          </p>
          <div className="heading-actions manual-links">
            <Link className="button button-outline button-small" href="/cotacoes">
              Ver cotações
            </Link>
            <Link className="button button-outline button-small" href="/pipeline">
              Abrir funil
            </Link>
          </div>
        </section>
      </div>
    </article>
  );
}
