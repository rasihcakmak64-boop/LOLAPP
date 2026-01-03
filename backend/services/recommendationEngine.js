import { getDataProcessor } from '../utils/dataProcessor.js';
import { getAIService } from './aiService.js';

/**
 * Soru analizi ve tavsiye motoru
 */
class RecommendationEngine {
  constructor() {
    this.dataProcessor = null;
    this.aiService = null;
  }

  /**
   * Data processor ve AI service'i initialize eder
   */
  async initialize() {
    this.dataProcessor = await getDataProcessor();
    this.aiService = getAIService();
  }

  /**
   * Kullanıcı sorusunu analiz eder ve ilgili verileri toplar
   * @param {string} question - Kullanıcı sorusu
   * @returns {Object} Analiz edilmiş soru ve ilgili veriler
   */
  analyzeQuestion(question) {
    const lowerQuestion = question.toLowerCase();
    const analysis = {
      type: 'general',
      champions: [],
      opponent: null,
      teamComposition: [],
      gamePhase: null, // early, mid, late
      position: null, // top, jungle, mid, adc, support
      originalQuestion: question
    };

    // Şampiyon isimlerini bul (basit bir yaklaşım - gerçekte daha gelişmiş NLP gerekir)
    const champions = this.dataProcessor.getChampions();
    champions.forEach(champion => {
      const championLower = champion.toLowerCase();
      if (lowerQuestion.includes(championLower)) {
        if (analysis.opponent === null && (
          lowerQuestion.includes('karşı') || 
          lowerQuestion.includes('rakip') ||
          lowerQuestion.includes('vs') ||
          lowerQuestion.includes('counter')
        )) {
          analysis.opponent = champion;
        } else {
          analysis.champions.push(champion);
        }
      }
    });

    // Soru tipini belirle
    if (lowerQuestion.includes('karşı') || lowerQuestion.includes('rakip') || lowerQuestion.includes('counter')) {
      analysis.type = 'matchup';
    } else if (lowerQuestion.includes('takım') || lowerQuestion.includes('kompozisyon') || lowerQuestion.includes('sinerji')) {
      analysis.type = 'team_composition';
    } else if (lowerQuestion.includes('geç oyun') || lowerQuestion.includes('late game') || lowerQuestion.includes('uzun maç')) {
      analysis.type = 'late_game';
      analysis.gamePhase = 'late';
    } else if (lowerQuestion.includes('erken oyun') || lowerQuestion.includes('early game') || lowerQuestion.includes('baskı')) {
      analysis.type = 'early_game';
      analysis.gamePhase = 'early';
    } else if (lowerQuestion.includes('adc') || lowerQuestion.includes('bot')) {
      analysis.position = 'adc';
    } else if (lowerQuestion.includes('jungle') || lowerQuestion.includes('jungle')) {
      analysis.position = 'jungle';
    } else if (lowerQuestion.includes('mid') || lowerQuestion.includes('orta')) {
      analysis.position = 'mid';
    } else if (lowerQuestion.includes('top') || lowerQuestion.includes('üst')) {
      analysis.position = 'top';
    } else if (lowerQuestion.includes('support') || lowerQuestion.includes('destek')) {
      analysis.position = 'support';
    }

    return analysis;
  }

  /**
   * Analiz edilmiş soru için veri toplar
   * @param {Object} analysis - Analiz edilmiş soru
   * @returns {Object} Toplanan veriler
   */
  async gatherData(analysis) {
    const data = {
      matchups: [],
      stats: null,
      champions: [],
      teamComposition: null,
      lateGameChampions: [],
      earlyGameChampions: []
    };

    // Matchup sorusu
    if (analysis.type === 'matchup' && analysis.opponent) {
      const counters = this.dataProcessor.getCounters(analysis.opponent, 10);
      data.matchups = counters;
    }

    // Şampiyon istatistikleri
    if (analysis.champions.length > 0) {
      const champion = analysis.champions[0];
      data.stats = this.dataProcessor.getChampionStats(champion);
    }

    // Takım kompozisyonu
    if (analysis.type === 'team_composition' && analysis.champions.length >= 2) {
      const synergy = this.dataProcessor.getTeamSynergy(analysis.champions);
      data.teamComposition = synergy;
    }

    // Geç oyun şampiyonları
    if (analysis.type === 'late_game') {
      data.lateGameChampions = this.dataProcessor.getLateGameChampions(10);
    }

    // Erken oyun şampiyonları
    if (analysis.type === 'early_game') {
      data.earlyGameChampions = this.dataProcessor.getEarlyGameChampions(10);
    }

    // Şampiyon listesi
    if (analysis.champions.length > 0) {
      data.champions = analysis.champions;
    }

    return data;
  }

  /**
   * Kullanıcı sorusuna cevap üretir
   * @param {string} question - Kullanıcı sorusu
   * @returns {Promise<Object>} Cevap ve ilgili veriler
   */
  async getRecommendation(question) {
    if (!this.dataProcessor) {
      await this.initialize();
    }

    // Soruyu analiz et
    const analysis = this.analyzeQuestion(question);
    
    // İlgili verileri topla
    const data = await this.gatherData(analysis);

    // AI'dan tavsiye al
    let aiResponse = null;
    let error = null;

    try {
      aiResponse = await this.aiService.getRecommendation(question, data);
    } catch (err) {
      console.error('AI Service Error:', err);
      error = err.message;
      
      // AI çalışmazsa basit bir cevap ver
      if (analysis.type === 'matchup' && analysis.opponent && data.matchups.length > 0) {
        const topCounter = data.matchups[0];
        aiResponse = `${analysis.opponent}'e karşı en iyi seçim ${topCounter.champion} (${(topCounter.winRate * 100).toFixed(1)}% win rate).`;
      } else if (data.stats) {
        aiResponse = `${analysis.champions[0]} istatistikleri: ${(data.stats.winRate * 100).toFixed(1)}% win rate, ${data.stats.games} maç.`;
      } else {
        aiResponse = 'Üzgünüm, AI servisi şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.';
      }
    }

    return {
      question: question,
      answer: aiResponse,
      analysis: analysis,
      data: data,
      error: error
    };
  }
}

// Singleton instance
let recommendationEngineInstance = null;

/**
 * RecommendationEngine instance'ını döndürür
 */
export async function getRecommendationEngine() {
  if (!recommendationEngineInstance) {
    recommendationEngineInstance = new RecommendationEngine();
    await recommendationEngineInstance.initialize();
  }
  return recommendationEngineInstance;
}

export default RecommendationEngine;




