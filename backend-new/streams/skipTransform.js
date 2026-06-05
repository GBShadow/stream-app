import { Transform } from "stream";

export function createSkipTransform(startFrom, metrics) {
  let skipped = 0;

  if (startFrom > 0) {
    metrics.startSkip();
  }

  return new Transform({
    objectMode: true,
    transform(row, _enc, cb) {
      if (skipped < startFrom) {
        skipped++;
        if (skipped === startFrom) {
          metrics.endSkip();
        }
        return cb();
      }
      cb(null, row);
    },
  });
}
