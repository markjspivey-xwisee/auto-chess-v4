// Game Loop Controller
// Coordinates game flow: prep phase, combat phase, round transitions

const gameLoop = (function() {
  const WIN_ROUND = 10;
  const ROUND_GOLD = 5;

  let isInitialized = false;

  // Start prep phase
  function startPrepPhase() {
    console.log(`=== ROUND ${gameState.getRound()} - PREP PHASE ===`);
    gameState.setPhase('prep');

    // Give income
    if (gameState.getRound() > 1) {
      gameState.addGold(ROUND_GOLD);
      console.log(`Received ${ROUND_GOLD} gold income`);
    }

    // Free shop refresh
    shop.freeRefresh();

    // Clear enemy units
    gameState.clearEnemyUnits();

    // Enable placement
    placement.enable();
  }

  // Start combat phase
  function startCombat() {
    if (gameState.getPhase() === 'combat') {
      console.log('Already in combat');
      return;
    }

    console.log(`=== ROUND ${gameState.getRound()} - COMBAT PHASE ===`);
    gameState.setPhase('combat');

    // Disable placement during combat
    placement.disable();

    // Spawn enemies
    const round = gameState.getRound();
    enemyAI.spawnEnemies(round);

    // Short delay before combat starts (for enemy render)
    setTimeout(() => {
      // Start combat with callback for when it ends
      combat.startCombat(onCombatEnd);
    }, 500);
  }

  // Handle combat end
  function onCombatEnd(result) {
    console.log('Combat result:', result.result);

    // Calculate damage from remaining enemies
    if (result.result === 'lose' || result.remainingEnemies.length > 0) {
      const damage = enemyAI.calculateDamage(result.remainingEnemies);
      console.log(`Player takes ${damage} damage from remaining enemies`);
      gameState.damagePlayer(damage);

      // Check for game over
      if (gameState.getPlayerHealth() <= 0) {
        gameOver('lose');
        return;
      }
    }

    // Check for win
    if (gameState.getRound() >= WIN_ROUND) {
      gameOver('win');
      return;
    }

    // Advance to next round after delay
    setTimeout(() => {
      gameState.nextRound();
      startPrepPhase();
    }, 1000);
  }

  // Game over
  function gameOver(result) {
    console.log(`=== GAME OVER: ${result.toUpperCase()} ===`);
    gameState.emit('gameOver', { result });
  }

  // Reset and start new game
  function newGame() {
    console.log('=== NEW GAME ===');

    // Stop any ongoing combat
    combat.stopCombat();

    // Reset game state
    gameState.reset();

    // Start prep phase
    startPrepPhase();
  }

  // Initialize game loop
  function init() {
    if (isInitialized) return;
    isInitialized = true;

    console.log('Game Loop initializing...');

    // Initialize all systems
    renderer.init();
    shop.init();
    placement.init();

    // Bind fight button
    const fightBtn = document.getElementById('fight-button');
    if (fightBtn) {
      fightBtn.addEventListener('click', startCombat);
      fightBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        startCombat();
      });
    }

    // Bind restart button
    const restartBtn = document.getElementById('restart-button');
    if (restartBtn) {
      restartBtn.addEventListener('click', newGame);
      restartBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        newGame();
      });
    }

    // Start first prep phase
    startPrepPhase();

    console.log('Game Loop initialized');
  }

  return {
    init,
    startPrepPhase,
    startCombat,
    newGame,
    WIN_ROUND
  };
})();

// Expose on window for testing
window.gameLoop = gameLoop;

// Auto-initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  gameLoop.init();
});
