import { Chess } from 'chess.js'

/**
 * Split a multi-game PGN string into individual game strings.
 */
export function splitPgn(pgnText) {
  const games = []
  const lines = pgnText.split('\n')
  let current = []
  let hasContent = false

  for (const line of lines) {
    if (line.startsWith('[Event ') && hasContent) {
      games.push(current.join('\n').trim())
      current = []
      hasContent = false
    }
    current.push(line)
    if (line.trim() && !line.startsWith('[')) {
      hasContent = true
    }
  }
  if (current.length > 0 && hasContent) {
    games.push(current.join('\n').trim())
  }
  return games
}

/**
 * Parse a single PGN game string into structured data.
 * Returns null if the game is malformed.
 */
export function parseGame(pgnString) {
  const chess = new Chess()
  try {
    chess.loadPgn(pgnString)
  } catch {
    return null
  }

  const headers = chess.header()
  const moves = chess.history({ verbose: true })

  if (moves.length === 0) return null

  // Extract result
  const resultStr = headers.Result || '*'
  let result = 'unknown'
  if (resultStr === '1-0') result = 'white_win'
  else if (resultStr === '0-1') result = 'black_win'
  else if (resultStr === '1/2-1/2') result = 'draw'

  // Extract termination
  const termination = (headers.Termination || '').toLowerCase()

  // Parse date
  let date = null
  if (headers.Date && headers.Date !== '????.??.??') {
    date = headers.Date.replace(/\./g, '-')
  }

  return {
    id: crypto.randomUUID(),
    white: headers.White || 'Unknown',
    black: headers.Black || 'Unknown',
    result,
    resultStr,
    date,
    event: headers.Event || '',
    whiteElo: parseInt(headers.WhiteElo) || null,
    blackElo: parseInt(headers.BlackElo) || null,
    termination,
    eco: headers.ECO || '',
    opening: headers.Opening || headers.ECO || '',
    timeControl: headers.TimeControl || '',
    moves,
    pgn: pgnString,
    moveCount: moves.length,
  }
}

/**
 * Parse a PGN text (possibly multi-game) into an array of parsed games.
 */
export function parsePgnText(pgnText) {
  const gameStrings = splitPgn(pgnText)
  const games = []
  for (const gs of gameStrings) {
    const parsed = parseGame(gs)
    if (parsed) games.push(parsed)
  }
  return games
}

/**
 * Get the FEN positions for each move in a game.
 */
export function getPositions(pgnString) {
  const chess = new Chess()
  chess.loadPgn(pgnString)
  const moves = chess.history({ verbose: true })

  // Replay to get FEN after each move
  const replay = new Chess()
  const positions = [replay.fen()] // starting position
  for (const move of moves) {
    replay.move(move.san)
    positions.push(replay.fen())
  }
  return positions
}

/**
 * Classify a move number into game phase.
 */
export function classifyPhase(moveNumber) {
  if (moveNumber <= 15) return 'opening'
  if (moveNumber <= 35) return 'middlegame'
  return 'endgame'
}
