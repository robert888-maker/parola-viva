import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { parseBibleQuestions } from "../src/lib/content-schema.ts";
import { isOpenReview } from "../src/lib/server/pv/question-progress.ts";
import { shuffle } from "../src/lib/shuffle.ts";

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

const catalog = readFileSync(new URL("../src/lib/catalog.ts", import.meta.url), "utf8");
const bookIds = [...catalog.matchAll(/id:\s*"([a-z0-9]+)"/g)].map((m) => m[1]);
const ntIds = new Set(
  [...catalog.matchAll(/id:\s*"([a-z0-9]+)".*testament:\s*"nt"/g)].map((m) => m[1]),
);
const all = parseBibleQuestions(
  [...readJson("../src/data/questions.json"), ...readJson("../src/data/discernimento.json")],
  bookIds,
);
const main = all.filter((q) => !q.themes.includes("discernimento"));
const byId = new Map(all.map((q) => [q.id, q]));

function pickSet(kind, id, missed, replay) {
  let pool = [];
  if (kind === "review") {
    const due = missed.filter((m) => isOpenReview(m));
    pool = due.map((m) => byId.get(m.id)).filter(Boolean);
    pool =
      id === "discernimento"
        ? pool.filter((q) => q.themes.includes("discernimento"))
        : pool.filter((q) => !q.themes.includes("discernimento"));
    if (!pool.length) {
      pool =
        id === "discernimento"
          ? all.filter((q) => q.themes.includes("discernimento"))
          : main.filter((q) =>
              q.themes.some((t) => ["preghiera", "parola", "pace", "vocazione", "fede", "discepolato"].includes(t)),
            );
    }
  } else if (kind === "testament") {
    pool = id === "nt" ? main.filter((q) => ntIds.has(q.bookId)) : main;
  } else if (kind === "deserto") {
    pool = main.filter((q) =>
      q.themes.some((t) => ["preghiera", "parola", "pace", "vocazione", "fede", "discepolato"].includes(t)),
    );
  } else if (kind === "discernimento") {
    pool = all.filter((q) => q.themes.includes("discernimento"));
  } else if (kind === "book" || kind === "path") {
    pool = main.filter((q) => q.bookId === id);
  }
  const n = kind === "deserto" ? 5 : 10;
  return shuffle(pool, Date.now() + (replay ? 7 : 0)).slice(0, Math.min(n, pool.length));
}

describe("avvio tasti", () => {
  it("Nuovo Testamento ha un banco e ne pesca 10", () => {
    const set = pickSet("testament", "nt", [], false);
    assert.equal(set.length, 10);
    assert.ok(set.every((q) => ntIds.has(q.bookId)));
  });

  it("Ripassa con versetti aperti pesca quelli, non il deserto", () => {
    const q = main[0];
    const set = pickSet("review", "due", [{ id: q.id, state: "da_ripassare", due: true }], true);
    assert.equal(set.length, 1);
    assert.equal(set[0].id, q.id);
  });

  it("Ripassa senza aperti non resta vuoto", () => {
    const set = pickSet("review", "due", [], true);
    assert.ok(set.length >= 5);
  });

  it("Tutta la Bibbia e Deserto e Discernimento partono", () => {
    assert.equal(pickSet("testament", "all", [], true).length, 10);
    assert.equal(pickSet("deserto", "deserto", [], true).length, 5);
    assert.equal(pickSet("discernimento", "all", [], true).length, 10);
  });

  it("Tutta la Bibbia include le domande della scheda libro", () => {
    const re = /questo libro|questo scritto|questa lettera/i;
    assert.ok(main.some((q) => re.test(q.prompt)));
    assert.equal(pickSet("testament", "all", [], true).length, 10);
  });
});
