import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { parseBibleQuestions, parseLettoriContent } from "../src/lib/content-schema.ts";
import { shuffle } from "../src/lib/shuffle.ts";
import { isOpenReview, bankQuestionProgress } from "../src/lib/server/pv/question-progress.ts";

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

const catalog = readFileSync(new URL("../src/lib/catalog.ts", import.meta.url), "utf8");
const bookIds = [...catalog.matchAll(/id:\s*"([a-z0-9]+)"/g)].map((m) => m[1]);
const allBible = parseBibleQuestions(
  [...readJson("../src/data/questions.json"), ...readJson("../src/data/discernimento.json")],
  bookIds,
);
const disc = allBible.filter((q) => q.themes.includes("discernimento"));
const quiz = allBible.filter((q) => !q.themes.includes("discernimento"));
const lettori = parseLettoriContent(
  readJson("../src/data/lettori-modules.json"),
  readJson("../src/data/lettori-questions.json"),
);

function gradeShuffled(options, answerIndex, choice, seed) {
  const shown = shuffle(options, seed);
  const correctText = options[answerIndex];
  const chosen = shown[choice];
  return chosen === correctText;
}

describe("buyer audit · banco", () => {
  it("id quiz, discernimento e ambone sono disgiunti", () => {
    const q = new Set(quiz.map((x) => x.id));
    const d = new Set(disc.map((x) => x.id));
    const l = new Set(lettori.questions.map((x) => x.id));
    for (const id of d) assert.equal(q.has(id), false, `quiz∩disc ${id}`);
    for (const id of l) {
      assert.equal(q.has(id), false, `quiz∩ambone ${id}`);
      assert.equal(d.has(id), false, `disc∩ambone ${id}`);
    }
  });

  it("ogni domanda quiz ha 4 opzioni, una giusta, versetto", () => {
    for (const q of quiz) {
      assert.equal(q.options.length, 4, q.id);
      assert.ok(q.answer >= 0 && q.answer < 4, q.id);
      assert.ok(new Set(q.options).size === 4, `opzioni duplicate ${q.id}`);
      assert.ok(q.verseRef.length > 1 && q.verseText.length > 8, q.id);
    }
  });

  it("ogni domanda discernimento ha 4 opzioni distinte e versetto", () => {
    assert.equal(disc.length, 120);
    for (const q of disc) {
      assert.equal(new Set(q.options).size, 4, q.id);
      assert.ok(q.verseRef && q.verseText, q.id);
    }
  });

  it("ambone: explain, fonte, una giusta", () => {
    for (const q of lettori.questions) {
      assert.ok(q.explain.length > 4, q.id);
      assert.ok(q.source.length > 1, q.id);
      assert.equal(new Set(q.options).size, 4, q.id);
    }
  });

  it("il mescolamento non cambia quale testo è quello giusto", () => {
    const q = quiz[42];
    const right = q.options[q.answer];
    for (let seed = 1; seed < 40; seed += 1) {
      const shown = shuffle(q.options, seed);
      assert.equal(shown.includes(right), true);
      const idx = shown.indexOf(right);
      assert.equal(gradeShuffled(q.options, q.answer, idx, seed), true);
      const wrong = (idx + 1) % 4;
      assert.equal(gradeShuffled(q.options, q.answer, wrong, seed), false);
    }
  });
});

describe("buyer audit · numeri", () => {
  const pool = [
    { id: "a", verseRef: "Gv 1,1" },
    { id: "b", verseRef: "Gv 1,2" },
    { id: "c", verseRef: "Gv 1,3" },
  ];
  it("7 giuste e 3 no restano 7 e 3", () => {
    const answered = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"].map((n) => `q${n}`);
    const items = answered.map((id, i) => ({ id, verseRef: id }));
    const missed = answered.slice(7).map((id) => ({ id, state: "da_ripassare", due: true }));
    const out = bankQuestionProgress({ answered, missed }, items, 100);
    assert.equal(out.good, 7);
    assert.equal(out.wrong, 3);
  });
  it("home e rivedere: stessa regola isOpenReview", () => {
    assert.equal(isOpenReview({ state: "da_ripassare" }, "2026-09-01"), true);
    assert.equal(isOpenReview({ state: "in_custodia", due: false, dueAt: "2026-09-04" }, "2026-09-01"), false);
    assert.equal(isOpenReview({ state: "in_custodia", due: false, dueAt: "2026-08-29" }, "2026-09-01"), true);
    assert.equal(isOpenReview({ state: "consolidato", dueAt: "2026-01-01" }, "2026-09-01"), false);
  });
  void pool;
});
