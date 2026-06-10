// Vercel Serverless Function — /api/health
import { getHealthInfo } from '../lib/explain-handler.js'

export default function handler(_req, res) {
  res.status(200).json(getHealthInfo())
}
