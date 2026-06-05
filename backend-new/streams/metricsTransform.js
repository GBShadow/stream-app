import { Transform } from "stream";

export function createMetricsEmitter(metrics) {
  return new Transform({
    objectMode: true,
    transform(chunk, _enc, cb) {
      this.push(chunk);
      if (chunk.type === "data") {
        this.push({ type: "metrics", ...metrics.snapshot() });
      }
      cb();
    },
  });
}
