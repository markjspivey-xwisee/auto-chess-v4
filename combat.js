// Combat System
// Handles unit movement, targeting, attacking, and damage calculation

const combat = (function() {
  let combatActive = false;
  let combatInterval = null;
  let playerUnits = [];
  let enemyUnits = [];
  let onCombatEnd = null;

  const TICK_RATE = 100; // ms between combat ticks
  const MOVE_SPEED = 0.5; // units per tick
  const BOARD_SCALE = 1; // scale factor for distance calculations

  // Calculate distance between two units
  function getDistance(unit1, unit2) {
    const dx = unit1.x - unit2.x;
    const dy = unit1.y - unit2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  // Find nearest enemy for a unit
  // Prioritizes front-line units (row 0 first), then uses distance as tiebreaker
  function findNearestEnemy(unit, enemies) {
    if (!enemies || enemies.length === 0) return null;

    // Filter alive enemies
    const aliveEnemies = enemies.filter(e => e.currentHp > 0);
    if (aliveEnemies.length === 0) return null;

    // Find the minimum row (front-line)
    let minRow = Infinity;
    for (const enemy of aliveEnemies) {
      const row = enemy.row !== undefined ? enemy.row : 0;
      if (row < minRow) minRow = row;
    }

    // Get all enemies in the front-most row
    const frontLineEnemies = aliveEnemies.filter(e => {
      const row = e.row !== undefined ? e.row : 0;
      return row === minRow;
    });

    // Among front-line enemies, find the nearest by distance
    let nearest = null;
    let nearestDist = Infinity;

    for (const enemy of frontLineEnemies) {
      const dist = getDistance(unit, enemy);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = enemy;
      }
    }

    return nearest;
  }

  // Move unit toward target
  function moveToward(unit, target) {
    const dx = target.x - unit.x;
    const dy = target.y - unit.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= 0) return;

    const moveX = (dx / dist) * MOVE_SPEED;
    const moveY = (dy / dist) * MOVE_SPEED;

    unit.x += moveX;
    unit.y += moveY;
  }

  // Check if unit can attack target
  function canAttack(unit, target, currentTime) {
    const dist = getDistance(unit, target);
    const inRange = dist <= unit.range * BOARD_SCALE;
    const attackCooldown = 1000 / unit.attackSpeed;
    const canAttackNow = currentTime - unit.lastAttackTime >= attackCooldown;

    return inRange && canAttackNow;
  }

  // Execute attack
  function executeAttack(attacker, target, currentTime) {
    attacker.lastAttackTime = currentTime;

    // Calculate damage
    const damage = attacker.attack;
    target.currentHp -= damage;

    console.log(`${attacker.name} attacks ${target.name} for ${damage} damage (HP: ${target.currentHp}/${target.maxHp})`);

    // Update game state
    const isTargetEnemy = target.isEnemy;
    gameState.updateUnitHP(target.id, target.currentHp, isTargetEnemy);

    // Check for death
    if (target.currentHp <= 0) {
      console.log(`${target.name} has been defeated!`);
      gameState.removeDeadUnit(target.id, isTargetEnemy);
    }
  }

  // Initialize combat units from game state
  function initCombatUnits() {
    // Get player units from board with their positions
    playerUnits = [];
    const board = gameState.getBoard();
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 8; col++) {
        const unit = board[row][col];
        if (unit) {
          // Set grid position for targeting (row 0 = front line for player, closest to enemy)
          unit.row = row;
          unit.col = col;
          // Set combat position for distance calculations
          unit.x = col;
          unit.y = 4 + (3 - row); // Player units start at y=4-7 (below enemies)
          unit.lastAttackTime = 0;
          unit.isEnemy = false;
          playerUnits.push(unit);
        }
      }
    }

    // Get enemy units (already have positions from enemyAI)
    enemyUnits = [...gameState.getEnemyUnits()];
    enemyUnits.forEach(enemy => {
      enemy.lastAttackTime = 0;
      // Ensure row/col are set for targeting
      if (enemy.row === undefined) enemy.row = 0;
      if (enemy.col === undefined) enemy.col = 0;
      // Set y position for distance calculations if not set
      if (enemy.y === undefined) enemy.y = enemy.row;
      if (enemy.x === undefined) enemy.x = enemy.col;
    });

    console.log(`Combat initialized: ${playerUnits.length} player units vs ${enemyUnits.length} enemies`);
  }

  // Single combat tick
  function combatTick() {
    if (!combatActive) return;

    const currentTime = Date.now();

    // Filter alive units
    const alivePlayerUnits = playerUnits.filter(u => u.currentHp > 0);
    const aliveEnemyUnits = enemyUnits.filter(u => u.currentHp > 0);

    // Check for combat end
    if (alivePlayerUnits.length === 0 || aliveEnemyUnits.length === 0) {
      endCombat(alivePlayerUnits.length > 0 ? 'win' : aliveEnemyUnits.length > 0 ? 'lose' : 'draw');
      return;
    }

    // Process player units
    for (const unit of alivePlayerUnits) {
      const target = findNearestEnemy(unit, aliveEnemyUnits);
      if (!target) continue;

      if (canAttack(unit, target, currentTime)) {
        executeAttack(unit, target, currentTime);
      } else {
        // Move toward target if not in range
        const dist = getDistance(unit, target);
        if (dist > unit.range * BOARD_SCALE) {
          moveToward(unit, target);
        }
      }
    }

    // Process enemy units
    for (const enemy of aliveEnemyUnits) {
      const target = findNearestEnemy(enemy, alivePlayerUnits);
      if (!target) continue;

      if (canAttack(enemy, target, currentTime)) {
        executeAttack(enemy, target, currentTime);
      } else {
        const dist = getDistance(enemy, target);
        if (dist > enemy.range * BOARD_SCALE) {
          moveToward(enemy, target);
        }
      }
    }
  }

  // Start combat
  function startCombat(callback) {
    if (combatActive) {
      console.log('Combat already in progress');
      return;
    }

    console.log('=== COMBAT START ===');
    combatActive = true;
    onCombatEnd = callback;

    initCombatUnits();

    // Check if player has units
    if (playerUnits.length === 0) {
      console.log('No player units on board!');
      endCombat('lose');
      return;
    }

    // Start combat loop
    combatInterval = setInterval(combatTick, TICK_RATE);
  }

  // End combat
  function endCombat(result) {
    console.log(`=== COMBAT END: ${result.toUpperCase()} ===`);

    combatActive = false;
    if (combatInterval) {
      clearInterval(combatInterval);
      combatInterval = null;
    }

    // Get remaining enemies for damage calculation
    const remainingEnemies = enemyUnits.filter(u => u.currentHp > 0);

    // Callback with result
    if (onCombatEnd) {
      onCombatEnd({
        result,
        remainingEnemies,
        remainingPlayerUnits: playerUnits.filter(u => u.currentHp > 0)
      });
    }
  }

  // Force stop combat (for testing/reset)
  function stopCombat() {
    combatActive = false;
    if (combatInterval) {
      clearInterval(combatInterval);
      combatInterval = null;
    }
  }

  // Check if combat is active
  function isActive() {
    return combatActive;
  }

  return {
    startCombat,
    endCombat,
    stopCombat,
    isActive,
    // Expose for testing
    getDistance,
    findNearestEnemy,
    canAttack
  };
})();

// Expose on window for testing
window.combat = combat;
