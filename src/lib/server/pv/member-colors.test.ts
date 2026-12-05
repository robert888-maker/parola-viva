import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COLORS, uniquifyMemberColors } from "./member-colors.ts";

describe("colori membri", () => {
  it("otto tinte diverse", () => {
    const out = uniquifyMemberColors(COLORS);
    assert.equal(new Set(out.map((c) => c.toLowerCase())).size, COLORS.length);
  });

  it("due blu indistinguibili: il secondo cambia", () => {
    const out = uniquifyMemberColors(["#3B6EA8", "#2A6F9C"]);
    assert.notEqual(out[0]!.toLowerCase(), out[1]!.toLowerCase());
  });

  it("due rossi vicini: il secondo cambia", () => {
    const out = uniquifyMemberColors(["#C45A42", "#B83A5A"]);
    assert.notEqual(out[0]!.toLowerCase(), out[1]!.toLowerCase());
  });

  it("verde e teal: il secondo cambia", () => {
    const out = uniquifyMemberColors(["#2E8B57", "#1A8A84"]);
    assert.notEqual(out[0]!.toLowerCase(), out[1]!.toLowerCase());
  });

  it("oro e terracotta non restano la stessa famiglia", () => {
    const out = uniquifyMemberColors(["#C45A42", "#C4921A"]);
    assert.notEqual(out[0]!.toLowerCase(), out[1]!.toLowerCase());
  });

  it("stesso hex: il secondo prende un colore libero", () => {
    const out = uniquifyMemberColors(["#1F66AD", "#1F66AD"]);
    assert.equal(out[0], "#1F66AD");
    assert.notEqual(out[1]!.toLowerCase(), "#1f66ad");
  });
});
