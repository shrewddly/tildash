import { describe, expect, it, vi } from 'vitest';
import { AVATAR_TYPES, MAX_AVATAR_FILE_BYTES, imageFileToAvatar } from './avatar';

function fakeFile(type: string, size: number): File {
  const file = new File([new Uint8Array(4)], 'photo', { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('avatar: подготовка фотографии профиля', () => {
  it('поддерживаются JPG, PNG и WebP', () => {
    expect(AVATAR_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    expect(MAX_AVATAR_FILE_BYTES).toBe(8 * 1024 * 1024);
  });

  it('отклоняет неподходящий тип файла и слишком большой файл', async () => {
    await expect(imageFileToAvatar(fakeFile('image/gif', 1024))).rejects.toThrow(/JPG, PNG или WebP/);
    await expect(imageFileToAvatar(fakeFile('text/plain', 1024))).rejects.toThrow(/JPG, PNG или WebP/);
    await expect(imageFileToAvatar(fakeFile('image/jpeg', MAX_AVATAR_FILE_BYTES + 1))).rejects.toThrow(/8 МБ/);
  });

  it('без FileReader не падает молча, а сообщает об ошибке', async () => {
    const original = globalThis.FileReader;
    // @ts-expect-error намеренно убираем FileReader для проверки обработки ошибки
    globalThis.FileReader = undefined;
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await expect(imageFileToAvatar(fakeFile('image/png', 1024))).rejects.toThrow();
    } finally {
      globalThis.FileReader = original;
      spy.mockRestore();
    }
  });
});
