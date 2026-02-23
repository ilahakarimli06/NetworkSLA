# train_mistral_sft.py
import torch, json
from datasets import load_dataset
from transformers import AutoTokenizer, AutoModelForCausalLM, BitsAndBytesConfig
from trl import SFTTrainer, SFTConfig
from peft import LoraConfig

BASE = "mistralai/Mistral-7B-Instruct-v0.2"
DS   = "data/sft.jsonl"
OUT  = "out-sft-mistral7b"

bnb = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_use_double_quant=False,
    bnb_4bit_compute_dtype=torch.bfloat16
)

# --- Tokenizer ---
tok = AutoTokenizer.from_pretrained(BASE, use_fast=True)
tok.pad_token = tok.eos_token
tok.padding_side = "right"   # batching/masklama için tutarlı padding

# --- Model (4-bit) ---
model = AutoModelForCausalLM.from_pretrained(
    BASE,
    quantization_config=bnb,  # BitsAndBytesConfig (NF4, 4-bit) yukarıda
    device_map="auto"
)

# Gradient checkpointing ile uyum (SFTConfig'te kullanıyorsun)
model.config.use_cache = False


peft = LoraConfig(
    r=8,                         # kapasite/VRAM dengesi (attention+MLP için düşürdük)
    lora_alpha=16,               # alpha ≈ 2*r: stabil ölçek
    lora_dropout=0.10,           # küçük/alan verilerinde biçim hatalarını azaltır
    target_modules=[
        "q_proj","k_proj","v_proj","o_proj",    # Attention projeksiyonları
        "gate_proj","up_proj","down_proj"       # MLP projeksiyonları (Mistral)
    ],
    task_type="CAUSAL_LM",
    modules_to_save=["lm_head","embed_tokens"], # JSON tokenları/anahtarları için faydalı
    bias="none"
)

# Dataset mapping (geliştirilmiş)
def format_example(ex):
    # Girdi/çıktıyı tek tip JSON biçimine getir
    inp = json.dumps(ex["input"], ensure_ascii=False, separators=(',', ':'))
    out = json.dumps(ex["output"], ensure_ascii=False, separators=(',', ':'))

    # Talimat + input + sabit 'JSON:' işareti
    prompt = (
        "Return ONLY one valid JSON object. No explanations.\n"
        "Allowed keys: slice_type, selected_metrics[]. Follow units and ISO-8601 intervals.\n"
        f"INPUT: {inp}\n\n"
        "JSON:"  # response_template ile eşleşecek
    )

    # EOS ile örneği net kapat
    eos = getattr(tok, "eos_token", "")
    return {"text": f"{prompt}{out}{eos}"}

ds = (
    load_dataset("json", data_files=DS, split="train")
    .map(format_example)  # istersen num_proc=4 gibi hızlandırabilirsin
    .remove_columns(["instruction","input","output"])
)

cfg = SFTConfig(
    output_dir=OUT,
    per_device_train_batch_size=1,
    gradient_accumulation_steps=16,
    num_train_epochs=2,
    learning_rate=1e-4,
    logging_steps=10,
    bf16=True,
    max_seq_length=2048,
    gradient_checkpointing=True,
    save_strategy="epoch",
    optim="paged_adamw_8bit",         # VRAM dostu
    neftune_noise_alpha=5,            # küçük veri/formatta faydalı
    packing=True,                     # kısa örnekleri paketler
    response_template="JSON:"         # SADECE JSON’dan sonrası loss’a girer
)
trainer = SFTTrainer(
    model=model,
    tokenizer=tok,
    peft_config=peft,
    train_dataset=ds,
    dataset_text_field="text",
    args=cfg,                    # cfg içinde: response_template="JSON:", packing=True, optim="paged_adamw_8bit", neftune_noise_alpha=5 önerilmişti
    # eval_dataset=ds_val,       # (opsiyonel) validation ekleyip erken durdurma kullanmak istersen
)

# İlk eğitim
trainer.train()
# Devam/yeniden başlatma gerektiğinde:
# trainer.train(resume_from_checkpoint="out-sft-mistral7b/checkpoint-XXXX")

# LoRA adaptörlerini kaydet
trainer.save_model(OUT)
tok.save_pretrained(OUT)
print("Saved ->", OUT)

# (Opsiyonel) Dağıtımda PEFT’siz tek parça model istiyorsan “merge” gerekir.
# Not: 4-bit’te merge EDİLMEZ; tam (fp16/bf16) taban modeli yükleyip merge yapmalısın.
# 8 GB VRAM’de zor olabilir; CPU veya daha büyük GPU’da yapmak daha güvenli.

