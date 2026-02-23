#!/usr/bin/env python
"""
Domain-Adaptive Pre-Training (DAPT) with QLoRA for 8GB VRAM / ~32GB RAM

- Trains LoRA adapters on an open-weights causal LM using *unlabeled* domain text (e.g., PDF-extracted .txt files)
- Memory-conscious defaults for a single 8GB GPU
- Packs text into fixed-length blocks for efficient causal LM training (no MLM)

Quick start
-----------
1) Put your domain corpus as UTF-8 `.txt` files under a folder, e.g. `./corpus/`.
   (Tip: extract PDFs with `pymupdf` or `pdfplumber`; keep headers/pages but remove huge tables if needed.)
2) Install deps (prefer a fresh venv):
   pip install --upgrade "transformers>=4.42" datasets peft bitsandbytes accelerate sentencepiece
   # (Optional, if your GPU supports it) pip install flash-attn --no-build-isolation
3) Run:
   python train_dapt.py \
     --data_dir ./corpus \
     --model_name Qwen/Qwen2.5-3B \
     --output_dir ./dapt_qwen2p5_3b \
     --num_train_epochs 1

After training, you'll get a PEFT adapter folder you can merge or load at inference with RAG.

Notes
-----
- This script uses QLoRA (4-bit) + LoRA adapters so it fits 8GB VRAM.
- For larger models (7B), try increasing gradient_accumulation and reducing seq_len.
- DAPT = unsupervised continuation: the model learns domain style/terms; it won't learn your JSON task
  (that happens in SFT). Use both for best results.
"""

import os
import math
import argparse
import random
from pathlib import Path
from typing import List, Dict

import torch
from datasets import load_dataset, DatasetDict
from transformers import (
    AutoTokenizer,
    AutoModelForCausalLM,
    BitsAndBytesConfig,
    Trainer,
    TrainingArguments,
    DataCollatorForLanguageModeling,
    set_seed,
)
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training


def parse_args():
    p = argparse.ArgumentParser(description="DAPT with QLoRA (memory-friendly)")
    p.add_argument("--data_dir", type=str, required=True, help="Folder with .txt files (UTF-8)")
    p.add_argument("--model_name", type=str, default="Qwen/Qwen2.5-3B",
                   help="HF model id or local path (e.g., Qwen/Qwen2.5-3B or meta-llama/Llama-3.2-3B)")
    p.add_argument("--output_dir", type=str, default="./dapt_out", help="Where to save adapter")

    # Efficiency / memory knobs for 8GB VRAM
    p.add_argument("--seq_len", type=int, default=2048, help="Block size for packing")
    p.add_argument("--per_device_train_batch_size", type=int, default=1)
    p.add_argument("--gradient_accumulation_steps", type=int, default=16)
    p.add_argument("--num_train_epochs", type=float, default=1.0)
    p.add_argument("--learning_rate", type=float, default=2e-4)
    p.add_argument("--warmup_ratio", type=float, default=0.03)
    p.add_argument("--weight_decay", type=float, default=0.0)
    p.add_argument("--lr_scheduler_type", type=str, default="cosine")

    # LoRA knobs
    p.add_argument("--lora_r", type=int, default=16)
    p.add_argument("--lora_alpha", type=int, default=32)
    p.add_argument("--lora_dropout", type=float, default=0.05)
    p.add_argument("--target_modules", type=str, default="q_proj,k_proj,v_proj,o_proj",
                   help="Comma-separated module name patterns to target with LoRA")

    # Misc
    p.add_argument("--seed", type=int, default=42)
    p.add_argument("--save_steps", type=int, default=1000)
    p.add_argument("--logging_steps", type=int, default=50)
    p.add_argument("--eval_ratio", type=float, default=0.02, help="Fraction for eval split (0 disables)")
    p.add_argument("--bf16", action="store_true", help="Use bfloat16 if available")
    p.add_argument("--fp16", action="store_true", help="Use float16 if available")
    p.add_argument("--flash_attn", action="store_true", help="Use FlashAttention-2 if installed")
    p.add_argument("--resume_from_checkpoint", type=str, default=None)

    return p.parse_args()


def list_text_files(folder: str) -> List[str]:
    folder_path = Path(folder)
    if not folder_path.exists():
        raise FileNotFoundError(f"data_dir not found: {folder}")
    files = sorted(str(p) for p in folder_path.rglob("*.txt"))
    if not files:
        raise FileNotFoundError(f"No .txt files found under {folder}")
    return files


def make_dataset(data_dir: str, eval_ratio: float) -> DatasetDict:
    files = list_text_files(data_dir)
    data_files = {"train": files}
    ds = load_dataset("text", data_files=data_files)
    if eval_ratio and 0.0 < eval_ratio < 0.5:
        split = ds["train"].train_test_split(test_size=eval_ratio, seed=123)
        return DatasetDict(train=split["train"], validation=split["test"]) 
    else:
        return DatasetDict(train=ds["train"])


def get_dtype(args):
    if args.bf16 and torch.cuda.is_available() and torch.cuda.is_bf16_supported():
        return torch.bfloat16
    if args.fp16 and torch.cuda.is_available():
        return torch.float16
    # default: let model choose fp32 for CPU/offload parts
    return None


def try_flash_attn(args):
    if not args.flash_attn:
        return None
    try:
        return "flash_attention_2"
    except Exception:
        return None


def tokenize_and_pack(tokenizer, ds, seq_len: int):
    def tokenize_fn(examples):
        # Join lines with double newline to preserve paragraph breaks
        texts = [t if isinstance(t, str) else "" for t in examples["text"]]
        return tokenizer(texts, return_special_tokens_mask=False)

    tokenized = ds.map(
        tokenize_fn,
        batched=True,
        num_proc=max(1, os.cpu_count()//2),
        remove_columns=ds["train"].column_names,
        desc="Tokenizing",
    )

    # Group texts into fixed-size blocks (causal LM continuation)
    def group_texts(examples):
        concatenated = {k: sum(examples[k], []) for k in examples.keys()}
        total_len = len(concatenated["input_ids"])  
        total_len = (total_len // seq_len) * seq_len
        result = {
            k: [t[i : i + seq_len] for i in range(0, total_len, seq_len)]
            for k, t in concatenated.items()
        }
        result["labels"] = result["input_ids"].copy()
        return result

    lm_ds = tokenized.map(
        group_texts,
        batched=True,
        num_proc=1,  # grouping is memory-heavy; keep single-proc
        desc=f"Packing into blocks of {seq_len}",
    )
    return lm_ds


def main():
    args = parse_args()
    set_seed(args.seed)

    attn_impl = try_flash_attn(args)

    # Tokenizer
    tokenizer = AutoTokenizer.from_pretrained(args.model_name, use_fast=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    # 4-bit quantization config
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=torch.bfloat16 if torch.cuda.is_available() and torch.cuda.is_bf16_supported() else torch.float16,
        bnb_4bit_quant_type="nf4",
    )

    # Base model (QLoRA-ready)
    model = AutoModelForCausalLM.from_pretrained(
        args.model_name,
        quantization_config=bnb_config,
        torch_dtype=get_dtype(args),
        device_map="auto",
        attn_implementation=attn_impl,
    )

    model = prepare_model_for_kbit_training(model, use_gradient_checkpointing=True)

    # LoRA
    target_modules = [m.strip() for m in args.target_modules.split(",") if m.strip()]
    peft_cfg = LoraConfig(
        r=args.lora_r,
        lora_alpha=args.lora_alpha,
        lora_dropout=args.lora_dropout,
        target_modules=target_modules,
        bias="none",
        task_type="CAUSAL_LM",
    )
    model = get_peft_model(model, peft_cfg)

    # Data
    raw_ds = make_dataset(args.data_dir, args.eval_ratio)
    lm_ds = tokenize_and_pack(tokenizer, raw_ds, args.seq_len)

    # Collator (no MLM, just causal LM continuation)
    collator = DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False)

    # Training args
    has_val = "validation" in lm_ds
    targs = TrainingArguments(
        output_dir=args.output_dir,
        per_device_train_batch_size=args.per_device_train_batch_size,
        gradient_accumulation_steps=args.gradient_accumulation_steps,
        num_train_epochs=args.num_train_epochs,
        learning_rate=args.learning_rate,
        warmup_ratio=args.warmup_ratio,
        weight_decay=args.weight_decay,
        lr_scheduler_type=args.lr_scheduler_type,
        logging_steps=args.logging_steps,
        save_steps=args.save_steps,
        save_total_limit=2,
        bf16=(get_dtype(args) == torch.bfloat16),
        fp16=(get_dtype(args) == torch.float16),
        optim="paged_adamw_8bit",  # memory-friendly optimizer
        report_to=["none"],
        gradient_checkpointing=True,
        ddp_find_unused_parameters=False,
        per_device_eval_batch_size=1,
        eval_accumulation_steps=8,
    )

    trainer = Trainer(
        model=model,
        args=targs,
        train_dataset=lm_ds["train"],
        eval_dataset=lm_ds.get("validation"),
        data_collator=collator,
        tokenizer=tokenizer,
    )

    # Train
    trainer.train(resume_from_checkpoint=args.resume_from_checkpoint)

    # Save FIRST (avoid loss if eval OOMs)
    trainer.save_model(args.output_dir)
    tokenizer.save_pretrained(args.output_dir)
    print("Saved adapter to:", args.output_dir)

    # Safe one-shot eval
    if has_val:
        try:
            import gc
            gc.collect()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            metrics = trainer.evaluate()
            print("Eval metrics:", metrics)
        except Exception as e:
            if "CUDA out of memory" in str(e):
                print("[WARN] OOM during evaluation — skipping eval.")
            else:
                raise


if __name__ == "__main__":
    main()

