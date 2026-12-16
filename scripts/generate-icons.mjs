// Генерация PNG-иконок приложения из оригинального SVG-знака «тюльпан».
// Запуск: npm run icons (использует sharp из devDependencies).
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iconsDir = path.join(root, 'public', 'icons');
await mkdir(iconsDir, { recursive: true });

const CORAL = '#F2545B';
const CREAM = '#FFF7EC';

/** Тюльпан в координатах 512×512 (тот же знак, что и в интерфейсе). */
const TULIP = `
  <path d="M256 288 V416" stroke="${CREAM}" stroke-width="35.2" stroke-linecap="round" fill="none"/>
  <path d="M256 408 c-44.8 0 -76.8 -22.4 -92.8 -54.4 c41.6 0 73.6 16 92.8 54.4 Z" fill="${CREAM}"/>
  <path d="M256 408 c44.8 0 76.8 -22.4 92.8 -54.4 c-41.6 0 -73.6 16 -92.8 54.4 Z" fill="${CREAM}" opacity="0.85"/>
  <path d="M256 288 C 168 281.6 128 216 137.6 115.2 C 169.6 140.8 201.6 153.6 224 156.8 C 227.2 121.6 238.4 96 256 73.6 C 274.6 96 284.8 121.6 288 156.8 C 310.4 153.6 342.4 140.8 374.4 115.2 C 384 216 344 281.6 256 288 Z" fill="${CREAM}"/>
`;

/** rx — скругление фона; scale — масштаб тюльпана относительно центра. */
function iconSvg({ rx = 112, scale = 1 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="${rx}" fill="${CORAL}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${TULIP}</g>
</svg>
`;
}

/** Векторная favicon: скруглённый квадрат с тюльпаном. */
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <rect x="1" y="1" width="30" height="30" rx="9" fill="${CORAL}"/>
  <path d="M16 18v8" stroke="${CREAM}" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M16 25.5c-2.8 0-4.8-1.4-5.8-3.4 2.6 0 4.6 1 5.8 3.4Z" fill="${CREAM}"/>
  <path d="M16 25.5c2.8 0 4.8-1.4 5.8-3.4-2.6 0-4.6 1-5.8 3.4Z" fill="${CREAM}" opacity="0.85"/>
  <path d="M16 18 C 10.5 17.6 8 13.5 8.6 7.2 C 10.6 8.8 12.6 9.6 14 9.8 C 14.2 7.6 14.9 6 16 4.6 C 17.1 6 17.8 7.6 18 9.8 C 19.4 9.6 21.4 8.8 23.4 7.2 C 24 13.5 21.5 17.6 16 18 Z" fill="${CREAM}"/>
</svg>
`;

const targets = [
  { file: 'favicon.svg', svg: faviconSvg, raw: true },
  { file: 'favicon-32.png', svg: iconSvg({ rx: 112, scale: 1 }), size: 32 },
  { file: 'icon-192.png', svg: iconSvg({ rx: 104, scale: 1 }), size: 192 },
  { file: 'icon-512.png', svg: iconSvg({ rx: 112, scale: 1 }), size: 512 },
  // Maskable: фон во весь квадрат, тюльпан внутри безопасной зоны (80%).
  { file: 'icon-maskable-512.png', svg: iconSvg({ rx: 0, scale: 0.74 }), size: 512 },
  // Apple touch icon: без прозрачных углов, систему сама скругляет.
  { file: 'apple-touch-icon.png', svg: iconSvg({ rx: 0, scale: 0.86 }), size: 180 },
];

for (const target of targets) {
  const outPath = path.join(iconsDir, target.file);
  if (target.raw) {
    await writeFile(outPath, target.svg, 'utf8');
  } else {
    await sharp(Buffer.from(target.svg)).resize(target.size, target.size).png({ compressionLevel: 9 }).toFile(outPath);
  }
  console.log('icon:', target.file);
}

console.log('Готово. Иконки лежат в public/icons.');
