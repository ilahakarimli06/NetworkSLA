# llm-service – Requirement Generation LLM Service

Bu klasör, 5G network slice gereksinimlerini otomatik üretmek için kullanılan LLM tabanlı servis ve eğitim scriptlerini içerir.

---

## 1. Genel Mimari

- **Amaç**: Kullanıcıdan gelen slice açıklamasına göre, SLA/metrics tarafında kullanılacak yapılandırılmış bir JSON (ör. `selected_metrics`) üretmek.
- **Eğitim aşaması**:
  - `train_dapt.py`: Qwen tabanlı modeli domain metni ile **DAPT** (Domain-Adaptive Pre-Training) yapar.
  - `train_mistral_sft.py`: Mistral modelini örnek giriş/çıkış JSON’ları ile **SFT** (Supervised Fine-Tuning) yapar.
  - Bu adımlar sonrasında oluşturduğun veya birleştirdiğin model klasörünü (örn. `final_qwen2p5_3b_dapt_sft_merged`) üretirsin.
- **Servis aşaması**:
  - `server.py`: Fine-tune edilmiş modeli yükler ve FastAPI ile `/infer` endpoint’ini açar.
  - `SlicingApi` backend’i, bu endpoint’e HTTP POST ile istek atarak gereksinim JSON’unu alır.

Profil seçimi / en uygun SLA profilini bulma işi C# tarafındaki `ProfileMatchingService`’te yapılır; buradaki LLM sadece metrikleri önerir.

---

## 2. server.py – FastAPI Servisi

- Model yolu:

  ```python
  MODEL_PATH = "/mnt/c/Users/kilah/final_qwen2p5_3b_dapt_sft_merged"
  ```

  Kendi ortamına göre bu path’i güncellemen gerekebilir (ör. WSL kullanmıyorsan).

- Endpoint:

  ```text
  POST /infer
  ```

- Beklenen istek şeması (backend ile uyumlu):

  ```json
  {
    "slice_name": "MySlice",
    "application_type": "videoStreaming",
    "slice_type": "eMBB",
    "userPrompt": "yüksek çözünürlüklü video streaming için dilim",
    "additional_inputs": {
      "predictedUserCount": 1000,
      "isolation": "medium",
      "scheduler": "RR"
    }
  }
  ```

- Çalıştırma (geliştirme ortamında):

  ```bash
  cd llm-service
  uvicorn server:app --host 0.0.0.0 --port 8000
  ```

`SlicingApi` içindeki `RequirementsGenerationService`, varsayılan olarak bu servise `http://<host>:8000/infer` adresinden istek atar.

---

## 3. test.py – Lokal Test Scripti

`test.py`, aynı modeli kullanarak stdin üzerinden JSON alıp çıktıyı terminalde görsel olarak incelemek için tasarlanmıştır.

Örnek kullanım:

```bash
cd llm-service
python test.py << 'EOF'
{
  "slice_name": "TestSlice",
  "application_type": "videoStreaming",
  "slice_type": "eMBB",
  "additional_inputs": {
    "predictedUserCount": 500,
    "isolation": "high",
    "scheduler": "WRR",
    "userPrompt": "Şehir içi yoğun video streaming için dilim"
  }
}
EOF
```

Bu komut:
- Model prompt’unu oluşturur,
- Yanıtı üretir,
- İçinden ilk geçerli JSON bloğunu çıkarıp pretty‑print eder.

---

## 4. train_dapt.py – Domain-Adaptive Pre-Training (Qwen)

- **Girdi**: Düz metin `.txt` dosyaları (örnek: PDF’lerden çıkarılmış alan dokümanı).
- **Amaç**: Modeli senin domain’ine (terminoloji, stil) alıştırmak.

Örnek kullanım:

```bash
cd llm-service
python train_dapt.py \
  --data_dir ./corpus \
  --model_name Qwen/Qwen2.5-3B \
  --output_dir ./dapt_qwen2p5_3b \
  --num_train_epochs 1
```

Buradan çıkan adapter klasörünü daha sonra SFT ile birleştirebilir veya ayrı yükleyebilirsin.

---

## 5. train_mistral_sft.py – Supervised Fine-Tuning (Mistral)

- **Girdi**: `data/sft.jsonl` içinde, her satırda:

  ```json
  {
    "instruction": "...",
    "input": { ... },
    "output": { ... }
  }
  ```

- Script, bu veriyi JSON giriş/çıkış formatına uygun tek satırlık `text` haline getirir ve:
  - 4‑bit quantize edilmiş Mistral 7B modeline,
  - LoRA adapterleriyle SFT uygular.

Örnek kullanım:

```bash
cd llm-service
python train_mistral_sft.py
```

Eğitim sonunda:

- Model/adapter çıktıları `out-sft-mistral7b/` klasörüne kaydedilir.

> Not: Depolama ve VRAM limitleri nedeniyle bu klasörü genelde Git’e almamak daha iyidir (bkz. `.gitignore`).

---

## 6. Git ve Büyük Dosyalar

- Kök `.gitignore`, büyük model ve ağırlık dosyalarını (örn. `*.pt`, `*.bin`, `*.safetensors`, `*.ckpt`, `*.zip`) ignore edecek şekilde yapılandırılmıştır.
- İhtiyaca göre, eğitim çıktıları için şu klasörler de eklenebilir:
  - `llm-service/data/`
  - `llm-service/out*/`

Model klasörlerini ve zip arşivlerini Git yerine lokal disk, ayrı bir disk veya model hub’larda (HF Hub vb.) saklaman önerilir.

