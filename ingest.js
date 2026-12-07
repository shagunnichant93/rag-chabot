import "dotenv/config";
import fs from "fs";
import path from "path";
import OpenAI from "openai";

import faiss from "faiss-node";
const { IndexFlatL2 } = faiss;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const DOCS_DIR = "./docs";
const STORE_DIR = "./store";
const EMBED_MODEL = "text-embedding-3-small"; // produces 1536 numbers per chunk
const DIMENSION = 1536;

// Split long text into overlapping pieces so ideas aren't cut in half
function chunkText(text, size = 800, overlap = 150) {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    const piece = text.slice(start, start + size).trim();
    if (piece) chunks.push(piece);
    start += size - overlap;
  }
  return chunks;
}

// Turn a list of texts into a list of embeddings
async function embed(texts) {
  const res = await openai.embeddings.create({ model: EMBED_MODEL, input: texts });
  return res.data.map((d) => d.embedding);
}

async function main() {
  // 1. Read all documents and chunk them
  const files = fs.readdirSync(DOCS_DIR).filter((f) => /\.(txt|md)$/.test(f));
  const chunks = [];
  for (const file of files) {
    const text = fs.readFileSync(path.join(DOCS_DIR, file), "utf-8");
    for (const piece of chunkText(text)) {
      chunks.push({ source: file, text: piece });
    }
  }
  console.log(`Loaded ${files.length} file(s), ${chunks.length} chunk(s).`);

  // 2. Create embeddings (in batches of 50)
  const index = new IndexFlatL2(DIMENSION);
  for (let i = 0; i < chunks.length; i += 50) {
    const batch = chunks.slice(i, i + 50);
    const vectors = await embed(batch.map((c) => c.text));
    index.add(vectors.flat()); // FAISS wants one flat list of numbers
    console.log(`Embedded ${Math.min(i + 50, chunks.length)}/${chunks.length}`);
  }

  // 3. Save the FAISS index and the chunk texts
  fs.mkdirSync(STORE_DIR, { recursive: true });
  index.write(path.join(STORE_DIR, "faiss.index"));
  fs.writeFileSync(path.join(STORE_DIR, "chunks.json"), JSON.stringify(chunks, null, 2));
  console.log("Done! Vector store saved in ./store");
}

main();