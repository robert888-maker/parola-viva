import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseImportFile, previewImport } from "./import-format.ts";

// Fake test addresses on the reserved .invalid domain, built at runtime.
const mail = (user: string) => `${user}\u0040esempio.invalid`;

const sample = {
  kind: "parola-viva-progress" as const,
  version: 1 as const,
  exportedAt: "2026-08-30T00:00:00.000Z",
  people: [
    {
      email: mail("Pellegrino"),
      name: "Pellegrino",
      answers: [
        { questionId: "gv-8-30", isCorrect: true, chosenIndex: 0 },
        { questionId: "missing-id", isCorrect: false, chosenIndex: 1 },
      ],
      group: { id: "ab12", name: "Casa", displayName: "Pellegrino" },
    },
    { email: mail("assente"), answers: [] },
  ],
  groups: [{ id: "AB12", name: "Casa" }],
  blockedEmails: [mail("blocco")],
};

describe("import format", () => {
  it("rifiuta kind o version sbagliati", () => {
    assert.throws(() => parseImportFile({ kind: "altro", version: 1, people: [] }));
    assert.throws(() => parseImportFile({ kind: "parola-viva-progress", version: 2, people: [] }));
  });

  it("normalizza email e separa registrati da assenti", () => {
    const file = parseImportFile(sample);
    assert.equal(file.people[0]?.email, mail("pellegrino"));
    assert.equal(file.groups[0]?.id, "AB12");
    const preview = previewImport(file, [mail("pellegrino")]);
    assert.equal(preview.people, 2);
    assert.equal(preview.answers, 2);
    assert.equal(preview.groups, 1);
    assert.deepEqual(preview.registered, [{ email: mail("pellegrino") }]);
    assert.deepEqual(preview.unregistered, [mail("assente")]);
  });
});
