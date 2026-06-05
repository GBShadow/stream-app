import { API_BASE } from "./config.js";
import { readChunks, parseNdjsonLines } from "./utils.js";

const viewport = document.getElementById("viewport");
const spacer = document.getElementById("spacer");
const statusEl = document.getElementById("status");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");

const ITEM_HEIGHT = 56;
const BUFFER_MAX = 500;
const VISIBLE_BUFFER = 80;

let controller = null;
let items = [];
let totalReceived = 0;

function renderWindow() {
  const scrollTop = viewport.scrollTop;
  const viewHeight = viewport.clientHeight;
  const startIdx = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - 5);
  const visibleCount = Math.ceil(viewHeight / ITEM_HEIGHT) + 10;
  const endIdx = Math.min(items.length, startIdx + visibleCount);

  spacer.style.height = `${items.length * ITEM_HEIGHT}px`;

  spacer.querySelectorAll(".virtual-item").forEach((el) => el.remove());

  for (let i = startIdx; i < endIdx; i++) {
    const item = items[i];
    if (!item) continue;
    const div = document.createElement("div");
    div.className = "virtual-item";
    div.style.top = `${i * ITEM_HEIGHT}px`;
    div.style.height = `${ITEM_HEIGHT}px`;
    div.innerHTML = `<strong>${item.id}</strong> — ${item.name}`;
    spacer.appendChild(div);
  }

  statusEl.textContent = `Buffer: ${items.length} | Recebidos: ${totalReceived} | Janela: ${startIdx}-${endIdx}`;
}

viewport.addEventListener("scroll", renderWindow);

async function startStream() {
  controller = new AbortController();
  items = [];
  totalReceived = 0;

  const response = await fetch(`${API_BASE}/stream/ndjson`, {
    signal: controller.signal,
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for await (const chunk of readChunks(reader)) {
    buffer += decoder.decode(chunk, { stream: true });
    buffer = parseNdjsonLines(buffer, (parsed) => {
      if (parsed.type !== "data") return;

      for (const item of parsed.items) {
        totalReceived++;
        items.push(item);
        if (items.length > BUFFER_MAX) {
          items.shift();
        }
      }

      renderWindow();
    });
  }
}

startBtn.addEventListener("click", startStream);
pauseBtn.addEventListener("click", () => controller?.abort());
