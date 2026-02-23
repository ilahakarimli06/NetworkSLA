# SlicingApi – Network Slicing Backend (ASP.NET Core 9)

> **Kısa Özet (TR)**: 5G ağ dilimlerini (network slices) ve bunlara ait SLA profillerini yönetmek, gereksinim üretmek ve uygun profilleri otomatik eşleştirmek için geliştirilmiş ASP.NET Core 9 tabanlı Web API’dir.

> **Short Summary (EN)**: An ASP.NET Core 9 Web API that manages 5G network slices and their SLA profiles, generates requirements, and performs automatic profile matching.

---

## 1. Key Capabilities

- **Network Slice Management**
  - Slice CRUD işlemleri
  - Hibrit oluşturma modları
  - Coverage area & capacity doğrulama

- **SLA Profile Management**
  - SLA profilleri ve hedef metriklerin yönetimi
  - Profil durumları ve kategorileri

- **Requirements & Profile Matching**
  - Uygulama tipine göre otomatik QoS gereksinimi üretme
  - Mevcut SLA profilleriyle profil eşleştirme
  - Profil skorlaması ve “Recommended” profil seçimi  
    (detaylar için `PROFILE_MATCHING_README.md`)

- **Extensibility**
  - AutoMapper, EF Core, PostgreSQL
  - Opsiyonel harici Python/LLM servis entegrasyonu (ör. FastAPI tabanlı `server.py`)

---

## 2. Technology Stack

- **Runtime**: .NET **9.0**
- **Framework**: ASP.NET Core Web API
- **ORM**: Entity Framework Core (Npgsql provider)
- **Database**: PostgreSQL
- **Mapping**: AutoMapper
- **Testing**: xUnit, Moq (`SlicingApi.Tests`)

`SlicingApi.csproj` içindeki paketler:

- `Microsoft.EntityFrameworkCore`
- `Npgsql.EntityFrameworkCore.PostgreSQL`
- `Microsoft.AspNetCore.OpenApi`
- `AutoMapper`, `AutoMapper.Extensions.Microsoft.DependencyInjection`

---

## 3. Requirements

- **.NET SDK**: 9.0 veya üzeri
- **Database**: PostgreSQL erişimi
- İsteğe bağlı: Python/LLM servisi için uygun Python ortamı (örn. FastAPI ile çalışan `server.py`)

---

## 4. Configuration

### 4.1. Database Connection

Connection string tipik olarak aşağıdaki yerlerden biri üzerinden yapılandırılır:

- `appsettings.json` / `appsettings.Development.json`
- Ortam değişkenleri

Örnek bir PostgreSQL connection string (temsilî):

```jsonc
"ConnectionStrings": {
  "DefaultConnection": "Host=localhost;Port=5432;Database=network_slicing;Username=postgres;Password=your_password"
}
```

### 4.2. Enum Mapping

`Program.cs` içerisinde, C# enum tipleri PostgreSQL enum tipleriyle eşleştirilir (ör. `priority_level`, `isolation_level`, `traffic_profile` vb.). Bu sayede veritabanı ve kod tarafında güçlü tip desteği korunur.

---

## 5. Running the API

Repo kök klasöründen:

```bash
cd SlicingApi
dotnet restore
dotnet run
```

Varsayılan geliştirme senaryosunda:

- API, Vite dev server tarafından `http://localhost:5271` adresine proxy edilir (bkz. `slice-control-panel/vite.config.js`).
- Frontend, `/api/...` isteklerini bu adrese yönlendirir.

> Gerçek portlar `launchSettings.json` veya çevresel ayarlara göre değişebilir; Vite proxy hedefi ile uyumlu olduğundan emin olun.

---

## 6. Database & Migrations

Proje Entity Framework Core kullanır. Tipik bir akış:

1. Model değişikliklerini kod tarafında yapın.
2. Yeni migration oluşturun (eğer EF CLI kullanıyorsanız):

   ```bash
   dotnet ef migrations add <MigrationName> -p SlicingApi
   ```

3. Veritabanını güncelleyin:

   ```bash
   dotnet ef database update -p SlicingApi
   ```

> Not: EF CLI komutları için `dotnet-ef` global tool’un kurulu olması gerekir ve gerçek proje/migration isimleri sizin yapınıza göre değişebilir.

---

## 7. Main Endpoints (High Level)

Gerçek route’lar controller attribute’larına bağlıdır, ancak yüksek seviyede:

- **Network Slices**
  - Controller: `SlicesController`
  - Örnek route grubu: `/api/Slices/...`
  - Amaç: network slice CRUD ve durum yönetimi

- **Profile Matching**
  - Controller: `ProfileMatchingController`
  - Route örnekleri:
    - `POST /api/ProfileMatching/find-best-matches`
    - `POST /api/ProfileMatching/{profileId}/evaluate`
  - Amaç: verilen gereksinimlere göre SLA profillerini skorlamak ve en iyi eşleşmeyi önermek  
    (detaylar: `../PROFILE_MATCHING_README.md`)

Diğer domain alanları için ek controller’lar bulunabilir; ayrıntı için `Controllers/` ve `Services/` klasörlerini inceleyin.

---

## 8. Tests

Backend testleri `SlicingApi.Tests` projesindedir.

Repo kökünden:

```bash
dotnet test SlicingApi.Tests/SlicingApi.Tests.csproj
```

Bu komut tüm unit/integration testleri (tanımlıysa) çalıştırır.

---

## 9. Python / LLM Integration (Optional)

Bu API, gereksinim üretimi için **harici bir Python servisine** HTTP isteği atar.

- `RequirementsGenerationService`, şu anda aşağıdaki adrese `POST` yapacak şekilde kodlanmış durumda:
  - `http://172.19.145.168:8000/infer`
- Bu endpoint, FastAPI tabanlı bir `server.py` uygulaması tarafından sağlanır.

Tipik entegrasyon akışı:

1. Python sanal ortamı oluşturma (`python -m venv .venv` vb.)
2. Gerekli paketleri yükleme (ör. `transformers`, `torch`, `fastapi`, `uvicorn` vb.)
3. LLM modelini yükleyen ve `/infer` endpoint’i tanımlayan `server.py` dosyasını çalıştırma:

   ```bash
   uvicorn server:app --host 0.0.0.0 --port 8000
   ```

4. .NET tarafında:
   - Ya `RequirementsGenerationService` içindeki hard‑coded URL’yi,
   - Ya da `PythonServiceOptions` konfigürasyonunu
   
   kendi ortamınıza uygun BaseUrl/port ile güncelleyin.

> Not: Şu anki kodda URL doğrudan `RequirementsGenerationService` içinde sabitlenmiş durumda; uzun vadede `PythonServiceOptions` kullanarak konfigüre edilebilir hale getirmeniz önerilir.

---

## 10. Related Documentation

- **Repo genel dokümanı**: `../README.md`
- **Profil eşleştirme modülü (detaylı)**: `../PROFILE_MATCHING_README.md`
- **Frontend – Slice Control Panel**: `../slice-control-panel/README.md`

