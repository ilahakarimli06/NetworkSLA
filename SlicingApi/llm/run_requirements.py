import sys
import json
import requests
import os
import tempfile
import subprocess
from typing import List, Dict

from sentence_transformers import SentenceTransformer
import numpy as np

# Try to import faiss; fallback to manual cosine retrieval if missing
try:
    import faiss  # type: ignore
    HAS_FAISS = True
except ImportError:
    HAS_FAISS = False

# Canonical metrics
CANONICAL_METRICS = {
    "LATENCY", "JITTER", "ONE_WAY_DELAY", "ROUND_TRIP_TIME", "TRANSMISSION_DELAY",
    "THROUGHPUT", "BANDWIDTH", "DATA_RATE", "AVAILABILITY", "UPTIME", "FAILURE_RATE",
    "DUPLICATION_RATE", "OUT_OF_ORDER_RATE", "BIT_ERROR_RATE", "MEASUREMENT_ACCURACY",
    "TIMESTAMP_ACCURACY", "SERVICE_STABILITY", "VARIANCE", "MEAN_OPINION_SCORE",
    "FRAME_RATE", "CONNECTION_SETUP_TIME", "SESSION_CONTINUITY", "ERROR_RATE"
}
AUTHORITATIVE_TO_CANONICAL = {
    "latencyRequirementMs": "LATENCY",
    "latency_ms": "LATENCY",
    "reliability": "RELIABILITY",
    "reliability_percent": "RELIABILITY",
    "packetLossRate": "ERROR_RATE",  # kabaca loss ~ error_rate
    "gbrKbps": "THROUGHPUT",
    "mbrKbps": "THROUGHPUT",
    "bandwidthMhz": "BANDWIDTH",
    # ihtiyaca göre genişlet
}

# Globals
model = None
all_chunks: List[str] = []
sources: List[str] = []
index = None
embeddings = None  # for cosine fallback

def load_retrieval():
    global model, all_chunks, sources, index, embeddings
    
    print("DEBUG: Loading SentenceTransformer model...", file=sys.stderr)
    try:
        model = SentenceTransformer("all-MiniLM-L6-v2")
        print("DEBUG: Model loaded successfully", file=sys.stderr)
    except Exception as e:
        print(f"DEBUG: Error loading model: {e}", file=sys.stderr)
        raise
    
    print("DEBUG: Loading chunks.json...", file=sys.stderr)
    try:
        with open("chunks.json", "r", encoding="utf-8") as f:
            all_chunks = json.load(f)
        print(f"DEBUG: Loaded {len(all_chunks)} chunks", file=sys.stderr)
    except Exception as e:
        print(f"DEBUG: Error loading chunks.json: {e}", file=sys.stderr)
        raise
    
    print("DEBUG: Loading sources.json...", file=sys.stderr)
    try:
        with open("sources.json", "r", encoding="utf-8") as f:
            sources = json.load(f)
        print(f"DEBUG: Loaded {len(sources)} sources", file=sys.stderr)
    except Exception as e:
        print(f"DEBUG: Error loading sources.json: {e}", file=sys.stderr)
        raise
    
    if HAS_FAISS:
        print("DEBUG: Loading FAISS index...", file=sys.stderr)
        try:
            index = faiss.read_index("faiss_index.idx")
            print("DEBUG: FAISS index loaded successfully", file=sys.stderr)
        except Exception as e:
            print(f"DEBUG: Error loading FAISS index: {e}", file=sys.stderr)
            raise
    else:
        print("DEBUG: Loading embeddings.npy...", file=sys.stderr)
        try:
            embeddings = np.load("embeddings.npy")
            norm = np.linalg.norm(embeddings, axis=1, keepdims=True) + 1e-12
            embeddings = embeddings / norm
            print("DEBUG: Embeddings loaded successfully", file=sys.stderr)
        except Exception as e:
            print(f"DEBUG: Error loading embeddings: {e}", file=sys.stderr)
            raise

def retrieve_snippets(query: str, top_k: int = 5):
    q_emb = model.encode([query], convert_to_numpy=True).astype(np.float32)
    if HAS_FAISS and index is not None:
        D, I = index.search(q_emb, top_k)
        return [(all_chunks[i], sources[i]) for i in I[0]]
    else:
        q_norm = q_emb / (np.linalg.norm(q_emb, axis=1, keepdims=True) + 1e-12)
        sims = (embeddings @ q_norm.T).squeeze()
        idxs = np.argsort(-sims)[:top_k]
        return [(all_chunks[i], sources[i]) for i in idxs]

def infer_application_type_from_name(slice_name: str) -> str:
    n = slice_name.lower()
    if "surgery" in n:
        return "remote surgery"
    if "video" in n or "stream" in n:
        return "video streaming"
    if "iot" in n or "sensor" in n:
        return "IoT"
    return "generic"

def build_grounding_excerpts(snippets):
    lines = []
    for i, (chunk, src) in enumerate(snippets, start=1):
        excerpt = chunk.replace("\n", " ").strip()
        if len(excerpt) > 300:
            excerpt = excerpt[:300].rsplit(" ", 1)[0] + "..."
        lines.append(f"{i}) Source: {src}. Excerpt: \"{excerpt}\"")
    return "\n".join(lines)


def canonical_excluded_from(authoritative: dict) -> list[str]:
    out = set()
    for k in authoritative.keys():
        c = AUTHORITATIVE_TO_CANONICAL.get(k) or AUTHORITATIVE_TO_CANONICAL.get(k.lower())
        if c:
            out.add(c.upper())
    return sorted(out)
def build_prompt(
    slice_name: str,
    application_type: str,
    slice_purpose: str,
    authoritative_metrics: dict,
    already_calculated: list[str],
    grounding_excerpts: str
) -> list[dict]:
    import json, re
    # Kısa ve tek satır: 7B için bağlamı sıkıştır
    grounding = re.sub(r"\s+", " ", grounding_excerpts).strip()[:1000]
    excluded_json = json.dumps([m.upper() for m in already_calculated])
    authoritative_json = json.dumps(authoritative_metrics, ensure_ascii=True)

    allowed_metrics = '["LATENCY","JITTER","ONE_WAY_DELAY","ROUND_TRIP_TIME","TRANSMISSION_DELAY","THROUGHPUT","BANDWIDTH","DATA_RATE","AVAILABILITY","UPTIME","FAILURE_RATE","DUPLICATION_RATE","OUT_OF_ORDER_RATE","BIT_ERROR_RATE","MEASUREMENT_ACCURACY","TIMESTAMP_ACCURACY","SERVICE_STABILITY","VARIANCE","MEAN_OPINION_SCORE","FRAME_RATE","CONNECTION_SETUP_TIME","SESSION_CONTINUITY"]'

    msg = (
        "Return ONLY one valid JSON object. No explanations.\n\n"
        f"Allowed metric types: {allowed_metrics}\n\n"
        "Select 2–6 truly necessary metrics for this slice USING THE 5 CHUNKS BELOW.\n"
        "- Anchor numeric targets to CHUNKS when explicit (cite section in source_hint).\n"
        '- If inferred, prefix source_hint with "Inference: ...".\n"
        "- Preserve authoritative values; do NOT include any metric whose type is in EXCLUDED as an independent requirement.\n"
        "- Units must be standard (ms, %, kbps/Mbps, kHz/MHz/GHz, frames/s, ...).\n"
        '- measurement_interval must be ISO-8601 like "PT5M","P1M","P1D".\n"
        'Allowed keys ONLY:\n'
        '  {"slice_type": "URLLC"|"eMBB"|"mMTC"|null,\n'
        '   "selected_metrics": [\n'
        '     {"metric_type": "...","metric_name": "snake_case","target_value": number,\n'
        '      "unit": "...","measurement_interval": "...","source_hint": "...","confidence": "high"|"medium"|"low"}\n'
        '   ]\n'
        '  }\n'
        'If insufficient info, return {"slice_type": null, "selected_metrics": []}.\n\n'
        "Context:\n"
        f'- slice_name: "{slice_name}"\n'
        f'- application_type: "{application_type}"\n'
        f'- slice_purpose: "{slice_purpose}"\n'
        f"- authoritative (DO NOT override): {authoritative_json}\n"
        f"- EXCLUDED: {excluded_json}\n\n"
        "CHUNKS:\n"
        f"{grounding}\n\n"
        "Example (format only): "
        '{"slice_type":"URLLC","selected_metrics":[{"metric_type":"JITTER","metric_name":"jitter_ms","target_value":0.1,"unit":"ms","measurement_interval":"PT5M","source_hint":"TR 38.913","confidence":"medium"}]}\n\n'
        "Now return the JSON:"
    )

    return [{"role": "user", "content": msg}]


def call_llm_json(messages: list[dict]) -> dict:
    api_url = "http://localhost:8080/v1/chat/completions"
    payload = {
        "model": "s3nh/NousResearch-Yarn-Llama-2-7b-64k-GGUF:Q6_K",
        "messages": messages,
        "temperature": 0.1,
        "top_p": 0.9,
        "repeat_penalty": 1.1,
        "max_tokens": 700
    }
    headers = {"Content-Type": "application/json"}
    resp = requests.post(api_url, json=payload, headers=headers, timeout=600)
    resp.raise_for_status()
    content = resp.json()["choices"][0]["message"]["content"]
    blob = extract_json_blob(content)
    if not blob:
        # (Nadir durum: eğer yine tag kullansa, dene)
        blob = extract_between_tags(content, "JSON")
    if not blob:
        raise RuntimeError(f"Cannot parse JSON from LLM output:\n{content}")
    return json.loads(blob)


def extract_json_blob(text: str) -> str | None:
    start = None
    depth = 0
    for i, ch in enumerate(text):
        if ch == "{":
            if start is None:
                start = i
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0 and start is not None:
                candidate = text[start:i+1]
                try:
                    json.loads(candidate)
                    return candidate
                except json.JSONDecodeError:
                    continue
    return None


def extract_between_tags(text: str, tag: str) -> str | None:
    start_tag = f"<{tag}>"
    end_tag = f"</{tag}>"
    s = text.find(start_tag)
    e = text.rfind(end_tag)
    if s == -1 or e == -1 or e <= s:
        return None
    inner = text[s+len(start_tag):e].strip()
    try:
        json.loads(inner)
        return inner
    except json.JSONDecodeError:
        return None


def main():
    # 1) Retrieval modülünü yükle (bir kez)
    load_retrieval()
    print("DEBUG: Starting main()", file=sys.stderr)

    # 2) STDIN’den ham veriyi oku
    raw_input = sys.stdin.read()
    print(f"DEBUG: Received raw input: {repr(raw_input)}", file=sys.stderr)

    # 3) BOM’u temizle
    if raw_input.startswith('\ufeff'):
        raw_input = raw_input[1:]
        print("DEBUG: Removed BOM character", file=sys.stderr)

    # 4) Çevreleyen tek tırnakları temizle
    raw_input = raw_input.strip()
    if raw_input.startswith("'") and raw_input.endswith("'"):
        raw_input = raw_input[1:-1]
        print("DEBUG: Removed surrounding single quotes", file=sys.stderr)

    # 5) JSON parse et
    try:
        data = json.loads(raw_input)
        print("DEBUG: Parsed JSON successfully", file=sys.stderr)
    except json.JSONDecodeError as e:
        print(f"DEBUG: JSON decode error: {e}", file=sys.stderr)
        error_out = {
            "slice_type": None,
            "inferred_use_case": None,
            "rationale": None,
            "clarification_needed": f"Input JSON malformed: {e}",
            "selected_metrics": [],
            "recommendations": []
        }
        print(json.dumps(error_out, ensure_ascii=False))
        return

    # 6) Parametreleri aç
    slice_name          = data.get("slice_name", "")
    application_type    = data.get("application_type") or infer_application_type_from_name(slice_name)
    provided_slice_type = data.get("slice_type", "")
    slice_purpose       = data.get("slice_purpose", "")
    existing_metrics    = data.get("existing_metrics", {})
    additional_inputs   = data.get("additional_inputs", {})

    combined_metrics = {**existing_metrics, **additional_inputs}
    excluded_list = canonical_excluded_from(combined_metrics)


    # 7) Grounding excerpt’ları getir
    context_query     = " ".join(filter(None, [slice_name, application_type, slice_purpose]))
    snippets          = retrieve_snippets(context_query, top_k=5)
    grounding_excerpts = build_grounding_excerpts(snippets)
    grounding_excerpts = " ".join(grounding_excerpts.split())[:1200]

    print(f"DEBUG: Grounding excerpts:\n{grounding_excerpts}", file=sys.stderr)

    # 8-9) Prompt’u hazırla + LLM çağrısı

    messages = build_prompt(
        slice_name=slice_name,
        application_type=application_type,
        slice_purpose=slice_purpose,
        authoritative_metrics=combined_metrics,
        excluded_types=excluded_list,
        grounding_excerpts=grounding_excerpts
    )
    print("DEBUG: Messages built", file=sys.stderr)

    try:
        result = call_llm_json(messages)
        print("DEBUG: LLM response OK", file=sys.stderr)
    except Exception as e:
        print(f"DEBUG: LLM call failed: {e}", file=sys.stderr)
        result = {"slice_type": None, "selected_metrics": []}

        # 10) Final: LLM çıktısını doğrudan kullan
        final = result
        print(f"DEBUG: Final output: {final}", file=sys.stderr)

        # 11) JSON olarak yazdır
        print(json.dumps(final, ensure_ascii=False))


if __name__ == "__main__":
    main()
