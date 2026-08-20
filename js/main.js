function loadHome() {
  document.querySelector('.content').innerHTML = `
    <!-- Center Board Section -->
    <div class="center-board">
      <img class="chessboard" src="./chess gif.gif" alt="Chess game">
    </div>

    <!-- Right Panel -->
    <div class="right-panel">
      <h1 class="panel-title">Learn, Play, and Have Fun!</h1>
      <p class="panel-description">Challenge players worldwide and improve your chess skills with our intelligent analysis engine.</p>
      <button class="get-started-btn" onclick="loadPlay()">Get Started</button>
    </div>
  `;
}
