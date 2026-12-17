"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { QuoteInput, QuoteResult } from "@/domain/quote-engine/types";
import type { CustomerValues, VehicleValues } from "@/server/shared-types";
import FipeLookup from "./fipe-lookup";
import PhoneInput from "./forms/phone-input";
import FoldSend from "./fold-send";

type BaseOption = { id: string; name: string; regionalIds: string[] };
type CreateResponse = {
  negotiationId: string;
  quoteNumber: string;
  publicUrl: string;
  snapshot: unknown;
};

function parseBrl(value: string): number | null {
  if (!value.trim()) return null;
  const digits = value
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const amount = Number(digits);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}
function formatMoney(centavos: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(centavos / 100);
}
function localDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find(item => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export default function NegotiationFlow({
  bases,
  defaultBaseId,
  canChooseBase,
}: {
  bases: BaseOption[];
  defaultBaseId: string | null;
  canChooseBase: boolean;
}) {
  const [customer, setCustomer] = useState<CustomerValues>({
    name: "",
    phone: "",
    email: "",
  });
  const [vehicle, setVehicle] = useState<VehicleValues>({
    plate: "",
    type: "carro",
    brand: "",
    model: "",
    version: "",
    modelYear: null,
    fipeValueCentavos: 0,
    circulationUf: "",
    fipeOrigin: "manual",
  });
  const [fipeText, setFipeText] = useState("");
  const [base, setBase] = useState(defaultBaseId ?? bases[0]?.id ?? "");
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<
    Record<string, string[]>
  >({});
  const [adhesions, setAdhesions] = useState<Record<string, number>>({});
  const [adhesionTexts, setAdhesionTexts] = useState<Record<string, string>>(
    {},
  );
  const [coupon, setCoupon] = useState<number | null>(null);
  const [result, setResult] = useState<QuoteResult | null>(null);
  const [availableResult, setAvailableResult] = useState<QuoteResult | null>(
    null,
  );
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [saving, setSaving] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [message, setMessage] = useState("");
  const [created, setCreated] = useState<CreateResponse | null>(null);
  const requestKey = useRef("");
  function invalidateQuote() {
    setResult(null);
    setAvailableResult(null);
    setSelectedPlan(null);
    setSelectedAddons({});
    setAdhesions({});
    setAdhesionTexts({});
    setCoupon(null);
    setNeedsRefresh(false);
  }
  const quoteInput: QuoteInput = useMemo(
    () => ({
      data: localDate(),
      base,
      uf: vehicle.circulationUf || null,
      tipo: vehicle.type,
      marca: vehicle.brand,
      modelo: vehicle.model,
      ano_modelo: vehicle.modelYear,
      valor_fipe_centavos: vehicle.fipeValueCentavos,
      plano: selectedPlan,
      adicionais: selectedAddons,
      adesoes: adhesions,
      cupom_pct: coupon,
    }),
    [base, vehicle, selectedPlan, selectedAddons, adhesions, coupon],
  );
  const adjustmentKey = useMemo(
    () => JSON.stringify({ selectedPlan, selectedAddons, adhesions, coupon }),
    [selectedPlan, selectedAddons, adhesions, coupon],
  );
  const quoteDateValid =
    customer.name.trim() &&
    customer.phone.trim() &&
    customer.email.trim() &&
    vehicle.plate.trim() &&
    vehicle.brand.trim() &&
    vehicle.model.trim() &&
    vehicle.circulationUf.trim() &&
    vehicle.fipeValueCentavos > 0 &&
    base;

  useEffect(() => {
    if (!availableResult || !quoteDateValid || !needsRefresh) return;
    const timer = window.setTimeout(() => void simulate(), 500);
    return () => window.clearTimeout(timer);
    // The serialized adjustment key is deliberately the debounce trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adjustmentKey, needsRefresh, availableResult, quoteDateValid]);

  async function simulate(event?: FormEvent) {
    event?.preventDefault();
    setMessage("");
    setSimulating(true);
    try {
      const response = await fetch("/api/quotes/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(quoteInput),
      });
      const payload = await response.json();
      if (!response.ok)
        throw new Error(
          payload.error ??
            payload.mensagem ??
            "Não foi possível simular a cotação.",
        );
      setResult(payload as QuoteResult);
      setNeedsRefresh(false);
      if (payload.status === "ok") setAvailableResult(payload as QuoteResult);
      if (payload.status === "ok")
        setMessage(
          "Valores atualizados. Confira serviços e condições antes de gerar a proposta.",
        );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao calcular.");
      setResult(null);
    } finally {
      setSimulating(false);
    }
  }

  async function issueQuote() {
    setSaving(true);
    setMessage("");
    if (!requestKey.current) requestKey.current = crypto.randomUUID();
    try {
      const response = await fetch("/api/negotiations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          vehicle,
          quote: {
            base,
            plano: selectedPlan,
            adicionais: selectedAddons,
            adesoes: adhesions,
            cupom_pct: coupon,
          },
          idempotencyKey: requestKey.current,
        }),
      });
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.error ?? "Não foi possível salvar a cotação.");
      setCreated(payload as CreateResponse);
      setMessage("Cotação salva. O link público já pode ser compartilhado.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Falha ao salvar a cotação.",
      );
      throw error;
    } finally {
      setSaving(false);
    }
  }

  function chooseFipe(option: {
    type: VehicleValues["type"];
    brand: string;
    model: string;
    yearLabel: string;
    modelYear: number | null;
    fipeValueCentavos: number;
  }) {
    setVehicle(current => ({
      ...current,
      type: option.type,
      brand: option.brand,
      model: option.model,
      version: option.yearLabel,
      modelYear: option.modelYear,
      fipeValueCentavos: option.fipeValueCentavos,
      fipeOrigin: "api",
    }));
    setFipeText(
      new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2 }).format(
        option.fipeValueCentavos / 100,
      ),
    );
    invalidateQuote();
  }

  if (created) {
    return (
      <section className="card card-pad success-panel">
        <span className="success-mark" aria-hidden="true">
          ✓
        </span>
        <p className="eyebrow">COTAÇÃO {created.quoteNumber}</p>
        <h2>Proposta pronta para compartilhar</h2>
        <p className="muted">
          O retrato desta cotação foi salvo. Alterações futuras nas tabelas não
          mudarão esta proposta.
        </p>
        <div className="quote-link-box">
          <input
            aria-label="Link público da proposta"
            readOnly
            value={created.publicUrl}
          />
          <button
            className="button button-secondary button-small"
            onClick={() =>
              void navigator.clipboard
                .writeText(created.publicUrl)
                .then(() => setMessage("Link copiado."))
            }
          >
            Copiar
          </button>
        </div>
        <div className="heading-actions">
          <a
            className="button button-primary"
            href={created.publicUrl}
            target="_blank"
            rel="noreferrer"
          >
            Abrir proposta
          </a>
          <a
            className="button button-outline"
            href={`https://wa.me/?text=${encodeURIComponent(`Olá, ${customer.name}! Segue sua proposta Zelo: ${created.publicUrl}`)}`}
            target="_blank"
            rel="noreferrer"
          >
            Enviar no WhatsApp
          </a>
          <Link className="button button-ghost" href="/negociacoes">
            Ir às negociações
          </Link>
        </div>
        {message && (
          <p role="status" className="notice">
            {message}
          </p>
        )}
      </section>
    );
  }

  const ok =
    result?.status === "ok"
      ? result
      : availableResult?.status === "ok"
        ? availableResult
        : null;
  const outside = result?.status === "fora_da_tabela" ? result : null;
  return (
    <form className="stack" onSubmit={simulate}>
      <section className="card card-pad">
        <div className="section-heading">
          <div>
            <h2>1. Cliente</h2>
            <p>Quem receberá a proposta?</p>
          </div>
          <span className="step-indicator">ETAPA 1</span>
        </div>
        <div className="form-grid">
          <label className="field">
            <span>Nome completo</span>
            <input
              required
              maxLength={120}
              autoComplete="name"
              value={customer.name}
              onChange={event =>
                setCustomer({ ...customer, name: event.target.value })
              }
            />
          </label>
          <PhoneInput
            id="customer-phone"
            name="phone"
            label="Celular"
            required
            value={customer.phone}
            onChange={phone => setCustomer({ ...customer, phone })}
          />
          <label className="field field-wide">
            <span>E-mail</span>
            <input
              required
              type="email"
              autoComplete="email"
              value={customer.email}
              onChange={event =>
                setCustomer({ ...customer, email: event.target.value })
              }
            />
          </label>
        </div>
      </section>

      <section className="card card-pad">
        <div className="section-heading">
          <div>
            <h2>2. Veículo</h2>
            <p>A UF de circulação determina a regional e a tabela de preços.</p>
          </div>
          <span className="step-indicator">ETAPA 2</span>
        </div>
        <div className="form-grid">
          <label className="field">
            <span>Placa</span>
            <input
              required
              minLength={7}
              maxLength={8}
              autoCapitalize="characters"
              placeholder="ABC1D23"
              value={vehicle.plate}
              onChange={event =>
                setVehicle({
                  ...vehicle,
                  plate: event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, ""),
                })
              }
            />
          </label>
          <label className="field">
            <span>Tipo de veículo</span>
            <select
              value={vehicle.type}
              onChange={event => {
                setVehicle({
                  ...vehicle,
                  type: event.target.value as VehicleValues["type"],
                  brand: "",
                  model: "",
                  version: "",
                  modelYear: null,
                  fipeValueCentavos: 0,
                  fipeOrigin: "manual",
                });
                setFipeText("");
                invalidateQuote();
              }}
            >
              <option value="carro">Carro</option>
              <option value="moto">Moto</option>
              <option value="caminhao">Caminhão</option>
            </select>
          </label>
          <FipeLookup type={vehicle.type} onSelect={chooseFipe} />
          <label className="field">
            <span>Marca</span>
            <input
              required
              value={vehicle.brand}
              onChange={event => {
                setVehicle({
                  ...vehicle,
                  brand: event.target.value,
                  fipeOrigin: "manual",
                });
                invalidateQuote();
              }}
            />
          </label>
          <label className="field">
            <span>Modelo / versão</span>
            <input
              required
              value={vehicle.model}
              onChange={event => {
                setVehicle({
                  ...vehicle,
                  model: event.target.value,
                  fipeOrigin: "manual",
                });
                invalidateQuote();
              }}
            />
          </label>
          <label className="field">
            <span>Ano modelo</span>
            <input
              type="number"
              min="1900"
              max="2100"
              value={vehicle.modelYear ?? ""}
              onChange={event => {
                setVehicle({
                  ...vehicle,
                  modelYear: event.target.value
                    ? Number(event.target.value)
                    : null,
                  fipeOrigin: "manual",
                });
                invalidateQuote();
              }}
            />
          </label>
          <label className="field">
            <span>Valor FIPE (R$)</span>
            <input
              inputMode="decimal"
              placeholder="0,00"
              required
              value={fipeText}
              onChange={event => {
                const text = event.target.value;
                setFipeText(text);
                setVehicle({
                  ...vehicle,
                  fipeValueCentavos: parseBrl(text) ?? 0,
                  fipeOrigin: "manual",
                });
                invalidateQuote();
              }}
            />
            <small className="muted">
              {vehicle.fipeOrigin === "api"
                ? "Valor preenchido pela consulta FIPE; você pode ajustar."
                : "Se a consulta não estiver disponível, informe o valor manualmente."}
            </small>
          </label>
          <label className="field">
            <span>Estado onde circula</span>
            <select
              required
              value={vehicle.circulationUf}
              onChange={event => {
                setVehicle({ ...vehicle, circulationUf: event.target.value });
                invalidateQuote();
              }}
            >
              <option value="">Selecione a UF</option>
              {[
                "AC",
                "AL",
                "AP",
                "AM",
                "BA",
                "CE",
                "DF",
                "ES",
                "GO",
                "MA",
                "MT",
                "MS",
                "MG",
                "PA",
                "PB",
                "PR",
                "PE",
                "PI",
                "RJ",
                "RN",
                "RS",
                "RO",
                "RR",
                "SC",
                "SP",
                "SE",
                "TO",
              ].map(uf => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Base de atendimento</span>
            <select
              required
              disabled={!canChooseBase}
              value={base}
              onChange={event => {
                setBase(event.target.value);
                invalidateQuote();
              }}
            >
              <option value="">Selecione a base</option>
              {bases.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            {!canChooseBase && (
              <small className="muted">Base definida pelo seu perfil.</small>
            )}
          </label>
        </div>
      </section>

      <div className="form-actions">
        <button
          className="button button-primary"
          disabled={!quoteDateValid || simulating}
          type="submit"
        >
          {simulating ? <><span className="button-loader" aria-hidden="true"><i /><i /><i /></span> Calculando planos</> : "Calcular planos disponíveis"}
        </button>
      </div>
      {message && !created && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {result?.status === "erro" && (
        <p className="notice notice-error" role="alert">
          {result.mensagem}
        </p>
      )}
      {outside && (
        <section className="notice notice-warn">
          <strong>
            Veículo fora da tabela — {outside.motivo.replaceAll("_", " ")}
          </strong>
          <p>
            {outside.mensagem}
            {outside.teto_centavos != null
              ? ` Teto: ${formatMoney(outside.teto_centavos)}.`
              : ""}
          </p>
          <p>
            A negociação e o motivo serão registrados, mas não há planos para
            apresentar.
          </p>
          <button
            className="button button-primary button-small"
            type="button"
            disabled={saving}
            onClick={() => void issueQuote().catch(() => undefined)}
          >
            {saving ? "Salvando…" : "Registrar negociação fora da tabela"}
          </button>
        </section>
      )}
      {ok && (
        <>
          <section className="card card-pad">
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                  {ok.regional.toUpperCase()} · {ok.tabela}
                </p>
                <h2>3. Compare os planos</h2>
                <p>Valores calculados pela tabela vigente em {localDate()}.</p>
              </div>
              <span className="pill">
                FIPE {formatMoney(vehicle.fipeValueCentavos)}
              </span>
            </div>
            <div className="plans-grid">
              {ok.planos.map(plan => (
                <article
                  key={plan.plano}
                  className={`plan-card${selectedPlan === plan.plano ? " selected" : ""}`}
                >
                  <label className="plan-radio">
                    <input
                      type="radio"
                      name="plan"
                      checked={selectedPlan === plan.plano}
                      onChange={() => {
                        setSelectedPlan(plan.plano);
                        setNeedsRefresh(true);
                      }}
                    />
                    <span>Escolher este plano</span>
                  </label>
                  <div className="section-heading">
                    <div>
                      <h3>{plan.nome_plano}</h3>
                      <p className="muted">
                        {plan.qtd_servicos} serviços incluídos
                      </p>
                    </div>
                    {selectedPlan === plan.plano && (
                      <span className="pill">Escolhido</span>
                    )}
                  </div>
                  <div className="plan-price">
                    {formatMoney(plan.mensalidade_final_centavos)}
                    <small> / mês</small>
                  </div>
                  <div className="summary-line">
                    <span>Adesão</span>
                    <span className="money">
                      {formatMoney(plan.adesao_final_centavos)}
                    </span>
                  </div>
                  <div className="summary-line">
                    <span>Participação</span>
                    <span className="money">
                      {formatMoney(ok.participacao.valor_centavos)}
                      {ok.participacao.tipo === "percentual"
                        ? ` (${(ok.participacao.bps ?? 0) / 100}%)`
                        : ""}
                    </span>
                  </div>
                  {ok.cobra_rastreador && (
                    <p className="notice">Esta faixa exige rastreador.</p>
                  )}
                  <details>
                    <summary>Ver serviços incluídos</summary>
                    <ul className="service-list">
                      {plan.servicos.map((service, index) => (
                        <li key={`${service.nome}-${index}`}>
                          {service.nome}
                          {service.detalhe ? ` — ${service.detalhe}` : ""}
                        </li>
                      ))}
                    </ul>
                  </details>
                  {!!plan.adicionais.length && (
                    <div className="addons-list">
                      <strong>Adicionais por mês</strong>
                      {plan.adicionais.map(addon => (
                        <label className="addon-option" key={addon.id}>
                          <input
                            type="checkbox"
                            checked={
                              selectedAddons[plan.plano]?.includes(addon.id) ??
                              false
                            }
                            onChange={event => {
                              setNeedsRefresh(true);
                              setSelectedAddons(current => ({
                                ...current,
                                [plan.plano]: event.target.checked
                                  ? [...(current[plan.plano] ?? []), addon.id]
                                  : (current[plan.plano] ?? []).filter(
                                      id => id !== addon.id,
                                    ),
                              }));
                            }}
                          />
                          <span>
                            <strong>
                              {addon.nome} · {formatMoney(addon.preco_centavos)}
                            </strong>
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                  <label className="field">
                    <span>Adesão combinada (R$)</span>
                    <input
                      inputMode="decimal"
                      value={
                        adhesionTexts[plan.plano] ??
                        new Intl.NumberFormat("pt-BR", {
                          minimumFractionDigits: 2,
                        }).format(plan.adesao_original_centavos / 100)
                      }
                      onChange={event => {
                        const text = event.target.value;
                        setNeedsRefresh(true);
                        setAdhesionTexts(current => ({
                          ...current,
                          [plan.plano]: text,
                        }));
                        setAdhesions(current => ({
                          ...current,
                          [plan.plano]: parseBrl(text) ?? 0,
                        }));
                      }}
                    />
                    <small className="muted">
                      Original: {formatMoney(plan.adesao_original_centavos)}.
                      Informe zero ou mais.
                    </small>
                  </label>
                </article>
              ))}
            </div>
            <div className="quote-adjustments">
              <label className="field">
                <span>Cupom de desconto</span>
                <select
                  value={coupon ?? ""}
                  onChange={event => {
                    setCoupon(
                      event.target.value ? Number(event.target.value) : null,
                    );
                    setNeedsRefresh(true);
                  }}
                >
                  <option value="">Sem cupom</option>
                  <option value="5">5%</option>
                  <option value="10">10%</option>
                  <option value="15">15%</option>
                </select>
              </label>
              <div className="field">
                <span>Validade da proposta</span>
                <div className="readout">
                  Até{" "}
                  {new Date(`${ok.valida_ate}T12:00:00`).toLocaleDateString(
                    "pt-BR",
                  )}
                </div>
              </div>
            </div>
            <p className="muted fine-print quote-help">
              O desconto vale para a mensalidade com adicionais. A proposta é válida por sete dias e os valores se atualizam automaticamente quando você altera plano, adicionais, cupom ou adesão.
            </p>
            <div className="form-actions">
              <div className="quote-refresh-status" aria-live="polite">
                {simulating || needsRefresh ? <><span className="button-loader" aria-hidden="true"><i /><i /><i /></span> Atualizando valores</> : "Valores atualizados"}
              </div>
              <FoldSend className="quote-send" disabled={saving || simulating || needsRefresh} onSend={issueQuote} label={selectedPlan ? "Gerar cotação e proposta" : "Gerar cotação"} pendingLabel="Gerando" successLabel="Proposta gerada" retryLabel="Tentar novamente" />
            </div>
          </section>
          <p className="muted fine-print">
            A mensalidade é determinada pela tabela, pelos adicionais e pelo
            cupom. A participação é uma referência conforme a faixa; o
            rastreador, quando exigido, não tem valor adicional nesta cotação.
          </p>
        </>
      )}
    </form>
  );
}
