import express from "express";
import fs from "fs";
import csv from "csv-parser";
import cors from "cors";

const app = express();

app.use(cors());

const PORT = 3000;

/*
  Controle das streams em memória
  Cada cliente recebe um id
*/
const clients = new Map();

app.get("/stream", (req, res) => {
  const startFrom = Number(req.query.startFrom || 0);

  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Transfer-Encoding", "chunked");

  const clientId = Date.now().toString();

  let currentIndex = 0;
  let batch = [];

  const readStream = fs.createReadStream("./data.csv").pipe(csv());

  clients.set(clientId, {
    stream: readStream,
  });

  // envia o client id primeiro
  res.write(
    JSON.stringify({
      type: "clientId",
      clientId,
    }) + "\n",
  );

  readStream.on("data", (row) => {
    // pula os itens já lidos
    if (currentIndex < startFrom) {
      currentIndex++;
      return;
    }

    batch.push(row);
    currentIndex++;

    // envia de 10 em 10
    if (batch.length === 10) {
      const payload = {
        type: "data",
        currentIndex,
        items: batch,
      };

      res.write(JSON.stringify(payload) + "\n");

      batch = [];

      // pausa um pouco para visualizar melhor
      readStream.pause();

      setTimeout(() => {
        readStream.resume();
      }, 500);
    }
  });

  readStream.on("end", () => {
    // envia restante
    if (batch.length > 0) {
      res.write(
        JSON.stringify({
          type: "data",
          currentIndex,
          items: batch,
        }) + "\n",
      );
    }

    res.write(
      JSON.stringify({
        type: "end",
      }) + "\n",
    );

    res.end();
  });

  readStream.on("error", (err) => {
    res.write(
      JSON.stringify({
        type: "error",
        message: err.message,
      }) + "\n",
    );

    res.end();
  });

  req.on("close", () => {
    readStream.destroy();
    clients.delete(clientId);
  });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
