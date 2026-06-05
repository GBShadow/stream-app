# backend-new — laboratório de streams

Servidor Express na porta **3001** com várias técnicas de streaming CSV → JSON.

## Pré-requisitos

```bash
# CSV grande (1M linhas) no backend original
cd ../backend && npm run generate
```

## Instalação e execução

```bash
cd backend-new
npm install
npm run build-index   # gera csvIndex.json (necessário para byte-resume)
npm run dev
```

Health check: http://localhost:3001/health

## Rotas

| Rota | Descrição |
|------|-----------|
| `GET /stream/ndjson?startFrom=N` | NDJSON, pipeline, skip Transform, checkpoint, métricas |
| `GET /stream/ndjson-byte?startFrom=N` | Retomada por byte offset (índice pré-calculado) |
| `GET /stream/sse?startFrom=N` | Server-Sent Events |
| `GET /stream/gzip?startFrom=N` | NDJSON comprimido com gzip |
| `GET /stream/session` | Conexão longa; pause suave via POST |
| `POST /control/:clientId/pause` | Pausa `readStream.pause()` |
| `POST /control/:clientId/resume` | Retoma `readStream.resume()` |
| `WS /ws` | WebSocket: `{ action: start\|pause\|resume\|cancel }` |

## Estrutura

- `streams/` — `skipTransform`, `batchTransform`, `ndjsonResponse` (backpressure), `metricsTransform`
- `lib/` — métricas, checkpoint (`checkpoints.json`), índice CSV (`csvIndex.json`)
- `routes/` — handlers HTTP
- `websocket/` — pause suave bidirecional

## Config (`config.js`)

- `HIGH_WATER_MARK` — tamanho do buffer de leitura (experimente 16KB vs 64KB)
- `BATCH_SIZE` — linhas por chunk (padrão 10)
- `CSV_PATH` — aponta para `../backend/data.csv`

## Páginas frontend correspondentes

Ver [../frontend-new/README.md](../frontend-new/README.md).
