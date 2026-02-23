import requests

API_URL = "http://127.0.0.1:8080/v1/completions"

prompt = """SYSTEM: You are a helpful AI assistant.
USER: Python is a high-level programming language created by Guido van Rossum in 1991.
Why is Python so popular?
ASSISTANT:"""

payload = {
    "model": "s3nh/NousResearch-Yarn-Llama-2-7b-64k-GGUF:Q6_K",
    "prompt": prompt,
    "temperature": 0.2,
    "max_tokens": 256,
    "stop": ["USER:", "ASSISTANT:"]
}

resp = requests.post(API_URL, json=payload)
resp.raise_for_status()

print(resp.json()["choices"][0]["text"].strip())
