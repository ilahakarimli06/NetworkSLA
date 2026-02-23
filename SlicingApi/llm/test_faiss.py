#!/usr/bin/env python3
"""
Test FAISS index loading and functionality.
"""

import sys
import json
import numpy as np

def test_faiss():
    """Test FAISS import and index loading."""
    
    print("Testing FAISS import...")
    try:
        import faiss
        print("✅ FAISS imported successfully")
    except ImportError as e:
        print(f"❌ FAISS import failed: {e}")
        return False
    
    print("Testing FAISS index loading...")
    try:
        index = faiss.read_index("faiss_index.idx")
        print(f"✅ FAISS index loaded successfully")
        print(f"   Index type: {type(index)}")
        print(f"   Number of vectors: {index.ntotal}")
        print(f"   Dimension: {index.d}")
        return True
    except Exception as e:
        print(f"❌ FAISS index loading failed: {e}")
        return False

def test_embeddings():
    """Test embeddings.npy loading."""
    
    print("Testing embeddings.npy loading...")
    try:
        embeddings = np.load("embeddings.npy")
        print(f"✅ Embeddings loaded successfully")
        print(f"   Shape: {embeddings.shape}")
        print(f"   Data type: {embeddings.dtype}")
        return True
    except Exception as e:
        print(f"❌ Embeddings loading failed: {e}")
        return False

if __name__ == "__main__":
    print("=== FAISS and Embeddings Test ===\n")
    
    faiss_ok = test_faiss()
    print()
    embeddings_ok = test_embeddings()
    
    print("\n=== Summary ===")
    if faiss_ok:
        print("✅ FAISS is working - will use FAISS index")
    elif embeddings_ok:
        print("⚠️  FAISS failed but embeddings work - will use fallback")
    else:
        print("❌ Both FAISS and embeddings failed")
        sys.exit(1)
