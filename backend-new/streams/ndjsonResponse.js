import { Writable } from "stream";

export function createNdjsonWritable(res, options = {}) {
  const { onClientId, getUpstream } = options;

  const writable = new Writable({
    objectMode: true,
    write(chunk, _enc, cb) {
      const line = JSON.stringify(chunk) + "\n";
      const ok = res.write(line);

      if (!ok) {
        const source = getUpstream?.() ?? writable._upstream;
        source?.pause?.();
        res.once("drain", () => {
          source?.resume?.();
          cb();
        });
      } else {
        cb();
      }
    },
    final(cb) {
      if (!res.writableEnded) {
        res.write(JSON.stringify({ type: "end" }) + "\n");
        res.end();
      }
      cb();
    },
  });

  writable.setUpstream = (stream) => {
    writable._upstream = stream;
  };

  if (onClientId) {
    res.write(JSON.stringify({ type: "clientId", clientId: onClientId }) + "\n");
  }

  return writable;
}
