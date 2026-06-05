import { pipeline } from "stream/promises";
import fs from "fs";
import csv from "csv-parser";
import { createNdjsonWritable } from "../streams/ndjsonResponse.js";
import { createBatchTransform } from "../streams/batchTransform.js";
import { createMetricsEmitter } from "../streams/metricsTransform.js";
import { createSessionTracker } from "../streams/trackSession.js";
import { createMetrics } from "../lib/metrics.js";
import { CSV_PATH, HIGH_WATER_MARK } from "../config.js";

export function registerStreamControl(app, clients) {
  app.get("/stream/session", async (req, res) => {
    const clientId = Date.now().toString();

    res.setHeader("Content-Type", "application/x-ndjson");
    res.setHeader("Transfer-Encoding", "chunked");

    const session = {
      clientId,
      lastIndex: 0,
      paused: false,
      fileStream: null,
    };
    clients.set(clientId, session);

    const metrics = createMetrics();
    const writable = createNdjsonWritable(res, { onClientId: clientId });
    const fileStream = fs.createReadStream(CSV_PATH, {
      highWaterMark: HIGH_WATER_MARK,
    });
    session.fileStream = fileStream;
    writable.setUpstream(fileStream);

    req.on("close", () => {
      fileStream.destroy();
      clients.delete(clientId);
    });

    try {
      await pipeline(
        fileStream,
        csv(),
        createBatchTransform(metrics),
        createMetricsEmitter(metrics),
        createSessionTracker(session),
        writable,
      );
    } catch {
      /* closed */
    }
  });

  app.post("/control/:clientId/pause", (req, res) => {
    const session = clients.get(req.params.clientId);
    if (!session?.fileStream) {
      return res.status(404).json({ error: "Sessão não encontrada" });
    }
    session.paused = true;
    session.fileStream.pause();
    res.json({ ok: true, paused: true, lastIndex: session.lastIndex });
  });

  app.post("/control/:clientId/resume", (req, res) => {
    const session = clients.get(req.params.clientId);
    if (!session?.fileStream) {
      return res.status(404).json({ error: "Sessão não encontrada" });
    }
    session.paused = false;
    session.fileStream.resume();
    res.json({ ok: true, paused: false, lastIndex: session.lastIndex });
  });
}
