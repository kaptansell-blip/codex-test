/**
 * Kıyafet fotoğrafları: düzeltme (FASHN packshot, bilgisayardaki ara sunucu üzerinden)
 * ve kalıcı kayıt. Kamera ya da galeriden gelen dosyalar geçici klasördedir ve iOS
 * bunları silebilir; bu yüzden her fotoğraf uygulamanın kendi klasörüne kopyalanır.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import { runServerJob } from '@/lib/server-job';

/** Fotoğraf düzeltme başına harcanan FASHN kredisi */
export const CLEAN_CREDITS = 2;

export async function cleanGarmentPhoto(uri: string): Promise<string> {
  const small = await manipulateAsync(uri, [{ resize: { width: 1024 } }], { base64: true, compress: 0.85, format: SaveFormat.JPEG });
  const { image } = await runServerJob<{ image: string }>('/api/packshot', { image: `data:image/jpeg;base64,${small.base64}` }, 150);
  if (!image) throw new Error('Fotoğraf düzeltilemedi.');
  return image;
}

/** Fotoğrafı (dosya yolu ya da data URI) uygulamanın kalıcı klasörüne yazar, yeni yolu döndürür. */
export async function persistPhoto(source: string, folder = 'photos'): Promise<string> {
  const dir = new Directory(Paths.document, folder);
  if (!dir.exists) dir.create({ intermediates: true });
  const file = new File(dir, `${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`);
  if (source.startsWith('data:')) {
    await file.write(source.slice(source.indexOf(',') + 1), { encoding: 'base64' });
  } else {
    await new File(source).copy(file);
  }
  return file.uri;
}

/** Kalıcı klasördeki bir fotoğrafı siler (yoksa sessizce geçer). */
export function deletePhoto(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {}
}
