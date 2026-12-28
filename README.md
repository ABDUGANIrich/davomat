# Davomat — Xodimlar davomatini boshqarish tizimi

Ushbu MVP ilova tashkilot xodimlarining ishga kelishi va ketishini **QR-kod** va **GPS (Haversine)** orqali nazorat qilish uchun **Next.js (App Router)**, **TypeScript**, **React MUI**, **PostgreSQL (Supabase)** va **Capacitor (Android APK)** asosida yaratilgan.

## Asosiy imkoniyatlar

- **100% o'zbek tilidagi interfeys:** Barcha tugmalar, xabarlar, jadvallar, QR-kartalar va Excel hisobot ustunlari to'liq o'zbek tilida.
- **Alohida rol va autentifikatsiya:** `admins` va `employees` alohida jadvallarda saqlanadi, alohida `HttpOnly` JWT sessiyalardan foydalanadi (7 kun).
- **06:00 mantiqiy kun almashinuvi:** `Asia/Tashkent` (UTC+5) vaqt mintaqasi bo'yicha har kuni 06:00 dan yangi ish sanasi boshlanadi.
- **3 bosqichli server tekshiruvi (`Kirish` va `Chiqish`):**
  1. Stol egaligi (`desk_code` xodimga tegishli ekanligi).
  2. Ofis radiusi (Haversine formulasi bo'yicha `<= radius_meters`).
  3. Takroriy belgilashdan himoya.
- **Mobil qurilmalar uchun qulay:**
  - Android uchun **Capacitor** orqali `.apk` yig'iladi.
  - iPhone (Safari) foydalanuvchilari uchun `public/manifest.json` orqali **"Bosh ekranga qo'shish" (PWA)** qo'llab-quvvatlanadi.

---

## 1. Loyihani ishga tushirish va ma'lumotlar bazasini sozlash

### 1.1. Muhit o'zgaruvchilari (`.env.local`)

`.env.example` faylidan nusxa oling va qiymatlarni to'ldiring:

```bash
cp .env.example .env.local
```

Asosiy o'zgaruvchilar:

- `DATABASE_URL` — Supabase yoki PostgreSQL ulanish satri.
- `DATABASE_SSL` — Supabase uchun `"true"`, lokal PostgreSQL uchun `"false"`.
- `JWT_SECRET` — kamida 32 belgili tasodifiy maxfiy kalit.
- `ADMIN_USERNAME` va `ADMIN_PASSWORD` — boshlang'ich administrator logini va paroli.
- `OFFICE_NAME`, `OFFICE_LATITUDE`, `OFFICE_LONGITUDE`, `OFFICE_RADIUS_METERS` — boshlang'ich ofis koordinatalari.
- `CAPACITOR_SERVER_URL` — joylashtirilgan jonli HTTPS manzil (masalan: `https://davomat.example.uz`).

### 1.2. `schema.sql` ni ishga tushirish

Supabase SQL Editor'ga yoki `psql` ga `schema.sql` mazmunini bajaring:

```bash
psql "$DATABASE_URL" -f schema.sql
```

### 1.3. Administrator va boshlang'ich ofisni yaratish (`seed.ts`)

```bash
pnpm install
pnpm seed
```

Bu buyruq `.env.local` dagi `ADMIN_USERNAME` va `ADMIN_PASSWORD` bo'yicha administrator akkauntini va agar mavjud bo'lmasa, boshlang'ich ofis joylashuvini yaratadi.

---

## 2. Ilovani ishga tushirish va joylashtirish (Deploy)

Lokal ishga tushirish:

```bash
pnpm dev
```

Production build va tekshirish:

```bash
pnpm typecheck
pnpm build
pnpm start
```

Ilovani Vercel, Railway, Render yoki o'zingizning VPS serveringizga HTTPS bilan joylashtiring va barcha `.env.local` o'zgaruvchilarini hosting sozlamalariga kiriting.

> **Muhim:** Mobil kamera (QR skaner) va GPS faqat **HTTPS** (yoki lokalda `localhost`) orqali ishlaydi.

---

## 3. Android `.apk` yig'ish (Capacitor)

Android ilova jonli joylashtirilgan HTTPS veb-saytni WebView ichida ochadi (`capacitor.config.ts`). Shunday qilib, bitta kod bazasi ham Android `.apk`, ham iPhone brauzer foydalanuvchilariga xizmat qiladi.

### 3.1. Domen manzilini sozlash

`.env.local` yoki terminalda `CAPACITOR_SERVER_URL` ni o'rnating (yoki `capacitor.config.ts` dagi placeholder'ni almashtiring):

```bash
export CAPACITOR_SERVER_URL="https://davomat.example.uz"
```

### 3.2. Android loyihasini qo'shish

```bash
npx cap add android
```

### 3.3. Ruxsatlarni `AndroidManifest.xml` ga qo'shish

`android/app/src/main/AndroidManifest.xml` faylida `<manifest>` tegi ichida quyidagi ruxsatlar mavjudligini tekshiring / qo'shing:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

<uses-feature android:name="android.hardware.camera" android:required="false" />
<uses-feature android:name="android.hardware.location.gps" android:required="false" />
```

### 3.4. Sinxronlash va `.apk` yig'ish

```bash
npx cap sync android
```

Android Studio orqali ochib `.apk` yaratish:

```bash
npx cap open android
```

Android Studio'da: **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.

Yoki terminal (Gradle) orqali debug APK yig'ish:

```bash
cd android
./gradlew assembleDebug
```

Tayyor APK fayli: `android/app/build/outputs/apk/debug/app-debug.apk`.
