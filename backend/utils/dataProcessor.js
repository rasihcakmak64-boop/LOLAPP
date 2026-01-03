import { parseCSVStream } from './csvParser.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Veri işleme ve analiz modülü
 */
class DataProcessor {
  constructor() {
    this.data = null;
    this.champions = new Set();
    this.matchups = new Map(); // Map<champion, Map<opponent, {wins, losses, total}>>
    this.championStats = new Map(); // Map<champion, {kills, deaths, assists, wins, losses, games}>
    this.teamCompositions = new Map(); // Map<compositionKey, {wins, losses, total}>
    this.games = new Map(); // Map<gameid, gameData>
    this.isLoaded = false;
  }

  /**
   * CSV verilerini yükler ve işler
   */
  async loadData() {
    if (this.isLoaded) {
      return;
    }

    console.log('📊 Loading and processing CSV data...');
    const csvPath = path.join(__dirname, '../data/Temizlenmis.csv');
    
    const records = [];
    
    await parseCSVStream(csvPath, (record) => {
      records.push(record);
    });

    console.log(`✅ Loaded ${records.length} records`);
    
    // Verileri işle
    this.processRecords(records);
    this.isLoaded = true;
    console.log('✅ Data processing completed');
  }

  /**
   * Kayıtları işler ve indexler
   */
  processRecords(records) {
    // Önce tüm maçları grupla
    records.forEach(record => {
      const gameId = record.gameid;
      if (!this.games.has(gameId)) {
        this.games.set(gameId, {
          gameid: gameId,
          date: record.date,
          gamelength: parseFloat(record.gamelength) || 0,
          blueTeam: [],
          redTeam: []
        });
      }
    });

    // Her kaydı işle
    records.forEach(record => {
      this.processRecord(record);
    });

    // İstatistikleri hesapla
    this.calculateStats();
  }

  /**
   * Tek bir kaydı işler
   */
  processRecord(record) {
    const gameId = record.gameid;
    const side = record.side;
    const result = parseInt(record.result) || 0; // 0 = loss, 1 = win
    
    // Şampiyonları topla (pick1-5)
    const picks = [];
    for (let i = 1; i <= 5; i++) {
      const pick = record[`pick${i}`];
      if (pick && pick.trim()) {
        picks.push(pick.trim());
        this.champions.add(pick.trim());
      }
    }

    // Ban'ları topla (ban1-5)
    for (let i = 1; i <= 5; i++) {
      const ban = record[`ban${i}`];
      if (ban && ban.trim()) {
        this.champions.add(ban.trim());
      }
    }

    // Maç verilerini güncelle
    const game = this.games.get(gameId);
    if (game) {
      if (side === 'Blue') {
        game.blueTeam = picks;
      } else {
        game.redTeam = picks;
      }
    }

    // Her şampiyon için istatistikleri güncelle
    picks.forEach(champion => {
      this.updateChampionStats(champion, record, result);
    });

    // Matchup verilerini güncelle
    if (game) {
      const opponentTeam = side === 'Blue' ? game.redTeam : game.blueTeam;
      picks.forEach(champion => {
        opponentTeam.forEach(opponent => {
          this.updateMatchup(champion, opponent, result);
        });
      });
    }

    // Takım kompozisyonlarını güncelle
    if (picks.length >= 2) {
      this.updateTeamComposition(picks, result);
    }
  }

  /**
   * Şampiyon istatistiklerini günceller
   */
  updateChampionStats(champion, record, result) {
    if (!this.championStats.has(champion)) {
      this.championStats.set(champion, {
        kills: 0,
        deaths: 0,
        assists: 0,
        wins: 0,
        losses: 0,
        games: 0,
        totalGold: 0,
        avgGameLength: 0,
        gameLengths: []
      });
    }

    const stats = this.championStats.get(champion);
    stats.kills += parseFloat(record.kills) || 0;
    stats.deaths += parseFloat(record.deaths) || 0;
    stats.assists += parseFloat(record.assists) || 0;
    stats.totalGold += parseFloat(record.totalgold) || 0;
    stats.games += 1;
    
    const gameLength = parseFloat(record.gamelength) || 0;
    if (gameLength > 0) {
      stats.gameLengths.push(gameLength);
    }

    if (result === 1) {
      stats.wins += 1;
    } else {
      stats.losses += 1;
    }
  }

  /**
   * Matchup verilerini günceller
   */
  updateMatchup(champion, opponent, result) {
    if (!this.matchups.has(champion)) {
      this.matchups.set(champion, new Map());
    }

    const championMatchups = this.matchups.get(champion);
    if (!championMatchups.has(opponent)) {
      championMatchups.set(opponent, { wins: 0, losses: 0, total: 0 });
    }

    const matchup = championMatchups.get(opponent);
    matchup.total += 1;
    if (result === 1) {
      matchup.wins += 1;
    } else {
      matchup.losses += 1;
    }
  }

  /**
   * Takım kompozisyonlarını günceller
   */
  updateTeamComposition(picks, result) {
    // 2'li kombinasyonlar
    for (let i = 0; i < picks.length; i++) {
      for (let j = i + 1; j < picks.length; j++) {
        const key = [picks[i], picks[j]].sort().join('+');
        if (!this.teamCompositions.has(key)) {
          this.teamCompositions.set(key, { wins: 0, losses: 0, total: 0 });
        }
        const comp = this.teamCompositions.get(key);
        comp.total += 1;
        if (result === 1) {
          comp.wins += 1;
        } else {
          comp.losses += 1;
        }
      }
    }
  }

  /**
   * İstatistikleri hesapla
   */
  calculateStats() {
    // Şampiyon istatistiklerini normalize et
    this.championStats.forEach((stats, champion) => {
      if (stats.games > 0) {
        stats.avgKills = stats.kills / stats.games;
        stats.avgDeaths = stats.deaths / stats.games;
        stats.avgAssists = stats.assists / stats.games;
        stats.avgGold = stats.totalGold / stats.games;
        stats.winRate = stats.wins / stats.games;
        stats.avgGameLength = stats.gameLengths.length > 0
          ? stats.gameLengths.reduce((a, b) => a + b, 0) / stats.gameLengths.length
          : 0;
      }
    });
  }

  /**
   * Tüm şampiyonları döndürür
   */
  getChampions() {
    return Array.from(this.champions).sort();
  }

  /**
   * Belirli bir şampiyonun istatistiklerini döndürür
   */
  getChampionStats(champion) {
    return this.championStats.get(champion) || null;
  }

  /**
   * Belirli bir şampiyona karşı en iyi counter'ları döndürür
   */
  getCounters(opponent, limit = 10) {
    const counters = [];
    
    this.matchups.forEach((matchups, champion) => {
      const matchup = matchups.get(opponent);
      if (matchup && matchup.total >= 5) { // En az 5 maç
        const winRate = matchup.wins / matchup.total;
        counters.push({
          champion,
          winRate,
          wins: matchup.wins,
          losses: matchup.losses,
          total: matchup.total
        });
      }
    });

    return counters
      .sort((a, b) => b.winRate - a.winRate)
      .slice(0, limit);
  }

  /**
   * Belirli şampiyonların takım kompozisyonu sinerjisini döndürür
   */
  getTeamSynergy(champions) {
    const sorted = champions.sort();
    const key = sorted.join('+');
    const comp = this.teamCompositions.get(key);
    
    if (comp && comp.total > 0) {
      return {
        winRate: comp.wins / comp.total,
        wins: comp.wins,
        losses: comp.losses,
        total: comp.total
      };
    }
    
    return null;
  }

  /**
   * Geç oyun performansına göre şampiyonları sıralar
   */
  getLateGameChampions(limit = 10) {
    const lateGameStats = [];
    
    this.championStats.forEach((stats, champion) => {
      if (stats.games >= 10) { // En az 10 maç
        // Uzun maçlarda (30+ dakika) win rate
        const longGames = stats.gameLengths.filter(g => g >= 30);
        if (longGames.length > 0) {
          // Bu basitleştirilmiş bir yaklaşım, gerçekte maç bazlı analiz gerekir
          lateGameStats.push({
            champion,
            avgGameLength: stats.avgGameLength,
            winRate: stats.winRate,
            games: stats.games
          });
        }
      }
    });

    return lateGameStats
      .sort((a, b) => {
        // Önce uzun maçlarda win rate'e göre, sonra ortalama maç süresine göre
        if (Math.abs(a.winRate - b.winRate) > 0.05) {
          return b.winRate - a.winRate;
        }
        return b.avgGameLength - a.avgGameLength;
      })
      .slice(0, limit);
  }

  /**
   * Erken oyun performansına göre şampiyonları sıralar
   */
  getEarlyGameChampions(limit = 10) {
    // Bu fonksiyon için CSV'deki goldat10, xpat10, killsat10 verilerini kullanmak gerekir
    // Şimdilik basit bir implementasyon
    const earlyGameStats = [];
    
    this.championStats.forEach((stats, champion) => {
      if (stats.games >= 10) {
        earlyGameStats.push({
          champion,
          winRate: stats.winRate,
          games: stats.games
        });
      }
    });

    return earlyGameStats
      .sort((a, b) => b.winRate - a.winRate)
      .slice(0, limit);
  }
}

// Singleton instance
let dataProcessorInstance = null;

/**
 * DataProcessor instance'ını döndürür
 */
export async function getDataProcessor() {
  if (!dataProcessorInstance) {
    dataProcessorInstance = new DataProcessor();
    await dataProcessorInstance.loadData();
  }
  return dataProcessorInstance;
}

export default DataProcessor;




