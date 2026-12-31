/** Signed login cookie for the owner: "<expiry in seconds>.<signature in hex>". */
export const SESSION_COOKIE = 'shop_admin';
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

const encoder = new TextEncoder();

const toHex = (buffer: ArrayBuffer): string =>
  Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');

async function sign(text: string, secret: string): Promise<string> {
  if (!secret) throw new Error('SESSION_SECRET is not set.');
  const algorithm = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), algorithm, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(text)));
}

/** Compares without stopping at the first difference, so timing reveals nothing. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export async function createSession(secret: string, nowSeconds: number): Promise<string> {
  const expires = String(nowSeconds + SESSION_SECONDS);
  return `${expires}.${await sign(expires, secret)}`;
}

export async function isValidSession(
  token: string | undefined,
  secret: string,
  nowSeconds: number,
): Promise<boolean> {
  const match = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(token ?? '');
  if (!match?.[1] || !match[2] || !secret || Number(match[1]) <= nowSeconds) return false;
  return sameText(match[2], await sign(match[1], secret));
}

export async function samePassword(given: string, expected: string): Promise<boolean> {
  if (!given || !expected) return false;
  const digest = async (text: string): Promise<string> =>
    toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  return sameText(a, b);
}
