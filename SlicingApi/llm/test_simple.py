#!/usr/bin/env python3
"""
Simple test script to check if the requirements inference script works
"""

import json
import sys
import os

print("=== Python Script Test ===", file=sys.stderr)
print(f"Current working directory: {os.getcwd()}", file=sys.stderr)
print(f"Files in current directory: {os.listdir('.')}", file=sys.stderr)

# Test input data
test_input = {
    "slice_name": "Test Video Streaming",
    "application_type": "video_streaming",
    "slice_type": "eMBB",
    "slice_purpose": "High quality video streaming with low latency",
    "additional_inputs": {}
}

print(f"Test input: {json.dumps(test_input, indent=2)}", file=sys.stderr)

# Check if main script exists
script_path = "run_requirements_inference.py"
if os.path.exists(script_path):
    print(f"✅ {script_path} exists", file=sys.stderr)
else:
    print(f"❌ {script_path} missing", file=sys.stderr)

# Check if required files exist
required_files = ["chunks.json", "sources.json"]
for file in required_files:
    if os.path.exists(file):
        print(f"✅ {file} exists", file=sys.stderr)
    else:
        print(f"❌ {file} missing", file=sys.stderr)

# Test JSON parsing
try:
    json_str = json.dumps(test_input)
    print(f"✅ JSON serialization works: {json_str}", file=sys.stderr)
    
    parsed = json.loads(json_str)
    print(f"✅ JSON parsing works: {parsed}", file=sys.stderr)
    
except Exception as e:
    print(f"❌ JSON error: {e}", file=sys.stderr)

print("=== Test completed ===", file=sys.stderr) 