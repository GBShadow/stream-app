import fs from "fs";

const stream = fs.createWriteStream("data.csv");

stream.write("id,name,description\n");

for (let i = 1; i <= 1000000; i++) {
  stream.write(`${i},Produto ${i},Descricao ${i}\n`);
}

stream.end();
