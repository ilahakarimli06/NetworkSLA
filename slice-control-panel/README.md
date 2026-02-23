# Slice Control Panel (Frontend)

> **Kısa Özet (TR)**: React, Vite ve Tailwind CSS ile geliştirilmiş, 5G ağ dilimlerini ve SLA profillerini yönetmek için modern bir web arayüzüdür. `SlicingApi` backend’i ile `/api` endpoint’leri üzerinden haberleşir.

> **Short Summary (EN)**: A modern React + Vite + Tailwind CSS frontend for managing 5G network slices and SLA profiles, talking to the `SlicingApi` backend via `/api` endpoints.

---

## 1. Features

- **Modern UI**: Tailwind CSS ve Radix UI (via shadcn‑style components) ile modern, responsive arayüz
- **Backend Integration**: Vite dev proxy ile `/api` isteklerini .NET backend’e yönlendirme
- **Typed API Layer**: TypeScript tabanlı tipler ve yardımcı fonksiyonlar
- **Form & Validation**: React Hook Form + Zod ile gelişmiş form deneyimi
- **Charts & Dashboards**: Recharts ile görselleştirme

---

## 2. Tech Stack

- **Framework**: React **18**
- **Bundler/Dev Server**: Vite **5**
- **Language**: TypeScript
- **Styling**: Tailwind CSS, utility‑first yaklaşım
- **UI Primitives**: Radix UI tabanlı bileşenler
- **Routing**: React Router DOM
- **Forms**: React Hook Form + Zod
- **Charts**: Recharts

> Not: Versiyonlar için gerçek değerler `package.json` dosyasında esas alınmalıdır.

---

## 3. Requirements

- **Node.js**: 18+ (LTS önerilir)
- **npm**: Node ile beraber gelen sürüm
- Çalışan bir backend API (`SlicingApi`) – varsayılan olarak `http://localhost:5271`

---

## 4. Installation & Setup

### 4.1. Install Dependencies

Repo kök klasöründen:

```bash
cd slice-control-panel
npm install
```

### 4.2. Development Server

```bash
npm run dev
```

Varsayılan adres:

- Frontend: `http://localhost:5173`

Vite konfigürasyonunda (`vite.config.js`) aşağıdaki proxy tanımı kullanılır:

```js
server: {
  port: 5173,
  host: true,
  cors: true,
  proxy: {
    '/api': {
      target: 'http://localhost:5271',
      changeOrigin: true,
      secure: false
    }
  }
}
```

Bu sayede frontend’ten `/api/...` şeklinde yapılan çağrılar otomatik olarak .NET backend’ine yönlendirilir.

---

## 5. Available Scripts

`package.json` içindeki temel script’ler:

- **`npm run dev`**  
  Vite geliştirme sunucusunu başlatır (HMR ile).

- **`npm run build`**  
  Production build üretir (`dist/` klasörü).

- **`npm run preview`**  
  Production build’i lokal olarak önizlemek için küçük bir sunucu açar.

- **`npm run lint`**  
  TypeScript/React kodu üzerinde ESLint çalıştırır.

---

## 6. Project Structure (High Level)

Tipik yüksek seviye yapı (dosya isimleri projedeki gerçek hiyerarşiyle uyumlu olacak şekilde ayarlanmıştır):

```text
slice-control-panel/
├─ src/
│  ├─ api/            # Backend API çağrı yardımcıları
│  ├─ components/     # Paylaşılan UI bileşenleri
│  ├─ pages/          # Sayfa düzeyi bileşenler / routing hedefleri
│  ├─ types/          # Ortak TypeScript tipleri (ör. API tipleri)
│  ├─ lib/            # Yardımcı fonksiyonlar, util katmanı
│  ├─ hooks/          # Özel React hook’ları (varsa)
│  ├─ App.tsx         # Uygulama kök bileşeni
│  └─ main.tsx        # React entry point
├─ public/            # Statik dosyalar
├─ vite.config.js     # Vite konfigürasyonu (proxy dahil)
└─ package.json       # Bağımlılıklar ve script’ler
```

Gerçek klasör yapısı, bu iskelet ile büyük oranda uyumludur; ayrıntılar için `src/` altını inceleyebilirsiniz.

---

## 7. Backend Integration

- Tüm backend çağrıları `/api` prefix’i üzerinden yapılır (ör. `/api/ProfileMatching/...`).
- Dev ortamında istekler Vite proxy ile `http://localhost:5271` adresindeki `SlicingApi` servisine iletilir.
- Backend API’nin ayrıntılı dokümantasyonu için `SlicingApi/README.md` ve profil eşleştirme için `PROFILE_MATCHING_README.md` dosyalarına bakabilirsiniz.

---

## 8. Related Documentation

- **Repo genel dokümanı**: `../README.md`
- **Backend API**: `../SlicingApi/README.md`
- **Profile Matching modülü**: `../PROFILE_MATCHING_README.md`

