import { API_BASE } from "./config.js";
import { renderItem } from "./utils.js";

const list = document.getElementById("list");
const statusEl = document.getElementById("status");
const metricsEl = document.getElementById("metrics");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");

let eventSource = null;
let currentIndex = 0;
const seenIds = new Set();

function connect(startFrom = 0) {
  if (eventSource) {
    eventSource.close();
  }

  const url = `${API_BASE}/stream/sse?startFrom=${startFrom}`;
  eventSource = new EventSource(url);
  statusEl.textContent = `SSE conectado (startFrom=${startFrom})`;

  eventSource.addEventListener("clientId", (e) => {
    const data = JSON.parse(e.data);
    statusEl.textContent = `clientId: ${data.clientId}`;
  });

  eventSource.addEventListener("data", (e) => {
    const parsed = JSON.parse(e.data);
    currentIndex = parsed.currentIndex;

    if (e.lastEventId) {
      currentIndex = Number(e.lastEventId) || currentIndex;
    }

    for (const item of parsed.items) {
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      const li = document.createElement("li");
      li.innerHTML = renderItem(item);
      list.appendChild(li);
    }

    statusEl.textContent = `SSE até item ${currentIndex}`;
  });

  eventSource.addEventListener("end", () => {
    statusEl.textContent = "SSE concluído";
    eventSource.close();
  });

  eventSource.onerror = () => {
    statusEl.textContent = "SSE erro ou conexão fechada";
    metricsEl.textContent = `lastEventId implícito: ${currentIndex}`;
  };
}

startBtn.addEventListener("click", () => {
  list.innerHTML = "";
  seenIds.clear();
  currentIndex = 0;
  connect(0);
});

pauseBtn.addEventListener("click", () => {
  eventSource?.close();
  statusEl.textContent = `SSE pausado no item ${currentIndex}`;
});

resumeBtn.addEventListener("click", () => {
  statusEl.textContent = `SSE retomando de ${currentIndex}`;
  connect(currentIndex);
});
