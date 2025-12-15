
import argparse
import json
import statistics
import time
from pathlib import Path
from typing import List, Dict

from qdrant_client import QdrantClient
from embeddings_client import get_embedding

COLLECTION_NAME = "frontend_interview_docs"
QDRANT_URL = "http://localhost:6333"
TOP_K = 3


def load_questions(path: Path) -> List[Dict]:
    questions = []
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            questions.append(json.loads(line))
    return questions

def evaluate(label: str) -> None:
    client = QdrantClient(url=QDRANT_URL)

    eval_path = Path("data/questions.jsonl")
    questions = load_questions(eval_path)

    hits_at_1 = 0
    hits_at_3 = 0
    latencies_ms: List[float] = []

    for q in questions:
        question_text = q["question"]
        relevant_ids = set(q["relevant_ids"])

        start = time.perf_counter()
        query_vec = get_embedding(question_text)
        result = client.query_points(
            collection_name=COLLECTION_NAME,
            query=query_vec,
            limit=TOP_K,
            with_payload=True,
        )
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        latencies_ms.append(elapsed_ms)

        retrieved_ids: List[str] = []
        for point in result.points:
            payload = point.payload or {}
            doc_id = payload.get("id")
            if doc_id:
                retrieved_ids.append(doc_id)

        # Hit@1
        if len(retrieved_ids) >= 1 and retrieved_ids[0] in relevant_ids:
            hits_at_1 += 1

        # Hit@3
        if any(doc_id in relevant_ids for doc_id in retrieved_ids[:TOP_K]):
            hits_at_3 += 1

    n_queries = len(questions)
    hit_rate_at_1 = hits_at_1 / n_queries if n_queries > 0 else 0.0
    hit_rate_at_3 = hits_at_3 / n_queries if n_queries > 0 else 0.0
    mean_latency = statistics.mean(latencies_ms) if latencies_ms else 0.0

    print()
    print(f"### {label.capitalize()} results")
    print()
    print(f"- Number of queries: {n_queries}")
    print(f"- k (top): {TOP_K}")
    print(f"- HitRate@1: {hit_rate_at_1:.3f}")
    print(f"- HitRate@3: {hit_rate_at_3:.3f}")
    print(f"- Mean latency: {mean_latency:.1f} ms")
    print()



def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--label", type=str, default="baseline", help="Label for this run (e.g. baseline, enhanced)")
    args = parser.parse_args()

    evaluate(args.label)


if __name__ == "__main__":
    main()
