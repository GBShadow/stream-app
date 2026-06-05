import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const PORT = 3001;
export const BATCH_SIZE = 10;
/** highWaterMark do fs.createReadStream — experimente 16*1024 vs 64*1024 */
export const HIGH_WATER_MARK = 64 * 1024;
export const CSV_PATH = path.resolve(__dirname, "../backend/data.csv");
export const INDEX_PATH = path.resolve(__dirname, "csvIndex.json");
export const CHECKPOINT_PATH = path.resolve(__dirname, "checkpoints.json");
