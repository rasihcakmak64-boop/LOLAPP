import Anthropic from '@anthropic-ai/sdk';

/**
 * Anthropic Claude API servisi
 */
class AIService {
  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    
    if (!apiKey) {
      console.warn('⚠️  ANTHROPIC_API_KEY is not set. AI features will not work.');
      this.client = null;
    } else {
      this.client = new Anthropic({
        apiKey: apiKey
      });
    }
  }

  /**
   * Claude'a mesaj gönderir ve cevap alır
   * @param {string} message - Kullanıcı mesajı
   * @param {string} systemPrompt - System prompt
   * @param {Array} context - Ek context verileri
   * @returns {Promise<string>} AI cevabı
   */
  async ask(message, systemPrompt, context = []) {
    if (!this.client) {
      throw new Error('Anthropic API key is not configured');
    }

    try {
      // Context'i mesaja ekle
      let fullMessage = message;
      if (context.length > 0) {
        const contextText = context.map(c => {
          if (typeof c === 'string') return c;
          return JSON.stringify(c, null, 2);
        }).join('\n\n');
        fullMessage = `${message}\n\nİlgili veriler:\n${contextText}`;
      }

      const response = await this.client.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1024,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: fullMessage
          }
        ]
      });

      // Response'dan text'i çıkar
      const textContent = response.content.find(
        content => content.type === 'text'
      );

      return textContent ? textContent.text : 'Cevap alınamadı.';
    } catch (error) {
      console.error('AI Service Error:', error);
      throw new Error(`AI servisi hatası: ${error.message}`);
    }
  }

  /**
   * League of Legends tavsiye sorusu için özel metod
   * @param {string} question - Kullanıcı sorusu
   * @param {Object} data - İlgili veri (matchups, stats, vb.)
   * @returns {Promise<string>} Tavsiye cevabı
   */
  async getRecommendation(question, data) {
    const systemPrompt = `Sen bir League of Legends uzmanı ve tavsiye asistanısın. 
Kullanıcılara şampiyon seçimi, matchup'lar, takım kompozisyonları ve oyun stratejileri hakkında 
Türkçe olarak detaylı ve yardımcı tavsiyeler veriyorsun.

Önemli kurallar:
- Verileri kullanarak objektif tavsiyeler ver
- Win rate ve istatistikleri belirt
- Pratik ve uygulanabilir öneriler sun
- Türkçe ve samimi bir dil kullan
- Eğer yeterli veri yoksa bunu belirt
- Şampiyon isimlerini doğru kullan`;

    // Data'yı context'e çevir
    const context = [];
    
    if (data.matchups && data.matchups.length > 0) {
      context.push(`Matchup verileri:\n${JSON.stringify(data.matchups, null, 2)}`);
    }
    
    if (data.stats) {
      context.push(`Şampiyon istatistikleri:\n${JSON.stringify(data.stats, null, 2)}`);
    }
    
    if (data.champions && data.champions.length > 0) {
      context.push(`İlgili şampiyonlar: ${data.champions.join(', ')}`);
    }
    
    if (data.teamComposition) {
      context.push(`Takım kompozisyonu analizi:\n${JSON.stringify(data.teamComposition, null, 2)}`);
    }

    return await this.ask(question, systemPrompt, context);
  }
}

// Singleton instance
let aiServiceInstance = null;

/**
 * AIService instance'ını döndürür
 */
export function getAIService() {
  if (!aiServiceInstance) {
    aiServiceInstance = new AIService();
  }
  return aiServiceInstance;
}

export default AIService;




