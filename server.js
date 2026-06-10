// Локальний AI-проксі: приймає фрагмент C# коду + контекст, повертає пояснення українською.
// Викликається з фронту через /api/explain (Vite проксує на :3001).

import express from 'express'
import cors from 'cors'
import Anthropic from '@anthropic-ai/sdk'

const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))

const apiKey = process.env.ANTHROPIC_API_KEY
const client = apiKey ? new Anthropic({ apiKey }) : null

const PORT = process.env.PORT || 3001

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasKey: !!apiKey })
})

app.post('/api/explain', async (req, res) => {
  if (!client) {
    return res.status(503).json({
      error:
        'AI-пояснення не налаштовано. Створіть файл .env.local у корені проєкту з рядком ANTHROPIC_API_KEY=ваш_ключ і перезапустіть сервер.',
    })
  }

  const {
    fileName,
    language,
    kind,
    lineNumber,
    lineContent,
    selectionStartLine,
    selectionEndLine,
    selectedText,
    contextBefore,
    contextAfter,
  } = req.body || {}

  if (!kind || (kind !== 'line' && kind !== 'selection')) {
    return res.status(400).json({ error: 'kind має бути "line" або "selection"' })
  }

  let userPrompt
  if (kind === 'line') {
    userPrompt = [
      `Файл: ${fileName} (${language === 'csharp' ? 'C#' : language})`,
      `Поясни рядок №${lineNumber}. Сам рядок:`,
      '```' + (language || 'csharp'),
      lineContent || '',
      '```',
      '',
      'Контекст (≈10 рядків до):',
      '```' + (language || 'csharp'),
      contextBefore || '',
      '```',
      '',
      'Контекст (≈10 рядків після):',
      '```' + (language || 'csharp'),
      contextAfter || '',
      '```',
    ].join('\n')
  } else {
    userPrompt = [
      `Файл: ${fileName} (${language === 'csharp' ? 'C#' : language})`,
      `Поясни виділений фрагмент (рядки ${selectionStartLine}–${selectionEndLine}):`,
      '```' + (language || 'csharp'),
      selectedText || '',
      '```',
      '',
      'Контекст (≈10 рядків до):',
      '```' + (language || 'csharp'),
      contextBefore || '',
      '```',
      '',
      'Контекст (≈10 рядків після):',
      '```' + (language || 'csharp'),
      contextAfter || '',
      '```',
    ].join('\n')
  }

  const systemPrompt = [
    'Ти — викладач, який пояснює C# студентам українською мовою.',
    'Тобі дають фрагмент коду (один рядок або кілька) із більшого проєкту "Контейнер товарів магазину" (ІДЗ з ООП на C#).',
    'У проєкті є: інтерфейс IName : IComparable; базовий клас Product з подією PriceChanged; ієрархії Electronics→Smartphone, Cosmetics→Lipstick, Clothing→Dress; generic Container<T> з масивом, подіями, індексаторами, ітераторами, LINQ, бінарною серіалізацією.',
    'ПРАВИЛА:',
    '1. Поясни КОНКРЕТНО що робить цей фрагмент і ЧОМУ. Не переказуй очевидне ("це рядок коду").',
    '2. Якщо є цікаві C#-конструкції (yield, event, generic, override, pattern matching, expression-bodied member, switch-expression, this[] індексатор, LINQ-методи) — назви її і коротко поясни.',
    '3. Якщо фрагмент пов\'язаний з вимогами ІДЗ (подія PriceChanged для суми складу, заборона на List/Array.Sort, серіалізація, ітератори) — згадай це.',
    '4. Українська мова. 2-5 речень. Без води.',
    'Відповідай ТІЛЬКИ JSON-об\'єктом виду: {"title": "коротка назва (3-7 слів)", "explanation": "сам опис"}. Жодного тексту поза JSON.',
  ].join('\n')

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const textBlock = response.content.find((b) => b.type === 'text')
    const raw = textBlock ? textBlock.text.trim() : ''

    // Розбираємо JSON, навіть якщо модель додала ```json обгортку
    let parsed = null
    try {
      parsed = JSON.parse(raw)
    } catch {
      const m = raw.match(/\{[\s\S]*\}/)
      if (m) {
        try {
          parsed = JSON.parse(m[0])
        } catch {}
      }
    }

    if (!parsed || typeof parsed.explanation !== 'string') {
      // fallback — повертаємо як plain text
      return res.json({
        title: kind === 'line' ? `Рядок ${lineNumber}` : `Рядки ${selectionStartLine}–${selectionEndLine}`,
        explanation: raw || '(порожня відповідь моделі)',
      })
    }

    res.json({
      title: parsed.title || (kind === 'line' ? `Рядок ${lineNumber}` : `Виділений фрагмент`),
      explanation: parsed.explanation,
    })
  } catch (err) {
    console.error('Claude API error:', err)
    res.status(500).json({
      error:
        err && err.message
          ? `Помилка AI: ${err.message}`
          : 'Невідома помилка при зверненні до Claude API',
    })
  }
})

app.listen(PORT, () => {
  console.log(`[AI proxy] listening on http://localhost:${PORT}`)
  if (!apiKey) console.log('[AI proxy] ANTHROPIC_API_KEY не задано — /api/explain відповідатиме 503')
})
