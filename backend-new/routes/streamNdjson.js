import { pipeline } from "stream/promises";
import fs from "fs";
import csv from "csv-parser";
import { createNdjsonWritable } from "../streams/ndjsonResponse.js";
import { createSkipTransform } from "../streams/skipTransform.js";
import { createBatchTransform } from "../streams/batchTransform.js";
import { createMetricsEmitter } from "../streams/metricsTransform.js";
import { createSessionTracker } from "../streams/trackSession.js";
import { createMetrics } from "../lib/metrics.js";
import { saveCheckpoint } from "../lib/checkpoint.js";
import { CSV_PATH, HIGH_WATER_MARK } from "../config.js";

export function registerStreamNdjson(app, clients) {
  app.get("/stream/ndjson", async (req, res) => {
    const startFrom = Number(req.query.startFrom || 0);
    const clientId = Date.now().toString();

    res.setHeader("Content-Type", "application/x-ndjson");
    res.setHeader("Transfer-Encoding", "chunked");
    res.setHeader("Cache-Control", "no-cache");

    const session = { clientId, lastIndex: startFrom, paused: false };
    clients.set(clientId, session);

    const metrics = createMetrics();
    const writable = createNdjsonWritable(res, { onClientId: clientId });
    const fileStream = fs.createReadStream(CSV_PATH, {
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
      ...(startFrom > 0 ? [createSkipTransform(startFrom, metrics)] : []),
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
            resumeMode: "skip",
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
