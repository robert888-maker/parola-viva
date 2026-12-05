import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { amboneQuestionProgress, bankQuestionProgress, isOpenReview } from "./question-progress.ts";

const pool = [
  { id: "a", verseRef: "Gv 1,1" },
  { id: "b", verseRef: "Gv 1,2" },
  { id: "c", verseRef: "Gv 1,3" },
  { id: "d", verseRef: "Gv 1,4" },
];

describe("contatore giuste e sbagliate", () => {
  it("conta solo le giuste, non tutte le risposte", () => {
    const out = bankQuestionProgress(
      {
        answered: ["a", "b", "c"],
        missed: [{ id: "c", state: "da_ripassare", due: true }],
      },
      pool,
      4,
    );
    assert.equal(out.good, 2);
    assert.equal(out.wrong, 1);
    assert.equal(out.total, 4);
  });

  it("dopo il ripasso la sbagliata non resta tra le no", () => {
    const out = bankQuestionProgress(
      {
        answered: ["a", "b"],
        missed: [{ id: "b", state: "in_custodia", due: false, dueAt: "2099-01-01" }],
      },
      pool,
      4,
      "2026-09-01",
    );
    assert.equal(out.good, 2);
    assert.equal(out.wrong, 0);
  });

  it("dopo tre giorni la seconda lectio torna tra le no", () => {
    const out = bankQuestionProgress(
      {
        answered: ["a", "b"],
        missed: [{ id: "b", state: "in_custodia", due: false, dueAt: "2026-08-28" }],
      },
      pool,
      4,
      "2026-09-01",
    );
    assert.equal(out.good, 1);
    assert.equal(out.wrong, 1);
  });

  it("consolidato è una giusta", () => {
    const out = bankQuestionProgress(
      {
        answered: ["a"],
        missed: [{ id: "a", state: "consolidato", due: false, dueAt: "2026-01-01" }],
      },
      pool,
      4,
      "2026-09-01",
    );
    assert.equal(out.good, 1);
    assert.equal(out.wrong, 0);
  });

  it("non mescola i banchi: id fuori dal pool ignorati", () => {
    const out = bankQuestionProgress(
      {
        answered: ["a", "disc-1"],
        missed: [{ id: "disc-1", state: "da_ripassare", due: true }],
      },
      pool,
      4,
    );
    assert.equal(out.good, 1);
    assert.equal(out.wrong, 0);
  });
});

describe("isOpenReview", () => {
  it("da_ripassare è aperto", () => {
    assert.equal(isOpenReview({ state: "da_ripassare", due: false }, "2026-09-01"), true);
  });
  it("in_custodia futura è chiusa", () => {
    assert.equal(isOpenReview({ state: "in_custodia", due: false, dueAt: "2099-01-01" }, "2026-09-01"), false);
  });
  it("in_custodia scaduta è aperta", () => {
    assert.equal(isOpenReview({ state: "in_custodia", due: false, dueAt: "2026-08-01" }, "2026-09-01"), true);
  });
});

describe("ambone", () => {
  const mods = [
    { id: "l1f1", moduleId: "m1" },
    { id: "l1f2", moduleId: "m1" },
    { id: "l2v1", moduleId: "m2" },
  ];

  it("modulo passato conta le domande non sbagliate", () => {
    const out = amboneQuestionProgress({ passed: ["m1"], missed: [] }, mods);
    assert.equal(out.good, 2);
    assert.equal(out.wrong, 0);
  });

  it("sbagliata in un modulo passato resta no e non è giusta", () => {
    const out = amboneQuestionProgress({ passed: ["m1"], missed: [{ id: "l1f2" }] }, mods);
    assert.equal(out.good, 1);
    assert.equal(out.wrong, 1);
  });

  it("dopo il ripasso la sbagliata esce dalle no", () => {
    const out = amboneQuestionProgress(
      { passed: ["m1"], missed: [], answered: ["l1f1", "l1f2"] },
      mods,
    );
    assert.equal(out.good, 2);
    assert.equal(out.wrong, 0);
  });
});
