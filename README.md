# Seri Döviz

[seridoviz.com](https://seridoviz.com) fiyatlarını canlı gösteren iOS ve Android uygulaması. Üyelik ve giriş yok. Reklamlar (AdMob) sitedeki Admin > Mobil Uygulama sayfasından yönetilir.

- **Kurlar:** döviz, altın, sarrafiye, ons ve parite. Fiyatlar 2 saniyede bir yenilenir, istenen 5 ürün üste sabitlenir.
- **Ürün:** alış, satış, 1 hafta / 1 ay / 1 yıl grafiği, paylaşma.
- **Hesapla:** bozdururken alış, alırken satış fiyatıyla.
- **Şube:** adres, yol tarifi, telefon, görünüm (açık / koyu).

Türkçe telefonda Türkçe, diğerlerinde İngilizce açılır.

## Yapı

Expo SDK 58, expo-router, TypeScript.

| Klasör | İçerik |
| --- | --- |
| `app/` | Ekranlar |
| `src/data/` | Canlı fiyat akışı, ürün listesi, ayarlar, hesaplama |
| `src/lib/` | Sayı ve tarih biçimi, metinler |
| `src/ui/` | Renkler, yazı, simgeler, ortak parçalar |

Sitenin herkese açık uçları kullanılır, anahtar gerekmez. **Bu depo herkese açıktır, anahtar veya parola eklemeyin.**

| Uç | Ne için |
| --- | --- |
| `/rateHub` (SignalR, `quotesUpdated`) | Canlı fiyat |
| `GET /api/quotes/live` | İlk açılış ve bağlantı susunca |
| `GET /api/quotes/history?symbol=&range=` | Grafik |
| `GET /api/app/config` | Ürün adları, sabit ürünler, şube bilgisi, duyuru, en düşük sürüm. Yoksa uygulamadaki kopya kullanılır |

## Çalıştırma

```
npm install
npm start
npm run typecheck && npm run lint && npm test
```

`EXPO_PUBLIC_SITE_URL` ile başka bir adrese bağlanır. iOS derlemesi Mac'te yerel yapılır.
