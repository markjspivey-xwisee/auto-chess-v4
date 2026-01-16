// Renderer - Updates DOM based on game state events

const renderer = (function() {
  // Render a single unit element
  function createUnitElement(unit, showHP = true) {
    const div = document.createElement('div');
    div.className = 'unit';
    div.setAttribute('data-unit-id', unit.id);
    div.setAttribute('data-tier', unit.tier);

    const hpPercent = Math.max(0, (unit.currentHp / unit.maxHp) * 100);

    div.innerHTML = `
      <span class="unit-name">${unit.name}</span>
      ${showHP ? `
        <div class="hp-bar">
          <div class="hp-bar-fill" style="width: ${hpPercent}%"></div>
        </div>
      ` : ''}
    `;

    return div;
  }

  // Render an enemy unit element
  function createEnemyElement(unit) {
    const div = document.createElement('div');
    div.className = 'enemy-unit';
    div.setAttribute('data-unit-id', unit.id);
    div.setAttribute('data-tier', unit.tier);

    const hpPercent = Math.max(0, (unit.currentHp / unit.maxHp) * 100);

    div.innerHTML = `
      <span class="unit-name">${unit.name}</span>
      <div class="hp-bar">
        <div class="hp-bar-fill" style="width: ${hpPercent}%"></div>
      </div>
    `;

    return div;
  }

  // Render shop
  function renderShop(shopUnits) {
    const container = document.getElementById('shop-units');
    if (!container) return;

    container.innerHTML = '';

    shopUnits.forEach((item, index) => {
      if (!item) {
        // Empty slot
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'shop-unit';
        emptyDiv.style.opacity = '0.3';
        emptyDiv.innerHTML = '<span class="shop-unit-name">SOLD</span>';
        container.appendChild(emptyDiv);
        return;
      }

      const div = document.createElement('div');
      div.className = 'shop-unit';
      div.setAttribute('data-slot', index);
      div.setAttribute('data-tier', item.unit.tier);
      div.setAttribute('data-type', item.type);

      div.innerHTML = `
        <span class="shop-unit-name">${item.unit.name}</span>
        <span class="shop-unit-cost">${item.unit.cost}g</span>
        <span class="shop-unit-stats">HP:${item.unit.hp} ATK:${item.unit.attack}</span>
      `;

      // Click to buy
      div.addEventListener('click', () => {
        shop.buyUnit(index);
      });

      // Touch to buy
      div.addEventListener('touchend', (e) => {
        e.preventDefault();
        shop.buyUnit(index);
      });

      container.appendChild(div);
    });
  }

  // Render bench
  function renderBench(bench) {
    for (let i = 0; i < 8; i++) {
      const slotEl = document.getElementById(`bench-slot-${i}`);
      if (!slotEl) continue;

      // Clear slot
      slotEl.innerHTML = '';

      const unit = bench[i];
      if (unit) {
        const unitEl = createUnitElement(unit, false);
        slotEl.appendChild(unitEl);
      }
    }
  }

  // Render board
  function renderBoard(board) {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 8; col++) {
        const cellEl = document.getElementById(`cell-${row}-${col}`);
        if (!cellEl) continue;

        // Clear cell
        cellEl.innerHTML = '';

        const unit = board[row][col];
        if (unit) {
          const unitEl = createUnitElement(unit, true);
          cellEl.appendChild(unitEl);
        }
      }
    }
  }

  // Clear all enemy cells
  function clearEnemyBoard() {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 8; col++) {
        const cellEl = document.getElementById(`enemy-cell-${row}-${col}`);
        if (cellEl) {
          cellEl.innerHTML = '';
        }
      }
    }
  }

  // Render enemy units on grid
  function renderEnemies(enemies) {
    // Clear all enemy cells first
    clearEnemyBoard();

    // Place each enemy in its grid cell
    enemies.forEach(enemy => {
      const row = enemy.row !== undefined ? enemy.row : 0;
      const col = enemy.col !== undefined ? enemy.col : 0;
      const cellEl = document.getElementById(`enemy-cell-${row}-${col}`);

      if (cellEl) {
        const enemyEl = createEnemyElement(enemy);
        cellEl.appendChild(enemyEl);
      }
    });
  }

  // Update gold display
  function updateGold(gold) {
    const el = document.getElementById('gold-value');
    if (el) el.textContent = gold;
  }

  // Update round display
  function updateRound(round) {
    const el = document.getElementById('round-value');
    if (el) el.textContent = round;
  }

  // Update health display
  function updateHealth(health) {
    const el = document.getElementById('health-value');
    if (el) el.textContent = health;
  }

  // Update unit HP bar
  function updateUnitHP(unitId, hpPercent, isEnemy = false) {
    const unitEl = document.querySelector(`[data-unit-id="${unitId}"]`);
    if (!unitEl) return;

    const hpFill = unitEl.querySelector('.hp-bar-fill');
    if (hpFill) {
      hpFill.style.width = `${Math.max(0, hpPercent)}%`;
    }

    // Damage animation
    unitEl.classList.add('damaged');
    setTimeout(() => unitEl.classList.remove('damaged'), 300);
  }

  // Show unit death animation
  function showUnitDeath(unitId) {
    const unitEl = document.querySelector(`[data-unit-id="${unitId}"]`);
    if (!unitEl) return;

    unitEl.classList.add('dying');
    setTimeout(() => {
      unitEl.remove();
    }, 500);
  }

  // Show game over
  function showGameOver(result, round) {
    const overlay = document.getElementById('game-over-overlay');
    const title = document.getElementById('game-over-title');
    const message = document.getElementById('game-over-message');

    if (!overlay || !title || !message) return;

    if (result === 'win') {
      title.textContent = 'Victory!';
      message.textContent = `You survived all ${round} rounds!`;
      title.style.color = '#2ecc71';
    } else {
      title.textContent = 'Defeat';
      message.textContent = `You were defeated on round ${round}`;
      title.style.color = '#e74c3c';
    }

    overlay.style.display = 'flex';
  }

  // Hide game over
  function hideGameOver() {
    const overlay = document.getElementById('game-over-overlay');
    if (overlay) overlay.style.display = 'none';
  }

  // Update fight button state
  function updateFightButton(enabled, text = 'FIGHT!') {
    const btn = document.getElementById('fight-button');
    if (!btn) return;

    btn.disabled = !enabled;
    btn.textContent = text;
  }

  // Subscribe to game state events
  function init() {
    // Gold changes
    gameState.on('goldChanged', updateGold);

    // Round changes
    gameState.on('roundChanged', updateRound);

    // Health changes
    gameState.on('healthChanged', updateHealth);

    // Shop changes
    gameState.on('shopChanged', renderShop);

    // Bench changes
    gameState.on('benchChanged', (data) => {
      renderBench(data.bench || gameState.getBench());
    });

    // Board changes
    gameState.on('boardChanged', (data) => {
      renderBoard(data.board || gameState.getBoard());
    });

    // Enemy changes
    gameState.on('enemyUnitsChanged', renderEnemies);

    // Unit HP changes
    gameState.on('unitHPChanged', (data) => {
      const hpPercent = (data.unit.currentHp / data.unit.maxHp) * 100;
      updateUnitHP(data.unit.id, hpPercent, data.isEnemy);
    });

    // Unit death
    gameState.on('unitDied', (data) => {
      showUnitDeath(data.unitId);
    });

    // Game over
    gameState.on('gameOver', (data) => {
      showGameOver(data.result, gameState.getRound());
    });

    // Phase changes
    gameState.on('phaseChanged', (phase) => {
      if (phase === 'prep') {
        updateFightButton(true, 'FIGHT!');
      } else {
        updateFightButton(false, 'FIGHTING...');
      }
    });

    // Reset
    gameState.on('reset', () => {
      hideGameOver();
      updateGold(gameState.getGold());
      updateRound(gameState.getRound());
      updateHealth(gameState.getPlayerHealth());
      renderBench(gameState.getBench());
      renderBoard(gameState.getBoard());
      clearEnemyBoard();
      updateFightButton(true);
    });

    // Initial render
    updateGold(gameState.getGold());
    updateRound(gameState.getRound());
    updateHealth(gameState.getPlayerHealth());
    renderBench(gameState.getBench());
    renderBoard(gameState.getBoard());

    console.log('Renderer initialized');
  }

  return {
    init,
    renderShop,
    renderBench,
    renderBoard,
    renderEnemies,
    clearEnemyBoard,
    updateGold,
    updateRound,
    updateHealth,
    updateUnitHP,
    showUnitDeath,
    showGameOver,
    hideGameOver,
    updateFightButton
  };
})();

// Expose on window for testing
window.renderer = renderer;
