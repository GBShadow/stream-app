import { Writable } from "stream";

export function createSseWritable(res, metrics, clientId) {
  if (clientId) {
    const init = `event: clientId\ndata: ${JSON.stringify({ clientId })}\n\n`;
    res.write(init);
    metrics.addBytes(Buffer.byteLength(init, "utf8"));
  }

  return new Writable({
    objectMode: true,
    write(chunk, _enc, cb) {
      const id = chunk.currentIndex ?? chunk.clientId ?? "";
      const line = `id: ${id}\nevent: ${chunk.type}\ndata: ${JSON.stringify(chunk)}\n\n`;
      const ok = res.write(line);
      metrics.addBytes(Buffer.byteLength(line, "utf8"));

      if (!ok) {
        res.once("drain", cb);
      } else {
        cb();
      }
    },
    final(cb) {
      const line = `event: end\ndata: ${JSON.stringify({ type: "end" })}\n\n`;
      res.write(line);
      res.end();
      cb();
    },
  });
}
