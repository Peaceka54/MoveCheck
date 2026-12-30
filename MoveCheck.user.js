// ==UserScript==
// @name         MoveCheck | Chess.com post-game comparison
// @namespace    urn:uuid:42b363c5-d7d2-43cd-a100-176bc16f309d
// @version      2.0.0
// @description  Compare both sides of completed games with Stockfish and review move timing. No live evaluations or cheating verdicts.
// @match        https://www.chess.com/*
// @noframes
// @license      GPL-3.0-only
// @updateURL    https://raw.githubusercontent.com/Peaceka54/MoveCheck/refs/heads/main/MoveCheck.user.js
// @downloadURL  https://raw.githubusercontent.com/Peaceka54/MoveCheck/refs/heads/main/MoveCheck.user.js
// @connect      media.githubusercontent.com
// @connect      cdn.jsdelivr.net
// Bundled          https://cdn.jsdelivr.net/npm/chess.js@0.10.3/chess.js#sha256=1a6803b787dc4a6f71aabdd0b010cee7bf0fc70ce032f5ed8d7738684d431bfc
// @resource     engine https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js#sha256=723fda70117bfa8d5053a7bc4ae50cdc96dc9e3fd41b57627e4dfa0a0025957a
// @grant        GM_getResourceText
// @grant        GM_xmlhttpRequest
// @connect      api.chess.com
// ==/UserScript==

(() => {
  'use strict';
  if (window.top!==window.self || document.getElementById('movecheck-panel')) return;
  const Chess=(()=>{
/*
 * Copyright (c) 2020, Jeff Hlywa (jhlywa@gmail.com)
 * All rights reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice,
 *    this list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 *
 *----------------------------------------------------------------------------*/

/* minified license below  */

/* @license
 * Copyright (c) 2018, Jeff Hlywa (jhlywa@gmail.com)
 * Released under the BSD license
 * https://github.com/jhlywa/chess.js/blob/master/LICENSE
 */

var Chess = function(fen) {
  var BLACK = 'b'
  var WHITE = 'w'

  var EMPTY = -1

  var PAWN = 'p'
  var KNIGHT = 'n'
  var BISHOP = 'b'
  var ROOK = 'r'
  var QUEEN = 'q'
  var KING = 'k'

  var SYMBOLS = 'pnbrqkPNBRQK'

  var DEFAULT_POSITION =
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

  var POSSIBLE_RESULTS = ['1-0', '0-1', '1/2-1/2', '*']

  var PAWN_OFFSETS = {
    b: [16, 32, 17, 15],
    w: [-16, -32, -17, -15]
  }

  var PIECE_OFFSETS = {
    n: [-18, -33, -31, -14, 18, 33, 31, 14],
    b: [-17, -15, 17, 15],
    r: [-16, 1, 16, -1],
    q: [-17, -16, -15, 1, 17, 16, 15, -1],
    k: [-17, -16, -15, 1, 17, 16, 15, -1]
  }

  // prettier-ignore
  var ATTACKS = [
    20, 0, 0, 0, 0, 0, 0, 24,  0, 0, 0, 0, 0, 0,20, 0,
     0,20, 0, 0, 0, 0, 0, 24,  0, 0, 0, 0, 0,20, 0, 0,
     0, 0,20, 0, 0, 0, 0, 24,  0, 0, 0, 0,20, 0, 0, 0,
     0, 0, 0,20, 0, 0, 0, 24,  0, 0, 0,20, 0, 0, 0, 0,
     0, 0, 0, 0,20, 0, 0, 24,  0, 0,20, 0, 0, 0, 0, 0,
     0, 0, 0, 0, 0,20, 2, 24,  2,20, 0, 0, 0, 0, 0, 0,
     0, 0, 0, 0, 0, 2,53, 56, 53, 2, 0, 0, 0, 0, 0, 0,
    24,24,24,24,24,24,56,  0, 56,24,24,24,24,24,24, 0,
     0, 0, 0, 0, 0, 2,53, 56, 53, 2, 0, 0, 0, 0, 0, 0,
     0, 0, 0, 0, 0,20, 2, 24,  2,20, 0, 0, 0, 0, 0, 0,
     0, 0, 0, 0,20, 0, 0, 24,  0, 0,20, 0, 0, 0, 0, 0,
     0, 0, 0,20, 0, 0, 0, 24,  0, 0, 0,20, 0, 0, 0, 0,
     0, 0,20, 0, 0, 0, 0, 24,  0, 0, 0, 0,20, 0, 0, 0,
     0,20, 0, 0, 0, 0, 0, 24,  0, 0, 0, 0, 0,20, 0, 0,
    20, 0, 0, 0, 0, 0, 0, 24,  0, 0, 0, 0, 0, 0,20
  ];

  // prettier-ignore
  var RAYS = [
     17,  0,  0,  0,  0,  0,  0, 16,  0,  0,  0,  0,  0,  0, 15, 0,
      0, 17,  0,  0,  0,  0,  0, 16,  0,  0,  0,  0,  0, 15,  0, 0,
      0,  0, 17,  0,  0,  0,  0, 16,  0,  0,  0,  0, 15,  0,  0, 0,
      0,  0,  0, 17,  0,  0,  0, 16,  0,  0,  0, 15,  0,  0,  0, 0,
      0,  0,  0,  0, 17,  0,  0, 16,  0,  0, 15,  0,  0,  0,  0, 0,
      0,  0,  0,  0,  0, 17,  0, 16,  0, 15,  0,  0,  0,  0,  0, 0,
      0,  0,  0,  0,  0,  0, 17, 16, 15,  0,  0,  0,  0,  0,  0, 0,
      1,  1,  1,  1,  1,  1,  1,  0, -1, -1,  -1,-1, -1, -1, -1, 0,
      0,  0,  0,  0,  0,  0,-15,-16,-17,  0,  0,  0,  0,  0,  0, 0,
      0,  0,  0,  0,  0,-15,  0,-16,  0,-17,  0,  0,  0,  0,  0, 0,
      0,  0,  0,  0,-15,  0,  0,-16,  0,  0,-17,  0,  0,  0,  0, 0,
      0,  0,  0,-15,  0,  0,  0,-16,  0,  0,  0,-17,  0,  0,  0, 0,
      0,  0,-15,  0,  0,  0,  0,-16,  0,  0,  0,  0,-17,  0,  0, 0,
      0,-15,  0,  0,  0,  0,  0,-16,  0,  0,  0,  0,  0,-17,  0, 0,
    -15,  0,  0,  0,  0,  0,  0,-16,  0,  0,  0,  0,  0,  0,-17
  ];

  var SHIFTS = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 }

  var FLAGS = {
    NORMAL: 'n',
    CAPTURE: 'c',
    BIG_PAWN: 'b',
    EP_CAPTURE: 'e',
    PROMOTION: 'p',
    KSIDE_CASTLE: 'k',
    QSIDE_CASTLE: 'q'
  }

  var BITS = {
    NORMAL: 1,
    CAPTURE: 2,
    BIG_PAWN: 4,
    EP_CAPTURE: 8,
    PROMOTION: 16,
    KSIDE_CASTLE: 32,
    QSIDE_CASTLE: 64
  }

  var RANK_1 = 7
  var RANK_2 = 6
  var RANK_3 = 5
  var RANK_4 = 4
  var RANK_5 = 3
  var RANK_6 = 2
  var RANK_7 = 1
  var RANK_8 = 0

  // prettier-ignore
  var SQUARES = {
    a8:   0, b8:   1, c8:   2, d8:   3, e8:   4, f8:   5, g8:   6, h8:   7,
    a7:  16, b7:  17, c7:  18, d7:  19, e7:  20, f7:  21, g7:  22, h7:  23,
    a6:  32, b6:  33, c6:  34, d6:  35, e6:  36, f6:  37, g6:  38, h6:  39,
    a5:  48, b5:  49, c5:  50, d5:  51, e5:  52, f5:  53, g5:  54, h5:  55,
    a4:  64, b4:  65, c4:  66, d4:  67, e4:  68, f4:  69, g4:  70, h4:  71,
    a3:  80, b3:  81, c3:  82, d3:  83, e3:  84, f3:  85, g3:  86, h3:  87,
    a2:  96, b2:  97, c2:  98, d2:  99, e2: 100, f2: 101, g2: 102, h2: 103,
    a1: 112, b1: 113, c1: 114, d1: 115, e1: 116, f1: 117, g1: 118, h1: 119
  };

  var ROOKS = {
    w: [
      { square: SQUARES.a1, flag: BITS.QSIDE_CASTLE },
      { square: SQUARES.h1, flag: BITS.KSIDE_CASTLE }
    ],
    b: [
      { square: SQUARES.a8, flag: BITS.QSIDE_CASTLE },
      { square: SQUARES.h8, flag: BITS.KSIDE_CASTLE }
    ]
  }

  var board = new Array(128)
  var kings = { w: EMPTY, b: EMPTY }
  var turn = WHITE
  var castling = { w: 0, b: 0 }
  var ep_square = EMPTY
  var half_moves = 0
  var move_number = 1
  var history = []
  var header = {}

  /* if the user passes in a fen string, load it, else default to
   * starting position
   */
  if (typeof fen === 'undefined') {
    load(DEFAULT_POSITION)
  } else {
    load(fen)
  }

  function clear(keep_headers) {
    if (typeof keep_headers === 'undefined') {
      keep_headers = false
    }

    board = new Array(128)
    kings = { w: EMPTY, b: EMPTY }
    turn = WHITE
    castling = { w: 0, b: 0 }
    ep_square = EMPTY
    half_moves = 0
    move_number = 1
    history = []
    if (!keep_headers) header = {}
    update_setup(generate_fen())
  }

  function reset() {
    load(DEFAULT_POSITION)
  }

  function load(fen, keep_headers) {
    if (typeof keep_headers === 'undefined') {
      keep_headers = false
    }

    var tokens = fen.split(/\s+/)
    var position = tokens[0]
    var square = 0

    if (!validate_fen(fen).valid) {
      return false
    }

    clear(keep_headers)

    for (var i = 0; i < position.length; i++) {
      var piece = position.charAt(i)

      if (piece === '/') {
        square += 8
      } else if (is_digit(piece)) {
        square += parseInt(piece, 10)
      } else {
        var color = piece < 'a' ? WHITE : BLACK
        put({ type: piece.toLowerCase(), color: color }, algebraic(square))
        square++
      }
    }

    turn = tokens[1]

    if (tokens[2].indexOf('K') > -1) {
      castling.w |= BITS.KSIDE_CASTLE
    }
    if (tokens[2].indexOf('Q') > -1) {
      castling.w |= BITS.QSIDE_CASTLE
    }
    if (tokens[2].indexOf('k') > -1) {
      castling.b |= BITS.KSIDE_CASTLE
    }
    if (tokens[2].indexOf('q') > -1) {
      castling.b |= BITS.QSIDE_CASTLE
    }

    ep_square = tokens[3] === '-' ? EMPTY : SQUARES[tokens[3]]
    half_moves = parseInt(tokens[4], 10)
    move_number = parseInt(tokens[5], 10)

    update_setup(generate_fen())

    return true
  }

  /* TODO: this function is pretty much crap - it validates structure but
   * completely ignores content (e.g. doesn't verify that each side has a king)
   * ... we should rewrite this, and ditch the silly error_number field while
   * we're at it
   */
  function validate_fen(fen) {
    var errors = {
      0: 'No errors.',
      1: 'FEN string must contain six space-delimited fields.',
      2: '6th field (move number) must be a positive integer.',
      3: '5th field (half move counter) must be a non-negative integer.',
      4: '4th field (en-passant square) is invalid.',
      5: '3rd field (castling availability) is invalid.',
      6: '2nd field (side to move) is invalid.',
      7: "1st field (piece positions) does not contain 8 '/'-delimited rows.",
      8: '1st field (piece positions) is invalid [consecutive numbers].',
      9: '1st field (piece positions) is invalid [invalid piece].',
      10: '1st field (piece positions) is invalid [row too large].',
      11: 'Illegal en-passant square'
    }

    /* 1st criterion: 6 space-seperated fields? */
    var tokens = fen.split(/\s+/)
    if (tokens.length !== 6) {
      return { valid: false, error_number: 1, error: errors[1] }
    }

    /* 2nd criterion: move number field is a integer value > 0? */
    if (isNaN(tokens[5]) || parseInt(tokens[5], 10) <= 0) {
      return { valid: false, error_number: 2, error: errors[2] }
    }

    /* 3rd criterion: half move counter is an integer >= 0? */
    if (isNaN(tokens[4]) || parseInt(tokens[4], 10) < 0) {
      return { valid: false, error_number: 3, error: errors[3] }
    }

    /* 4th criterion: 4th field is a valid e.p.-string? */
    if (!/^(-|[abcdefgh][36])$/.test(tokens[3])) {
      return { valid: false, error_number: 4, error: errors[4] }
    }

    /* 5th criterion: 3th field is a valid castle-string? */
    if (!/^(KQ?k?q?|Qk?q?|kq?|q|-)$/.test(tokens[2])) {
      return { valid: false, error_number: 5, error: errors[5] }
    }

    /* 6th criterion: 2nd field is "w" (white) or "b" (black)? */
    if (!/^(w|b)$/.test(tokens[1])) {
      return { valid: false, error_number: 6, error: errors[6] }
    }

    /* 7th criterion: 1st field contains 8 rows? */
    var rows = tokens[0].split('/')
    if (rows.length !== 8) {
      return { valid: false, error_number: 7, error: errors[7] }
    }

    /* 8th criterion: every row is valid? */
    for (var i = 0; i < rows.length; i++) {
      /* check for right sum of fields AND not two numbers in succession */
      var sum_fields = 0
      var previous_was_number = false

      for (var k = 0; k < rows[i].length; k++) {
        if (!isNaN(rows[i][k])) {
          if (previous_was_number) {
            return { valid: false, error_number: 8, error: errors[8] }
          }
          sum_fields += parseInt(rows[i][k], 10)
          previous_was_number = true
        } else {
          if (!/^[prnbqkPRNBQK]$/.test(rows[i][k])) {
            return { valid: false, error_number: 9, error: errors[9] }
          }
          sum_fields += 1
          previous_was_number = false
        }
      }
      if (sum_fields !== 8) {
        return { valid: false, error_number: 10, error: errors[10] }
      }
    }

    if (
      (tokens[3][1] == '3' && tokens[1] == 'w') ||
      (tokens[3][1] == '6' && tokens[1] == 'b')
    ) {
      return { valid: false, error_number: 11, error: errors[11] }
    }

    /* everything's okay! */
    return { valid: true, error_number: 0, error: errors[0] }
  }

  function generate_fen() {
    var empty = 0
    var fen = ''

    for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
      if (board[i] == null) {
        empty++
      } else {
        if (empty > 0) {
          fen += empty
          empty = 0
        }
        var color = board[i].color
        var piece = board[i].type

        fen += color === WHITE ? piece.toUpperCase() : piece.toLowerCase()
      }

      if ((i + 1) & 0x88) {
        if (empty > 0) {
          fen += empty
        }

        if (i !== SQUARES.h1) {
          fen += '/'
        }

        empty = 0
        i += 8
      }
    }

    var cflags = ''
    if (castling[WHITE] & BITS.KSIDE_CASTLE) {
      cflags += 'K'
    }
    if (castling[WHITE] & BITS.QSIDE_CASTLE) {
      cflags += 'Q'
    }
    if (castling[BLACK] & BITS.KSIDE_CASTLE) {
      cflags += 'k'
    }
    if (castling[BLACK] & BITS.QSIDE_CASTLE) {
      cflags += 'q'
    }

    /* do we have an empty castling flag? */
    cflags = cflags || '-'
    var epflags = ep_square === EMPTY ? '-' : algebraic(ep_square)

    return [fen, turn, cflags, epflags, half_moves, move_number].join(' ')
  }

  function set_header(args) {
    for (var i = 0; i < args.length; i += 2) {
      if (typeof args[i] === 'string' && typeof args[i + 1] === 'string') {
        header[args[i]] = args[i + 1]
      }
    }
    return header
  }

  /* called when the initial board setup is changed with put() or remove().
   * modifies the SetUp and FEN properties of the header object.  if the FEN is
   * equal to the default position, the SetUp and FEN are deleted
   * the setup is only updated if history.length is zero, ie moves haven't been
   * made.
   */
  function update_setup(fen) {
    if (history.length > 0) return

    if (fen !== DEFAULT_POSITION) {
      header['SetUp'] = '1'
      header['FEN'] = fen
    } else {
      delete header['SetUp']
      delete header['FEN']
    }
  }

  function get(square) {
    var piece = board[SQUARES[square]]
    return piece ? { type: piece.type, color: piece.color } : null
  }

  function put(piece, square) {
    /* check for valid piece object */
    if (!('type' in piece && 'color' in piece)) {
      return false
    }

    /* check for piece */
    if (SYMBOLS.indexOf(piece.type.toLowerCase()) === -1) {
      return false
    }

    /* check for valid square */
    if (!(square in SQUARES)) {
      return false
    }

    var sq = SQUARES[square]

    /* don't let the user place more than one king */
    if (
      piece.type == KING &&
      !(kings[piece.color] == EMPTY || kings[piece.color] == sq)
    ) {
      return false
    }

    board[sq] = { type: piece.type, color: piece.color }
    if (piece.type === KING) {
      kings[piece.color] = sq
    }

    update_setup(generate_fen())

    return true
  }

  function remove(square) {
    var piece = get(square)
    board[SQUARES[square]] = null
    if (piece && piece.type === KING) {
      kings[piece.color] = EMPTY
    }

    update_setup(generate_fen())

    return piece
  }

  function build_move(board, from, to, flags, promotion) {
    var move = {
      color: turn,
      from: from,
      to: to,
      flags: flags,
      piece: board[from].type
    }

    if (promotion) {
      move.flags |= BITS.PROMOTION
      move.promotion = promotion
    }

    if (board[to]) {
      move.captured = board[to].type
    } else if (flags & BITS.EP_CAPTURE) {
      move.captured = PAWN
    }
    return move
  }

  function generate_moves(options) {
    function add_move(board, moves, from, to, flags) {
      /* if pawn promotion */
      if (
        board[from].type === PAWN &&
        (rank(to) === RANK_8 || rank(to) === RANK_1)
      ) {
        var pieces = [QUEEN, ROOK, BISHOP, KNIGHT]
        for (var i = 0, len = pieces.length; i < len; i++) {
          moves.push(build_move(board, from, to, flags, pieces[i]))
        }
      } else {
        moves.push(build_move(board, from, to, flags))
      }
    }

    var moves = []
    var us = turn
    var them = swap_color(us)
    var second_rank = { b: RANK_7, w: RANK_2 }

    var first_sq = SQUARES.a8
    var last_sq = SQUARES.h1
    var single_square = false

    /* do we want legal moves? */
    var legal =
      typeof options !== 'undefined' && 'legal' in options
        ? options.legal
        : true

    /* are we generating moves for a single square? */
    if (typeof options !== 'undefined' && 'square' in options) {
      if (options.square in SQUARES) {
        first_sq = last_sq = SQUARES[options.square]
        single_square = true
      } else {
        /* invalid square */
        return []
      }
    }

    for (var i = first_sq; i <= last_sq; i++) {
      /* did we run off the end of the board */
      if (i & 0x88) {
        i += 7
        continue
      }

      var piece = board[i]
      if (piece == null || piece.color !== us) {
        continue
      }

      if (piece.type === PAWN) {
        /* single square, non-capturing */
        var square = i + PAWN_OFFSETS[us][0]
        if (board[square] == null) {
          add_move(board, moves, i, square, BITS.NORMAL)

          /* double square */
          var square = i + PAWN_OFFSETS[us][1]
          if (second_rank[us] === rank(i) && board[square] == null) {
            add_move(board, moves, i, square, BITS.BIG_PAWN)
          }
        }

        /* pawn captures */
        for (j = 2; j < 4; j++) {
          var square = i + PAWN_OFFSETS[us][j]
          if (square & 0x88) continue

          if (board[square] != null && board[square].color === them) {
            add_move(board, moves, i, square, BITS.CAPTURE)
          } else if (square === ep_square) {
            add_move(board, moves, i, ep_square, BITS.EP_CAPTURE)
          }
        }
      } else {
        for (var j = 0, len = PIECE_OFFSETS[piece.type].length; j < len; j++) {
          var offset = PIECE_OFFSETS[piece.type][j]
          var square = i

          while (true) {
            square += offset
            if (square & 0x88) break

            if (board[square] == null) {
              add_move(board, moves, i, square, BITS.NORMAL)
            } else {
              if (board[square].color === us) break
              add_move(board, moves, i, square, BITS.CAPTURE)
              break
            }

            /* break, if knight or king */
            if (piece.type === 'n' || piece.type === 'k') break
          }
        }
      }
    }

    /* check for castling if: a) we're generating all moves, or b) we're doing
     * single square move generation on the king's square
     */
    if (!single_square || last_sq === kings[us]) {
      /* king-side castling */
      if (castling[us] & BITS.KSIDE_CASTLE) {
        var castling_from = kings[us]
        var castling_to = castling_from + 2

        if (
          board[castling_from + 1] == null &&
          board[castling_to] == null &&
          !attacked(them, kings[us]) &&
          !attacked(them, castling_from + 1) &&
          !attacked(them, castling_to)
        ) {
          add_move(board, moves, kings[us], castling_to, BITS.KSIDE_CASTLE)
        }
      }

      /* queen-side castling */
      if (castling[us] & BITS.QSIDE_CASTLE) {
        var castling_from = kings[us]
        var castling_to = castling_from - 2

        if (
          board[castling_from - 1] == null &&
          board[castling_from - 2] == null &&
          board[castling_from - 3] == null &&
          !attacked(them, kings[us]) &&
          !attacked(them, castling_from - 1) &&
          !attacked(them, castling_to)
        ) {
          add_move(board, moves, kings[us], castling_to, BITS.QSIDE_CASTLE)
        }
      }
    }

    /* return all pseudo-legal moves (this includes moves that allow the king
     * to be captured)
     */
    if (!legal) {
      return moves
    }

    /* filter out illegal moves */
    var legal_moves = []
    for (var i = 0, len = moves.length; i < len; i++) {
      make_move(moves[i])
      if (!king_attacked(us)) {
        legal_moves.push(moves[i])
      }
      undo_move()
    }

    return legal_moves
  }

  /* convert a move from 0x88 coordinates to Standard Algebraic Notation
   * (SAN)
   *
   * @param {boolean} sloppy Use the sloppy SAN generator to work around over
   * disambiguation bugs in Fritz and Chessbase.  See below:
   *
   * r1bqkbnr/ppp2ppp/2n5/1B1pP3/4P3/8/PPPP2PP/RNBQK1NR b KQkq - 2 4
   * 4. ... Nge7 is overly disambiguated because the knight on c6 is pinned
   * 4. ... Ne7 is technically the valid SAN
   */
  function move_to_san(move, sloppy) {
    var output = ''

    if (move.flags & BITS.KSIDE_CASTLE) {
      output = 'O-O'
    } else if (move.flags & BITS.QSIDE_CASTLE) {
      output = 'O-O-O'
    } else {
      var disambiguator = get_disambiguator(move, sloppy)

      if (move.piece !== PAWN) {
        output += move.piece.toUpperCase() + disambiguator
      }

      if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
        if (move.piece === PAWN) {
          output += algebraic(move.from)[0]
        }
        output += 'x'
      }

      output += algebraic(move.to)

      if (move.flags & BITS.PROMOTION) {
        output += '=' + move.promotion.toUpperCase()
      }
    }

    make_move(move)
    if (in_check()) {
      if (in_checkmate()) {
        output += '#'
      } else {
        output += '+'
      }
    }
    undo_move()

    return output
  }

  // parses all of the decorators out of a SAN string
  function stripped_san(move) {
    return move.replace(/=/, '').replace(/[+#]?[?!]*$/, '')
  }

  function attacked(color, square) {
    for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
      /* did we run off the end of the board */
      if (i & 0x88) {
        i += 7
        continue
      }

      /* if empty square or wrong color */
      if (board[i] == null || board[i].color !== color) continue

      var piece = board[i]
      var difference = i - square
      var index = difference + 119

      if (ATTACKS[index] & (1 << SHIFTS[piece.type])) {
        if (piece.type === PAWN) {
          if (difference > 0) {
            if (piece.color === WHITE) return true
          } else {
            if (piece.color === BLACK) return true
          }
          continue
        }

        /* if the piece is a knight or a king */
        if (piece.type === 'n' || piece.type === 'k') return true

        var offset = RAYS[index]
        var j = i + offset

        var blocked = false
        while (j !== square) {
          if (board[j] != null) {
            blocked = true
            break
          }
          j += offset
        }

        if (!blocked) return true
      }
    }

    return false
  }

  function king_attacked(color) {
    return attacked(swap_color(color), kings[color])
  }

  function in_check() {
    return king_attacked(turn)
  }

  function in_checkmate() {
    return in_check() && generate_moves().length === 0
  }

  function in_stalemate() {
    return !in_check() && generate_moves().length === 0
  }

  function insufficient_material() {
    var pieces = {}
    var bishops = []
    var num_pieces = 0
    var sq_color = 0

    for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
      sq_color = (sq_color + 1) % 2
      if (i & 0x88) {
        i += 7
        continue
      }

      var piece = board[i]
      if (piece) {
        pieces[piece.type] = piece.type in pieces ? pieces[piece.type] + 1 : 1
        if (piece.type === BISHOP) {
          bishops.push(sq_color)
        }
        num_pieces++
      }
    }

    /* k vs. k */
    if (num_pieces === 2) {
      return true
    } else if (
      /* k vs. kn .... or .... k vs. kb */
      num_pieces === 3 &&
      (pieces[BISHOP] === 1 || pieces[KNIGHT] === 1)
    ) {
      return true
    } else if (num_pieces === pieces[BISHOP] + 2) {
      /* kb vs. kb where any number of bishops are all on the same color */
      var sum = 0
      var len = bishops.length
      for (var i = 0; i < len; i++) {
        sum += bishops[i]
      }
      if (sum === 0 || sum === len) {
        return true
      }
    }

    return false
  }

  function in_threefold_repetition() {
    /* TODO: while this function is fine for casual use, a better
     * implementation would use a Zobrist key (instead of FEN). the
     * Zobrist key would be maintained in the make_move/undo_move functions,
     * avoiding the costly that we do below.
     */
    var moves = []
    var positions = {}
    var repetition = false

    while (true) {
      var move = undo_move()
      if (!move) break
      moves.push(move)
    }

    while (true) {
      /* remove the last two fields in the FEN string, they're not needed
       * when checking for draw by rep */
      var fen = generate_fen()
        .split(' ')
        .slice(0, 4)
        .join(' ')

      /* has the position occurred three or move times */
      positions[fen] = fen in positions ? positions[fen] + 1 : 1
      if (positions[fen] >= 3) {
        repetition = true
      }

      if (!moves.length) {
        break
      }
      make_move(moves.pop())
    }

    return repetition
  }

  function push(move) {
    history.push({
      move: move,
      kings: { b: kings.b, w: kings.w },
      turn: turn,
      castling: { b: castling.b, w: castling.w },
      ep_square: ep_square,
      half_moves: half_moves,
      move_number: move_number
    })
  }

  function make_move(move) {
    var us = turn
    var them = swap_color(us)
    push(move)

    board[move.to] = board[move.from]
    board[move.from] = null

    /* if ep capture, remove the captured pawn */
    if (move.flags & BITS.EP_CAPTURE) {
      if (turn === BLACK) {
        board[move.to - 16] = null
      } else {
        board[move.to + 16] = null
      }
    }

    /* if pawn promotion, replace with new piece */
    if (move.flags & BITS.PROMOTION) {
      board[move.to] = { type: move.promotion, color: us }
    }

    /* if we moved the king */
    if (board[move.to].type === KING) {
      kings[board[move.to].color] = move.to

      /* if we castled, move the rook next to the king */
      if (move.flags & BITS.KSIDE_CASTLE) {
        var castling_to = move.to - 1
        var castling_from = move.to + 1
        board[castling_to] = board[castling_from]
        board[castling_from] = null
      } else if (move.flags & BITS.QSIDE_CASTLE) {
        var castling_to = move.to + 1
        var castling_from = move.to - 2
        board[castling_to] = board[castling_from]
        board[castling_from] = null
      }

      /* turn off castling */
      castling[us] = ''
    }

    /* turn off castling if we move a rook */
    if (castling[us]) {
      for (var i = 0, len = ROOKS[us].length; i < len; i++) {
        if (
          move.from === ROOKS[us][i].square &&
          castling[us] & ROOKS[us][i].flag
        ) {
          castling[us] ^= ROOKS[us][i].flag
          break
        }
      }
    }

    /* turn off castling if we capture a rook */
    if (castling[them]) {
      for (var i = 0, len = ROOKS[them].length; i < len; i++) {
        if (
          move.to === ROOKS[them][i].square &&
          castling[them] & ROOKS[them][i].flag
        ) {
          castling[them] ^= ROOKS[them][i].flag
          break
        }
      }
    }

    /* if big pawn move, update the en passant square */
    if (move.flags & BITS.BIG_PAWN) {
      if (turn === 'b') {
        ep_square = move.to - 16
      } else {
        ep_square = move.to + 16
      }
    } else {
      ep_square = EMPTY
    }

    /* reset the 50 move counter if a pawn is moved or a piece is captured */
    if (move.piece === PAWN) {
      half_moves = 0
    } else if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
      half_moves = 0
    } else {
      half_moves++
    }

    if (turn === BLACK) {
      move_number++
    }
    turn = swap_color(turn)
  }

  function undo_move() {
    var old = history.pop()
    if (old == null) {
      return null
    }

    var move = old.move
    kings = old.kings
    turn = old.turn
    castling = old.castling
    ep_square = old.ep_square
    half_moves = old.half_moves
    move_number = old.move_number

    var us = turn
    var them = swap_color(turn)

    board[move.from] = board[move.to]
    board[move.from].type = move.piece // to undo any promotions
    board[move.to] = null

    if (move.flags & BITS.CAPTURE) {
      board[move.to] = { type: move.captured, color: them }
    } else if (move.flags & BITS.EP_CAPTURE) {
      var index
      if (us === BLACK) {
        index = move.to - 16
      } else {
        index = move.to + 16
      }
      board[index] = { type: PAWN, color: them }
    }

    if (move.flags & (BITS.KSIDE_CASTLE | BITS.QSIDE_CASTLE)) {
      var castling_to, castling_from
      if (move.flags & BITS.KSIDE_CASTLE) {
        castling_to = move.to + 1
        castling_from = move.to - 1
      } else if (move.flags & BITS.QSIDE_CASTLE) {
        castling_to = move.to - 2
        castling_from = move.to + 1
      }

      board[castling_to] = board[castling_from]
      board[castling_from] = null
    }

    return move
  }

  /* this function is used to uniquely identify ambiguous moves */
  function get_disambiguator(move, sloppy) {
    var moves = generate_moves({ legal: !sloppy })

    var from = move.from
    var to = move.to
    var piece = move.piece

    var ambiguities = 0
    var same_rank = 0
    var same_file = 0

    for (var i = 0, len = moves.length; i < len; i++) {
      var ambig_from = moves[i].from
      var ambig_to = moves[i].to
      var ambig_piece = moves[i].piece

      /* if a move of the same piece type ends on the same to square, we'll
       * need to add a disambiguator to the algebraic notation
       */
      if (piece === ambig_piece && from !== ambig_from && to === ambig_to) {
        ambiguities++

        if (rank(from) === rank(ambig_from)) {
          same_rank++
        }

        if (file(from) === file(ambig_from)) {
          same_file++
        }
      }
    }

    if (ambiguities > 0) {
      /* if there exists a similar moving piece on the same rank and file as
       * the move in question, use the square as the disambiguator
       */
      if (same_rank > 0 && same_file > 0) {
        return algebraic(from)
      } else if (same_file > 0) {
        /* if the moving piece rests on the same file, use the rank symbol as the
         * disambiguator
         */
        return algebraic(from).charAt(1)
      } else {
        /* else use the file symbol */
        return algebraic(from).charAt(0)
      }
    }

    return ''
  }

  function ascii() {
    var s = '   +------------------------+\n'
    for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
      /* display the rank */
      if (file(i) === 0) {
        s += ' ' + '87654321'[rank(i)] + ' |'
      }

      /* empty piece */
      if (board[i] == null) {
        s += ' . '
      } else {
        var piece = board[i].type
        var color = board[i].color
        var symbol = color === WHITE ? piece.toUpperCase() : piece.toLowerCase()
        s += ' ' + symbol + ' '
      }

      if ((i + 1) & 0x88) {
        s += '|\n'
        i += 8
      }
    }
    s += '   +------------------------+\n'
    s += '     a  b  c  d  e  f  g  h\n'

    return s
  }

  // convert a move from Standard Algebraic Notation (SAN) to 0x88 coordinates
  function move_from_san(move, sloppy) {
    // strip off any move decorations: e.g Nf3+?!
    var clean_move = stripped_san(move)

    // if we're using the sloppy parser run a regex to grab piece, to, and from
    // this should parse invalid SAN like: Pe2-e4, Rc1c4, Qf3xf7
    if (sloppy) {
      var matches = clean_move.match(
        /([pnbrqkPNBRQK])?([a-h][1-8])x?-?([a-h][1-8])([qrbnQRBN])?/
      )
      if (matches) {
        var piece = matches[1]
        var from = matches[2]
        var to = matches[3]
        var promotion = matches[4]
      }
    }

    var moves = generate_moves()
    for (var i = 0, len = moves.length; i < len; i++) {
      // try the strict parser first, then the sloppy parser if requested
      // by the user
      if (
        clean_move === stripped_san(move_to_san(moves[i])) ||
        (sloppy && clean_move === stripped_san(move_to_san(moves[i], true)))
      ) {
        return moves[i]
      } else {
        if (
          matches &&
          (!piece || piece.toLowerCase() == moves[i].piece) &&
          SQUARES[from] == moves[i].from &&
          SQUARES[to] == moves[i].to &&
          (!promotion || promotion.toLowerCase() == moves[i].promotion)
        ) {
          return moves[i]
        }
      }
    }

    return null
  }

  /*****************************************************************************
   * UTILITY FUNCTIONS
   ****************************************************************************/
  function rank(i) {
    return i >> 4
  }

  function file(i) {
    return i & 15
  }

  function algebraic(i) {
    var f = file(i),
      r = rank(i)
    return 'abcdefgh'.substring(f, f + 1) + '87654321'.substring(r, r + 1)
  }

  function swap_color(c) {
    return c === WHITE ? BLACK : WHITE
  }

  function is_digit(c) {
    return '0123456789'.indexOf(c) !== -1
  }

  /* pretty = external move object */
  function make_pretty(ugly_move) {
    var move = clone(ugly_move)
    move.san = move_to_san(move, false)
    move.to = algebraic(move.to)
    move.from = algebraic(move.from)

    var flags = ''

    for (var flag in BITS) {
      if (BITS[flag] & move.flags) {
        flags += FLAGS[flag]
      }
    }
    move.flags = flags

    return move
  }

  function clone(obj) {
    var dupe = obj instanceof Array ? [] : {}

    for (var property in obj) {
      if (typeof property === 'object') {
        dupe[property] = clone(obj[property])
      } else {
        dupe[property] = obj[property]
      }
    }

    return dupe
  }

  function trim(str) {
    return str.replace(/^\s+|\s+$/g, '')
  }

  /*****************************************************************************
   * DEBUGGING UTILITIES
   ****************************************************************************/
  function perft(depth) {
    var moves = generate_moves({ legal: false })
    var nodes = 0
    var color = turn

    for (var i = 0, len = moves.length; i < len; i++) {
      make_move(moves[i])
      if (!king_attacked(color)) {
        if (depth - 1 > 0) {
          var child_nodes = perft(depth - 1)
          nodes += child_nodes
        } else {
          nodes++
        }
      }
      undo_move()
    }

    return nodes
  }

  return {
    /***************************************************************************
     * PUBLIC CONSTANTS (is there a better way to do this?)
     **************************************************************************/
    WHITE: WHITE,
    BLACK: BLACK,
    PAWN: PAWN,
    KNIGHT: KNIGHT,
    BISHOP: BISHOP,
    ROOK: ROOK,
    QUEEN: QUEEN,
    KING: KING,
    SQUARES: (function() {
      /* from the ECMA-262 spec (section 12.6.4):
       * "The mechanics of enumerating the properties ... is
       * implementation dependent"
       * so: for (var sq in SQUARES) { keys.push(sq); } might not be
       * ordered correctly
       */
      var keys = []
      for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
        if (i & 0x88) {
          i += 7
          continue
        }
        keys.push(algebraic(i))
      }
      return keys
    })(),
    FLAGS: FLAGS,

    /***************************************************************************
     * PUBLIC API
     **************************************************************************/
    load: function(fen) {
      return load(fen)
    },

    reset: function() {
      return reset()
    },

    moves: function(options) {
      /* The internal representation of a chess move is in 0x88 format, and
       * not meant to be human-readable.  The code below converts the 0x88
       * square coordinates to algebraic coordinates.  It also prunes an
       * unnecessary move keys resulting from a verbose call.
       */

      var ugly_moves = generate_moves(options)
      var moves = []

      for (var i = 0, len = ugly_moves.length; i < len; i++) {
        /* does the user want a full move object (most likely not), or just
         * SAN
         */
        if (
          typeof options !== 'undefined' &&
          'verbose' in options &&
          options.verbose
        ) {
          moves.push(make_pretty(ugly_moves[i]))
        } else {
          moves.push(move_to_san(ugly_moves[i], false))
        }
      }

      return moves
    },

    in_check: function() {
      return in_check()
    },

    in_checkmate: function() {
      return in_checkmate()
    },

    in_stalemate: function() {
      return in_stalemate()
    },

    in_draw: function() {
      return (
        half_moves >= 100 ||
        in_stalemate() ||
        insufficient_material() ||
        in_threefold_repetition()
      )
    },

    insufficient_material: function() {
      return insufficient_material()
    },

    in_threefold_repetition: function() {
      return in_threefold_repetition()
    },

    game_over: function() {
      return (
        half_moves >= 100 ||
        in_checkmate() ||
        in_stalemate() ||
        insufficient_material() ||
        in_threefold_repetition()
      )
    },

    validate_fen: function(fen) {
      return validate_fen(fen)
    },

    fen: function() {
      return generate_fen()
    },

    board: function() {
      var output = [],
        row = []

      for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
        if (board[i] == null) {
          row.push(null)
        } else {
          row.push({ type: board[i].type, color: board[i].color })
        }
        if ((i + 1) & 0x88) {
          output.push(row)
          row = []
          i += 8
        }
      }

      return output
    },

    pgn: function(options) {
      /* using the specification from http://www.chessclub.com/help/PGN-spec
       * example for html usage: .pgn({ max_width: 72, newline_char: "<br />" })
       */
      var newline =
        typeof options === 'object' && typeof options.newline_char === 'string'
          ? options.newline_char
          : '\n'
      var max_width =
        typeof options === 'object' && typeof options.max_width === 'number'
          ? options.max_width
          : 0
      var result = []
      var header_exists = false

      /* add the PGN header headerrmation */
      for (var i in header) {
        /* TODO: order of enumerated properties in header object is not
         * guaranteed, see ECMA-262 spec (section 12.6.4)
         */
        result.push('[' + i + ' "' + header[i] + '"]' + newline)
        header_exists = true
      }

      if (header_exists && history.length) {
        result.push(newline)
      }

      /* pop all of history onto reversed_history */
      var reversed_history = []
      while (history.length > 0) {
        reversed_history.push(undo_move())
      }

      var moves = []
      var move_string = ''

      /* build the list of moves.  a move_string looks like: "3. e3 e6" */
      while (reversed_history.length > 0) {
        var move = reversed_history.pop()

        /* if the position started with black to move, start PGN with 1. ... */
        if (!history.length && move.color === 'b') {
          move_string = move_number + '. ...'
        } else if (move.color === 'w') {
          /* store the previous generated move_string if we have one */
          if (move_string.length) {
            moves.push(move_string)
          }
          move_string = move_number + '.'
        }

        move_string = move_string + ' ' + move_to_san(move, false)
        make_move(move)
      }

      /* are there any other leftover moves? */
      if (move_string.length) {
        moves.push(move_string)
      }

      /* is there a result? */
      if (typeof header.Result !== 'undefined') {
        moves.push(header.Result)
      }

      /* history should be back to what is was before we started generating PGN,
       * so join together moves
       */
      if (max_width === 0) {
        return result.join('') + moves.join(' ')
      }

      /* wrap the PGN output at max_width */
      var current_width = 0
      for (var i = 0; i < moves.length; i++) {
        /* if the current move will push past max_width */
        if (current_width + moves[i].length > max_width && i !== 0) {
          /* don't end the line with whitespace */
          if (result[result.length - 1] === ' ') {
            result.pop()
          }

          result.push(newline)
          current_width = 0
        } else if (i !== 0) {
          result.push(' ')
          current_width++
        }
        result.push(moves[i])
        current_width += moves[i].length
      }

      return result.join('')
    },

    load_pgn: function(pgn, options) {
      // allow the user to specify the sloppy move parser to work around over
      // disambiguation bugs in Fritz and Chessbase
      var sloppy =
        typeof options !== 'undefined' && 'sloppy' in options
          ? options.sloppy
          : false

      function mask(str) {
        return str.replace(/\\/g, '\\')
      }

      function has_keys(object) {
        for (var key in object) {
          return true
        }
        return false
      }

      function parse_pgn_header(header, options) {
        var newline_char =
          typeof options === 'object' &&
          typeof options.newline_char === 'string'
            ? options.newline_char
            : '\r?\n'
        var header_obj = {}
        var headers = header.split(new RegExp(mask(newline_char)))
        var key = ''
        var value = ''

        for (var i = 0; i < headers.length; i++) {
          key = headers[i].replace(/^\[([A-Z][A-Za-z]*)\s.*\]$/, '$1')
          value = headers[i].replace(/^\[[A-Za-z]+\s"(.*)"\]$/, '$1')
          if (trim(key).length > 0) {
            header_obj[key] = value
          }
        }

        return header_obj
      }

      var newline_char =
        typeof options === 'object' && typeof options.newline_char === 'string'
          ? options.newline_char
          : '\r?\n'

      // RegExp to split header. Takes advantage of the fact that header and movetext
      // will always have a blank line between them (ie, two newline_char's).
      // With default newline_char, will equal: /^(\[((?:\r?\n)|.)*\])(?:\r?\n){2}/
      var header_regex = new RegExp(
        '^(\\[((?:' +
          mask(newline_char) +
          ')|.)*\\])' +
          '(?:' +
          mask(newline_char) +
          '){2}'
      )

      // If no header given, begin with moves.
      var header_string = header_regex.test(pgn)
        ? header_regex.exec(pgn)[1]
        : ''

      // Put the board in the starting position
      reset()

      /* parse PGN header */
      var headers = parse_pgn_header(header_string, options)
      for (var key in headers) {
        set_header([key, headers[key]])
      }

      /* load the starting position indicated by [Setup '1'] and
       * [FEN position] */
      if (headers['SetUp'] === '1') {
        if (!('FEN' in headers && load(headers['FEN'], true))) {
          // second argument to load: don't clear the headers
          return false
        }
      }

      /* delete header to get the moves */
      var ms = pgn
        .replace(header_string, '')
        .replace(new RegExp(mask(newline_char), 'g'), ' ')

      /* delete comments */
      ms = ms.replace(/(\{[^}]+\})+?/g, '')

      /* delete recursive annotation variations */
      var rav_regex = /(\([^\(\)]+\))+?/g
      while (rav_regex.test(ms)) {
        ms = ms.replace(rav_regex, '')
      }

      /* delete move numbers */
      ms = ms.replace(/\d+\.(\.\.)?/g, '')

      /* delete ... indicating black to move */
      ms = ms.replace(/\.\.\./g, '')

      /* delete numeric annotation glyphs */
      ms = ms.replace(/\$\d+/g, '')

      /* trim and get array of moves */
      var moves = trim(ms).split(new RegExp(/\s+/))

      /* delete empty entries */
      moves = moves
        .join(',')
        .replace(/,,+/g, ',')
        .split(',')
      var move = ''

      for (var half_move = 0; half_move < moves.length - 1; half_move++) {
        move = move_from_san(moves[half_move], sloppy)

        /* move not possible! (don't clear the board to examine to show the
         * latest valid position)
         */
        if (move == null) {
          return false
        } else {
          make_move(move)
        }
      }

      /* examine last move */
      move = moves[moves.length - 1]
      if (POSSIBLE_RESULTS.indexOf(move) > -1) {
        if (has_keys(header) && typeof header.Result === 'undefined') {
          set_header(['Result', move])
        }
      } else {
        move = move_from_san(move, sloppy)
        if (move == null) {
          return false
        } else {
          make_move(move)
        }
      }
      return true
    },

    header: function() {
      return set_header(arguments)
    },

    ascii: function() {
      return ascii()
    },

    turn: function() {
      return turn
    },

    move: function(move, options) {
      /* The move function can be called with in the following parameters:
       *
       * .move('Nxb7')      <- where 'move' is a case-sensitive SAN string
       *
       * .move({ from: 'h7', <- where the 'move' is a move object (additional
       *         to :'h8',      fields are ignored)
       *         promotion: 'q',
       *      })
       */

      // allow the user to specify the sloppy move parser to work around over
      // disambiguation bugs in Fritz and Chessbase
      var sloppy =
        typeof options !== 'undefined' && 'sloppy' in options
          ? options.sloppy
          : false

      var move_obj = null

      if (typeof move === 'string') {
        move_obj = move_from_san(move, sloppy)
      } else if (typeof move === 'object') {
        var moves = generate_moves()

        /* convert the pretty move object to an ugly move object */
        for (var i = 0, len = moves.length; i < len; i++) {
          if (
            move.from === algebraic(moves[i].from) &&
            move.to === algebraic(moves[i].to) &&
            (!('promotion' in moves[i]) ||
              move.promotion === moves[i].promotion)
          ) {
            move_obj = moves[i]
            break
          }
        }
      }

      /* failed to find move */
      if (!move_obj) {
        return null
      }

      /* need to make a copy of move because we can't generate SAN after the
       * move is made
       */
      var pretty_move = make_pretty(move_obj)

      make_move(move_obj)

      return pretty_move
    },

    undo: function() {
      var move = undo_move()
      return move ? make_pretty(move) : null
    },

    clear: function() {
      return clear()
    },

    put: function(piece, square) {
      return put(piece, square)
    },

    get: function(square) {
      return get(square)
    },

    remove: function(square) {
      return remove(square)
    },

    perft: function(depth) {
      return perft(depth)
    },

    square_color: function(square) {
      if (square in SQUARES) {
        var sq_0x88 = SQUARES[square]
        return (rank(sq_0x88) + file(sq_0x88)) % 2 === 0 ? 'light' : 'dark'
      }

      return null
    },

    history: function(options) {
      var reversed_history = []
      var move_history = []
      var verbose =
        typeof options !== 'undefined' &&
        'verbose' in options &&
        options.verbose

      while (history.length > 0) {
        reversed_history.push(undo_move())
      }

      while (reversed_history.length > 0) {
        var move = reversed_history.pop()
        if (verbose) {
          move_history.push(make_pretty(move))
        } else {
          move_history.push(move_to_san(move))
        }
        make_move(move)
      }

      return move_history
    }
  }
}


    return Chess;
  })();
  const host = document.createElement('div');
  host.id='movecheck-panel';
  (document.body||document.documentElement).append(host);
  const root = host.attachShadow({mode:'closed'});
  root.innerHTML = `
  <style>
  :host{all:initial;position:fixed;z-index:2147483646;right:12px;bottom:max(14px,env(safe-area-inset-bottom));font:14px/1.45 system-ui;color:#f1f6ff}
  *{box-sizing:border-box}section,#launch{border:1px solid #354453;background:#101922;box-shadow:0 8px 32px #0006;border-radius:18px}
  section{width:min(365px,94vw);max-height:85vh;overflow:auto;padding:17px}
  header,article div,form{display:flex;align-items:center;justify-content:space-between;gap:7px}
  button,input,textarea,select{font:inherit;border:0;border-radius:9px;padding:10px;background:#213040;color:inherit;min-width:0}
  button{cursor:pointer;font-weight:650}button:hover{filter:brightness(1.18)}#launch{padding:11px 16px;color:#70e3c3}
  b{font-size:18px}input{flex:1}textarea,select,progress{width:100%}textarea{height:85px}
  summary{cursor:pointer;color:#94c8ff}details,form,article,select{margin-top:12px}
  p,small{color:#b5c6d8;font-size:13px;white-space:pre-line;overflow-wrap:anywhere}
  article{background:#1c2a39;border-radius:12px;padding:12px}strong{overflow-wrap:anywhere}
  em{font:700 24px system-ui;color:#70e3c3}progress{accent-color:#70e3c3;height:9px}
  #go,#paste{background:#70e3c3;color:#092422}#stop{margin-top:9px}
  [hidden]{display:none!important}
  #people{display:flex;gap:5px;flex-wrap:wrap}#people button{flex:1;overflow-wrap:anywhere}
  #people .active{color:#70e3c3;outline:1px solid}
  #history{color:#dbeaff;line-height:1.6}#history:not(:empty){background:#172839;padding:12px;border-radius:10px}
  #maia,#full,#quick{width:100%;margin-top:7px}#maia{color:#c7baff}
  section.match{max-height:42vh}#mode{color:#70e3c3;margin:6px 0}
  </style>
  <button id="launch">♞ MoveCheck</button>
  <section hidden>
    <header><b>♞ MoveCheck</b><button hidden id="expand">Expand</button><button id="close" aria-label="Minimize">−</button></header>
    <p id="mode">Completed games · Stockfish 10</p><div id="people"></div>
    <form><input aria-label="Chess.com username" placeholder="Chess.com username" required maxlength="40"><button id="go">Scan</button></form>
    <select hidden aria-label="Finished game"></select>
    <button id="full" hidden>Full game · Both players</button>
    <button id="quick" hidden>⚙ Compare with history</button>
    <p id="status" role="status">Enter a player to check completed games.</p>
    <progress hidden></progress><button hidden id="stop">Stop</button>
    <p id="history"></p><button hidden id="maia">Compare Maia-2 · ~102 MB</button><p id="human"></p>
    <div id="results"></div>
    <details><summary>Paste a finished game instead</summary>
    <textarea aria-label="Completed PGN" placeholder="Paste one standard Chess.com PGN with a result"></textarea>
    <button id="paste">Analyze PGN</button></details>
    <details><summary>How to read the results</summary><p>History samples 10 evenly spaced decisions per game at depth 7. Full game checks all eligible decisions at depth 10. Percentages count exact first-choice matches. Optional Maia-2 predicts human choices using approximate rating buckets, not the identity of a bot. We skip the first 8 moves per side and positions with only one legal reply. A clear choice means the engine prefers one move by at least one pawn. Many are easy recaptures.
    
    Timing uses the middle 50% of recorded think times, adjusted for increment. Missing clocks and time scrambles can distort patterns. Short games and familiar lines can give high scores. No percentage here measures the chance of cheating. Archives may be delayed. Live moves are never read.</p></details>
  </section>`;
  const $ = s => root.querySelector(s);
  $('#launch').onclick = () => { $('section').hidden=false; $('#launch').hidden=true; };
  $('#close').onclick = () => { $('section').hidden=true; $('#launch').hidden=false; };
  $('input').value = location.pathname.match(/^\/member\/([\w-]+)/)?.[1] || '';
  $('#expand').onclick=()=>{
    $('#expand').textContent=$('section').classList.toggle('match')?'Expand':'Compact';
  };
  const status = msg => $('#status').textContent=msg;
  let session=0, job=0, timer, worker, games=[], latest='';
  let owner='', context='', personKey='', manual=false, maiaJob=0, humanWorker;
  function clearHuman(){
    maiaJob++;
    humanWorker?.terminate();
    $('#human').textContent='';
    $('#maia').hidden=true;
  }
  function cancel(){
    humanWorker?.terminate();
    maiaJob++;
    job++;
    worker?.terminate();
    worker=null;
    $('progress').hidden=true;
  }
  function stop(){
    session++;
    clearTimeout(timer);
    cancel();
    $('#stop').hidden=true;
    latest='';
  }
  $('#stop').onclick=()=>{manual=true;stop();status('Stopped.');};

  function parse(pgn){
    if(!pgn || pgn.length>100000) throw Error('Paste one finished game.');
    const tags={};
    let moves=pgn.replace(/^\[(\w+)\s+"(.*)"\]\s*$/gm,(_,key,val)=>{tags[key]=val;return '';});
    const result=moves.trim().split(/\s+/).pop();
    if(!['1-0','0-1','1/2-1/2'].includes(result) || tags.Result!==result)
      throw Error('Use a finished PGN with matching Result header and final result.');
    if(tags.SetUp==='1'||(tags.Variant && tags.Variant!=='Standard')||moves.replace(/\{[^}]*\}/g,'').includes('('))
      throw Error('Use standard chess from the starting position without variations.');
    const game=new Chess(), rows=[], prev={}, tc=tags.TimeControl?.match(/^\d+(?:\+(\d+))?$/);
    let ply=0,last;
    const tokens=moves.replace(/\b\d+\.+(?!\d)/g,' ').replace(/\$\d+/g,'').match(/\{[^}]*\}|\S+/g)||[];
    tokens.pop();
    for(const token of tokens){
      if(token.startsWith('{')){
        const m=token.match(/%clk (\d+):(\d+):([\d.]+)/);
        if(m && last && tc){
          const t=3600*m[1]+60*m[2]+Number(m[3]), c=last.color;
          const dt=prev[c]+Number(tc[1]||0)-t;
          if(dt>=0) last.seconds=dt;
          prev[c]=t;
        }
        continue;
      }
      if(++ply>1000) throw Error('Game too long.');
      const fen=game.fen(), eligible=ply>16 && game.moves().length>1;
      const move=game.move(token);
      if(!move) throw Error('Could not read move '+Math.ceil(ply/2)+'. Use a clean Chess.com export.');
      last={fen,color:move.color,uci:move.from+move.to+(move.promotion||'')};
      if(eligible) rows.push(last);
    }
    return {tags,rows};
  }

  function render(tags,rows,pgn){
    const out=$('#results');
    out.replaceChildren();
    for(const [side,color] of [['White','w'],['Black','b']]){
      const sample=rows.filter(r=>r.color===color);
      const n=sample.length, hits=sample.filter(r=>r.hit).length;
      const clear=sample.filter(r=>r.clear);
      const times=sample.map(r=>r.seconds).filter(Number.isFinite).sort((a,b)=>a-b);
      const q=f=>times[Math.floor(f*(times.length-1))].toFixed(1);
      const card=document.createElement('article');
      card.innerHTML='<div><strong></strong><em></em></div><progress></progress><small></small>';
      card.querySelector('strong').textContent=side+' · '+(tags[side]||'Unknown');
      card.querySelector('em').textContent=n?Math.round(100*hits/n)+'%':'—';
      card.querySelector('progress').value=n?hits/n:0;
      card.querySelector('small').textContent=hits+' / '+n+' first choices'+(n<15?' · Small sample':'')+
        '\nClear choices matched  '+clear.filter(r=>r.hit).length+' / '+clear.length+
        '\n'+(times.length>=8?'Middle 50% of times  '+q(.25)+'–'+q(.75)+' s':'Too few clock readings');
      const button=document.createElement('button');
      button.textContent='⚙ History · '+side;
      button.style.cssText='display:block;margin-top:9px;width:100%';
      button.onclick=()=>historyScan(tags[side]||'',color,tags,pgn);
      card.append(button);
      out.append(card);
    }
  }

  async function historyScan(name,color,tags,current){
    clearHuman();
    const user=name.toLowerCase();
    if(!/^[a-z0-9_-]{1,40}$/.test(user)) return status('No valid username for this side.');
    cancel();
    const id=job;
    $('#stop').hidden=false;
    const output=$('#history');
    output.textContent='Loading public history for '+name+'…';
    status('Checking profile and results…');
    try{
      const profile=await cached(user).catch(()=>null);
      if(id!==job)return;
      const stats=await cached(user+'/stats').catch(()=>null);
      if(id!==job)return;
      const {archives}=await cached(user+'/games/archives');
      let pool=[];
      for(const path of archives.slice(-2).reverse()){
        if(id!==job)return;
        const month=path.match(/\d{4}\/\d{2}$/)?.[0];
        if(!month) continue;
        const data=await cached(user+'/games/'+month);
        pool.push(...data.games.filter(g=>g.rules==='chess' && g.end_time && g.pgn && g.time_class!=='daily'));
        if(pool.filter(g=>g.time_control===tags.TimeControl).length>=21) break;
      }
      if(id!==job)return;
      const side=g=>g.white.username.toLowerCase()===user?'white':'black';
      const selected=pool.find(g=>g.url===tags.Link || g.pgn.trim()===current.trim());
      const recent=pool.filter(g=>g.time_control===tags.TimeControl && g.url!==tags.Link &&
        (!selected||g.end_time<selected.end_time) && g.pgn.trim()!==current.trim())
        .sort((a,b)=>b.end_time-a.end_time).slice(0,20);
      const mode=selected?.time_class||recent[0]?.time_class;
      const record=stats?.['chess_'+mode];
      const wins=recent.filter(g=>g[side(g)].result==='win').length;
      const losses=recent.filter(g=>['resigned','checkmated','timeout','lose','abandoned','kingofthehill','threecheck','bughousepartnerlose'].includes(g[side(g)].result)).length;
      const summary=[name+(profile?.joined?' · Joined '+new Date(profile.joined*1000).getFullYear():''),
        mode?mode+' · '+tags.TimeControl+' s'+' · '+recent.length+' other games':'No other games at this time control in the last two available months.',
        record?'Rating '+record.last?.rating+' · Peak '+(record.best?.rating||'—'):'',
        record?.record?'Lifetime W/D/L  '+[record.record.win,record.record.draw,record.record.loss].join(' / '):'',
        recent.length?'Recent W/D/L  '+wins+' / '+(recent.length-wins-losses)+' / '+losses:''
      ].filter(Boolean).join('\n');
      output.textContent=summary;
      const sets=[];
      function add(pgn,c){
        const {rows,tags:t}=parse(pgn);
        const eligible=rows.filter(r=>r.color===c);
        if(eligible.length<10)return;
        const sample=Array.from({length:10},(_,k)=>eligible[Math.floor((k+.5)*eligible.length/10)]);
        sets.push({sample,label:(t.Date||'Game')+' vs '+(c==='w'?t.Black:t.White),score:0,tags:t});
      }
      add(current,color);
      const hasSelected=sets.length>0;
      for(const g of recent){
        if(sets.length>=9)break;
        try{add(g.pgn,side(g)[0]);}catch{}
      }
      if(!sets.length)throw Error('No games with 10 eligible decisions. Choose another game or use full game.');
      await loadEngine();
      if(id!==job)return;
      let index=0;
      const url=URL.createObjectURL(new Blob([engineText],{type:'text/javascript'}));
      try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
      const send=s=>worker.postMessage(s);
      worker.onerror=()=>{if(id===job){cancel();status('Could not start history engine.');}};
      function next(){
        if(index===sets.length*10){
          cancel();
          if(!latest)$('#stop').hidden=true;
          offerMaia(sets,mode);
          return status('History complete · Stockfish match rate, not cheating odds');
        }
        $('progress').hidden=false;
        $('progress').value=index/(sets.length*10);
        status('Quick scan · '+index+' / '+sets.length*10+' moves');
        if(index%10===0)send('ucinewgame');
        send('position fen '+sets[Math.floor(index/10)].sample[index%10].fen);
        send('go depth 7');
      }
      worker.onmessage=e=>{
        if(job!==id)return;
        const line=String(e.data).trim();
        if(line==='readyok') next();
        if(!line.startsWith('bestmove '))return;
        const group=sets[Math.floor(index/10)];
        if(line.split(' ')[1]===group.sample[index%10].uci)group.score+=10;
        index++;
        if(index%10===0){
          const done=sets.slice(0,index/10), past=done.slice(hasSelected?1:0);
          const avg=arr=>Math.round(arr.reduce((n,g)=>n+g.score,0)/arr.length);
          const delta=sets[0].score-avg(past);
          const total=done.reduce((v,g)=>v+g.score/10,0);
          output.textContent=name+' · '+avg(done)+'% Stockfish match\n'+total+' of '+index+' sampled moves · '+done.length+(done.length===1?' game':' games')+
            (done.length<5?' · Small sample':'')+'\n'+
            (hasSelected?'Selected game  '+sets[0].score+'%':'Selected game too short · excluded')+
            (hasSelected&&past.length?'\nEarlier games  '+avg(past)+'% · '+(delta>0?'+':'')+delta+' percentage points':'')+
            '\n\n'+summary+'\nDepth 7 · 10 moves per game\n'+done.map(g=>g.label+'   '+g.score+'%').join('\n')+
            '\nHigh agreement alone does not establish cheating.';
        }
        next();
      };
      send('uci');send('isready');
    }catch(err){if(id===job){cancel();status(err.message);}}
  }
  async function analyze(pgn){
    clearHuman();
    $('#history').textContent='';
    cancel();
    const id=job;
    $('#results').replaceChildren();
    $('#stop').hidden=false;
    function fail(msg){if(id===job){cancel();status(msg);}}
    try{
      await loadEngine();
      if(id!==job)return;
      const {tags,rows}=parse(pgn);
      if(!rows.length) return fail('Too short. No eligible positions after move 8.');
      const url=URL.createObjectURL(new Blob([engineText],{type:'text/javascript'}));
      try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
      worker.onerror=()=>fail('Stockfish could not start. Check userscript resource and worker support.');
      const send=s=>worker.postMessage(s);
      let i=0, scores={};
      function next(){
        if(i===rows.length){
          render(tags,rows,pgn);
          cancel();
          if(!latest) $('#stop').hidden=true;
          return status('Engine match rate · '+tags.Result+'\nThis is not a cheating probability.');
        }
        status('Checking position '+(i+1)+' of '+rows.length+'…');
        $('progress').hidden=false;
        $('progress').value=i/rows.length;
        scores={};
        send('position fen '+rows[i].fen);
        send('go depth 10');
      }
      worker.onmessage=e=>{
        if(id!==job) return;
        const line=String(e.data).trim();
        if(line==='uciok'){send('setoption name MultiPV value 2');send('isready');}
        if(line==='readyok') next();
        const m=line.match(/depth 10 .*?multipv ([12]) score (cp|mate) (-?\d+)/);
        if(m) scores[m[1]]=m[2]==='cp'?Number(m[3]):Math.sign(+m[3])*100000;
        if(line.startsWith('bestmove ')){
          rows[i].hit=line.split(' ')[1]===rows[i].uci;
          rows[i].clear=scores[1]-scores[2]>=100;
          i++;
          next();
        }
      };
      send('uci');
    }catch(e){fail(e.message);}
  }
  let engineText='';
  async function binary(url,digest){
    let data;
    try{
      const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
      if(!response.ok)throw Error('Download failed');
      data=await response.arrayBuffer();
    }catch(e){
      if(typeof GM_xmlhttpRequest!=='function')throw e;
      data=await new Promise((resolve,reject)=>GM_xmlhttpRequest({url,method:'GET',anonymous:true,responseType:'arraybuffer',timeout:120000,
        onload:r=>r.status===200?resolve(r.response):reject(Error('Download failed')),onerror:reject,ontimeout:reject}));
    }
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==digest)throw Error('Unexpected file version. Download stopped.');
    return data;
  }
  async function loadEngine(){
    if(engineText)return;
    try{engineText=GM_getResourceText('engine');}catch{}
    if(typeof engineText!=='string'||engineText.length<100000)engineText=new TextDecoder().decode(await binary('https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js','723fda70117bfa8d5053a7bc4ae50cdc96dc9e3fd41b57627e4dfa0a0025957a'));
  }

  // Maia-2 policy vocabulary from next-maia 1.1.0.
  /* MIT License

Copyright (c) 2026 next-maia contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
 */
  const vocabulary=["a1h8","a1a8","a1g7","a1a7","a1f6","a1a6","a1e5","a1a5","a1d4","a1a4","a1c3","a1a3","a1b2","a1a2","a1h1","a1g1","a1f1","a1e1","a1d1","a1c1","a1b1","a1b3","a1c2","b1b8","b1h7","b1b7","b1g6","b1b6","b1f5","b1b5","b1e4","b1b4","b1d3","b1b3","b1c2","b1b2","b1a2","b1h1","b1g1","b1f1","b1e1","b1d1","b1c1","b1a1","b1c3","b1a3","b1d2","c1c8","c1c7","c1h6","c1c6","c1g5","c1c5","c1f4","c1c4","c1e3","c1c3","c1a3","c1d2","c1c2","c1b2","c1h1","c1g1","c1f1","c1e1","c1d1","c1b1","c1a1","c1d3","c1b3","c1e2","c1a2","d1d8","d1d7","d1d6","d1h5","d1d5","d1g4","d1d4","d1a4","d1f3","d1d3","d1b3","d1e2","d1d2","d1c2","d1h1","d1g1","d1f1","d1e1","d1c1","d1b1","d1a1","d1e3","d1c3","d1f2","d1b2","e1e8","e1e7","e1e6","e1e5","e1a5","e1h4","e1e4","e1b4","e1g3","e1e3","e1c3","e1f2","e1e2","e1d2","e1h1","e1g1","e1f1","e1d1","e1c1","e1b1","e1a1","e1f3","e1d3","e1g2","e1c2","f1f8","f1f7","f1f6","f1a6","f1f5","f1b5","f1f4","f1c4","f1h3","f1f3","f1d3","f1g2","f1f2","f1e2","f1h1","f1g1","f1e1","f1d1","f1c1","f1b1","f1a1","f1g3","f1e3","f1h2","f1d2","g1g8","g1g7","g1a7","g1g6","g1b6","g1g5","g1c5","g1g4","g1d4","g1g3","g1e3","g1h2","g1g2","g1f2","g1h1","g1f1","g1e1","g1d1","g1c1","g1b1","g1a1","g1h3","g1f3","g1e2","h1h8","h1a8","h1h7","h1b7","h1h6","h1c6","h1h5","h1d5","h1h4","h1e4","h1h3","h1f3","h1h2","h1g2","h1g1","h1f1","h1e1","h1d1","h1c1","h1b1","h1a1","h1g3","h1f2","a2g8","a2a8","a2f7","a2a7","a2e6","a2a6","a2d5","a2a5","a2c4","a2a4","a2b3","a2a3","a2h2","a2g2","a2f2","a2e2","a2d2","a2c2","a2b2","a2b1","a2a1","a2b4","a2c3","a2c1","b2h8","b2b8","b2g7","b2b7","b2f6","b2b6","b2e5","b2b5","b2d4","b2b4","b2c3","b2b3","b2a3","b2h2","b2g2","b2f2","b2e2","b2d2","b2c2","b2a2","b2c1","b2b1","b2a1","b2c4","b2a4","b2d3","b2d1","c2c8","c2h7","c2c7","c2g6","c2c6","c2f5","c2c5","c2e4","c2c4","c2a4","c2d3","c2c3","c2b3","c2h2","c2g2","c2f2","c2e2","c2d2","c2b2","c2a2","c2d1","c2c1","c2b1","c2d4","c2b4","c2e3","c2a3","c2e1","c2a1","d2d8","d2d7","d2h6","d2d6","d2g5","d2d5","d2a5","d2f4","d2d4","d2b4","d2e3","d2d3","d2c3","d2h2","d2g2","d2f2","d2e2","d2c2","d2b2","d2a2","d2e1","d2d1","d2c1","d2e4","d2c4","d2f3","d2b3","d2f1","d2b1","e2e8","e2e7","e2e6","e2a6","e2h5","e2e5","e2b5","e2g4","e2e4","e2c4","e2f3","e2e3","e2d3","e2h2","e2g2","e2f2","e2d2","e2c2","e2b2","e2a2","e2f1","e2e1","e2d1","e2f4","e2d4","e2g3","e2c3","e2g1","e2c1","f2f8","f2f7","f2a7","f2f6","f2b6","f2f5","f2c5","f2h4","f2f4","f2d4","f2g3","f2f3","f2e3","f2h2","f2g2","f2e2","f2d2","f2c2","f2b2","f2a2","f2g1","f2f1","f2e1","f2g4","f2e4","f2h3","f2d3","f2h1","f2d1","g2g8","g2a8","g2g7","g2b7","g2g6","g2c6","g2g5","g2d5","g2g4","g2e4","g2h3","g2g3","g2f3","g2h2","g2f2","g2e2","g2d2","g2c2","g2b2","g2a2","g2h1","g2g1","g2f1","g2h4","g2f4","g2e3","g2e1","h2h8","h2b8","h2h7","h2c7","h2h6","h2d6","h2h5","h2e5","h2h4","h2f4","h2h3","h2g3","h2g2","h2f2","h2e2","h2d2","h2c2","h2b2","h2a2","h2h1","h2g1","h2g4","h2f3","h2f1","a3f8","a3a8","a3e7","a3a7","a3d6","a3a6","a3c5","a3a5","a3b4","a3a4","a3h3","a3g3","a3f3","a3e3","a3d3","a3c3","a3b3","a3b2","a3a2","a3c1","a3a1","a3b5","a3c4","a3c2","a3b1","b3g8","b3b8","b3f7","b3b7","b3e6","b3b6","b3d5","b3b5","b3c4","b3b4","b3a4","b3h3","b3g3","b3f3","b3e3","b3d3","b3c3","b3a3","b3c2","b3b2","b3a2","b3d1","b3b1","b3c5","b3a5","b3d4","b3d2","b3c1","b3a1","c3h8","c3c8","c3g7","c3c7","c3f6","c3c6","c3e5","c3c5","c3a5","c3d4","c3c4","c3b4","c3h3","c3g3","c3f3","c3e3","c3d3","c3b3","c3a3","c3d2","c3c2","c3b2","c3e1","c3c1","c3a1","c3d5","c3b5","c3e4","c3a4","c3e2","c3a2","c3d1","c3b1","d3d8","d3h7","d3d7","d3g6","d3d6","d3a6","d3f5","d3d5","d3b5","d3e4","d3d4","d3c4","d3h3","d3g3","d3f3","d3e3","d3c3","d3b3","d3a3","d3e2","d3d2","d3c2","d3f1","d3d1","d3b1","d3e5","d3c5","d3f4","d3b4","d3f2","d3b2","d3e1","d3c1","e3e8","e3e7","e3a7","e3h6","e3e6","e3b6","e3g5","e3e5","e3c5","e3f4","e3e4","e3d4","e3h3","e3g3","e3f3","e3d3","e3c3","e3b3","e3a3","e3f2","e3e2","e3d2","e3g1","e3e1","e3c1","e3f5","e3d5","e3g4","e3c4","e3g2","e3c2","e3f1","e3d1","f3f8","f3a8","f3f7","f3b7","f3f6","f3c6","f3h5","f3f5","f3d5","f3g4","f3f4","f3e4","f3h3","f3g3","f3e3","f3d3","f3c3","f3b3","f3a3","f3g2","f3f2","f3e2","f3h1","f3f1","f3d1","f3g5","f3e5","f3h4","f3d4","f3h2","f3d2","f3g1","f3e1","g3g8","g3b8","g3g7","g3c7","g3g6","g3d6","g3g5","g3e5","g3h4","g3g4","g3f4","g3h3","g3f3","g3e3","g3d3","g3c3","g3b3","g3a3","g3h2","g3g2","g3f2","g3g1","g3e1","g3h5","g3f5","g3e4","g3e2","g3h1","g3f1","h3h8","h3c8","h3h7","h3d7","h3h6","h3e6","h3h5","h3f5","h3h4","h3g4","h3g3","h3f3","h3e3","h3d3","h3c3","h3b3","h3a3","h3h2","h3g2","h3h1","h3f1","h3g5","h3f4","h3f2","h3g1","a4e8","a4a8","a4d7","a4a7","a4c6","a4a6","a4b5","a4a5","a4h4","a4g4","a4f4","a4e4","a4d4","a4c4","a4b4","a4b3","a4a3","a4c2","a4a2","a4d1","a4a1","a4b6","a4c5","a4c3","a4b2","b4f8","b4b8","b4e7","b4b7","b4d6","b4b6","b4c5","b4b5","b4a5","b4h4","b4g4","b4f4","b4e4","b4d4","b4c4","b4a4","b4c3","b4b3","b4a3","b4d2","b4b2","b4e1","b4b1","b4c6","b4a6","b4d5","b4d3","b4c2","b4a2","c4g8","c4c8","c4f7","c4c7","c4e6","c4c6","c4a6","c4d5","c4c5","c4b5","c4h4","c4g4","c4f4","c4e4","c4d4","c4b4","c4a4","c4d3","c4c3","c4b3","c4e2","c4c2","c4a2","c4f1","c4c1","c4d6","c4b6","c4e5","c4a5","c4e3","c4a3","c4d2","c4b2","d4h8","d4d8","d4g7","d4d7","d4a7","d4f6","d4d6","d4b6","d4e5","d4d5","d4c5","d4h4","d4g4","d4f4","d4e4","d4c4","d4b4","d4a4","d4e3","d4d3","d4c3","d4f2","d4d2","d4b2","d4g1","d4d1","d4a1","d4e6","d4c6","d4f5","d4b5","d4f3","d4b3","d4e2","d4c2","e4e8","e4a8","e4h7","e4e7","e4b7","e4g6","e4e6","e4c6","e4f5","e4e5","e4d5","e4h4","e4g4","e4f4","e4d4","e4c4","e4b4","e4a4","e4f3","e4e3","e4d3","e4g2","e4e2","e4c2","e4h1","e4e1","e4b1","e4f6","e4d6","e4g5","e4c5","e4g3","e4c3","e4f2","e4d2","f4f8","f4b8","f4f7","f4c7","f4h6","f4f6","f4d6","f4g5","f4f5","f4e5","f4h4","f4g4","f4e4","f4d4","f4c4","f4b4","f4a4","f4g3","f4f3","f4e3","f4h2","f4f2","f4d2","f4f1","f4c1","f4g6","f4e6","f4h5","f4d5","f4h3","f4d3","f4g2","f4e2","g4g8","g4c8","g4g7","g4d7","g4g6","g4e6","g4h5","g4g5","g4f5","g4h4","g4f4","g4e4","g4d4","g4c4","g4b4","g4a4","g4h3","g4g3","g4f3","g4g2","g4e2","g4g1","g4d1","g4h6","g4f6","g4e5","g4e3","g4h2","g4f2","h4h8","h4d8","h4h7","h4e7","h4h6","h4f6","h4h5","h4g5","h4g4","h4f4","h4e4","h4d4","h4c4","h4b4","h4a4","h4h3","h4g3","h4h2","h4f2","h4h1","h4e1","h4g6","h4f5","h4f3","h4g2","a5d8","a5a8","a5c7","a5a7","a5b6","a5a6","a5h5","a5g5","a5f5","a5e5","a5d5","a5c5","a5b5","a5b4","a5a4","a5c3","a5a3","a5d2","a5a2","a5e1","a5a1","a5b7","a5c6","a5c4","a5b3","b5e8","b5b8","b5d7","b5b7","b5c6","b5b6","b5a6","b5h5","b5g5","b5f5","b5e5","b5d5","b5c5","b5a5","b5c4","b5b4","b5a4","b5d3","b5b3","b5e2","b5b2","b5f1","b5b1","b5c7","b5a7","b5d6","b5d4","b5c3","b5a3","c5f8","c5c8","c5e7","c5c7","c5a7","c5d6","c5c6","c5b6","c5h5","c5g5","c5f5","c5e5","c5d5","c5b5","c5a5","c5d4","c5c4","c5b4","c5e3","c5c3","c5a3","c5f2","c5c2","c5g1","c5c1","c5d7","c5b7","c5e6","c5a6","c5e4","c5a4","c5d3","c5b3","d5g8","d5d8","d5a8","d5f7","d5d7","d5b7","d5e6","d5d6","d5c6","d5h5","d5g5","d5f5","d5e5","d5c5","d5b5","d5a5","d5e4","d5d4","d5c4","d5f3","d5d3","d5b3","d5g2","d5d2","d5a2","d5h1","d5d1","d5e7","d5c7","d5f6","d5b6","d5f4","d5b4","d5e3","d5c3","e5h8","e5e8","e5b8","e5g7","e5e7","e5c7","e5f6","e5e6","e5d6","e5h5","e5g5","e5f5","e5d5","e5c5","e5b5","e5a5","e5f4","e5e4","e5d4","e5g3","e5e3","e5c3","e5h2","e5e2","e5b2","e5e1","e5a1","e5f7","e5d7","e5g6","e5c6","e5g4","e5c4","e5f3","e5d3","f5f8","f5c8","f5h7","f5f7","f5d7","f5g6","f5f6","f5e6","f5h5","f5g5","f5e5","f5d5","f5c5","f5b5","f5a5","f5g4","f5f4","f5e4","f5h3","f5f3","f5d3","f5f2","f5c2","f5f1","f5b1","f5g7","f5e7","f5h6","f5d6","f5h4","f5d4","f5g3","f5e3","g5g8","g5d8","g5g7","g5e7","g5h6","g5g6","g5f6","g5h5","g5f5","g5e5","g5d5","g5c5","g5b5","g5a5","g5h4","g5g4","g5f4","g5g3","g5e3","g5g2","g5d2","g5g1","g5c1","g5h7","g5f7","g5e6","g5e4","g5h3","g5f3","h5h8","h5e8","h5h7","h5f7","h5h6","h5g6","h5g5","h5f5","h5e5","h5d5","h5c5","h5b5","h5a5","h5h4","h5g4","h5h3","h5f3","h5h2","h5e2","h5h1","h5d1","h5g7","h5f6","h5f4","h5g3","a6c8","a6a8","a6b7","a6a7","a6h6","a6g6","a6f6","a6e6","a6d6","a6c6","a6b6","a6b5","a6a5","a6c4","a6a4","a6d3","a6a3","a6e2","a6a2","a6f1","a6a1","a6b8","a6c7","a6c5","a6b4","b6d8","b6b8","b6c7","b6b7","b6a7","b6h6","b6g6","b6f6","b6e6","b6d6","b6c6","b6a6","b6c5","b6b5","b6a5","b6d4","b6b4","b6e3","b6b3","b6f2","b6b2","b6g1","b6b1","b6c8","b6a8","b6d7","b6d5","b6c4","b6a4","c6e8","c6c8","c6a8","c6d7","c6c7","c6b7","c6h6","c6g6","c6f6","c6e6","c6d6","c6b6","c6a6","c6d5","c6c5","c6b5","c6e4","c6c4","c6a4","c6f3","c6c3","c6g2","c6c2","c6h1","c6c1","c6d8","c6b8","c6e7","c6a7","c6e5","c6a5","c6d4","c6b4","d6f8","d6d8","d6b8","d6e7","d6d7","d6c7","d6h6","d6g6","d6f6","d6e6","d6c6","d6b6","d6a6","d6e5","d6d5","d6c5","d6f4","d6d4","d6b4","d6g3","d6d3","d6a3","d6h2","d6d2","d6d1","d6e8","d6c8","d6f7","d6b7","d6f5","d6b5","d6e4","d6c4","e6g8","e6e8","e6c8","e6f7","e6e7","e6d7","e6h6","e6g6","e6f6","e6d6","e6c6","e6b6","e6a6","e6f5","e6e5","e6d5","e6g4","e6e4","e6c4","e6h3","e6e3","e6b3","e6e2","e6a2","e6e1","e6f8","e6d8","e6g7","e6c7","e6g5","e6c5","e6f4","e6d4","f6h8","f6f8","f6d8","f6g7","f6f7","f6e7","f6h6","f6g6","f6e6","f6d6","f6c6","f6b6","f6a6","f6g5","f6f5","f6e5","f6h4","f6f4","f6d4","f6f3","f6c3","f6f2","f6b2","f6f1","f6a1","f6g8","f6e8","f6h7","f6d7","f6h5","f6d5","f6g4","f6e4","g6g8","g6e8","g6h7","g6g7","g6f7","g6h6","g6f6","g6e6","g6d6","g6c6","g6b6","g6a6","g6h5","g6g5","g6f5","g6g4","g6e4","g6g3","g6d3","g6g2","g6c2","g6g1","g6b1","g6h8","g6f8","g6e7","g6e5","g6h4","g6f4","h6h8","h6f8","h6h7","h6g7","h6g6","h6f6","h6e6","h6d6","h6c6","h6b6","h6a6","h6h5","h6g5","h6h4","h6f4","h6h3","h6e3","h6h2","h6d2","h6h1","h6c1","h6g8","h6f7","h6f5","h6g4","a7b8","a7a8","a7h7","a7g7","a7f7","a7e7","a7d7","a7c7","a7b7","a7b6","a7a6","a7c5","a7a5","a7d4","a7a4","a7e3","a7a3","a7f2","a7a2","a7g1","a7a1","a7c8","a7c6","a7b5","b7c8","b7b8","b7a8","b7h7","b7g7","b7f7","b7e7","b7d7","b7c7","b7a7","b7c6","b7b6","b7a6","b7d5","b7b5","b7e4","b7b4","b7f3","b7b3","b7g2","b7b2","b7h1","b7b1","b7d8","b7d6","b7c5","b7a5","c7d8","c7c8","c7b8","c7h7","c7g7","c7f7","c7e7","c7d7","c7b7","c7a7","c7d6","c7c6","c7b6","c7e5","c7c5","c7a5","c7f4","c7c4","c7g3","c7c3","c7h2","c7c2","c7c1","c7e8","c7a8","c7e6","c7a6","c7d5","c7b5","d7e8","d7d8","d7c8","d7h7","d7g7","d7f7","d7e7","d7c7","d7b7","d7a7","d7e6","d7d6","d7c6","d7f5","d7d5","d7b5","d7g4","d7d4","d7a4","d7h3","d7d3","d7d2","d7d1","d7f8","d7b8","d7f6","d7b6","d7e5","d7c5","e7f8","e7e8","e7d8","e7h7","e7g7","e7f7","e7d7","e7c7","e7b7","e7a7","e7f6","e7e6","e7d6","e7g5","e7e5","e7c5","e7h4","e7e4","e7b4","e7e3","e7a3","e7e2","e7e1","e7g8","e7c8","e7g6","e7c6","e7f5","e7d5","f7g8","f7f8","f7e8","f7h7","f7g7","f7e7","f7d7","f7c7","f7b7","f7a7","f7g6","f7f6","f7e6","f7h5","f7f5","f7d5","f7f4","f7c4","f7f3","f7b3","f7f2","f7a2","f7f1","f7h8","f7d8","f7h6","f7d6","f7g5","f7e5","g7h8","g7g8","g7f8","g7h7","g7f7","g7e7","g7d7","g7c7","g7b7","g7a7","g7h6","g7g6","g7f6","g7g5","g7e5","g7g4","g7d4","g7g3","g7c3","g7g2","g7b2","g7g1","g7a1","g7e8","g7e6","g7h5","g7f5","h7h8","h7g8","h7g7","h7f7","h7e7","h7d7","h7c7","h7b7","h7a7","h7h6","h7g6","h7h5","h7f5","h7h4","h7e4","h7h3","h7d3","h7h2","h7c2","h7h1","h7b1","h7f8","h7f6","h7g5","a8h8","a8g8","a8f8","a8e8","a8d8","a8c8","a8b8","a8b7","a8a7","a8c6","a8a6","a8d5","a8a5","a8e4","a8a4","a8f3","a8a3","a8g2","a8a2","a8h1","a8a1","a8c7","a8b6","b8h8","b8g8","b8f8","b8e8","b8d8","b8c8","b8a8","b8c7","b8b7","b8a7","b8d6","b8b6","b8e5","b8b5","b8f4","b8b4","b8g3","b8b3","b8h2","b8b2","b8b1","b8d7","b8c6","b8a6","c8h8","c8g8","c8f8","c8e8","c8d8","c8b8","c8a8","c8d7","c8c7","c8b7","c8e6","c8c6","c8a6","c8f5","c8c5","c8g4","c8c4","c8h3","c8c3","c8c2","c8c1","c8e7","c8a7","c8d6","c8b6","d8h8","d8g8","d8f8","d8e8","d8c8","d8b8","d8a8","d8e7","d8d7","d8c7","d8f6","d8d6","d8b6","d8g5","d8d5","d8a5","d8h4","d8d4","d8d3","d8d2","d8d1","d8f7","d8b7","d8e6","d8c6","e8h8","e8g8","e8f8","e8d8","e8c8","e8b8","e8a8","e8f7","e8e7","e8d7","e8g6","e8e6","e8c6","e8h5","e8e5","e8b5","e8e4","e8a4","e8e3","e8e2","e8e1","e8g7","e8c7","e8f6","e8d6","f8h8","f8g8","f8e8","f8d8","f8c8","f8b8","f8a8","f8g7","f8f7","f8e7","f8h6","f8f6","f8d6","f8f5","f8c5","f8f4","f8b4","f8f3","f8a3","f8f2","f8f1","f8h7","f8d7","f8g6","f8e6","g8h8","g8f8","g8e8","g8d8","g8c8","g8b8","g8a8","g8h7","g8g7","g8f7","g8g6","g8e6","g8g5","g8d5","g8g4","g8c4","g8g3","g8b3","g8g2","g8a2","g8g1","g8e7","g8h6","g8f6","h8g8","h8f8","h8e8","h8d8","h8c8","h8b8","h8a8","h8h7","h8g7","h8h6","h8f6","h8h5","h8e5","h8h4","h8d4","h8h3","h8c3","h8h2","h8b2","h8h1","h8a1","h8f7","h8g6","a7a8q","a7a8r","a7a8b","a7a8n","a7b8q","a7b8r","a7b8b","a7b8n","b7b8q","b7b8r","b7b8b","b7b8n","b7a8q","b7a8r","b7a8b","b7a8n","b7c8q","b7c8r","b7c8b","b7c8n","c7c8q","c7c8r","c7c8b","c7c8n","c7b8q","c7b8r","c7b8b","c7b8n","c7d8q","c7d8r","c7d8b","c7d8n","d7d8q","d7d8r","d7d8b","d7d8n","d7c8q","d7c8r","d7c8b","d7c8n","d7e8q","d7e8r","d7e8b","d7e8n","e7e8q","e7e8r","e7e8b","e7e8n","e7d8q","e7d8r","e7d8b","e7d8n","e7f8q","e7f8r","e7f8b","e7f8n","f7f8q","f7f8r","f7f8b","f7f8n","f7e8q","f7e8r","f7e8b","f7e8n","f7g8q","f7g8r","f7g8b","f7g8n","g7g8q","g7g8r","g7g8b","g7g8n","g7f8q","g7f8r","g7f8b","g7f8n","g7h8q","g7h8r","g7h8b","g7h8n","h7h8q","h7h8r","h7h8b","h7h8n","h7g8q","h7g8r","h7g8b","h7g8n"];
  function encode(r,tags){
    const black=r.color==='b', board=new Chess(r.fen), planes=new Float32Array(1152);
    const flip=x=>black?x.replace(/[1-8]/g,d=>9-Number(d)):x;
    const sq=x=>(+x[1]-1)*8+x.charCodeAt(0)-97;
    for(const x of board.SQUARES){
      const p=board.get(x);
      if(p)planes[64*('pnbrqk'.indexOf(p.type)+(p.color===r.color?0:6))+sq(flip(x))]=1;
    }
    planes.fill(1,768,832);
    const [,,castle,ep]=r.fen.split(' ');
    Array.from(black?'kqKQ':'KQkq').forEach((key,i)=>{
      if(castle.includes(key))planes.fill(1,64*(13+i),64*(14+i));
    });
    if(ep!=='-')planes[1088+sq(flip(ep))]=1;
    const moves=board.moves({verbose:true}).map(m=>vocabulary.indexOf(flip(m.from+m.to+(m.promotion||''))));
    const actual=vocabulary.indexOf(flip(r.uci));
    if(moves.includes(-1)||!moves.includes(actual))throw Error('Unknown move encoding');
    const elo=x=>Math.min(10,Math.max(0,Math.floor(+x/100)-10));
    const ratings=[elo(tags.WhiteElo),elo(tags.BlackElo)];
    if(black)ratings.reverse();
    return {planes,moves,actual,ratings};
  }
  function maiaThread(){
    self.onmessage=async ({data:{wasm,model,inputs}})=>{
      try{
        ort.env.wasm.numThreads=1;
        ort.env.wasm.wasmPaths={'ort-wasm-simd.wasm':URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}))};
        const net=await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']});
        let hits=0,n=0;
        const rating=x=>new ort.Tensor('int64',BigInt64Array.of(BigInt(x)),[1]);
        for(const {planes,moves,actual,ratings} of inputs){
          const out=await net.run({boards:new ort.Tensor('float32',planes,[1,18,8,8]),elo_self:rating(ratings[0]),elo_oppo:rating(ratings[1])});
          const policy=out.logits_maia.data;
          if(policy.length!==1880||moves.some(i=>!Number.isFinite(policy[i])))throw Error('Invalid model output');
          if(moves.reduce((a,b)=>policy[b]>policy[a]?b:a)===actual)hits++;
          postMessage({hits,n:++n});
        }
      }catch(e){postMessage({error:String(e.message||e).slice(0,160)});}
    };
  }
  function offerMaia(sets,mode){
    const rated=sets.filter(g=>+g.tags.WhiteElo>0&&+g.tags.BlackElo>0);
    if(!rated.length||!['blitz','rapid'].includes(mode)){
      $('#human').textContent='Maia-2 needs rapid or blitz games with both ratings.';
      return;
    }
    const button=$('#maia');
    button.hidden=false;
    button.onclick=async()=>{
      const id=++maiaJob;
      button.hidden=true;
      const show=x=>{if(id===maiaJob)$('#human').textContent=x;};
      const fail=e=>{
        if(id!==maiaJob)return;
        humanWorker?.terminate();button.hidden=false;
        show('Maia unavailable · '+(e.message||e||'Browser or network restriction'));
      };
      try{
        show('Loading Maia-2 '+mode+' locally…');
        const base='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.3/dist/';
        const js=await binary(base+'ort.wasm.min.js','654435ead2d823e56d5893ec53be49f6ddb7e827096561aae63501071470cf23');
        if(id!==maiaJob)return;
        const wasm=await binary(base+'ort-wasm-simd.wasm','6783fcd6647ce1b426a527c31412a9c40894552faa609e9c931b3239a3438071');
        if(id!==maiaJob)return;
        const model=await binary('https://media.githubusercontent.com/media/ChessWaveIO/maia2-uci/main/models/maia2-'+mode+'.onnx',
          mode==='rapid'?'7b46936e13ae0adb8758805f983b2161e7de9ee48c4eb63c626e3cb682b0b655':'5f94bd32bf153aac498ceb3ea590372bc2bbd9ff8eb69b7ae667977ba4ba9cc2');
        if(id!==maiaJob)return;
        const inputs=rated.flatMap(g=>g.sample.map(r=>encode(r,g.tags)));
        const url=URL.createObjectURL(new Blob([js,'\n;('+maiaThread.toString()+')();'],{type:'text/javascript'}));
        const w=humanWorker=new Worker(url);
        URL.revokeObjectURL(url);
        w.onerror=fail;
        w.onmessage=({data:{error,hits,n}})=>{
          if(error)return fail(error);
          show('Maia-2 '+mode+' · '+Math.round(100*hits/n)+'% human-model match\n'+hits+' / '+n+' predicted choices · '+n+' of '+inputs.length+' checked\nApproximate rating buckets. This cannot identify Maia use.');
          if(n===inputs.length)w.terminate();
        };
        w.postMessage({wasm,model,inputs},[wasm,model]);
      }catch(e){fail(e);}
    };
  }
  const cache=new Map();
  function get(path){
    const url='https://api.chess.com/pub/player/'+path;
    const error=()=>Error('Archive unavailable. Check the username or paste a finished game.');
    if(typeof GM_xmlhttpRequest!=='function')return fetch(url,{credentials:'omit'}).then(r=>{if(!r.ok)throw error();return r.json();});
    return new Promise((resolve,reject)=>{
      const fail=()=>reject(error());
      GM_xmlhttpRequest({method:'GET',anonymous:true,url,timeout:16000,onerror:fail,ontimeout:fail,
        onload:r=>{try{if(r.status!==200)return fail();resolve(JSON.parse(r.responseText));}catch{fail();}}});
    });
  }
  async function cached(path){
    const old=cache.get(path);
    if(old&&Date.now()-old.when<90000)return old.value;
    const value=await get(path);
    if(cache.size>=18)cache.delete(cache.keys().next().value);
    cache.set(path,{value,when:Date.now()});
    return value;
  }
  function reset(){
    stop();clearHuman();
    games=[];owner='';
    $('#results').replaceChildren();$('#history').textContent='';
    $('select').hidden=$('#quick').hidden=$('#full').hidden=true;
    $('select').replaceChildren();
    $('section').scrollTop=0;
  }
  function selectGame(){
    const g=games[$('select').selectedIndex];
    if(!g)return;
    $('#results').replaceChildren();
    const color=g.white.username.toLowerCase()===owner?'w':'b';
    try{historyScan(owner,color,parse(g.pgn).tags,g.pgn);}
    catch(e){status(e.message);}
  }
  $('select').onchange=$('#quick').onclick=selectGame;
  $('#full').onclick=()=>analyze(games[$('select').selectedIndex].pgn);
  $('#paste').onclick=()=>{reset();analyze($('textarea').value.trim());};
  function watch(name){
    reset();
    if(!/^[\w-]{1,40}$/.test(name))return status('Enter a Chess.com username.');
    owner=name.toLowerCase();$('input').value=name;
    for(const btn of $('#people').children)btn.classList.toggle('active',btn.textContent.toLowerCase()===owner);
    const id=session;
    $('#stop').hidden=false;status('Finding completed games for '+name+'…');
    async function poll(){
      try{
        const {archives}=await cached(owner+'/games/archives');
        if(id!==session)return;
        let list=[];
        for(const path of archives.slice(-2).reverse()){
          const month=path.match(/\d{4}\/\d{2}$/)?.[0];
          if(!month)continue;
          const data=await cached(owner+'/games/'+month);
          if(id!==session)return;
          list.push(...data.games.filter(g=>g.rules==='chess'&&g.time_class!=='daily'&&g.end_time&&g.pgn));
          if(list.length>=30)break;
        }
        list.sort((a,b)=>b.end_time-a.end_time);
        if(!list.length)throw Error('No recent completed standard live games.');
        if(latest!==list[0].url){
          latest=list[0].url;games=list.slice(0,60);
          const menu=$('select');menu.replaceChildren();
          const current=location.pathname.match(/\/game\/live\/(\d+)/)?.[1];
          games.forEach((g,i)=>{
            const match=current&&g.url.endsWith('/'+current);
            menu.add(new Option((match?'This game · ':'')+new Date(g.end_time*1000).toLocaleDateString()+' · '+g.time_class+' · '+g.white.username+' vs '+g.black.username,i,false,!!match));
          });
          menu.hidden=$('#full').hidden=$('#quick').hidden=false;
          selectGame();
        }
      }catch(e){if(id===session)status(e.message+' Retrying in 2 minutes.');}
      if(id===session)timer=setTimeout(poll,120000);
    }
    poll();
  }
  $('form').onsubmit=e=>{e.preventDefault();manual=true;watch($('input').value.trim());};
  function detect(){
    const path=location.pathname;
    const profile=path.match(/\/member\/([\w-]+)/i)?.[1];
    const match=/^\/(?:[a-z]{2}\/)?(?:game|play|live|analysis\/game)(?:\/|$)/.test(path);
    if(context!==path){
      context=path;personKey='';manual=false;reset();
      $('#people').replaceChildren();$('input').value='';
      $('#expand').hidden=!match;$('#expand').textContent='Expand';
      $('section').classList.toggle('match',match);
      $('#mode').textContent=match?'Archive only · No live moves read':'Completed games · Stockfish 10';
      status(match?'Waiting for player names. You can also enter one above.':'Enter a username for completed games.');
      if(profile||match)$('#launch').click();else $('#close').click();
      if(profile)watch(profile);
    }
    if(!match||manual)return;
    const names=[];
    for(const zone of ['#board-layout-player-top','.board-layout-player-top','[data-cy="player-top"]','#board-layout-player-bottom','.board-layout-player-bottom','[data-cy="player-bottom"]','.player-component','.player-tagline','.player-username','.user-username-component']){
      for(const el of document.querySelectorAll(zone)){
        if(!el.getClientRects().length)continue;
        const a=el.querySelector('a[href*="/member/"]')||el.closest('a[href*="/member/"]');
        const field=el.querySelector('[data-username],.user-username-component,.user-tagline-username,[data-cy="username"],.username')||el;
        const name=a?.pathname?.match(/\/member\/([\w-]+)/)?.[1]||field.dataset.username||field.textContent.trim();
        if(/^[\w-]{1,40}$/.test(name)&&!names.some(x=>x.toLowerCase()===name.toLowerCase()))names.push(name);
        if(names.length===2)break;
      }
      if(names.length===2)break;
    }
    if(!names.length||names.join('|')===personKey)return;
    personKey=names.join('|');
    $('#people').replaceChildren();
    for(const name of names){
      const btn=document.createElement('button');
      btn.textContent=name;btn.onclick=()=>watch(name);$('#people').append(btn);
    }
    if(!names.some(x=>x.toLowerCase()===owner))watch(names[0]);
    else for(const btn of $('#people').children)btn.classList.toggle('active',btn.textContent.toLowerCase()===owner);
  }
  detect();setInterval(detect,1200);
})();
