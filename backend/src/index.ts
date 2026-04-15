import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler';
import accountsRouter from './routes/accounts';
import metricsRouter from './routes/metrics';
import authRouter from './routes/auth';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middleware
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    platforms: [
      'meta',
      'google_analytics',
      'google_ads',
      'microsoft_ads',
      'bing_webmaster',
      'linkedin',
      'google_conversion',
    ],
  });
});

// Routes
app.use('/api/accounts', accountsRouter);
app.use('/api/metrics', metricsRouter);
app.use('/api/auth', authRouter);

// Error handler (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════╗
║   Performance Marketing Platform - Backend       ║
║   Running on http://localhost:${PORT}               ║
╚══════════════════════════════════════════════════╝

Supported platforms:
  ✓ Meta Ads (Facebook & Instagram)
  ✓ Google Analytics 4
  ✓ Google Ads
  ✓ Google Conversion Tracking
  ✓ Microsoft Advertising (Bing Ads)
  ✓ Bing Webmaster Tools
  ✓ LinkedIn Marketing API

Mode: ${process.env.NODE_ENV || 'development'}
`);
});

export default app;
