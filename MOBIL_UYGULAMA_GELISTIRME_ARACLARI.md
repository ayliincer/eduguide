# 📱 Mobil Uygulama Geliştirme Teknolojileri ve Araçları Rehberi

Bu rehber, modern bir mobil uygulama geliştirme sürecinin başından (tasarım) sonuna (marketlere yükleme) kadar kullanılan **tüm temel araçları, platformları ve teknolojileri** genel hatlarıyla açıklamaktadır. Sınavınızda veya genel mobil programlama bilginizde referans alabileceğiniz eksiksiz bir kaynak olarak hazırlanmıştır.

---

## 🏗️ 1. Geliştirme Yaklaşımları ve Framework'ler (Çalışma Ortamları)

Mobil uygulamalar geliştirilirken tercih edilen mimari yaklaşıma göre farklı teknolojiler kullanılır:

### A. Yerel (Native) Geliştirme Araçları
Uygulamanın çalışacağı işletim sistemine özel dil ve kütüphaneler kullanılarak yapılan, en yüksek performanslı geliştirme türüdür.
*   **Android Geliştirme:**
    *   **Kotlin / Java:** Android platformunun resmi dilleridir. Modern projelerde Kotlin tercih edilir.
    *   **Jetpack Compose:** Android'in modern, deklaratif UI (arayüz) tasarım kütüphanesidir.
*   **iOS Geliştirme:**
    *   **Swift:** Apple'ın modern, hızlı ve güvenli programlama dilidir.
    *   **SwiftUI:** Apple'ın modern ve deklaratif arayüz geliştirme aracıdır.

### B. Çapraz Platform (Cross-Platform) Geliştirme Araçları
Tek bir kod tabanı (single codebase) yazarak hem Android hem de iOS platformlarında çalışan uygulamalar üretmeyi sağlar. Zaman ve maliyet tasarrufu açısından çok popülerdir.
*   **React Native (Meta):** JavaScript/TypeScript ve React kütüphanesini kullanarak yerel (native) arayüz bileşenleri üreten popüler bir framework.
*   **Flutter (Google):** Dart programlama dilini kullanan ve kendi çizim motoruyla (Skia/Impeller) pürüzsüz 2D grafikler ve yüksek performanslı arayüzler sunan framework.
*   **Expo:** React Native uygulamalarının kurulumunu, geliştirilmesini, test edilmesini ve markete gönderilmesini kolaylaştıran gelişmiş bir araç seti ve ekosistemdir.

---

## 💻 2. IDE'ler (Entegre Geliştirme Ortamları) ve Editörler

Kodların yazıldığı, derlendiği ve yönetildiği ana yazılımlardır.

*   **VS Code (Visual Studio Code):** Özellikle React Native, Flutter ve hibrit mobil uygulama geliştiricilerinin hafifliği ve eklenti desteği nedeniyle en çok tercih ettiği kod editörüdür.
*   **Android Studio:** Android uygulamaları (Native Kotlin/Java veya Flutter) geliştirmek için Google tarafından sunulan resmi ve en kapsamlı IDE'dir. İçerisinde gelişmiş hata ayıklama ve emülatör araçları barındırır.
*   **Xcode:** iOS/macOS uygulamaları geliştirmek için Apple tarafından sunulan **zorunlu** resmi IDE'dir. Yalnızca macOS işletim sistemine sahip bilgisayarlarda çalışır.

---

## 📲 3. Simülatörler ve Emülatörler (Sanal Cihazlar)

Geliştirilen uygulamanın fiziksel bir telefona ihtiyaç duymadan bilgisayar üzerinde test edilmesini sağlayan sanal cihaz yazılımlarıdır.

*   **Android Emulator (AVD - Android Virtual Device):** Android Studio ile birlikte gelen, farklı ekran boyutlarında ve Android sürümlerinde sanal telefonlar oluşturmayı sağlayan araçtır.
*   **iOS Simulator:** Xcode ile birlikte gelen, bilgisayar üzerinde sanal iPhone ve iPad cihazları çalıştıran oldukça hızlı ve kararlı bir simülatördür.

---

## 🎨 4. Tasarım ve UI/UX Geliştirme Araçları

Uygulamanın kodlanmasından önce ekran tasarımlarının, kullanıcı deneyiminin (UX) ve prototiplerinin hazırlandığı araçlardır.

*   **Figma:** Günümüzde mobil tasarım dünyasının standart haline gelmiş, tarayıcı tabanlı ve ekiplerle eşzamanlı çalışmaya izin veren vektörel tasarım ve prototipleme aracıdır.
*   **Adobe XD / Sketch:** Arayüz tasarımları oluşturmak için kullanılan diğer popüler alternatiflerdir.
*   **Zeplin:** Tasarımcıların hazırladığı tasarımları (renk kodları, piksel ölçüleri, CSS/Native kod çıktıları) geliştiricilere kolayca aktarmasını sağlayan köprü yazılımdır.

---

## 🗄️ 5. BaaS (Backend-as-a-Service) ve Bulut Servisleri

Kendi backend sunucunuzu yazmak yerine hazır veritabanı, üyelik (authentication) ve dosya depolama çözümleri sunan bulut platformlarıdır.

*   **Google Firebase:** Mobil uygulamalar için en popüler BaaS platformudur. Anlık bildirimler (Push Notifications), kullanıcı girişi (Auth), Firestore (NoSQL Veritabanı) ve analitik gibi hazır modüller sunar.
*   **Supabase:** Firebase'e açık kaynaklı (open-source) bir alternatif olarak sunulan, arka planda PostgreSQL ilişkisel veritabanı kullanan modern bir bulut servisidir.

---

## 📡 6. API Test ve Ağ Araçları

Mobil uygulamanın dış dünyadaki veya sunucudaki verilerle haberleşmesini (REST API / GraphQL) test etmek için kullanılan araçlardır.

*   **Postman / Insomnia:** Backend API uç noktalarına (endpoints) GET, POST, PUT, DELETE gibi istekler göndererek dönen JSON yanıtlarını test etmeye yarayan araçlardır.
*   **Charles Proxy / Fiddler:** Mobil cihazın internet trafiğini dinleyerek uygulamadan çıkan ve uygulamaya giren ağ isteklerini (Network requests) analiz etmeyi sağlayan ağ izleme (debugging) araçlarıdır.

---

## 🛠️ 7. Paket ve Bağımlılık Yöneticileri

Uygulamaya dışarıdan dahil edilecek hazır kütüphanelerin kurulmasını ve güncellenmesini yöneten sistemlerdir.

*   **npm / yarn:** JavaScript ve React Native projelerinde paket yönetimini sağlar.
*   **CocoaPods:** iOS projelerinde (Swift/Objective-C) dış kütüphaneleri yöneten paket yöneticisidir.
*   **Gradle:** Android projelerinde uygulamanın derlenmesini (build) ve kütüphane bağımlılıklarını yöneten güçlü bir derleme sistemidir.

---

## 🐞 8. Hata İzleme (Crash Reporting) ve Analitik Araçları

Uygulama yayına alındıktan sonra kullanıcılarda meydana gelen çökmeleri (crashes) raporlayan ve kullanıcı davranışlarını izleyen araçlardır.

*   **Sentry:** Uygulamada oluşan hataları gerçek zamanlı yakalayıp hangi satırda hata oluştuğunu geliştiriciye bildiren en popüler hata izleme aracıdır.
*   **Firebase Crashlytics:** Firebase ekosisteminin bir parçası olan, uygulamanın çökme raporlarını detaylıca sunan araçtır.
*   **Google Analytics / Mixpanel:** Kullanıcıların uygulama içinde hangi sayfalara girdiğini ve hangi butonlara tıkladığını analiz eden araçlardır.

---

## 🚀 9. Dağıtım (Distribution) ve CI/CD (Sürekli Entegrasyon) Araçları

Uygulamanın test kullanıcılarına ulaştırılması ve marketlere (App Store / Play Store) yüklenmesi süreçlerini otomatikleştiren araçlardır.

*   **Apple TestFlight:** iOS uygulamalarını App Store'da yayınlamadan önce iç ve dış test kullanıcılarına güvenli bir şekilde dağıtmak için Apple'ın sunduğu resmi test platformudur.
*   **Google Play Console (Internal/Beta Testing):** Android uygulamalarını test kullanıcılarına sunmak için kullanılan Play Store panelidir.
*   **Fastlane:** Ekran görüntüleri almayı, beta sürümler oluşturmayı ve markete yükleme işlemlerini tek bir terminal komutuyla otomatikleştiren popüler bir CI/CD aracıdır.
*   **EAS (Expo Application Services):** Expo projeleri için bulutta derleme (build) yapmayı ve markete göndermeyi sağlayan özel servisler bütünüdür.

---

🎓 **Mobil Uygulama Geliştirme Sınavınızda Başarılar Dileriz!**
