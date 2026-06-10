// Локальний dev-сервер: Express + shared explain-handler.
// На продакшені (Vercel) ця функція не використовується — там
// api/explain.js та api/health.js обслуговуються як Serverless Functions.

import express from 'express'
import cors from 'cors'
import { handleExplain, getHealthInfo } from './lib/explain-handler.js'

const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))

const PORT = process.env.PORT || 3001

app.get('/api/health', (_req, res) => {
  res.json(getHealthInfo())
})

app.post('/api/explain', async (req, res) => {
  const { status, body } = await handleExplain(req.body || {})
  res.status(status).json(body)
})

app.listen(PORT, () => {
  const info = getHealthInfo()
  console.log(`[AI proxy] listening on http://localhost:${PORT} (provider: ${info.provider}, primary: ${info.primaryModel}, fallback: ${info.fallbackModel})`)
  if (!info.hasKey) {
    console.log('[AI proxy] GEMINI_API_KEY не задано — /api/explain відповідатиме 503')
    console.log('[AI proxy] Отримай безкоштовний ключ: https://aistudio.google.com/apikey')
  }
})
