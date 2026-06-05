import fs from "fs/promises";
import { INDEX_PATH } from "../config.js";

let cachedIndex = null;

export async function loadIndex() {
  if (cachedIndex) return cachedIndex;
  const raw = await fs.readFile(INDEX_PATH, "utf8");
  cachedIndex = JSON.parse(raw);
  return cachedIndex;
}

export function getByteOffset(index, rowIndex) {
  const key = String(rowIndex);
  if (!(key in index)) {
    throw new Error(`Índice não encontrado para linha ${rowIndex}. Rode npm run build-index.`);
  }
  return index[key];
}

export function indexExists() {
  return fs
    .access(INDEX_PATH)
    .then(() => true)
    .catch(() => false);
}
