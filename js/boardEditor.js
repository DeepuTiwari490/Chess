function loadBoardEditor() {
  var content = document.querySelector('.content');
  if (!content) return;

  content.innerHTML = `
    <div class="game-screen-layout board-editor-layout">
      <div class="center-board">
        <div class="board-timer-layout">
          <div class="board-overlay-host">
            <div id="editor-board" style="width: 570px; margin: 0;"></div>
          </div>
        </div>
      </div>

      <div class="play-panel-wrap board-editor-panel-wrap">
        <div class="play-panel-shell board-editor-panel-shell">
          <div class="play-panel-head">
            <h1 class="play-panel-title">Board Editor</h1>
          </div>
          <div class="play-panel-box board-editor-panel-box">
            <div class="board-editor-action-row">
              <button class="game-result-small-btn board-editor-action-btn" id="be-reset-btn" type="button">
                <img class="board-editor-tool-icon board-editor-tool-icon-reset" src="button/reset.png" alt="Reset">
                <span>Reset</span>
              </button>
              <button class="game-result-small-btn board-editor-action-btn" id="be-clear-btn" type="button">
                <span class="be-trash-emoji" aria-hidden="true">
                  <svg width="180" height="130" viewBox="0 0 120 130" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <mask id="be-cut-top-clear">
                        <rect width="120" height="130" fill="white"/>
                        <rect x="47" y="64" width="6" height="42" rx="2" fill="black"/>
                        <rect x="57" y="64" width="6" height="42" rx="2" fill="black"/>
                        <rect x="67" y="64" width="6" height="42" rx="2" fill="black"/>
                      </mask>
                    </defs>
                    <rect x="48" y="18" width="24" height="8" rx="3" fill="white"/>
                    <rect x="34" y="28" width="52" height="12" rx="3" fill="white"/>
                    <path d="M38 46 L82 46 L78 110 Q78 114 73 114 L47 114 Q42 114 42 110 Z" fill="white" mask="url(#be-cut-top-clear)"/>
                  </svg>
                </span>
                <span>Clear</span>
              </button>
            </div>

            <div class="board-editor-cols-head">
              <span class="board-editor-col-label">to move</span>
              <span class="board-editor-col-label board-editor-col-label-right">castle</span>
            </div>

            <div class="board-editor-side-row">
              <button class="side-choice-btn board-editor-side-btn selected" type="button" data-turn="w" data-side="white" aria-label="White">
                <img class="side-choice-king" src="chessboard/img/white/king.png" alt="White king">
              </button>
              <div class="board-editor-castle-group">
                <label class="board-editor-castle-item">
                  <input type="checkbox" id="be-w-oo" checked>
                  <span>O-O</span>
                </label>
                <label class="board-editor-castle-item">
                  <input type="checkbox" id="be-w-ooo" checked>
                  <span>O-O-O</span>
                </label>
              </div>
            </div>

            <div class="board-editor-side-row">
              <button class="side-choice-btn board-editor-side-btn" type="button" data-turn="b" data-side="black" aria-label="Black">
                <img class="side-choice-king side-choice-king-black" src="chessboard/img/black/king.png" alt="Black king">
              </button>
              <div class="board-editor-castle-group">
                <label class="board-editor-castle-item">
                  <input type="checkbox" id="be-b-oo" checked>
                  <span>O-O</span>
                </label>
                <label class="board-editor-castle-item">
                  <input type="checkbox" id="be-b-ooo" checked>
                  <span>O-O-O</span>
                </label>
              </div>
            </div>

            <div class="board-editor-piece-tools">
              <div class="board-editor-piece-row">
                <button class="game-result-small-btn board-editor-tool-btn" id="be-tool-clear" type="button" aria-label="Clear tool">
                  <span class="be-trash-emoji" aria-hidden="true">
                    <svg width="180" height="130" viewBox="0 0 120 130" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <mask id="be-cut-tool-clear">
                          <rect width="120" height="130" fill="white"/>
                          <rect x="47" y="64" width="6" height="42" rx="2" fill="black"/>
                          <rect x="57" y="64" width="6" height="42" rx="2" fill="black"/>
                          <rect x="67" y="64" width="6" height="42" rx="2" fill="black"/>
                        </mask>
                      </defs>
                      <rect x="48" y="18" width="24" height="8" rx="3" fill="white"/>
                      <rect x="34" y="28" width="52" height="12" rx="3" fill="white"/>
                      <path d="M38 46 L82 46 L78 110 Q78 114 73 114 L47 114 Q42 114 42 110 Z" fill="white" mask="url(#be-cut-tool-clear)"/>
                    </svg>
                  </span>
                </button>
                <button class="board-editor-piece-btn" type="button" data-piece="wK" aria-label="White king"><img class="board-editor-piece-img" src="chessboard/img/white/king.png" alt="White king"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="wQ" aria-label="White queen"><img class="board-editor-piece-img" src="chessboard/img/white/queen.png" alt="White queen"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="wR" aria-label="White rook"><img class="board-editor-piece-img" src="chessboard/img/white/rook.png" alt="White rook"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="wN" aria-label="White knight"><img class="board-editor-piece-img" src="chessboard/img/white/knight.png" alt="White knight"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="wB" aria-label="White bishop"><img class="board-editor-piece-img" src="chessboard/img/white/bishop.png" alt="White bishop"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="wP" aria-label="White pawn"><img class="board-editor-piece-img" src="chessboard/img/white/pawn.png" alt="White pawn"></button>
              </div>

              <div class="board-editor-piece-row">
                <button class="game-result-small-btn board-editor-tool-btn" id="be-tool-flip" type="button" aria-label="Flip board">
                  <img class="board-editor-tool-icon" src="button/flip.png" alt="Flip">
                </button>
                <button class="board-editor-piece-btn" type="button" data-piece="bK" aria-label="Black king"><img class="board-editor-piece-img side-choice-king-black" src="chessboard/img/black/king.png" alt="Black king"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="bQ" aria-label="Black queen"><img class="board-editor-piece-img side-choice-king-black" src="chessboard/img/black/queen.png" alt="Black queen"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="bR" aria-label="Black rook"><img class="board-editor-piece-img side-choice-king-black" src="chessboard/img/black/rook.png" alt="Black rook"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="bN" aria-label="Black knight"><img class="board-editor-piece-img side-choice-king-black" src="chessboard/img/black/knight.png" alt="Black knight"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="bB" aria-label="Black bishop"><img class="board-editor-piece-img side-choice-king-black" src="chessboard/img/black/bishop.png" alt="Black bishop"></button>
                <button class="board-editor-piece-btn" type="button" data-piece="bP" aria-label="Black pawn"><img class="board-editor-piece-img side-choice-king-black" src="chessboard/img/black/pawn.png" alt="Black pawn"></button>
              </div>
            </div>

            <div class="board-editor-history-wrap">
              <div class="board-editor-history-row">
                <button class="board-editor-mini-btn" id="be-undo-btn" type="button" aria-label="Undo">
                  <img class="board-editor-mini-icon" src="button/undo.png" alt="Undo">
                </button>
                <button class="board-editor-mini-btn" id="be-redo-btn" type="button" aria-label="Redo">
                  <img class="board-editor-mini-icon board-editor-mini-icon-redo" src="button/undo.png" alt="Redo">
                </button>
              </div>
            </div>

            <div class="board-editor-footer-actions">
              <button class="game-result-small-btn" id="be-cancel-btn" type="button">Cancel</button>
              <button class="game-result-review-btn board-editor-done-btn" id="be-done-btn" type="button">Done</button>
            </div>
          </div>
        </div>
      </div>
      <div class="game-result-overlay board-editor-dialog-overlay" id="be-dialog-overlay" style="display:none;">
        <div class="game-result-card board-editor-dialog-card">
          <div class="game-result-head">
            <button class="game-result-close-btn" type="button" id="be-dialog-close-btn">X</button>
            <div class="game-result-title board-editor-dialog-title">Board Editor</div>
          </div>
          <div class="game-result-body">
            <div id="be-dialog-text" style="margin-bottom:14px;color:#efefef;font-size:18px;font-weight:700;text-align:center;">Remove pawn first</div>
            <button class="game-result-review-btn" type="button" id="be-dialog-ok-btn">OK</button>
          </div>
        </div>
      </div>
    </div>
  `;

  var state = {
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true }
  };
  window._boardEditorState = state;
  var editorBoard = null;
  var editorPosition = 'start';
  var editorBoardEl = null;
  var activeTool = 'none';
  var selectedPiece = 'wK';
  var dragActive = false;
  var dragMoved = false;
  var MOVE_THRESHOLD_PX = 5;
  var holdMoveState = null;
  var allowImmediateDrag = false;
  var lastDropAt = 0;
  var history = [];
  var historyIndex = -1;
  var castleInputs = { wK: null, wQ: null, bK: null, bQ: null };
  var dialogOverlay = document.getElementById('be-dialog-overlay');
  var dialogText = document.getElementById('be-dialog-text');
  var dialogCloseBtn = document.getElementById('be-dialog-close-btn');
  var dialogOkBtn = document.getElementById('be-dialog-ok-btn');

  function closeDialog() {
    if (dialogOverlay) dialogOverlay.style.display = 'none';
  }

  function showDialog(message) {
    if (dialogText) dialogText.textContent = message || 'Invalid board setup';
    if (dialogOverlay) dialogOverlay.style.display = '';
  }

  function getStartPositionObject() {
    return {
      a8: 'bR', b8: 'bN', c8: 'bB', d8: 'bQ', e8: 'bK', f8: 'bB', g8: 'bN', h8: 'bR',
      a7: 'bP', b7: 'bP', c7: 'bP', d7: 'bP', e7: 'bP', f7: 'bP', g7: 'bP', h7: 'bP',
      a2: 'wP', b2: 'wP', c2: 'wP', d2: 'wP', e2: 'wP', f2: 'wP', g2: 'wP', h2: 'wP',
      a1: 'wR', b1: 'wN', c1: 'wB', d1: 'wQ', e1: 'wK', f1: 'wB', g1: 'wN', h1: 'wR'
    };
  }

  function clonePosition(pos) {
    if (!pos || typeof pos !== 'object') return {};
    return Object.assign({}, pos);
  }

  function getPositionObject() {
    if (editorPosition === 'start') return getStartPositionObject();
    if (editorPosition && typeof editorPosition === 'object') return clonePosition(editorPosition);
    var current = (editorBoard && typeof editorBoard.position === 'function') ? editorBoard.position() : {};
    if (!current || typeof current !== 'object') return {};
    return clonePosition(current);
  }

  function hasMinKings(pos) {
    if (!pos || typeof pos !== 'object') return false;
    var values = Object.keys(pos).map(function(sq) { return pos[sq]; });
    var whiteKings = values.filter(function(p) { return p === 'wK'; }).length;
    var blackKings = values.filter(function(p) { return p === 'bK'; }).length;
    return whiteKings >= 1 && blackKings >= 1;
  }

  function countPiecesByColor(pos, colorCode) {
    var counts = { K: 0, Q: 0, R: 0, B: 0, N: 0, P: 0 };
    Object.keys(pos || {}).forEach(function(sq) {
      var piece = pos[sq];
      if (!piece || piece.charAt(0) !== colorCode) return;
      var type = piece.charAt(1);
      if (counts[type] === undefined) counts[type] = 0;
      counts[type] += 1;
    });
    return counts;
  }

  function validatePositionCounts(pos, colorCode) {
    var counts = countPiecesByColor(pos, colorCode);
    var otherColor = colorCode === 'w' ? 'b' : 'w';
    var otherCounts = countPiecesByColor(pos, otherColor);
    var missingPawns = Math.max(0, 8 - counts.P) + Math.max(0, 8 - otherCounts.P);
    var extraPromotions =
      Math.max(0, counts.Q - 1) +
      Math.max(0, counts.R - 2) +
      Math.max(0, counts.B - 2) +
      Math.max(0, counts.N - 2);

    if (counts.K > 1) return 'You can only have one king';
    if (counts.P > 8) return 'Remove pawn first';
    if (extraPromotions > missingPawns) return 'Remove pawn first';
    return '';
  }

  function getBasePieceCount(typeCode) {
    var map = { K: 1, Q: 1, R: 2, B: 2, N: 2, P: 8 };
    return map[typeCode] || 0;
  }

  function getHomeSquares(colorCode, typeCode) {
    var homes = {
      w: {
        K: ['e1'], Q: ['d1'], R: ['a1', 'h1'], B: ['c1', 'f1'], N: ['b1', 'g1'],
        P: ['a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2']
      },
      b: {
        K: ['e8'], Q: ['d8'], R: ['a8', 'h8'], B: ['c8', 'f8'], N: ['b8', 'g8'],
        P: ['a7', 'b7', 'c7', 'd7', 'e7', 'f7', 'g7', 'h7']
      }
    };
    return ((homes[colorCode] || {})[typeCode] || []).slice();
  }

  function squareToCoords(square) {
    if (!square || square.length !== 2) return null;
    return {
      file: square.charCodeAt(0) - 97,
      rank: Number(square.charAt(1)) - 1
    };
  }

  function coordsToSquare(file, rank) {
    if (file < 0 || file > 7 || rank < 0 || rank > 7) return '';
    return String.fromCharCode(97 + file) + String(rank + 1);
  }

  function buildBlockedSquares(pos, ignoreSquare) {
    var blocked = {};
    Object.keys(pos || {}).forEach(function(sq) {
      if (sq === ignoreSquare) return;
      blocked[sq] = true;
    });
    return blocked;
  }

  function getReachableSquaresFrom(source, typeCode, colorCode, blocked) {
    var out = [];
    var src = squareToCoords(source);
    if (!src) return out;

    function pushIfOpen(file, rank) {
      var sq = coordsToSquare(file, rank);
      if (!sq || blocked[sq]) return;
      out.push(sq);
    }

    function pushSlides(directions) {
      directions.forEach(function(dir) {
        var f = src.file + dir[0];
        var r = src.rank + dir[1];
        while (f >= 0 && f < 8 && r >= 0 && r < 8) {
          var sq = coordsToSquare(f, r);
          if (!sq || blocked[sq]) break;
          out.push(sq);
          f += dir[0];
          r += dir[1];
        }
      });
    }

    if (typeCode === 'N') {
      [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]].forEach(function(step) {
        pushIfOpen(src.file + step[0], src.rank + step[1]);
      });
      return out;
    }

    if (typeCode === 'K') {
      [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].forEach(function(step) {
        pushIfOpen(src.file + step[0], src.rank + step[1]);
      });
      return out;
    }

    if (typeCode === 'B') {
      pushSlides([[1,1],[1,-1],[-1,1],[-1,-1]]);
      return out;
    }

    if (typeCode === 'R') {
      pushSlides([[1,0],[-1,0],[0,1],[0,-1]]);
      return out;
    }

    if (typeCode === 'Q') {
      pushSlides([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]);
      return out;
    }

    if (typeCode === 'P') {
      var dir = colorCode === 'w' ? 1 : -1;
      var oneStep = coordsToSquare(src.file, src.rank + dir);
      if (oneStep && !blocked[oneStep]) {
        out.push(oneStep);
        var startRank = colorCode === 'w' ? 1 : 6;
        var twoStep = coordsToSquare(src.file, src.rank + (dir * 2));
        if (src.rank === startRank && twoStep && !blocked[twoStep]) out.push(twoStep);
      }
      return out;
    }

    return out;
  }

  function canReachSquareEventually(pos, colorCode, typeCode, targetSquare) {
    var homeSquares = getHomeSquares(colorCode, typeCode).filter(function(sq) {
      return pos[sq] !== (colorCode + typeCode);
    });
    if (!homeSquares.length) return false;

    var blocked = buildBlockedSquares(pos, targetSquare);
    var queue = homeSquares.slice();
    var seen = {};
    homeSquares.forEach(function(sq) { seen[sq] = true; });

    while (queue.length) {
      var current = queue.shift();
      var nextSquares = getReachableSquaresFrom(current, typeCode, colorCode, blocked);
      for (var i = 0; i < nextSquares.length; i++) {
        var nextSq = nextSquares[i];
        if (nextSq === targetSquare) return true;
        if (seen[nextSq]) continue;
        seen[nextSq] = true;
        queue.push(nextSq);
      }
    }

    return false;
  }

  function validatePiecePlacement(pos, square, nextPiece) {
    if (!nextPiece) return '';
    var colorCode = nextPiece.charAt(0);
    var typeCode = nextPiece.charAt(1);
    var next = clonePosition(pos);
    next[square] = nextPiece;

    if (typeCode === 'P') {
      var rank = String(square || '').slice(1);
      if (rank === '1' || rank === '8') return 'Pawn cannot stay on last rank';
    }

    var countIssue = validatePositionCounts(next, colorCode);
    if (countIssue) return countIssue;

    var currentCounts = countPiecesByColor(pos, colorCode);
    var baseCount = getBasePieceCount(typeCode);
    var targetAlreadySame = pos[square] === nextPiece;
    var isRelocation = currentCounts[typeCode] < baseCount;

    if (!targetAlreadySame && isRelocation && !canReachSquareEventually(pos, colorCode, typeCode, square)) {
      return 'Move piece first';
    }

    return '';
  }

  function getCastlingValidity() {
    var pos = getPositionObject();
    return {
      wK: pos.e1 === 'wK' && pos.h1 === 'wR',
      wQ: pos.e1 === 'wK' && pos.a1 === 'wR',
      bK: pos.e8 === 'bK' && pos.h8 === 'bR',
      bQ: pos.e8 === 'bK' && pos.a8 === 'bR'
    };
  }

  function playCastleReject(input) {
    if (!input) return;
    if (input._rejectTimer) clearTimeout(input._rejectTimer);
    input.classList.remove('be-castle-reject');
    void input.offsetWidth;
    input.checked = true;
    input.classList.add('be-castle-reject');
    input._rejectTimer = setTimeout(function() {
      input.checked = false;
      input.classList.remove('be-castle-reject');
      input._rejectTimer = null;
    }, 170);
  }

  function syncCastlingAvailability() {
    var wKInput = castleInputs.wK;
    var wQInput = castleInputs.wQ;
    var bKInput = castleInputs.bK;
    var bQInput = castleInputs.bQ;
    if (!wKInput || !wQInput || !bKInput || !bQInput) return;
    var valid = getCastlingValidity();

    Object.keys(valid).forEach(function(key) {
      var input = castleInputs[key];
      if (!input) return;
      if (!valid[key]) input.checked = false;
      state.castling[key] = !!(valid[key] && input.checked);
    });
  }

  function setPositionObject(nextPos) {
    editorPosition = clonePosition(nextPos);
    if (editorBoard && typeof editorBoard.position === 'function') {
      editorBoard.position(editorPosition, false);
    }
    syncCastlingAvailability();
  }

  function getOrientationValue() {
    if (editorBoard && typeof editorBoard.orientation === 'function') return editorBoard.orientation();
    return 'white';
  }

  function setOrientationValue(next) {
    if (editorBoard && typeof editorBoard.orientation === 'function') {
      editorBoard.orientation(next === 'black' ? 'black' : 'white');
    }
  }

  function buildSnapshot() {
    return {
      position: getPositionObject(),
      orientation: getOrientationValue()
    };
  }

  function applySnapshot(snap) {
    if (!snap) return;
    setPositionObject(snap.position || {});
    setOrientationValue(snap.orientation || 'white');
  }

  function commitHistory(force) {
    var snap = buildSnapshot();
    var current = historyIndex >= 0 ? history[historyIndex] : null;
    if (!force && current) {
      var samePos = JSON.stringify(current.position) === JSON.stringify(snap.position);
      var sameOri = current.orientation === snap.orientation;
      if (samePos && sameOri) return;
    }
    if (historyIndex < history.length - 1) history = history.slice(0, historyIndex + 1);
    history.push(snap);
    historyIndex = history.length - 1;
  }

  function undoHistory() {
    if (historyIndex <= 0) return;
    historyIndex -= 1;
    applySnapshot(history[historyIndex]);
  }

  function redoHistory() {
    if (historyIndex >= history.length - 1) return;
    historyIndex += 1;
    applySnapshot(history[historyIndex]);
  }

  function pieceTheme(piece) {
    if (!piece) return '';
    var color = piece[0] === 'w' ? 'white' : 'black';
    var map = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
    var name = map[piece[1]] || piece[1].toLowerCase();
    return 'chessboard/img/' + color + '/' + name + '.png';
  }

  function loadScript(src) {
    return new Promise(function(resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  }

  function initBoard() {
    if (!window.Chessboard) return;
    function clearEditorHover() {
      document.querySelectorAll('#editor-board .square-55d63.hover-piece').forEach(function(sq) {
        sq.classList.remove('hover-piece');
      });
    }
    function clearEditorHolding() {
      document.querySelectorAll('#editor-board .square-55d63.holding').forEach(function(sq) {
        sq.classList.remove('holding');
      });
      document.body.classList.remove('be-editor-wait-drag');
    }
    function cancelHoldMoveTracking() {
      if (!holdMoveState) return;
      window.removeEventListener('mousemove', holdMoveState.onMove);
      window.removeEventListener('mouseup', holdMoveState.onUp);
      holdMoveState = null;
    }
    function clearEditorDragSource() {
      document.querySelectorAll('#editor-board .square-55d63.drag-source').forEach(function(sq) {
        sq.classList.remove('drag-source');
      });
    }
    function setEditorDragSource(square) {
      clearEditorDragSource();
      var sqEl = document.querySelector('#editor-board .square-55d63[data-square="' + square + '"]');
      if (sqEl) sqEl.classList.add('drag-source');
    }
    function setEditorHoverSquare(square, allowEmpty) {
      clearEditorHover();
      if (!square || square === 'offboard') return;
      var sqEl = document.querySelector('#editor-board .square-55d63[data-square="' + square + '"]');
      if (!sqEl) return;
      var hasPiece = !!sqEl.querySelector('[data-piece]');
      if (!allowEmpty && activeTool === 'none' && !hasPiece) return;
      if (activeTool === 'clear') {
        if (!hasPiece) return;
      }
      sqEl.classList.add('hover-piece');
    }
    function placeOrClearSquare(square) {
      if (!square) return;
      var pos = getPositionObject();
      if (activeTool === 'clear') {
        if (pos[square]) delete pos[square];
        setPositionObject(pos);
        commitHistory(false);
        return;
      }
      if (!selectedPiece) return;
      var placementIssue = validatePiecePlacement(pos, square, selectedPiece);
      if (placementIssue) {
        showDialog(placementIssue);
        return;
      }
      pos[square] = selectedPiece;
      setPositionObject(pos);
      commitHistory(false);
    }

    editorBoard = Chessboard('editor-board', {
      draggable: true,
      position: 'start',
      orientation: 'white',
      pieceTheme: pieceTheme,
      onDragStart: function(source) {
        dragActive = true;
        dragMoved = false;
        document.body.classList.add('be-editor-dragging');
        setEditorDragSource(source);
        clearEditorHover();
      },
      onDragMove: function(newLocation) {
        if (!dragMoved) {
          dragMoved = true;
          document.body.classList.remove('be-editor-wait-drag');
          clearEditorHolding();
        }
        clearEditorDragSource();
        setEditorHoverSquare(newLocation, true);
      },
      onDragEnd: function() {
        document.body.classList.remove('be-editor-dragging');
      },
      onDrop: function(source, target, piece, newPos) {
        lastDropAt = Date.now();
        document.body.classList.remove('be-editor-wait-drag');
        document.body.classList.remove('be-editor-dragging');
        clearEditorHover();
        clearEditorDragSource();
        if (target === 'offboard') return 'snapback';
        editorPosition = newPos;
      },
      onSnapEnd: function() {
        dragActive = false;
        dragMoved = false;
        document.body.classList.remove('be-editor-dragging');
        if (!editorBoard) return;
        editorBoard.position(editorPosition, false);
        syncCastlingAvailability();
        commitHistory(false);
        clearEditorHolding();
        clearEditorHover();
        clearEditorDragSource();
      }
    });

    editorBoardEl = document.getElementById('editor-board');
    if (editorBoardEl) {
      editorBoardEl.addEventListener('mousedown', function(e) {
        if (allowImmediateDrag) {
          allowImmediateDrag = false;
          return;
        }
        var sq = e.target.closest('.square-55d63');
        if (!sq) return;
        if (activeTool === 'none') {
          var hasPiece = !!sq.querySelector('[data-piece]');
          cancelHoldMoveTracking();
          clearEditorHolding();
          if (!hasPiece) return;
          sq.classList.add('holding');
          document.body.classList.add('be-editor-wait-drag');
          e.preventDefault();
          e.stopPropagation();
          var startX = e.pageX;
          var startY = e.pageY;
          holdMoveState = {
            squareEl: sq,
            onMove: function(moveEvt) {
              if (!holdMoveState || holdMoveState.squareEl !== sq) return;
              var dx = moveEvt.pageX - startX;
              var dy = moveEvt.pageY - startY;
              if (dx * dx + dy * dy < MOVE_THRESHOLD_PX * MOVE_THRESHOLD_PX) return;
              cancelHoldMoveTracking();
              clearEditorHolding();
              allowImmediateDrag = true;
              var dragEvt = new MouseEvent('mousedown', {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: moveEvt.clientX,
                clientY: moveEvt.clientY,
                button: 0,
                buttons: 1
              });
              sq.dispatchEvent(dragEvt);
            },
            onUp: function() {
              cancelHoldMoveTracking();
              clearEditorHolding();
            }
          };
          window.addEventListener('mousemove', holdMoveState.onMove);
          window.addEventListener('mouseup', holdMoveState.onUp);
          return;
        }
        if (activeTool !== 'clear' && activeTool !== 'piece') return;
        cancelHoldMoveTracking();
        e.preventDefault();
        e.stopPropagation();
        placeOrClearSquare(sq.getAttribute('data-square'));
        setEditorHoverSquare(sq.getAttribute('data-square'));
      }, true);
      editorBoardEl.addEventListener('mouseover', function(e) {
        var sq = e.target.closest('.square-55d63');
        if (!sq) return;
        setEditorHoverSquare(sq.getAttribute('data-square'));
      });
      editorBoardEl.addEventListener('mouseleave', function() {
        clearEditorHover();
        clearEditorHolding();
      });
      window.addEventListener('mouseup', function() {
        cancelHoldMoveTracking();
        clearEditorHolding();
      });
    }
    commitHistory(true);
  }

  function setupControls() {
    var resetBtn = document.getElementById('be-reset-btn');
    var clearBtn = document.getElementById('be-clear-btn');
    var sideBtns = document.querySelectorAll('.board-editor-side-btn[data-turn]');
    var wOO = document.getElementById('be-w-oo');
    var wOOO = document.getElementById('be-w-ooo');
    var bOO = document.getElementById('be-b-oo');
    var bOOO = document.getElementById('be-b-ooo');
    var clearToolBtn = document.getElementById('be-tool-clear');
    var flipToolBtn = document.getElementById('be-tool-flip');
    var cancelBtn = document.getElementById('be-cancel-btn');
    var doneBtn = document.getElementById('be-done-btn');
    var undoBtn = document.getElementById('be-undo-btn');
    var redoBtn = document.getElementById('be-redo-btn');
    var pieceBtns = document.querySelectorAll('.board-editor-piece-btn[data-piece]');

    function updatePieceSelectionUi() {
      pieceBtns.forEach(function(btn) {
        btn.classList.toggle('selected', activeTool === 'piece' && btn.getAttribute('data-piece') === selectedPiece);
      });
      if (clearToolBtn) clearToolBtn.classList.toggle('selected', activeTool === 'clear');
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function() {
        setPositionObject(getStartPositionObject());
        commitHistory(false);
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function() {
        setPositionObject({});
        commitHistory(false);
      });
    }

    sideBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        var raw = btn.getAttribute('data-turn');
        var t = raw === 'b' ? 'b' : 'w';
        state.turn = t;
        sideBtns.forEach(function(x) {
          x.classList.toggle('selected', x.getAttribute('data-turn') === t);
        });
        if (editorBoard && typeof editorBoard.orientation === 'function') {
          editorBoard.orientation(t === 'b' ? 'black' : 'white');
          commitHistory(false);
        }
      });
    });

    pieceBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        var nextPiece = btn.getAttribute('data-piece') || 'wK';
        if (activeTool === 'piece' && selectedPiece === nextPiece) {
          activeTool = 'none';
        } else {
          selectedPiece = nextPiece;
          activeTool = 'piece';
        }
        updatePieceSelectionUi();
      });
    });

    if (clearToolBtn) {
      clearToolBtn.addEventListener('click', function() {
        activeTool = activeTool === 'clear' ? 'none' : 'clear';
        updatePieceSelectionUi();
      });
    }
    if (flipToolBtn) {
      flipToolBtn.addEventListener('click', function() {
        if (!editorBoard || typeof editorBoard.orientation !== 'function') return;
        var next = editorBoard.orientation() === 'white' ? 'black' : 'white';
        editorBoard.orientation(next);
        commitHistory(false);
      });
    }
    if (undoBtn) undoBtn.addEventListener('click', undoHistory);
    if (redoBtn) redoBtn.addEventListener('click', redoHistory);
    if (dialogCloseBtn) dialogCloseBtn.addEventListener('click', closeDialog);
    if (dialogOkBtn) dialogOkBtn.addEventListener('click', closeDialog);
    if (dialogOverlay) {
      dialogOverlay.addEventListener('click', function(e) {
        if (e.target === dialogOverlay) closeDialog();
      });
    }
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function() {
        if (typeof loadHome === 'function') loadHome();
      });
    }
    if (doneBtn) {
      doneBtn.addEventListener('click', function() {
        var currentPos = getPositionObject();
        var pieceCount = (currentPos && typeof currentPos === 'object') ? Object.keys(currentPos).length : 0;
        if (pieceCount === 0) return;
        if (!hasMinKings(currentPos)) {
          showDialog('Add one king for both colors');
          return;
        }
        var whiteIssue = validatePositionCounts(currentPos, 'w');
        var blackIssue = validatePositionCounts(currentPos, 'b');
        if (whiteIssue || blackIssue) {
          showDialog(whiteIssue || blackIssue);
          return;
        }
        window._boardEditorDraft = {
          position: currentPos && typeof currentPos === 'object' ? Object.assign({}, currentPos) : {},
          turn: state.turn,
          castling: Object.assign({}, state.castling),
          orientation: editorBoard && typeof editorBoard.orientation === 'function' ? editorBoard.orientation() : 'white'
        };
        if (typeof loadBoardAnalysis === 'function') loadBoardAnalysis();
        else if (typeof loadPlay === 'function') loadPlay();
      });
    }

    updatePieceSelectionUi();

    castleInputs.wK = wOO;
    castleInputs.wQ = wOOO;
    castleInputs.bK = bOO;
    castleInputs.bQ = bOOO;

    function onCastleChange(key, input) {
      if (!input) return;
      var valid = getCastlingValidity();
      if (input.checked && !valid[key]) {
        playCastleReject(input);
        state.castling[key] = false;
        return;
      }
      syncCastlingAvailability();
    }

    if (wOO) wOO.addEventListener('change', function() { onCastleChange('wK', wOO); });
    if (wOOO) wOOO.addEventListener('change', function() { onCastleChange('wQ', wOOO); });
    if (bOO) bOO.addEventListener('change', function() { onCastleChange('bK', bOO); });
    if (bOOO) bOOO.addEventListener('change', function() { onCastleChange('bQ', bOOO); });
    syncCastlingAvailability();
  }

  setupControls();

  if (!document.querySelector('link[data-chessboard-css]')) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'chessboard/css/chessboard-1.0.0.min.css';
    link.setAttribute('data-chessboard-css', '1');
    document.head.appendChild(link);
  }

  var loadJQ = window.jQuery ? Promise.resolve() : loadScript('https://code.jquery.com/jquery-3.6.0.min.js');
  loadJQ
    .then(function() {
      return window.Chessboard ? Promise.resolve() : loadScript('chessboard/js/chessboard.js');
    })
    .then(initBoard)
    .catch(function(err) {
      console.error('Failed to load board editor assets', err);
    });
}




