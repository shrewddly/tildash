// Генерация аудиозаписей для озвучивания («Тильдаш»).
//
// Собирает все крымскотатарские тексты из данных приложения (слова, примеры,
// фразы, реплики диалогов, абзацы чтения, примеры грамматики, алфавит),
// синтезирует их открытой моделью Piper для крымскотатарского языка
// (lororo/lororo-crh-voices, Apache-2.0) и кладёт готовые mp3 в public/audio.
// Имена файлов — хеш нормализованного текста (см. speechTextKey в
// src/lib/speech.ts), поэтому во время работы приложение не обращается к сети.
//
// Запуск (нужен Python с piper-tts и ffmpeg в PATH):
//   npm run build:audio
//   PYTHON=путь/к/python npm run build:audio
// Модель по умолчанию скачивается в .cache/ (в репозиторий не входит).

import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const MODEL_URL = 'https://huggingface.co/lororo/lororo-crh-voices/resolve/main/crh_sevil.onnx';
const modelPath = path.resolve(
  argValue('--model') ?? process.env.PIPER_MODEL ?? path.join(root, '.cache', 'crh_sevil.onnx'),
);
const python = argValue('--python') ?? process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3');
const outDir = path.join(root, 'public', 'audio');

async function download(url, dest) {
  console.log(`Скачивание ${url} → ${dest}`);
  await mkdir(path.dirname(dest), { recursive: true });
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Не удалось скачать ${url}: ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
}

async function ensureModel() {
  if (existsSync(modelPath)) return;
  await download(MODEL_URL, modelPath);
  await download(`${MODEL_URL}.json`, `${modelPath}.json`);
}

const server = await createServer({
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const data = await server.ssrLoadModule('/src/data/index.ts');
  const speech = await server.ssrLoadModule('/src/lib/speech.ts');
  const { speechTextKey, piperSpeechText, VOICE_SAMPLE_LAT } = speech;

  const texts = new Map();
  const add = (lat, required) => {
    if (typeof lat !== 'string') return;
    const raw = lat.trim();
    if (!raw) return;
    const normalized = speech.normalizeSpeechText(raw);
    if (!normalized) return;
    const prev = texts.get(normalized);
    if (prev) {
      if (required) prev.required = true;
      return;
    }
    texts.set(normalized, { raw, required });
  };

  for (const w of data.WORDS) {
    add(w.lat, true);
    if (w.example) add(w.example.lat, true);
  }
  for (const list of Object.values(data.PHRASES)) for (const p of list) add(p.lat, true);
  for (const d of data.DIALOGUES) for (const l of d.lines) add(l.lat, true);
  for (const r of data.READINGS) for (const p of r.paragraphs) add(p.lat, true);
  for (const g of data.GRAMMAR) for (const s of g.sections) for (const ex of s.examples ?? []) add(ex.lat, true);
  for (const l of data.ALPHABET) if (l.example) add(l.example.lat, true);
  add(VOICE_SAMPLE_LAT, true);

  const jobs = [];
  const keys = new Map();
  for (const [normalized, info] of texts) {
    const key = speechTextKey(normalized);
    if (keys.has(key)) {
      const other = keys.get(key);
      if (other !== normalized) {
        throw new Error(`Коллизия хеша записи: «${other}» и «${normalized}» → ${key}. Увеличьте длину хеша.`);
      }
    }
    keys.set(key, normalized);
    jobs.push({ key, text: piperSpeechText(normalized), raw: info.raw });
  }

  console.log(`Уникальных текстов: ${jobs.length}. Модель: ${modelPath}`);
  await ensureModel();
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  const tmp = await mkdtemp(path.join(os.tmpdir(), 'tildash-audio-'));
  const jobsPath = path.join(tmp, 'jobs.json');
  await writeFile(jobsPath, JSON.stringify(jobs.map(({ key, text }) => ({ key, text }))), 'utf8');
  try {
    const res = spawnSync(python, [path.join(root, 'scripts', 'piper_batch.py'), modelPath, jobsPath, outDir], {
      stdio: 'inherit',
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
    });
    if (res.error) throw res.error;
    if (res.status !== 0) throw new Error(`piper_batch.py завершился с кодом ${res.status}`);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }

  const files = await readdir(outDir);
  const expected = new Set(jobs.map((j) => `${j.key}.mp3`));
  const missing = [...expected].filter((f) => !files.includes(f));
  const extra = files.filter((f) => !expected.has(f));
  let total = 0;
  for (const f of files) {
    total += statSync(path.join(outDir, f)).size;
  }
  console.log(
    `Готово: ${files.length} файлов, ${(total / 1024 / 1024).toFixed(2)} МБ; пропущено ${missing.length}, лишних ${extra.length}.`,
  );
  if (missing.length || extra.length) process.exitCode = 1;
} finally {
  await server.close();
}
