import { MAX_AVATAR_LENGTH } from './progress';

/** Допустимые типы файлов для фотографии профиля. */
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
/** Максимальный размер исходного файла — 8 МБ. */
export const MAX_AVATAR_FILE_BYTES = 8 * 1024 * 1024;
const AVATAR_SIZE = 256;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Не удалось открыть изображение'));
    img.src = src;
  });
}

/**
 * Превратить выбранный файл в квадратную фотографию профиля (data URL).
 * Фото обрезается по центру, уменьшается до 256×256 и сжимается так, чтобы
 * поместиться в localStorage (не больше MAX_AVATAR_LENGTH символов).
 */
export async function imageFileToAvatar(file: File): Promise<string> {
  if (!AVATAR_TYPES.includes(file.type as (typeof AVATAR_TYPES)[number])) {
    throw new Error('Подойдёт фотография в формате JPG, PNG или WebP.');
  }
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    throw new Error('Файл слишком большой — выберите изображение до 8 МБ.');
  }
  const source = await readAsDataUrl(file);
  const img = await loadImage(source);
  const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  if (!side) throw new Error('Не удалось определить размер изображения.');

  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Браузер не поддерживает обработку изображений.');
  const sx = ((img.naturalWidth || img.width) - side) / 2;
  const sy = ((img.naturalHeight || img.height) - side) / 2;
  ctx.fillStyle = '#fff7ec';
  ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

  for (const quality of [0.84, 0.74, 0.64, 0.54, 0.44]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.startsWith('data:image/') && dataUrl.length <= MAX_AVATAR_LENGTH) return dataUrl;
  }
  throw new Error('Не удалось подготовить фотографию. Попробуйте другое изображение.');
}
