import { useState, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend } from 'recharts'
import { aggregateAnalysis } from '../lib/analyzer'
import GameDetail from './GameDetail'

const PHASE_COLORS = {
  opening: '#3b82f6',
  middlegame: '#f59e0b',
  endgame: '#ef4444',
}

const CLASS_COLORS = {
  good: '#22c55e',
  inaccuracy: '#eab308',
  mistake: '#f97316',
  blunder: '#ef4444',
}

export default function Dashboard({ games, analyses, playerName }) {
  const [selectedGame, setSelectedGame] = useState(null)
  const [dateRange, setDateRange] = useState({ from: '', to: '' })
  const [resultFilter, setResultFilter] = useState('all')

  // Determine player color for each game
  const gamesWithColor = useMemo(() => {
    return games.map(g => {
      const isWhite = playerName
        ? g.white.toLowerCase().includes(playerName.toLowerCase())
        : true // default to white perspective
      return { ...g, playerColor: isWhite ? 'white' : 'black' }
    })
  }, [games, playerName])

  // Filter games
  const filteredGames = useMemo(() => {
    return gamesWithColor.filter(g => {
      if (dateRange.from && g.date && g.date < dateRange.from) return false
      if (dateRange.to && g.date && g.date > dateRange.to) return false
      if (resultFilter !== 'all') {
        const playerWon = (g.playerColor === 'white' && g.result === 'white_win') ||
                          (g.playerColor === 'black' && g.result === 'black_win')
        const playerLost = (g.playerColor === 'white' && g.result === 'black_win') ||
                           (g.playerColor === 'black' && g.result === 'white_win')
        if (resultFilter === 'win' && !playerWon) return false
        if (resultFilter === 'loss' && !playerLost) return false
        if (resultFilter === 'draw' && g.result !== 'draw') return false
      }
      return true
    })
  }, [gamesWithColor, dateRange, resultFilter])

  const filteredAnalyses = useMemo(() => {
    const ids = new Set(filteredGames.map(g => g.id))
    return analyses.filter(a => ids.has(a.gameId))
  }, [analyses, filteredGames])

  // Aggregate with "both" since we don't reliably know player name
  const stats = useMemo(() => {
    return aggregateAnalysis(filteredAnalyses, filteredGames, 'both')
  }, [filteredAnalyses, filteredGames])

  const phaseChartData = [
    { phase: 'Opening', avgCpLoss: Math.round(stats.phaseAvgCpLoss.opening), moves: stats.phaseTotalMoves.opening, fill: PHASE_COLORS.opening },
    { phase: 'Middlegame', avgCpLoss: Math.round(stats.phaseAvgCpLoss.middlegame), moves: stats.phaseTotalMoves.middlegame, fill: PHASE_COLORS.middlegame },
    { phase: 'Endgame', avgCpLoss: Math.round(stats.phaseAvgCpLoss.endgame), moves: stats.phaseTotalMoves.endgame, fill: PHASE_COLORS.endgame },
  ]

  const classChartData = Object.entries(stats.classificationCounts).map(([key, val]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    value: val,
    fill: CLASS_COLORS[key],
  }))

  const trendData = stats.gameStats
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .map((g, i) => ({
      game: i + 1,
      date: g.date || `Game ${i + 1}`,
      avgCpLoss: Math.round(g.avgCpLoss),
      opening: Math.round(g.phaseAvgCpLoss.opening),
      middlegame: Math.round(g.phaseAvgCpLoss.middlegame),
      endgame: Math.round(g.phaseAvgCpLoss.endgame),
      result: g.result,
      opponent: g.opponent,
      gameId: g.gameId,
    }))

  if (selectedGame) {
    const game = games.find(g => g.id === selectedGame)
    const analysis = analyses.find(a => a.gameId === selectedGame)
    return (
      <div>
        <button
          onClick={() => setSelectedGame(null)}
          className="mb-4 text-emerald-400 hover:text-emerald-300 text-sm"
        >
          &larr; Back to Dashboard
        </button>
        <GameDetail game={game} analysis={analysis} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Games Analyzed" value={filteredGames.length} />
        <StatCard label="Avg CP Loss" value={Math.round(stats.overallAvgCpLoss)} suffix=" cp" />
        <StatCard label="Blunders" value={stats.classificationCounts.blunder} color="text-red-400" />
        <StatCard label="Mistakes" value={stats.classificationCounts.mistake} color="text-orange-400" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center bg-zinc-900 rounded-xl p-4 border border-zinc-800">
        <span className="text-zinc-500 text-sm">Filters:</span>
        <input
          type="date"
          value={dateRange.from}
          onChange={e => setDateRange(d => ({ ...d, from: e.target.value }))}
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300"
        />
        <span className="text-zinc-600">to</span>
        <input
          type="date"
          value={dateRange.to}
          onChange={e => setDateRange(d => ({ ...d, to: e.target.value }))}
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300"
        />
        <select
          value={resultFilter}
          onChange={e => setResultFilter(e.target.value)}
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300"
        >
          <option value="all">All Results</option>
          <option value="win">Wins</option>
          <option value="loss">Losses</option>
          <option value="draw">Draws</option>
        </select>
      </div>

      {/* Phase Analysis */}
      <div className="grid md:grid-cols-2 gap-6">
        <ChartCard title="Average CP Loss by Phase" subtitle="Lower is better">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={phaseChartData}>
              <XAxis dataKey="phase" tick={{ fill: '#9ca3af', fontSize: 12 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
                labelStyle={{ color: '#f3f4f6' }}
              />
              <Bar dataKey="avgCpLoss" name="Avg CP Loss" radius={[6, 6, 0, 0]}>
                {phaseChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Move Classifications" subtitle="Across all analyzed games">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={classChartData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={90}
                paddingAngle={3}
                dataKey="value"
              >
                {classChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
              />
              <Legend
                formatter={(value) => <span style={{ color: '#9ca3af', fontSize: 12 }}>{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Trend line */}
      <ChartCard title="CP Loss Trend Over Games" subtitle="Track improvement over time">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={trendData}>
            <CartesianGrid stroke="#27272a" />
            <XAxis dataKey="game" tick={{ fill: '#9ca3af', fontSize: 12 }} label={{ value: 'Game #', position: 'insideBottom', offset: -5, fill: '#6b7280' }} />
            <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} />
            <Tooltip
              contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
              labelFormatter={(v) => `Game ${v}`}
            />
            <Line type="monotone" dataKey="avgCpLoss" stroke="#10b981" name="Avg CP Loss" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="opening" stroke={PHASE_COLORS.opening} name="Opening" strokeWidth={1} strokeDasharray="4 4" dot={false} />
            <Line type="monotone" dataKey="middlegame" stroke={PHASE_COLORS.middlegame} name="Middlegame" strokeWidth={1} strokeDasharray="4 4" dot={false} />
            <Line type="monotone" dataKey="endgame" stroke={PHASE_COLORS.endgame} name="Endgame" strokeWidth={1} strokeDasharray="4 4" dot={false} />
            <Legend
              formatter={(value) => <span style={{ color: '#9ca3af', fontSize: 12 }}>{value}</span>}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Weakest phase callout */}
      <WeakestPhaseCard phaseAvgCpLoss={stats.phaseAvgCpLoss} />

      {/* Game list */}
      <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
        <div className="p-4 border-b border-zinc-800">
          <h3 className="text-white font-medium">Games ({filteredGames.length})</h3>
        </div>
        <div className="divide-y divide-zinc-800 max-h-96 overflow-y-auto">
          {trendData.map((g) => (
            <button
              key={g.gameId}
              onClick={() => setSelectedGame(g.gameId)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-zinc-800/50 transition-colors text-left"
            >
              <div>
                <span className="text-zinc-300 text-sm">
                  vs {g.opponent}
                </span>
                {g.date && (
                  <span className="text-zinc-600 text-xs ml-2">{g.date}</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <ResultBadge result={g.result} />
                <span className="text-zinc-400 text-sm font-mono">{g.avgCpLoss} cp</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, suffix = '', color = 'text-white' }) {
  return (
    <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
      <p className="text-zinc-500 text-xs uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>
        {value}{suffix}
      </p>
    </div>
  )
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
      <h3 className="text-white font-medium text-sm">{title}</h3>
      {subtitle && <p className="text-zinc-500 text-xs mb-3">{subtitle}</p>}
      {children}
    </div>
  )
}

function ResultBadge({ result }) {
  const styles = {
    white_win: 'bg-emerald-500/20 text-emerald-400',
    black_win: 'bg-red-500/20 text-red-400',
    draw: 'bg-zinc-500/20 text-zinc-400',
    unknown: 'bg-zinc-700/20 text-zinc-500',
  }
  const labels = {
    white_win: 'W',
    black_win: 'L',
    draw: 'D',
    unknown: '?',
  }
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold ${styles[result] || styles.unknown}`}>
      {labels[result] || '?'}
    </span>
  )
}

function WeakestPhaseCard({ phaseAvgCpLoss }) {
  const phases = [
    { name: 'Opening', value: phaseAvgCpLoss.opening },
    { name: 'Middlegame', value: phaseAvgCpLoss.middlegame },
    { name: 'Endgame', value: phaseAvgCpLoss.endgame },
  ]
  const worst = phases.reduce((a, b) => a.value > b.value ? a : b)
  const tips = {
    Opening: 'Study opening principles and common opening traps. Focus on development, center control, and king safety.',
    Middlegame: 'Practice tactical puzzles and calculation. Focus on piece activity, pawn structure awareness, and planning.',
    Endgame: 'Study basic endgame techniques: king activity, passed pawns, and common endgame patterns.',
  }

  return (
    <div className="bg-gradient-to-r from-amber-500/10 to-red-500/10 rounded-xl p-5 border border-amber-500/20">
      <h3 className="text-amber-400 font-medium text-sm mb-1">Weakest Phase: {worst.name}</h3>
      <p className="text-zinc-400 text-sm">
        Your average centipawn loss in the <strong className="text-white">{worst.name.toLowerCase()}</strong> is{' '}
        <strong className="text-amber-400">{Math.round(worst.value)} cp</strong>.{' '}
        {tips[worst.name]}
      </p>
    </div>
  )
}
