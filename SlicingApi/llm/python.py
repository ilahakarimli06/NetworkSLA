import sys
import json
import requests
from typing import List
from sentence_transformers import SentenceTransformer
import numpy as np

# ---- Retrieval globals ----
HAS_FAISS = False
try:
    import faiss  # type: ignore
    HAS_FAISS = True
except ImportError:
    pass

model = None
all_chunks: List[str] = []
sources: List[str] = []
index = None
embeddings = None  # cosine fallback

# ---------------- Retrieval ----------------
def load_retrieval():
    global model, all_chunks, sources, index, embeddings
    print("DEBUG: Loading SentenceTransformer model...", file=sys.stderr)
    model = SentenceTransformer("all-MiniLM-L6-v2")
    print("DEBUG: Model loaded successfully", file=sys.stderr)

    print("DEBUG: Loading chunks.json...", file=sys.stderr)
    with open("chunks.json", "r", encoding="utf-8") as f:
        globals()["all_chunks"] = json.load(f)
    print(f"DEBUG: Loaded {len(all_chunks)} chunks", file=sys.stderr)

    print("DEBUG: Loading sources.json...", file=sys.stderr)
    with open("sources.json", "r", encoding="utf-8") as f:
        globals()["sources"] = json.load(f)
    print(f"DEBUG: Loaded {len(sources)} sources", file=sys.stderr)

    if HAS_FAISS:
        print("DEBUG: Loading FAISS index...", file=sys.stderr)
        globals()["index"] = faiss.read_index("faiss_index.idx")
        print("DEBUG: FAISS index loaded successfully", file=sys.stderr)
    else:
        print("DEBUG: Loading embeddings.npy...", file=sys.stderr)
        emb = np.load("embeddings.npy")
        emb /= (np.linalg.norm(emb, axis=1, keepdims=True) + 1e-12)
        globals()["embeddings"] = emb
        print("DEBUG: Embeddings loaded successfully", file=sys.stderr)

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
    if "surgery" in n: return "remote_surgery"
    if "video" in n or "stream" in n: return "video_streaming"
    if "iot" in n or "sensor" in n: return "IoT"
    return "generic"

def build_grounding_excerpts(snippets):
    lines = []
    for i, (chunk, src) in enumerate(snippets, start=1):
        excerpt = chunk.replace("\n", " ").strip()
        if len(excerpt) > 300:
            excerpt = excerpt[:300].rsplit(" ", 1)[0] + "..."
        lines.append(f'{i}) Source: {src}. Excerpt: "{excerpt}"')
    return "\n".join(lines)

# --------------- SYSTEM prompt (senin istediğin kurallar) ---------------
SYSTEM_PROMPT = """
You are a strict JSON generator. Output MUST be valid JSON between tags <BEGIN_JSON> and <END_JSON>. 
Do NOT write anything outside these tags. Do NOT use markdown. Do NOT explain.

TASK:
Using 3GPP knowledge (TS 22.261, TS 23.501, TR 38.913) and the context, infer:
- slice_type (URLLC|eMBB|mMTC or null)
- inferred_use_case (short string or null)
- rationale (one concise sentence or null)
- clarification_needed (one question if intent is unclear; else null)
- selected_metrics (only truly relevant canonical metrics)
- recommendations (optional list of actionable strings)

HARD RULES:
- Preserve authoritative inputs exactly. Never regenerate/override them.
- Do NOT re-output metrics listed as EXCLUDED as independent requirements.
- Every target_value must be either standard-anchored or a clearly stated inference.
- If intent is too vague/conflicting: leave selected_metrics=[], set clarification_needed with ONE question.
- JSON only. No comments, no trailing commas, no NaN/Infinity.
- Use ASCII units (ms, %, kbps, MHz…).

CANONICAL_METRICS = ["LATENCY","JITTER","ONE_WAY_DELAY","ROUND_TRIP_TIME","TRANSMISSION_DELAY","THROUGHPUT","BANDWIDTH","DATA_RATE","AVAILABILITY","UPTIME","FAILURE_RATE","DUPLICATION_RATE","OUT_OF_ORDER_RATE","BIT_ERROR_RATE","MEASUREMENT_ACCURACY","TIMESTAMP_ACCURACY","SERVICE_STABILITY","VARIANCE","MEAN_OPINION_SCORE","FRAME_RATE","CONNECTION_SETUP_TIME","SESSION_CONTINUITY"]

OUTPUT SCHEMA (must match exactly):
{
  "slice_type": null | "URLLC" | "eMBB" | "mMTC",
  "inferred_use_case": string | null,
  "rationale": string | null,
  "clarification_needed": string | null,
  "selected_metrics": [
    {
      "metric_type": string,  // one of CANONICAL_METRICS
      "metric_name": string,  // snake_case
      "target_value": number,
      "unit": string,
      "measurement_interval": string,  // ISO-8601 like "PT1H" or a simple period like "daily"
      "direction": "minimize" | "maximize" | "match",
      "justification": string,  // "3GPP ..." or "Inference: ..."
      "source_hint": string,
      "confidence": "high" | "medium" | "low"
    }
  ],
  "recommendations": [ string ]
}

FEW-SHOT EXAMPLE (follow style, not values):
INPUT_EXAMPLE:
slice_name="Factory AGV URLLC", application_type="agv_control", slice_purpose="ultra-low latency motion control"
authoritative={"latencyRequirementMs":1,"reliability":99.999}
excluded=[LATENCY, RELIABILITY]
grounding="TR 38.913 URLLC latency <=1ms user plane; TS 22.261 high availability"

<BEGIN_JSON>
{
  "slice_type": "URLLC",
  "inferred_use_case": "closed-loop motion control for AGVs",
  "rationale": "Purpose and latency/reliability anchors match URLLC profile.",
  "clarification_needed": null,
  "selected_metrics": [
    {
      "metric_type": "JITTER",
      "metric_name": "jitter_ms",
      "target_value": 0.1,
      "unit": "ms",
      "measurement_interval": "PT5M",
      "direction": "minimize",
      "justification": "Inference: jitter ~10% of anchored 1 ms latency",
      "source_hint": "TR 38.913 latency guidance; control-loop stability",
      "confidence": "medium"
    },
    {
      "metric_type": "AVAILABILITY",
      "metric_name": "availability_percentage",
      "target_value": 99.999,
      "unit": "%",
      "measurement_interval": "P1M",
      "direction": "maximize",
      "justification": "High service availability for safety-critical control",
      "source_hint": "TS 22.261 service availability",
      "confidence": "high"
    }
  ],
  "recommendations": ["Confirm control cycle period to refine jitter bound"]
}
<END_JSON>
""".strip()

# --------------- Llama 3.1 meta-format message rendering ---------------
def render_meta_prompt(system_content: str, user_content: str) -> str:
    """
    Meta Llama 3.1/3.2 instruct template:

    <|begin_of_text|><|start_header_id|>system<|end_header_id|>
    {system}\n<|eot_id|><|start_header_id|>user<|end_header_id|>
    {user}\n<|eot_id|><|start_header_id|>assistant<|end_header_id|>
    """
    return (
        "<|begin_of_text|>"
        "<|start_header_id|>system<|end_header_id|>\n"
        f"{system_content}\n"
        "<|eot_id|>"
        "<|start_header_id|>user<|end_header_id|>\n"
        f"{user_content}\n"
        "<|eot_id|>"
        "<|start_header_id|>assistant<|end_header_id|>\n"
    )

def build_user_block(
    slice_name: str,
    application_type: str,
    slice_purpose: str,
    authoritative_metrics: dict,
    excluded_keys: list[str],
    grounding_excerpts: str
) -> str:
    authoritative_json = json.dumps(authoritative_metrics, ensure_ascii=True)
    excluded_list = ", ".join(k.upper() for k in excluded_keys)
    grounding_flat = " ".join(grounding_excerpts.split())[:1200]

    return (
        f'slice_name="{slice_name}"\n'
        f'application_type="{application_type}"\n'
        f'slice_purpose="{slice_purpose}"\n'
        f"authoritative={authoritative_json}\n"
        f"EXCLUDED=[{excluded_list}]\n"
        f'grounding="{grounding_flat}"\n'
        "Produce ONLY one JSON block strictly between <BEGIN_JSON> and <END_JSON>."
    )

# --------------- /completion call (ham çıktı) ---------------
def call_llm_raw_meta(system_content: str, user_content: str) -> str:
    api_url = "http://127.0.0.1:8080/completion"
    prompt = render_meta_prompt(system_content, user_content)

    payload = {
        "prompt": prompt,
        "temperature": 0.0,
        "top_p": 0.9,
        "repeat_penalty": 1.1,
        "max_tokens": 900,
        # JSON biter bitmez veya turn biter bitmez kes:
        "stop": ["<END_JSON>", "<|eot_id|>", "<|end_of_text|>"],
        "cache_prompt": True,
    }
    resp = requests.post(api_url, json=payload, headers={"Content-Type": "application/json"}, timeout=600)
    resp.raise_for_status()
    data = resp.json()

    # /completion bazı build’lerde {"content": "..."} döner; bazılarında choices[0].text
    if isinstance(data, dict):
        if "content" in data:
            return data["content"]
        if "choices" in data and data["choices"]:
            ch0 = data["choices"][0]
            return ch0.get("text") or ch0.get("content") or str(data)
    return str(data)

# -------------------- Main --------------------
def main():
    load_retrieval()
    print("DEBUG: Starting main()", file=sys.stderr)

    raw_input = sys.stdin.read()
    print(f"DEBUG: Received raw input: {repr(raw_input)}", file=sys.stderr)

    if raw_input.startswith("\ufeff"):
        raw_input = raw_input[1:]
        print("DEBUG: Removed BOM", file=sys.stderr)

    raw_input = raw_input.strip()
    if raw_input.startswith("'") and raw_input.endswith("'"):
        raw_input = raw_input[1:-1]
        print("DEBUG: Removed surrounding single quotes", file=sys.stderr)

    # Script input’unu JSON bekliyoruz (senin formatın)
    try:
        data = json.loads(raw_input)
        print("DEBUG: Parsed JSON successfully", file=sys.stderr)
    except json.JSONDecodeError as e:
        print(f"Input JSON malformed: {e}")
        return

    slice_name        = data.get("slice_name", "")
    application_type  = data.get("application_type") or infer_application_type_from_name(slice_name)
    slice_purpose     = data.get("slice_purpose", "")
    existing_metrics  = data.get("existing_metrics", {})
    additional_inputs = data.get("additional_inputs", {})

    combined = {**existing_metrics, **additional_inputs}
    excluded_keys = [k.upper() for k in combined.keys()]

    context_query      = " ".join(filter(None, [slice_name, application_type, slice_purpose]))
    snippets           = retrieve_snippets(context_query, top_k=5)
    grounding_excerpts = build_grounding_excerpts(snippets)
    print(f"DEBUG: Grounding excerpts:\n{grounding_excerpts}", file=sys.stderr)

    user_block = build_user_block(
        slice_name=slice_name,
        application_type=application_type,
        slice_purpose=slice_purpose,
        authoritative_metrics=combined,
        excluded_keys=excluded_keys,
        grounding_excerpts=grounding_excerpts
    )
    print("DEBUG: Messages built (meta format)", file=sys.stderr)

    try:
        raw = call_llm_raw_meta(SYSTEM_PROMPT, user_block)
        # ---- SADECE HAM ÇIKTI ----
        print(raw)
    except Exception as e:
        print(f"LLM call failed: {e}")

if __name__ == "__main__":
    main()
