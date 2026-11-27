// Checks the soul session check of this repository (docs/features.md D15). The token of the live run is read from the macOS keychain
// item soksak-soul-check. The test reads a keychain item whose name is random and therefore absent, so it checks the refusal and its
// command without depending on whether the item is stored.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { readToken, SERVICE } from "../scripts/check-session.mjs";

test("the session check reads the keychain item soksak-soul-check", () => {
  assert.equal(SERVICE, "soksak-soul-check");
});

test("the session check refuses a missing keychain item and names the command that stores the token", () => {
  const service = `soksak-godogen-missing-${randomUUID()}`;
  assert.throws(() => readToken(service, "tester"), (error) => {
    assert.match(error.message, new RegExp(`keychain item ${service} for account tester is missing`));
    assert.match(error.message, /claude setup-token/);
    assert.match(error.message, new RegExp(`security add-generic-password -a "tester" -s ${service} -w`));
    return true;
  });
});
