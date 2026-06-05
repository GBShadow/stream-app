import { pipeline } from "stream/promises";
import fs from "fs";
import csv from "csv-parser";
import zlib from "zlib";
import { Transform } from "stream";
import { createSkipTransform } from "../streams/skipTransform.js";
import { createBatchTransform } from "../streams/batchTransform.js";
import { createMetrics } from "../lib/metrics.js";
import { CSV_PATH, HIGH_WATER_MARK } from "../config.js";

function ndjsonLineTransform() {
  return new Transform({
    objectMode: true,
    transform(chunk, _enc, cb) {
      cb(null, JSON.stringify(chunk) + "\n");
    },
  });
}

export function registerStreamGzip(app) {
  app.get("/stream/gzip", async (req, res) => {
    const startFrom = Number(req.query.startFrom || 0);
    const clientId = Date.now().toString();

    res.setHeader("Content-Type", "application/x-ndjson");
    res.setHeader("Content-Encoding", "gzip");
    res.setHeader("Transfer-Encoding", "chunked");

    const metrics = createMetrics();
    const gzip = zlib.createGzip();
    const fileStream = fs.createReadStream(CSV_PATH, {
      highWaterMark: HIGH_WATER_MARK,
    });

    res.write(JSON.stringify({ type: "clientId", clientId }) + "\n");

    req.on("close", () => {
      fileStream.destroy();
      gzip.destroy();
    });

    const headerTransform = new Transform({
      objectMode: true,
      transform(chunk, _enc, cb) {
        cb(null, chunk);
      },
      flush(cb) {
        cb(null, { type: "end" });
      },
    });

    const streams = [
      fileStream,
      csv(),
      ...(startFrom > 0 ? [createSkipTransform(startFrom, metrics)] : []),
      createBatchTransform(metrics),
      headerTransform,
      ndjsonLineTransform(),
      gzip,
      res,
    ];

    try {
      await pipeline(...streams);
    } catch (err) {
      if (!res.writableEnded) res.end();
    }
  });
}
