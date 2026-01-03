import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDataProcessor } from './utils/dataProcessor.js';
import { getRecommendationEngine } from './services/recommendationEngine.js';
import { getDraftAnalyzer } from './services/draftAnalyzer.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// Middleware
app.use(cors({
  origin: CORS_ORIGIN,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'LoL Recommendation API is running',
    timestamp: new Date().toISOString()
  });
});

// API routes will be added here
app.get('/api', (req, res) => {
  res.json({ 
    message: 'LoL Recommendation API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      ask: 'POST /api/ask',
      champions: 'GET /api/champions',
      matchups: 'GET /api/matchups/:champion',
      stats: 'GET /api/stats/:champion'
    }
  });
});

// Champions endpoint
app.get('/api/champions', async (req, res) => {
  try {
    const dataProcessor = await getDataProcessor();
    const champions = dataProcessor.getChampions();
    res.json({
      success: true,
      count: champions.length,
      champions
    });
  } catch (error) {
    console.error('Error getting champions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get champions'
    });
  }
});

// Champion stats endpoint
app.get('/api/stats/:champion', async (req, res) => {
  try {
    const { champion } = req.params;
    const dataProcessor = await getDataProcessor();
    const stats = dataProcessor.getChampionStats(champion);
    
    if (!stats) {
      return res.status(404).json({
        success: false,
        error: `Champion "${champion}" not found`
      });
    }
    
    res.json({
      success: true,
      champion,
      stats: {
        games: stats.games,
        wins: stats.wins,
        losses: stats.losses,
        winRate: stats.winRate,
        avgKills: stats.avgKills,
        avgDeaths: stats.avgDeaths,
        avgAssists: stats.avgAssists,
        avgGold: stats.avgGold,
        avgGameLength: stats.avgGameLength
      }
    });
  } catch (error) {
    console.error('Error getting champion stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get champion stats'
    });
  }
});

// Matchups endpoint
app.get('/api/matchups/:champion', async (req, res) => {
  try {
    const { champion } = req.params;
    const limit = parseInt(req.query.limit) || 10;
    const dataProcessor = await getDataProcessor();
    const counters = dataProcessor.getCounters(champion, limit);
    
    res.json({
      success: true,
      opponent: champion,
      counters: counters.map(c => ({
        champion: c.champion,
        winRate: c.winRate,
        wins: c.wins,
        losses: c.losses,
        total: c.total
      }))
    });
  } catch (error) {
    console.error('Error getting matchups:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get matchups'
    });
  }
});

// Draft endpoints
app.post('/api/draft/analyze', async (req, res) => {
  try {
    const { blueTeam = [], redTeam = [], blueBans = [], redBans = [] } = req.body;

    if (!Array.isArray(blueTeam) || !Array.isArray(redTeam) || 
        !Array.isArray(blueBans) || !Array.isArray(redBans)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid draft state format'
      });
    }

    const draftAnalyzer = await getDraftAnalyzer();
    const analysis = await draftAnalyzer.analyzeDraft({
      blueTeam,
      redTeam,
      blueBans,
      redBans
    });

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    console.error('Error in /api/draft/analyze:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze draft',
      message: error.message
    });
  }
});

app.get('/api/draft/suggestions', async (req, res) => {
  try {
    const { team, phase, blueTeam = [], redTeam = [], blueBans = [], redBans = [] } = req.query;

    if (!team || !phase) {
      return res.status(400).json({
        success: false,
        error: 'team and phase parameters are required'
      });
    }

    if (team !== 'blue' && team !== 'red') {
      return res.status(400).json({
        success: false,
        error: 'team must be "blue" or "red"'
      });
    }

    if (phase !== 'ban' && phase !== 'pick') {
      return res.status(400).json({
        success: false,
        error: 'phase must be "ban" or "pick"'
      });
    }

    const draftAnalyzer = await getDraftAnalyzer();
    let suggestions = [];

    const allBans = [
      ...(Array.isArray(blueBans) ? blueBans : []),
      ...(Array.isArray(redBans) ? redBans : [])
    ];

    if (phase === 'ban') {
      const enemyTeam = team === 'blue' ? redTeam : blueTeam;
      const myTeam = team === 'blue' ? blueTeam : redTeam;
      suggestions = draftAnalyzer.getBanSuggestions(
        Array.isArray(enemyTeam) ? enemyTeam : [],
        Array.isArray(myTeam) ? myTeam : [],
        allBans,
        10
      );
    } else {
      const myTeam = team === 'blue' ? (Array.isArray(blueTeam) ? blueTeam : []) : (Array.isArray(redTeam) ? redTeam : []);
      const enemyTeam = team === 'blue' ? (Array.isArray(redTeam) ? redTeam : []) : (Array.isArray(blueTeam) ? blueTeam : []);
      suggestions = draftAnalyzer.getPickSuggestions(myTeam, enemyTeam, allBans, 10);
    }

    res.json({
      success: true,
      team,
      phase,
      suggestions
    });
  } catch (error) {
    console.error('Error in /api/draft/suggestions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get suggestions',
      message: error.message
    });
  }
});

// Ask endpoint - Ana soru-cevap endpoint'i
app.post('/api/ask', async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Question is required and must be a non-empty string'
      });
    }

    const recommendationEngine = await getRecommendationEngine();
    const result = await recommendationEngine.getRecommendation(question.trim());

    res.json({
      success: true,
      question: result.question,
      answer: result.answer,
      analysis: {
        type: result.analysis.type,
        champions: result.analysis.champions,
        opponent: result.analysis.opponent,
        gamePhase: result.analysis.gamePhase,
        position: result.analysis.position
      },
      data: {
        hasMatchups: result.data.matchups && result.data.matchups.length > 0,
        hasStats: result.data.stats !== null,
        hasTeamComposition: result.data.teamComposition !== null,
        matchupCount: result.data.matchups ? result.data.matchups.length : 0
      },
      error: result.error || null
    });
  } catch (error) {
    console.error('Error in /api/ask:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process question',
      message: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Initialize data processor on startup
let dataProcessorReady = false;

async function initializeData() {
  try {
    console.log('🔄 Initializing data processor...');
    await getDataProcessor();
    dataProcessorReady = true;
    console.log('✅ Data processor ready');
  } catch (error) {
    console.error('❌ Failed to initialize data processor:', error);
  }
}

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📚 API info: http://localhost:${PORT}/api`);
  
  // Check if API key is set
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('⚠️  Warning: ANTHROPIC_API_KEY is not set in .env file');
  }
  
  // Initialize data processor
  await initializeData();
});

export default app;

