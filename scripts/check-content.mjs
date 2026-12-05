import { readFileSync } from "node:fs";
import { parseBibleQuestions, parseLettoriContent } from "../src/lib/content-schema.ts";

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

const catalog = readFileSync(new URL("../src/lib/catalog.ts", import.meta.url), "utf8");
const bookIds = [...catalog.matchAll(/id:\s*"([a-z0-9]+)"/g)].map((m) => m[1]);
const questions = parseBibleQuestions(
  [...readJson("../src/data/questions.json"), ...readJson("../src/data/discernimento.json")],
  bookIds,
);
const lettori = parseLettoriContent(
  readJson("../src/data/lettori-modules.json"),
  readJson("../src/data/lettori-questions.json"),
);

const nt = questions.filter((q) => {
  const line = catalog.split("\n").find((l) => l.includes(`id: "${q.bookId}"`) && l.includes("nt"));
  return Boolean(line);
}).length;

const disc = questions.filter((q) => q.themes.includes("discernimento")).length;
console.log(
  `ok · quiz ${questions.length - disc} · discernimento ${disc} · ambone ${lettori.modules.length} moduli, ${lettori.questions.length} domande · cicli ${lettori.cycles.join(",")}`,
);
console.log(
  "Per un nuovo modulo All'ambone: una voce in src/data/lettori-modules.json e domande formative+verify in src/data/lettori-questions.json. Poi questo controllo.",
);
void nt;
