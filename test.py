from transformers import AutoModelForCausalLM, AutoTokenizer 
import torch, json, sys
import time

print("==PY START==", file=sys.stderr, flush=True)

print("== PYTHON STARTED ==", file=sys.stderr, flush=True)
print("step1 ok", file=sys.stderr, flush=True)

print("DEBUG: Script started")  # stdout'a yaz
start_time = time.time()

MODEL_PATH = "/mnt/c/Users/kilah/final_qwen2p5_3b_dapt_sft_merged"
print(f"DEBUG: Model path: {MODEL_PATH}")  # stdout'a yaz
print("step2 ok", file=sys.stderr, flush=True)

print("DEBUG: Starting tokenizer loading...")  # stdout'a yaz
tokenizer_start = time.time()
tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH, trust_remote_code=True)
tokenizer_time = time.time() - tokenizer_start
print(f"DEBUG: Tokenizer loaded in {tokenizer_time:.2f} seconds")  # stdout'a yaz
print("step3 ok", file=sys.stderr, flush=True)

print("DEBUG: Starting model loading...")  # stdout'a yaz
model_start = time.time()
model     = AutoModelForCausalLM.from_pretrained(
    MODEL_PATH,
    torch_dtype="float16",
    device_map={"": "cuda:0"},
    trust_remote_code=True
)
model_time = time.time() - model_start
print(f"DEBUG: Model loaded in {model_time:.2f} seconds")  # stdout'a yaz
print("step4 ok", file=sys.stderr, flush=True)

print("DEBUG: Model and tokenizer loaded successfully")  # stdout'a yaz

#######################
# 👇 .NET → stdin'den JSON input al
#######################
print("DEBUG: Starting to read from stdin")  # stdout'a yaz
stdin_start = time.time()
raw_input = sys.stdin.read()
print("==AFTER READ==", file=sys.stderr, flush=True)
stdin_time = time.time() - stdin_start
print(f"DEBUG: Stdin read in {stdin_time:.2f} seconds")  # stdout'a yaz
print(f"DEBUG: Input length: {len(raw_input)} characters")  # stdout'a yaz
print("step5 ok", file=sys.stderr, flush=True)

print("DEBUG: Parsing JSON input...")  # stdout'a yaz
json_start = time.time()
data = json.loads(raw_input)  # frontenden payload
json_time = time.time() - json_start
print(f"DEBUG: JSON parsed in {json_time:.2f} seconds")  # stdout'a yaz
print("step6 ok", file=sys.stderr, flush=True)

# Frontend payloadındaki değerleri al
slice_name       = data.get("slice_name", "")
application_type = data.get("application_type", "")
slice_type       = data.get("slice_type", "")
userPrompt       = data.get("userPrompt", "")

additional_inputs = data.get("additional_inputs", {})
predictedUserCount = additional_inputs.get("predictedUserCount")
isolation          = additional_inputs.get("isolation")
scheduler          = additional_inputs.get("scheduler")

########################
# 1) Prompt tanımı (HİÇ DEĞİŞMEDİ!)
########################
print("DEBUG: Preparing prompt messages...")  # stdout'a yaz
prompt_start = time.time()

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
                "userPrompt": userPrompt
            }, ensure_ascii=False)
        )
    }
]

prompt_time = time.time() - prompt_start
print(f"DEBUG: Prompt prepared in {prompt_time:.2f} seconds")  # stdout'a yaz

########################
# 2) Chat template → string prompt
########################
print("DEBUG: Applying chat template...")  # stdout'a yaz
template_start = time.time()
prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=False)
prompt += "\nassistant\n"
template_time = time.time() - template_start
print(f"DEBUG: Chat template applied in {template_time:.2f} seconds")  # stdout'a yaz

print("DEBUG: Tokenizing input...")  # stdout'a yaz
tokenize_start = time.time()
inputs  = tokenizer(prompt, return_tensors="pt")
inputs  = {k: v.to(model.device) for k, v in inputs.items()}
tokenize_time = time.time() - tokenize_start
print(f"DEBUG: Input tokenized in {tokenize_time:.2f} seconds")  # stdout'a yaz

########################
# 3) Generate
########################
print("DEBUG: Starting LLM generation...")  # stdout'a yaz
print("step7 ok", file=sys.stderr, flush=True)
generation_start = time.time()
with torch.no_grad():
    output_ids = model.generate(
        **inputs,
        max_new_tokens=600,
        do_sample=False,
    )
generation_time = time.time() - generation_start
print(f"DEBUG: LLM generation completed in {generation_time:.2f} seconds")  # stdout'a yaz
print("step8 ok", file=sys.stderr, flush=True)

print("DEBUG: Decoding output...")  # stdout'a yaz
decode_start = time.time()
raw_answer = tokenizer.decode(output_ids[0], skip_special_tokens=True).strip()
decode_time = time.time() - decode_start
print(f"DEBUG: Output decoded in {decode_time:.2f} seconds")  # stdout'a yaz
print(f"DEBUG: Raw answer length: {len(raw_answer)} characters")  # stdout'a yaz
print("step9 ok", file=sys.stderr, flush=True)

########################
# 4) JSON bloğunu akıllı çıkaran fonksiyon
########################
print("DEBUG: Starting JSON extraction...")  # stdout'a yaz
extraction_start = time.time()

def extract_first_json(text):
    depth = 0; start = None
    for i, ch in enumerate(text):
        if ch == '{':
            if start is None: start = i
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0 and start is not None:
                return text[start:i+1]
    return None

pos = raw_answer.find("assistant")
text = raw_answer[pos:] if pos != -1 else raw_answer
json_candidate = extract_first_json(text)
extraction_time = time.time() - extraction_start
print(f"DEBUG: JSON extraction completed in {extraction_time:.2f} seconds")  # stdout'a yaz

if not json_candidate:
    print("❗ JSON block bulunamadı.")  # stdout'a yaz
    print("DEBUG: Raw answer was:")  # stdout'a yaz
    print(raw_answer)  # stdout'a yaz
else:
    try:
        print("DEBUG: Parsing extracted JSON...")  # stdout'a yaz
        parse_start = time.time()
        result = json.loads(json_candidate)
        parse_time = time.time() - parse_start
        print(f"DEBUG: JSON parsed in {parse_time:.2f} seconds")  # stdout'a yaz
        
        print("DEBUG: Sending final result to stdout")  # stdout'a yaz
        print(json.dumps(result, ensure_ascii=False))
        
        total_time = time.time() - start_time
        print(f"DEBUG: Total script execution time: {total_time:.2f} seconds")  # stdout'a yaz
        print("DEBUG: Script completed successfully")  # stdout'a yaz
        print("step10 ok", file=sys.stderr, flush=True)
        
    except Exception as e:
        print("❗ JSON parse edilemedi:", e)  # stdout'a yaz
        print("DEBUG: JSON candidate was:")  # stdout'a yaz
        print(repr(json_candidate))  # stdout'a yaz



{
  "slice_type": null | "URLLC" | "eMBB" | "mMTC",
  "inferred_use_case": string | null,
  "selected_metrics": [
    {
      "metric_type": string,  // CANONICAL_METRICS'den biri
      "metric_name": string,  // snake_case format
      "target_value": number,
      "unit": string,  // ASCII units: ms, %, kbps, MHz
      "measurement_interval": string,  // ISO-8601: PT1H, P1M, P1D
      "direction": "minimize" | "maximize" | "match",
      "source_hint": string,
    }
  ],
  "recommendations": [string]
}