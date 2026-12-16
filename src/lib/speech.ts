// Озвучивание через Web Speech API (встроенный синтезатор речи браузера).
// Никаких внешних сервисов и ключей: если синтезатор недоступен, функции
// просто ничего не делают — приложение продолжает работать.

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
}

function synth(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null;
  if (!('speechSynthesis' in window)) return null;
  if (typeof SpeechSynthesisUtterance === 'undefined') return null;
  return window.speechSynthesis;
}

export function speechSupported(): boolean {
  return synth() !== null;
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

/** Произнести текст по-русски (текст — фонетическая запись pron). */
export function speak(text: string, options: SpeakOptions = {}): boolean {
  const s = synth();
  const clean = text.trim();
  if (!s || !clean) return false;
  try {
    s.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    const voice = pickVoice(s);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || 'ru-RU';
    const rate = options.rate ?? 0.9;
    u.rate = Math.min(1.5, Math.max(0.5, rate));
    u.pitch = options.pitch ?? 1.05;
    if (options.onEnd) {
      let called = false;
      const done = () => {
        if (called) return;
        called = true;
        options.onEnd?.();
      };
      u.onend = done;
      u.onerror = done;
    }
    s.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  const s = synth();
  if (!s) return;
  try {
    s.cancel();
  } catch {
    // ignore
  }
}
