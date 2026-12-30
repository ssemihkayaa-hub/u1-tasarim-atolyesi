# Örnek Sculta tasarım promptu

180 × 120 × 35 mm dış ölçülerinde, üstü açık, tabanı kapalı, masaüstü için üç bölmeli bir organizer tepsisi tasarla. Duvar ve taban kalınlığı 2.4 mm olsun. Sol tarafta büyük bir bölme, sağ tarafta üst üste iki küçük bölme oluştur. İç bölme duvarları tabana birleşsin ve üst kenara kadar uzanmasın; üstten yaklaşık 4 mm aşağıda bitsin. Keskin dış köşeleri baskıya uygun hafif yuvarlat. Model tek parça, kapalı/watertight katı geometri olsun. Ölçüleri milimetre kullan. STL ve 3D önizleme üret.

## Sculta-Pipe kaynak kodu

```sculta
units("mm")

# U1 icin uc bolmeli masaustu organizer tepsisi
# Dis olculer: 180 x 120 x 35 mm
# Duvar ve taban: 2.4 mm
# Ust acik; ic bolmeler tabana birlesik

_dis_kabuk = box(180, 120, 35, z0=0) | shell(2.4, open_top=true)
_bolme_uzun = box(2.4, 115.2, 28.2, z0=2.4, at=(20, 0, 0))
_bolme_kisa = box(65.2, 2.4, 28.2, z0=2.4, at=(54.4, 0, 0))

organizer = _dis_kabuk
  | add(_bolme_uzun)
  | add(_bolme_kisa)
```

Not: Bu dosya Sculta-Pipe kaynak betiğidir. Geometri motorunda çalıştırılıp STL/PNG çıktısı alınmadan doğrulanmış model çıktısı sayılmaz.
