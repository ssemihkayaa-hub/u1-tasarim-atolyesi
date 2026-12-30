# U1 Tasarım Atölyesi

Sculta 3D motoruyla çalışan, iPhone ve Mac tarayıcılarında açılabilen Türkçe modelleme arayüzü.

## Kullanım

1. GitHub Pages dağıtımı tamamlandığında uygulamayı şu adresten aç: https://ssemihkayaa-hub.github.io/u1-tasarim-atolyesi/
2. Kutu ölçülerini milimetre olarak gir.
3. **3D modeli oluştur** düğmesine bas. Sculta modeli tarayıcıda üretir ve geometriyi kontrol eder.
4. **STL dosyasını indir** ile dosyayı alıp Snapmaker Luban veya kullandığın dilimleyicide aç.

İlk örnek: üstü açık, tabanı kapalı, 100 × 150 × 200 mm dış ölçülü kutu; 2.4 mm duvar kalınlığı.

## Teknik yapı

- sculta-3d WebAssembly paketi; modelleme işlemi kullanıcının tarayıcısında çalışır.
- Vite ile statik derleme.
- GitHub Actions ile GitHub Pages dağıtımı.
- Kaynak arayüz: src/
- Örnek OpenSCAD kaynak modeli: modeller/acik-kutu-100x150x200.scad

## Geliştirme

Node.js 18 veya üzeri gerekir:

```bash
npm install
npm run dev
npm run build
```

Sculta motoru: https://github.com/wrong-nebula/sculta
