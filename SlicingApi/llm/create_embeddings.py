#!/usr/bin/env python3
"""
Quick script to create embeddings.npy file for fallback retrieval.
"""

import json
import numpy as np
from sentence_transformers import SentenceTransformer

def create_embeddings():
    """Create embeddings.npy file from existing chunks.json."""
    
    print("Loading chunks.json...")
    with open("chunks.json", "r", encoding="utf-8") as f:
        chunks = json.load(f)
    
    print(f"Found {len(chunks)} chunks")
    
    print("Loading SentenceTransformer model...")
    model = SentenceTransformer("all-MiniLM-L6-v2")
    
    print("Creating embeddings...")
    embeddings = model.encode(chunks, convert_to_numpy=True, show_progress_bar=True)
    
    print("Normalizing embeddings...")
    norm = np.linalg.norm(embeddings, axis=1, keepdims=True) + 1e-12
    embeddings = embeddings / norm
    
    print("Saving embeddings.npy...")
    np.save("embeddings.npy", embeddings)
    
    print(f"Saved embeddings.npy with shape: {embeddings.shape}")
    return True

if __name__ == "__main__":
    try:
        create_embeddings()
        print("✅ Embeddings created successfully!")
    except Exception as e:
        print(f"❌ Error: {e}")
        exit(1)
