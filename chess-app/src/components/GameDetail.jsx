import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'

const CLASS_COLORS = {
  good: '#22c55e',
  inaccuracy: '#eab308',
  mistake: '#f97316',
  blunder: '#ef4444',
}

export default function GameDetail({ game, analysis }) {
  if (!game || !analysis) {
    return <p className="text-zinc-500">No analysis data.</p>
  }

  const moveData = analysis.moves.map((m) => ({
    label: `${m.moveNumber}${m.isWhite ? '.' : '..'}${m.san}`,
    cpLoss: m.cpLoss,
    classification: m.classification,
    phase: m.phase,
    evalBefore: m.scoreBefore / 100,
    evalAfter: m.scoreAfter / 100,
    fill: CLASS_COLORS[m.classification],
  }))

  // Eval chart: position evaluation over the game
  const evalData = analysis.moves.map((m, i) => ({
    move: i + 1,
    eval: m.scoreAfter / 100,
    phase: m.phase,
  }))

  return (
    <div className="space-y-6">
      {/* Game header */}
      <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div>
            <h3 className="text-white font-medium">
              {game.white} vs {game.black}
            </h3>
            <p className="text-zinc-500 text-sm mt-1">
              {game.event && `${game.event} · `}
              {game.date || 'Unknown date'}
              {game.opening && ` · ${game.opening}`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-mono text-white">{game.resultStr}</p>
            <p className="text-zinc-500 text-sm">
              {game.moveCount} moves · Avg CP Loss: {Math.round(analysis.averageCpLoss)}
            </p>
          </div>
        </div>
      </div>

      {/* Phase breakdown for this game */}
      <div className="grid grid-cols-3 gap-4">
        {['opening', 'middlegame', 'endgame'].map(phase => {
          const phaseMoves = analysis.moves.filter(m => m.phase === phase)
          const avgCp = phaseMoves.length > 0
            ? phaseMoves.reduce((s, m) => s + m.cpLoss, 0) / phaseMoves.length
            : 0
          return (
            <div key={phase} className="bg-zinc-900 rounded-xl p-4 border border-zinc-800 text-center">
              <p className="text-zinc-500 text-xs uppercase tracking-wider">{phase}</p>
              <p className="text-xl font-bold text-white mt-1">{Math.round(avgCp)} cp</p>
              <p className="text-zinc-600 text-xs">{phaseMoves.length} moves</p>
            </div>
          )
        })}
      </div>

      {/* Eval graph */}
      <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
        <h4 className="text-white font-medium text-sm mb-3">Position Evaluation</h4>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={evalData}>
            <XAxis dataKey="move" tick={{ fill: '#6b7280', fontSize: 10 }} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} domain={[-5, 5]} />
            <ReferenceLine y={0} stroke="#374151" />
            <Tooltip
              contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
              labelFormatter={(v) => `Move ${v}`}
              formatter={(v) => [`${v.toFixed(2)}`, 'Eval (pawns)']}
            />
            <Bar dataKey="eval" radius={[2, 2, 0, 0]}>
              {evalData.map((entry, i) => (
                <Cell key={i} fill={entry.eval >= 0 ? '#e5e7eb' : '#374151'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* CP Loss per move */}
      <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
        <h4 className="text-white font-medium text-sm mb-3">Centipawn Loss per Move</h4>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={moveData}>
            <XAxis dataKey="label" tick={{ fill: '#6b7280', fontSize: 9 }} interval="preserveStartEnd" />
            <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} />
            <Tooltip
              contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
              formatter={(v, name, props) => [
                `${v} cp (${props.payload.classification})`,
                'CP Loss'
              ]}
            />
            <Bar dataKey="cpLoss" radius={[2, 2, 0, 0]}>
              {moveData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Move table - blunders and mistakes only */}
      <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
        <div className="p-4 border-b border-zinc-800">
          <h4 className="text-white font-medium text-sm">Key Mistakes</h4>
        </div>
        <div className="divide-y divide-zinc-800 max-h-64 overflow-y-auto">
          {analysis.moves
            .filter(m => m.classification === 'blunder' || m.classification === 'mistake')
            .map((m, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full ${
                    m.classification === 'blunder' ? 'bg-red-500' : 'bg-orange-500'
                  }`} />
                  <span className="text-zinc-300 font-mono">
                    {m.moveNumber}{m.isWhite ? '.' : '...'}{m.san}
                  </span>
                  <span className="text-zinc-600 text-xs capitalize">{m.phase}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium capitalize ${
                    m.classification === 'blunder' ? 'text-red-400' : 'text-orange-400'
                  }`}>
                    {m.classification}
                  </span>
                  <span className="text-zinc-500 font-mono text-xs">-{m.cpLoss} cp</span>
                </div>
              </div>
            ))}
          {analysis.moves.filter(m => m.classification === 'blunder' || m.classification === 'mistake').length === 0 && (
            <p className="p-4 text-zinc-500 text-sm">No major mistakes found. Nice game!</p>
          )}
        </div>
      </div>
    </div>
  )
}
