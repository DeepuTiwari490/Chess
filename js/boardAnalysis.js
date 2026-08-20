function loadBoardAnalysis() {
  var draft = window._boardEditorDraft || null;
  var content = document.querySelector('.content');
  if (!content) return;

  content.innerHTML = `
    <div class="game-screen-layout start-review-layout board-analysis-layout">
      <div class="center-board">
        <div class="board-timer-layout">
          <div class="board-timer-row review-timer-row" id="ba-capture-row-top">
            <div class="capture-strip" id="ba-captured-top"></div>
          </div>
          <div class="start-review-board-wrap">
            <div class="sr-eval-wrap">
              <div class="sr-eval-bar" id="ba-eval-bar">
                <div class="sr-eval-white" id="ba-eval-white"></div>
              </div>
            </div>
            <div class="start-review-board-host" id="ba-board-host">
              <div id="ba-board" style="width: 570px; margin: 0;"></div>
              <svg class="sr-best-arrow-svg" id="ba-best-arrow-svg" viewBox="0 0 570 570" preserveAspectRatio="none"></svg>
              <div class="game-result-overlay" id="ba-result-overlay" style="display:none;">
                <div class="game-result-card">
                  <div class="game-result-head">
                    <button class="game-result-close-btn" type="button" id="ba-result-close-btn">×</button>
                      <div class="game-result-trophy ba-result-trophy-left">🏆</div>
                      <div class="game-result-title" id="ba-result-title">White won</div>
                  </div>
                  <div class="game-result-body">
                    <button class="game-result-review-btn" type="button" id="ba-home-btn">Home</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="board-timer-row board-timer-row-bottom review-timer-row" id="ba-capture-row-bottom">
            <div class="capture-strip" id="ba-captured-bottom"></div>
          </div>
        </div>
      </div>

      <div class="game-meta-panel">
        <div class="move-panel-shell">
          <div class="move-panel-head">Chess Analysis</div>
          <div class="move-panel-box start-review-panel-box">
            <div class="move-list-body start-review-list" id="ba-move-list"></div>
            <div class="board-analysis-actions">
              <button class="review-ctrl-btn" id="ba-flip-btn" type="button" aria-label="Flip">
                <img class="review-ctrl-icon" src="button/flip.png" alt="Flip">
              </button>
              <button class="review-ctrl-btn" id="ba-undo-btn" type="button" aria-label="Undo">
                <img class="review-ctrl-icon" src="button/undo.png" alt="Undo">
              </button>
              <button class="review-ctrl-btn" id="ba-redo-btn" type="button" aria-label="Redo">
                <img class="review-ctrl-icon board-analysis-redo-icon" src="button/undo.png" alt="Redo">
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  function mapPieceToFen(pieceCode) {
    if (!pieceCode || pieceCode.length < 2) return '';
    var color = pieceCode[0] === 'b' ? 'b' : 'w';
    var piece = String(pieceCode[1] || 'P').toUpperCase();
    return color === 'w' ? piece : piece.toLowerCase();
  }

  function buildFenFromDraft(data) {
    var pos = (data && data.position && typeof data.position === 'object') ? data.position : {};
    var rows = [];
    for (var rank = 8; rank >= 1; rank--) {
      var empty = 0;
      var row = '';
      for (var f = 0; f < 8; f++) {
        var sq = 'abcdefgh'[f] + rank;
        var p = mapPieceToFen(pos[sq]);
        if (!p) {
          empty += 1;
          continue;
        }
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += p;
      }
      if (empty > 0) row += String(empty);
      rows.push(row || '8');
    }
    var side = data && data.turn === 'b' ? 'b' : 'w';
    var castling = '';
    if (data && data.castling) {
      if (data.castling.wK) castling += 'K';
      if (data.castling.wQ) castling += 'Q';
      if (data.castling.bK) castling += 'k';
      if (data.castling.bQ) castling += 'q';
    }
    if (!castling) castling = '-';
    return rows.join('/') + ' ' + side + ' ' + castling + ' - 0 1';
  }

  function pieceImgPath(colorCode, pieceCode) {
    var colorName = colorCode === 'w' ? 'white' : 'black';
    var nameMap = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
    var name = nameMap[String(pieceCode || 'p').toLowerCase()] || 'pawn';
    return 'chessboard/img/' + colorName + '/' + name + '.png';
  }

  function getCapturedPoints(list) {
    var piecePointMap = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    return (list || []).reduce(function(sum, pieceCode) {
      return sum + (piecePointMap[String(pieceCode || '').toLowerCase()] || 0);
    }, 0);
  }

  function renderCaptureStrip(containerEl, capturedList, capturedColor) {
    if (!containerEl) return;
    containerEl.innerHTML = '';
    var pieceOrder = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };
    var grouped = (capturedList || []).slice().sort(function(a, b) {
      return (pieceOrder[a] ?? 99) - (pieceOrder[b] ?? 99);
    });
    grouped.forEach(function(pieceCode, idx) {
      var img = document.createElement('img');
      img.className = 'capture-piece-img';
      if (idx > 0 && grouped[idx - 1] === pieceCode) img.classList.add('capture-piece-tight');
      img.src = pieceImgPath(capturedColor, pieceCode);
      img.alt = pieceCode;
      containerEl.appendChild(img);
    });
  }

  function preloadPieceAssets() {
    var colors = ['white', 'black'];
    var names = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];
    colors.forEach(function(color) {
      names.forEach(function(name) {
        var img = new Image();
        img.src = 'chessboard/img/' + color + '/' + name + '.png';
      });
    });
    ['button/white-flag.png', 'button/timer.png'].forEach(function(src) {
      var img = new Image();
      img.src = src;
    });
  }

  function pieceLabel(moveObj) {
    if (!moveObj) return '';
    var map = {
      w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' },
      b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }
    };
    var c = moveObj.color === 'b' ? 'b' : 'w';
    var p = String(moveObj.piece || 'p').toLowerCase();
    return map[c][p] || '';
  }

  function getClassDefs() {
    if (typeof getReviewClassDefs === 'function') return getReviewClassDefs();
    return [
      { key: 'brilliant', icon: '!!', color: '#2dd4bf', penalty: 0 },
      { key: 'great', icon: '!', color: '#7fb2e6', penalty: 3 },
      { key: 'best', icon: String.fromCodePoint(0x2605), color: '#8bcf44', penalty: 6 },
      { key: 'excellent', icon: String.fromCodePoint(0x1f44d) + '\uFE0E', color: '#8bc34a', penalty: 11 },
      { key: 'good', icon: String.fromCodePoint(0x2714), color: '#a1c870', penalty: 18 },
      { key: 'inaccuracy', icon: '?!', color: '#f2c230', penalty: 35 },
      { key: 'mistake', icon: '?', color: '#f4a659', penalty: 65 },
      { key: 'miss', icon: String.fromCodePoint(0x2716), color: '#f27b68', penalty: 105 },
      { key: 'blunder', icon: '??', color: '#f04f47', penalty: 170 }
    ];
  }

  function createEngineWorker() {
    if (typeof createReviewEngineWorker === 'function') {
      return createReviewEngineWorker().then(function(engine) {
        return {
          analyzeFen: function(fen, depth, multiPvCount) {
            var multi = Math.max(1, Number(multiPvCount) || 1);
            return engine.analyzeFen(fen, depth, multi).then(function(info) {
              return {
                best: String((info && info.bestMoveUci) || ''),
                cp: Number((info && info.bestCp) || 0),
                secondCp: Number((info && info.secondCp) || 0)
              };
            });
          },
          dispose: function() {
            if (engine && typeof engine.dispose === 'function') engine.dispose();
          }
        };
      });
    }
    return new Promise(function(resolve, reject) {
      var worker;
      try {
        worker = new Worker('Stockfish/stockfish.js');
      } catch (err) {
        reject(err);
        return;
      }

      function readLine(ev) {
        if (typeof ev.data === 'string') return ev.data;
        if (ev && ev.data && typeof ev.data.data === 'string') return ev.data.data;
        return String(ev.data || '');
      }

      function waitToken(token, timeoutMs) {
        return new Promise(function(done, fail) {
          var timer = setTimeout(function() {
            worker.removeEventListener('message', onMsg);
            fail(new Error('Engine timeout: ' + token));
          }, timeoutMs || 12000);
          function onMsg(ev) {
            var line = readLine(ev);
            if (line.indexOf(token) === -1) return;
            clearTimeout(timer);
            worker.removeEventListener('message', onMsg);
            done();
          }
          worker.addEventListener('message', onMsg);
        });
      }

      function parseEvalLine(line) {
        var mMate = line.match(/\bscore mate (-?\d+)\b/);
        if (mMate) {
          var mate = Number(mMate[1]);
          if (!Number.isFinite(mate)) return null;
          return mate > 0 ? 10000 : -10000;
        }
        var mCp = line.match(/\bscore cp (-?\d+)\b/);
        if (mCp) {
          var cp = Number(mCp[1]);
          return Number.isFinite(cp) ? cp : null;
        }
        return null;
      }

      function analyzeFen(fen, depth) {
        return new Promise(function(done) {
          var finished = false;
          var lastCp = 0;
          var lastPvMove = '';
          var timer = setTimeout(function() {
            if (finished) return;
            finished = true;
            worker.removeEventListener('message', onMsg);
            try { worker.postMessage('stop'); } catch (e) {}
            done({ best: '', cp: 0 });
          }, 4500);
          function onMsg(ev) {
            if (finished) return;
            var line = readLine(ev);
            if (line.indexOf('info ') === 0) {
              var cp = parseEvalLine(line);
              if (cp !== null) lastCp = cp;
              var pv = line.match(/\bpv ([a-h][1-8][a-h][1-8][qrbn]?)/);
              if (pv && pv[1]) lastPvMove = String(pv[1]).toLowerCase();
              return;
            }
            if (line.indexOf('bestmove') !== 0) return;
            var m = line.match(/^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)/);
            finished = true;
            clearTimeout(timer);
            worker.removeEventListener('message', onMsg);
            done({
              best: (m && m[1]) ? String(m[1]).toLowerCase() : (lastPvMove || ''),
              cp: lastCp
            });
          }
          worker.addEventListener('message', onMsg);
          worker.postMessage('position fen ' + fen);
          worker.postMessage('go depth ' + Math.max(8, Number(depth) || 12));
        });
      }

      worker.postMessage('uci');
      waitToken('uciok', 14000)
        .then(function() {
          worker.postMessage('isready');
          return waitToken('readyok', 14000);
        })
        .then(function() {
          resolve({
            analyzeFen: analyzeFen,
            dispose: function() {
              try { worker.postMessage('quit'); } catch (e) {}
              try { worker.terminate(); } catch (e2) {}
            }
          });
        })
        .catch(function(err) {
          try { worker.terminate(); } catch (e) {}
          reject(err);
        });
    });
  }

  function clearBestArrow() {
    var svg = document.getElementById('ba-best-arrow-svg');
    if (svg) svg.innerHTML = '';
  }

  function drawBestArrow(fromSq, toSq) {
    var svg = document.getElementById('ba-best-arrow-svg');
    var host = document.getElementById('ba-board-host');
    if (!svg || !host) return;
    var fromEl = document.querySelector('#ba-board .square-55d63[data-square="' + fromSq + '"]');
    var toEl = document.querySelector('#ba-board .square-55d63[data-square="' + toSq + '"]');
    if (!fromEl || !toEl) {
      clearBestArrow();
      return;
    }
    var hostRect = host.getBoundingClientRect();
    var fromRect = fromEl.getBoundingClientRect();
    var toRect = toEl.getBoundingClientRect();
    var x1 = (fromRect.left - hostRect.left) + (fromRect.width / 2);
    var y1 = (fromRect.top - hostRect.top) + (fromRect.height / 2);
    var x2 = (toRect.left - hostRect.left) + (toRect.width / 2);
    var y2 = (toRect.top - hostRect.top) + (toRect.height / 2);
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (!len || len < 8) {
      clearBestArrow();
      return;
    }
    var ux = dx / len;
    var uy = dy / len;
    var px = -uy;
    var py = ux;
    var sq = Math.max(8, Math.min(fromRect.width, toRect.width));
    var headLen = sq * 0.35;
    var shaftW = sq * 0.25;
    var headBaseW = sq * 0.5;
    var startInset = sq * 0.08;
    var sx = x1 + ux * startInset;
    var sy = y1 + uy * startInset;
    var bx = x2 - ux * headLen;
    var by = y2 - uy * headLen;
    var sLx = sx + px * (shaftW / 2);
    var sLy = sy + py * (shaftW / 2);
    var sRx = sx - px * (shaftW / 2);
    var sRy = sy - py * (shaftW / 2);
    var bLx = bx + px * (shaftW / 2);
    var bLy = by + py * (shaftW / 2);
    var bRx = bx - px * (shaftW / 2);
    var bRy = by - py * (shaftW / 2);
    var hLx = bx + px * (headBaseW / 2);
    var hLy = by + py * (headBaseW / 2);
    var hRx = bx - px * (headBaseW / 2);
    var hRy = by - py * (headBaseW / 2);
    var points = [sLx + ',' + sLy, bLx + ',' + bLy, hLx + ',' + hLy, x2 + ',' + y2, hRx + ',' + hRy, bRx + ',' + bRy, sRx + ',' + sRy].join(' ');
    svg.innerHTML = '<polygon points="' + points + '" fill="#9ec74a" opacity="0.85"></polygon>';
  }

  ensureReviewBoardAssets().then(function() {
    if (!window.Chess || !window.Chessboard) return;
    preloadPieceAssets();
    var pieceMap = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
    var initialFen = buildFenFromDraft(draft || {});
    var game;
    try {
      game = new Chess(initialFen);
    } catch (e) {
      game = new Chess();
    }
    var boardOrientation = (draft && draft.orientation === 'black') ? 'black' : 'white';
    var selectedSquare = null;
    var legalMoves = [];
    var redoStack = [];
    var pendingMove = null;
    var pendingMoveMeta = null;
    var bestArrowEngine = null;
    var classEngine = null;
    var bestArrowReqId = 0;
    var bestArrowBusy = false;
    var queuedArrowReqId = 0;
    var queuedArrowFen = '';
    var moveAnnotations = {};
    var MOVE_THRESHOLD_PX = 5;
    var holdMoveState = null;
    var allowImmediateDrag = false;
    var resultOverlayEl = document.getElementById('ba-result-overlay');
    var resultTitleEl = document.getElementById('ba-result-title');
    var resultCloseBtnEl = document.getElementById('ba-result-close-btn');
    var homeBtnEl = document.getElementById('ba-home-btn');
    var capturedTopEl = document.getElementById('ba-captured-top');
    var capturedBottomEl = document.getElementById('ba-captured-bottom');
    var CHECK_PULSE_DELAY_MS = 100;
    var GAME_END_POPUP_DELAY_MS = 1120;
    var checkPulseDelayId = null;
    var checkPulseTimeoutId = null;
    var resultPopupDelayId = null;
    var lastStateSoundKey = '';
    var SOUND_SRC = {
      move_piece: 'sound/move_piece.mp3',
      capture: 'sound/capture.mp3',
      castle: 'sound/castle.mp3',
      check: 'sound/check.mp3',
      checkmate: 'sound/checkmate.mp3',
      illegal: 'sound/illegal.mp3',
      promote: 'sound/promote.mp3',
      stalemate: 'sound/stalemate.mp3',
      game_over: 'sound/game_over.mp3',
      start_game: 'sound/start_game.mp3'
    };
    var SOUND_POOL = {};

    function preloadAnalysisSounds() {
      if (window.ChessSfx && typeof window.ChessSfx.init === 'function') {
        window.ChessSfx.init(SOUND_SRC);
      }
      Object.keys(SOUND_SRC).forEach(function(key) {
        if (SOUND_POOL[key]) return;
        var a = new Audio(SOUND_SRC[key]);
        a.preload = 'auto';
        SOUND_POOL[key] = a;
      });
    }

    function playAnalysisSound(key) {
      if (window.ChessSfx && typeof window.ChessSfx.play === 'function') {
        if (window.ChessSfx.play(key)) return;
      }
      var src = SOUND_SRC[key];
      if (!src) return;
      try {
        var base = SOUND_POOL[key] || new Audio(src);
        SOUND_POOL[key] = base;
        base.pause();
        base.currentTime = 0;
        base.play().catch(function() {});
      } catch (e) {}
    }

    function playAnalysisMoveSound(moveObj) {
      if (!moveObj) return;
      var mateNow =
        (typeof game.isCheckmate === 'function' && game.isCheckmate()) ||
        (typeof game.in_checkmate === 'function' && game.in_checkmate());
      if (mateNow) {
        playAnalysisSound('checkmate');
        lastStateSoundKey = 'mate';
        return;
      }
      var checkNow =
        (typeof game.isCheck === 'function' && game.isCheck()) ||
        (typeof game.in_check === 'function' && game.in_check());
      if (checkNow) {
        playAnalysisSound('check');
        lastStateSoundKey = 'check';
        return;
      }
      var flags = String(moveObj.flags || '');
      var san = String(moveObj.san || '');
      if (moveObj.promotion) playAnalysisSound('promote');
      else if (flags.indexOf('k') !== -1 || flags.indexOf('q') !== -1 || san.indexOf('O-O') !== -1) playAnalysisSound('castle');
      else if (moveObj.captured || flags.indexOf('c') !== -1 || flags.indexOf('e') !== -1) playAnalysisSound('capture');
      else playAnalysisSound('move_piece');
    }

    function playAnalysisHistoryMoveSound(moveObj) {
      if (!moveObj) return;
      var san = String(moveObj.san || '');
      if (san.indexOf('#') !== -1) {
        playAnalysisSound('checkmate');
        return;
      }
      if (san.indexOf('+') !== -1) {
        playAnalysisSound('check');
        return;
      }
      if (moveObj.promotion) playAnalysisSound('promote');
      else if (san.indexOf('O-O') !== -1) playAnalysisSound('castle');
      else if (moveObj.captured || san.indexOf('x') !== -1) playAnalysisSound('capture');
      else playAnalysisSound('move_piece');
    }

    preloadAnalysisSounds();
    playAnalysisSound('start_game');

    function clearHover() {
      document.querySelectorAll('#ba-board .square-55d63.hover-piece').forEach(function(s) { s.classList.remove('hover-piece'); });
    }

    function clearMoveHighlights() {
      document.querySelectorAll('#ba-board .square-55d63.move-highlight').forEach(function(s) { s.classList.remove('move-highlight'); });
    }

    function setMoveHighlights(fromSq, toSq) {
      clearMoveHighlights();
      var fromEl = document.querySelector('#ba-board .square-55d63[data-square="' + fromSq + '"]');
      var toEl = document.querySelector('#ba-board .square-55d63[data-square="' + toSq + '"]');
      if (fromEl) fromEl.classList.add('move-highlight');
      if (toEl) toEl.classList.add('move-highlight');
    }

    function clearLegalMoves() {
      legalMoves = [];
      document.querySelectorAll('#ba-board .legal-move-dot').forEach(function(dot) { dot.remove(); });
      document.querySelectorAll('#ba-board .legal-move-circle').forEach(function(circle) { circle.remove(); });
      document.querySelectorAll('#ba-board .square-55d63.selected').forEach(function(sq) { sq.classList.remove('selected'); });
    }

    function showLegalMoves(fromSquare) {
      clearLegalMoves();
      var pieceObj = game.get(fromSquare);
      if (!pieceObj || pieceObj.color !== game.turn()) return;
      legalMoves = game.moves({ square: fromSquare, verbose: true }) || [];
      var srcEl = document.querySelector('#ba-board .square-55d63[data-square="' + fromSquare + '"]');
      if (srcEl) srcEl.classList.add('selected');
      legalMoves.forEach(function(move) {
        var sqEl = document.querySelector('#ba-board .square-55d63[data-square="' + move.to + '"]');
        if (!sqEl) return;
        var occupied = !!sqEl.querySelector('[data-piece]');
        if (occupied) {
          var circle = document.createElement('div');
          circle.className = 'legal-move-circle';
          sqEl.appendChild(circle);
        } else {
          var dot = document.createElement('div');
          dot.className = 'legal-move-dot';
          sqEl.appendChild(dot);
        }
      });
    }

    function applyBoardEdgeClasses(badge, square) {
      if (!badge || !square || square.length !== 2) return;
      var file = square[0];
      var rank = square[1];
      var ori = board && typeof board.orientation === 'function' ? board.orientation() : boardOrientation;
      var topRank = ori === 'black' ? '1' : '8';
      var bottomRank = topRank === '8' ? '1' : '8';
      var leftFile = ori === 'black' ? 'h' : 'a';
      var rightFile = leftFile === 'a' ? 'h' : 'a';
      if (rank === topRank) badge.classList.add('ba-badge-top');
      if (rank === bottomRank) badge.classList.add('ba-badge-bottom');
      if (file === leftFile) badge.classList.add('ba-badge-left');
      if (file === rightFile) badge.classList.add('ba-badge-right');
    }

    function clearBoardBadges() {
      document.querySelectorAll('#ba-board .ba-board-badge-host').forEach(function(el) { el.classList.remove('ba-board-badge-host'); });
      document.querySelectorAll('#ba-board .ba-board-badge').forEach(function(el) { el.remove(); });
    }

    function clearCheckAlertVisual() {
      if (checkPulseDelayId) {
        clearTimeout(checkPulseDelayId);
        checkPulseDelayId = null;
      }
      if (checkPulseTimeoutId) {
        clearTimeout(checkPulseTimeoutId);
        checkPulseTimeoutId = null;
      }
      document.querySelectorAll('#ba-board .square-55d63.king-check-alert').forEach(function(el) {
        el.classList.remove('king-check-alert');
      });
      document.querySelectorAll('#ba-board .piece-417db.king-check-piece-alert, #ba-board [data-piece].king-check-piece-alert').forEach(function(el) {
        el.classList.remove('king-check-piece-alert');
      });
    }

    function clearGameEndDecor() {
      document.querySelectorAll('#ba-board .square-55d63.game-end-win-square, #ba-board .square-55d63.game-end-lose-square, #ba-board .square-55d63.game-end-draw-square').forEach(function(el) {
        el.classList.remove('game-end-win-square', 'game-end-lose-square', 'game-end-draw-square');
      });
      document.querySelectorAll('#ba-board .piece-417db.game-end-win-piece, #ba-board [data-piece].game-end-win-piece, #ba-board .piece-417db.game-end-lose-piece, #ba-board [data-piece].game-end-lose-piece, #ba-board .piece-417db.game-end-draw-piece, #ba-board [data-piece].game-end-draw-piece').forEach(function(el) {
        el.classList.remove('game-end-win-piece', 'game-end-lose-piece', 'game-end-draw-piece');
      });
      document.querySelectorAll('#ba-board .square-55d63.board-end-emoji-host').forEach(function(el) {
        el.classList.remove('board-end-emoji-host');
      });
      document.querySelectorAll('#ba-board .board-end-emoji').forEach(function(el) {
        el.remove();
      });
      clearBoardBadges();
    }

    function crownSvgMarkup() {
      return '<svg width="220" height="160" viewBox="0 0 220 160" xmlns="http://www.w3.org/2000/svg"><path d="M20 60 L20 20 L60 60 L110 10 L150 60 L190 20 L190 60 L190 120 Q110 150 20 120 Z" fill="white"/></svg>';
    }

    function emojiForLoseReason(reasonText, loserColorCode) {
      var reason = String(reasonText || '').toLowerCase();
      if (reason.indexOf('resign') !== -1) {
        return { kind: 'img', src: 'button/white-flag.png', alt: 'Resigned', imgClass: 'board-end-badge-img-flag' };
      }
      if (reason.indexOf('time') !== -1) {
        return { kind: 'img', src: 'button/timer.png', alt: 'Time out', imgClass: 'board-end-badge-img-timer' };
      }
      return {
        kind: 'img',
        src: 'chessboard/img/' + (loserColorCode === 'w' ? 'white' : 'black') + '/king.png',
        alt: 'Checkmated',
        imgClass: 'board-end-badge-img-king board-end-badge-img-rotate-left'
      };
    }

    function findKingSquare(colorCode) {
      if (!game || typeof game.board !== 'function') return null;
      var rows = game.board();
      if (!Array.isArray(rows)) return null;
      for (var r = 0; r < rows.length; r++) {
        for (var c = 0; c < rows[r].length; c++) {
          var p = rows[r][c];
          if (!p || p.type !== 'k' || p.color !== colorCode) continue;
          return String.fromCharCode(97 + c) + String(8 - r);
        }
      }
      return null;
    }

    function addBoardEndEmoji(square, payload, className) {
      if (!payload || !square) return;
      var sqEl = document.querySelector('#ba-board .square-55d63[data-square="' + square + '"]');
      if (!sqEl) return;
      sqEl.classList.add('board-end-emoji-host');
      var badge = document.createElement('span');
      badge.className = 'board-end-emoji ' + (className || '');
      if (square.length === 2) {
        var ori = board && typeof board.orientation === 'function' ? board.orientation() : boardOrientation;
        var topRank = ori === 'black' ? '1' : '8';
        var rightFile = ori === 'black' ? 'a' : 'h';
        if (square[1] === topRank) badge.classList.add('board-end-emoji-top-rank');
        if (square[0] === rightFile) badge.classList.add('board-end-emoji-h-file');
      }
      if (payload.kind === 'svg') {
        badge.innerHTML = payload.markup || '';
      } else if (payload.kind === 'img' && payload.src) {
        var img = document.createElement('img');
        img.src = payload.src;
        img.alt = payload.alt || '';
        img.className = 'board-end-badge-img ' + (payload.imgClass || '');
        if ((payload.imgClass || '').indexOf('board-end-badge-img-flag') !== -1) badge.classList.add('board-end-emoji-flag');
        badge.appendChild(img);
      } else if (payload.text) {
        badge.textContent = payload.text;
      }
      sqEl.appendChild(badge);
    }

    function applyGameEndDecor(winnerColorText, reasonText) {
      clearGameEndDecor();
      var winnerCode = String(winnerColorText || '').toLowerCase() === 'black' ? 'b' : 'w';
      var loserCode = winnerCode === 'w' ? 'b' : 'w';
      var winnerKingSq = findKingSquare(winnerCode);
      var loserKingSq = findKingSquare(loserCode);
      if (winnerKingSq) {
        var wSq = document.querySelector('#ba-board .square-55d63[data-square="' + winnerKingSq + '"]');
        if (wSq) {
          wSq.classList.add('game-end-win-square');
          var wPiece = wSq.querySelector('.piece-417db, [data-piece]');
          if (wPiece) wPiece.classList.add('game-end-win-piece');
        }
        addBoardEndEmoji(winnerKingSq, { kind: 'svg', markup: crownSvgMarkup() }, 'board-end-emoji-win');
      }
      if (loserKingSq) {
        var lSq = document.querySelector('#ba-board .square-55d63[data-square="' + loserKingSq + '"]');
        if (lSq) {
          lSq.classList.add('game-end-lose-square');
          var lPiece = lSq.querySelector('.piece-417db, [data-piece]');
          if (lPiece) lPiece.classList.add('game-end-lose-piece');
        }
        addBoardEndEmoji(loserKingSq, emojiForLoseReason(reasonText, loserCode), 'board-end-emoji-lose');
      }
    }

    function applyGameDrawDecor() {
      clearGameEndDecor();
      ['w', 'b'].forEach(function(colorCode) {
        var kingSq = findKingSquare(colorCode);
        if (!kingSq) return;
        var sq = document.querySelector('#ba-board .square-55d63[data-square="' + kingSq + '"]');
        if (sq) {
          sq.classList.add('game-end-draw-square');
          var piece = sq.querySelector('.piece-417db, [data-piece]');
          if (piece) piece.classList.add('game-end-draw-piece');
        }
        addBoardEndEmoji(kingSq, { text: '½' }, 'board-end-emoji-draw');
      });
    }

    function triggerCheckAlert() {
      clearCheckAlertVisual();
      var inCheck =
        (typeof game.isCheck === 'function' && game.isCheck()) ||
        (typeof game.in_check === 'function' && game.in_check());
      if (!inCheck) return;
      var checkedColor = typeof game.turn === 'function' ? game.turn() : 'w';
      var kingSquare = findKingSquare(checkedColor);
      if (!kingSquare) return;
      var sqEl = document.querySelector('#ba-board .square-55d63[data-square="' + kingSquare + '"]');
      if (!sqEl) return;
      sqEl.classList.add('king-check-alert');
      var kingPieceEl = sqEl.querySelector('.piece-417db, [data-piece]');
      if (kingPieceEl) kingPieceEl.classList.add('king-check-piece-alert');
      checkPulseTimeoutId = setTimeout(function() {
        checkPulseTimeoutId = null;
        clearCheckAlertVisual();
      }, 300);
    }

    function scheduleCheckAlert() {
      if (checkPulseDelayId) clearTimeout(checkPulseDelayId);
      checkPulseDelayId = setTimeout(function() {
        checkPulseDelayId = null;
        requestAnimationFrame(triggerCheckAlert);
      }, CHECK_PULSE_DELAY_MS);
    }

    function closeResultOverlay() {
      if (resultPopupDelayId) {
        clearTimeout(resultPopupDelayId);
        resultPopupDelayId = null;
      }
      if (resultOverlayEl) resultOverlayEl.style.display = 'none';
      updateActionButtonsState();
      requestBestArrow();
    }

    function showResultOverlay(title) {
      if (resultTitleEl) resultTitleEl.textContent = title || 'White won';
      if (resultOverlayEl) resultOverlayEl.style.display = '';
      updateActionButtonsState();
    }

    function showResultOverlayDelayed(title, delayMs) {
      if (resultPopupDelayId) clearTimeout(resultPopupDelayId);
      resultPopupDelayId = setTimeout(function() {
        resultPopupDelayId = null;
        showResultOverlay(title);
      }, Math.max(0, Number(delayMs) || 0));
    }

    function evaluateGameState() {
      clearCheckAlertVisual();
      var isMate =
        (typeof game.isCheckmate === 'function' && game.isCheckmate()) ||
        (typeof game.in_checkmate === 'function' && game.in_checkmate());
      if (isMate) {
        var winner = (typeof game.turn === 'function' && game.turn() === 'w') ? 'Black' : 'White';
        var defs = getClassDefs();
        var bestClass = defs.find(function(d) { return d.key === 'best'; }) || defs[2] || defs[4];
        var lastPly = game.history().length;
        if (lastPly > 0) moveAnnotations[lastPly] = bestClass;
        applyGameEndDecor(winner, 'by checkmate');
        var playedMoves = game.history({ verbose: true });
        var lastMove = playedMoves[playedMoves.length - 1] || null;
        renderMoveList();
        if (lastMove) setLatestBoardBadge(lastMove, moveAnnotations[playedMoves.length] || bestClass);
        setEvalBarGameEnd(winner);
        if (lastStateSoundKey !== 'mate') {
          playAnalysisSound('checkmate');
          lastStateSoundKey = 'mate';
        }
        showResultOverlayDelayed(winner + ' won', GAME_END_POPUP_DELAY_MS);
        return;
      }

      var isStalemate =
        (typeof game.isStalemate === 'function' && game.isStalemate()) ||
        (typeof game.in_stalemate === 'function' && game.in_stalemate());
      if (isStalemate) {
        applyGameDrawDecor();
        setEvalBar(0);
        if (lastStateSoundKey !== 'stalemate') {
          playAnalysisSound('stalemate');
          lastStateSoundKey = 'stalemate';
        }
        showResultOverlayDelayed('Stalemate', GAME_END_POPUP_DELAY_MS);
        return;
      }

      var isInsufficient =
        (typeof game.isInsufficientMaterial === 'function' && game.isInsufficientMaterial()) ||
        (typeof game.insufficient_material === 'function' && game.insufficient_material());
      if (isInsufficient) {
        applyGameDrawDecor();
        setEvalBar(0);
        if (lastStateSoundKey !== 'insufficient') {
          playAnalysisSound('stalemate');
          lastStateSoundKey = 'insufficient';
        }
        showResultOverlayDelayed('Draw', GAME_END_POPUP_DELAY_MS);
        return;
      }

      var inCheckNow =
        (typeof game.isCheck === 'function' && game.isCheck()) ||
        (typeof game.in_check === 'function' && game.in_check());
      if (inCheckNow) {
        if (lastStateSoundKey !== 'check') {
          playAnalysisSound('check');
          lastStateSoundKey = 'check';
        }
      } else {
        lastStateSoundKey = '';
      }
      closeResultOverlay();
      clearGameEndDecor();
      scheduleCheckAlert();
    }

    function setLatestBoardBadge(moveObj, annotation) {
      clearBoardBadges();
      if (!moveObj || !moveObj.to) return;
      var sqEl = document.querySelector('#ba-board .square-55d63[data-square="' + moveObj.to + '"]');
      if (!sqEl) return;
      var badge = document.createElement('span');
      var cls = annotation || getClassDefs()[4];
      badge.className = 'ba-board-badge ba-class-' + cls.key;
      badge.textContent = cls.icon;
      applyBoardEdgeClasses(badge, moveObj.to);
      sqEl.classList.add('ba-board-badge-host');
      sqEl.appendChild(badge);
    }

    function renderMoveList() {
      var list = document.getElementById('ba-move-list');
      if (!list) return;
      list.innerHTML = '';
      var moves = game.history({ verbose: true });
      for (var i = 0; i < moves.length; i += 2) {
        var whiteMove = moves[i];
        var blackMove = moves[i + 1];
        var row = document.createElement('div');
        row.className = 'start-review-row' + (((i / 2) % 2 === 0) ? ' row-dark' : ' row-light');
        var num = document.createElement('div');
        num.className = 'move-num';
        num.textContent = (Math.floor(i / 2) + 1) + '.';
        row.appendChild(num);

        function appendCell(moveObj, plyIdx) {
          var cell = document.createElement('div');
          cell.className = 'start-review-cell';
          if (!moveObj) return row.appendChild(cell);
          if (plyIdx === moves.length) cell.classList.add('latest');
          var ann = moveAnnotations[plyIdx] || getClassDefs()[4];
          var mark = document.createElement('span');
          mark.className = 'start-review-mark-icon ba-class-' + ann.key;
          mark.textContent = ann.icon;
          cell.appendChild(mark);
          var main = document.createElement('div');
          main.className = 'start-review-main';
          var icon = document.createElement('img');
          icon.className = 'start-review-piece';
          icon.src = pieceImgPath(moveObj.color, moveObj.piece);
          icon.alt = moveObj.piece;
          var txt = document.createElement('span');
          txt.className = 'start-review-text ba-text-' + ann.key;
          txt.textContent = moveObj.san || '';
          main.appendChild(icon);
          main.appendChild(txt);
          cell.appendChild(main);
          row.appendChild(cell);
        }

        appendCell(whiteMove, i + 1);
        appendCell(blackMove, i + 2);
        list.appendChild(row);
      }
      list.scrollTop = list.scrollHeight;
    }

    function requestBestArrow() {
      clearBestArrow();
      if (!bestArrowEngine || typeof bestArrowEngine.analyzeFen !== 'function') return;
      if (typeof game.isGameOver === 'function' && game.isGameOver()) return;

      queuedArrowReqId = ++bestArrowReqId;
      queuedArrowFen = game.fen();
      if (bestArrowBusy) return;
      bestArrowBusy = true;

      function runQueued() {
        var reqId = queuedArrowReqId;
        var fen = queuedArrowFen;
        bestArrowEngine.analyzeFen(fen, 12).then(function(res) {
          if (reqId === bestArrowReqId) {
            var uci = res && res.best ? String(res.best) : '';
            var cp = Number(res && res.cp);
            if (!Number.isFinite(cp)) cp = 0;
            var turn = typeof game.turn === 'function' ? game.turn() : 'w';
            var whiteCp = turn === 'w' ? cp : -cp;
            setEvalBar(whiteCp);
            if (uci && uci.length >= 4) drawBestArrow(uci.slice(0, 2), uci.slice(2, 4));
            else clearBestArrow();
          }
        }).catch(function() {
        }).finally(function() {
          if (reqId !== queuedArrowReqId) {
            runQueued();
            return;
          }
          bestArrowBusy = false;
        });
      }

      runQueued();
    }

    function setEvalBar(cp) {
      var whiteEl = document.getElementById('ba-eval-white');
      if (!whiteEl) return;
      var clamped = Math.max(-1200, Math.min(1200, Number(cp) || 0));
      var whitePct = 50 + (clamped / 24);
      whitePct = Math.max(4, Math.min(96, whitePct));
      whiteEl.style.height = whitePct + '%';
    }

    function setEvalBarGameEnd(winnerText) {
      var whiteEl = document.getElementById('ba-eval-white');
      if (!whiteEl) return;
      var winner = String(winnerText || '').toLowerCase();
      whiteEl.style.height = winner === 'white' ? '100%' : '0%';
    }

    function syncAfterMove(lastMove, annotation) {
      board.position(game.fen(), false);
      renderCapturedPieces();
      renderMoveList();
      clearLegalMoves();
      selectedSquare = null;
      if (lastMove && lastMove.from && lastMove.to) {
        setMoveHighlights(lastMove.from, lastMove.to);
        setLatestBoardBadge(lastMove, annotation || moveAnnotations[game.history().length] || getClassDefs()[4]);
      } else {
        clearMoveHighlights();
        clearBoardBadges();
      }
      requestAnimationFrame(requestBestArrow);
      evaluateGameState();
      updateActionButtonsState();
    }

    function getCapturedState() {
      var capturedByWhite = [];
      var capturedByBlack = [];
      var hist = game.history({ verbose: true }) || [];
      for (var i = 0; i < hist.length; i++) {
        var mv = hist[i];
        var cap = mv && mv.captured ? String(mv.captured).toLowerCase() : '';
        if (!cap) continue;
        if (mv.color === 'w') capturedByWhite.push(cap);
        else capturedByBlack.push(cap);
      }
      return { byWhite: capturedByWhite, byBlack: capturedByBlack };
    }

    function renderCapturedPieces() {
      var state = getCapturedState();
      var ori = board && typeof board.orientation === 'function' ? board.orientation() : boardOrientation;
      var topColor = ori === 'black' ? 'w' : 'b';
      var bottomColor = topColor === 'w' ? 'b' : 'w';
      var topCapturedBy = topColor === 'w' ? state.byWhite : state.byBlack;
      var bottomCapturedBy = bottomColor === 'w' ? state.byWhite : state.byBlack;
      var topCapturedColor = topColor === 'w' ? 'b' : 'w';
      var bottomCapturedColor = bottomColor === 'w' ? 'b' : 'w';

      renderCaptureStrip(capturedTopEl, topCapturedBy, topCapturedColor);
      renderCaptureStrip(capturedBottomEl, bottomCapturedBy, bottomCapturedColor);

      var whiteGain = getCapturedPoints(state.byWhite);
      var blackGain = getCapturedPoints(state.byBlack);
      var diff = whiteGain - blackGain;

      if (capturedTopEl) {
        capturedTopEl.classList.remove('has-lead');
        capturedTopEl.removeAttribute('data-lead');
      }
      if (capturedBottomEl) {
        capturedBottomEl.classList.remove('has-lead');
        capturedBottomEl.removeAttribute('data-lead');
      }

      var whiteLeadEl = topColor === 'w' ? capturedTopEl : capturedBottomEl;
      var blackLeadEl = topColor === 'b' ? capturedTopEl : capturedBottomEl;
      if (diff > 0 && whiteLeadEl) {
        whiteLeadEl.classList.add('has-lead');
        whiteLeadEl.setAttribute('data-lead', '+' + diff);
      } else if (diff < 0 && blackLeadEl) {
        blackLeadEl.classList.add('has-lead');
        blackLeadEl.setAttribute('data-lead', '+' + Math.abs(diff));
      }
    }

    function annotateLatestMove(meta) {
      if (!classEngine || typeof classEngine.analyzeFen !== 'function' || !meta) return;
      var ply = game.history().length;
      if (ply <= 0) return;
      var mover = meta.mover === 'b' ? 'b' : 'w';
      classEngine.analyzeFen(meta.fenAfter, 14, 1).then(function(afterRes) {
        if (game.history().length < ply) return;
        var cpAfter = Number(afterRes && afterRes.cp);
        if (!Number.isFinite(cpAfter)) cpAfter = 0;
        var cpBefore = Number(meta.cpBefore);
        if (!Number.isFinite(cpBefore)) cpBefore = 0;
        var bestEval = -cpBefore;
        var playedEval = -cpAfter;
        var classKey = (typeof classifyMove === 'function')
          ? classifyMove(bestEval, playedEval, {
              delta: Math.abs(bestEval - playedEval),
              secondEval: Number(meta.secondEval),
              materialDrop: Number(meta.materialDrop) || 0,
              bestMoveUci: String(meta.bestUci || ''),
              playedMoveUci: String(meta.uci || ''),
              san: String(meta.san || ''),
              captured: !!meta.captured
            })
          : 'good';
        var defs = getClassDefs();
        var cls = defs.find(function(d) { return d.key === classKey; }) || defs[4];
        moveAnnotations[ply] = cls;
        renderMoveList();
        var last = game.history({ verbose: true }).slice(-1)[0];
        if (last) setLatestBoardBadge(last, cls);
      }).catch(function() {});
    }

    function doMove(fromSq, toSq) {
      var fenBefore = game.fen();
      var mover = game.turn();
      var beforeMaterial = (typeof getSideMaterial === 'function') ? getSideMaterial(game, mover) : 0;
      var moveUci = String(fromSq + toSq).toLowerCase();
      var moveObj = game.move({ from: fromSq, to: toSq, promotion: 'q' });
      if (!moveObj) return false;
      playAnalysisMoveSound(moveObj);
      var afterMaterial = (typeof getSideMaterial === 'function') ? getSideMaterial(game, mover) : beforeMaterial;
      redoStack = [];
      var ply = game.history().length;
      moveAnnotations[ply] = getClassDefs()[4];
      syncAfterMove(moveObj, moveAnnotations[ply]);
      if (classEngine && typeof classEngine.analyzeFen === 'function') {
        classEngine.analyzeFen(fenBefore, 14, 2).then(function(beforeRes) {
          annotateLatestMove({
            fenAfter: game.fen(),
            mover: mover,
            uci: moveUci,
            bestUci: beforeRes && beforeRes.best ? String(beforeRes.best).toLowerCase() : '',
            secondEval: Number(beforeRes && beforeRes.secondCp),
            cpBefore: Number(beforeRes && beforeRes.cp),
            san: moveObj.san || '',
            captured: !!moveObj.captured,
            materialDrop: Math.max(0, beforeMaterial - afterMaterial)
          });
        }).catch(function() {});
      }
      return true;
    }

    var board = Chessboard('ba-board', {
      draggable: true,
      position: game.fen(),
      orientation: boardOrientation,
      pieceTheme: function(piece) {
        if (!piece) return '';
        var color = piece[0] === 'w' ? 'white' : 'black';
        var name = pieceMap[piece[1]] || piece[1].toLowerCase();
        return 'chessboard/img/' + color + '/' + name + '.png';
      },
      onDragStart: function(source, piece) {
        if (!piece || piece[0] !== game.turn()) return false;
        selectedSquare = source;
        showLegalMoves(source);
        document.body.classList.add('ba-dragging');
        requestAnimationFrame(function() {
          var draggedPiece = document.querySelector('body > .piece-417db');
          if (draggedPiece) draggedPiece.classList.add('piece-lifted');
        });
        return true;
      },
      onDragMove: function(newLocation) {
        clearHover();
        var sqEl = document.querySelector('#ba-board .square-55d63[data-square="' + newLocation + '"]');
        if (sqEl) sqEl.classList.add('hover-piece');
      },
      onDragEnd: function() {
        clearHover();
      },
      onDrop: function(source, target) {
        if (target === 'offboard') {
          playAnalysisSound('illegal');
          return 'snapback';
        }
        var legal = legalMoves.some(function(m) { return m.from === source && m.to === target; });
        if (!legal) {
          playAnalysisSound('illegal');
          return 'snapback';
        }
        var fenBefore = game.fen();
        var mover = game.turn();
        var beforeMaterial = (typeof getSideMaterial === 'function') ? getSideMaterial(game, mover) : 0;
        var mv = game.move({ from: source, to: target, promotion: 'q' });
        if (!mv) {
          playAnalysisSound('illegal');
          return 'snapback';
        }
        playAnalysisMoveSound(mv);
        var afterMaterial = (typeof getSideMaterial === 'function') ? getSideMaterial(game, mover) : beforeMaterial;
        pendingMove = mv;
        pendingMoveMeta = {
          fenBefore: fenBefore,
          mover: mover,
          uci: String(source + target).toLowerCase(),
          san: mv.san || '',
          captured: !!mv.captured,
          materialDrop: Math.max(0, beforeMaterial - afterMaterial)
        };
        moveAnnotations[game.history().length] = getClassDefs()[4];
        redoStack = [];
      },
      onSnapEnd: function() {
        var moveCopy = pendingMove ? Object.assign({}, pendingMove) : null;
        var metaCopySnap = pendingMoveMeta ? Object.assign({}, pendingMoveMeta) : null;
        syncAfterMove(moveCopy, moveAnnotations[game.history().length] || getClassDefs()[4]);
        document.querySelectorAll('.piece-417db.piece-lifted').forEach(function(p) { p.classList.remove('piece-lifted'); });
        document.body.classList.remove('ba-dragging');
        if (moveCopy && metaCopySnap && classEngine && typeof classEngine.analyzeFen === 'function') {
          var fenAfter = game.fen();
          classEngine.analyzeFen(metaCopySnap.fenBefore, 14, 2).then(function(beforeRes) {
            annotateLatestMove({
              fenAfter: fenAfter,
              mover: metaCopySnap.mover,
              uci: metaCopySnap.uci,
              bestUci: beforeRes && beforeRes.best ? String(beforeRes.best).toLowerCase() : '',
              secondEval: Number(beforeRes && beforeRes.secondCp),
              cpBefore: Number(beforeRes && beforeRes.cp),
              san: metaCopySnap.san || '',
              captured: !!metaCopySnap.captured,
              materialDrop: Number(metaCopySnap.materialDrop) || 0
            });
          }).catch(function() {});
        }
        pendingMove = null;
        pendingMoveMeta = null;
      }
    });

    var boardEl = document.getElementById('ba-board');
    if (boardEl) {
      boardEl.addEventListener('mousedown', function(e) {
        if (allowImmediateDrag) {
          allowImmediateDrag = false;
          return;
        }
        var sq = e.target.closest('.square-55d63');
        if (!sq) return;
        var square = sq.getAttribute('data-square');
        if (!square) return;
        var pieceObj = game.get(square);
        if (!pieceObj || pieceObj.color !== game.turn()) return;
        document.querySelectorAll('#ba-board .square-55d63.holding').forEach(function(s) { s.classList.remove('holding'); });
        sq.classList.add('holding');
        e.preventDefault();
        e.stopPropagation();
        var startX = e.pageX;
        var startY = e.pageY;
        function clearTrack() {
          if (!holdMoveState) return;
          window.removeEventListener('mousemove', holdMoveState.onMove);
          window.removeEventListener('mouseup', holdMoveState.onUp);
          holdMoveState = null;
          sq.classList.remove('holding');
        }
        holdMoveState = {
          onMove: function(ev) {
            if (!holdMoveState) return;
            var dx = ev.pageX - startX;
            var dy = ev.pageY - startY;
            if (dx * dx + dy * dy < MOVE_THRESHOLD_PX * MOVE_THRESHOLD_PX) return;
            clearTrack();
            allowImmediateDrag = true;
            var dragEvt = new MouseEvent('mousedown', {
              bubbles: true,
              cancelable: true,
              view: window,
              clientX: ev.clientX,
              clientY: ev.clientY,
              button: 0,
              buttons: 1
            });
            sq.dispatchEvent(dragEvt);
          },
          onUp: function() {
            clearTrack();
          },
          squareEl: sq
        };
        window.addEventListener('mousemove', holdMoveState.onMove);
        window.addEventListener('mouseup', holdMoveState.onUp);
      }, true);
      boardEl.addEventListener('click', function(e) {
        var sq = e.target.closest('.square-55d63');
        if (!sq) return;
        var square = sq.getAttribute('data-square');
        if (!square) return;
        if (selectedSquare === square) {
          selectedSquare = null;
          clearLegalMoves();
          clearHover();
          return;
        }
        if (selectedSquare && doMove(selectedSquare, square)) return;
        if (selectedSquare) playAnalysisSound('illegal');
        var pieceObj = game.get(square);
        if (pieceObj && pieceObj.color === game.turn()) {
          selectedSquare = square;
          showLegalMoves(square);
        } else {
          selectedSquare = null;
          clearLegalMoves();
          clearHover();
        }
      });
      boardEl.addEventListener('mouseover', function(e) {
        var sq = e.target.closest('.square-55d63');
        if (!sq) return;
        clearHover();
        var hasPiece = !!sq.querySelector('[data-piece]');
        if (!hasPiece) return;
        sq.classList.add('hover-piece');
      });
      boardEl.addEventListener('mouseleave', clearHover);
    }

    var flipBtn = document.getElementById('ba-flip-btn');
    var undoBtn = document.getElementById('ba-undo-btn');
    var redoBtn = document.getElementById('ba-redo-btn');

    function updateActionButtonsState() {
      var popupOpen = !!(resultOverlayEl && resultOverlayEl.style.display !== 'none');
      if (flipBtn) flipBtn.disabled = popupOpen;
      if (undoBtn) undoBtn.disabled = popupOpen || game.history().length === 0;
      if (redoBtn) redoBtn.disabled = popupOpen || redoStack.length === 0;
    }

    if (flipBtn) {
      flipBtn.addEventListener('click', function() {
        if (board && typeof board.flip === 'function') board.flip();
        renderCapturedPieces();
        var last = game.history({ verbose: true });
        setLatestBoardBadge(last[last.length - 1] || null);
        clearGameEndDecor();
        evaluateGameState();
        requestBestArrow();
      });
    }
    if (undoBtn) {
      undoBtn.addEventListener('click', function() {
        var currPly = game.history().length;
        var mv = game.undo();
        if (!mv) return;
        var nowLast = game.history({ verbose: true }).slice(-1)[0] || null;
        if (nowLast) playAnalysisHistoryMoveSound(nowLast);
        delete moveAnnotations[currPly];
        redoStack.push({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
        syncAfterMove(nowLast);
        requestAnimationFrame(requestBestArrow);
      });
    }
    if (redoBtn) {
      redoBtn.addEventListener('click', function() {
        if (!redoStack.length) return;
        var next = redoStack.pop();
        var fenBefore = game.fen();
        var mover = game.turn();
        var beforeMaterial = (typeof getSideMaterial === 'function') ? getSideMaterial(game, mover) : 0;
        var mv = game.move(next);
        if (!mv) return;
        var afterMaterial = (typeof getSideMaterial === 'function') ? getSideMaterial(game, mover) : beforeMaterial;
        var ply = game.history().length;
        moveAnnotations[ply] = getClassDefs()[4];
        playAnalysisHistoryMoveSound(mv);
        syncAfterMove(mv, moveAnnotations[ply]);
        requestAnimationFrame(requestBestArrow);
        if (classEngine && typeof classEngine.analyzeFen === 'function') {
          var fenAfter = game.fen();
          classEngine.analyzeFen(fenBefore, 14, 2).then(function(beforeRes) {
            annotateLatestMove({
              fenAfter: fenAfter,
              mover: mover,
              uci: String(next.from + next.to).toLowerCase(),
              bestUci: beforeRes && beforeRes.best ? String(beforeRes.best).toLowerCase() : '',
              secondEval: Number(beforeRes && beforeRes.secondCp),
              cpBefore: Number(beforeRes && beforeRes.cp),
              san: mv.san || '',
              captured: !!mv.captured,
              materialDrop: Math.max(0, beforeMaterial - afterMaterial)
            });
          }).catch(function() {});
        }
      });
    }

    if (resultCloseBtnEl) resultCloseBtnEl.addEventListener('click', closeResultOverlay);
    if (homeBtnEl) homeBtnEl.addEventListener('click', function() {
      if (typeof loadHome === 'function') loadHome();
    });

    createEngineWorker().then(function(engine) {
      bestArrowEngine = engine;
      requestBestArrow();
    }).catch(function() {
      bestArrowEngine = null;
      clearBestArrow();
    });

    createEngineWorker().then(function(engine) {
      classEngine = engine;
    }).catch(function() {
      classEngine = null;
    });

    renderMoveList();
    renderCapturedPieces();
    requestBestArrow();
    evaluateGameState();
    updateActionButtonsState();
  }).catch(function(err) {
    console.error('Failed to load board analysis', err);
  });
}
