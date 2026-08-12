// Dashboard.jsx — Painel do CaixaCerto (by Kairos Financial Technology)
// React + Tailwind, tema claro/verde. Inclui: topbar com marca, hero com os 3 números,
// lista de lançamentos, feed do WhatsApp (IA), termômetro, projeção do caixa PJ,
// lançamento rápido e a trava Anti-Sangria.
//
// tailwind.config → fontFamily: { sans: ['"Plus Jakarta Sans"', ...], mono: ['"JetBrains Mono"', ...] }

import { useMemo, useState } from "react";
import KairosLogo from "./KairosLogo";

export const brl = (n) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (s) => parseFloat(String(s).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".")) || 0;

const DESPESAS_FIXAS_PJ = 3800;

const TIPOS = {
  venda:   { rot: "Venda / Entrada",           hint: "Entra na empresa",           cor: "text-emerald-700" },
  custo:   { rot: "Custo do Produto",          hint: "Matéria-prima, mercadoria",  cor: "text-amber-700" },
  despesa: { rot: "Despesa da Empresa",        hint: "Aluguel, luz, internet",     cor: "text-blue-700" },
  pessoal: { rot: "Gasto Pessoal / Retirada",  hint: "Sai do seu pró-labore",      cor: "text-red-700" },
};

const ABAS = ["Painel", "Posso comprar?", "Juros e multas", "Pró-labore"];

export default function Dashboard() {
  const [aba, setAba] = useState(0);
  const [aberto, setAberto] = useState(false);
  const [pendente, setPendente] = useState(null);   // lançamento travado pelo Anti-Sangria
  const [proLabore, setProLabore] = useState(2500);
  const [lancamentos, setLancamentos] = useState([
    { id: 1, d: "Hoje 09:12", desc: "Recebi 150 no PIX",                tipo: "venda",   valor: 150,     via: "wpp" },
    { id: 2, d: "Hoje 12:40", desc: "Almoço no shopping",               tipo: "pessoal", valor: -40,     via: "wpp" },
    { id: 3, d: "Ontem",      desc: "Compra de tecido (matéria-prima)", tipo: "custo",   valor: -320,    via: "wpp" },
    { id: 4, d: "Ontem",      desc: "Venda 3 peças – cartão",           tipo: "venda",   valor: 780,     via: "app" },
    { id: 5, d: "2 dias",     desc: "Internet da loja",                 tipo: "despesa", valor: -129.90, via: "app" },
    { id: 6, d: "3 dias",     desc: "Encomendas da semana",             tipo: "venda",   valor: 11550,   via: "app" },
    { id: 7, d: "4 dias",     desc: "Aluguel do ateliê",                tipo: "despesa", valor: -1900,   via: "app" },
    { id: 8, d: "5 dias",     desc: "Mercado de casa",                  tipo: "pessoal", valor: -720,    via: "wpp" },
  ]);

  const kpi = useMemo(() => {
    const soma = (f) => lancamentos.filter(f).reduce((s, l) => s + Math.abs(l.valor), 0);
    const faturamento = soma((l) => l.tipo === "venda");
    const cogs        = soma((l) => l.tipo === "custo");
    const saidasPJ    = soma((l) => l.tipo === "custo" || l.tipo === "despesa");
    const gastoPF     = soma((l) => l.tipo === "pessoal");
    const lucro       = faturamento - saidasPJ - proLabore;   // pró-labore é custo da empresa

    // Termômetro: 40% separação PF/PJ + 30% margem + 30% constância
    const separacao  = gastoPF <= proLabore ? 40 : Math.max(0, 40 - ((gastoPF - proLabore) / proLabore) * 80);
    const margemPts  = faturamento > 0 ? Math.max(0, Math.min(30, (lucro / faturamento) * 150)) : 0;
    const constancia = Math.min(30, lancamentos.length * 3.4);

    // Projeção do caixa PJ: 4 meses a partir do lucro atual
    const margemOp = faturamento > 0 ? (faturamento - cogs) / faturamento : 0.6;
    const geracao  = faturamento * margemOp - DESPESAS_FIXAS_PJ - proLabore;
    const projecao = [0, 1, 2, 3].map((i) => lucro + geracao * i);

    return {
      faturamento, gastoPF, lucro, geracao, margemOp,
      caixaPJ: lucro,
      pessoal: proLabore - gastoPF,
      pct: Math.min(100, Math.round((gastoPF / proLabore) * 100)),
      vendas: lancamentos.filter((l) => l.tipo === "venda").length,
      wppHoje: lancamentos.filter((l) => l.via === "wpp" && l.d.startsWith("Hoje")).length,
      nota: Math.round(separacao + margemPts + constancia),
      projecao,
    };
  }, [lancamentos, proLabore]);

  // Funil único: app e WhatsApp passam por aqui, então a trava nunca é contornada.
  const tentarLancar = (nv) => {
    if (nv.tipo === "pessoal" && kpi.gastoPF + Math.abs(nv.valor) > proLabore) {
      setPendente(nv); setAberto(false); return;
    }
    gravar(nv);
  };
  const gravar = (nv) => { setLancamentos((ls) => [nv, ...ls]); setAberto(false); setPendente(null); };

  const titulo = kpi.gastoPF > proLabore ? "Atenção: você passou do seu pró-labore este mês"
               : kpi.lucro >= 0          ? "Seu dinheiro está separado e sob controle"
                                         : "Contas separadas — mas a empresa fechou no vermelho";

  return (
    <div className="min-h-screen bg-[#F6F8F7] pb-28 font-sans text-[#16241E]">

      {/* topbar */}
      <div className="sticky top-0 z-30 border-b border-[#E4E8E6] bg-white/92 backdrop-blur">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-[22px] py-3">
          <KairosLogo />
          <nav className="flex gap-1 overflow-x-auto">
            {ABAS.map((t, i) => (
              <button key={t} onClick={() => setAba(i)} aria-selected={aba === i}
                className={`whitespace-nowrap rounded-full px-4 py-2.5 text-[13.5px] font-semibold transition
                  ${aba === i ? "bg-[#DFF3E8] text-[#0E7A47]" : "text-[#6B7C74] hover:bg-[#F0F3F1] hover:text-[#16241E]"}`}>
                {t}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-[1120px] px-[22px] py-[22px]">
        {aba === 0 && (
          <>
            {/* hero */}
            <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(118deg,#0B6B3C_0%,#12874C_46%,#22A868_100%)]
                            px-7 pb-7 pt-6 text-white shadow-[0_14px_34px_-22px_rgba(11,107,60,.9)]">
              <div className="absolute -right-16 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,.16),transparent_62%)]" />
              <div className="text-[13.5px] opacity-85">Olá, Dona Marta 👋 — Ateliê Marta Costura (MEI)</div>
              <h1 className="relative mb-5 mt-1.5 text-[clamp(20px,3.2vw,25px)] font-extrabold tracking-tight">{titulo}</h1>
              <div className="relative grid gap-3.5 md:grid-cols-3">
                <Tile l="Faturamento do mês" v={kpi.faturamento} s={<><b>{kpi.vendas}</b> vendas registradas</>} />
                <Tile l="Lucro real"         v={kpi.lucro}       s="depois de custos, despesas e pró-labore" />
                <Tile l="Saldo pessoal"      v={kpi.pessoal}     s="o que é seu, de verdade" />
              </div>
            </div>

            <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.85fr_1fr]">
              <div>
                <Card>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[17px] font-bold">Últimos lançamentos</h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DFF3E8] px-3 py-1.5 text-[11.5px] font-bold text-[#0E7A47]">
                      💬 {kpi.wppHoje} registrados pelo WhatsApp hoje
                    </span>
                  </div>
                  <div>
                    {lancamentos.map((l) => (
                      <div key={l.id} className="flex items-center gap-3 border-b border-[#E4E8E6] py-3.5 last:border-0">
                        <div className="w-[18px] flex-none text-center text-sm">{l.via === "wpp" ? "💬" : "📝"}</div>
                        <div className="min-w-0 flex-1">
                          <b className="block text-[14.5px] font-semibold">{l.desc}</b>
                          <small className="mt-0.5 block text-xs text-[#6B7C74]">
                            <em className={`not-italic font-semibold ${TIPOS[l.tipo].cor}`}>{TIPOS[l.tipo].rot}</em> · {l.d}
                          </small>
                        </div>
                        <div className={`whitespace-nowrap font-mono text-[15px] font-bold tabular-nums
                                        ${l.valor >= 0 ? "text-[#0E7A47]" : "text-[#C0392B]"}`}>
                          {l.valor >= 0 ? "+" : "−"} R$ {brl(Math.abs(l.valor))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <FeedWhatsApp onParse={tentarLancar} />

                <div className="mt-4 flex flex-wrap gap-3">
                  <button onClick={() => alert("Gerando planilha em Excel…")}
                    className="rounded-full bg-[#0E7A47] px-5 py-3.5 text-[13.5px] font-bold text-white transition hover:bg-[#0B6B3C]">
                    Exportar planilha (Excel)
                  </button>
                  <button onClick={() => alert("Gerando PDF…")}
                    className="rounded-full border border-[#E4E8E6] bg-white px-5 py-3.5 text-[13.5px] font-bold transition hover:border-[#0E7A47] hover:text-[#0E7A47]">
                    Exportar PDF
                  </button>
                  <button onClick={() => setAba(2)}
                    className="rounded-full border border-[#E4E8E6] bg-white px-5 py-3.5 text-[13.5px] font-bold transition hover:border-[#0E7A47] hover:text-[#0E7A47]">
                    Calcular juros de um boleto atrasado
                  </button>
                </div>
              </div>

              <div>
                <Termometro nota={kpi.nota} misturou={kpi.gastoPF > proLabore} semDivida={false}
                            temReserva={kpi.lucro >= DESPESAS_FIXAS_PJ} />
                <Card className="mt-4">
                  <h2 className="mb-3 text-[17px] font-bold">Projeção do caixa PJ</h2>
                  <Chart vals={kpi.projecao} labels={["Set", "Out", "Nov", "Dez"]} />
                  <button onClick={() => setAba(1)} className="mt-3.5 text-[13.5px] font-bold text-[#0E7A47] hover:underline">
                    Posso comprar isso hoje? →
                  </button>
                </Card>
              </div>
            </div>
          </>
        )}

        {aba === 1 && <SimuladorCompra kpi={kpi} proLabore={proLabore} />}
        {aba === 2 && <div className="text-[#6B7C74]">→ ver <code>CalculadoraJuros.jsx</code></div>}
        {aba === 3 && <ProLabore valor={proLabore} setValor={setProLabore} kpi={kpi} />}
      </div>

      {/* FAB em navy da marca: contrasta com o verde do painel sem competir com ele.
          O "+" em dourado amarra o botão à identidade Kairos. */}
      <button onClick={() => setAberto(true)}
        className="fixed bottom-6 right-6 z-20 flex items-center gap-2.5 rounded-full bg-[#152A47] px-6 py-4 text-[15px]
                   font-extrabold text-white shadow-[0_14px_32px_-10px_rgba(21,42,71,.6)] transition hover:-translate-y-1 hover:bg-[#1E3A61]
                   max-sm:left-1/2 max-sm:right-auto max-sm:-translate-x-1/2 max-sm:hover:-translate-x-1/2">
        <span className="font-mono text-xl font-bold text-[#C9A961]">+</span> Lançar em 30s
      </button>

      {aberto && <SheetLancamento onClose={() => setAberto(false)} onSave={tentarLancar} />}
      {pendente && (
        <AlertaAntiSangria lanc={pendente} jaUsado={kpi.gastoPF} proLabore={proLabore} caixaEmpresa={kpi.lucro}
          onCancel={() => setPendente(null)} onConfirm={() => gravar(pendente)} />
      )}
    </div>
  );
}

/* ---------------- primitivos ---------------- */
const Card = ({ children, className = "" }) => (
  <section className={`rounded-2xl border border-[#E4E8E6] bg-white px-[22px] py-5
                       shadow-[0_1px_2px_rgba(16,40,28,.05),0_8px_24px_-18px_rgba(16,40,28,.35)] ${className}`}>
    {children}
  </section>
);

const Tile = ({ l, v, s }) => (
  <div className="rounded-xl border border-white/25 bg-white/[.13] px-4 py-4">
    <div className="text-[10.5px] font-bold uppercase tracking-[.14em] opacity-85">{l}</div>
    <div className="my-1.5 font-mono text-[clamp(23px,4.4vw,27px)] font-bold tracking-tighter tabular-nums">R$ {brl(v)}</div>
    <div className="text-[11.5px] opacity-80">{s}</div>
  </div>
);

function Chart({ vals, labels }) {
  const max = Math.max(...vals.map(Math.abs), 1);
  return (
    <>
      <div className="flex h-[120px] items-end gap-2.5">
        {vals.map((v, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <em className="font-mono text-[10px] not-italic text-[#6B7C74]">
              {v < 0 ? "−" : ""}{brl(Math.abs(v)).split(",")[0]}
            </em>
            <i className={`w-full rounded-t-md transition-[height] duration-700
                          ${v < 0 ? "bg-[linear-gradient(180deg,#E4685A,#B33124)]" : "bg-[linear-gradient(180deg,#1FAE63,#0E7A47)]"}`}
               style={{ height: `${Math.max(5, (Math.abs(v) / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2.5 border-t border-[#E4E8E6] pt-2">
        {labels.map((l) => <span key={l} className="flex-1 text-center text-[11.5px] font-semibold text-[#6B7C74]">{l}</span>)}
      </div>
    </>
  );
}

function Termometro({ nota, misturou, semDivida, temReserva }) {
  const nivel = nota >= 75 ? "Saudável" : nota >= 50 ? "Atenção" : "Crítico";
  const item = (on, emoji, txt) => (
    <div className={`flex items-center gap-2.5 text-[13.5px] ${on ? "font-semibold" : "font-medium text-[#94A39C]"}`}>
      <span className={on ? "" : "opacity-55 grayscale"}>{emoji}</span> {txt}
    </div>
  );
  return (
    <Card>
      <h2 className="text-[17px] font-bold">Termômetro financeiro</h2>
      <div className="mt-3 font-mono text-[44px] font-bold leading-none tracking-[-.05em] text-[#0E7A47]">
        {nota} <i className="font-sans text-sm font-semibold not-italic tracking-normal text-[#6B7C74]">/ 100 · {nivel}</i>
      </div>
      <div className="my-4 h-2 overflow-hidden rounded-full bg-[#EAEEEC]">
        <div className="h-full rounded-full bg-[linear-gradient(90deg,#0E7A47,#1FAE63)] transition-[width] duration-700"
             style={{ width: `${nota}%` }} />
      </div>
      <div className="grid gap-2.5">
        {item(!misturou,  "🔒", "30 dias sem misturar contas")}
        {item(!misturou,  "🎯", "Pró-labore respeitado")}
        {item(semDivida,  "🧾", "Zero boleto atrasado")}
        {item(temReserva, "🏦", "Reserva de 1 mês")}
      </div>
    </Card>
  );
}

/* ---------------- WhatsApp (mock do parser de IA) ---------------- */
function FeedWhatsApp({ onParse }) {
  const [txt, setTxt] = useState("");

  // Em produção: chamada ao modelo com tool use, devolvendo
  // { intent, amount_cents, kind, category, payment_method, confidence }.
  const interpretar = () => {
    const t = txt.toLowerCase().trim();
    const m = t.match(/(\d+[.,]?\d*)/);
    if (!m) return;
    const v = num(m[1]);
    const entrada = /(recebi|entrou|vendi|caiu|pix de|ganhei)/.test(t);
    const pessoal = /(almo[çc]o|mercado|casa|escola|roupa|farm[áa]cia|meu|minha|pessoal|shopping)/.test(t);
    const insumo  = /(tecido|material|insumo|mercadoria|estoque|linha|z[íi]per|aviamento|fornecedor)/.test(t);
    const tipo = entrada ? "venda" : pessoal ? "pessoal" : insumo ? "custo" : "despesa";
    onParse({ id: `${Date.now()}`, d: "Hoje agora", desc: t.charAt(0).toUpperCase() + t.slice(1),
              tipo, valor: tipo === "venda" ? v : -v, via: "wpp" });
    setTxt("");
  };

  return (
    <Card className="mt-4">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold">Registrar pelo WhatsApp</h2>
        <span className="rounded-full bg-[#DFF3E8] px-3 py-1.5 text-[11.5px] font-bold text-[#0E7A47]">IA CaixaCerto</span>
      </div>
      <p className="mb-4 text-[13px] leading-relaxed text-[#6B7C74]">
        Mande texto ou áudio. A IA entende o valor, separa PF de PJ e registra sozinha.
      </p>
      <div className="ml-auto max-w-[88%] rounded-xl rounded-br-[3px] border border-[#BFE5CF] bg-[#DFF3E8] px-3 py-2.5 text-[13.5px]">
        “recebi 150 no pix do vestido da dona Maria”
      </div>
      <div className="mt-2.5 max-w-[88%] rounded-xl rounded-bl-[3px] border border-[#E4E8E6] bg-[#F2F5F3] px-3 py-2.5 text-[13.5px]">
        ✅ Registrei: <b>Venda R$ 150,00</b> · PIX · empresa (PJ).
      </div>
      <div className="mt-2.5 font-mono text-[11px] text-[#94A39C]">
        intent=lançamento · valor=150,00 · kind=revenue · conf=0.94
      </div>
      <div className="mt-3 flex gap-2.5">
        <input value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && interpretar()}
          placeholder="Simule: “gastei 40 no almoço”"
          className="flex-1 rounded-xl border border-[#E4E8E6] px-3.5 py-3 text-[15px] font-semibold outline-none focus:border-[#0E7A47] focus:ring-4 focus:ring-[#0E7A47]/15" />
        <button onClick={interpretar} className="rounded-full bg-[#0E7A47] px-5 text-[13.5px] font-bold text-white hover:bg-[#0B6B3C]">
          Enviar
        </button>
      </div>
    </Card>
  );
}

/* ---------------- Simulador "posso comprar?" ---------------- */
function SimuladorCompra({ kpi, proLabore }) {
  const [valor, setValor] = useState("3.200,00");
  const [quem, setQuem] = useState("pj");
  const [n, setN] = useState(6);

  const r = useMemo(() => {
    const v = num(valor);
    const caixaHoje = quem === "pj" ? kpi.caixaPJ : kpi.pessoal;
    const geracao   = quem === "pj" ? kpi.geracao : proLabore * 0.15;
    const parcela   = v / n;
    const saldos = []; let s = caixaHoje;
    for (let i = 1; i <= 3; i++) { s += geracao - (i <= n ? parcela : 0); saldos.push(s); }
    const pior = Math.min(...saldos), reserva = Math.max(300, DESPESAS_FIXAS_PJ * 0.5);

    if (caixaHoje - v >= reserva) return { cls: "ok", titulo: "Pode comprar à vista ✅", saldos, pior, parcela, caixaHoje,
      texto: `Depois de pagar R$ ${brl(v)} você ainda fica com R$ ${brl(caixaHoje - v)} de folga.`,
      dicas: ["Peça desconto à vista — costuma render 5% a 10%.", "Registre na hora, pra não sumir do caixa."] };
    if (pior >= 0) return { cls: "warn", titulo: `Só parcelando em ${n}x ⚠️`, saldos, pior, parcela, caixaHoje,
      texto: `À vista você ficaria no vermelho. Em ${n}x (R$ ${brl(parcela)}/mês) o caixa aguenta, mas o mês mais apertado fecha com só R$ ${brl(pior)}.`,
      dicas: ["Não pegue outra parcela em cima dessa.", "Só aceite se o parcelamento for sem juros."] };
    return { cls: "no", titulo: "Melhor esperar ❌", saldos, pior, parcela, caixaHoje,
      texto: `Mesmo em ${n}x o caixa fica negativo em R$ ${brl(Math.abs(pior))} no pior mês.`,
      dicas: [`Junte por ${Math.ceil(v / Math.max(geracao, 1))} meses e compre à vista.`, "Ou reduza o valor da compra."] };
  }, [valor, quem, n, kpi, proLabore]);

  return (
    <Card>
      <h2 className="text-[17px] font-bold">Posso comprar isso hoje?</h2>
      <p className="mb-4 mt-0.5 text-[13px] leading-relaxed text-[#6B7C74]">
        Digite o valor e o CaixaCerto olha o seu fluxo dos próximos 3 meses antes de responder.
      </p>
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <Campo label="Quanto custa?">
            <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal"
              className="w-full rounded-xl border border-[#E4E8E6] px-3.5 py-3 font-mono text-2xl font-bold text-[#0E7A47] outline-none focus:border-[#0E7A47] focus:ring-4 focus:ring-[#0E7A47]/15" />
          </Campo>
          <Campo label="É pra empresa ou pra você?">
            <Select value={quem} onChange={setQuem}
              opts={[["pj", "Empresa (equipamento, estoque, reforma)"], ["pf", "Pessoal (sai do pró-labore)"]]} />
          </Campo>
          <Campo label="Se parcelar, em quantas vezes?">
            <Select value={String(n)} onChange={(v) => setN(parseInt(v, 10))}
              opts={[["1", "À vista"], ["3", "3x"], ["6", "6x"], ["10", "10x"], ["12", "12x"]]} />
          </Campo>
        </div>
        <div>
          <Veredito cls={r.cls} titulo={r.titulo}>
            <p className="text-[13.5px] leading-relaxed text-[#6B7C74]">{r.texto}</p>
            <ul className="mt-2.5 list-disc pl-4 text-[12.5px] leading-relaxed text-[#6B7C74]">
              {r.dicas.map((d) => <li key={d}>{d}</li>)}
            </ul>
            <div className="mt-3.5 grid grid-cols-3 gap-2.5">
              <Mini l="Caixa hoje" n={`R$ ${brl(r.caixaHoje)}`} />
              <Mini l="Parcela"    n={`R$ ${brl(r.parcela)}`} />
              <Mini l="Pior mês"   n={`R$ ${brl(r.pior)}`} cor={r.pior < 0 ? "text-[#C0392B]" : "text-[#0E7A47]"} />
            </div>
          </Veredito>
          <div className="mt-4"><Chart vals={r.saldos} labels={["+1 mês", "+2 meses", "+3 meses"]} /></div>
        </div>
      </div>
    </Card>
  );
}

/* ---------------- Pró-labore ---------------- */
function ProLabore({ valor, setValor, kpi }) {
  const [vida, setVida] = useState("2.170,00");
  const base = num(vida) * 1.15;
  const teto = kpi.faturamento * kpi.margemOp * 0.6;
  const sug = Math.max(0, Math.min(base, teto));
  const pct = Math.min(100, Math.round((kpi.gastoPF / valor) * 100));
  const estourou = kpi.gastoPF > valor;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <h2 className="text-[17px] font-bold">Seu salário fixo (pró-labore)</h2>
        <p className="mb-4 mt-0.5 text-[13px] leading-relaxed text-[#6B7C74]">
          É o valor que sai da empresa pra sua conta todo mês. Tudo que passar disso é sangria — e a trava avisa.
        </p>
        <Campo label="Quanto custa a sua casa por mês?">
          <input value={vida} onChange={(e) => setVida(e.target.value)} inputMode="decimal"
            className="w-full rounded-xl border border-[#E4E8E6] px-3.5 py-3 font-mono text-2xl font-bold text-[#0E7A47] outline-none focus:border-[#0E7A47] focus:ring-4 focus:ring-[#0E7A47]/15" />
        </Campo>
        <Campo label="Pró-labore definido">
          <input value={brl(valor)} onChange={(e) => setValor(num(e.target.value) || 1)} inputMode="decimal"
            className="w-full rounded-xl border border-[#E4E8E6] px-3.5 py-3 font-mono text-2xl font-bold text-[#0E7A47] outline-none focus:border-[#0E7A47] focus:ring-4 focus:ring-[#0E7A47]/15" />
        </Campo>
        <div className="rounded-xl bg-[linear-gradient(118deg,#0B6B3C,#22A868)] p-[18px] text-white">
          <div className="text-[10.5px] font-bold uppercase tracking-[.15em] opacity-85">Sugestão do CaixaCerto</div>
          <div className="my-1.5 font-mono text-[33px] font-bold tracking-tighter">R$ {brl(sug)}</div>
          <p className="text-[12.5px] leading-relaxed opacity-90">
            {teto < base
              ? `Sua casa custa R$ ${brl(num(vida))}, mas pelo que a empresa fatura hoje o máximo saudável é R$ ${brl(Math.max(0, teto))}. Faltam R$ ${brl(base - teto)} por mês.`
              : `Custo de vida R$ ${brl(num(vida))} + 15% de colchão. A empresa aguenta esse valor com folga.`}
          </p>
        </div>
      </Card>

      <Card>
        <h2 className="mb-2 text-[17px] font-bold">Como está o mês</h2>
        <Split t="Pró-labore do mês" v={`R$ ${brl(valor)}`} />
        <Split t="Já retirado"       v={`R$ ${brl(kpi.gastoPF)}`} cor="text-[#C0392B]" />
        <Split t="Ainda disponível"  v={`R$ ${brl(valor - kpi.gastoPF)}`} cor="text-[#0E7A47]" />
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#EAEEEC]">
          <div className={`h-full rounded-full transition-[width] duration-700
                          ${estourou ? "bg-[linear-gradient(90deg,#C0392B,#E4685A)]" : "bg-[linear-gradient(90deg,#0E7A47,#1FAE63)]"}`}
               style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-[#6B7C74]">
          {estourou
            ? `Você já passou R$ ${brl(kpi.gastoPF - valor)} do combinado. Esse dinheiro saiu do caixa da empresa.`
            : `Você usou ${pct}% do seu salário este mês. Está dentro do combinado.`}
        </p>
      </Card>
    </div>
  );
}

/* ---------------- Lançamento rápido ---------------- */
function SheetLancamento({ onClose, onSave }) {
  const [tipo, setTipo] = useState("venda");
  const [valor, setValor] = useState("");
  const [desc, setDesc] = useState("");

  const salvar = () => {
    const v = num(valor);
    if (!v || !desc.trim()) return;
    onSave({ id: `${Date.now()}`, d: "Agora", desc: desc.trim(), tipo, valor: tipo === "venda" ? v : -v, via: "app" });
  };

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 z-[39] bg-[#102420]/40 backdrop-blur-[3px]" />
      <div role="dialog" aria-modal="true"
        className="fixed inset-x-0 bottom-0 z-40 mx-auto max-h-[92vh] max-w-[520px] overflow-auto rounded-t-3xl bg-white px-5 pb-7 pt-2.5
                   shadow-[0_-18px_44px_-22px_rgba(16,40,28,.5)]">
        <div className="mx-auto mb-4 mt-1.5 h-1 w-10 rounded-full bg-[#DDE3E0]" />
        <h3 className="mb-4 text-[18px] font-extrabold">Lançamento rápido</h3>

        <Campo label="Quanto foi?">
          <input autoFocus inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="R$ 0,00"
            className="w-full rounded-xl border border-[#E4E8E6] px-3.5 py-3 font-mono text-2xl font-bold text-[#0E7A47] outline-none focus:border-[#0E7A47] focus:ring-4 focus:ring-[#0E7A47]/15" />
        </Campo>
        <Campo label="O que foi?">
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ex.: 3 peças no cartão, tecido, mercado de casa"
            className="w-full rounded-xl border border-[#E4E8E6] px-3.5 py-3 text-[15px] font-semibold outline-none focus:border-[#0E7A47] focus:ring-4 focus:ring-[#0E7A47]/15" />
        </Campo>
        <Campo label="De quem é esse dinheiro?">
          <div className="grid grid-cols-2 gap-2.5">
            {Object.entries(TIPOS).map(([k, t]) => (
              <button key={k} onClick={() => setTipo(k)} aria-pressed={tipo === k}
                className={`rounded-xl border px-3 py-3.5 text-left text-[12.5px] font-bold transition
                  ${tipo === k ? "border-[#0E7A47] bg-[#0E7A47] text-white" : "border-[#E4E8E6] bg-white"}`}>
                {t.rot}
                <small className={`mt-1 block text-[10.5px] font-medium ${tipo === k ? "text-white/80" : "text-[#6B7C74]"}`}>{t.hint}</small>
              </button>
            ))}
          </div>
        </Campo>
        <button onClick={salvar} className="w-full rounded-full bg-[#0E7A47] py-4 text-[15px] font-extrabold text-white hover:bg-[#0B6B3C]">
          Salvar lançamento
        </button>
      </div>
    </>
  );
}

/* ---------------- Trava Anti-Sangria ---------------- */
function AlertaAntiSangria({ lanc, jaUsado, proLabore, caixaEmpresa, onCancel, onConfirm }) {
  const v = Math.abs(lanc.valor);
  const excedente = jaUsado + v - proLabore;
  return (
    <div className="fixed inset-x-4 bottom-6 z-50 mx-auto max-w-[500px] rounded-2xl border border-[#F0C9C2] border-l-4 border-l-[#C0392B]
                    bg-white px-5 py-4.5 shadow-[0_26px_50px_-20px_rgba(16,40,28,.55)]">
      <div className="mb-2 text-base font-extrabold leading-snug text-[#C0392B]">⚠️ Opa — isso é sangria, não é lucro</div>
      <p className="mb-4 text-[13.5px] leading-relaxed text-[#6B7C74]">
        Você já retirou <b className="text-[#16241E]">R$ {brl(jaUsado)}</b> do seu pró-labore de{" "}
        <b className="text-[#16241E]">R$ {brl(proLabore)}</b>. Esse gasto de <b className="text-[#16241E]">R$ {brl(v)}</b> passa{" "}
        <b className="text-[#16241E]">R$ {brl(excedente)}</b> do combinado.
        <br />Se tirar agora, a empresa fica com <b className="text-[#16241E]">R$ {brl(caixaEmpresa - excedente)}</b> pra pagar as contas do próximo mês.
      </p>
      <div className="flex gap-2.5">
        <button onClick={onCancel} className="flex-1 rounded-xl bg-[#0E7A47] py-3.5 text-[13px] font-bold text-white">Deixa pra lá</button>
        <button onClick={onConfirm} className="flex-1 rounded-xl border border-[#E4E8E6] py-3.5 text-[13px] font-bold text-[#6B7C74] hover:text-[#16241E]">
          Sei o que faço, registrar
        </button>
      </div>
    </div>
  );
}

/* ---------------- utilitários de form ---------------- */
export const Campo = ({ label, children }) => (
  <div className="mb-4">
    <label className="mb-2 block text-[11px] font-bold uppercase tracking-[.11em] text-[#6B7C74]">{label}</label>
    {children}
  </div>
);

export const Select = ({ value, onChange, opts }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)}
    className="w-full appearance-none rounded-xl border border-[#E4E8E6] bg-white px-3.5 py-3 text-[15px] font-semibold outline-none focus:border-[#0E7A47] focus:ring-4 focus:ring-[#0E7A47]/15">
    {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
);

export const Mini = ({ l, n, cor = "" }) => (
  <div className="rounded-xl border border-[#E4E8E6] bg-white px-3 py-2.5">
    <div className="text-[9.5px] font-bold uppercase tracking-[.13em] text-[#6B7C74]">{l}</div>
    <div className={`mt-1.5 font-mono text-[17px] font-bold ${cor}`}>{n}</div>
  </div>
);

export const Veredito = ({ cls, titulo, children }) => {
  const s = {
    ok:   ["border-l-[#0E7A47] bg-[#F1F9F4]", "text-[#0E7A47]"],
    warn: ["border-l-[#B7791F] bg-[#FDF8EE]", "text-[#B7791F]"],
    no:   ["border-l-[#C0392B] bg-[#FDF2F0]", "text-[#C0392B]"],
  }[cls];
  return (
    <div className={`rounded-xl border border-[#E4E8E6] border-l-4 px-[18px] py-4 ${s[0]}`}>
      <div className={`mb-2 text-[16.5px] font-extrabold ${s[1]}`}>{titulo}</div>
      {children}
    </div>
  );
};

const Split = ({ t, v, cor = "" }) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-[#E4E8E6] py-3 text-[13.5px] last:border-0">
    <span className="text-[#6B7C74]">{t}</span>
    <b className={`font-mono text-[15px] ${cor}`}>{v}</b>
  </div>
);
