import { API_BASE } from "./config.js";
import { renderItem } from "./utils.js";

function createNdjsonParserStream() {
  let buffer = "";

  return new TransformStream({
    transform(chunk, controller) {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.trim()) continue;
        controller.enqueue(JSON.parse(line));
      }
    },
    flush(controller) {
      if (buffer.trim()) {
        controller.enqueue(JSON.parse(buffer));
      }
    },
  });
}

const list = document.getElementById("list");
const statusEl = document.getElementById("status");
const logEl = document.getElementById("log");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");

let abortController = null;
let objectStream = null;

startBtn.addEventListener("click", async () => {
  list.innerHTML = "";
  abortController = new AbortController();

  const response = await fetch(`${API_BASE}/stream/ndjson`, {
    signal: abortController.signal,
  });

  objectStream = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(createNdjsonParserStream());

  statusEl.textContent = "Lendo objetos via TransformStream...";

  for await (const parsed of objectStream) {
    if (parsed.type === "data") {
      for (const item of parsed.items) {
        const li = document.createElement("li");
        li.innerHTML = renderItem(item);
        list.appendChild(li);
      }
      statusEl.textContent = `Objetos até ${parsed.currentIndex}`;
    } else {
      logEl.textContent = JSON.stringify(parsed, null, 2);
    }

    if (list.children.length > 200) break;
  }

  statusEl.textContent = "Parou após 200 itens (demo) ou fim do stream";
});

pauseBtn.addEventListener("click", () => {
  abortController?.abort();
  statusEl.textContent = "Abortado";
});
