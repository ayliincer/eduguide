# EduGuide PDR

Okul rehber öğretmenleri (psikolojik danışmanlar) için mobil uygulama. Sınıfları ve öğrencileri tek yerde tutar, kâğıt gözlem formlarını ve anketleri telefon kamerasıyla tarayıp yapay zekâ ile dijital kayda çevirir, riskli öğrencileri öne çıkarır.

> Uygulama öğrencilere ait hassas veriler (gözlem notları, risk değerlendirmeleri) işler. Kurulumdaki [güvenlik](#güvenlik) adımlarını atlamayın.

## Özellikler

- **Uzman hesabı:** E-posta ve şifreyle kayıt/giriş, girişte e-postaya gönderilen 6 haneli doğrulama kodu, şifre sıfırlama.
- **Sınıflar ve öğrenciler:** Sınıf oluşturma, sınıfa öğrenci ekleme, öğrenci bazında risk durumu.
- **Form tarama:** Gözlem formu kameradan çekilir. Gemini formdaki alanları okur, öğrenci numarası ya da adıyla sınıftaki öğrenciyle eşleştirir ve gözlem kaydı oluşturur.
- **Anket analizi:** Öğrenci sayfasından fotoğraf veya PDF olarak yüklenen Likert/sosyometri formları puanlanır, kısa bir uzman yorumu üretilir.
- **Sonuçlar:** Sınıfın kategori ortalamaları, uyumu %40'ın altında kalan öğrencilerin listesi, Excel'e aktarma.
- **Panel ve profil:** Günlük özet, hızlı işlemler, sınıf/öğrenci/tarama sayıları, profil fotoğrafı.

## Teknolojiler

| Katman | Kullanılan |
|---|---|
| Mobil uygulama | Expo 54, React Native 0.81, Expo Router, TypeScript |
| Veri ve kimlik doğrulama | Firebase Authentication, Cloud Firestore |
| Yapay zekâ | Google Gemini API (görsel ve PDF analizi) |
| E-posta doğrulama kodu | EmailJS |
| Backend (isteğe bağlı) | Node.js, Express 5, MySQL, Tesseract.js |

## Kurulum

### Gereksinimler

- [Node.js](https://nodejs.org) 20.19.4 veya üzeri
- Telefonda [Expo Go](https://expo.dev/go) uygulaması ya da Android emülatörü
- Bir Firebase projesi (Authentication'da *E-posta/Şifre* açık, Firestore oluşturulmuş)
- Bir [Gemini API anahtarı](https://aistudio.google.com/apikey)

### 1. Projeyi indirin ve paketleri kurun

```bash
git clone https://github.com/ayliincer/eduguide.git
cd eduguide
npm install
```

### 2. Ortam değişkenlerini tanımlayın

Proje kökünde `.env` dosyası oluşturun:

```env
EXPO_PUBLIC_GEMINI_API_KEY=gemini-api-anahtariniz
EXPO_PUBLIC_GEMINI_MODEL=gemini-flash-latest
```

`EXPO_PUBLIC_GEMINI_MODEL` isteğe bağlıdır; yazılmazsa `gemini-flash-latest` kullanılır. `.env` dosyası `.gitignore` içindedir, GitHub'a yüklenmez. Anahtarı kimseyle paylaşmayın.

### 3. Firebase bağlantısı

Firebase proje ayarları [`utils/firebaseConfig.ts`](utils/firebaseConfig.ts) içindedir. Kendi projenizi kullanacaksanız Firebase konsolundaki *Proje ayarları → Web uygulaması* bilgilerini buraya yazın, [`.firebaserc`](.firebaserc) içindeki proje kimliğini de değiştirin.

### 4. Firestore güvenlik kurallarını yayınlayın

[`firestore.rules`](firestore.rules) dosyası her öğretmenin yalnızca kendi sınıflarına ve öğrencilerine erişmesini sağlar. **Kurallar yayınlanmadan veritabanı herkese açık kalabilir.**

Firebase konsolundan: *Firestore Database → Rules* sekmesine dosyanın içeriğini yapıştırıp *Publish*'e basın.

Ya da terminalden:

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules
```

### 5. Uygulamayı çalıştırın

```bash
npx expo start
```

Terminalde çıkan QR kodu telefondaki Expo Go ile okutun.

Android emülatöründe açmak için:

```bash
npx expo start --android
```

Tarayıcıda açmak için (kamera ve dosya seçme sınırlı çalışır):

```bash
npx expo start --web
```

### EmailJS (giriş doğrulama kodu)

Girişte gönderilen doğrulama kodu EmailJS ile yollanır. Servis, şablon ve public key bilgileri [`app/index.tsx`](app/index.tsx) içindeki `sendOtpEmail` fonksiyonundadır. Kendi EmailJS hesabınızı kullanacaksanız bu üç değeri değiştirin; şablonda `email`, `passcode` ve `app_name` değişkenleri kullanılır.

## Backend (isteğe bağlı)

`backend/` klasöründe Express + MySQL ile yazılmış bir REST API vardır. **Mobil uygulama şu an bu API'yi kullanmıyor**, bütün veriler Firebase'de tutuluyor. API, Firebase'den MySQL'e geçiş için hazırlanmış bir altyapıdır.

```bash
cd backend
npm install
```

`backend/.env` dosyası:

```env
PORT=5000
DB_SERVER=localhost
DB_USER=root
DB_PASSWORD=
DB_DATABASE=edu_db
JWT_SECRET=uzun-ve-rastgele-bir-deger
```

`JWT_SECRET` zorunludur; tanımlı değilse sunucu açılmaz.

Veritabanı tablolarını `schema_mysql.sql` dosyasından oluşturmak için aşağıdaki komutu çalıştırın. **Var olan tablolar silinir.**

```bash
npm run init-db
```

Geliştirme sunucusunu (nodemon) başlatmak için:

```bash
npm run dev
```

| Yöntem | Adres | Açıklama |
|---|---|---|
| POST | `/auth/register` | Uzman kaydı |
| POST | `/auth/login` | Giriş, JWT döner |
| GET, POST | `/users` | Kullanıcılar |
| GET, POST | `/classes` | Sınıflar |
| GET, POST | `/students` | Öğrenciler |
| GET | `/students/class/:classId` | Sınıfın öğrencileri |
| GET, POST | `/tests` | Testler |
| GET | `/tests/:testId/questions` | Testin soruları |
| POST | `/tests/questions` | Soru ekleme |
| GET | `/results/:testId` | Test sonuçları |
| POST | `/results` | Sonuç kaydı |
| POST | `/scanner/upload` | Görselden metin okuma (Tesseract, Türkçe) |

## Proje yapısı

```
app/                    Ekranlar (Expo Router, dosya tabanlı yönlendirme)
  index.tsx             Giriş
  register.tsx          Kayıt
  reset-password.tsx    Şifre sıfırlama
  (tabs)/               Alt sekmeler: panel, sınıflar, tarama, profil
  class/[id].tsx        Sınıf detayı
  student/[id].tsx      Öğrenci detayı ve anket yükleme
  results.tsx           Sınıf sonuçları ve Excel'e aktarma
utils/
  firebaseConfig.ts     Firebase bağlantısı
  geminiService.ts      Gemini ile görsel/PDF analizi
components/, hooks/,
constants/              Ortak bileşenler ve tema
backend/                Express + MySQL API (isteğe bağlı)
firestore.rules         Firestore güvenlik kuralları
```

## Güvenlik

- **Firestore kuralları** yayınlanmalıdır (bkz. kurulum adım 4). Kurallar olmadan öğrenci verileri herkese açık kalabilir.
- **Gemini anahtarı uygulamanın içine gömülür.** `EXPO_PUBLIC_` ile başlayan değişkenler uygulama paketine girer ve APK'yı açan biri tarafından okunabilir. Uygulamayı dağıtmadan önce Gemini çağrısını bir sunucuya taşıyın ve anahtara Google Cloud konsolundan kullanım kotası koyun.
- **Giriş doğrulama kodu telefonda üretilip kontrol edilir.** Bu yüzden ek bir güvenlik katmanı sayılmaz; gerçek iki adımlı doğrulama için kodun sunucu tarafında üretilmesi gerekir.
- `backend/firebase_data.json` gibi gerçek kişi verisi içeren dışa aktarımlar `.gitignore` içindedir; depoya eklemeyin.

## Bilinen eksikler

- Panel, sınıflar ve profil sayfaları oturum kontrolü yapmıyor; giriş yapmadan açılabiliyor (veriler Firestore kurallarıyla korunuyor).
- Backend uç noktalarında JWT doğrulaması yok.
- `backend/services/sociometry.js` hiçbir uç noktaya bağlı değil ve şimdilik örnek veri üretiyor.
