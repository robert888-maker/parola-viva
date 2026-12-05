export type LitDoc = {
  id: string;
  short: string;
  full: string;
  about: string;
};

export type LitCite = {
  raw: string;
  doc: LitDoc;
  nums: string;
  title: string;
  text?: string;
  note?: string;
};

export const LIT_DOCS: Record<string, LitDoc> = {
  OGMR: {
    id: "OGMR",
    short: "OGMR",
    full: "Ordinamento Generale del Messale Romano",
    about: "Le norme della Messa nel rito romano. Non è il Messale ambrosiano.",
  },
  OLM: {
    id: "OLM",
    short: "OLM",
    full: "Ordinamento delle Letture della Messa",
    about: "Come la Chiesa dispone le letture nel Lezionario romano.",
  },
  OMA: {
    id: "OMA",
    short: "OMA",
    full: "Ordinamento della Messa Ambrosiana (Premesse, 2024)",
    about: "Il rito proprio di Milano. Qui non si copia la rubrica romana.",
  },
  SC: {
    id: "SC",
    short: "SC",
    full: "Sacrosanctum Concilium",
    about: "Costituzione del Concilio Vaticano II sulla sacra Liturgia (1963).",
  },
  CIC: {
    id: "CIC",
    short: "CIC",
    full: "Codice di Diritto Canonico",
    about: "La legge della Chiesa latina.",
  },
  MA: {
    id: "MA",
    short: "MA",
    full: "Messale Ambrosiano",
    about: "Il libro della Messa nel rito di Milano.",
  },
  MQ: {
    id: "MQ",
    short: "Ministeria quaedam",
    full: "Ministeria quaedam (Paolo VI, 1972)",
    about: "Motu proprio sui ministeri istituiti, tra cui il lettore.",
  },
  CEI: {
    id: "CEI",
    short: "Nota CEI",
    full: "Nota CEI sui ministeri istituiti (2022)",
    about: "Come la Chiesa in Italia applica i ministeri di lettore e accólito.",
  },
};

/** Testi OGMR (ed. italiana, Santa Sede). Solo numeri verificati. */
const OGMR_TEXT: Record<string, string> = {
  "28": "La Messa è costituita da due parti, la «Liturgia della Parola» e la «Liturgia eucaristica»; esse sono così strettamente congiunte tra loro da formare un unico atto di culto.",
  "29": "Quando nella Chiesa si legge la sacra Scrittura, Dio stesso parla al suo popolo e Cristo, presente nella sua parola, annunzia il Vangelo.",
  "38": "Nei testi che devono essere pronunziati a voce alta e chiara dal sacerdote, dal diacono, dal lettore o da tutti, la voce deve corrispondere al genere del testo.",
  "45": "Si deve anche osservare, a suo tempo, il sacro silenzio, come parte della celebrazione. Dopo la lettura o l’omelia, è un richiamo a meditare brevemente ciò che si è ascoltato.",
  "55": "Le letture scelte dalla sacra Scrittura con i canti che le accompagnano costituiscono la parte principale della Liturgia della Parola; l’omelia, la professione di fede e la preghiera universale o preghiera dei fedeli sviluppano e concludono tale parte.",
  "56": "La Liturgia della Parola deve essere celebrata in modo da favorire la meditazione; quindi si deve assolutamente evitare ogni forma di fretta che impedisca il raccoglimento.",
  "57": "Nelle letture viene preparata ai fedeli la mensa della parola di Dio e vengono loro aperti i tesori della Bibbia. Non è permesso sostituire con altri testi non biblici le letture e il salmo responsoriale.",
  "59": "Il compito di proclamare le letture, secondo la tradizione, non è competenza specifica di colui che presiede, ma di altri ministri. Le letture quindi siano proclamate da un lettore, il Vangelo sia invece proclamato dal diacono o, in sua assenza, da un altro sacerdote.",
  "61": "Alla prima lettura segue il salmo responsoriale, che è parte integrante della Liturgia della Parola. Conviene che il salmo responsoriale si esegua con il canto; se non può essere cantato, venga proclamato nel modo più adatto a favorire la meditazione della parola di Dio.",
  "65": "L’omelia fa parte della liturgia ed è vivamente raccomandata. Deve consistere nella spiegazione di qualche aspetto delle letture o di un altro testo della Messa del giorno.",
  "66": "L’omelia di solito sia tenuta personalmente dal sacerdote celebrante. Talvolta potrà essere da lui affidata a un sacerdote concelebrante e, secondo l’opportunità, anche al diacono; mai però a un laico.",
  "69": "Nella preghiera universale, o preghiera dei fedeli, il popolo risponde in certo modo alla parola di Dio accolta con fede e, esercitando il proprio sacerdozio battesimale, offre a Dio preghiere per la salvezza di tutti.",
  "70": "Di regola la serie delle intenzioni è: per le necessità della Chiesa; per i governanti e per la salvezza di tutto il mondo; per quelli che sono gravati da qualsiasi difficoltà; per la comunità locale. In qualche celebrazione particolare la serie può riferirsi più strettamente alla circostanza.",
  "71": "Spetta al sacerdote celebrante guidare dalla sede la preghiera. Egli la introduce con una breve monizione, per invitare i fedeli a pregare, e la conclude con un’orazione. Le intenzioni che vengono proposte siano sobrie, formulate con una sapiente libertà e con poche parole, ed esprimano le intenzioni di tutta la comunità.",
  "99": "Il lettore è istituito per proclamare le letture della sacra Scrittura, eccetto il Vangelo. Può proporre le intenzioni della preghiera universale e, in mancanza del salmista, proclamare il salmo responsoriale.",
  "138": "Terminato il canto o la proclamazione della professione di fede, il sacerdote stando alla sede, a mani giunte, con una breve monizione invita i fedeli alla preghiera universale. Quindi il cantore, il lettore o un altro ministro, dall’ambone o da un altro luogo conveniente, rivolto al popolo propone le intenzioni, mentre il popolo risponde supplicando. Alla fine il sacerdote, a braccia aperte, conclude la preghiera con un’orazione.",
  "197": "In assenza del diacono, dopo l’introduzione del sacerdote, può proporre dall’ambone le intenzioni della preghiera universale.",
  "309": "Dall’ambone si proclamano unicamente le letture, il salmo responsoriale e il preconio pasquale; ivi inoltre si possono proferire l’omelia e le intenzioni della preghiera universale o preghiera dei fedeli. La dignità dell’ambone esige che ad esso salga solo il ministro della Parola.",
};

const NOTES: Record<string, string> = {
  "OGMR:138": "Questa è la rubrica della Messa romana col popolo. A Milano non si copia: si usa il rito proprio (OMA 2024).",
  "OGMR:71": "Chi guida è il sacerdote, dalla sede. Chi propone le intenzioni non governa il rito.",
  "OGMR:197": "Il lettore può proporre le intenzioni se manca il diacono. Non è l’ufficio per cui è istituito.",
  "OGMR:70": "L’ordine ordinario delle intenzioni. Non lo inventa chi legge.",
  "OGMR:69": "Non è una quarta lettura: è la risposta del popolo alla Parola.",
};

const CITE_RE =
  /\b(?:OGMR|OLM|OMA|SC|CIC|MA)\s*(?:2024\s*)?(?:nn?\.?\s*)?\d+(?:\s*[-–−]\s*\d+)?(?:\s*,\s*\d+)*|\bMinisteria quaedam(?:\s+[IVX]+)?|\bNota CEI(?:\s+2022)?|\bSacrosanctum Concilium(?:\s+\d+)?/gi;

export function findLitCites(text: string) {
  const out: { start: number; end: number; raw: string }[] = [];
  const re = new RegExp(CITE_RE.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out.push({ start: m.index, end: m.index + m[0].length, raw: m[0] });
  }
  return out;
}

function firstNum(raw: string) {
  const m = raw.match(/(\d+)/);
  return m?.[1] ?? "";
}

export function lookupLitCite(raw: string): LitCite {
  const t = raw.replace(/\s+/g, " ").trim();
  let doc: LitDoc = LIT_DOCS.OGMR!;
  if (/ministeria/i.test(t)) doc = LIT_DOCS.MQ!;
  else if (/sacrosanctum|^\s*SC\b/i.test(t)) doc = LIT_DOCS.SC!;
  else if (/nota\s*cei|CEI\s*2022/i.test(t)) doc = LIT_DOCS.CEI!;
  else if (/^OMA\b/i.test(t)) doc = LIT_DOCS.OMA!;
  else if (/^OLM\b/i.test(t)) doc = LIT_DOCS.OLM!;
  else if (/^CIC\b/i.test(t)) doc = LIT_DOCS.CIC!;
  else if (/^MA\b/i.test(t)) doc = LIT_DOCS.MA!;
  else if (/^OGMR\b/i.test(t)) doc = LIT_DOCS.OGMR!;
  const nums = (t.match(/\d+(?:\s*[-–−]\s*\d+)?(?:\s*,\s*\d+)*/g) || []).join(", ");
  const n = firstNum(t);
  const text = doc.id === "OGMR" && n ? OGMR_TEXT[n] : undefined;
  const note = NOTES[`${doc.id}:${n}`];
  return {
    raw,
    doc,
    nums,
    title: nums ? `${doc.short} ${nums}` : doc.short,
    text,
    note,
  };
}
