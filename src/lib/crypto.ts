import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

const VERSION = "v1";
const SALT = "aquarius/integrations/v1";

function material(): { kid: "k" | "s"; secret: string } {
  const own = process.env.INTEGRATIONS_KEY;
  if (own && own.length >= 32) return { kid: "k", secret: own };
  const session = process.env.SESSION_SECRET;
  if (!session || session.length < 32) throw new Error("Set INTEGRATIONS_KEY (32+ characters) to store integration secrets.");
  return { kid: "s", secret: session };
}

function derive(kid: "k" | "s", secret: string) {
  const info = kid === "k" ? "integrations-key" : "integrations-key-from-session-secret";
  return Buffer.from(hkdfSync("sha256", secret, SALT, info, 32));
}

export function encryptSecret(plain: string) {
  const { kid, secret } = material();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derive(kid, secret), iv);
  cipher.setAAD(Buffer.from(`${VERSION}:${kid}`));
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [VERSION, kid, iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(":");
}

export function decryptSecret(sealed: string) {
  if (!sealed) return "";
  const [version, kid, iv, tag, data] = sealed.split(":");
  if (version !== VERSION || (kid !== "k" && kid !== "s") || !iv || !tag || data === undefined) throw new Error("Stored secret has an unknown format.");
  const secret = kid === "k" ? process.env.INTEGRATIONS_KEY : process.env.SESSION_SECRET;
  if (!secret) throw new Error(kid === "k" ? "INTEGRATIONS_KEY is missing, so the saved secret can’t be read." : "SESSION_SECRET is missing.");
  const decipher = createDecipheriv("aes-256-gcm", derive(kid, secret), Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(`${version}:${kid}`));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

export function tryDecrypt(sealed: string) {
  try {
    return { ok: true as const, value: decryptSecret(sealed) };
  } catch (error) {
    const missing = error instanceof Error && /is missing|unknown format/.test(error.message);
    return { ok: false as const, error: missing ? (error as Error).message : "The saved secret can’t be decrypted, probably because the encryption key changed." };
  }
}
