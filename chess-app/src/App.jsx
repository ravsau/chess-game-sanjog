import { useState, useCallback } from 'react'
import PgnUpload from './components/PgnUpload'
import AnalysisProgress from './components/AnalysisProgress'
import Dashboard from './components/Dashboard'
import { parsePgnText } from './lib/pgnParser'
import { createStockfishEngine, analyzeGame } from './lib/analyzer'

export default function App() {
  const [state, setState] = useState('upload') // upload | analyzing | done | error
  const [games, setGames] = useState([])
  const [analyses, setAnalyses] = useState([])
  const [progress, setProgress] = useState({ currentGame: 0, totalGames: 0, currentMove: 0, totalMoves: 0 })
  const [error, setError] = useState(null)
  const [playerName, setPlayerName] = useState('')

  const handleGamesLoaded = useCallback(async (pgnText) => {
    const parsed = parsePgnText(pgnText)
    if (parsed.length === 0) {
      setError('No valid games found in the PGN. Check the format and try again.')
      setState('error')
      return
    }

    setGames(parsed)
    setState('analyzing')
    setProgress({ currentGame: 0, totalGames: parsed.length, currentMove: 0, totalMoves: 0 })

    try {
      const engine = await createStockfishEngine()
      const results = []

      for (let i = 0; i < parsed.length; i++) {
        const game = parsed[i]
        setProgress(p => ({ ...p, currentGame: i + 1, currentMove: 0, totalMoves: game.moveCount }))

        const analysis = await analyzeGame(engine, game, 12, (moveIdx, total) => {
          setProgress(p => ({ ...p, currentMove: moveIdx, totalMoves: total }))
        })

        results.push(analysis)
      }

      engine.terminate()
      setAnalyses(results)
      setState('done')
    } catch (err) {
      console.error('Analysis failed:', err)
      setError(`Analysis failed: ${err.message}. Try refreshing the page.`)
      setState('error')
    }
  }, [])

  const handleReset = () => {
    setState('upload')
    setGames([])
    setAnalyses([])
    setError(null)
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">&#9816;</span>
            <h1 className="text-lg font-semibold tracking-tight">Chess Analyzer</h1>
          </div>
          {state === 'done' && (
            <button
              onClick={handleReset}
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              New Analysis
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {state === 'upload' && (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold tracking-tight mb-2">
                Analyze Your Chess Games
              </h2>
              <p className="text-zinc-400 max-w-lg mx-auto">
                Upload your PGN files to discover patterns in your play.
                Stockfish runs entirely in your browser.
              </p>
            </div>

            {/* Optional player name */}
            <div className="max-w-2xl mx-auto">
              <label className="text-zinc-500 text-sm block mb-1">
                Your username (optional, for win/loss perspective)
              </label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="e.g. magnus_carlsen"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-300 text-sm focus:outline-none focus:border-emerald-500 mb-4"
              />
            </div>

            <PgnUpload onGamesLoaded={handleGamesLoaded} disabled={false} />
          </div>
        )}

        {state === 'analyzing' && (
          <div className="space-y-6">
            <div className="text-center mb-4">
              <h2 className="text-xl font-semibold mb-1">Analyzing...</h2>
              <p className="text-zinc-500 text-sm">
                Running Stockfish at depth 12 on {progress.totalGames} game{progress.totalGames !== 1 ? 's' : ''}
              </p>
            </div>
            <AnalysisProgress {...progress} />
          </div>
        )}

        {state === 'done' && (
          <Dashboard
            games={games}
            analyses={analyses}
            playerName={playerName}
          />
        )}

        {state === 'error' && (
          <div className="text-center space-y-4">
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 max-w-lg mx-auto">
              <p className="text-red-400">{error}</p>
            </div>
            <button
              onClick={handleReset}
              className="text-emerald-400 hover:text-emerald-300 text-sm"
            >
              Try Again
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
