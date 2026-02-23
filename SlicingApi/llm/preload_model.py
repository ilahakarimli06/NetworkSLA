#!/usr/bin/env python3
"""
Preload the SentenceTransformer model to avoid loading delays during inference.
"""

import sys
import json
from sentence_transformers import SentenceTransformer

def preload_model():
    """Preload the SentenceTransformer model and save it to disk."""
    print("Loading SentenceTransformer model...")
    try:
        model = SentenceTransformer("all-MiniLM-L6-v2")
        print("Model loaded successfully!")
        
        # Test the model with a simple query
        test_query = "URLLC latency requirements"
        embedding = model.encode([test_query])
        print(f"Model test successful! Embedding shape: {embedding.shape}")
        
        return True
    except Exception as e:
        print(f"Error loading model: {e}")
        return False

if __name__ == "__main__":
    success = preload_model()
    sys.exit(0 if success else 1)
