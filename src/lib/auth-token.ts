// Cryptographically secure HMAC-SHA256 token signer & verifier
// Compatible with both Next.js Edge Runtime (middleware) and Node.js Runtime (API routes)

const SECRET_KEY = process.env.AUTH_SECRET || "fast-n-fresh-secure-salt-key-2026";

async function getHmacKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(SECRET_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function bufferToHex(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export interface AuthUserPayload {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "WAITER" | "KITCHEN";
}

export async function createSignedToken(payload: AuthUserPayload): Promise<string> {
  const enc = new TextEncoder();
  const payloadStr = JSON.stringify(payload);
  const payloadB64 = btoa(payloadStr);

  const key = await getHmacKey();
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(payloadB64));
  const signatureHex = bufferToHex(signatureBuffer);

  return `${payloadB64}.${signatureHex}`;
}

export async function verifySignedToken(token: string): Promise<AuthUserPayload | null> {
  try {
    if (!token || !token.includes(".")) return null;
    const [payloadB64, signatureHex] = token.split(".");
    if (!payloadB64 || !signatureHex) return null;

    const enc = new TextEncoder();
    const key = await getHmacKey();
    const expectedBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(payloadB64));
    const expectedHex = bufferToHex(expectedBuffer);

    // Constant-time length check and character verification to mitigate timing attacks
    if (signatureHex.length !== expectedHex.length) return null;
    let mismatch = 0;
    for (let i = 0; i < signatureHex.length; i++) {
      mismatch |= signatureHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
    }
    if (mismatch !== 0) return null;

    const payloadStr = atob(payloadB64);
    return JSON.parse(payloadStr) as AuthUserPayload;
  } catch {
    return null;
  }
}
