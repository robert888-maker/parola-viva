import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hash, shuffle } from "../../shuffle.ts";

function present(options: string[], answer: number) {
  const salt = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;
  const shown = shuffle(options, hash("l1f1") + salt);
  return { shown, right: options[answer]! };
}

function grade(shown: string[], right: string, choice: number) {
  return shown[choice] === right;
}

describe("All'ambone mescola le risposte a ogni presentazione", () => {
  const options = ["Giusta", "No A", "No B", "No C"];

  it("la giusta resta la giusta dopo il mescolamento", () => {
    for (let i = 0; i < 20; i += 1) {
      const { shown, right } = present(options, 0);
      const idx = shown.indexOf(right);
      assert.ok(idx >= 0);
      assert.equal(grade(shown, right, idx), true);
      assert.equal(grade(shown, right, (idx + 1) % 4), false);
    }
  });

  it("due presentazioni della stessa domanda possono avere ordine diverso", () => {
    const orders = new Set<string>();
    for (let i = 0; i < 24; i += 1) {
      orders.add(present(options, 0).shown.join("|"));
    }
    assert.ok(orders.size > 1);
  });
});
