# U1 Tasarım Atölyesi

Snapmaker U1 için iPhone ve Mac tarayıcılarında çalışan Türkçe, tarayıcı tabanlı 3D modelleme atölyesi.

## Şu anki özellikler

- Sculta 0.6 WebAssembly motoruyla tarayıcıda model üretimi.
- Ölçü girerek üstü açık, tabanı kapalı kutu oluşturma.
- Three.js ile parmağınla veya fareyle döndürülebilen 3D önizleme.
- Geometri kontrolü (watertight / manifold).
- STL ve 3MF dışa aktarma.
- GitHub Pages üzerinden statik yayınlama.

## Uygulamayı aç

GitHub Pages dağıtımı tamamlandığında:
https://ssemihkayaa-hub.github.io/u1-tasarim-atolyesi/

## İlk örnek

100 × 150 × 200 mm dış ölçülü, 2.4 mm duvar kalınlıklı, üstü açık kutu.

## Teknik yapı

- Sculta: WebAssembly tabanlı modelleme motoru.
- Three.js: GLB tabanlı etkileşimli 3D görüntüleyici.
- Vite: statik derleme.
- GitHub Actions: GitHub Pages dağıtımı.

## Geliştirme

Node.js 18 veya üzeri gerekir:

```bash
npm install
npm run dev
npm run build
```

Sculta motoru: https://github.com/wrong-nebula/sculta
