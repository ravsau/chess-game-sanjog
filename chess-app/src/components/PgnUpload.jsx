import { useState, useRef } from 'react'
import { Upload, FileText, ClipboardPaste } from 'lucide-react'

export default function PgnUpload({ onGamesLoaded, disabled }) {
  const [mode, setMode] = useState('upload') // 'upload' | 'paste'
  const [pgnText, setPgnText] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [fileName, setFileName] = useState(null)
  const fileInputRef = useRef()

  function handleFile(file) {
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target.result
      setPgnText(text)
    }
    reader.readAsText(file)
  }

  function handleDrop(e) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }

  function handleSubmit() {
    if (pgnText.trim()) {
      onGamesLoaded(pgnText.trim())
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Mode toggle */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setMode('upload')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            mode === 'upload'
              ? 'bg-emerald-600 text-white'
              : 'bg-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          <Upload size={16} /> Upload File
        </button>
        <button
          onClick={() => setMode('paste')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            mode === 'paste'
              ? 'bg-emerald-600 text-white'
              : 'bg-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          <ClipboardPaste size={16} /> Paste PGN
        </button>
      </div>

      {mode === 'upload' ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
            dragOver
              ? 'border-emerald-500 bg-emerald-500/10'
              : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pgn,.txt"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />
          {fileName ? (
            <div className="flex flex-col items-center gap-2">
              <FileText size={40} className="text-emerald-400" />
              <p className="text-white font-medium">{fileName}</p>
              <p className="text-zinc-500 text-sm">Click or drop to replace</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload size={40} className="text-zinc-600" />
              <p className="text-zinc-400">
                Drop a <span className="text-white font-mono">.pgn</span> file here or click to browse
              </p>
            </div>
          )}
        </div>
      ) : (
        <textarea
          value={pgnText}
          onChange={(e) => setPgnText(e.target.value)}
          placeholder={`Paste your PGN here...\n\n[Event "Live Chess"]\n[White "player1"]\n[Black "player2"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 ...`}
          className="w-full h-64 bg-zinc-900 border border-zinc-700 rounded-xl p-4 text-zinc-300 font-mono text-sm resize-y focus:outline-none focus:border-emerald-500"
        />
      )}

      <button
        onClick={handleSubmit}
        disabled={disabled || !pgnText.trim()}
        className="mt-4 w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-medium rounded-xl transition-colors"
      >
        {disabled ? 'Analyzing...' : 'Analyze Games'}
      </button>
    </div>
  )
}
