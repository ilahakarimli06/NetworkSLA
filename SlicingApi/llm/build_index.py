import os
import json
import fitz  # PyMuPDF
from sentence_transformers import SentenceTransformer
import faiss
import numpy as np

PDF_DIR = "docs"
CHUNK_SIZE = 500
OVERLAP = 100

def extract_text_from_pdf(path: str) -> str:
    doc = fitz.open(path)
    texts = []
    for page in doc:
        texts.append(page.get_text())
    return "\n".join(texts)

def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = OVERLAP):
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = " ".join(words[i:i + chunk_size])
        chunks.append(chunk)
        i += chunk_size - overlap
    return chunks

def main():
    all_chunks = []
    source_refs = []
    for filename in os.listdir(PDF_DIR):
        if not filename.lower().endswith(".pdf"):
            continue
        path = os.path.join(PDF_DIR, filename)
        print(f"[+] Extracting text from {filename}")
        text = extract_text_from_pdf(path)
        chunks = chunk_text(text)
        all_chunks.extend(chunks)
        source_refs.extend([filename] * len(chunks))

    print(f"[+] Total chunks: {len(all_chunks)}")
    model = SentenceTransformer("all-MiniLM-L6-v2")
    print("[+] Encoding chunks...")
    embeddings = model.encode(all_chunks, convert_to_numpy=True, show_progress_bar=True)

    dimension = embeddings.shape[1]
    index = faiss.IndexFlatL2(dimension)
    index.add(embeddings)
    print(f"[+] Built FAISS index with {index.ntotal} vectors")

    faiss.write_index(index, "faiss_index.idx")
    np.save("embeddings.npy", embeddings)
    with open("chunks.json", "w", encoding="utf-8") as f:
        json.dump(all_chunks, f)
    with open("sources.json", "w", encoding="utf-8") as f:
        json.dump(source_refs, f)

    print("[+] Saved faiss_index.idx, embeddings.npy, chunks.json, sources.json")

if __name__ == "__main__":
    main()
