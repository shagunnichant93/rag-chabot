# Document Q&A Chatbot (RAG) with Node.js, FAISS and Ollama

A command-line chatbot that answers questions from your own documents. It uses **Retrieval-Augmented Generation (RAG)**: instead of letting the LLM guess, the bot first finds the most relevant parts of your documents and gives only those to the LLM.

Everything runs **locally and for free** using [Ollama](https://ollama.com) models and the FAISS vector database. No API key is required.

## How it works

```
INGEST (run once)
Documents -> split into chunks -> embeddings (numbers) -> FAISS index saved to ./store

CHAT (every question)
Question -> embedding -> FAISS finds top 3 similar chunks -> chunks + question sent to LLM -> answer + sources
```

| Term | Meaning |
|---|---|
| Chunk | A small piece of a document (800 characters, 150 overlap) |
| Embedding | A list of numbers that represents the meaning of text |
| FAISS | A library that quickly finds the closest embeddings |
| RAG | Retrieve relevant text first, then let the LLM answer using it |

## Tech stack

- **Node.js 18+** (ES modules)
- **FAISS** via `faiss-node` (vector database)
- **Ollama** with `nomic-embed-text` (embeddings, 768 dimensions) and `llama3.2` (answers)

## Project structure

```
rag-chatbot/
├── docs/          # your .txt and .md documents
├── store/         # generated FAISS index + chunks (git-ignored)
├── ingest.js      # builds the vector store
├── chat.js        # terminal chatbot
├── package.json
└── .gitignore
```

## Setup

1. **Install Ollama** from https://ollama.com/download and make sure it is running (llama icon in the system tray).
2. **Download the models:**
   ```bash
   ollama pull nomic-embed-text
   ollama pull llama3.2
   ```
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Add documents:** put `.txt` or `.md` files in the `docs/` folder.
5. **Build the vector store:**
   ```bash
   npm run ingest
   ```
6. **Start chatting:**
   ```bash
   npm run chat
   ```

Re-run `npm run ingest` whenever you add or change documents.

## Example

```
You: What is the return policy?
Bot: Returns are allowed within 30 days of purchase with the original receipt.
(Sources: company.txt)

You: Who is the CEO?
Bot: I don't know based on the documents.
```

## Configuration

Edit the constants at the top of `ingest.js` and `chat.js`:

| Setting | Default | Purpose |
|---|---|---|
| `size` / `overlap` | 800 / 150 | Chunk size and overlap |
| `TOP_K` | 3 | Chunks retrieved per question |
| `CHAT_MODEL` | `llama3.2` | Answer model (use `llama3.2:1b` on low-RAM laptops) |
| `DIMENSION` | 768 | Must match the embedding model |

## Troubleshooting

| Problem | Fix |
|---|---|
| `ENOENT ./store/faiss.index` | Run `npm run ingest` before `npm run chat` |
| `fetch failed` / `ECONNREFUSED` | Ollama is not running; open the Ollama app |
| `model not found` | Run `ollama pull <model-name>` |
| `Named export 'IndexFlatL2' not found` | Use `import faiss from "faiss-node"; const { IndexFlatL2 } = faiss;` |
| `faiss-node` install/load fails | Use Node 18 or 20 LTS |

## Using OpenAI instead of Ollama

Swap the model calls for the `openai` package (`text-embedding-3-small` with dimension 1536, and `gpt-4o-mini`), add `OPENAI_API_KEY` to a git-ignored `.env` file, and set `DIMENSION = 1536`. Requires paid API credits.

## Future improvements

- PDF support (`pdf-parse`)
- Web UI with Express
- Chat memory for follow-up questions
- Pinecone for a hosted vector database
- Smarter chunking by paragraph or heading
