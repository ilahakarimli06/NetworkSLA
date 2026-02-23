from transformers import AutoModelForCausalLM, AutoTokenizer
import torch, json
import sys

MODEL_PATH = "/mnt/c/Users/kilah/final_qwen2p5_3b_dapt_sft_merged"

tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH, trust_remote_code=True)
model     = AutoModelForCausalLM.from_pretrained(
    MODEL_PATH,
    torch_dtype="float16",
    device_map={"": "cuda:0"},
    trust_remote_code=True
)

### Payloadındaki değerleri al
input_data = sys.stdin.read()
data = json.loads(input_data) 

slice_name       = data.get("slice_name", "")
application_type = data.get("application_type", "")
slice_type       = data.get("slice_type", "")

additional_inputs = data.get("additional_inputs", {})
predictedUserCount = additional_inputs.get("predictedUserCount")
isolation          = additional_inputs.get("isolation")
scheduler          = additional_inputs.get("scheduler")
userPrompt         = additional_inputs.get("userPrompt")

########################
# 1) Prompt tanımı
########################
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


########################
# 2) Chat template → string prompt
########################
prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=False)
prompt += "\nassistant\n"

inputs  = tokenizer(prompt, return_tensors="pt")
inputs  = {k: v.to(model.device) for k, v in inputs.items()}


########################
# 3) Generate
########################
with torch.no_grad():
    output_ids = model.generate(
        **inputs,
        max_new_tokens=1200,
        do_sample=False,
    )

raw_answer = tokenizer.decode(output_ids[0], skip_special_tokens=True).strip()
print("--- RAW OUTPUT ---")
print(raw_answer)
print("------------------")

########################
# 4) JSON bloğunu akıllı çıkaran fonksiyon
########################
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

pos = raw_answer.find("assistant")
text = raw_answer[pos:] if pos != -1 else raw_answer
json_candidate = extract_first_json(text)
if not json_candidate:
    print("❗ JSON block bulunamadı.")
else:
    try:
        data = json.loads(json_candidate)
        print("\n✅ Parsed JSON:")
        print(json.dumps(data, indent=2, ensure_ascii=False))
    except Exception as e:
        print("❗ JSON parse edilemedi:", e)

