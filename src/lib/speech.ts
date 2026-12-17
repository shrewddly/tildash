// Озвучивание крымскотатарских слов и фраз.
//
// Основной источник — заранее сгенерированные аудиозаписи (public/audio/*.mp3),
// созданные открытой моделью Piper для крымскотатарского языка. Они входят в
// офлайн-кэш service worker и не требуют сети или внешних сервисов.
// Если запись почему-то недоступна (файл не загрузился, браузер не умеет
// проигрывать mp3), используется запасной вариант — Web Speech API браузера,
// читающий русскую фонетическую запись. Если недоступен и он, функции просто
// ничего не делают — приложение продолжает работать.

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
}

/** Что нужно произнести: крымскотатарский текст латиницей и запасная запись. */
export interface SpeechSource {
  /** Крымскотатарский текст латиницей — по нему подбирается готовая запись. */
  lat?: string;
  /** Русская фонетическая запись для запасного синтезатора браузера. */
  pron?: string;
  /** Кириллический текст для запасного синтезатора браузера. */
  cyr?: string;
}

export type SpeechInput = string | SpeechSource;

/** Фраза для кнопки «Проверить голос» в профиле (запись есть в public/audio). */
export const VOICE_SAMPLE_LAT = 'Selâm! Sabañız hayır! Sağ oluñız!';

function synth(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null;
  if (!('speechSynthesis' in window)) return null;
  if (typeof SpeechSynthesisUtterance === 'undefined') return null;
  return window.speechSynthesis;
}

function audioElementSupported(): boolean {
  return typeof Audio !== 'undefined';
}

/** Доступно ли хоть какое-то озвучивание: готовые записи или синтезатор браузера. */
export function speechSupported(): boolean {
  return audioElementSupported() || synth() !== null;
}

function pickVoice(s: SpeechSynthesis): SpeechSynthesisVoice | null {
  let voices: SpeechSynthesisVoice[] = [];
  try {
    voices = s.getVoices();
  } catch {
    return null;
  }
  const ru = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('ru'));
  if (ru.length === 0) return null;
  return ru.find((v) => v.localService) ?? ru[0];
}

// ── Подготовка текста и имя файла записи ─────────────────────────────────

/**
 * Приводит крымскотатарский текст к виду, по которому считается имя записи:
 * верхний регистр снимается с учётом İ/I, кавычки и тире заменяются паузами,
 * пробелы и запятые нормализуются.
 */
export function normalizeSpeechText(lat: string): string {
  return lat
    .normalize('NFC')
    .replace(/[«»„“”"]/g, ' ')
    .replace(/[—–]/g, ', ')
    .replace(/…/g, ',')
    .replace(/:/g, ',')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/([!?])\s*,/g, '$1')
    .replace(/^[\s,]+/, '')
    .replace(/[\s,]+$/, '')
    .trim();
}

/**
 * Текст для модели Piper (crh_sevil): по инструкции модели латиница
 * переводится в нижний регистр, q → k, ñ → ng, w → v, x → ks;
 * запятые дают короткие паузы между словами.
 */
export function piperSpeechText(lat: string): string {
  return normalizeSpeechText(lat)
    .replace(/q/g, 'k')
    .replace(/ñ/g, 'ng')
    .replace(/w/g, 'v')
    .replace(/x/g, 'ks')
    .replace(/\s*,\s*/g, ', ');
}

/** 53-битный хеш cyrb53 — устойчивое имя файла записи для текста. */
function cyrb53(text: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** Имя записи (без расширения) для крымскотатарского текста латиницей. */
export function speechTextKey(lat: string): string {
  return cyrb53(normalizeSpeechText(lat), 7).toString(36);
}

/** Адрес готовой записи относительно текущей страницы приложения. */
export function speechClipUrl(lat: string): string | null {
  if (typeof document === 'undefined') return null;
  try {
    return new URL(`audio/${speechTextKey(lat)}.mp3`, document.baseURI).href;
  } catch {
    return null;
  }
}

// ── Воспроизведение ──────────────────────────────────────────────────────

let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;

function clampRate(rate: number): number {
  return Math.min(1.5, Math.max(0.5, Number.isFinite(rate) ? rate : 1));
}

function stopAudio(): void {
  if (!activeAudio) return;
  const a = activeAudio;
  activeAudio = null;
  a.onended = null;
  a.onerror = null;
  try {
    a.pause();
    a.removeAttribute('src');
    a.load();
  } catch {
    // ignore
  }
}

function stopUtterance(): void {
  if (!activeUtterance) return;
  const u = activeUtterance;
  activeUtterance = null;
  u.onend = null;
  u.onerror = null;
}

/** Остановить текущее озвучивание (запись или речь синтезатора). */
export function stopSpeaking(): void {
  stopAudio();
  stopUtterance();
  const s = synth();
  if (!s) return;
  try {
    s.cancel();
  } catch {
    // ignore
  }
}

function speakBrowser(text: string, options: SpeakOptions): boolean {
  const s = synth();
  const clean = text.trim();
  if (!s || !clean) return false;
  try {
    s.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    const voice = pickVoice(s);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || 'ru-RU';
    u.rate = clampRate(options.rate ?? 0.9);
    u.pitch = options.pitch ?? 1.05;
    let called = false;
    const done = () => {
      if (called) return;
      called = true;
      if (activeUtterance === u) activeUtterance = null;
      options.onEnd?.();
    };
    u.onend = done;
    u.onerror = done;
    activeUtterance = u;
    s.speak(u);
    return true;
  } catch {
    return false;
  }
}

function fallbackText(input: SpeechInput): string {
  if (typeof input === 'string') return input;
  return (input.pron ?? input.cyr ?? input.lat ?? '').trim();
}

/**
 * Произнести слово или фразу. Для объекта с латиницей сначала пытается
 * включить готовую запись, затем — синтезатор браузера. Строка всегда
 * читается синтезатором браузера (как раньше). Возвращает false, если
 * озвучить не удалось вообще (тогда onEnd вызывается сразу).
 */
export function speak(input: SpeechInput, options: SpeakOptions = {}): boolean {
  stopSpeaking();
  if (typeof input !== 'string' && input.lat && audioElementSupported()) {
    const url = speechClipUrl(input.lat);
    if (url) {
      try {
        const audio = new Audio(url);
        const rate = clampRate(options.rate ?? 1);
        audio.preload = 'auto';
        audio.defaultPlaybackRate = rate;
        audio.playbackRate = rate;
        activeAudio = audio;
        let done = false;
        const finish = (ok: boolean) => {
          if (done || activeAudio !== audio) return;
          done = true;
          activeAudio = null;
          audio.onended = null;
          audio.onerror = null;
          if (ok) {
            options.onEnd?.();
            return;
          }
          const fallback = fallbackText(input);
          if (fallback && speakBrowser(fallback, options)) return;
          options.onEnd?.();
        };
        audio.onended = () => finish(true);
        audio.onerror = () => finish(false);
        const started = audio.play();
        if (started && typeof started.catch === 'function') {
          started.catch(() => finish(false));
        }
        return true;
      } catch {
        // Переходим к запасному синтезатору браузера.
      }
    }
  }
  const started = speakBrowser(fallbackText(input), options);
  if (!started) options.onEnd?.();
  return started;
}
