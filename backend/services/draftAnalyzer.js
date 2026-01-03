import { getDataProcessor } from '../utils/dataProcessor.js';

/**
 * Draft analiz servisi
 */
class DraftAnalyzer {
  constructor() {
    this.dataProcessor = null;
  }

  async initialize() {
    this.dataProcessor = await getDataProcessor();
  }

  /**
   * Draft durumunu analiz eder
   * @param {Object} draftState - Draft durumu
   * @returns {Object} Analiz sonuçları
   */
  async analyzeDraft(draftState) {
    if (!this.dataProcessor) {
      await this.initialize();
    }

    const { blueTeam, redTeam, blueBans, redBans } = draftState;

    const analysis = {
      matchups: this.analyzeMatchups(blueTeam, redTeam),
      blueSynergy: this.analyzeTeamSynergy(blueTeam),
      redSynergy: this.analyzeTeamSynergy(redTeam),
      blueCounters: this.getCounterSuggestions(blueTeam, redTeam, 'blue'),
      redCounters: this.getCounterSuggestions(redTeam, blueTeam, 'red'),
      overallScore: this.calculateOverallScore(blueTeam, redTeam, blueBans, redBans)
    };

    return analysis;
  }

  /**
   * Matchup analizi yapar
   */
  analyzeMatchups(blueTeam, redTeam) {
    const matchups = [];

    blueTeam.forEach(blueChamp => {
      redTeam.forEach(redChamp => {
        // DataProcessor'dan matchup verilerini al
        const matchup = this.dataProcessor.matchups?.get(blueChamp);
        if (matchup) {
          const vsRed = matchup.get(redChamp);
          if (vsRed && vsRed.total >= 5) {
            matchups.push({
              blue: blueChamp,
              red: redChamp,
              winRate: vsRed.wins / vsRed.total,
              wins: vsRed.wins,
              losses: vsRed.losses,
              total: vsRed.total
            });
          }
        }
      });
    });

    return matchups;
  }

  /**
   * Takım sinerjisi analizi
   */
  analyzeTeamSynergy(team) {
    if (team.length < 2) {
      return {
        score: 0,
        combinations: []
      };
    }

    const combinations = [];
    let totalSynergy = 0;
    let validCombinations = 0;

    // 2'li kombinasyonlar
    for (let i = 0; i < team.length; i++) {
      for (let j = i + 1; j < team.length; j++) {
        const synergy = this.dataProcessor.getTeamSynergy([team[i], team[j]]);
        if (synergy) {
          combinations.push({
            champions: [team[i], team[j]],
            winRate: synergy.winRate,
            games: synergy.total
          });
          totalSynergy += synergy.winRate;
          validCombinations++;
        }
      }
    }

    // 3'lü kombinasyonlar (eğer 3+ şampiyon varsa)
    if (team.length >= 3) {
      for (let i = 0; i < team.length; i++) {
        for (let j = i + 1; j < team.length; j++) {
          for (let k = j + 1; k < team.length; k++) {
            const synergy = this.dataProcessor.getTeamSynergy([team[i], team[j], team[k]]);
            if (synergy) {
              combinations.push({
                champions: [team[i], team[j], team[k]],
                winRate: synergy.winRate,
                games: synergy.total
              });
              totalSynergy += synergy.winRate;
              validCombinations++;
            }
          }
        }
      }
    }

    const avgSynergy = validCombinations > 0 ? totalSynergy / validCombinations : 0;

    return {
      score: avgSynergy,
      combinations: combinations.sort((a, b) => b.winRate - a.winRate).slice(0, 10)
    };
  }

  /**
   * Counter önerileri
   */
  getCounterSuggestions(myTeam, enemyTeam, teamSide) {
    if (enemyTeam.length === 0) {
      return [];
    }

    const suggestions = new Map();

    // Her düşman şampiyon için en iyi counter'ları bul
    enemyTeam.forEach(enemyChamp => {
      const counters = this.dataProcessor.getCounters(enemyChamp, 10);
      counters.forEach(counter => {
        // Zaten seçilmiş şampiyonları filtrele
        if (!myTeam.includes(counter.champion) && !enemyTeam.includes(counter.champion)) {
          if (!suggestions.has(counter.champion)) {
            suggestions.set(counter.champion, {
              champion: counter.champion,
              winRates: [],
              totalGames: 0,
              avgWinRate: 0
            });
          }

          const suggestion = suggestions.get(counter.champion);
          suggestion.winRates.push(counter.winRate);
          suggestion.totalGames += counter.total;
        }
      });
    });

    // Ortalama win rate hesapla
    const result = Array.from(suggestions.values()).map(suggestion => {
      suggestion.avgWinRate = suggestion.winRates.reduce((a, b) => a + b, 0) / suggestion.winRates.length;
      return suggestion;
    });

    return result
      .sort((a, b) => b.avgWinRate - a.avgWinRate)
      .slice(0, 10)
      .map(s => ({
        champion: s.champion,
        winRate: s.avgWinRate,
        totalGames: s.totalGames
      }));
  }

  /**
   * Genel skor hesaplama
   */
  calculateOverallScore(blueTeam, redTeam, blueBans, redBans) {
    let blueScore = 0;
    let redScore = 0;

    // Takım sinerjisi skorları
    const blueSynergy = this.analyzeTeamSynergy(blueTeam);
    const redSynergy = this.analyzeTeamSynergy(redTeam);
    blueScore += blueSynergy.score * 0.4;
    redScore += redSynergy.score * 0.4;

    // Matchup skorları
    const matchups = this.analyzeMatchups(blueTeam, redTeam);
    if (matchups.length > 0) {
      const avgBlueWinRate = matchups.reduce((sum, m) => sum + m.winRate, 0) / matchups.length;
      blueScore += avgBlueWinRate * 0.4;
      redScore += (1 - avgBlueWinRate) * 0.4;
    }

    // Şampiyon istatistikleri
    blueTeam.forEach(champ => {
      const stats = this.dataProcessor.getChampionStats(champ);
      if (stats) {
        blueScore += stats.winRate * 0.2 / blueTeam.length;
      }
    });

    redTeam.forEach(champ => {
      const stats = this.dataProcessor.getChampionStats(champ);
      if (stats) {
        redScore += stats.winRate * 0.2 / redTeam.length;
      }
    });

    return {
      blue: Math.min(100, Math.round(blueScore * 100)),
      red: Math.min(100, Math.round(redScore * 100))
    };
  }

  /**
   * Ban önerileri
   */
  getBanSuggestions(enemyTeam, myTeam, allBans = [], limit = 10) {
    const suggestions = [];

    // Düşman takımın potansiyel seçimlerini counter eden şampiyonları banla
    const allChampions = this.dataProcessor.getChampions();
    
    allChampions.forEach(champion => {
      // Zaten seçilmiş, banlanmış veya düşman takımda olan şampiyonları atla
      if (enemyTeam.includes(champion) || myTeam.includes(champion) || allBans.includes(champion)) {
        return;
      }

      // Bu şampiyonun düşman takıma karşı genel performansı
      let totalWinRate = 0;
      let totalGames = 0;

      enemyTeam.forEach(enemyChamp => {
        const matchup = this.dataProcessor.matchups.get(champion);
        if (matchup) {
          const vsEnemy = matchup.get(enemyChamp);
          if (vsEnemy && vsEnemy.total >= 5) {
            totalWinRate += (vsEnemy.wins / vsEnemy.total) * vsEnemy.total;
            totalGames += vsEnemy.total;
          }
        }
      });

      if (totalGames > 0) {
        const avgWinRate = totalWinRate / totalGames;
        suggestions.push({
          champion,
          winRate: avgWinRate,
          totalGames
        });
      }
    });

    return suggestions
      .sort((a, b) => b.winRate - a.winRate)
      .slice(0, limit);
  }

  /**
   * Pick önerileri
   */
  getPickSuggestions(myTeam, enemyTeam, allBans = [], limit = 10) {
    // Counter önerilerini kullan
    const counters = this.getCounterSuggestions(myTeam, enemyTeam, 'blue', allBans);
    
    // Sinerji önerilerini de ekle
    const synergySuggestions = [];
    const allChampions = this.dataProcessor.getChampions();

    allChampions.forEach(champion => {
      // Seçilmiş veya banlanmış şampiyonları atla
      if (myTeam.includes(champion) || enemyTeam.includes(champion) || 
          allBans.includes(champion)) {
        return;
      }

      // Mevcut takımla sinerjisi
      if (myTeam.length > 0) {
        const testTeam = [...myTeam, champion];
        const synergy = this.analyzeTeamSynergy(testTeam);
        if (synergy.score > 0) {
          synergySuggestions.push({
            champion,
            synergyScore: synergy.score,
            type: 'synergy'
          });
        }
      }
    });

    // Counter ve sinerji önerilerini birleştir
    const combined = new Map();

    counters.forEach(c => {
      combined.set(c.champion, {
        champion: c.champion,
        winRate: c.winRate,
        synergyScore: 0,
        type: 'counter'
      });
    });

    synergySuggestions.forEach(s => {
      if (combined.has(s.champion)) {
        combined.get(s.champion).synergyScore = s.synergyScore;
        combined.get(s.champion).type = 'both';
      } else {
        combined.set(s.champion, {
          champion: s.champion,
          winRate: 0,
          synergyScore: s.synergyScore,
          type: 'synergy'
        });
      }
    });

    // Skorlama: winRate * 0.6 + synergyScore * 0.4
    const result = Array.from(combined.values()).map(s => ({
      ...s,
      score: (s.winRate * 0.6) + (s.synergyScore * 0.4)
    }));

    return result
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}

// Singleton instance
let draftAnalyzerInstance = null;

/**
 * DraftAnalyzer instance'ını döndürür
 */
export async function getDraftAnalyzer() {
  if (!draftAnalyzerInstance) {
    draftAnalyzerInstance = new DraftAnalyzer();
    await draftAnalyzerInstance.initialize();
  }
  return draftAnalyzerInstance;
}

export default DraftAnalyzer;

