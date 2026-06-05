import { pipeline } from "stream/promises";
import fs from "fs";
import csv from "csv-parser";
import { createSseWritable } from "../streams/sseWritable.js";
import { createSkipTransform } from "../streams/skipTransform.js";
import { createBatchTransform } from "../streams/batchTransform.js";
import { createMetrics } from "../lib/metrics.js";
import { CSV_PATH, HIGH_WATER_MARK } from "../config.js";

export function registerStreamSse(app) {
  app.get("/stream/sse", async (req, res) => {
    const startFrom = Number(req.query.startFrom || 0);
    const clientId = Date.now().toString();

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const metrics = createMetrics();
    const writable = createSseWritable(res, metrics, clientId);
    const fileStream = fs.createReadStream(CSV_PATH, {
      highWaterMark: HIGH_WATER_MARK,
    });

    req.on("close", () => fileStream.destroy());

    const streams = [
      fileStream,
      csv(),
      ...(startFrom > 0 ? [createSkipTransform(startFrom, metrics)] : []),
      createBatchTransform(metrics),
      writable,
    ];

    try {
      await pipeline(...streams);
    } catch (err) {
      if (!res.writableEnded) {
        res.write(
          `event: error\ndata: ${JSON.stringify({ message: err.message })}\n\n`,
        );
        res.end();
      }
    }
  });
}
