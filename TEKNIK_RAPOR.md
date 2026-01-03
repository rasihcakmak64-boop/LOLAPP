# LoL Tavsiye Motoru - Teknik Rapor

## 📋 İçindekiler

1. [Genel Bakış](#genel-bakış)
2. [Mimari](#mimari)
3. [Backend](#backend)
4. [Frontend](#frontend)
5. [API Endpoints](#api-endpoints)
6. [Veri Yapısı](#veri-yapısı)
7. [Teknolojiler](#teknolojiler)
8. [Kurulum ve Çalıştırma](#kurulum-ve-çalıştırma)

---

## 🎯 Genel Bakış

League of Legends maç datalarıyla çalışan, AI destekli tavsiye motoru. Sistem, 160,715 maç verisini analiz ederek kullanıcılara şampiyon seçimi, matchup analizi ve takım kompozisyonu tavsiyeleri sunar.

### Ana Özellikler

- **AI Destekli Tavsiyeler**: Anthropic Claude API ile akıllı cevaplar
- **Draft Pick/Ban Sistemi**: Gerçek zamanlı draft analizi
- **Matchup Analizi**: Şampiyon karşılaştırmaları ve counter pick'ler
- **Takım Kompozisyonu**: Sinerji analizi
- **Zaman Bazlı Analiz**: Erken/geç oyun performans metrikleri

---

## 🏗️ Mimari

### Sistem Mimarisi

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   Frontend  │ ◄─────► │   Backend    │ ◄─────► │  CSV Data   │
│   (React)   │  HTTP   │  (Express)   │  Read   │  (74MB)     │
└─────────────┘         └─────────────┘         └─────────────┘
                              │
                              ▼
                        ┌─────────────┐
                        │ Anthropic   │
                        │ Claude API  │
                        └─────────────┘
```

### Veri Akışı

1. **Kullanıcı İsteği** → Frontend
2. **API Çağrısı** → Backend Express Server
3. **Veri İşleme** → CSV Parser → Data Processor
4. **Analiz** → Draft Analyzer / Recommendation Engine
5. **AI İşleme** → Anthropic Claude API (opsiyonel)
6. **Yanıt** → Frontend → Kullanıcı

---

## 🔧 Backend

### Teknoloji Stack

- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js 4.18.2
- **AI Service**: Anthropic SDK 0.20.0
- **CSV Processing**: csv-parse 5.5.3
- **Environment**: dotenv 16.3.1
- **CORS**: cors 2.8.5

### Proje Yapısı

```
backend/
├── data/
│   └── Temizlenmis.csv          # 74MB, 160,715 satır maç verisi
├── services/
│   ├── aiService.js              # Anthropic Claude API entegrasyonu
│   ├── recommendationEngine.js   # Soru analizi ve tavsiye motoru
│   └── draftAnalyzer.js          # Draft pick/ban analiz servisi
├── utils/
│   ├── csvParser.js              # CSV okuma ve parse modülü
│   └── dataProcessor.js          # Veri analizi ve indexleme
├── server.js                     # Ana Express server
├── package.json
└── .env                          # Environment variables
```

### Ana Modüller

#### 1. CSV Parser (`utils/csvParser.js`)

**Görev**: Büyük CSV dosyasını memory-efficient şekilde parse etme

**Özellikler**:
- Streaming parser (74MB dosya için optimize)
- Semicolon (;) delimiter desteği
- Async/await pattern

**Fonksiyonlar**:
- `parseCSV(filePath)`: Normal parse
- `parseCSVStream(filePath, onData)`: Streaming parse
- `parseDefaultCSV()`: Varsayılan CSV dosyasını parse et

#### 2. Data Processor (`utils/dataProcessor.js`)

**Görev**: CSV verilerini işleyip indexleme

**Veri Yapıları**:
- `champions`: Set (tüm şampiyonlar)
- `matchups`: Map<champion, Map<opponent, stats>>
- `championStats`: Map<champion, stats>
- `teamCompositions`: Map<compositionKey, stats>
- `games`: Map<gameid, gameData>

**Ana Metodlar**:
- `loadData()`: CSV'yi yükleyip işle
- `getChampions()`: Tüm şampiyonları döndür
- `getChampionStats(champion)`: Şampiyon istatistikleri
- `getCounters(opponent, limit)`: Counter pick'ler
- `getTeamSynergy(champions)`: Takım sinerjisi
- `getLateGameChampions(limit)`: Geç oyun şampiyonları
- `getEarlyGameChampions(limit)`: Erken oyun şampiyonları

**Performans**:
- Startup'ta tüm veriler memory'ye yüklenir
- Singleton pattern ile tek instance
- Indexleme ile O(1) lookup

#### 3. AI Service (`services/aiService.js`)

**Görev**: Anthropic Claude API ile iletişim

**Özellikler**:
- Claude 3.5 Sonnet model
- System prompt ile League of Legends uzmanı modu
- Context-aware cevaplar
- Hata yönetimi ve fallback

**Metodlar**:
- `ask(message, systemPrompt, context)`: Genel AI sorusu
- `getRecommendation(question, data)`: LoL tavsiye sorusu

#### 4. Recommendation Engine (`services/recommendationEngine.js`)

**Görev**: Kullanıcı sorularını analiz edip AI'ya hazırlama

**Soru Analizi**:
- Şampiyon isimlerini tespit etme
- Soru tipini belirleme (matchup, team_composition, late_game, early_game)
- İlgili verileri toplama

**Metodlar**:
- `analyzeQuestion(question)`: Soruyu parse et
- `gatherData(analysis)`: İlgili verileri topla
- `getRecommendation(question)`: Tam tavsiye süreci

#### 5. Draft Analyzer (`services/draftAnalyzer.js`)

**Görev**: Draft pick/ban analizi

**Analiz Tipleri**:
- **Matchup Analizi**: Şampiyonlar arası win rate'ler
- **Takım Sinerjisi**: 2'li ve 3'lü kombinasyonlar
- **Counter Önerileri**: Rakip takıma karşı en iyi seçimler
- **Genel Skor**: Takım gücü hesaplama

**Metodlar**:
- `analyzeDraft(draftState)`: Tam draft analizi
- `analyzeMatchups(blueTeam, redTeam)`: Matchup analizi
- `analyzeTeamSynergy(team)`: Sinerji analizi
- `getCounterSuggestions(myTeam, enemyTeam, teamSide, allBans)`: Counter'lar
- `getBanSuggestions(enemyTeam, myTeam, allBans, limit)`: Ban önerileri
- `getPickSuggestions(myTeam, enemyTeam, allBans, limit)`: Pick önerileri
- `calculateOverallScore(blueTeam, redTeam, blueBans, redBans)`: Genel skor

---

## 🎨 Frontend

### Teknoloji Stack

- **Framework**: React 19.2.3
- **Build Tool**: Create React App (react-scripts 5.0.1)
- **Styling**: Tailwind CSS 3.4.0
- **HTTP Client**: Axios 1.13.2
- **PostCSS**: autoprefixer

### Proje Yapısı

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── ChampionGrid.jsx          # Şampiyon listesi grid
│   │   ├── DraftBoard.jsx            # Draft pick/ban arayüzü
│   │   ├── AnalysisPanel.jsx        # Anlık analiz paneli
│   │   ├── ChampionSelector.jsx      # Şampiyon seçim modalı
│   │   ├── AnswerDisplay.jsx         # AI cevap gösterimi
│   │   └── QuestionInput.jsx         # Soru girişi (eski)
│   ├── services/
│   │   └── api.js                    # Backend API client
│   ├── App.js                        # Ana uygulama
│   ├── index.js                      # Entry point
│   ├── index.css                     # Tailwind CSS
│   └── App.css
├── tailwind.config.js
├── postcss.config.js
└── package.json
```

### Ana Bileşenler

#### 1. App.js

**Görev**: Ana uygulama koordinatörü

**Özellikler**:
- View toggle (Draft / Champions)
- State management
- API entegrasyonu

#### 2. ChampionGrid.jsx

**Görev**: Şampiyon listesi ve arama

**Özellikler**:
- Responsive grid (4/6/8 kolon)
- Riot Data Dragon görselleri
- Arama fonksiyonu
- Şampiyon seçimi

#### 3. DraftBoard.jsx

**Görev**: Draft pick/ban arayüzü

**Özellikler**:
- 2 takım görünümü (Mavi/Kırmızı)
- Ban fazı (10 ban, 1-1 sıra)
- Pick fazı (10 pick, 1-1 sıra)
- Draft akış kontrolü
- Anlık analiz tetikleme

**State Yönetimi**:
```javascript
{
  blueTeam: [],
  redTeam: [],
  blueBans: [],
  redBans: [],
  currentStep: 0,
  analysis: null
}
```

#### 4. AnalysisPanel.jsx

**Görev**: Anlık analiz gösterimi

**Gösterilen Bilgiler**:
- Genel skor (Mavi vs Kırmızı)
- Takım sinerjisi skorları
- Önemli matchup'lar
- Counter önerileri

#### 5. ChampionSelector.jsx

**Görev**: Şampiyon seçim modalı

**Özellikler**:
- Modal overlay
- Önerilen şampiyonlar (backend'den)
- Arama fonksiyonu
- Banlanmış/seçilmiş şampiyonları filtreleme
- Grid görünümü

#### 6. API Service (`services/api.js`)

**Görev**: Backend API ile iletişim

**Fonksiyonlar**:
- `askQuestion(question)`: Soru-cevap
- `getChampions()`: Şampiyon listesi
- `getChampionStats(champion)`: Şampiyon istatistikleri
- `getMatchups(champion, limit)`: Matchup verileri
- `analyzeDraft(draftState)`: Draft analizi
- `getDraftSuggestions(team, phase, draftState)`: Draft önerileri

---

## 🔌 API Endpoints

### Base URL
```
http://localhost:3001
```

### 1. Health Check

**GET** `/health`

**Response**:
```json
{
  "status": "ok",
  "message": "LoL Recommendation API is running",
  "timestamp": "2025-12-18T18:48:11.936Z"
}
```

### 2. API Bilgileri

**GET** `/api`

**Response**:
```json
{
  "message": "LoL Recommendation API",
  "version": "1.0.0",
  "endpoints": {
    "health": "/health",
    "ask": "POST /api/ask",
    "champions": "GET /api/champions",
    "matchups": "GET /api/matchups/:champion",
    "stats": "GET /api/stats/:champion"
  }
}
```

### 3. Şampiyon Listesi

**GET** `/api/champions`

**Response**:
```json
{
  "success": true,
  "count": 171,
  "champions": ["Aatrox", "Ahri", "Akali", ...]
}
```

### 4. Şampiyon İstatistikleri

**GET** `/api/stats/:champion`

**Parameters**:
- `champion`: Şampiyon ismi (URL encoded)

**Response**:
```json
{
  "success": true,
  "champion": "Yasuo",
  "stats": {
    "games": 2186,
    "wins": 1073,
    "losses": 1113,
    "winRate": 0.4909,
    "avgKills": 13.97,
    "avgDeaths": 14.85,
    "avgAssists": 31.34,
    "avgGold": 33600.5,
    "avgGameLength": 2353.2
  }
}
```

### 5. Matchup Verileri

**GET** `/api/matchups/:champion`

**Parameters**:
- `champion`: Şampiyon ismi (URL encoded)
- `limit`: Sonuç limiti (query param, default: 10)

**Response**:
```json
{
  "success": true,
  "opponent": "Yasuo",
  "counters": [
    {
      "champion": "Samira",
      "winRate": 0.9,
      "wins": 9,
      "losses": 1,
      "total": 10
    },
    ...
  ]
}
```

### 6. Soru-Cevap (AI)

**POST** `/api/ask`

**Request Body**:
```json
{
  "question": "Rakip Yasuo seçti, ne almalıyım?"
}
```

**Response**:
```json
{
  "success": true,
  "question": "Rakip Yasuo seçti, ne almalıyım?",
  "answer": "Yasuo'ya karşı en iyi seçim Samira (90.0% win rate)...",
  "analysis": {
    "type": "matchup",
    "champions": [],
    "opponent": "Yasuo",
    "gamePhase": null,
    "position": null
  },
  "data": {
    "hasMatchups": true,
    "hasStats": false,
    "hasTeamComposition": false,
    "matchupCount": 5
  },
  "error": null
}
```

### 7. Draft Analizi

**POST** `/api/draft/analyze`

**Request Body**:
```json
{
  "blueTeam": ["Yasuo", "Malphite"],
  "redTeam": ["Zed", "Ahri"],
  "blueBans": ["Yone"],
  "redBans": ["Irelia"]
}
```

**Response**:
```json
{
  "success": true,
  "analysis": {
    "matchups": [
      {
        "blue": "Yasuo",
        "red": "Zed",
        "winRate": 0.52,
        "wins": 26,
        "losses": 24,
        "total": 50
      },
      ...
    ],
    "blueSynergy": {
      "score": 0.481,
      "combinations": [
        {
          "champions": ["Yasuo", "Malphite"],
          "winRate": 0.55,
          "games": 120
        }
      ]
    },
    "redSynergy": {
      "score": 0.47,
      "combinations": [...]
    },
    "blueCounters": [
      {
        "champion": "Samira",
        "winRate": 0.65,
        "totalGames": 45
      },
      ...
    ],
    "redCounters": [...],
    "overallScore": {
      "blue": 45,
      "red": 47
    }
  }
}
```

### 8. Draft Önerileri

**GET** `/api/draft/suggestions`

**Query Parameters**:
- `team`: "blue" veya "red"
- `phase`: "ban" veya "pick"
- `blueTeam`: Array (JSON string)
- `redTeam`: Array (JSON string)
- `blueBans`: Array (JSON string)
- `redBans`: Array (JSON string)

**Response**:
```json
{
  "success": true,
  "team": "blue",
  "phase": "pick",
  "suggestions": [
    {
      "champion": "Samira",
      "winRate": 0.65,
      "synergyScore": 0.52,
      "score": 0.598,
      "type": "both"
    },
    ...
  ]
}
```

---

## 📊 Veri Yapısı

### CSV Veri Formatı

**Dosya**: `Temizlenmis.csv`
- **Boyut**: 74MB
- **Satır Sayısı**: 160,715
- **Delimiter**: Semicolon (;)
- **Encoding**: UTF-8

**Kolonlar**:
- `gameid`: Maç ID
- `datacompleteness`: Veri tamlığı
- `date`: Tarih
- `participantid`: Oyuncu ID
- `side`: Takım (Blue/Red)
- `ban1-5`: Banlanan şampiyonlar
- `pick1-5`: Seçilen şampiyonlar
- `gamelength`: Maç süresi (saniye)
- `result`: Sonuç (0=kayıp, 1=kazanç)
- `kills`, `deaths`, `assists`: İstatistikler
- `totalgold`: Toplam altın
- `goldat10/15/20/25`: Zaman bazlı altın
- `xpat10/15/20/25`: Zaman bazlı XP
- `csat10/15/20/25`: Zaman bazlı CS
- `opp_*`: Karşı takım metrikleri

### İşlenmiş Veri Yapıları

#### Champion Stats
```javascript
{
  games: number,
  wins: number,
  losses: number,
  winRate: number,
  avgKills: number,
  avgDeaths: number,
  avgAssists: number,
  avgGold: number,
  avgGameLength: number
}
```

#### Matchup Data
```javascript
{
  wins: number,
  losses: number,
  total: number,
  winRate: number  // calculated
}
```

#### Team Composition
```javascript
{
  wins: number,
  losses: number,
  total: number,
  winRate: number  // calculated
}
```

#### Draft State
```javascript
{
  blueTeam: string[],
  redTeam: string[],
  blueBans: string[],
  redBans: string[]
}
```

---

## 🛠️ Teknolojiler

### Backend Teknolojileri

| Teknoloji | Versiyon | Kullanım Amacı |
|-----------|----------|----------------|
| Node.js | Latest | Runtime environment |
| Express.js | 4.18.2 | Web framework |
| Anthropic SDK | 0.20.0 | AI API client |
| csv-parse | 5.5.3 | CSV parsing |
| dotenv | 16.3.1 | Environment variables |
| cors | 2.8.5 | CORS middleware |

### Frontend Teknolojileri

| Teknoloji | Versiyon | Kullanım Amacı |
|-----------|----------|----------------|
| React | 19.2.3 | UI framework |
| React DOM | 19.2.3 | React rendering |
| Tailwind CSS | 3.4.0 | Utility-first CSS |
| Axios | 1.13.2 | HTTP client |
| PostCSS | Latest | CSS processing |
| Autoprefixer | Latest | CSS vendor prefixes |

### Dış Servisler

- **Riot Data Dragon**: Şampiyon görselleri
  - URL Pattern: `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/{champion}_0.jpg`
- **Anthropic Claude API**: AI tavsiyeleri
  - Model: `claude-3-5-sonnet-20241022`

---

## 🚀 Kurulum ve Çalıştırma

### Backend Kurulumu

```bash
cd backend
npm install
```

**Environment Variables** (`.env`):
```env
ANTHROPIC_API_KEY=your_api_key_here
PORT=3001
CORS_ORIGIN=http://localhost:3000
```

**Başlatma**:
```bash
npm start
# veya development için
npm run dev
```

### Frontend Kurulumu

```bash
cd frontend
npm install
```

**Başlatma**:
```bash
npm start
```

Frontend otomatik olarak `http://localhost:3000` adresinde açılacak.

### Veri Yükleme

Backend ilk başlatıldığında:
1. CSV dosyası okunur (streaming)
2. Veriler işlenir ve indexlenir
3. Matchup matrisi oluşturulur
4. Şampiyon istatistikleri hesaplanır
5. Takım kompozisyonu sinerjileri hesaplanır

**Süre**: ~10-30 saniye (sistem performansına bağlı)

---

## 📈 Performans

### Backend

- **Startup Time**: ~10-30 saniye (veri yükleme)
- **Memory Usage**: ~200-300MB (veri cache)
- **API Response Time**: 
  - Champions: <50ms
  - Stats: <100ms
  - Matchups: <200ms
  - Draft Analyze: <500ms
  - Ask (AI): 2-5 saniye (API'ye bağlı)

### Frontend

- **Initial Load**: ~2-3 saniye
- **Bundle Size**: ~500KB (gzipped)
- **Render Time**: <100ms

---

## 🔒 Güvenlik

- **CORS**: Sadece belirtilen origin'den istekler kabul edilir
- **Input Validation**: Tüm API endpoint'lerinde input doğrulama
- **Error Handling**: Hata mesajları production'da gizlenir
- **API Key**: Environment variable ile güvenli saklama

---

## 📝 Notlar

- AI servisi opsiyoneldir (API key olmadan da çalışır, fallback ile)
- Veriler memory'de cache'lenir (hızlı erişim için)
- CSV dosyası streaming ile okunur (memory efficient)
- Singleton pattern kullanılır (tek instance)

---

## 🎯 Gelecek Geliştirmeler

- [ ] Database entegrasyonu (PostgreSQL/MongoDB)
- [ ] Redis cache
- [ ] WebSocket ile real-time draft
- [ ] Kullanıcı geçmişi
- [ ] Favori şampiyonlar
- [ ] Detaylı istatistik grafikleri
- [ ] Eşya/build tavsiyeleri
- [ ] Daha gelişmiş NLP (soru analizi)

---

**Rapor Tarihi**: 18 Aralık 2025  
**Versiyon**: 1.0.0

