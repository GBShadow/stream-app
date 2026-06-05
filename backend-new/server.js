import express from "express";
import cors from "cors";
import http from "http";
import { PORT } from "./config.js";
import { registerStreamNdjson } from "./routes/streamNdjson.js";
import { registerStreamNdjsonByte } from "./routes/streamNdjsonByte.js";
import { registerStreamSse } from "./routes/streamSse.js";
import { registerStreamGzip } from "./routes/streamGzip.js";
import { registerStreamControl } from "./routes/streamControl.js";
import { attachWebSocketServer } from "./websocket/streamServer.js";
import { indexExists } from "./lib/csvIndex.js";

const app = express();
const clients = new Map();

app.use(cors());
app.use(express.json());

app.get("/health", async (_req, res) => {
  res.json({
    ok: true,
    port: PORT,
    indexReady: await indexExists(),
    routes: [
      "GET /stream/ndjson?startFrom=N",
      "GET /stream/ndjson-byte?startFrom=N",
      "GET /stream/sse?startFrom=N",
      "GET /stream/gzip?startFrom=N",
      "GET /stream/session",
      "POST /control/:clientId/pause|resume",
      "WS /ws",
    ],
  });
});

registerStreamNdjson(app, clients);
registerStreamNdjsonByte(app, clients);
registerStreamSse(app);
registerStreamGzip(app);
registerStreamControl(app, clients);

const server = http.createServer(app);
attachWebSocketServer(server, clients);

server.listen(PORT, () => {
  console.log(`backend-new rodando em http://localhost:${PORT}`);
  console.log(`WebSocket: ws://localhost:${PORT}/ws`);
});
