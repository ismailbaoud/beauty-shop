export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

const MIMES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const;

export type PhotoExtension = keyof typeof MIMES;

const startsWith = (bytes: Uint8Array, signature: readonly number[], at = 0): boolean =>
  signature.every((byte, index) => bytes[at + index] === byte);

/** Looks at the first bytes, because a file's name and stated type can lie. */
export function detectPhotoType(bytes: Uint8Array): PhotoExtension | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'jpg';
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8))
    return 'webp';
  return null;
}

/** What a stored photo is, or null when no upload could have this name. */
export function photoMime(key: string): string | null {
  const extension = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(key)?.[1];
  return extension ? MIMES[extension as PhotoExtension] : null;
}
