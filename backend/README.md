# LoL Recommendation Engine - Backend

League of Legends maç datalarıyla çalışan, AI destekli tavsiye motoru backend API.

## Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. `.env` dosyası oluşturun:
```bash
ANTHROPIC_API_KEY=your_api_key_here
PORT=3001
CORS_ORIGIN=http://localhost:3000
```

3. Sunucuyu başlatın:
```bash
npm start
```

Development modu için:
```bash
npm run dev
```

## API Endpoints

- `GET /health` - Health check
- `GET /api` - API bilgileri
- `POST /api/ask` - Soru-cevap endpoint'i (yakında)
- `GET /api/champions` - Şampiyon listesi (yakında)
- `GET /api/matchups/:champion` - Matchup verileri (yakında)
- `GET /api/stats/:champion` - Şampiyon istatistikleri (yakında)




