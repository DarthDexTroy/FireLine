import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  ACCOUNTS_STORAGE_KEY,
  DEMO_ACCOUNT,
  checkCredentials,
  createAccount,
  readAccounts,
  readSession,
  saveAccounts,
  saveSession,
  sha256,
  validateNewAccount,
  type AuthStorage,
} from "../src/lib/auth";

function memoryStorage(): AuthStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => void data.set(k, v),
    removeItem: async (k) => void data.delete(k),
  };
}

test("sha256 matches Node's implementation", () => {
  for (const input of ["", "abc", "salt:Fireline2026!", "x".repeat(1000), "émoji 🔥"])
    assert.equal(sha256(input), createHash("sha256").update(input).digest("hex"));
});

test("the hard-coded demo login always works, even with typing quirks", () => {
  const variants: [string, string][] = [
    ["demo@fireline.app", "Fireline2026!"],
    ["Demo@Fireline.app", "Fireline2026!"], // auto-capitalized
    ["  demo@fireline.app ", " Fireline2026! "], // stray spaces
    ["demo@fireline.app​", "Fireline2026!​"], // invisible characters
    ["ｄｅｍｏ@fireline.app", "Fireline2026！"], // full-width keyboard characters
  ];
  for (const [email, password] of variants)
    assert.deepEqual(checkCredentials(email, password, []), {
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
    });
  assert.equal(checkCredentials("demo@fireline.app", "fireline2026!", []), null);
  assert.equal(checkCredentials("demo@fireline.app", "", []), null);
});

test("a created account can sign in and stores no plain-text password", () => {
  const account = createAccount({ name: " Ana ", email: "Ana@Example.com", password: "sunflower9" });
  assert.equal(account.email, "ana@example.com");
  assert.equal(account.name, "Ana");
  assert.ok(!JSON.stringify(account).includes("sunflower9"));
  assert.deepEqual(checkCredentials("ana@example.com", "sunflower9", [account]), {
    name: "Ana",
    email: "ana@example.com",
  });
  assert.equal(checkCredentials("ana@example.com", "wrong-pass", [account]), null);
});

test("new accounts are validated", () => {
  const existing = [createAccount({ name: "Ana", email: "ana@example.com", password: "sunflower9" })];
  const ok = { name: "Bo", email: "bo@example.com", password: "longenough", confirm: "longenough" };
  assert.equal(validateNewAccount(ok, existing), null);
  assert.match(validateNewAccount({ ...ok, name: " " }, existing)!, /name/);
  assert.match(validateNewAccount({ ...ok, email: "bo@" }, existing)!, /valid email/);
  assert.match(validateNewAccount({ ...ok, email: "ANA@example.com" }, existing)!, /already exists/);
  assert.match(validateNewAccount({ ...ok, email: DEMO_ACCOUNT.email }, existing)!, /already exists/);
  assert.match(validateNewAccount({ ...ok, password: "short", confirm: "short" }, existing)!, /at least 8/);
  assert.match(validateNewAccount({ ...ok, confirm: "different1" }, existing)!, /do not match/);
});

test("accounts and the session survive a reload", async () => {
  const storage = memoryStorage();
  const account = createAccount({ name: "Ana", email: "ana@example.com", password: "sunflower9" });
  await saveAccounts(storage, [account]);
  assert.deepEqual(await readAccounts(storage), [account]);
  await saveSession(storage, { name: "Ana", email: "ana@example.com" });
  assert.deepEqual(await readSession(storage), { name: "Ana", email: "ana@example.com" });
  await saveSession(storage, null);
  assert.equal(await readSession(storage), null);
});

test("corrupt stored accounts are ignored instead of crashing", async () => {
  const storage = memoryStorage();
  storage.data.set(ACCOUNTS_STORAGE_KEY, "{not json");
  assert.deepEqual(await readAccounts(storage), []);
  storage.data.set(ACCOUNTS_STORAGE_KEY, JSON.stringify([{ email: 1 }, null]));
  assert.deepEqual(await readAccounts(storage), []);
});
