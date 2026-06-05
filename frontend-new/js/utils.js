export async function* readChunks(reader) {
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    yield value;
  }
}

export function parseNdjsonLines(buffer, onLine) {
  const lines = buffer.split("\n");
  const rest = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.trim()) continue;
    onLine(JSON.parse(line));
  }
  return rest;
}

export function renderItem(item) {
  return `<strong>${item.id}</strong> — ${item.name}<br /><small>${item.description}</small>`;
}
