import { Transform } from "stream";

export function createSessionTracker(session) {
  return new Transform({
    objectMode: true,
    transform(chunk, _enc, cb) {
      if (chunk.type === "data") {
        session.lastIndex = chunk.currentIndex;
      }
      cb(null, chunk);
    },
  });
}
