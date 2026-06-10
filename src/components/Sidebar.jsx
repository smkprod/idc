import { useState } from 'react'
import { buildTree } from '../data/files.js'

// іконка для типу файлу (за розширенням)
function FileIcon({ name }) {
  const ext = name.split('.').pop().toLowerCase()
  const map = {
    cs: { bg: '#9c5ad6', label: 'C#' },
    csproj: { bg: '#68217a', label: 'XML' },
  }
  const m = map[ext] || { bg: '#888', label: '?' }
  return (
    <span className="file-icon" style={{ background: m.bg }}>
      {m.label}
    </span>
  )
}

function FolderIcon({ open }) {
  return (
    <span className="folder-icon">
      {open ? '📂' : '📁'}
    </span>
  )
}

export default function Sidebar({ files, selectedId, onSelect }) {
  const tree = buildTree(files)
  const folderNames = Object.keys(tree.folders).sort()
  const [openFolders, setOpenFolders] = useState(() => {
    const init = {}
    for (const fn of folderNames) init[fn] = true
    return init
  })

  function toggleFolder(name) {
    setOpenFolders((s) => ({ ...s, [name]: !s[name] }))
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="solution-icon">⊟</span>
        <span>Solution 'Idz' (1 project)</span>
      </div>
      <div className="project-row">
        <span className="project-icon">▣</span>
        <span className="project-name">Idz</span>
      </div>

      <div className="tree">
        {folderNames.map((folderName) => {
          const isOpen = openFolders[folderName]
          return (
            <div key={folderName} className="tree-section">
              <div
                className="tree-row folder-row"
                onClick={() => toggleFolder(folderName)}
              >
                <span className={`chevron ${isOpen ? 'open' : ''}`}>▶</span>
                <FolderIcon open={isOpen} />
                <span className="tree-label">{folderName}</span>
              </div>
              {isOpen &&
                tree.folders[folderName].map((file) => (
                  <div
                    key={file.id}
                    className={`tree-row file-row indent ${
                      file.id === selectedId ? 'selected' : ''
                    }`}
                    onClick={() => onSelect(file.id)}
                  >
                    <FileIcon name={file.name} />
                    <span className="tree-label">{file.name}</span>
                  </div>
                ))}
            </div>
          )
        })}

        {tree.files.map((file) => (
          <div
            key={file.id}
            className={`tree-row file-row ${
              file.id === selectedId ? 'selected' : ''
            }`}
            onClick={() => onSelect(file.id)}
          >
            <FileIcon name={file.name} />
            <span className="tree-label">{file.name}</span>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        Натисни на рядок коду — побачиш пояснення.<br />
        Виділи фрагмент — побачиш опис блоку.
      </div>
    </aside>
  )
}
