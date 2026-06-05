import fs from "fs/promises";
import { CHECKPOINT_PATH } from "../config.js";

async function readAll() {
  try {
    const raw = await fs.readFile(CHECKPOINT_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export async function saveCheckpoint(clientId, currentIndex) {
  const all = await readAll();
  all[clientId] = { currentIndex, updatedAt: new Date().toISOString() };
  await fs.writeFile(CHECKPOINT_PATH, JSON.stringify(all, null, 2));
}

export async function getCheckpoint(clientId) {
  const all = await readAll();
  return all[clientId] ?? null;
}
