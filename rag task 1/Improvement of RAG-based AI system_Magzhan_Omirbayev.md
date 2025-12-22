# RAG — Baseline Metrics Report

## 1. Automated Measurement Setup

As part of the practical RAG assignment, I:

1. Prepared a small evaluation set of test questions and saved it in:
   - `data/questions.jsonl` (each line is a JSON object with `question` and `relevant_ids`).

2. Created an automated testing script:
   - `evaluate_rag.py`  
   For each question, the script:
   - computes an embedding for the query,
   - performs a vector search in Qdrant,
   - measures request latency,
   - calculates the following metrics:
     - HitRate@1
     - HitRate@3
     - mean latency.

3. I run the baseline measurement with the command:

```bash
python evaluate_rag.py --label baseline
```

## 2. Baseline Measurement Results

On the current evaluation set of 10 questions, the following values were obtained:

- **Number of queries:** 10
- **k (top):** 3
- **HitRate@1:** 1.000
- **HitRate@3:** 1.000
- **Mean latency:** 739.5 ms

Interpretation:

- For this evaluation set, **every query** returns a relevant document as the top-1 result (HitRate@1 = 1.0), and therefore within the top-3 (HitRate@3 = 1.0).
- On this dataset, retrieval accuracy is already at its maximum, so further improvements are more meaningful in terms of **performance** (reducing latency, increasing QPS) or by making the evaluation set more challenging.
- I created frontend_docs file and changed structure of my dataset a little bit. To make system really useful I'll need to collect a lot of data and work on it for further improvement.
