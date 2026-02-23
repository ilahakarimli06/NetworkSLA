# server.py

from fastapi import FastAPI
from pydantic import BaseModel
from transformers import AutoModelForCausalLM, AutoTokenizer
import torch, json

# === MODEL INITIALIZATION ===
MODEL_PATH = "/mnt/c/Users/kilah/final_qwen2p5_3b_dapt_sft_merged"

tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH, trust_remote_code=True)
model     = AutoModelForCausalLM.from_pretrained(
    MODEL_PATH,
    torch_dtype="float16",
    device_map={"": "cuda:0"},
    trust_remote_code=True
)

# === FASTAPI initialization ===
app = FastAPI()

class InferenceRequest(BaseModel):
    slice_name: str = ""
    application_type: str = ""
    slice_type: str = ""
    userPrompt: str = ""
    additional_inputs: dict = {}

# === KEEP ORIGINAL extract_first_json FUNCTION EXACTLY ===
def extract_first_json(text):
    depth = 0
    start = None
    for i, ch in enumerate(text):
        if ch == '{':
            if start is None:
                start = i
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0 and start is not None:
                return text[start:i+1]
    return None

# === API endpoint ===
@app.post("/infer")
def infer(req: InferenceRequest):
    # -- EXACTLY SAME PAYLOAD EXTRACTION LOGIC AS YOUR SCRIPT --
    slice_name       = req.slice_name
    application_type = req.application_type
    slice_type       = req.slice_type
    userPrompt       = req.userPrompt

    additional_inputs = req.additional_inputs or {}
    predictedUserCount = additional_inputs.get("predictedUserCount")
    isolation          = additional_inputs.get("isolation")
    scheduler          = additional_inputs.get("scheduler")


    # 1) Prompt construction (UNCHANGED)
    messages = [
        {
            "role": "system",
            "content": (
                "You are a model that outputs only one valid JSON object.\n"
                "Allowed keys ONLY in the final JSON:\n"
                "- selected_metrics (array of objects). Each object MUST have:\n"
                "   - metric_type (string; must be a known metric name)\n"
                "   - target_value (number)\n"
                "   - unit (string; e.g., ms, %, kbps/Mbps, MHz, fps)\n"
                "   - measurement_interval (ISO-8601 duration; e.g., PT5M, PT1H, P1D)\n"
                "Optional per-metric fields (if present, keep as-is): metric_name, direction, source_hint.\n"
                "You MUST use the \"slice_purpose\" EXACTLY as provided. Do not infer, rewrite, or ignore it.\n"
                "Do not add explanations or any text outside the JSON."
            )
        },
        {
            "role": "user",
            "content": (
                f'INPUT: ' +
                json.dumps({
                    "sliceName": slice_name,
                    "detectedApplicationType": application_type,
                    "detectedSliceType": slice_type,
                    "estimatedUserCount": predictedUserCount,
                    "autoDefaults": {"isolation": isolation, "scheduler": scheduler},
                    "slice_purpose": userPrompt
                }, ensure_ascii=False)
            )
        }
    ]

    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=False)
    prompt += "\nassistant\n"

    print("====PROMPT====")
    print(repr(prompt))
    print("================")

    inputs  = tokenizer(prompt, return_tensors="pt")
    inputs  = {k: v.to(model.device) for k, v in inputs.items()}

    # 3) Generate (UNCHANGED)
    with torch.no_grad():
        output_ids = model.generate(
            **inputs,
            max_new_tokens=700,
            do_sample=False,
        )

    raw_answer = tokenizer.decode(output_ids[0], skip_special_tokens=True).strip()

    # 4) JSON parse logic (UNCHANGED)
    pos = raw_answer.find("assistant")
    text = raw_answer[pos:] if pos != -1 else raw_answer
    json_candidate = extract_first_json(text)
    if not json_candidate:
        return {"error": "JSON block not found", "raw": raw_answer}

    try:
        data = json.loads(json_candidate)
        print(f"RESPONSE: {json.dumps(data, indent=2)}")
        return data
    except Exception as e:
        return {"error": f"JSON parse failed: {e}", "raw": raw_answer}

