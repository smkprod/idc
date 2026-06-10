import { useRef } from 'react'
import { Highlight, themes } from 'prism-react-renderer'

// детектор: знайти data-line у предка DOM-вузла
function getLineFromNode(node, root) {
  while (node && node !== root) {
    if (node.nodeType === 1 && node.dataset && node.dataset.line) {
      return parseInt(node.dataset.line, 10)
    }
    node = node.parentNode
  }
  return null
}

export default function CodeViewer({
  file,
  selectedLine,
  selection,
  onLineClick,
  onSelection,
}) {
  const codeRef = useRef(null)

  // визначаємо мову Prism за розширенням файлу
  const ext = file.name.split('.').pop().toLowerCase()
  const language = ext === 'csproj' ? 'xml' : 'csharp'

  // обрізаємо trailing newline щоб не було зайвого порожнього рядка
  const code = file.content.replace(/\n$/, '')

  function handleMouseUp() {
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) return
    const range = sel.getRangeAt(0)
    const root = codeRef.current
    if (!root) return
    const startLine = getLineFromNode(range.startContainer, root)
    const endLine = getLineFromNode(range.endContainer, root)
    if (startLine == null || endLine == null) return
    const text = sel.toString()
    if (!text.trim()) return
    onSelection({
      startLine: Math.min(startLine, endLine),
      endLine: Math.max(startLine, endLine),
      text,
    })
  }

  return (
    <div className="code-viewer">
      <div className="tab-bar">
        <div className="tab active">
          {file.folder ? `${file.folder}/` : ''}
          {file.name}
        </div>
      </div>

      <div
        className="code-area"
        ref={codeRef}
        onMouseUp={handleMouseUp}
      >
        <Highlight code={code} language={language} theme={themes.vsDark}>
          {({ className, style, tokens, getLineProps, getTokenProps }) => (
            <div className={`code-pre ${className}`} style={style}>
              {tokens.map((line, i) => {
                const lineNumber = i + 1
                const isHighlighted = selectedLine === lineNumber
                const inSelection =
                  selection &&
                  lineNumber >= selection.startLine &&
                  lineNumber <= selection.endLine
                const lineProps = getLineProps({ line })
                return (
                  <div
                    key={lineNumber}
                    {...lineProps}
                    className={`code-line ${lineProps.className || ''} ${
                      isHighlighted ? 'line-active' : ''
                    } ${inSelection ? 'line-in-selection' : ''}`}
                    data-line={lineNumber}
                    onClick={(e) => {
                      // не плутати клік з виділенням
                      if (window.getSelection().toString().length > 0) return
                      onLineClick(lineNumber)
                      e.stopPropagation()
                    }}
                  >
                    <span className="line-number">{lineNumber}</span>
                    <span className="line-content">
                      {line.length === 0 ? (
                        <span className="empty-line">&nbsp;</span>
                      ) : (
                        line.map((token, k) => (
                          <span key={k} {...getTokenProps({ token })} />
                        ))
                      )}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </Highlight>
      </div>
    </div>
  )
}
