import { WebSocketServer } from "ws";
import { pipeline } from "stream/promises";
import fs from "fs";
import csv from "csv-parser";
import { createBatchTransform } from "../streams/batchTransform.js";
import { createSkipTransform } from "../streams/skipTransform.js";
import { createMetrics } from "../lib/metrics.js";
import { CSV_PATH, HIGH_WATER_MARK } from "../config.js";
import { Transform } from "stream";

function wsNdjsonWritable(ws, session) {
  return new Transform({
    objectMode: true,
    transform(chunk, _enc, cb) {
      if (session.cancelled) return cb();
      if (chunk.type === "data") {
        session.lastIndex = chunk.currentIndex;
      }
      if (!session.paused) {
        ws.send(JSON.stringify(chunk));
      }
      cb();
    },
    flush(cb) {
      if (!session.cancelled) {
        ws.send(JSON.stringify({ type: "end" }));
      }
      cb();
    },
  });
}

export function attachWebSocketServer(server, clients) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (ws) => {
    const session = {
      clientId: Date.now().toString(),
      lastIndex: 0,
      paused: false,
      cancelled: false,
      fileStream: null,
      pipelinePromise: null,
    };

    clients.set(session.clientId, session);

    ws.send(
      JSON.stringify({ type: "clientId", clientId: session.clientId }),
    );

    ws.on("message", async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        ws.send(JSON.stringify({ type: "error", message: "JSON inválido" }));
        return;
      }

      const { action, startFrom = 0 } = msg;

      if (action === "pause") {
        session.paused = true;
        session.fileStream?.pause();
        ws.send(
          JSON.stringify({
            type: "paused",
            lastIndex: session.lastIndex,
          }),
        );
        return;
      }

      if (action === "resume") {
        session.paused = false;
        session.fileStream?.resume();
        ws.send(
          JSON.stringify({
            type: "resumed",
            lastIndex: session.lastIndex,
          }),
        );
        return;
      }

      if (action === "cancel") {
        session.cancelled = true;
        session.fileStream?.destroy();
        clients.delete(session.clientId);
        ws.send(JSON.stringify({ type: "cancelled" }));
        return;
      }

      if (action === "start") {
        if (session.fileStream) {
          session.fileStream.destroy();
        }

        session.cancelled = false;
        session.paused = false;
        const metrics = createMetrics();
        const fileStream = fs.createReadStream(CSV_PATH, {
          highWaterMark: HIGH_WATER_MARK,
        });
        session.fileStream = fileStream;

        const streams = [
          fileStream,
          csv(),
          ...(startFrom > 0
            ? [createSkipTransform(startFrom, metrics)]
            : []),
          createBatchTransform(metrics),
          wsNdjsonWritable(ws, session),
        ];

        ws.send(
          JSON.stringify({
            type: "started",
            startFrom,
            clientId: session.clientId,
          }),
        );

        session.pipelinePromise = pipeline(...streams).catch((err) => {
          if (!session.cancelled) {
            ws.send(
              JSON.stringify({ type: "error", message: err.message }),
            );
          }
        });

        session.pipelinePromise.finally(() => {
          ws.send(
            JSON.stringify({
              type: "metrics",
              ...metrics.snapshot(),
              final: true,
            }),
          );
        });

        return;
      }

      ws.send(
        JSON.stringify({
          type: "error",
          message: "Ação desconhecida. Use: start, pause, resume, cancel",
        }),
      );
    });

    ws.on("close", () => {
      session.cancelled = true;
      session.fileStream?.destroy();
      clients.delete(session.clientId);
    });
  });

  return wss;
}
