import os
from typing import List, Dict
from openai import OpenAI

OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY")
if not OPENAI_API_KEY:
    raise RuntimeError("Please set OPENAI_API_KEY environment variable")

client = OpenAI(api_key=OPENAI_API_KEY)

CHAT_MODEL = "gpt-4.1-mini"


def build_context_block(docs: List[Dict]) -> str:
    parts = []
    for d in docs:
        parts.append(
            f"Title: {d['title']}\n"
            f"Type: {d['type']} | Level: {d['level']} | Tags: {', '.join(d['tags'])}\n"
            f"Text:\n{d['text']}\n---"
        )
    return "\n\n".join(parts)


def answer_question(question: str, retrieved_docs: List[Dict]) -> str:
    context = build_context_block(retrieved_docs)

    system_prompt = (
        "You are a helpful Frontend Interview Coach. "
        "Answer strictly based on the provided context. "
        "If the answer is not in the context, say that you don't know."
    )

    messages = [
        {"role": "system", "content": system_prompt},
        {
            "role": "user",
            "content": f"Context:\n{context}\n\nQuestion: {question}",
        },
    ]

    resp = client.chat.completions.create(
        model=CHAT_MODEL,
        messages=messages,
        temperature=0.2,
    )

    return resp.choices[0].message.content.strip()
