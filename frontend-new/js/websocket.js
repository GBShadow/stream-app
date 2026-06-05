import { WS_URL } from "./config.js";
import { renderItem } from "./utils.js";

const list = document.getElementById("list");
const statusEl = document.getElementById("status");
const metricsEl = document.getElementById("metrics");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const cancelBtn = document.getElementById("cancelBtn");

let ws = null;
let currentIndex = 0;
const seenIds = new Set();

function connect() {
  if (ws) ws.close();
  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    statusEl.textContent = "WebSocket conectado";
  };

  ws.onmessage = (event) => {
    const parsed = JSON.parse(event.data);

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
      statusEl.textContent = `WS até ${currentIndex}`;
      return;
    }

    if (parsed.type === "paused") {
      statusEl.textContent = `Pause suave no item ${parsed.lastIndex}`;
      currentIndex = parsed.lastIndex;
      return;
    }

    if (parsed.type === "resumed") {
      statusEl.textContent = `Retomado (mesma conexão) em ${parsed.lastIndex}`;
      return;
    }

    if (parsed.type === "end") {
      statusEl.textContent = "Stream WS concluída";
    }

    statusEl.textContent = JSON.stringify(parsed);
  };

  ws.onerror = () => {
    statusEl.textContent = "Erro WebSocket";
  };
}

startBtn.addEventListener("click", () => {
  list.innerHTML = "";
  seenIds.clear();
  currentIndex = 0;
  connect();
  setTimeout(() => {
    ws?.send(JSON.stringify({ action: "start", startFrom: 0 }));
  }, 300);
});

pauseBtn.addEventListener("click", () => {
  ws?.send(JSON.stringify({ action: "pause" }));
});

resumeBtn.addEventListener("click", () => {
  ws?.send(JSON.stringify({ action: "resume" }));
});

cancelBtn.addEventListener("click", () => {
  ws?.send(JSON.stringify({ action: "cancel" }));
});
