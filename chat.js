import "dotenv/config";
import fs from "fs";
import readline from "readline";
import OpenAI from "openai";
import faiss from "faiss-node";
const { IndexFlatL2 } = faiss;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const EMBED_MODEL = "text-embedding-3-small";
const CHAT_MODEL = "gpt-4o-mini";
const TOP_K = 3; // how many chunks to retrieve

// Load the saved vector store
const index = IndexFlatL2.read("./store/faiss.index");
const chunks = JSON.parse(fs.readFileSync("./store/chunks.json", "utf-8"));

async function answer(question) {
  // 1. Embed the question
  const emb = await openai.embeddings.create({ model: EMBED_MODEL, input: question });
  const queryVector = emb.data[0].embedding;

  // 2. Find the most similar chunks
  const k = Math.min(TOP_K, index.ntotal());
  const { labels } = index.search(queryVector, k);
  const matches = labels.map((i) => chunks[i]);
  const context = matches
    .map((m, n) => `[${n + 1}] (from ${m.source})\n${m.text}`)
    .join("\n\n");

  // 3. Ask the LLM, forcing it to use only the context
  const res = await openai.chat.completions.create({
    model: CHAT_MODEL,
    temperature: 0,
    messages: [
      {
        role: "system",
        content:
          "You answer questions using ONLY the context provided. " +
          "If the answer is not in the context, say \"I don't know based on the documents.\"",
      },
      { role: "user", content: `Context:\n${context}\n\nQuestion: ${question}` },
    ],
  });

  const sources = [...new Set(matches.map((m) => m.source))].join(", ");
  return `${res.choices[0].message.content}\n(Sources: ${sources})`;
}

// Simple terminal chat loop
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
console.log("Ask a question about your documents (type 'exit' to quit).");

function ask() {
  rl.question("\nYou: ", async (q) => {
    if (q.trim().toLowerCase() === "exit") return rl.close();
    try {
      console.log("\nBot:", await answer(q));
    } catch (err) {
      console.error("Error:", err.message);
    }
    ask();
  });
}
ask();