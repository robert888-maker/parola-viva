import { useEffect, useRef, useState, type ElementType, type MouseEvent } from "react";
import { ModalSheet } from "./modal-sheet";
import { findLitCites, lookupLitCite, type LitCite } from "@/lib/liturgy-refs";

const BOOKS: Record<string, string> = {
  Gn: "Genesi",
  Es: "Esodo",
  Lv: "Levitico",
  Nm: "Numeri",
  Dt: "Deuteronomio",
  Gs: "Giosuè",
  Gdc: "Giudici",
  Rt: "Rut",
  "1Sam": "1 Samuele",
  "2Sam": "2 Samuele",
  "1Re": "1 Re",
  "2Re": "2 Re",
  Sal: "Salmi",
  Salmi: "Salmi",
  Pr: "Proverbi",
  Qo: "Qoelet",
  Ct: "Cantico",
  Sap: "Sapienza",
  Sir: "Siracide",
  Is: "Isaia",
  Ger: "Geremia",
  Lam: "Lamentazioni",
  Bar: "Baruc",
  Ez: "Ezechiele",
  Dn: "Daniele",
  Os: "Osea",
  Gl: "Gioele",
  Am: "Amos",
  Gio: "Giona",
  Mi: "Michea",
  Na: "Naum",
  Ab: "Abacuc",
  Sof: "Sofonia",
  Ag: "Aggeo",
  Zc: "Zaccaria",
  Ml: "Malachia",
  Mt: "Matteo",
  Mc: "Marco",
  Lc: "Luca",
  Gv: "Giovanni",
  At: "Atti",
  Rm: "Romani",
  "1Cor": "1 Corinzi",
  "2Cor": "2 Corinzi",
  Gal: "Galati",
  Ef: "Efesini",
  Fil: "Filippesi",
  Col: "Colossesi",
  "1Ts": "1 Tessalonicesi",
  "2Ts": "2 Tessalonicesi",
  "1Tm": "1 Timoteo",
  "2Tm": "2 Timoteo",
  Tt: "Tito",
  Fm: "Filemone",
  Eb: "Ebrei",
  Gc: "Giacomo",
  "1Pt": "1 Pietro",
  "2Pt": "2 Pietro",
  "1Gv": "1 Giovanni",
  "2Gv": "2 Giovanni",
  "3Gv": "3 Giovanni",
  Gd: "Giuda",
  Ap: "Apocalisse",
};

const REF =
  /\b((?:[1-3]\s*)?(?:Sam|Re|Cor|Ts|Tm|Pt|Gv|Mac|Cr)|Gn|Es|Lv|Nm|Dt|Gs|Gdc|Rt|Gb|Salmi|Sal|Pr|Qo|Ct|Sap|Sir|Is|Ger|Lam|Bar|Ez|Dn|Os|Gl|Am|Abd|Gio|Mi|Na|Ab|Sof|Ag|Zc|Ml|Mt|Mc|Lc|Gv|At|Rm|Gal|Ef|Fil|Col|Tt|Fm|Eb|Gc|Gd|Ap)\s+\d+(?:[,\.]\d+(?:[-–]\d+)?)?/g;

type Hit = { start: number; end: number; kind: "bible" | "lit"; raw: string };

function hitsOf(text: string): Hit[] {
  const hits: Hit[] = [];
  const bible = new RegExp(REF.source, "g");
  let m: RegExpExecArray | null;
  while ((m = bible.exec(text))) hits.push({ start: m.index, end: m.index + m[0].length, kind: "bible", raw: m[0] });
  for (const c of findLitCites(text)) hits.push({ start: c.start, end: c.end, kind: "lit", raw: c.raw });
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Hit[] = [];
  let last = 0;
  for (const h of hits) {
    if (h.start < last) continue;
    out.push(h);
    last = h.end;
  }
  return out;
}

export function QuestionText({
  text,
  className,
  as: Tag = "p",
}: {
  text: string;
  className?: string;
  as?: ElementType;
}) {
  const [open, setOpen] = useState<Hit | null>(null);
  const held = useRef<Hit | null>(null);
  useEffect(() => {
    if (open) held.current = open;
  }, [open]);
  const shown = open ?? held.current;
  const lit: LitCite | null = shown?.kind === "lit" ? lookupLitCite(shown.raw) : null;
  const parts: Array<{ t: string; hit?: Hit }> = [];
  let last = 0;
  for (const h of hitsOf(text)) {
    if (h.start > last) parts.push({ t: text.slice(last, h.start) });
    parts.push({ t: text.slice(h.start, h.end), hit: h });
    last = h.end;
  }
  if (last < text.length) parts.push({ t: text.slice(last) });
  if (parts.length === 0) parts.push({ t: text });

  function openHit(e: MouseEvent, h: Hit) {
    e.preventDefault();
    e.stopPropagation();
    setOpen(h);
  }

  return (
    <>
      <Tag className={className}>
        {parts.map((p, i) =>
          p.hit ? (
            <span
              key={`${p.hit.raw}-${i}`}
              role="button"
              tabIndex={0}
              className="cursor-pointer underline decoration-accent/50 underline-offset-4 hover:text-accent"
              onClick={(e) => openHit(e, p.hit!)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(p.hit!);
                }
              }}
            >
              {p.t}
            </span>
          ) : (
            <span key={i}>{p.t}</span>
          ),
        )}
      </Tag>
      <ModalSheet open={open !== null} onClose={() => setOpen(null)} labelledBy="cite-peek-title">
        {lit ? (
          <>
            <p id="cite-peek-title" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              {lit.title}
            </p>
            <p className="mt-2 font-display text-lg leading-snug">{lit.doc.full}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{lit.doc.about}</p>
            {lit.text ? (
              <blockquote className="mt-3 border-t border-line pt-3">
                <p className="font-display text-[17px] italic leading-snug">«{lit.text}»</p>
              </blockquote>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-ink/90">
                Il numero sta in questo documento. Qui c’è che cosa è, non il testo integrale.
              </p>
            )}
            {lit.note ? <p className="mt-3 text-sm leading-relaxed text-ink">{lit.note}</p> : null}
          </>
        ) : (
          <>
            <p id="cite-peek-title" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              {shown?.raw} · CEI 2008
            </p>
            <p className="mt-3 font-display text-[17px] leading-snug">
              Apri la Bibbia CEI 2008 a questo passo. Il testo non è ancora nel banco.
            </p>
            <p className="mt-2 text-xs text-muted">{shown ? labelOf(shown.raw) : ""}</p>
          </>
        )}
        <button type="button" className="mt-4 w-full py-2 text-sm text-muted" onClick={() => setOpen(null)}>
          Chiudi
        </button>
      </ModalSheet>
    </>
  );
}

function labelOf(ref: string) {
  const key = Object.keys(BOOKS)
    .sort((a, b) => b.length - a.length)
    .find((k) => ref.startsWith(k));
  return key ? BOOKS[key] : "Scrittura";
}
