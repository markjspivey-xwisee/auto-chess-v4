// Enemy AI - Generates enemy units that scale with round number

const enemyAI = (function() {
  // Enemy configuration per round
  const roundConfig = {
    1: { count: 1, maxTier: 1 },
    2: { count: 2, maxTier: 1 },
    3: { count: 2, maxTier: 2 },
    4: { count: 3, maxTier: 2 },
    5: { count: 3, maxTier: 3 },
    6: { count: 4, maxTier: 3 },
    7: { count: 4, maxTier: 4 },
    8: { count: 5, maxTier: 4 },
    9: { count: 5, maxTier: 5 },
    10: { count: 6, maxTier: 5 }
  };

  // Get units available for a tier
  function getUnitsForTier(maxTier) {
    const available = [];
    for (const [type, unit] of Object.entries(unitTypes)) {
      if (unit.tier <= maxTier) {
        available.push(type);
      }
    }
    return available;
  }

  // Generate grid positions for enemies (front rows first, spread across columns)
  function generatePositions(count) {
    const positions = [];
    const columns = 8;
    
    // Start from row 0 (closest to player) and spread across columns
    // Use center-out placement for better visual distribution
    const columnOrder = [3, 4, 2, 5, 1, 6, 0, 7]; // Center columns first
    
    let placed = 0;
    for (let row = 0; row < 4 && placed < count; row++) {
      for (let i = 0; i < columns && placed < count; i++) {
        positions.push({ row: row, col: columnOrder[i] });
        placed++;
      }
    }
    
    return positions;
  }

  // Generate enemies for a round
  function generateEnemies(round) {
    const config = roundConfig[round] || { count: Math.min(6, round), maxTier: 5 };
    const availableTypes = getUnitsForTier(config.maxTier);
    const enemies = [];
    const positions = generatePositions(config.count);

    for (let i = 0; i < config.count; i++) {
      // Pick random type from available
      const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
      const enemy = createUnit(type);

      // Mark as enemy and set position
      enemy.isEnemy = true;
      enemy.id = `enemy-${enemy.id}`;

      // Assign grid position (row and col)
      enemy.row = positions[i].row;
      enemy.col = positions[i].col;
      
      // Keep x/y for backward compatibility with combat system
      enemy.x = positions[i].col;
      enemy.y = positions[i].row;

      // Scale enemy stats slightly with round
      const scaleFactor = 1 + (round - 1) * 0.1;
      enemy.maxHp = Math.floor(enemy.maxHp * scaleFactor);
      enemy.currentHp = enemy.maxHp;
      enemy.hp = enemy.maxHp;
      enemy.attack = Math.floor(enemy.attack * scaleFactor);

      enemies.push(enemy);
    }

    return enemies;
  }

  // Spawn enemies into game state
  function spawnEnemies(round) {
    const enemies = generateEnemies(round);
    gameState.setEnemyUnits(enemies);
    console.log(`Spawned ${enemies.length} enemies for round ${round}`);
    return enemies;
  }

  // Calculate damage to player from remaining enemies
  function calculateDamage(remainingEnemies) {
    if (!remainingEnemies || remainingEnemies.length === 0) {
      return 0;
    }

    // Base damage + tier-based damage
    let damage = remainingEnemies.length * 2;
    for (const enemy of remainingEnemies) {
      damage += enemy.tier || 1;
    }

    return damage;
  }

  return {
    generateEnemies,
    spawnEnemies,
    calculateDamage,
    getUnitsForTier
  };
})();

// Expose on window for testing
window.enemyAI = enemyAI;
