export default function AnalysisProgress({ currentGame, totalGames, currentMove, totalMoves }) {
  const gameProgress = totalGames > 0 ? (currentGame / totalGames) * 100 : 0
  const moveProgress = totalMoves > 0 ? (currentMove / totalMoves) * 100 : 0

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-zinc-400">
            Game {currentGame} of {totalGames}
          </span>
          <span className="text-emerald-400 font-mono">
            {Math.round(gameProgress)}%
          </span>
        </div>
        <div className="w-full bg-zinc-800 rounded-full h-2">
          <div
            className="bg-emerald-500 rounded-full h-2 transition-all duration-300"
            style={{ width: `${gameProgress}%` }}
          />
        </div>

        <div className="flex justify-between text-sm mt-4 mb-2">
          <span className="text-zinc-500">
            Move {currentMove} / {totalMoves}
          </span>
          <span className="text-zinc-500 font-mono">
            {Math.round(moveProgress)}%
          </span>
        </div>
        <div className="w-full bg-zinc-800 rounded-full h-1.5">
          <div
            className="bg-zinc-600 rounded-full h-1.5 transition-all duration-100"
            style={{ width: `${moveProgress}%` }}
          />
        </div>

        <p className="text-zinc-500 text-xs mt-4 text-center">
          Stockfish WASM is running in your browser. This may take a moment.
        </p>
      </div>
    </div>
  )
}
