// This deferred script runs after the document and the other scripts are ready.
const arena = document.querySelector("#arena");
const context = arena.getContext("2d");

function updateGame(deltaTime) {
  // TODO: Advance the active game state by the elapsed time when play is unpaused.
}

function drawGame() {
  // TODO: Clear the canvas, then draw the arena, game objects, and HUD.
}

function gameLoop(timestamp) {
  // TODO: Calculate elapsed time, update and draw the game, and request the next frame.
}

function startNextWave() {
  // TODO: Increase the challenge and spawn the enemies for the next wave.
}

function togglePause() {
  // TODO: Toggle whether gameplay updates run and whether the pause screen is shown.
}

function restartGame() {
  // TODO: Reset the run's player, enemies, effects, score, and wave state.
}

function loadHighScore() {
  // TODO: Read the saved score from localStorage and default to zero if unavailable.
}

function saveHighScore(score) {
  // TODO: Store the new score in localStorage if it beats the saved score.
}
