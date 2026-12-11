import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  generateProductPostContent,
  orchestrateInboxMessage,
} from './src/server/aiOrchestrator';
import { InboxMessage, KnowledgeEntry, Product, Shop, Variant } from './src/domain/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 60;
const rateTracker = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const existing = rateTracker.get(ip);
  if (!existing || existing.resetAt < now) {
    rateTracker.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_LIMIT_MAX) {
    return false;
  }
  existing.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '512kb' }));

  // Baseline security headers compatible with AI Studio iframe
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Rate limit API endpoints
  app.use('/api', (req, res, next) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY;
    const aiConfigured = Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.trim().length >= 10);
    res.json({
      ok: true,
      service: 'GhorShop AI',
      aiConfigured,
      timezone: 'Asia/Dhaka',
      currency: 'BDT',
    });
  });

  // Security guard test endpoint: anonymous visitors cannot mutate server database
  app.post('/api/demo/anonymous-write-guard', (_req, res) => {
    res.status(403).json({
      error: 'Anonymous demo visitors cannot write to the persistent database. All demo changes stay isolated in your browser session.',
    });
  });

  app.post('/api/ai/orchestrate', async (req, res) => {
    try {
      const body = req.body as {
        message?: InboxMessage;
        shop?: Shop;
        products?: Product[];
        variants?: Variant[];
        knowledgeEntries?: KnowledgeEntry[];
      };

      if (!body?.message?.rawText || !body?.shop || !Array.isArray(body.products)) {
        res.status(400).json({ error: 'Invalid orchestration payload.' });
        return;
      }

      const result = await orchestrateInboxMessage({
        message: body.message,
        shop: body.shop,
        products: body.products,
        variants: body.variants ?? [],
        knowledgeEntries: body.knowledgeEntries ?? [],
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Orchestration failed',
      });
    }
  });

  app.post('/api/ai/content', async (req, res) => {
    try {
      const body = req.body as {
        product?: Product;
        variant?: Variant;
        shop?: Shop;
        knowledgeEntries?: KnowledgeEntry[];
      };

      if (!body?.product || !body?.variant || !body?.shop) {
        res.status(400).json({ error: 'Invalid content generation payload.' });
        return;
      }

      const result = await generateProductPostContent({
        product: body.product,
        variant: body.variant,
        shop: body.shop,
        knowledgeEntries: body.knowledgeEntries ?? [],
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Content generation failed',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GhorShop AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
