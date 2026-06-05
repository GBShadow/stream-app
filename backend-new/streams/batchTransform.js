import { Transform } from "stream";
import { BATCH_SIZE } from "../config.js";

export function createBatchTransform(metrics) {
  let batch = [];
  let currentIndex = 0;

  return new Transform({
    objectMode: true,
    transform(row, _enc, cb) {
      batch.push(row);
      currentIndex++;
      metrics.addRows(1);

      if (batch.length >= BATCH_SIZE) {
        const payload = {
          type: "data",
          currentIndex,
          items: batch,
        };
        batch = [];
        cb(null, payload);
      } else {
        cb();
      }
    },
    flush(cb) {
      if (batch.length > 0) {
        cb(null, {
          type: "data",
          currentIndex,
          items: batch,
        });
      } else {
        cb();
      }
    },
  });
}
