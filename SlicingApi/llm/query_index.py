import json
from sentence_transformers import SentenceTransformer
import faiss

with open("chunks.json", "r", encoding="utf-8") as f:
    all_chunks = json.load(f)
with open("sources.json", "r", encoding="utf-8") as f:
    sources = json.load(f)

index = faiss.read_index("faiss_index.idx")
model = SentenceTransformer("all-MiniLM-L6-v2")

def retrieve(query: str, top_k: int = 5):
    q_emb = model.encode([query], convert_to_numpy=True)
    D, I = index.search(q_emb, top_k)
    results = []
    for rank, idx in enumerate(I[0]):
        results.append({
            "rank": rank + 1,
            "chunk": all_chunks[idx],
            "source": sources[idx],
            "distance": float(D[0][rank])
        })
    return results

if __name__ == "__main__":
    user_query = input("Enter slice purpose or query: ").strip()
    hits = retrieve(user_query, top_k=5)
    print("\nTop relevant chunks:")
    for h in hits:
        print(f"\n[{h['rank']}] Source: {h['source']} (dist={h['distance']:.4f})")
        snippet = h["chunk"]
        print(snippet[:500].replace("\n", " ") + ("..." if len(snippet) > 500 else ""))
