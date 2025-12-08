from typing import List

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels

from embeddings_client import get_embedding
from llm_client import answer_question

COLLECTION_NAME = "frontend_interview_docs"
QDRANT_URL = "http://localhost:6333"

class AskRequest(BaseModel):
    question: str
    top_k: int | None = 4


class RagDocument(BaseModel):
    title: str
    type: str
    level: str
    tags: List[str]
    text: str
    score: float


class AskResponse(BaseModel):
    answer: str
    documents: List[RagDocument]


app = FastAPI(title="Frontend Interview Coach RAG API")

# CORS but doesn't work...
origins = [
    "http://localhost:4200",
    "http://127.0.0.1:4200",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

qdrant = QdrantClient(url=QDRANT_URL)


def search_docs(query: str, top_k: int = 4) -> List[RagDocument]:
    query_vector = get_embedding(query)

    result = qdrant.query_points(
        collection_name=COLLECTION_NAME,
        query=query_vector,
        limit=top_k,
        with_payload=True,
    )

    docs: List[RagDocument] = []
    for point in result.points:
        payload = point.payload or {}
        docs.append(
            RagDocument(
                title=payload.get("title", ""),
                type=payload.get("type", ""),
                level=payload.get("level", ""),
                tags=payload.get("tags", []),
                text=payload.get("text", ""),
                score=point.score or 0.0,
            )
        )

    return docs



@app.post("/api/ask", response_model=AskResponse)
def ask(req: AskRequest) -> AskResponse:
    docs = search_docs(req.question, req.top_k or 4)
    answer = answer_question(req.question, [d.model_dump() for d in docs])
    return AskResponse(answer=answer, documents=docs)
