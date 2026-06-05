import { pipeline } from "stream/promises";
import fs from "fs";
import csv from "csv-parser";
import { createNdjsonWritable } from "../streams/ndjsonResponse.js";
import { createBatchTransform } from "../streams/batchTransform.js";
import { createSessionTracker } from "../streams/trackSession.js";
import { createMetricsEmitter } from "../streams/metricsTransform.js";
import { createMetrics } from "../lib/metrics.js";
import { CSV_PATH, HIGH_WATER_MARK } from "../config.js";
import { loadIndex, getByteOffset, indexExists } from "../lib/csvIndex.js";
import { saveCheckpoint } from "../lib/checkpoint.js";

export function registerStreamNdjsonByte(app, clients) {
  app.get("/stream/ndjson-byte", async (req, res) => {
    const startFrom = Number(req.query.startFrom || 0);
    const clientId = Date.now().toString();

    if (!(await indexExists())) {
      res.status(400).json({
        error: "csvIndex.json não encontrado. Execute: npm run build-index",
      });
      return;
    }

    res.setHeader("Content-Type", "application/x-ndjson");
    res.setHeader("Transfer-Encoding", "chunked");

    const session = { clientId, lastIndex: startFrom, resumeMode: "byte" };
    clients.set(clientId, session);

    const index = await loadIndex();
    let startByte = 0;
    let discardFirstRow = false;

    if (startFrom > 0) {
      startByte = getByteOffset(index, startFrom);
      discardFirstRow = false;
    }

    const metrics = createMetrics();
    metrics.startSkip();
    metrics.endSkip();

    const writable = createNdjsonWritable(res, { onClientId: clientId });
    const fileStream = fs.createReadStream(CSV_PATH, {
      start: startByte,
      highWaterMark: HIGH_WATER_MARK,
    });

    writable.setUpstream(fileStream);

    req.on("close", async () => {
      fileStream.destroy();
      await saveCheckpoint(clientId, session.lastIndex);
      clients.delete(clientId);
    });

    const streams = [
      fileStream,
      csv(),
      createBatchTransform(metrics),
      createMetricsEmitter(metrics),
      createSessionTracker(session),
      writable,
    ];

    try {
      await pipeline(...streams);
      if (!res.writableEnded) {
        res.write(
          JSON.stringify({
            type: "metrics",
            ...metrics.snapshot(),
            final: true,
            resumeMode: "byte",
          }) + "\n",
        );
      }
    } catch (err) {
      if (!res.writableEnded) {
        res.write(
          JSON.stringify({ type: "error", message: err.message }) + "\n",
        );
        res.end();
      }
    }
  });
}
