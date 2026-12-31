import { describe, expect, it } from 'vitest';
import { createSession, isValidSession, samePassword, SESSION_SECONDS } from '../../src/lib/session';

const secret = 'test-secret-for-unit-tests-only';
const now = 1_800_000_000;

describe('session', () => {
  it('is valid until it expires', async () => {
    const token = await createSession(secret, now);
    expect(await isValidSession(token, secret, now + SESSION_SECONDS - 1)).toBe(true);
    expect(await isValidSession(token, secret, now + SESSION_SECONDS)).toBe(false);
  });

  it('fails with another secret or when altered', async () => {
    const token = await createSession(secret, now);
    const [expires, signature] = token.split('.');
    expect(await isValidSession(token, 'another-secret', now)).toBe(false);
    expect(await isValidSession(`${Number(expires) + 1}.${signature}`, secret, now)).toBe(false);
  });

  it.each([undefined, '', '.', 'abc', '123.', '9999999999.zz'])('refuses %j', async (token) => {
    expect(await isValidSession(token, secret, now)).toBe(false);
  });

  it('refuses to work without a secret', async () => {
    await expect(createSession('', now)).rejects.toThrow();
    expect(await isValidSession('9999999999.00', '', now)).toBe(false);
  });
});

describe('samePassword', () => {
  it('matches only the exact password', async () => {
    expect(await samePassword('rose garden', 'rose garden')).toBe(true);
    expect(await samePassword('rose', 'rose garden')).toBe(false);
    expect(await samePassword('', '')).toBe(false);
  });
});
