import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ensurePlayQuestion, nextPublic, type BankQuestion } from "./session-play.ts";
import type { QuizBlob } from "./blobs.ts";

const bank: BankQuestion[] = [
  { id: "a", prompt: "Prima", options: ["1", "2", "3", "4"] },
  { id: "b", prompt: "Seconda", options: ["w", "x", "y", "z"] },
];

function find(id: string) {
  return bank.find((q) => q.id === id);
}

function toPublic(q: BankQuestion) {
  return { id: q.id, question: q.prompt, options: q.options };
}

function blob(ids: string[], index = 0, extra: Partial<QuizBlob> = {}): QuizBlob {
  return {
    kind: "testament",
    id: "all",
    filterLabel: "Tutta la Bibbia",
    mode: "quiz",
    phase: "play",
    currentIndex: index,
    total: ids.length,
    correctCount: 0,
    wrongCount: 0,
    questionIds: ids,
    finished: false,
    past: [],
    ...extra,
  };
}

describe("Continua da lì", () => {
  it("ricostruisce la domanda se manca", () => {
    const s = blob(["a"]);
    nextPublic(s, find, toPublic);
    assert.equal(s.question?.id, "a");
    assert.equal(s.finished, false);
    assert.equal(s.question?.options.length, 4);
  });

  it("salta id sconosciuti e continua", () => {
    const s = blob(["no-such-id", "b"]);
    nextPublic(s, find, toPublic);
    assert.equal(s.currentIndex, 1);
    assert.equal(s.question?.id, "b");
    assert.equal(s.finished, false);
  });

  it("non mescola di nuovo se la domanda c'è già", () => {
    const s = blob(["a"], 0, {
      question: { id: "a", question: "Prima", options: ["x", "y", "z", "w"] },
    });
    ensurePlayQuestion(s, find, toPublic);
    assert.deepEqual(s.question?.options, ["x", "y", "z", "w"]);
  });

  it("su sessione path in verse non tocca la fase", () => {
    const s = blob(["a"], 3, { mode: "path", phase: "verse", finished: false, question: undefined });
    ensurePlayQuestion(s, find, toPublic);
    assert.equal(s.phase, "verse");
    assert.equal(s.question, undefined);
  });

  it("se tutti gli id mancano, chiude il quiz", () => {
    const s = blob(["nope", "gone"]);
    nextPublic(s, find, toPublic);
    assert.equal(s.question, undefined);
    assert.equal(s.finished, true);
    assert.equal(s.phase, "done");
  });
});
