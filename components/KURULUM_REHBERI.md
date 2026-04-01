# 🌟 Catli Flutter - Kurulum Rehberi

Bu rehber, **oguzcatli** web uygulamasının Flutter mobil versiyonunu kurmak ve çalıştırmak için gereken tüm adımları içerir.

## 📋 Gereksinimler

- **Flutter SDK** (3.0 veya üzeri)
- **Android Studio** veya **VS Code** (Flutter eklentisi ile)
- **Android Emulator** veya **fiziksel Android cihaz**
- **Xcode** (iOS geliştirme için - sadece macOS)

---

## 🚀 Adım 1: Flutter Kurulumu

### Windows için:

1. **Flutter SDK'yı indirin:**
   ```powershell
   # components klasöründe bulunan betikleri çalıştırın
   cd c:\Users\fanet\Desktop\catli\components
   .\flutter_kurulum.bat
   ```

2. **Manuel kurulum (alternatif):**
   - [Flutter Windows Kurulum](https://docs.flutter.dev/get-started/install/windows) sayfasına gidin
   - Flutter SDK'yı indirin ve `C:\src\flutter` klasörüne çıkarın
   - Sistem PATH'ine `C:\src\flutter\bin` ekleyin
   - Yeni bir terminal açın ve `flutter doctor` komutunu çalıştırın

### Flutter Doğrulama:
```bash
flutter doctor
```

Bu komut eksik bileşenleri gösterecektir. Android SDK ve Android Studio kurulu olmalıdır.

---

## 🛠️ Adım 2: Proje Oluşturma

### Otomatik Yöntem:
```powershell
cd c:\Users\fanet\Desktop\catli\components
.\flutter_proje_olustur.bat
```

### Manuel Yöntem:
```bash
# catli klasörüne gidin
cd c:\Users\fanet\Desktop\catli

# Flutter projesi oluşturun
flutter create catli_flutter --org com.oguzcatli --project-name catli_flutter

# Proje klasörüne gidin
cd catli_flutter
```

---

## 📦 Adım 3: Proje Dosyalarını Kopyalama

Hazırladığım Flutter kod dosyalarını projeye kopyalayın:

```powershell
# PowerShell'de:
cd c:\Users\fanet\Desktop\catli

# pubspec.yaml'ı güncelle
copy components\catli_flutter_pubspec.yaml catli_flutter\pubspec.yaml

# lib klasörünü oluştur ve dosyaları kopyala
mkdir catli_flutter\lib\screens -Force
mkdir catli_flutter\lib\widgets -Force
mkdir catli_flutter\lib\models -Force
mkdir catli_flutter\lib\services -Force

# Ana dosyaları kopyala
copy components\main.dart catli_flutter\lib\main.dart
copy components\app_theme.dart catli_flutter\lib\app_theme.dart
copy components\app_models.dart catli_flutter\lib\models\app_models.dart

# Ekran dosyalarını kopyala
copy components\navigation_home_screen.dart catli_flutter\lib\screens\navigation_home_screen.dart
copy components\home_screen.dart catli_flutter\lib\screens\home_screen.dart

# Widget dosyalarını kopyala
copy components\subject_card.dart catli_flutter\lib\widgets\subject_card.dart
```

---

## 📚 Adım 4: Bağımlılıkları Yükleme

```bash
cd catli_flutter
flutter pub get
```

Bu komut `pubspec.yaml` dosyasındaki tüm paketleri indirecektir:
- ✅ google_fonts - Premium tipografi
- ✅ provider - State management
- ✅ shared_preferences - Yerel veri saklama
- ✅ http, dio - API çağrıları
- ✅ record, just_audio - Ses kaydı ve oynatma
- ✅ Ve daha fazlası...

---

## 🎨 Adım 5: Assets Klasörü Oluşturma

```bash
cd catli_flutter
mkdir assets
mkdir assets\images
mkdir assets\icons
mkdir assets\data
```

---

## 📱 Adım 6: Emulator/Cihaz Hazırlama

### Android Emulator:
```bash
# Mevcut emulatorleri listele
flutter emulators

# Yeni emulator oluştur (Android Studio'dan)
# Veya mevcut birini başlat
flutter emulators --launch <emulator_id>
```

### Fiziksel Cihaz:
1. Cihazda **Geliştirici Seçenekleri**'ni açın
2. **USB Hata Ayıklama**'yı etkinleştirin
3. USB ile bilgisayara bağlayın
4. Cihazın bağlı olduğunu kontrol edin:
   ```bash
   flutter devices
   ```

---

## ▶️ Adım 7: Uygulamayı Çalıştırma

```bash
cd catli_flutter
flutter run
```

### Debug modda çalıştırma:
```bash
flutter run --debug
```

### Release modda çalıştırma (daha hızlı):
```bash
flutter run --release
```

---

## 📦 APK Oluşturma (Android)

```bash
# Release APK oluştur
flutter build apk --release

# APK konumu:
# build/app/outputs/flutter-apk/app-release.apk
```

### APK'yı cihaza yükleme:
1. APK dosyasını cihaza aktarın
2. Dosya yöneticisinden APK'ya tıklayın
3. "Bilinmeyen kaynaklar"dan yüklemeye izin verin

---

## 🍎 iOS Build (Sadece macOS)

```bash
# iOS build
flutter build ios --release

# Xcode'da aç
open ios/Runner.xcworkspace
```

Xcode'da:
1. Signing & Capabilities'te ekibinizi seçin
2. Bir iOS cihaz veya simulator seçin
3. Build ve run edin

---

## 🔧 Sorun Giderme

### Flutter doctor sorunları:
```bash
flutter doctor -v
```

### Paket sorunları:
```bash
flutter clean
flutter pub get
```

### Cache temizleme:
```bash
flutter clean
flutter pub cache repair
```

### Android SDK sorunları:
- Android Studio'dan **SDK Manager**'ı açın
- **Android SDK Command-line Tools** yükleyin
- **SDK Build-Tools** yükleyin

---

## 📝 Sonraki Adımlar

Şu anda hazır olan özellikler:
- ✅ Ana ekran (cosmic design ile)
- ✅ Subject selection kartları
- ✅ Stats display (streak, XP)
- ✅ Premium glassmorphic UI

Geliştirilmesi gereken özellikler:
- ⏳ LiveSession ekranları
- ⏳ Gemini API entegrasyonu
- ⏳ Ses kaydı ve oynatma
- ⏳ Settings ekranı
- ⏳ Dashboard/Stats detayları
- ⏳ Vocabulary yönetimi

---

## 🎯 Önemli Notlar

1. **API Key**: Gemini API anahtarınızı Settings ekranından ekleyebileceksiniz (henüz geliştirilecek)

2. **Performans**: Release modda çalıştırdığınızda uygulama çok daha hızlı olacaktır

3. **Hot Reload**: Geliştirme sırasında değişiklikleri görmek için `r` tuşuna basın

4. **Hot Restart**: Uygulamayı yeniden başlatmak için `R` tuşuna basın

---

## 📞 Yardım

Herhangi bir sorunla karşılaşırsanız:
1. `flutter doctor` çıktısını kontrol edin
2. `flutter clean && flutter pub get` komutunu çalıştırın
3. Terminal'deki hata mesajlarını okuyun

---

**Hazırlayan:** Flutter Migration Assistant
**Tarih:** 15 Şubat 2026
**Versiyon:** 1.0.0
