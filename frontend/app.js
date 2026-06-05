const list = document.getElementById("list");
const statusEl = document.getElementById("status");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");

let controller = null;

let currentIndex = 0;

async function startStream(startFrom = 0) {
  controller = new AbortController();

  statusEl.innerText = "Streaming iniciado...";

  const response = await fetch(
    `http://localhost:3000/stream?startFrom=${startFrom}`,
    {
      signal: controller.signal,
    },
  );

  const reader = response.body.getReader();

  const decoder = new TextDecoder();

  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      statusEl.innerText = "Finalizado";
      break;
    }

    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");

    buffer = lines.pop();

    for (const line of lines) {
      if (!line.trim()) continue;

      const parsed = JSON.parse(line);

      if (parsed.type === "data") {
        currentIndex = parsed.currentIndex;

        parsed.items.forEach((item) => {
          const li = document.createElement("li");

          li.innerHTML = `
            <strong>${item.id}</strong>
            - ${item.name}
            <br />
            ${item.description}
          `;

          list.appendChild(li);
        });

        statusEl.innerText = `Recebidos até item ${currentIndex}`;
      }

      if (parsed.type === "end") {
        statusEl.innerText = "Stream concluída";
      }
    }
  }
}

startBtn.addEventListener("click", () => {
  list.innerHTML = "";
  currentIndex = 0;

  startStream();
});

pauseBtn.addEventListener("click", () => {
  if (controller) {
    controller.abort();

    statusEl.innerText = `Pausado no item ${currentIndex}`;
  }
});

resumeBtn.addEventListener("click", () => {
  statusEl.innerText = `Retomando do item ${currentIndex}`;

  startStream(currentIndex);
});
