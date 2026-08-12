// CalculadoraJuros.jsx — módulo "Juros e multas" do CaixaCerto
// 3 blocos: (1) atualização de boleto em atraso, (2) custo real de um parcelamento,
// (3) fila de prioridade de dívidas por custo/dia.
//
// Regra padrão do CDC para dívida de consumo: multa 2% + juros de mora 1% a.m. pro rata die.
// Aqui os valores são number por simplicidade do protótipo; em produção use centavos (int).

import { useMemo, useState } from "react";
import { brl, num, Campo, Mini, Veredito } from "./Dashboard";

/** Taxa efetiva mensal de um parcelamento Price, por bisseção (equivalente a uma IRR). */
export function taxaPrice(pv, pmt, n) {
  if (pmt * n <= pv) return 0;                       // sem juros
  let lo = 0, hi = 1;
  for (let k = 0; k < 80; k++) {
    const i = (lo + hi) / 2;
    const val = pmt * (1 - Math.pow(1 + i, -n)) / i; // valor presente das parcelas
    if (val > pv) lo = i; else hi = i;
  }
  return (lo + hi) / 2;
}

const DIVIDAS = [
  { nome: "Cartão da maquininha",      saldo: 2100, taxa: 14.9 },
  { nome: "Cheque especial",           saldo: 800,  taxa: 8.2 },
  { nome: "Boleto do fornecedor",      saldo: 1480, taxa: 1.0 },
  { nome: "Parcelamento do MEI (DAS)", saldo: 430,  taxa: 1.0 },
];

export default function CalculadoraJuros() {
  const [valor, setValor]   = useState("1.480,00");
  const [dias, setDias]     = useState("47");
  const [multaP, setMultaP] = useState("2");
  const [moraP, setMoraP]   = useState("1");
  const [parcelas, setParcelas] = useState("6");
  const [parcelaV, setParcelaV] = useState("290,00");

  const atraso = useMemo(() => {
    const p = num(valor), d = parseInt(dias, 10) || 0;
    const multa = p * (num(multaP) / 100);
    const mora  = p * (num(moraP) / 100 / 30) * d;   // pro rata die
    const custo = multa + mora;
    return { p, d, multa, mora, custo, total: p + custo,
             pctCusto: p > 0 ? (custo / p) * 100 : 0, porDia: d > 0 ? custo / d : 0 };
  }, [valor, dias, multaP, moraP]);

  const parc = useMemo(() => {
    const n = parseInt(parcelas, 10) || 1, pmt = num(parcelaV);
    const pv = atraso.total;                          // parcela-se a dívida já atualizada
    const i = taxaPrice(pv, pmt, n);
    return { n, pmt, pv, total: pmt * n, juros: pmt * n - pv, i, aa: (Math.pow(1 + i, 12) - 1) * 100 };
  }, [parcelas, parcelaV, atraso.total]);

  const fila = useMemo(() => {
    const l = DIVIDAS.map((d) => ({ ...d, dia: (d.saldo * (d.taxa / 100)) / 30 })).sort((a, b) => b.dia - a.dia);
    return { lista: l, dia: l.reduce((s, d) => s + d.dia, 0) };
  }, []);

  const w = (v) => Math.max(0, (v / atraso.total) * 100);
  const nivel = parc.aa > 60 ? "no" : parc.aa > 25 ? "warn" : "ok";

  return (
    <div className="font-sans text-[#16241E]">

      {/* ---------- 1. Boleto atrasado + 2. Parcelamento ---------- */}
      <Card>
        <h2 className="text-[17px] font-bold">Boleto atrasado: quanto está hoje?</h2>
        <p className="mb-4 mt-0.5 text-[13px] leading-relaxed text-[#6B7C74]">
          Multa + juros de mora pro rata die. Padrão do consumidor: multa 2% e juros 1% ao mês.
        </p>

        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <Campo label="Valor original do boleto">
              <InputBig value={valor} onChange={setValor} />
            </Campo>
            <div className="grid grid-cols-3 gap-2.5">
              <Campo label="Dias atraso"><Input value={dias} onChange={setDias} /></Campo>
              <Campo label="Multa %"><Input value={multaP} onChange={setMultaP} /></Campo>
              <Campo label="Juros % a.m."><Input value={moraP} onChange={setMoraP} /></Campo>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E4E8E6]">
              <div className="bg-[linear-gradient(120deg,#A8291B,#C0392B)] px-4 py-4 text-white">
                <div className="text-[10.5px] font-bold uppercase tracking-[.16em] opacity-85">Valor atualizado hoje</div>
                <div className="mt-1.5 font-mono text-[31px] font-bold tracking-tighter">R$ {brl(atraso.total)}</div>
              </div>
              <Linha t="Valor original" v={`R$ ${brl(atraso.p)}`} />
              <Linha t={`Multa (${num(multaP).toFixed(1)}%)`} v={`+ R$ ${brl(atraso.multa)}`} cor="text-[#B7791F]" />
              <Linha t={`Juros de mora · ${atraso.d} dias`} v={`+ R$ ${brl(atraso.mora)}`} cor="text-[#C0392B]" />
              <Linha bold t="Custo real do atraso" cor="text-[#C0392B]"
                     v={`R$ ${brl(atraso.custo)} (${atraso.pctCusto.toFixed(1)}%)`} />
              <Linha t="Está custando por dia" v={`R$ ${brl(atraso.porDia)}`} />
              <div className="flex h-6 border-t border-[#E4E8E6] text-[9px] font-bold uppercase tracking-[.14em] text-white">
                <span className="grid place-items-center overflow-hidden bg-[#2F4F42]" style={{ width: `${w(atraso.p)}%` }}>principal</span>
                <span className="bg-[#D9A441]" style={{ width: `${w(atraso.multa)}%` }} />
                <span className="grid place-items-center overflow-hidden bg-[#C0392B]" style={{ width: `${w(atraso.mora)}%` }}>juros</span>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[11px] font-bold uppercase tracking-[.11em] text-[#6B7C74]">
              Vale a pena parcelar essa dívida?
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <Campo label="Parcelas"><Input value={parcelas} onChange={setParcelas} /></Campo>
              <Campo label="Valor da parcela"><Input value={parcelaV} onChange={setParcelaV} /></Campo>
            </div>

            <Veredito cls={nivel}
              titulo={nivel === "no" ? "Parcelamento caro ❌" : nivel === "warn" ? "Aceitável, com atenção ⚠️" : "Parcelamento justo ✅"}>
              <p className="text-[13.5px] leading-relaxed text-[#6B7C74]">
                Você pagaria <b className="text-[#16241E]">R$ {brl(parc.total)}</b> por uma dívida de{" "}
                <b className="text-[#16241E]">R$ {brl(parc.pv)}</b> — ou seja,{" "}
                <b className="text-[#16241E]">R$ {brl(parc.juros)}</b> só de juros.
              </p>
              <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                <Mini l="Taxa efetiva" n={`${(parc.i * 100).toFixed(2)}% a.m.`} />
                <Mini l="Equivale a" n={`${parc.aa.toFixed(1)}% a.a.`} cor={nivel === "no" ? "text-[#C0392B]" : "text-[#0E7A47]"} />
                <Mini l="Juros totais" n={`R$ ${brl(parc.juros)}`} cor="text-[#C0392B]" />
              </div>
              <ul className="mt-2.5 list-disc pl-4 text-[12.5px] leading-relaxed text-[#6B7C74]">
                <li>{nivel === "no"
                  ? "Procure um empréstimo com taxa menor ou negocie desconto à vista."
                  : "Se couber na folga mensal do simulador, pode seguir."}</li>
                <li>Regra do CaixaCerto: a parcela não pode passar de 20% do seu lucro real.</li>
              </ul>
            </Veredito>
          </div>
        </div>
      </Card>

      {/* ---------- 3. Fila de prioridade ---------- */}
      <Card className="mt-4">
        <h2 className="text-[17px] font-bold">Qual dívida pagar primeiro?</h2>
        <p className="mb-3 mt-0.5 text-[13px] leading-relaxed text-[#6B7C74]">
          Ordenado pelo <b className="text-[#16241E]">custo por dia</b> de cada dívida — quitar a do topo é o que mais economiza.
        </p>
        {fila.lista.map((d, i) => (
          <div key={d.nome} className="flex items-center gap-3.5 border-b border-[#E4E8E6] py-3.5 last:border-0">
            <div className="grid h-7 w-7 flex-none place-items-center rounded-full bg-[#DFF3E8] font-mono text-xs font-bold text-[#0E7A47]">
              {i + 1}
            </div>
            <div className="min-w-0 flex-1">
              <b className="block text-sm font-semibold">{d.nome}</b>
              <small className="text-xs text-[#6B7C74]">R$ {brl(d.saldo)} · {d.taxa.toFixed(1)}% ao mês</small>
            </div>
            <div className="text-right font-mono text-[14.5px] font-bold text-[#C0392B]">
              R$ {brl(d.dia)}
              <small className="mt-0.5 block font-sans text-[9.5px] font-semibold uppercase tracking-[.12em] text-[#6B7C74]">por dia</small>
            </div>
          </div>
        ))}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <Mini l="Sangria total por dia" n={`R$ ${brl(fila.dia)}`} />
          <Mini l="Se ficar mais 30 dias" n={`R$ ${brl(fila.dia * 30)}`} cor="text-[#C0392B]" />
        </div>
      </Card>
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

const foco = "outline-none focus:border-[#0E7A47] focus:ring-4 focus:ring-[#0E7A47]/15";

const Input = ({ value, onChange }) => (
  <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)}
    className={`w-full rounded-xl border border-[#E4E8E6] px-3.5 py-3 text-[15px] font-semibold ${foco}`} />
);

const InputBig = ({ value, onChange }) => (
  <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)}
    className={`w-full rounded-xl border border-[#E4E8E6] px-3.5 py-3 font-mono text-2xl font-bold text-[#0E7A47] ${foco}`} />
);

const Linha = ({ t, v, cor = "text-[#16241E]", bold }) => (
  <div className="flex justify-between gap-3 border-b border-[#E4E8E6] px-[18px] py-3 text-[13.5px] text-[#6B7C74] last:border-0">
    <span className={bold ? "font-bold text-[#16241E]" : ""}>{t}</span>
    <b className={`font-mono tabular-nums ${cor}`}>{v}</b>
  </div>
);
