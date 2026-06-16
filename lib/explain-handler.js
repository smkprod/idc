// Shared логіка для обох середовищ:
//   • локально: викликається з server.js (Express)
//   • Vercel: викликається з api/explain.js (Serverless Function)
// Залежностей нема — нативний fetch (Node 18+).

const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.5-flash-lite'

const SYSTEM_PROMPT = [
  'Ти — наставник, який пояснює C# першокурснику простими словами.',
  'Проєкт: ІДЗ «Контейнер товарів магазину» — класи Product (подія PriceChanged), Electronics, Clothing, Cosmetics; generic Container<T> з масивом, індексаторами, ітераторами, LINQ, серіалізацією.',
  '',
  'ПРАВИЛА:',
  '1. Пояснюй ТІЛЬКИ виділений рядок або фрагмент. Контекст навколо — лише для розуміння, не пояснюй його.',
  '2. Пиши як для школяра: короткі речення, без складних слів. C#-терміни (event, generic, yield return, override, LINQ тощо) одразу поясни в дужках простими словами.',
  '3. Обсяг: 2–3 речення. Якщо фрагмент великий — до 4 речень.',
  '4. Якщо рядок стосується вимог ІДЗ — скажи навіщо він там.',
  '',
  'ФОРМАТ — тільки plain text, без markdown, без JSON:',
  'Рядок 1: «Назва: <3–5 слів>»',
  'Порожній рядок.',
  'Пояснення (2–3 речення).',
  '',
  'Приклад:',
  'Назва: Підписка на подію зміни ціни',
  '',
  'Цей рядок каже контейнеру стежити за подією PriceChanged одного товару. Коли товар змінить ціну, метод OnPriceChanged спрацює автоматично і оновить загальну суму. Саме так ІДЗ вимагає оновлювати суму без перегляду всіх товарів вручну.',
].join('\n')

function geminiUrl(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
}

function buildPrompt(payload) {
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
  } = payload

  const langTag = language === 'csharp' ? 'csharp' : language || 'csharp'

  if (kind === 'line') {
    return [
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
  }

  return [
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

async function tryModel(model, body, apiKey) {
  const r = await fetch(`${geminiUrl(model)}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return {
    status: r.status,
    ok: r.ok,
    data: r.ok ? await r.json() : null,
    errText: !r.ok ? await r.text() : null,
  }
}

/**
 * Головний обробник. Приймає payload (line або selection), повертає {status, body}.
 * Виклик: const { status, body } = await handleExplain(payload)
 */
export async function handleExplain(payload) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY

  if (!apiKey) {
    return {
      status: 503,
      body: {
        error:
          'AI-пояснення не налаштовано. На Vercel: Settings → Environment Variables → додай GEMINI_API_KEY (отримати: https://aistudio.google.com/apikey), потім Redeploy. Локально: створи .env.local з GEMINI_API_KEY=...',
      },
    }
  }

  const { kind } = payload || {}
  if (!kind || (kind !== 'line' && kind !== 'selection')) {
    return { status: 400, body: { error: 'kind має бути "line" або "selection"' } }
  }

  const body = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: 'user', parts: [{ text: buildPrompt(payload) }] }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1024,
      thinkingConfig: { thinkingBudget: 512 },
    },
  }

  const chain = [PRIMARY_MODEL, FALLBACK_MODEL, 'gemini-flash-lite-latest', 'gemini-2.0-flash']
    .filter((m, i, arr) => arr.indexOf(m) === i)

  let result = null
  try {
    for (const model of chain) {
      result = await tryModel(model, body, apiKey)
      if (result.ok) break
      if (result.status !== 429 && result.status !== 503) break
      console.warn(`[Gemini] ${model} → ${result.status}, next…`)
    }
  } catch (err) {
    console.error('Gemini network error:', err)
    return { status: 500, body: { error: `Помилка мережі: ${err.message || err}` } }
  }

  if (!result.ok) {
    let userMessage = `Gemini API ${result.status}`
    try {
      const ej = JSON.parse(result.errText)
      if (ej?.error?.message) userMessage += `: ${ej.error.message}`
    } catch {}
    console.error('[Gemini]', result.status, result.errText?.slice(0, 300))
    return { status: 502, body: { error: userMessage } }
  }

  const text = (result.data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim()

  let title, explanation
  const titleMatch = text.match(/^\s*(?:#+\s*)?(?:Назва|Title|Заголовок)\s*[:—-]\s*(.+?)(?:\n|$)/i)
  if (titleMatch) {
    title = titleMatch[1].trim().replace(/[*_`]/g, '')
    explanation = text.slice(titleMatch[0].length).trim()
  } else {
    title =
      kind === 'line'
        ? `Рядок ${payload.lineNumber}`
        : payload.selectionStartLine === payload.selectionEndLine
          ? `Рядок ${payload.selectionStartLine}`
          : `Рядки ${payload.selectionStartLine}–${payload.selectionEndLine}`
    explanation = text
  }

  return {
    status: 200,
    body: { title, explanation: explanation || '(порожня відповідь моделі)' },
  }
}

export function getHealthInfo() {
  return {
    ok: true,
    provider: 'gemini',
    primaryModel: PRIMARY_MODEL,
    fallbackModel: FALLBACK_MODEL,
    hasKey: !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY),
  }
}
