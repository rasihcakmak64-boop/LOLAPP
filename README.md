# LoL Tavsiye Motoru

League of Legends maç datalarıyla çalışan, AI destekli tavsiye motoru. Kullanıcıların sorularına anında cevap veren full-stack uygulama.

## 🎮 Özellikler

- **AI Destekli Tavsiyeler**: Anthropic Claude API ile akıllı cevaplar
- **Matchup Analizi**: Şampiyon karşılaştırmaları ve counter pick'ler
- **Takım Kompozisyonu**: Sinerji analizi
- **Zaman Bazlı Analiz**: Erken/geç oyun performans metrikleri
- **Modern UI**: React ile responsive ve kullanıcı dostu arayüz

## 📋 Örnek Sorular

- "Rakip Yasuo seçti, ne almalıyım?"
- "Geç oyun için en iyi ADC hangisi?"
- "Zed'e karşı en iyi mid lane şampiyonu nedir?"
- "Takımımda Malphite ve Yasuo var, hangi ADC uyar?"
- "Erken oyunda baskı kurmak için hangi jungle'ı seçmeliyim?"

## 🚀 Kurulum

### Backend

```bash
cd backend
npm install
```

`.env` dosyası oluşturun:
```
ANTHROPIC_API_KEY=your_api_key_here
PORT=3001
CORS_ORIGIN=http://localhost:3000
```

Backend'i başlatın:
```bash
npm start
```

### Frontend

```bash
cd frontend
npm install
```

Frontend'i başlatın:
```bash
npm start
```

## 📁 Proje Yapısı

```
GENBI/
├── backend/
│   ├── data/
│   │   └── Temizlenmis.csv (74MB, 160,715 satır)
│   ├── services/
│   │   ├── aiService.js
│   │   └── recommendationEngine.js
│   ├── utils/
│   │   ├── csvParser.js
│   │   └── dataProcessor.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── QuestionInput.jsx
│   │   │   ├── AnswerDisplay.jsx
│   │   │   └── ExampleQuestions.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
└── README.md
```

## 🔌 API Endpoints

- `GET /health` - Health check
- `GET /api` - API bilgileri
- `POST /api/ask` - Soru-cevap endpoint'i
- `GET /api/champions` - Tüm şampiyonlar
- `GET /api/stats/:champion` - Şampiyon istatistikleri
- `GET /api/matchups/:champion` - Counter pick'ler

## 🛠️ Teknolojiler

### Backend
- Node.js + Express
- Anthropic Claude API
- CSV Parser (csv-parse)
- CORS

### Frontend
- React
- Axios
- CSS3

## 📊 Veri

- **Kaynak**: 74MB CSV dosyası
- **Satır Sayısı**: 160,715 maç kaydı
- **Format**: Semicolon (;) delimiter
- **İçerik**: Şampiyon seçimleri, maç sonuçları, istatistikler, zaman bazlı metrikler

## ⚙️ Çalışma Mantığı

1. Kullanıcı soru sorar
2. Recommendation Engine soruyu analiz eder
3. İlgili veriler CSV'den çıkarılır
4. AI (Claude) verilerle birlikte soruyu işler
5. Tavsiye kullanıcıya sunulur

## 📝 Notlar

- İlk başlatmada CSV dosyası işlenir (birkaç saniye sürebilir)
- API key olmadan da çalışır (fallback mekanizması ile)
- Veriler memory'de cache'lenir (hızlı yanıt için)

## 🎯 Gelecek Geliştirmeler

- [ ] Daha gelişmiş soru analizi (NLP)
- [ ] Eşya/build tavsiyeleri
- [ ] Kullanıcı geçmişi
- [ ] Favori şampiyonlar
- [ ] Detaylı istatistik grafikleri

## 📄 Lisans

Bu proje eğitim amaçlıdır.




