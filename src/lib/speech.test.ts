import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALPHABET, DIALOGUES, GRAMMAR, PHRASES, READINGS, WORDS } from '../data';
import {
  normalizeSpeechText,
  piperSpeechText,
  speak,
  speechClipUrl,
  speechSupported,
  speechTextKey,
  stopSpeaking,
  VOICE_SAMPLE_LAT,
} from './speech';

const audioDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'audio');

function isMp3(file: string): boolean {
  const buf = readFileSync(file);
  if (buf.length < 4) return false;
  // ID3-тег или кадр MPEG (0xFFEx/0xFFFx).
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;
  return buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
}

function collectTexts(): string[] {
  const set = new Set<string>();
  const add = (lat: string | undefined) => {
    const normalized = lat ? normalizeSpeechText(lat) : '';
    if (normalized) set.add(normalized);
  };
  for (const w of WORDS) {
    add(w.lat);
    if (w.example) add(w.example.lat);
  }
  for (const list of Object.values(PHRASES)) for (const p of list) add(p.lat);
  for (const d of DIALOGUES) for (const l of d.lines) add(l.lat);
  for (const r of READINGS) for (const p of r.paragraphs) add(p.lat);
  for (const g of GRAMMAR) for (const s of g.sections) for (const ex of s.examples ?? []) add(ex.lat);
  for (const l of ALPHABET) if (l.example) add(l.example.lat);
  add(VOICE_SAMPLE_LAT);
  return [...set];
}

describe('speech: подготовка текста и озвучивание', () => {
  it('нормализует крымскотатарскую латиницу', () => {
    expect(normalizeSpeechText('  Selâm!  Hava   pek güzel… ')).toBe('selâm! hava pek güzel');
    expect(normalizeSpeechText('Aynur: «Sabañız hayır!»')).toBe('aynur, sabañız hayır!');
    expect(normalizeSpeechText('Men … yaşayım')).toBe('men, yaşayım');
    expect(normalizeSpeechText('İş — Irmaq')).toBe('iş, ırmaq');
    expect(normalizeSpeechText('Doktor: «Ağızıñızı açıñız!» — dedi.')).toBe('doktor, ağızıñızı açıñız! dedi.');
    expect(normalizeSpeechText('')).toBe('');
  });

  it('готовит текст для модели Piper по правилам модели', () => {
    expect(piperSpeechText('Qırım, yaqın, yoq')).toBe('kırım, yakın, yok');
    expect(piperSpeechText('Seniñ adıñ ne?')).toBe('sening adıng ne?');
    expect(piperSpeechText('w, x, q, ñ')).toBe('v, ks, k, ng');
  });

  it('ключ записи детерминирован и не зависит от регистра и пробелов', () => {
    const a = speechTextKey('Selâm, dostlar!');
    expect(speechTextKey('  SELÂM,   dostlar! ')).toBe(a);
    expect(speechTextKey('Selâm, dostlar!')).toBe(a);
    expect(a).toMatch(/^[0-9a-z]+$/);
    expect(a).not.toBe(speechTextKey('Selâm, dostlar?'));
    expect(speechTextKey('İş')).not.toBe(speechTextKey('Iş'));
  });

  it('для каждого озвучиваемого текста есть корректная mp3-запись', () => {
    const texts = collectTexts();
    expect(texts.length).toBeGreaterThanOrEqual(1155);
    const keys = new Map<string, string>();
    const problems: string[] = [];
    for (const text of texts) {
      const key = speechTextKey(text);
      const other = keys.get(key);
      if (other && other !== text) problems.push(`коллизия ${key}: «${other}» и «${text}»`);
      keys.set(key, text);
      const file = path.join(audioDir, `${key}.mp3`);
      if (!existsSync(file)) {
        problems.push(`нет записи для «${text}» (${key}.mp3)`);
        continue;
      }
      if (statSync(file).size < 500) problems.push(`слишком маленькая запись ${key}.mp3 для «${text}»`);
      else if (!isMp3(file)) problems.push(`файл ${key}.mp3 не похож на mp3`);
    }
    expect(problems.slice(0, 5), problems.join('\n')).toEqual([]);
  });
});

describe('speech: воспроизведение и запасной синтезатор', () => {
  class FakeAudio {
    static instances: FakeAudio[] = [];
    static failPlay = false;
    src: string;
    preload = '';
    defaultPlaybackRate = 1;
    playbackRate = 1;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    paused = true;
    constructor(src: string) {
      this.src = src;
      FakeAudio.instances.push(this);
    }
    play(): Promise<void> {
      this.paused = false;
      return FakeAudio.failPlay ? Promise.reject(new Error('нет файла')) : Promise.resolve();
    }
    pause(): void {
      this.paused = true;
    }
    removeAttribute(): void {}
    load(): void {}
  }

  const spoken: string[] = [];
  const utterances: FakeUtterance[] = [];
  const fakeSynth = {
    getVoices: () => [{ lang: 'ru-RU', localService: true }],
    cancel: () => {},
    speak: (u: FakeUtterance) => {
      spoken.push(u.text);
      utterances.push(u);
    },
  };
  class FakeUtterance {
    text: string;
    lang = '';
    rate = 1;
    pitch = 1;
    voice: unknown = null;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(text: string) {
      this.text = text;
    }
  }

  afterEach(() => {
    stopSpeaking();
    vi.unstubAllGlobals();
    FakeAudio.instances = [];
    FakeAudio.failPlay = false;
    spoken.length = 0;
    utterances.length = 0;
  });

  it('включает готовую запись по латинице с нужной скоростью', () => {
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('document', { baseURI: 'https://example.test/tildash/' });
    let ended = 0;
    const started = speak({ lat: 'Selâm!', pron: 'селям' }, { rate: 0.8, onEnd: () => (ended += 1) });
    expect(started).toBe(true);
    expect(speechClipUrl('Selâm!')).toBe(
      `https://example.test/tildash/audio/${speechTextKey('Selâm!')}.mp3`,
    );
    expect(FakeAudio.instances).toHaveLength(1);
    expect(FakeAudio.instances[0].src).toBe(speechClipUrl('Selâm!'));
    expect(FakeAudio.instances[0].playbackRate).toBe(0.8);
    expect(spoken).toEqual([]);
    FakeAudio.instances[0].onended?.();
    expect(ended).toBe(1);
    stopSpeaking();
  });

  it('при ошибке загрузки записи переключается на синтезатор браузера и сообщает об окончании один раз', async () => {
    FakeAudio.failPlay = true;
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('document', { baseURI: 'https://example.test/tildash/' });
    vi.stubGlobal('window', { speechSynthesis: fakeSynth });
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    let ended = 0;
    const started = speak({ lat: 'Yahşı', pron: 'яхшы' }, { onEnd: () => (ended += 1) });
    expect(started).toBe(true);
    await Promise.resolve();
    expect(spoken).toEqual(['яхшы']);
    expect(ended).toBe(0);
    utterances.at(-1)?.onend?.();
    expect(ended).toBe(1);
    expect(speechSupported()).toBe(true);
  });

  it('строку без латиницы читает синтезатор браузера, а без обоих способов возвращает false', () => {
    vi.stubGlobal('window', { speechSynthesis: fakeSynth });
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    let ended = 0;
    expect(speak('селям', { onEnd: () => (ended += 1) })).toBe(true);
    expect(spoken).toEqual(['селям']);
    expect(ended).toBe(0);

    delete (globalThis as { Audio?: unknown }).Audio;
    vi.stubGlobal('window', {});
    let failed = 0;
    expect(speak('селям', { onEnd: () => (failed += 1) })).toBe(false);
    expect(failed).toBe(1);
    expect(speechSupported()).toBe(false);
  });
});
