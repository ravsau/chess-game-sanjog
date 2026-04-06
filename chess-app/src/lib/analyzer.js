import { getPositions, classifyPhase } from './pgnParser'

const STOCKFISH_URL = '/stockfish.js'

/**
 * Create a Stockfish worker (loaded directly from CDN) and wait for readyok.
 */
export function createStockfishEngine() {
  return new Promise((resolve, reject) => {
    const worker = new Worker(STOCKFISH_URL)

    const timeout = setTimeout(() => {
      worker.terminate()
      reject(new Error('Stockfish init timeout'))
    }, 30000)

    worker.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : ''
      if (line.includes('readyok')) {
        clearTimeout(timeout)
        worker.onmessage = null // clear init handler
        resolve(worker)
      }
    }
    worker.onerror = (err) => {
      clearTimeout(timeout)
      reject(new Error('Stockfish load error: ' + (err.message || 'unknown')))
    }

    worker.postMessage('uci')
    worker.postMessage('isready')
  })
}

/**
 * Evaluate a single FEN position via UCI.
 */
function evaluatePosition(worker, fen, depth = 12) {
  return new Promise((resolve) => {
    let score = 0

    const handler = (e) => {
      const line = typeof e.data === 'string' ? e.data : ''

      if (line.includes('score cp ')) {
        const match = line.match(/score cp (-?\d+)/)
        if (match) score = parseInt(match[1])
      } else if (line.includes('score mate ')) {
        const match = line.match(/score mate (-?\d+)/)
        if (match) score = parseInt(match[1]) > 0 ? 10000 : -10000
      }

      if (line.startsWith('bestmove')) {
        worker.removeEventListener('message', handler)
        resolve(score)
      }
    }

    worker.addEventListener('message', handler)
    worker.postMessage('position fen ' + fen)
    worker.postMessage('go depth ' + depth)
  })
}

/**
 * Analyze a single game. Returns per-move analysis with centipawn loss.
 * onProgress(moveIndex, totalMoves) is called after each move.
 */
export async function analyzeGame(worker, game, depth = 12, onProgress) {
  const positions = getPositions(game.pgn)

  // Evaluate each position (before and after each move)
  const scores = []
  for (let i = 0; i < positions.length; i++) {
    const score = await evaluatePosition(worker, positions[i], depth)
    scores.push(score)
    if (onProgress && i > 0) {
      onProgress(i, positions.length - 1)
    }
  }

  // Calculate centipawn loss per move
  const moveAnalysis = []
  for (let i = 0; i < game.moves.length; i++) {
    const move = game.moves[i]
    const scoreBefore = scores[i]
    const scoreAfter = scores[i + 1]
    const moveNumber = Math.floor(i / 2) + 1
    const isWhite = i % 2 === 0

    // Centipawn loss: how much worse did the position get for the side that moved?
    let cpLoss
    if (isWhite) {
      cpLoss = scoreBefore - scoreAfter
    } else {
      cpLoss = scoreAfter - scoreBefore
    }
    cpLoss = Math.max(0, cpLoss)

    const phase = classifyPhase(moveNumber)

    let classification = 'good'
    if (cpLoss >= 300) classification = 'blunder'
    else if (cpLoss >= 100) classification = 'mistake'
    else if (cpLoss >= 50) classification = 'inaccuracy'

    moveAnalysis.push({
      moveIndex: i,
      moveNumber,
      san: move.san,
      isWhite,
      scoreBefore,
      scoreAfter,
      cpLoss,
      phase,
      classification,
    })
  }

  return {
    gameId: game.id,
    moves: moveAnalysis,
    totalCpLoss: moveAnalysis.reduce((sum, m) => sum + m.cpLoss, 0),
    averageCpLoss: moveAnalysis.length > 0
      ? moveAnalysis.reduce((sum, m) => sum + m.cpLoss, 0) / moveAnalysis.length
      : 0,
  }
}

/**
 * Aggregate analysis across multiple games for a given player color.
 */
export function aggregateAnalysis(analyses, games, playerColor) {
  const phases = { opening: [], middlegame: [], endgame: [] }
  const classificationCounts = { good: 0, inaccuracy: 0, mistake: 0, blunder: 0 }
  const gameStats = []

  for (const analysis of analyses) {
    const game = games.find(g => g.id === analysis.gameId)
    if (!game) continue

    const playerMoves = analysis.moves.filter(m =>
      playerColor === 'both' ? true : (playerColor === 'white' ? m.isWhite : !m.isWhite)
    )

    const phaseStats = { opening: [], middlegame: [], endgame: [] }

    for (const move of playerMoves) {
      phases[move.phase].push(move.cpLoss)
      phaseStats[move.phase].push(move.cpLoss)
      classificationCounts[move.classification]++
    }

    const totalCpLoss = playerMoves.reduce((s, m) => s + m.cpLoss, 0)
    const avgCpLoss = playerMoves.length > 0 ? totalCpLoss / playerMoves.length : 0

    gameStats.push({
      gameId: game.id,
      date: game.date,
      opponent: playerColor === 'white' ? game.black : game.white,
      result: game.result,
      avgCpLoss,
      totalCpLoss,
      moveCount: playerMoves.length,
      phaseAvgCpLoss: {
        opening: avg(phaseStats.opening),
        middlegame: avg(phaseStats.middlegame),
        endgame: avg(phaseStats.endgame),
      },
    })
  }

  return {
    phaseAvgCpLoss: {
      opening: avg(phases.opening),
      middlegame: avg(phases.middlegame),
      endgame: avg(phases.endgame),
    },
    phaseTotalMoves: {
      opening: phases.opening.length,
      middlegame: phases.middlegame.length,
      endgame: phases.endgame.length,
    },
    classificationCounts,
    gameStats,
    overallAvgCpLoss: avg([...phases.opening, ...phases.middlegame, ...phases.endgame]),
  }
}

function avg(arr) {
  if (arr.length === 0) return 0
  return arr.reduce((a, b) => a + b, 0) / arr.length
}
