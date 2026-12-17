import { describe, expect, it } from 'vitest';
import {
  ACCOUNTS_KEY,
  AuthError,
  CONSENT_VERSION,
  getSessionAccount,
  listPublicAccounts,
  loginAccount,
  logoutAccount,
  progressStorageKey,
  registerAccount,
  deleteAccount,
  type AuthStorage,
} from './auth';

class MemoryStorage implements AuthStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  keys() {
    return [...this.data.keys()];
  }
  raw(key: string) {
    return this.data.get(key) ?? null;
  }
}

const now = new Date('2026-12-17T10:00:00.000Z');

function opts(storage: MemoryStorage) {
  return { storage, now };
}

async function expectAuthError(promise: Promise<unknown>, code: string) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(AuthError);
  expect((err as AuthError).code).toBe(code);
}

describe('auth: локальные аккаунты', () => {
  it('регистрация без галочки согласия невозможна', async () => {
    const storage = new MemoryStorage();
    await expectAuthError(
      registerAccount({ email: 'a@example.ru', password: 'secret1', consent: false }, opts(storage)),
      'consent-required',
    );
    expect(listPublicAccounts(opts(storage))).toHaveLength(0);
  });

  it('регистрация сохраняет аккаунт, сессию и отметку согласия, но не открытый пароль', async () => {
    const storage = new MemoryStorage();
    const acc = await registerAccount({ email: '  Student@Example.RU ', password: 'secret1', consent: true }, opts(storage));
    expect(acc.email).toBe('student@example.ru');
    expect(acc.consent).toEqual({ version: CONSENT_VERSION, acceptedAt: now.toISOString() });
    expect(acc.createdAt).toBe(now.toISOString());
    expect(getSessionAccount(opts(storage))?.id).toBe(acc.id);
    expect(acc).not.toHaveProperty('passwordHash');
    expect(acc).not.toHaveProperty('salt');
    const raw = storage.raw(ACCOUNTS_KEY) ?? '';
    expect(raw).not.toContain('secret1');
    expect(raw).toContain(acc.id);
  });

  it('проверяет почту, пароль и занятый адрес', async () => {
    const storage = new MemoryStorage();
    await expectAuthError(
      registerAccount({ email: 'bad', password: 'secret1', consent: true }, opts(storage)),
      'invalid-email',
    );
    await expectAuthError(
      registerAccount({ email: 'a@example.ru', password: '123', consent: true }, opts(storage)),
      'weak-password',
    );
    await registerAccount({ email: 'a@example.ru', password: 'secret1', consent: true }, opts(storage));
    await expectAuthError(
      registerAccount({ email: 'A@example.ru', password: 'secret2', consent: true }, opts(storage)),
      'email-taken',
    );
  });

  it('вход проверяет пароль, согласие и сессию; выход и удаление работают', async () => {
    const storage = new MemoryStorage();
    const acc = await registerAccount({ email: 'a@example.ru', password: 'secret1', consent: true }, opts(storage));
    logoutAccount(opts(storage));
    expect(getSessionAccount(opts(storage))).toBeNull();
    expect(storage.getItem(progressStorageKey(acc.id))).toBeNull();

    await expectAuthError(
      loginAccount({ email: 'a@example.ru', password: 'secret1', consent: false }, opts(storage)),
      'consent-required',
    );
    await expectAuthError(
      loginAccount({ email: 'a@example.ru', password: 'wrong!!', consent: true }, opts(storage)),
      'invalid-credentials',
    );
    await expectAuthError(
      loginAccount({ email: 'nobody@example.ru', password: 'secret1', consent: true }, opts(storage)),
      'invalid-credentials',
    );

    const logged = await loginAccount({ email: 'A@EXAMPLE.RU', password: 'secret1', consent: true }, opts(storage));
    expect(logged.id).toBe(acc.id);
    expect(getSessionAccount(opts(storage))?.id).toBe(acc.id);

    storage.setItem(progressStorageKey(acc.id), '{"xp":10}');
    deleteAccount(acc.id, opts(storage));
    expect(listPublicAccounts(opts(storage))).toHaveLength(0);
    expect(getSessionAccount(opts(storage))).toBeNull();
    expect(storage.getItem(progressStorageKey(acc.id))).toBeNull();
  });

  it('у гостя и аккаунтов разные ключи прогресса', async () => {
    expect(progressStorageKey(null)).not.toBe(progressStorageKey('acc-1'));
    expect(progressStorageKey('acc-1')).not.toBe(progressStorageKey('acc-2'));
  });

  it('без согласия нельзя войти даже с верным паролем', async () => {
    const storage = new MemoryStorage();
    await registerAccount({ email: 'b@example.ru', password: 'secret1', consent: true }, opts(storage));
    logoutAccount(opts(storage));
    const err = await loginAccount({ email: 'b@example.ru', password: 'secret1', consent: false }, opts(storage)).catch(
      (e: unknown) => e,
    );
    expect((err as AuthError).code).toBe('consent-required');
    expect(getSessionAccount(opts(storage))).toBeNull();
  });
});
