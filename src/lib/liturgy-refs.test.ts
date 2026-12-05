import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findLitCites, lookupLitCite } from "./liturgy-refs.ts";

describe("sigle liturgiche", () => {
  it("trova OGMR 138 nella domanda", () => {
    const q = "Per chi introduce e chiude a Milano, copi l’OGMR 138 (Messa romana col popolo)?";
    const hits = findLitCites(q);
    assert.equal(hits.length, 1);
    assert.match(hits[0]!.raw, /OGMR\s*138/i);
    const c = lookupLitCite(hits[0]!.raw);
    assert.equal(c.doc.id, "OGMR");
    assert.ok(c.text?.includes("preghiera universale"));
    assert.ok(c.note?.includes("Milano"));
  });

  it("spiega OMA senza inventare il testo", () => {
    const c = lookupLitCite("OMA 2024 n. 66");
    assert.equal(c.doc.id, "OMA");
    assert.ok(c.doc.full.includes("Ambrosiana"));
    assert.equal(c.text, undefined);
  });
});
