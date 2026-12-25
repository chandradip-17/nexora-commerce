import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/** OWASP scrypt settings: 32 MB of memory per attempt. */
const N = 2 ** 15, R = 8, P = 3, LENGTH = 32;

const derive = (password: string, salt: Buffer, n = N, r = R, p = P) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, LENGTH, { N: n, r, p, maxmem: 256 * n * r }, (error, key) => (error ? reject(error) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return ["scrypt", N, R, P, salt.toString("base64url"), (await derive(password, salt)).toString("base64url")].join("$");
}

/** With no stored hash it still does the work, so timing does not reveal which emails exist. */
export async function verifyPassword(password: string, stored?: string): Promise<boolean> {
  const [scheme, n, r, p, salt, hash] = (stored ?? "").split("$");
  if (scheme !== "scrypt" || !hash) {
    await derive(password, randomBytes(16));
    return false;
  }
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"), Number(n), Number(r), Number(p));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
