export type Testament = "at" | "nt";

export type Book = {
  id: string;
  name: string;
  testament: Testament;
  short: string;
};

export type Theme = {
  id: string;
  name: string;
  hint: string;
  emphasis?: boolean;
};

export type BookGroup = {
  id: string;
  name: string;
  hint: string;
  testament: Testament;
  books: string[];
};

export type StageIcon = "fish" | "flame" | "scroll" | "lamp";

export type Stage = {
  id: string;
  at: number;
  name: string;
  icon: StageIcon;
  verseRef: string;
  verse: string;
};

export const books: Book[] = [
  { id: "matteo", name: "Matteo", testament: "nt", short: "Mt" },
  { id: "marco", name: "Marco", testament: "nt", short: "Mc" },
  { id: "luca", name: "Luca", testament: "nt", short: "Lc" },
  { id: "giovanni", name: "Giovanni", testament: "nt", short: "Gv" },
  { id: "atti", name: "Atti degli Apostoli", testament: "nt", short: "At" },
  { id: "romani", name: "Romani", testament: "nt", short: "Rm" },
  { id: "corinzi1", name: "1 Corinzi", testament: "nt", short: "1Cor" },
  { id: "corinzi2", name: "2 Corinzi", testament: "nt", short: "2Cor" },
  { id: "galati", name: "Galati", testament: "nt", short: "Gal" },
  { id: "efesini", name: "Efesini", testament: "nt", short: "Ef" },
  { id: "filippesi", name: "Filippesi", testament: "nt", short: "Fil" },
  { id: "colossesi", name: "Colossesi", testament: "nt", short: "Col" },
  { id: "tessalonicesi1", name: "1 Tessalonicesi", testament: "nt", short: "1Ts" },
  { id: "tessalonicesi2", name: "2 Tessalonicesi", testament: "nt", short: "2Ts" },
  { id: "timoteo1", name: "1 Timoteo", testament: "nt", short: "1Tm" },
  { id: "timoteo2", name: "2 Timoteo", testament: "nt", short: "2Tm" },
  { id: "tito", name: "Tito", testament: "nt", short: "Tt" },
  { id: "filemone", name: "Filemone", testament: "nt", short: "Fm" },
  { id: "ebrei", name: "Ebrei", testament: "nt", short: "Eb" },
  { id: "giacomo", name: "Giacomo", testament: "nt", short: "Gc" },
  { id: "pietro1", name: "1 Pietro", testament: "nt", short: "1Pt" },
  { id: "pietro2", name: "2 Pietro", testament: "nt", short: "2Pt" },
  { id: "giovanni1", name: "1 Giovanni", testament: "nt", short: "1Gv" },
  { id: "giovanni2", name: "2 Giovanni", testament: "nt", short: "2Gv" },
  { id: "giovanni3", name: "3 Giovanni", testament: "nt", short: "3Gv" },
  { id: "giuda", name: "Giuda", testament: "nt", short: "Gd" },
  { id: "apocalisse", name: "Apocalisse", testament: "nt", short: "Ap" },
  { id: "genesi", name: "Genesi", testament: "at", short: "Gn" },
  { id: "esodo", name: "Esodo", testament: "at", short: "Es" },
  { id: "levitico", name: "Levitico", testament: "at", short: "Lv" },
  { id: "numeri", name: "Numeri", testament: "at", short: "Nm" },
  { id: "deuteronomio", name: "Deuteronomio", testament: "at", short: "Dt" },
  { id: "giosue", name: "Giosuè", testament: "at", short: "Gs" },
  { id: "giudici", name: "Giudici", testament: "at", short: "Gdc" },
  { id: "rut", name: "Rut", testament: "at", short: "Rt" },
  { id: "samuele1", name: "1 Samuele", testament: "at", short: "1Sam" },
  { id: "samuele2", name: "2 Samuele", testament: "at", short: "2Sam" },
  { id: "re1", name: "1 Re", testament: "at", short: "1Re" },
  { id: "re2", name: "2 Re", testament: "at", short: "2Re" },
  { id: "cronache1", name: "1 Cronache", testament: "at", short: "1Cr" },
  { id: "cronache2", name: "2 Cronache", testament: "at", short: "2Cr" },
  { id: "esdra", name: "Esdra", testament: "at", short: "Esd" },
  { id: "neemia", name: "Neemia", testament: "at", short: "Ne" },
  { id: "tobia", name: "Tobia", testament: "at", short: "Tb" },
  { id: "giuditta", name: "Giuditta", testament: "at", short: "Gdt" },
  { id: "ester", name: "Ester", testament: "at", short: "Est" },
  { id: "maccabei1", name: "1 Maccabei", testament: "at", short: "1Mac" },
  { id: "maccabei2", name: "2 Maccabei", testament: "at", short: "2Mac" },
  { id: "giobbe", name: "Giobbe", testament: "at", short: "Gb" },
  { id: "salmi", name: "Salmi", testament: "at", short: "Sal" },
  { id: "proverbi", name: "Proverbi", testament: "at", short: "Pr" },
  { id: "qoelet", name: "Qoelet", testament: "at", short: "Qo" },
  { id: "cantico", name: "Cantico dei Cantici", testament: "at", short: "Ct" },
  { id: "sapienza", name: "Sapienza", testament: "at", short: "Sap" },
  { id: "siracide", name: "Siracide", testament: "at", short: "Sir" },
  { id: "isaia", name: "Isaia", testament: "at", short: "Is" },
  { id: "geremia", name: "Geremia", testament: "at", short: "Ger" },
  { id: "lamentazioni", name: "Lamentazioni", testament: "at", short: "Lam" },
  { id: "baruc", name: "Baruc", testament: "at", short: "Bar" },
  { id: "ezechiele", name: "Ezechiele", testament: "at", short: "Ez" },
  { id: "daniele", name: "Daniele", testament: "at", short: "Dn" },
  { id: "osea", name: "Osea", testament: "at", short: "Os" },
  { id: "gioele", name: "Gioele", testament: "at", short: "Gl" },
  { id: "amos", name: "Amos", testament: "at", short: "Am" },
  { id: "abdia", name: "Abdia", testament: "at", short: "Abd" },
  { id: "giona", name: "Giona", testament: "at", short: "Gio" },
  { id: "michea", name: "Michea", testament: "at", short: "Mi" },
  { id: "naum", name: "Naum", testament: "at", short: "Na" },
  { id: "abacuc", name: "Abacuc", testament: "at", short: "Ab" },
  { id: "sofonia", name: "Sofonia", testament: "at", short: "Sof" },
  { id: "aggeo", name: "Aggeo", testament: "at", short: "Ag" },
  { id: "zaccaria", name: "Zaccaria", testament: "at", short: "Zc" },
  { id: "malachia", name: "Malachia", testament: "at", short: "Ml" },
];

export const bookById: Record<string, Book> = Object.fromEntries(books.map((b) => [b.id, b]));

export const booksByShort: Book[] = [...books].sort((a, b) => b.short.length - a.short.length);

export function bookOfRef(ref: string): Book | undefined {
  const s = ref.trim();
  if (!s) return undefined;
  for (const book of booksByShort) {
    const sh = book.short;
    if (s === sh || s.startsWith(`${sh} `) || s.startsWith(`${sh}\u00a0`) || s.startsWith(`${sh},`)) {
      return book;
    }
  }
  return undefined;
}

export function testamentOfRef(ref: string): Testament | undefined {
  return bookOfRef(ref)?.testament;
}

export const themes: Theme[] = [
  { id: "promesse", name: "Promesse di Dio", hint: "Alleanza, speranza, fedeltà", emphasis: true },
  { id: "vangeli", name: "Vangeli", hint: "Parole e vita di Gesù", emphasis: true },
  { id: "parabole", name: "Parabole", hint: "Storie che aprono il Regno" },
  { id: "miracoli", name: "Miracoli", hint: "Segni della misericordia" },
  { id: "passione", name: "Passione e Risurrezione", hint: "Il cuore della fede", emphasis: true },
  { id: "maria", name: "Maria", hint: "La Madre del Signore" },
  { id: "chiesa", name: "Chiesa nascente", hint: "Atti e prima comunità" },
  { id: "paolo", name: "Lettere di Paolo", hint: "Vangelo alle nazioni", emphasis: true },
  { id: "lettere", name: "Lettere cattoliche", hint: "Giacomo, Pietro, Giovanni" },
  { id: "apocalisse", name: "Apocalisse", hint: "Speranza e cielo nuovo" },
  { id: "creazione", name: "Creazione", hint: "Principio e alleanza cosmica" },
  { id: "patriarchi", name: "Patriarchi", hint: "Abramo, Isacco, Giacobbe, Giuseppe" },
  { id: "esodo", name: "Esodo e Alleanza", hint: "Liberazione e comandamenti" },
  { id: "profeti", name: "Profeti", hint: "Parola che chiama e consola" },
  { id: "sapienza", name: "Sapienza e Salmi", hint: "Preghiera e vita saggia" },
  { id: "personaggi", name: "Personaggi", hint: "Volti della storia santa" },
  { id: "deuterocanonici", name: "Deuterocanonici", hint: "Tobia, Giuditta, Sapienza, Maccabei" },
  { id: "fede", name: "Fede", hint: "Credere e affidarsi", emphasis: true },
  { id: "speranza", name: "Speranza", hint: "Attesa, risurrezione, cielo nuovo", emphasis: true },
  { id: "carita", name: "Carità", hint: "Amore che serve", emphasis: true },
  { id: "perdono", name: "Perdono", hint: "Misericordia ricevuta e donata" },
  { id: "vocazione", name: "Vocazione", hint: "Chiamata, discepolato, missione" },
  { id: "eucaristia", name: "Eucaristia", hint: "Pane vivo, presenza del Signore", emphasis: true },
  { id: "spirito", name: "Spirito Santo", hint: "Consolatore, doni, Pentecoste", emphasis: true },
  { id: "grazia", name: "Grazia", hint: "Dono immeritato" },
  { id: "misericordia", name: "Misericordia", hint: "Cuore che perdona" },
  { id: "preghiera", name: "Preghiera", hint: "Parlare con il Padre" },
  { id: "regno", name: "Regno di Dio", hint: "Già e non ancora" },
  { id: "beatitudini", name: "Beatitudini", hint: "Il volto dei discepoli" },
  { id: "conversione", name: "Conversione", hint: "Tornare al Signore" },
  { id: "parola", name: "La Parola", hint: "Ascolto che genera fede" },
  { id: "pace", name: "Pace", hint: "Donata, non conquistata" },
  { id: "giustizia", name: "Giustizia", hint: "Diritto dei poveri" },
  { id: "gioia", name: "Gioia", hint: "Frutto dello Spirito" },
  { id: "discepolato", name: "Discepolato", hint: "Seguire Gesù" },
  { id: "vita-eterna", name: "Vita eterna", hint: "Conoscere il Padre e il Figlio" },
];

export const themeById: Record<string, Theme> = Object.fromEntries(themes.map((t) => [t.id, t]));

/** I 12 argomenti del banco Discernimento (stessi id del catalogo, banco separato). */
export const DISCERNIMENTO_IDS = [
  "grazia",
  "misericordia",
  "preghiera",
  "regno",
  "beatitudini",
  "conversione",
  "parola",
  "pace",
  "giustizia",
  "gioia",
  "discepolato",
  "vita-eterna",
] as const;

export const discernimentoTopics: Theme[] = DISCERNIMENTO_IDS.map((id) => {
  const t = themeById[id];
  if (!t) throw new Error(`Discernimento: tema «${id}» assente dal catalogo`);
  return t;
});


export const bookGroups: BookGroup[] = [
  { id: "pentateuco", name: "Pentateuco", hint: "La Legge · Torah", testament: "at", books: ["genesi", "esodo", "levitico", "numeri", "deuteronomio"] },
  { id: "storici", name: "Storici", hint: "La storia santa di Israele", testament: "at", books: ["giosue", "giudici", "rut", "samuele1", "samuele2", "re1", "re2", "cronache1", "cronache2", "esdra", "neemia", "tobia", "giuditta", "ester", "maccabei1", "maccabei2"] },
  { id: "sapienziali", name: "Sapienziali", hint: "Preghiera, sapienza, amore", testament: "at", books: ["giobbe", "salmi", "proverbi", "qoelet", "cantico", "sapienza", "siracide"] },
  { id: "profeti", name: "Profeti", hint: "Parola che chiama e consola", testament: "at", books: ["isaia", "geremia", "lamentazioni", "baruc", "ezechiele", "daniele", "osea", "gioele", "amos", "abdia", "giona", "michea", "naum", "abacuc", "sofonia", "aggeo", "zaccaria", "malachia"] },
  { id: "vangeli", name: "Vangeli", hint: "La vita di Gesù", testament: "nt", books: ["matteo", "marco", "luca", "giovanni"] },
  { id: "atti", name: "Atti", hint: "La Chiesa nascente", testament: "nt", books: ["atti"] },
  { id: "paolo", name: "Paolo", hint: "Lettere alle chiese e ai collaboratori", testament: "nt", books: ["romani", "corinzi1", "corinzi2", "galati", "efesini", "filippesi", "colossesi", "tessalonicesi1", "tessalonicesi2", "timoteo1", "timoteo2", "tito", "filemone", "ebrei"] },
  { id: "cattoliche", name: "Cattoliche", hint: "Lettere a tutta la Chiesa", testament: "nt", books: ["giacomo", "pietro1", "pietro2", "giovanni1", "giovanni2", "giovanni3", "giuda"] },
  { id: "apocalisse", name: "Apocalisse", hint: "Speranza e cielo nuovo", testament: "nt", books: ["apocalisse"] },
];

export const stages: Stage[] = [
  { id: "discepolo", at: 50, name: "Discepolo", icon: "fish", verseRef: "Gv 8,31", verse: "Se rimanete nella mia parola, siete davvero miei discepoli." },
  { id: "testimone", at: 150, name: "Testimone", icon: "flame", verseRef: "At 1,8", verse: "Di me sarete testimoni a Gerusalemme, in tutta la Giudea e la Samaria e fino ai confini della terra." },
  { id: "apostolo", at: 300, name: "Apostolo", icon: "scroll", verseRef: "Gv 20,21", verse: "Pace a voi! Come il Padre ha mandato me, anche io mando voi." },
  { id: "servitore", at: 500, name: "Servitore della Parola", icon: "lamp", verseRef: "2Tm 4,2", verse: "Annunzia la Parola, insisti in ogni occasione opportuna e non opportuna." },
];

export function formatHeard(seconds: number) {
  const t = Math.max(0, Math.round(seconds));
  if (t < 60) return t === 0 ? "0 min" : "<1 min";
  const n = Math.round(t / 60);
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} h ${m}` : `${h} h`;
}

export function relativeWhen(iso?: string) {
  if (!iso) return "Di recente";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Di recente";
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startThen = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((startToday - startThen) / 86400000);
  if (diff <= 0) return "Oggi";
  if (diff === 1) return "Ieri";
  if (diff === 2) return "L'altro ieri";
  return d.toLocaleDateString("it-IT", { day: "numeric", month: "long" });
}
