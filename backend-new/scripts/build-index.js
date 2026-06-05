import fs from "fs";
import readline from "readline";
import { CSV_PATH, INDEX_PATH } from "../config.js";

console.log("Gerando índice linha → byte offset...");
console.log("CSV:", CSV_PATH);

const index = {};
let offset = 0;
let lineNumber = 0;
let dataRowIndex = 0;

const stream = fs.createReadStream(CSV_PATH);
const rl = readline.createInterface({ input: stream });

for await (const line of rl) {
  const lineStart = offset;
  offset += Buffer.byteLength(line, "utf8") + 1;

  if (lineNumber === 0) {
    lineNumber++;
    continue;
  }

  index[String(dataRowIndex)] = lineStart;
  dataRowIndex++;

  if (dataRowIndex % 100000 === 0) {
    console.log(`  ${dataRowIndex} linhas indexadas...`);
  }

  lineNumber++;
}

fs.writeFileSync(INDEX_PATH, JSON.stringify(index));
console.log(`Índice salvo em ${INDEX_PATH} (${dataRowIndex} entradas)`);
