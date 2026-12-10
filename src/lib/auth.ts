// Local, demo-only accounts. Everything stays on this device: there is no
// server. Passwords are stored as salted SHA-256 hashes, never as plain text.

export const DEMO_ACCOUNT = {
  name: "Demo User",
  email: "demo@fireline.app",
  password: "Fireline2026!",
} as const;

export const ACCOUNTS_STORAGE_KEY = "fireline-accounts-v1";
export const SESSION_STORAGE_KEY = "fireline-session-v1";
export const MIN_PASSWORD_LENGTH = 8;

export interface StoredAccount {
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
}

export interface Session {
  name: string;
  email: string;
}

export type AuthStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

// Invisible characters that phone keyboards, autofill and copy-paste can add.
const INVISIBLE = /[​-‍⁠﻿­]/g;

/** Case-insensitive, trimmed email with invisible characters removed. */
export function normalizeEmail(value: string): string {
  return value.normalize("NFKC").replace(INVISIBLE, "").trim().toLowerCase();
}

/** Password with invisible characters and surrounding spaces removed. */
export function normalizePassword(value: string): string {
  return value.normalize("NFKC").replace(INVISIBLE, "").trim();
}

export function isDemoLogin(email: string, password: string): boolean {
  return (
    normalizeEmail(email) === DEMO_ACCOUNT.email &&
    normalizePassword(password) === DEMO_ACCOUNT.password
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Returns an error message, or null when the new account is valid. */
export function validateNewAccount(
  input: { name: string; email: string; password: string; confirm: string },
  existing: StoredAccount[],
): string | null {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const password = normalizePassword(input.password);
  if (!name) return "Enter your name.";
  if (!EMAIL_PATTERN.test(email)) return "Enter a valid email address.";
  if (
    email === DEMO_ACCOUNT.email ||
    existing.some((account) => account.email === email)
  )
    return "An account with this email already exists. Sign in instead.";
  if (password.length < MIN_PASSWORD_LENGTH)
    return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
  if (password !== normalizePassword(input.confirm))
    return "Passwords do not match.";
  return null;
}

export function createAccount(
  input: { name: string; email: string; password: string },
  salt: string = randomSalt(),
): StoredAccount {
  return {
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    salt,
    passwordHash: sha256(`${salt}:${normalizePassword(input.password)}`),
  };
}

/** The signed-in session for these credentials, or null if they don't match. */
export function checkCredentials(
  email: string,
  password: string,
  accounts: StoredAccount[],
): Session | null {
  if (isDemoLogin(email, password))
    return { name: DEMO_ACCOUNT.name, email: DEMO_ACCOUNT.email };
  const normalized = normalizeEmail(email);
  const account = accounts.find((a) => a.email === normalized);
  if (!account) return null;
  const hash = sha256(`${account.salt}:${normalizePassword(password)}`);
  return hash === account.passwordHash
    ? { name: account.name, email: account.email }
    : null;
}

function isStoredAccount(value: unknown): value is StoredAccount {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return ["name", "email", "salt", "passwordHash"].every(
    (key) => typeof v[key] === "string",
  );
}

export async function readAccounts(storage: AuthStorage): Promise<StoredAccount[]> {
  try {
    const raw = await storage.getItem(ACCOUNTS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isStoredAccount) : [];
  } catch {
    return [];
  }
}

export async function saveAccounts(
  storage: AuthStorage,
  accounts: StoredAccount[],
): Promise<void> {
  await storage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}

export async function readSession(storage: AuthStorage): Promise<Session | null> {
  try {
    const raw = await storage.getItem(SESSION_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof (parsed as Session).email === "string" &&
      typeof (parsed as Session).name === "string"
    )
      return parsed as Session;
    return null;
  } catch {
    return null;
  }
}

export async function saveSession(storage: AuthStorage, session: Session | null) {
  try {
    if (session)
      await storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    else await storage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Staying signed in is a convenience; the app still works without it.
  }
}

function randomSalt(): string {
  const bytes = new Uint8Array(16);
  const cryptoApi = (globalThis as { crypto?: Crypto }).crypto;
  if (cryptoApi?.getRandomValues) cryptoApi.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Small synchronous SHA-256 (FIPS 180-4), so hashing works the same in
// Expo Go, the web build and the Node test runner without a native module.
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256(message: string): string {
  const data = new TextEncoder().encode(message);
  const bitLength = data.length * 8;
  const paddedLength = Math.ceil((data.length + 9) / 64) * 64;
  const bytes = new Uint8Array(paddedLength);
  bytes.set(data);
  bytes[data.length] = 0x80;
  const view = new DataView(bytes.buffer);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000));
  view.setUint32(paddedLength - 4, bitLength >>> 0);
  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d;
    h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
}
