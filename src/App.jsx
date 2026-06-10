import { useState, useEffect, useRef, useCallback } from 'react'
import { files } from './data/files.js'
import Sidebar from './components/Sidebar.jsx'
import CodeViewer from './components/CodeViewer.jsx'
import ExplanationPanel from './components/ExplanationPanel.jsx'

export default function App() {
  const [selectedId, setSelectedId] = useState(files[0].id)
  const [selectedLine, setSelectedLine] = useState(null)
  const [selection, setSelection] = useState(null)

  // Кеш AI-пояснень: ключ → {title, explanation, loading, error}
  const [aiCache, setAiCache] = useState({})
  const inflight = useRef(new Set())

  const file = files.find((f) => f.id === selectedId) || files[0]

  useEffect(() => {
    setSelectedLine(null)
    setSelection(null)
  }, [selectedId])

  function handleSelectFile(id) {
    setSelectedId(id)
  }

  function handleLineClick(line) {
    setSelection(null)
    setSelectedLine(line)
  }

  function handleSelection(sel) {
    setSelectedLine(null)
    setSelection(sel)
  }

  function handleClose() {
    setSelectedLine(null)
    setSelection(null)
    window.getSelection()?.removeAllRanges()
  }

  // Запит до AI-проксі, з кешуванням і дедуплікацією одночасних запитів
  const requestAI = useCallback(
    async (cacheKey, payload) => {
      if (aiCache[cacheKey] && !aiCache[cacheKey].error) return
      if (inflight.current.has(cacheKey)) return
      inflight.current.add(cacheKey)
      setAiCache((c) => ({ ...c, [cacheKey]: { loading: true } }))
      try {
        const resp = await fetch('/api/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const data = await resp.json()
        if (!resp.ok) {
          setAiCache((c) => ({
            ...c,
            [cacheKey]: { error: data.error || `HTTP ${resp.status}` },
          }))
        } else {
          setAiCache((c) => ({
            ...c,
            [cacheKey]: { title: data.title, explanation: data.explanation },
          }))
        }
      } catch (e) {
        setAiCache((c) => ({
          ...c,
          [cacheKey]: { error: e.message || 'Помилка мережі' },
        }))
      } finally {
        inflight.current.delete(cacheKey)
      }
    },
    [aiCache]
  )

  return (
    <div className="app">
      <header className="topbar">
        <span className="topbar-logo">⊞ IDZ Code Explorer</span>
        <span className="topbar-sub">
          C# проєкт «Контейнер товарів магазину» — клікай по коду, щоб побачити пояснення (готові + AI)
        </span>
      </header>

      <main className="main">
        <section className="center">
          <CodeViewer
            file={file}
            selectedLine={selectedLine}
            selection={selection}
            onLineClick={handleLineClick}
            onSelection={handleSelection}
          />
          <ExplanationPanel
            file={file}
            selectedLine={selectedLine}
            selection={selection}
            onClose={handleClose}
            aiCache={aiCache}
            requestAI={requestAI}
          />
        </section>

        <Sidebar
          files={files}
          selectedId={selectedId}
          onSelect={handleSelectFile}
        />
      </main>
    </div>
  )
}
