import { STORAGE_KEY, safeStorage, type StorageLike } from './progress';

export const ACCOUNTS_KEY = 'tildash.auth.accounts.v1';
export const SESSION_KEY = 'tildash.auth.session.v1';
export const CONSENT_VERSION = '1.0';
export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_LENGTH = 128;
export const PASSWORD_ITERATIONS = 100_000;

export type AuthErrorCode =
  | 'consent-required'
  | 'invalid-email'
  | 'weak-password'
  | 'email-taken'
  | 'invalid-credentials'
  | 'crypto-unavailable';

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

export interface ConsentRecord {
  version: string;
  acceptedAt: string;
}

export interface Account {
  id: string;
  email: string;
  createdAt: string;
  salt: string;
  passwordHash: string;
  iterations: number;
  consent: ConsentRecord;
}

/** Данные аккаунта без хеша пароля и соли — то, что можно показывать интерфейсу. */
export interface PublicAccount {
  id: string;
  email: string;
  createdAt: string;
  consent: ConsentRecord;
}

export interface AuthStorage extends StorageLike {
  removeItem?(key: string): void;
}

export interface AuthOptions {
  storage?: AuthStorage | null;
  now?: Date;
}

export interface RegisterInput {
  email: string;
  password: string;
  /** Галочка согласия: без неё регистрация невозможна. */
  consent: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
  consent: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const encoder = new TextEncoder();

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return normalized.length <= 254 && EMAIL_RE.test(normalized);
}

export function validatePassword(password: string): AuthError | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return new AuthError('weak-password', `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов.`);
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return new AuthError('weak-password', `Пароль не должен быть длиннее ${MAX_PASSWORD_LENGTH} символов.`);
  }
  return null;
}

/** Ключ localStorage для прогресса: у гостя общий, у аккаунта — отдельный. */
export function progressStorageKey(accountId: string | null): string {
  return accountId ? `${STORAGE_KEY}:account:${accountId}` : STORAGE_KEY;
}

export function accountProgressKey(accountId: string): string {
  return progressStorageKey(accountId);
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (const b of bytes) out += b.toString(16).padStart(2, '0');
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  const c = globalThis.crypto;
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new AuthError('crypto-unavailable', 'Браузер не поддерживает криптографические функции. Откройте приложение в современном браузере.');
  }
  c.getRandomValues(arr);
  return bytesToHex(arr);
}

function randomId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `acc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function hashPassword(password: string, saltHex: string, iterations: number): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new AuthError('crypto-unavailable', 'Для входа нужен защищённый протокол HTTPS или localhost: браузер не даёт доступ к шифрованию.');
  }
  const key = await subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex) as BufferSource, iterations, hash: 'SHA-256' },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

function resolveStorage(options?: AuthOptions): AuthStorage | null {
  return options && 'storage' in options ? (options.storage ?? null) : (safeStorage() as AuthStorage | null);
}

function readAccounts(storage: AuthStorage | null): Account[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Account =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as Account).id === 'string' &&
        typeof (item as Account).email === 'string' &&
        typeof (item as Account).salt === 'string' &&
        typeof (item as Account).passwordHash === 'string' &&
        typeof (item as Account).iterations === 'number',
    );
  } catch {
    return [];
  }
}

function writeAccounts(storage: AuthStorage | null, accounts: Account[]): void {
  if (!storage) return;
  try {
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    throw new AuthError('crypto-unavailable', 'Не удалось сохранить аккаунт: хранилище браузера недоступно или переполнено.');
  }
}

function writeSession(storage: AuthStorage | null, accountId: string | null): void {
  if (!storage) return;
  try {
    if (accountId) storage.setItem(SESSION_KEY, JSON.stringify({ accountId }));
    else if (storage.removeItem) storage.removeItem(SESSION_KEY);
    else storage.setItem(SESSION_KEY, JSON.stringify(null));
  } catch {
    // Сессия не критична: аккаунт останется в списке, просто потребуется войти заново.
  }
}

function readSessionId(storage: AuthStorage | null): string | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accountId?: unknown } | null;
    return parsed && typeof parsed.accountId === 'string' ? parsed.accountId : null;
  } catch {
    return null;
  }
}

export function publicAccount(account: Account): PublicAccount {
  return { id: account.id, email: account.email, createdAt: account.createdAt, consent: account.consent };
}

/** Создать аккаунт на этом устройстве и войти в него. */
export async function registerAccount(input: RegisterInput, options?: AuthOptions): Promise<PublicAccount> {
  if (!input.consent) {
    throw new AuthError('consent-required', 'Нужно принять соглашение и дать согласие на обработку персональных данных.');
  }
  const storage = resolveStorage(options);
  if (!storage) {
    throw new AuthError('crypto-unavailable', 'Хранилище браузера недоступно — аккаунт нельзя сохранить.');
  }
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) throw new AuthError('invalid-email', 'Введите корректный адрес электронной почты.');
  const weak = validatePassword(input.password);
  if (weak) throw weak;

  const accounts = readAccounts(storage);
  if (accounts.some((a) => a.email === email)) {
    throw new AuthError('email-taken', 'Аккаунт с таким адресом уже существует на этом устройстве. Войдите или укажите другой адрес.');
  }

  const salt = randomHex(16);
  const iterations = PASSWORD_ITERATIONS;
  const passwordHash = await hashPassword(input.password, salt, iterations);
  const now = options?.now ?? new Date();
  const account: Account = {
    id: randomId(),
    email,
    createdAt: now.toISOString(),
    salt,
    passwordHash,
    iterations,
    consent: { version: CONSENT_VERSION, acceptedAt: now.toISOString() },
  };
  writeAccounts(storage, [...accounts, account]);
  writeSession(storage, account.id);
  return publicAccount(account);
}

/** Войти в существующий аккаунт. */
export async function loginAccount(input: LoginInput, options?: AuthOptions): Promise<PublicAccount> {
  if (!input.consent) {
    throw new AuthError('consent-required', 'Нужно принять соглашение и дать согласие на обработку персональных данных.');
  }
  const storage = resolveStorage(options);
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) throw new AuthError('invalid-email', 'Введите корректный адрес электронной почты.');
  const account = readAccounts(storage).find((a) => a.email === email);
  const fallback = new AuthError('invalid-credentials', 'Неверный адрес электронной почты или пароль.');
  if (!account) throw fallback;
  const hash = await hashPassword(input.password, account.salt, account.iterations);
  if (hash !== account.passwordHash) throw fallback;
  writeSession(storage, account.id);
  return publicAccount(account);
}

/** Аккаунт текущей сессии или null. */
export function getSessionAccount(options?: AuthOptions): PublicAccount | null {
  const storage = resolveStorage(options);
  const id = readSessionId(storage);
  if (!id) return null;
  const account = readAccounts(storage).find((a) => a.id === id);
  return account ? publicAccount(account) : null;
}

/** Выйти из аккаунта (сам аккаунт и его прогресс сохраняются). */
export function logoutAccount(options?: AuthOptions): void {
  writeSession(resolveStorage(options), null);
}

/** Удалить аккаунт без возможности восстановления. */
export function deleteAccount(accountId: string, options?: AuthOptions): void {
  const storage = resolveStorage(options);
  if (!storage) return;
  const rest = readAccounts(storage).filter((a) => a.id !== accountId);
  writeAccounts(storage, rest);
  if (readSessionId(storage) === accountId) writeSession(storage, null);
  try {
    storage.removeItem?.(accountProgressKey(accountId));
  } catch {
    // ignore
  }
}

/** Зарегистрированные на устройстве аккаунты (без секретов) — для тестов и диагностики. */
export function listPublicAccounts(options?: AuthOptions): PublicAccount[] {
  return readAccounts(resolveStorage(options)).map(publicAccount);
}
