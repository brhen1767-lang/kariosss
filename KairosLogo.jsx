// KairosLogo.jsx — marca reconstruída em SVG (nítida em qualquer tamanho, fundo transparente).
// O logo.jpeg original tem fundo navy sólido, então não serve para a topbar clara — use este SVG.
// Guarde o JPEG para materiais de marca (apresentação, assinatura de e-mail, splash do app).
//
// Uso:  <KairosLogo />                    → marca Kairos + wordmark CaixaCerto
//       <KairosLogo mark />               → só o símbolo (favicon, avatar do bot no WhatsApp)
//       <KairosLogo variant="kairos" />   → wordmark KAIROS / Financial Technology (institucional)

export const CORES = {
  green: "#0E7A47", green2: "#159B58", green3: "#1FAE63",
  greenSoft: "#DFF3E8", greenTint: "#F1F9F4",
  navy: "#152A47", gold: "#C9A961",
  bg: "#F6F8F7", line: "#E4E8E6",
  text: "#16241E", muted: "#6B7C74", muted2: "#94A39C",
  danger: "#C0392B", warn: "#B7791F",
};

export function KairosMark({ size = 34, sobreNavy = false }) {
  // Sobre navy a haste usa o verde vivo da marca; sobre branco, o verde do produto.
  const verde = sobreNavy ? "#00A05A" : CORES.green;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} fill="none" role="img" aria-label="Kairos">
      <path d="M14 18 H38 V76 L14 100 Z" fill={verde} />
      <path d="M46 46 L64 31 V53 L46 62 Z" fill={CORES.gold} />
      <path d="M22 104 C22 62 48 30 90 17" stroke={CORES.gold} strokeWidth="14" />
      <path d="M44 60 C72 64 86 82 90 104" stroke={CORES.gold} strokeWidth="14" />
      <path d="M56 82 C70 86 78 93 80 104" stroke={CORES.gold} strokeWidth="9" />
    </svg>
  );
}

export default function KairosLogo({ size = 34, mark = false, variant = "produto", sobreNavy = false }) {
  if (mark) return <KairosMark size={size} sobreNavy={sobreNavy} />;

  const corTexto = sobreNavy ? "#EAF0F8" : CORES.text;
  const corSub   = sobreNavy ? CORES.gold : CORES.muted2;

  return (
    <div className="flex items-center gap-2.5">
      <KairosMark size={size} sobreNavy={sobreNavy} />
      {variant === "kairos" ? (
        <div className="leading-none">
          <div className="text-[19px] font-bold tracking-tight" style={{ color: corTexto }}>KAIROS</div>
          <div className="mt-1 text-[8.5px] font-bold uppercase tracking-[.18em]" style={{ color: CORES.gold }}>
            Financial Technology
          </div>
        </div>
      ) : (
        <div className="leading-[1.05]">
          <div className="text-[19px] font-extrabold tracking-tight" style={{ color: corTexto }}>
            Caixa<span style={{ color: sobreNavy ? "#00A05A" : CORES.green }}>Certo</span>
          </div>
          <div className="mt-0.5 text-[8.5px] font-bold uppercase tracking-[.16em]" style={{ color: corSub }}>
            by Kairos Financial Technology
          </div>
        </div>
      )}
    </div>
  );
}
