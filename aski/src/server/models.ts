/// <reference types="node" />
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';

export const MODEL_IDS = ['kadin-ince', 'kadin-orta', 'kadin-dolgun', 'erkek-ince', 'erkek-orta', 'erkek-iri'];

const file = (name: string) => path.join(process.cwd(), 'assets', 'models', `${name}.jpg`);

/** Kullanıcıya gösterilen normal manken fotoğrafı. */
export function readModel(modelId: string) {
  return readFile(file(modelId));
}

/**
 * Kıyafetlerin giydirildiği manken: varsa yeşil kıyafetli hâli (birleştirmede kıyafet sınırı
 * kolay ve temiz bulunur), yoksa normal hâli.
 */
export async function readTryOnBase(modelId: string) {
  try {
    await access(file(`${modelId}-yesil`));
    return readFile(file(`${modelId}-yesil`));
  } catch {
    return readModel(modelId);
  }
}
