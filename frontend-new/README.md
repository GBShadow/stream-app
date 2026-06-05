# frontend-new — demos de streams no browser

Páginas HTML separadas; sirva com qualquer servidor estático:

```bash
npx serve frontend-new -p 8080
# ou: python3 -m http.server 8080 --directory frontend-new
```

Abra http://localhost:8080/index.html (hub).

**Backend:** http://localhost:3001 (`cd backend-new && npm run dev`)

## Páginas

| Página | Técnica | Backend |
|--------|---------|---------|
| [ndjson.html](ndjson.html) | `for await`, AbortController, dedupe, métricas | `/stream/ndjson`, `/stream/ndjson-byte` |
| [sse.html](sse.html) | `EventSource` | `/stream/sse` |
| [websocket.html](websocket.html) | Pause suave (mesma conexão) | `WS /ws` |
| [session-control.html](session-control.html) | Pause suave HTTP | `/stream/session` + `POST /control/...` |
| [virtual-list.html](virtual-list.html) | Lista virtual (DOM mínimo) | `/stream/ndjson` |
| [readable-stream.html](readable-stream.html) | `TextDecoderStream` + `TransformStream` | `/stream/ndjson` |

## O que cada demo ensina

- **ndjson** — pause **dura** (abort + nova requisição); compare retomada **skip** vs **byte** nas métricas (`skipMs`)
- **sse** — protocolo push unidirecional; retomada com `startFrom` na URL
- **websocket / session** — pause **suave** sem reler o arquivo
- **virtual-list** — stream pode ser enorme; UI só renderiza janela visível
- **readable-stream** — Web Streams API no cliente

## Gzip

A rota `/stream/gzip` está no backend; o browser descomprime automaticamente em `fetch`. Para testar, use DevTools → Network e compare tamanho transferido vs `/stream/ndjson`.
