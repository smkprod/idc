// Vercel Serverless Function — викликається на /api/explain
import { handleExplain } from '../lib/explain-handler.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Метод не дозволений (потрібно POST)' })
  }

  // На Vercel body парситься автоматично; підстраховка для locally invoked
  const payload =
    typeof req.body === 'string' ? safeParse(req.body) : req.body || {}

  const { status, body } = await handleExplain(payload)
  res.status(status).json(body)
}

function safeParse(s) {
  try { return JSON.parse(s) } catch { return {} }
}
