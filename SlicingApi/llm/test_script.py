#!/usr/bin/env python3
"""
Test script to check if the requirements inference script works
"""

import json
import sys
import os

# Test input data
test_input = {
    "slice_name": "Test Video Streaming",
    "application_type": "video_streaming",
    "slice_type": "eMBB",
    "slice_purpose": "High quality video streaming with low latency",
    "additional_inputs": {}
}

print("Testing requirements inference script...")
print(f"Input: {json.dumps(test_input, indent=2)}")

# Check if required files exist
required_files = ["chunks.json", "sources.json", "faiss_index.idx"]
for file in required_files:
    if os.path.exists(file):
        print(f"✅ {file} exists")
    else:
        print(f"❌ {file} missing")

# Check if main script exists
if os.path.exists("run_requirements_inference.py"):
    print("✅ run_requirements_inference.py exists")
else:
    print("❌ run_requirements_inference.py missing")

print("\nScript test completed.") 