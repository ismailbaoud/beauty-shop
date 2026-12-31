import { describe, expect, it } from 'vitest';
import { detectPhotoType, photoMime } from '../../src/lib/photo-type';

const text = (value: string): Uint8Array => new TextEncoder().encode(value);

describe('detectPhotoType', () => {
  it('knows real photos by their first bytes', () => {
    expect(detectPhotoType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpg');
    expect(detectPhotoType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('png');
    expect(detectPhotoType(text('RIFF\0\0\0\0WEBPVP8 '))).toBe('webp');
  });

  it.each(['', '<svg onload="alert(1)">', '<html>', 'RIFF\0\0\0\0WAVE'])('refuses %j', (value) => {
    expect(detectPhotoType(text(value))).toBeNull();
  });
});

describe('photoMime', () => {
  const id = '3f0c1f0e-8a55-4c0e-9d0b-0f6f5a3f2b11';

  it('reads the type from an uploaded photo\'s name', () => {
    expect(photoMime(`${id}.jpg`)).toBe('image/jpeg');
    expect(photoMime(`${id}.png`)).toBe('image/png');
    expect(photoMime(`${id}.webp`)).toBe('image/webp');
  });

  it.each(['', 'photo.jpg', `${id}.svg`, `${id}.jpg.html`, id, `${'a'.repeat(600)}.jpg`])('refuses %j', (key) => {
    expect(photoMime(key)).toBeNull();
  });
});
