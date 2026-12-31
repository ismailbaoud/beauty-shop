const LONGEST_SIDE = 1200;
const QUALITY = 0.82;

/** Turns a phone photo of many megabytes into one that loads fast for customers. */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  // An <img> turns the photo the right way up in every browser, iPhones included.
  const image = new Image();
  image.src = URL.createObjectURL(file);
  await image.decode().catch(() => {
    throw new Error('This photo could not be read. Save it as a JPEG and try again.');
  });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot prepare photos. Try another browser.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(image.src);

  const encode = (type: string): Promise<Blob | null> =>
    new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
  // Safari cannot write WebP and quietly returns a heavy PNG instead.
  const webp = await encode('image/webp');
  const result = webp?.type === 'image/webp' ? webp : await encode('image/jpeg');
  if (!result) throw new Error('This photo could not be prepared. Try another one.');
  return result;
}
