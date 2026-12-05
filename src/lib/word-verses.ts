export type WordVerse = { ref: string; text: string };

const opening: WordVerse[] = [
  { ref: "Dt 8,3", text: "L'uomo non vive soltanto di pane, ma di quanto esce dalla bocca del Signore." },
  { ref: "Gs 1,8", text: "Non si allontani dalla tua bocca il libro di questa legge: meditalo giorno e notte, perché tu abbia cura di agire secondo quanto vi è scritto." },
  { ref: "Sal 1,2", text: "Beato l'uomo che nella legge del Signore trova la sua gioia, la sua legge medita giorno e notte." },
  { ref: "Sal 19,8", text: "La legge del Signore è perfetta, rinfranca l'anima; la testimonianza del Signore è stabile, rende saggio il semplice." },
  { ref: "Sal 119,11", text: "Conservo la tua parola nel cuore per non peccare contro di te." },
  { ref: "Sal 119,105", text: "Lampada per i miei passi è la tua parola, luce sul mio cammino." },
  { ref: "Sal 119,130", text: "La rivelazione delle tue parole illumina, dona intelligenza ai semplici." },
  { ref: "Is 55,11", text: "Così sarà della parola uscita dalla mia bocca: non ritornerà a me senza effetto, senza aver operato ciò che desidero e senza aver compiuto ciò per cui l'ho mandata." },
  { ref: "Rm 13,11", text: "E questo voi farete, consapevoli del momento: è ormai tempo di svegliarvi dal sonno, perché adesso la nostra salvezza è più vicina di quando diventammo credenti." },
  { ref: "Ger 15,16", text: "Quando ho incontrato le tue parole, le ho divorate; le tue parole erano per me gioia e letizia del cuore." },
  { ref: "Mt 4,4", text: "Sta scritto: «Non di solo pane vivrà l'uomo, ma di ogni parola che esce dalla bocca di Dio»." },
  { ref: "Mt 7,24", text: "Chiunque ascolta queste mie parole e le mette in pratica, sarà simile a un uomo saggio, che ha costruito la sua casa sulla roccia." },
  { ref: "Lc 8,15", text: "Quelli sulla terra buona sono coloro che, dopo aver ascoltato la Parola con cuore integro e buono, la custodiscono e producono frutto con perseveranza." },
  { ref: "Lc 11,28", text: "Beati piuttosto coloro che ascoltano la parola di Dio e la osservano!" },
  { ref: "Gv 6,68", text: "Signore, da chi andremo? Tu hai parole di vita eterna." },
  { ref: "Gv 8,31-32", text: "Se rimanete nella mia parola, siete davvero miei discepoli; conoscerete la verità e la verità vi farà liberi." },
  { ref: "Rm 10,17", text: "La fede viene dall'ascolto e l'ascolto riguarda la parola di Cristo." },
  { ref: "Rm 15,4", text: "Tutto ciò che è stato scritto prima di noi, è stato scritto per nostra istruzione, perché in virtù della perseveranza e della consolazione che vengono dalle Scritture teniamo viva la speranza." },
  { ref: "Col 3,16", text: "La parola di Cristo abiti tra voi nella sua ricchezza. Con ogni sapienza istruitevi e ammonitevi a vicenda." },
  { ref: "1Ts 2,13", text: "Avete accolto non una parola di uomini, ma, quale essa è veramente, la parola di Dio, che opera in voi che credete." },
  { ref: "2Tm 3,16-17", text: "Tutta la Scrittura, ispirata da Dio, è anche utile per insegnare, convincere, correggere e formare alla giustizia, perché l'uomo di Dio sia completo e ben preparato per ogni opera buona." },
  { ref: "Eb 4,12", text: "La parola di Dio è viva, efficace e più tagliente di ogni spada a doppio taglio." },
  { ref: "Gc 1,22", text: "Siate di quelli che mettono in pratica la parola e non ascoltatori soltanto, illudendo voi stessi." },
  { ref: "1Pt 1,25", text: "La parola del Signore rimane in eterno. E questa è la parola del Vangelo che vi è stato annunciato." },
  { ref: "Ap 1,3", text: "Beato chi legge e beati coloro che ascoltano le parole di questa profezia e mettono in pratica le cose che vi sono scritte. Perché il tempo è vicino." },
];

const tempo: WordVerse[] = [
  { ref: "Sal 1,2", text: "Beato l'uomo che nella legge del Signore trova la sua gioia, la sua legge medita giorno e notte." },
  { ref: "Gs 1,8", text: "Non si allontani dalla tua bocca il libro di questa legge: meditalo giorno e notte." },
  { ref: "Sal 90,12", text: "Insegnaci a contare i nostri giorni e giungeremo alla saggezza del cuore." },
  { ref: "Sal 119,97", text: "Quanto amo la tua legge, Signore: tutto il giorno la vado meditando." },
  { ref: "Sal 63,7", text: "Quando penso a te sul mio giaciglio, a te medito nelle veglie notturne." },
  { ref: "Lc 10,42", text: "Maria ha scelto la parte migliore, che non le sarà tolta." },
  { ref: "Ef 5,15-16", text: "Fate molta attenzione al vostro modo di vivere, comportandovi non da stolti ma da saggi, facendo buon uso del tempo, perché i giorni sono cattivi." },
  { ref: "Col 4,5", text: "Comportatevi saggiamente con quelli di fuori, sfruttando l'occasione." },
  { ref: "Sal 119,164", text: "Sette volte al giorno io ti lodo per i tuoi giusti giudizi." },
  { ref: "Mc 6,31", text: "Venite in disparte, voi soli, in un luogo deserto, e riposatevi un po'." },
];

function fnv(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(list: WordVerse[], key: string) {
  return list[fnv(key) % list.length]!;
}

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function openingVerse(d = new Date()) {
  return pick(opening, `apertura-${dayKey(d)}`);
}

export function tempoVerse(d = new Date()) {
  return pick(tempo, `tempo-${dayKey(d)}`);
}

export function closingVerse(d = new Date()) {
  const key = dayKey(d);
  const a = pick(opening, `fine-${key}-${d.getHours()}`);
  const o = openingVerse(d);
  return a.ref === o.ref ? pick(opening, `fine-alt-${key}-${d.getHours()}`) : a;
}

export const encourage800: WordVerse[] = [
  { ref: "Is 41,10", text: "Non temere, perché io sono con te; non smarrirti, perché io sono il tuo Dio. Ti rendo forte e ti vengo in aiuto." },
  { ref: "Sal 23,1", text: "Il Signore è il mio pastore: non manco di nulla." },
  { ref: "Mt 11,28", text: "Venite a me, voi tutti che siete stanchi e oppressi, e io vi darò ristoro." },
  { ref: "Fil 4,13", text: "Tutto posso in colui che mi dà la forza." },
  { ref: "Gv 16,33", text: "Nel mondo avete tribolazioni, ma abbiate coraggio: io ho vinto il mondo!" },
  { ref: "Rm 8,31", text: "Se Dio è per noi, chi sarà contro di noi?" },
  { ref: "Gv 14,27", text: "Vi lascio la pace, vi do la mia pace. Non sia turbato il vostro cuore e non abbia timore." },
  { ref: "Is 40,31", text: "Quelli che sperano nel Signore riacquistano forza, mettono ali come aquile, corrono senza affannarsi, camminano senza stancarsi." },
  { ref: "1Pt 5,7", text: "Gettate in lui ogni vostra preoccupazione, perché egli ha cura di voi." },
  { ref: "Sal 27,1", text: "Il Signore è mia luce e mia salvezza: di chi avrò timore?" },
  { ref: "Ger 29,11", text: "Io conosco i progetti che ho fatto a vostro riguardo: progetti di pace e non di sventura, per concedervi un futuro pieno di speranza." },
  { ref: "2Cor 12,9", text: "Ti basta la mia grazia; la forza infatti si manifesta pienamente nella debolezza." },
  { ref: "Dt 31,8", text: "Il Signore stesso camminerà davanti a te, egli sarà con te, non ti lascerà e non ti abbandonerà." },
  { ref: "Sal 46,2", text: "Dio è per noi rifugio e forza, aiuto sempre vicino nelle angosce." },
  { ref: "Gv 14,1", text: "Non sia turbato il vostro cuore. Abbiate fede in Dio e abbiate fede anche in me." },
  { ref: "Is 43,1", text: "Non temere, perché io ti ho riscattato, ti ho chiamato per nome: tu mi appartieni." },
  { ref: "Sof 3,17", text: "Il Signore, tuo Dio, in mezzo a te è un salvatore potente. Esulterà di gioia per te, ti rinnoverà con il suo amore." },
  { ref: "Rm 15,13", text: "Il Dio della speranza vi riempia di ogni gioia e pace nella fede, perché abbondiate nella speranza per la virtù dello Spirito Santo." },
  { ref: "Eb 13,5", text: "Non ti lascerò e non ti abbandonerò." },
  { ref: "Sal 121,2", text: "Il mio aiuto viene dal Signore, che ha fatto cielo e terra." },
];

export function pickEncourage800() {
  return encourage800[Math.floor(Math.random() * encourage800.length)]!;
}
