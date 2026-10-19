import test from "node:test";
import assert from "node:assert/strict";
import { generatePassword } from "../src/utils/password.js";

test("generatePassword always satisfies the API's rules (10,000 samples)", () => {
  const rule = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,64}$/;
  const seen = new Set();
  for (let i = 0; i < 10000; i++) {
    const pw = generatePassword();
    assert.equal(pw.length, 12);
    assert.match(pw, rule, pw);
    seen.add(pw);
  }
  assert.ok(seen.size > 9990, "passwords are random");
});
test("length is clamped to 8..64", () => {
  assert.equal(generatePassword(3).length, 8);
  assert.equal(generatePassword(500).length, 64);
});
