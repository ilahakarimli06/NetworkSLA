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

# Rule-based fallback defaults keyed by slice_type
RULE_BASED_DEFAULTS = {
    "URLLC": [
        {
            "metric_type": "LATENCY",
            "target_value": 1.0,
            "unit": "ms",
            "direction": "minimize",
            "justification": "Rule-based fallback for URLLC low latency",
            "source_hint": "3GPP TR 38.913",
            "confidence": "medium"
        },
        {
            "metric_type": "JITTER",
            "target_value": 0.1,
            "unit": "ms",
            "direction": "minimize",
            "justification": "Rule-based fallback: jitter ~10% of latency",
            "source_hint": "inference",
            "confidence": "medium"
        },
        {
            "metric_type": "AVAILABILITY",
            "target_value": 99.999,
            "unit": "%",
            "direction": "maximize",
            "justification": "Critical service availability fallback",
            "source_hint": "3GPP TS 22.261",
            "confidence": "high"
        },
    ],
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
    q_emb = model.encode([query], convert_to_numpy=True)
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
        return "remote_surgery"
    if "video" in n or "stream" in n:
        return "video_streaming"
    if "iot" in n or "sensor" in n:
        return "iot"
    return "generic"

def build_grounding_excerpts(snippets):
    lines = []
    for i, (chunk, src) in enumerate(snippets, start=1):
        excerpt = chunk.replace("\n", " ").strip()
        if len(excerpt) > 300:
            excerpt = excerpt[:300].rsplit(" ", 1)[0] + "..."
        lines.append(f"{i}) Source: {src}. Excerpt: \"{excerpt}\"")
    return "\n".join(lines)

def build_prompt(
    slice_name: str,
    application_type: str,
    slice_purpose: str,
    authoritative_metrics: dict,
    grounding_excerpts: str
) -> str:
    today_date = "12 August 2025"
    sys_preamble = (
        "<|begin_of_text|><|start_header_id|>system<|end_header_id|>\n\n"
        "Cutting Knowledge Date: December 2023\n"
        f"Today Date: {today_date}\n\n"
        "You are a strict JSON generator.\n"
        "Only produce a single JSON object. No explanations, no markdown, no text outside JSON.\n"
        "<|eot_id|><|start_header_id|>user<|end_header_id|>\n\n"
    )

    authoritative_json = json.dumps(authoritative_metrics, ensure_ascii=True)

    user_instructions = f"""
TASK:
Using 3GPP knowledge (TS 22.261, TS 23.501, TR 38.913) and the provided context, infer:
- slice_type (URLLC|eMBB|mMTC or null)
- inferred_use_case (short string or null)
- rationale (one concise sentence or null)
- clarification_needed (one question if intent is unclear; else null)
- selected_metrics (ONLY additional, truly relevant canonical metrics NOT already provided in 'authoritative')
- recommendations (optional list of actionable strings)

HARD RULES:
- Treat fields in 'authoritative' as ground truth. Preserve them EXACTLY; NEVER regenerate, override or re-output them in selected_metrics.
- Every target_value you produce must be standard-anchored or a clearly stated inference.
- If intent is too vague/conflicting: leave selected_metrics=[] and set clarification_needed (ONE question).
- JSON only. No comments, no trailing commas, no NaN/Infinity.
- Use ASCII units (ms, %, kbps, MHz…).

OUTPUT SCHEMA:
{{
  "slice_type": null | "URLLC" | "eMBB" | "mMTC",
  "inferred_use_case": string | null,
  "rationale": string | null,
  "clarification_needed": string | null,
  "selected_metrics": [
    {{
      "metric_type": string,
      "metric_name": string,
      "target_value": number,
      "unit": string,
      "measurement_interval": string,
      "direction": "minimize" | "maximize" | "match",
      "justification": string,
      "source_hint": string,
      "confidence": "high" | "medium" | "low"
    }}
  ],
  "recommendations": [ string ]
}}

FEW-SHOT STYLE (values illustrative; do NOT repeat fields already in 'authoritative'):
Input:
slice_name="Factory AGV URLLC", application_type="agv_control", slice_purpose="ultra-low latency motion control"
authoritative={{"latencyRequirementMs":1,"reliability":99.999}}
grounding="TR 38.913 URLLC latency <=1ms user plane; TS 22.261 high availability"

Valid output example:
{{
  "slice_type": "URLLC",
  "inferred_use_case": "closed-loop motion control for AGVs",
  "rationale": "Purpose and latency/reliability anchors match URLLC profile.",
  "clarification_needed": null,
  "selected_metrics": [
    {{
      "metric_type": "JITTER",
      "metric_name": "jitter_ms",
      "target_value": 0.1,
      "unit": "ms",
      "measurement_interval": "PT5M",
      "direction": "minimize",
      "justification": "Inference: jitter ~10% of anchored 1 ms latency",
      "source_hint": "TR 38.913 latency guidance; control-loop stability",
      "confidence": "medium"
    }}
  ],
  "recommendations": ["Confirm control cycle period to refine jitter bound"]
}}

NOW YOUR INPUT:
slice_name="{slice_name}"
application_type="{application_type}"
slice_purpose="{slice_purpose}"
authoritative={authoritative_json}
grounding="{grounding_excerpts.replace('"','\\\"')}"

Return ONLY the JSON object. Nothing else.
""".strip()

    return sys_preamble + user_instructions + "\n<|eot_id|>"


def call_llm_json(prompt_text: str) -> dict:
    api_url = "http://localhost:8080/v1/chat/completions"
    payload = {
        "model": "NousResearch-Yarn-Llama-2-7b-64k-GGUF:Q6_K",
        "messages": [{"role": "user", "content": prompt_text}],
        "temperature": 0.2,
        "max_tokens": 1024,
        "top_p": 0.9,
        # IMPORTANT: no 'stop' here; we extract the first valid JSON object robustly.
        "repetition_penalty": 1.2
    }
    headers = {"Content-Type": "application/json"}

    resp = requests.post(api_url, json=payload, headers=headers, timeout=600)
    resp.raise_for_status()
    data = resp.json()

    content = data["choices"][0]["message"]["content"]
    json_blob = extract_json_blob(content)
    if not json_blob:
        raise RuntimeError(f"Cannot parse JSON from LLM output:\n{content}")
    return json.loads(json_blob)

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

def _authoritative_metric_types(authoritative: dict) -> set:
    """
    Heuristically map authoritative keys to canonical metric types,
    so we don't demand fallbacks for metrics already provided by the user.
    """
    types = set()
    for k in authoritative.keys():
        lk = k.lower()
        if "latency" in lk or "delay" in lk:
            types.add("LATENCY")
        if "jitter" in lk:
            types.add("JITTER")
        if "availability" in lk or "uptime" in lk or "reliab" in lk:
            # Reliability/availability kapsayıcı bakış
            types.add("AVAILABILITY")
        if "throughput" in lk or "bandwidth" in lk or "data_rate" in lk or "bitrate" in lk:
            types.add("THROUGHPUT")
        if "error_rate" in lk or "bit_error" in lk:
            types.add("ERROR_RATE")
    return types

def validate_and_apply_fallback(result: dict, authoritative_metrics: dict, provided_slice_type: str | None):
    conflicts = []
    selected = result.get("selected_metrics", [])
    metric_types_present = {m.get("metric_type", "").upper() for m in selected if m.get("metric_type")}
    auth_types = _authoritative_metric_types(authoritative_metrics)

    # Effective slice type: prefer provided, else model's
    slice_type_effective = (provided_slice_type or result.get("slice_type") or "").upper()

    # Basic conflict example: if both reliability-like and error_rate are provided, sanity check
    # (Keep conservative; do not override authoritative)
    if "RELIABILITY_PERCENT" in (k.upper() for k in authoritative_metrics.keys()) and "ERROR_RATE" in metric_types_present:
        try:
            reliability = float(authoritative_metrics.get("RELIABILITY_PERCENT", 0))
            for m in selected:
                if m.get("metric_type", "").upper() == "ERROR_RATE":
                    expected = round(100.0 - reliability, 3)
                    if abs(m.get("target_value", 0) - expected) / (expected + 1e-6) > 0.2:
                        conflicts.append({
                            "metric": "ERROR_RATE",
                            "reason": f"Derived error_rate {m.get('target_value')} deviates from reliability {reliability}% expected {expected}"
                        })
        except Exception:
            pass

    # Ensure we DO NOT duplicate authoritative metrics inside selected_metrics
    filtered = []
    for m in selected:
        mtype = (m.get("metric_type") or "").upper()
        if mtype in auth_types:
            # drop duplicates of authoritative
            continue
        filtered.append(m)
    selected = filtered

    need_fallback = False
    if result.get("clarification_needed"):
        need_fallback = True

    # For URLLC we like to have latency/jitter/availability covered either by authoritative OR selected
    if slice_type_effective == "URLLC":
        required = {"LATENCY", "JITTER", "AVAILABILITY"}
        covered = (metric_types_present - auth_types) | (auth_types & required) | (metric_types_present & required)
        if not required.issubset(covered):
            need_fallback = True

    if need_fallback:
        result.setdefault("fallback_applied", True)
        rule_defaults = RULE_BASED_DEFAULTS.get(slice_type_effective, [])
        # Only add defaults that are not already covered by either selected or authoritative
        covered_types = {m.get("metric_type", "").upper() for m in selected} | auth_types
        for fb in rule_defaults:
            if fb["metric_type"].upper() not in covered_types:
                selected.append(fb)
        existing = result.get("rationale") or ""
        suffix = " Fallback applied due to missing/conflict."
        result["rationale"] = (existing + suffix).strip()

    if conflicts:
        result["conflicts"] = conflicts

    # Override slice_type if provided
    if provided_slice_type:
        result["slice_type"] = provided_slice_type
    else:
        result["slice_type"] = result.get("slice_type")

    result["selected_metrics"] = selected
    return result

def main():
    # 1) Retrieval
    load_retrieval()
    print("DEBUG: Starting main()", file=sys.stderr)

    # 2) Read STDIN
    raw_input = sys.stdin.read()
    print(f"DEBUG: Received raw input: {repr(raw_input)}", file=sys.stderr)

    # 3) Remove BOM
    if raw_input.startswith('\ufeff'):
        raw_input = raw_input[1:]
        print("DEBUG: Removed BOM character", file=sys.stderr)

    # 4) Trim surrounding single quotes if any
    raw_input = raw_input.strip()
    if raw_input.startswith("'") and raw_input.endswith("'"):
        raw_input = raw_input[1:-1]
        print("DEBUG: Removed surrounding single quotes", file=sys.stderr)

    # 5) Parse JSON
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

    # 6) Params
    slice_name          = data.get("slice_name", "")
    application_type    = data.get("application_type") or infer_application_type_from_name(slice_name)
    provided_slice_type = data.get("slice_type", "")
    slice_purpose       = data.get("slice_purpose", "")
    existing_metrics    = data.get("existing_metrics", {})   # authoritative
    additional_inputs   = data.get("additional_inputs", {})

    # authoritative = existing + additional (hepsi "kullanıcıdan gelen gerçekler" gibi davranılacak)
    combined_metrics = {**existing_metrics, **additional_inputs}

    # 7) Grounding
    context_query      = " ".join(filter(None, [slice_name, application_type, slice_purpose]))
    snippets           = retrieve_snippets(context_query, top_k=5)
    grounding_excerpts = build_grounding_excerpts(snippets)
    print(f"DEBUG: Grounding excerpts:\n{grounding_excerpts}", file=sys.stderr)

    # 8) Prompt (Meta Llama 3.1 format, EXCLUDED YOK)
    prompt = build_prompt(
    slice_name=slice_name,
    application_type=application_type,
    slice_purpose=slice_purpose,
    authoritative_metrics=combined_metrics,
    grounding_excerpts=grounding_excerpts
    )

    print(f"DEBUG: Prompt built (len={len(prompt)}):\n{prompt}", file=sys.stderr)

    # 9) LLM call
    try:
        result = call_llm_json(prompt)
        print(f"DEBUG: LLM response successful: {json.dumps(result, indent=2, ensure_ascii=False)}", file=sys.stderr)
    except Exception as e:
        print(f"DEBUG: LLM call failed: {e}", file=sys.stderr)
        result = {
            "slice_type": None,
            "inferred_use_case": None,
            "rationale": None,
            "clarification_needed": f"Inference failed: {e}",
            "selected_metrics": [],
            "recommendations": []
        }

    # 10) Fallback & finalize
    final = validate_and_apply_fallback(result, combined_metrics, provided_slice_type)
    print(f"DEBUG: Final output: {final}", file=sys.stderr)

    # 11) Print JSON
    print(json.dumps(final, ensure_ascii=False))

if __name__ == "__main__":
    main()
