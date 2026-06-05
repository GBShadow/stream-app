import { API_BASE } from "./config.js";
import { readChunks, parseNdjsonLines, renderItem } from "./utils.js";

const list = document.getElementById("list");
const statusEl = document.getElementById("status");
const metricsEl = document.getElementById("metrics");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const byteResumeBtn = document.getElementById("byteResumeBtn");

let controller = null;
let currentIndex = 0;
let seenIds = new Set();
let mode = "skip";

function handleEvent(parsed) {
  if (parsed.type === "clientId") {
    statusEl.textContent = `clientId: ${parsed.clientId}`;
    return;
  }

  if (parsed.type === "metrics") {
    metricsEl.textContent = JSON.stringify(parsed, null, 2);
    return;
  }

  if (parsed.type === "data") {
    currentIndex = parsed.currentIndex;
    for (const item of parsed.items) {
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      const li = document.createElement("li");
      li.innerHTML = renderItem(item);
      list.appendChild(li);
    }
    statusEl.textContent = `[${mode}] Recebidos até ${currentIndex}`;
    return;
  }

  if (parsed.type === "end") {
    statusEl.textContent = `[${mode}] Stream concluída`;
  }

  if (parsed.type === "error") {
    statusEl.textContent = `Erro: ${parsed.message}`;
  }
}

async function startStream(startFrom = 0, useByte = false) {
  controller = new AbortController();
  mode = useByte ? "byte" : "skip";

  const path = useByte ? "/stream/ndjson-byte" : "/stream/ndjson";
  statusEl.textContent = `Conectando (${mode}) startFrom=${startFrom}...`;

  const response = await fetch(
    `${API_BASE}${path}?startFrom=${startFrom}`,
    { signal: controller.signal },
  );

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for await (const chunk of readChunks(reader)) {
    buffer += decoder.decode(chunk, { stream: true });
    buffer = parseNdjsonLines(buffer, handleEvent);
  }
}

startBtn.addEventListener("click", () => {
  list.innerHTML = "";
  seenIds = new Set();
  currentIndex = 0;
  startStream(0, false);
});

pauseBtn.addEventListener("click", () => {
  controller?.abort();
  statusEl.textContent = `Pausado (pause dura) no item ${currentIndex}`;
});

resumeBtn.addEventListener("click", () => {
  statusEl.textContent = `Retomando (skip) de ${currentIndex}`;
  startStream(currentIndex, false);
});

byteResumeBtn.addEventListener("click", () => {
  statusEl.textContent = `Retomando (byte index) de ${currentIndex}`;
  startStream(currentIndex, true);
});
