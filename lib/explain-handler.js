// Shared логіка для обох середовищ:
//   • локально: викликається з server.js (Express)
//   • Vercel: викликається з api/explain.js (Serverless Function)
// Залежностей нема — нативний fetch (Node 18+).

const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.5-flash-lite'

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
    generationConfig: { temperature: 0.3, maxOutputTokens: 500 },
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
