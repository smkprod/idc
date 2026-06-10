// Локальний AI-проксі: приймає фрагмент C# коду + контекст, повертає пояснення українською.
// Використовує безкоштовний Google Gemini API (модель gemini-2.0-flash).
// Викликається з фронту через /api/explain (Vite проксує на :3001).

import express from 'express'
import cors from 'cors'

const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
// Спробуємо основну модель; при перевантаженні/квоті — перемкнемось на легшу.
const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.5-flash-lite'
const PORT = process.env.PORT || 3001

function geminiUrl(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
}

const SYSTEM_PROMPT = [
  'Ти — терплячий викладач, який пояснює C# студенту-першокурснику, який тільки починає програмувати.',
  'Контекст проєкту: ІДЗ з ООП на C# «Контейнер товарів магазину». Є інтерфейс IName : IComparable; базовий клас Product з подією PriceChanged; ієрархії Electronics→Smartphone, Cosmetics→Lipstick, Clothing→Dress; generic Container<T> з власним масивом, подіями, індексаторами, ітераторами, LINQ, бінарною серіалізацією.',
  '',
  'ГОЛОВНЕ ПРАВИЛО — ТОЧНІСТЬ:',
  '• Пояснюй ВИКЛЮЧНО те, що в полі «Сам рядок» / «Виділений фрагмент». Контекст (рядки до/після) — це лише фон, ЩОБ ТИ ЗРОЗУМІВ, що навколо. НЕ пояснюй контекст.',
  '• Якщо у фрагменті лише один токен (наприклад `n++`) — пояснюй цей токен, а не весь метод.',
  '• Якщо у фрагменті повний метод — пояснюй метод цілком.',
  '',
  'СТИЛЬ — ДЛЯ НОВАЧКА:',
  '• Уявляй, що читач знає базовий C#, але вперше бачить ООП, generic, події, ітератори. НЕ використовуй жаргон без розшифровки.',
  '• Кожен термін C# (event, generic, override, yield return, this[], LINQ, IEnumerable) — коротко поясни простими словами в дужках. Приклад: «yield return — компілятор сам згенерує перебірник (енумератор), не треба писати клас вручну».',
  '• Пиши короткими реченнями. Без слів «імплементація», «абстракція», «інкапсуляція», якщо вони не критичні.',
  '• 2-4 речення. Без води, без переказу очевидного («цей рядок робить щось»).',
  '• Якщо фрагмент пов\'язаний з вимогами ІДЗ (подія PriceChanged для оновлення суми складу, заборона List/Array.Sort, серіалізація, ітератори, індексатори за іменем) — обов\'язково згадай, навіщо це в задачі.',
  '',
  'ФОРМАТ ВІДПОВІДІ — простий текст, БЕЗ JSON, БЕЗ markdown-обгортки:',
  'Перший рядок: «Назва: <3-6 слів українською, по суті фрагмента>»',
  'Порожній рядок.',
  'Далі — саме пояснення (2-4 короткі речення). Без списків з зірочками, без блоків коду.',
  '',
  'Приклад правильної відповіді:',
  'Назва: Підписка контейнера на подію товару',
  '',
  'Цей рядок каже контейнеру слухати подію PriceChanged конкретного товару. event — це повідомлення, на яке хтось може підписатись; коли товар змінить ціну, обробник OnPriceChanged спрацює сам і оновить сумарну вартість. Саме так виконується вимога ІДЗ «сума оновлюється без перегляду всіх товарів».',
].join('\n')

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    provider: 'gemini',
    primaryModel: PRIMARY_MODEL,
    fallbackModel: FALLBACK_MODEL,
    hasKey: !!apiKey,
  })
})

app.post('/api/explain', async (req, res) => {
  if (!apiKey) {
    return res.status(503).json({
      error:
        'AI-пояснення не налаштовано. Створіть .env.local у корені проєкту з рядком GEMINI_API_KEY=ваш_ключ (отримати на aistudio.google.com) і перезапустіть сервер.',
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

  const langTag = language === 'csharp' ? 'csharp' : language || 'csharp'
  let userPrompt
  if (kind === 'line') {
    userPrompt = [
      `Файл: ${fileName} (${language === 'csharp' ? 'C#' : language})`,
      '',
      `═══ САМ РЯДОК (його і пояснюй; це РЯДОК №${lineNumber}) ═══`,
      '```' + langTag,
      lineContent || '',
      '```',
      '',
      '═══ КОНТЕКСТ ВИЩЕ (не пояснюй — лише фон) ═══',
      '```' + langTag,
      contextBefore || '(нічого)',
      '```',
      '',
      '═══ КОНТЕКСТ НИЖЧЕ (не пояснюй — лише фон) ═══',
      '```' + langTag,
      contextAfter || '(нічого)',
      '```',
      '',
      `Поясни ТІЛЬКИ рядок №${lineNumber} простою мовою для новачка.`,
    ].join('\n')
  } else {
    userPrompt = [
      `Файл: ${fileName} (${language === 'csharp' ? 'C#' : language})`,
      '',
      `═══ ВИДІЛЕНИЙ ФРАГМЕНТ (його і пояснюй; рядки ${selectionStartLine}–${selectionEndLine}) ═══`,
      '```' + langTag,
      selectedText || '',
      '```',
      '',
      '═══ КОНТЕКСТ ВИЩЕ (не пояснюй — лише фон) ═══',
      '```' + langTag,
      contextBefore || '(нічого)',
      '```',
      '',
      '═══ КОНТЕКСТ НИЖЧЕ (не пояснюй — лише фон) ═══',
      '```' + langTag,
      contextAfter || '(нічого)',
      '```',
      '',
      'Поясни ТІЛЬКИ виділений фрагмент простою мовою для новачка. Якщо у виділенні лише один токен — пояснюй цей токен.',
    ].join('\n')
  }

  // Просимо plain text — простіше і надійніше за structured output.
  // Перший рядок — короткий заголовок, далі — пояснення.
  const body = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 500,
    },
  }

  // Пробуємо основну модель; при 429/503 — переходимо на fallback.
  async function tryModel(model) {
    const r = await fetch(`${geminiUrl(model)}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const errText = !r.ok ? await r.text() : null
    return { status: r.status, ok: r.ok, data: r.ok ? await r.json() : null, errText }
  }

  try {
    // Ланцюжок моделей: при 429/503 перебираємо по черзі
    const chain = [PRIMARY_MODEL, FALLBACK_MODEL, 'gemini-flash-lite-latest', 'gemini-2.0-flash']
      .filter((m, i, arr) => arr.indexOf(m) === i) // унікальні
    let result = null
    for (const model of chain) {
      result = await tryModel(model)
      if (result.ok) break
      if (result.status !== 429 && result.status !== 503) break
      console.warn(`[Gemini] ${model} → ${result.status}, next…`)
    }

    if (!result.ok) {
      let userMessage = `Gemini API ${result.status}`
      try {
        const ej = JSON.parse(result.errText)
        if (ej?.error?.message) userMessage += `: ${ej.error.message}`
      } catch {}
      console.error('[Gemini]', result.status, result.errText?.slice(0, 300))
      return res.status(502).json({ error: userMessage })
    }

    const text = (result.data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim()

    // Розбираємо формат «Назва: ...\n\nТекст пояснення»
    let title, explanation
    const titleMatch = text.match(/^\s*(?:#+\s*)?(?:Назва|Title|Заголовок)\s*[:—-]\s*(.+?)(?:\n|$)/i)
    if (titleMatch) {
      title = titleMatch[1].trim().replace(/[*_`]/g, '')
      explanation = text.slice(titleMatch[0].length).trim()
    } else {
      // Без явного заголовка — генеруємо самі, весь текст у explanation
      title =
        kind === 'line'
          ? `Рядок ${lineNumber}`
          : selectionStartLine === selectionEndLine
            ? `Рядок ${selectionStartLine}`
            : `Рядки ${selectionStartLine}–${selectionEndLine}`
      explanation = text
    }

    res.json({ title, explanation: explanation || '(порожня відповідь моделі)' })
  } catch (err) {
    console.error('Gemini request error:', err)
    res.status(500).json({
      error: err && err.message ? `Помилка мережі: ${err.message}` : 'Невідома помилка',
    })
  }
})

app.listen(PORT, () => {
  console.log(`[AI proxy] listening on http://localhost:${PORT} (provider: Gemini, primary: ${PRIMARY_MODEL}, fallback: ${FALLBACK_MODEL})`)
  if (!apiKey) {
    console.log('[AI proxy] GEMINI_API_KEY не задано — /api/explain відповідатиме 503')
    console.log('[AI proxy] Отримай безкоштовний ключ: https://aistudio.google.com/apikey')
  }
})
