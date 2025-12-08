import json
from pathlib import Path

from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels

from embeddings_client import get_embedding

COLLECTION_NAME = "frontend_interview_docs"
VECTOR_SIZE = 1536
QDRANT_URL = "http://localhost:6333"


def main():
    client = QdrantClient(url=QDRANT_URL)

    client.recreate_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=qmodels.VectorParams(
            size=VECTOR_SIZE,
            distance=qmodels.Distance.COSINE,
        ),
    )

    data_path = Path("data/frontend_docs.jsonl")
    if not data_path.exists():
        raise FileNotFoundError(f"Dataset file not found: {data_path}")

    points = []

    with data_path.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f):
            line = line.strip()
            if not line:
                continue

            doc = json.loads(line)
            embedding = get_embedding(doc["text"])

            points.append(
                qmodels.PointStruct(
                    id=idx,  # внутренний id в коллекции
                    vector=embedding,
                    payload={
                        "id": doc["id"],
                        "title": doc["title"],
                        "type": doc["type"],
                        "level": doc["level"],
                        "tags": doc["tags"],
                        "text": doc["text"],
                    },
                )
            )

    client.upsert(
        collection_name=COLLECTION_NAME,
        points=points,
    )

    print(f"Ingested {len(points)} documents into '{COLLECTION_NAME}'")


if __name__ == "__main__":
    main()
