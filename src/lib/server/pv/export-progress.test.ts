import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseImportFile } from "./import-format.ts";
import { buildExportFile, personFromBlobs } from "./export-format.ts";

// Fake test addresses on the reserved .invalid domain, built at runtime.
const mail = (user: string) => `${user}\u0040esempio.invalid`;

function emptyProgress() {
  return {
    correct: 0,
    wrong: 0,
    heard: [] as string[],
    answered: [] as string[],
    byBook: {} as Record<string, { correct: number; wrong: number }>,
    days: [] as { ymd: string; label: string; seconds: number }[],
    missed: [] as Array<{
      id: string;
      question: string;
      options: string[];
      correctIndex: number;
      chosenIndex: number | null;
      verse: string;
      verseText: string;
      book: string;
      topic: string;
      state: "da_ripassare" | "in_custodia" | "consolidato";
      due: boolean;
      dueAt: string;
    }>,
    lastKind: undefined as string | undefined,
    lastId: undefined as string | undefined,
    lastLabel: undefined as string | undefined,
    lastAt: undefined as string | undefined,
  };
}

describe("export progress", () => {
  it("produce il JSON che l'import accetta", () => {
    const progress = emptyProgress();
    progress.answered = ["grazia-d01", "grazia-d02"];
    progress.correct = 1;
    progress.wrong = 1;
    progress.lastKind = "discernimento";
    progress.lastId = "grazia";
    progress.lastLabel = "Discernimento · Grazia";
    progress.lastAt = "2026-08-31T12:00:00.000Z";
    progress.days = [{ ymd: "2026-08-31", label: "lun", seconds: 40 }];
    progress.missed = [
      {
        id: "grazia-d02",
        question: "q",
        options: ["a", "b", "c", "d"],
        correctIndex: 0,
        chosenIndex: 2,
        verse: "2Cor 12,9",
        verseText: "Ti basta la mia grazia",
        book: "2 Corinzi",
        topic: "Discernimento · Grazia",
        state: "da_ripassare",
        due: true,
        dueAt: "2026-08-31",
      },
    ];
    const person = personFromBlobs({
      email: mail("Pellegrino"),
      name: "Pellegrino",
      progress,
      quiz: {
        kind: "discernimento",
        id: "grazia",
        filterLabel: "Discernimento · Grazia",
        filterId: "grazia",
        mode: "quiz",
        phase: "play",
        currentIndex: 1,
        total: 10,
        correctCount: 1,
        wrongCount: 1,
        questionIds: ["grazia-d01", "grazia-d02"],
        finished: false,
        past: [],
      },
      lettori: {
        passed: ["l1"],
        missed: [
          {
            id: "l1f1",
            moduleId: "l1",
            track: "formative",
            question: "q",
            options: ["a", "b", "c", "d"],
            correctIndex: 0,
            chosenIndex: 1,
            explain: "e",
            source: "s",
          },
        ],
      },
      group: { id: "ab12", name: "Casa", displayName: "Pellegrino" },
      color: "#2c4a6e",
    });

    const file = buildExportFile({
      people: [person],
      groups: [{ id: "ab12", name: "Casa" }],
      blockedEmails: [mail("Blocco")],
    });
    const parsed = parseImportFile(file);
    assert.equal(parsed.people[0]?.email, mail("pellegrino"));
    assert.equal(parsed.groups[0]?.id, "AB12");
    assert.deepEqual(parsed.blockedEmails, [mail("blocco")]);
    assert.equal(parsed.people[0]?.answers?.length, 2);
    assert.equal(parsed.people[0]?.answers?.find((a) => a.questionId === "grazia-d01")?.isCorrect, true);
    assert.equal(parsed.people[0]?.answers?.find((a) => a.questionId === "grazia-d02")?.isCorrect, false);
    assert.ok(parsed.people[0]?.answers?.every((a) => typeof a.answeredAt === "string" && a.answeredAt.length >= 10));
    assert.ok(parsed.people[0]?.answers?.every((a) => typeof a.chosenIndex === "number"));
    assert.equal(parsed.people[0]?.answers?.[0]?.groupId, "AB12");
    assert.equal(parsed.people[0]?.review?.[0]?.state, "da_ripassare");
    assert.ok(parsed.people[0]?.lettoriAnswers?.[0]?.answeredAt);
    assert.equal(parsed.people[0]?.session?.filterKind, "discernimento");
    assert.equal(parsed.people[0]?.lettoriProgress?.[0]?.moduleId, "l1");
    assert.equal(parsed.people[0]?.lettoriAnswers?.[0]?.isCorrect, false);
    assert.equal(parsed.people[0]?.group?.id, "AB12");
  });

  it("non include sessioni già chiuse", () => {
    const person = personFromBlobs({
      email: mail("a"),
      name: "A",
      progress: emptyProgress(),
      quiz: {
        kind: "testament",
        id: "all",
        filterLabel: "Tutta la Bibbia",
        mode: "quiz",
        phase: "done",
        currentIndex: 10,
        total: 10,
        correctCount: 8,
        wrongCount: 2,
        questionIds: ["x"],
        finished: true,
        past: [],
      },
      lettori: { passed: [], missed: [] },
      group: null,
    });
    assert.equal(person.session, null);
  });
});
