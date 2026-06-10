import { useEffect } from 'react'

// Знайти найвужчий регіон, що покриває діапазон
function findRegion(regions, startLine, endLine) {
  if (!regions || regions.length === 0) return null
  let best = null
  let bestSpan = Infinity
  for (const r of regions) {
    if (r.startLine <= startLine && r.endLine >= endLine) {
      const span = r.endLine - r.startLine
      if (span < bestSpan) {
        best = r
        bestSpan = span
      }
    }
  }
  return best
}

// Кілька рядків навколо для контексту, що йде в AI
function sliceContext(content, fromLine, toLine) {
  const lines = content.split('\n')
  const start = Math.max(0, fromLine - 1)
  const end = Math.min(lines.length, toLine)
  return lines.slice(start, end).join('\n')
}

// Кешований ключ
function lineKey(fileId, lineNumber) {
  return `${fileId}:L${lineNumber}`
}
function selKey(fileId, start, end, text) {
  return `${fileId}:S${start}-${end}:${text.length}`
}

function AIBadge({ state }) {
  if (state?.loading) return <span className="explain-ai-state loading">🤖 AI готує пояснення…</span>
  if (state?.error) return <span className="explain-ai-state error">⚠ {state.error}</span>
  if (state?.explanation) return <span className="explain-ai-state ok">🤖 згенеровано AI</span>
  return null
}

export default function ExplanationPanel({
  file,
  selectedLine,
  selection,
  onClose,
  aiCache,
  requestAI,
}) {
  // Якщо вибрано рядок — і пояснення в lines[N] немає — кличемо AI
  useEffect(() => {
    if (selectedLine == null) return
    const hasExplicit = file.lines && file.lines[selectedLine]
    if (hasExplicit) return
    const key = lineKey(file.id, selectedLine)
    if (aiCache[key]) return
    const lines = file.content.split('\n')
    const lineContent = lines[selectedLine - 1] || ''
    requestAI(key, {
      kind: 'line',
      fileName: file.name,
      language: file.name.endsWith('.csproj') ? 'xml' : 'csharp',
      lineNumber: selectedLine,
      lineContent,
      contextBefore: sliceContext(file.content, selectedLine - 10, selectedLine - 1),
      contextAfter: sliceContext(file.content, selectedLine + 1, selectedLine + 10),
    })
  }, [file, selectedLine, aiCache, requestAI])

  // Виділення — якщо немає регіону, кличемо AI
  useEffect(() => {
    if (!selection) return
    const region = findRegion(file.regions, selection.startLine, selection.endLine)
    if (region) return
    const key = selKey(file.id, selection.startLine, selection.endLine, selection.text)
    if (aiCache[key]) return
    requestAI(key, {
      kind: 'selection',
      fileName: file.name,
      language: file.name.endsWith('.csproj') ? 'xml' : 'csharp',
      selectionStartLine: selection.startLine,
      selectionEndLine: selection.endLine,
      selectedText: selection.text,
      contextBefore: sliceContext(file.content, selection.startLine - 10, selection.startLine - 1),
      contextAfter: sliceContext(file.content, selection.endLine + 1, selection.endLine + 10),
    })
  }, [file, selection, aiCache, requestAI])

  // --- Виділення ---
  if (selection) {
    const region = findRegion(file.regions, selection.startLine, selection.endLine)
    const key = selKey(file.id, selection.startLine, selection.endLine, selection.text)
    const ai = aiCache[key]
    const source = region
      ? { title: region.title, text: region.explanation, fromAI: false }
      : ai?.explanation
        ? { title: ai.title || 'Виділений фрагмент', text: ai.explanation, fromAI: true }
        : null

    return (
      <div className="explain-panel">
        <div className="explain-header">
          <span className="explain-badge selection">ВИДІЛЕНИЙ ФРАГМЕНТ</span>
          <span className="explain-range">
            рядки {selection.startLine}
            {selection.endLine !== selection.startLine ? `–${selection.endLine}` : ''}
            {' · '}
            {file.name}
          </span>
          {!region && <AIBadge state={ai} />}
          <button className="explain-close" onClick={onClose}>×</button>
        </div>
        <div className="explain-body">
          {source ? (
            <>
              <div className="explain-title">{source.title}</div>
              <div className="explain-text">{source.text}</div>
            </>
          ) : ai?.loading ? (
            <div className="explain-loading">
              <div className="spinner" />
              <div>AI готує пояснення для виділеного фрагмента ({selection.endLine - selection.startLine + 1} рядк.)…</div>
            </div>
          ) : ai?.error ? (
            <div className="explain-text">
              <strong>Не вдалося отримати AI-пояснення.</strong>
              {'\n\n'}
              {ai.error}
              {'\n\n'}
              <strong>Виділений код:</strong>
              {'\n'}
              <code className="explain-code">{selection.text.slice(0, 400)}{selection.text.length > 400 ? '…' : ''}</code>
            </div>
          ) : null}
        </div>
      </div>
    )
  }

  // --- Окремий рядок ---
  if (selectedLine != null) {
    const explicit = file.lines && file.lines[selectedLine]
    const lineText = (file.content.split('\n')[selectedLine - 1] || '').replace(/\t/g, '  ')
    const key = lineKey(file.id, selectedLine)
    const ai = aiCache[key]
    const text = explicit || ai?.explanation || null
    const fromAI = !explicit && !!ai?.explanation

    return (
      <div className="explain-panel">
        <div className="explain-header">
          <span className="explain-badge line">РЯДОК {selectedLine}</span>
          <span className="explain-range">{file.name}</span>
          {!explicit && <AIBadge state={ai} />}
          <button className="explain-close" onClick={onClose}>×</button>
        </div>
        <div className="explain-body">
          <pre className="explain-code-line">{lineText || '(порожній рядок)'}</pre>
          {text ? (
            <div className="explain-text">
              {text}
              {fromAI && (
                <div className="explain-hint" style={{ marginTop: 12 }}>
                  🤖 Це пояснення згенеровано AI на основі коду рядка та сусіднього контексту. Якщо щось здається сумнівним — звіряй із кодом.
                </div>
              )}
            </div>
          ) : ai?.loading ? (
            <div className="explain-loading">
              <div className="spinner" />
              <div>AI готує пояснення для рядка {selectedLine}…</div>
            </div>
          ) : ai?.error ? (
            <div className="explain-text">
              <strong>Не вдалося отримати AI-пояснення.</strong>
              {'\n\n'}
              {ai.error}
            </div>
          ) : (
            <div className="explain-text">Завантаження…</div>
          )}
        </div>
      </div>
    )
  }

  // --- Початковий стан — overview файлу ---
  return (
    <div className="explain-panel">
      <div className="explain-header">
        <span className="explain-badge overview">ОПИС ФАЙЛУ</span>
        <span className="explain-range">
          {file.folder ? `${file.folder}/` : ''}{file.name}
        </span>
      </div>
      <div className="explain-body">
        <div className="explain-title">Що це за файл</div>
        <div className="explain-text">{file.overview}</div>
        <div className="explain-hint">
          💡 Натисни на будь-який рядок коду — пояснення з'явиться тут.<br />
          🖱 Виділи фрагмент — побачиш опис логічного блоку.<br />
          🤖 Якщо для рядка немає готового пояснення, його згенерує AI.
        </div>
      </div>
    </div>
  )
}
