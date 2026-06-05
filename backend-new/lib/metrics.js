export function createMetrics() {
  const startedAt = Date.now();
  let rowsProcessed = 0;
  let bytesWritten = 0;
  let skipStartedAt = null;
  let skipMs = 0;

  return {
    startSkip() {
      skipStartedAt = Date.now();
    },
    endSkip() {
      if (skipStartedAt !== null) {
        skipMs = Date.now() - skipStartedAt;
        skipStartedAt = null;
      }
    },
    addRows(count) {
      rowsProcessed += count;
    },
    addBytes(count) {
      bytesWritten += count;
    },
    snapshot() {
      const elapsedSec = Math.max((Date.now() - startedAt) / 1000, 0.001);
      return {
        rowsProcessed,
        bytesWritten,
        linesPerSec: Math.round(rowsProcessed / elapsedSec),
        skipMs,
        elapsedMs: Date.now() - startedAt,
      };
    },
  };
}
