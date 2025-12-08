
# Frontend Interview Coach (RAG)

## 1. Main Idea

The **Frontend Interview Coach** is a small Retrieval-Augmented Generation (RAG) system that helps users prepare for frontend developer interviews.

The application answers questions about HTML, CSS/SCSS, JavaScript, TypeScript, and React by combining:

- A small, curated local knowledge base (notes, Q&A, best-practice guides).
- A powerful LLM that reasons over this knowledge.

Instead of relying only on the model’s general knowledge, the system retrieves the most relevant documents from a vector database and injects them into the LLM’s context, making answers more grounded, controllable, and aligned with the curated material.

---

## 2. Core Concepts

- **LLM (Large Language Model)**  
  Used to generate final natural-language answers based on the user’s question and retrieved documents.

- **Embeddings**  
  Numerical vector representation of text (documents and user queries). We use an embedding model such as `text-embedding-3-small`.

- **Vector database**  
  External service (Qdrant) that stores embedding vectors and provides similarity search by cosine distance.

- **RAG (Retrieval-Augmented Generation)**  
  Core pipeline:
  1. Convert user question to an embedding.
  2. Search in the vector database for similar document chunks.
  3. Provide both the question and retrieved chunks to the LLM.
  4. Get and show a grounded answer.

---

## 3. System Design & Architecture

### 3.1 High-Level Components

1. **UI Layer**
   - Minimal web UI using Streamlit (Python) or an alternative (CLI, REST API).
   - Accepts user questions and displays final answers.
   - Optionally shows which documents were retrieved.

2. **RAG Orchestrator**
   - End-to-end control flow:
     - Embed user query.
     - Search in the vector database.
     - Build a prompt with context + question.
     - Call the LLM and return the answer.

3. **Embeddings Client**
   - A Python module that wraps the embeddings API.
   - Converts any input text (documents or queries) into fixed-size embedding vectors.

4. **Vector Database**
   - Qdrant, running locally via Docker.
   - Stores embeddings and metadata (id, title, type, level, tags, raw text).
   - Supports similarity search by cosine distance.

5. **LLM Client**
   - Wrapper around DIAL or OpenAI Chat Completions.
   - Provides a simple `generate_answer(question, context_documents)` interface.

6. **Ingestion / ETL Script**
   - Loads the dataset from files.
   - Chunks long texts if necessary.
   - Computes embeddings.
   - Inserts vectors + metadata into the Qdrant collection.

---

## 4. Dataset Concept

### 4.1 Content Types

The dataset is intentionally small but **representative** and **well-annotated**. It contains several types of documents:

1. **Concept notes**
   - Example topics: “What is a closure in JavaScript?”, “React rendering & reconciliation”.
   - Mid-length explanations (1–3 paragraphs).

2. **Q&A pairs**
   - Common interview questions with detailed answers.
   - Examples: “What is the event loop in JS?”, “Difference between `let`, `var`, and `const`?”, “What does ‘lifting state up’ in React mean?”.

3. **Cheatsheets / Best practices**
   - Bullet lists with rules, pitfalls, and checklists.
   - Examples: “CSS layout debugging checklist”, “How to answer when you don’t know the solution”.

### 4.2 Data Format

Documents are stored in a file such as `data/frontend_docs.jsonl`, with **one JSON object per line**.

Each document uses the following schema:

- `id` – unique identifier (string).
- `title` – short human-readable title.
- `type` – `"concept" | "qa" | "cheatsheet"`.
- `level` – `"junior" | "middle" | "senior"`.
- `tags` – array of strings, e.g. `["javascript", "closures"]`.
- `text` – full body text used for embeddings and retrieval.

Example document:

```json
{
  "id": "js-closures-001",
  "title": "JavaScript Closures – Core Concept",
  "type": "concept",
  "level": "middle",
  "tags": ["javascript", "closures", "functions"],
  "text": "A closure is the combination of a function and its lexical environment. In practice, it means that an inner function can access variables defined in an outer function even after the outer function has finished executing..."
}
```

The dataset does not have to be large, but it must cover typical interview topics across JS, TS, React, CSS, and basic soft skills.

---

## 5. System Technical Details

### 5.1 Tech Stack

- **Language:** Python 3.10+
- **Vector DB:** Qdrant (Docker image `qdrant/qdrant`)
- **LLM Provider:** DIAL or OpenAI (depending on the environment of the course)
- **Embedding Model:** `text-embedding-3-small` (or another embedding model with similar dimension)
- **UI Framework:** Streamlit (for fast prototyping)
- **Key Libraries:**
  - `openai` (or DIAL SDK)
  - `qdrant-client`
  - `streamlit`
  - `pydantic` or `dataclasses` (for data models)

### 5.2 Embeddings & Vectors

- **Embedding model:** `text-embedding-3-small`
- **Vector size:** 1536 (default for this model).
- **Distance metric:** cosine similarity.

Qdrant collection configuration:

- `collection_name`: `"frontend_interview_docs"`
- `vector_size`: `1536`
- `distance`: `"Cosine"`

Payload fields stored with each vector:

- `id` (string)
- `title` (string)
- `type` (string)
- `level` (string)
- `tags` (string array)
- `text` (string)

### 5.3 RAG Flow

1. User enters a question in the UI.
2. Backend converts the question to an embedding.
3. Vector search in Qdrant returns top-k most relevant documents.
4. Backend builds a prompt for the LLM:
   - **System message:** explain that the model is a “Frontend Interview Coach” and must use only provided context.
   - **Context block:** concatenated text of retrieved documents (with titles and metadata).
   - **User message:** original user question.
5. LLM generates an answer:
   - Grounded in the context.
   - Written in an interview-friendly, didactic style.
6. UI displays:
   - Final answer.
   - Optionally: list of retrieved documents and similarity scores.

---

## 6. Requirements

### 6.1 Functional Requirements

- The user can ask questions about frontend interview topics (HTML, CSS, JS, TS, React, and basic soft skills).
- The system:
  - Creates an embedding for the user question.
  - Performs semantic search in the vector database using this embedding.
  - Passes retrieved documents as context to the LLM.
  - Returns a final answer to the user.
- The dataset can be easily updated by editing the JSONL file and re-running the ingestion script.

### 6.2 Non-Functional Requirements

- **Latency:** For a small local dataset and external LLM/embedding API calls, answers should typically be returned within a few seconds.
- **Maintainability:** Code is structured into small modules:
  - `embeddings_client` (embeddings)
  - `ingest` (ETL)
  - `llm_client` (LLM calls)
  - `app` (UI)
- **Reproducibility:** The project can be set up using:
  - `requirements.txt` for Python dependencies.
  - A single Docker command to run Qdrant.
  - Simple scripts (`python ingest.py`, `streamlit run app.py`).

---

## 7. Limitations

- The system’s knowledge is limited to the curated dataset.  
  If a topic is not present in the documents, the model should explicitly say it does not know, rather than hallucinate.
- Internet access is required for remote LLM and embeddings (unless replaced by local models).
- The initial implementation supports only English questions and content.
- The system is designed as a learning/demo project, not yet optimized for:
  - Very large datasets.
  - High-load, multi-user production environments.
