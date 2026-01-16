// Game State Manager with Event Emitter Pattern
// Manages all game state: gold, round, phase, health, board, bench, enemies

const gameState = (function() {
  // Event emitter
  const listeners = {};

  function on(event, callback) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(callback);
  }

  function off(event, callback) {
    if (!listeners[event]) return;
    listeners[event] = listeners[event].filter(cb => cb !== callback);
  }

  function emit(event, data) {
    if (!listeners[event]) return;
    listeners[event].forEach(cb => cb(data));
  }

  // Game state
  let state = {
    gold: 10,
    round: 1,
    phase: 'prep', // 'prep' or 'combat'
    playerHealth: 100,
    board: createEmptyBoard(), // 8x4 grid
    bench: Array(8).fill(null), // 8 bench slots
    enemyUnits: [],
    shopUnits: []
  };

  function createEmptyBoard() {
    const board = [];
    for (let row = 0; row < 4; row++) {
      board[row] = Array(8).fill(null);
    }
    return board;
  }

  // State getters
  function getState() {
    return { ...state };
  }

  function getGold() {
    return state.gold;
  }

  function getRound() {
    return state.round;
  }

  function getPhase() {
    return state.phase;
  }

  function getPlayerHealth() {
    return state.playerHealth;
  }

  function getBoard() {
    return state.board;
  }

  function getBench() {
    return state.bench;
  }

  function getEnemyUnits() {
    return state.enemyUnits;
  }

  function getShopUnits() {
    return state.shopUnits;
  }

  function getPlayerUnits() {
    const units = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 8; col++) {
        if (state.board[row][col]) {
          units.push({ ...state.board[row][col], row, col });
        }
      }
    }
    return units;
  }

  // State modifiers
  function setGold(amount) {
    state.gold = amount;
    emit('goldChanged', state.gold);
  }

  function addGold(amount) {
    state.gold += amount;
    emit('goldChanged', state.gold);
  }

  function spendGold(amount) {
    if (state.gold >= amount) {
      state.gold -= amount;
      emit('goldChanged', state.gold);
      return true;
    }
    return false;
  }

  function setPhase(phase) {
    state.phase = phase;
    emit('phaseChanged', phase);
  }

  function nextRound() {
    state.round++;
    emit('roundChanged', state.round);
  }

  function damagePlayer(amount) {
    state.playerHealth = Math.max(0, state.playerHealth - amount);
    emit('healthChanged', state.playerHealth);
    if (state.playerHealth <= 0) {
      emit('gameOver', { result: 'lose' });
    }
  }

  function addUnitToBench(unit) {
    const emptySlot = state.bench.findIndex(slot => slot === null);
    if (emptySlot !== -1) {
      state.bench[emptySlot] = unit;
      emit('benchChanged', { bench: state.bench, slot: emptySlot, unit });
      return emptySlot;
    }
    return -1; // Bench full
  }

  function removeFromBench(slotIndex) {
    const unit = state.bench[slotIndex];
    state.bench[slotIndex] = null;
    emit('benchChanged', { bench: state.bench, slot: slotIndex, unit: null });
    return unit;
  }

  function addUnitToBoard(unit, row, col) {
    if (row < 0 || row >= 4 || col < 0 || col >= 8) return false;
    if (state.board[row][col] !== null) return false;

    state.board[row][col] = unit;
    emit('boardChanged', { board: state.board, row, col, unit });
    return true;
  }

  function removeFromBoard(row, col) {
    const unit = state.board[row][col];
    state.board[row][col] = null;
    emit('boardChanged', { board: state.board, row, col, unit: null });
    return unit;
  }

  function moveUnitOnBoard(fromRow, fromCol, toRow, toCol) {
    const unit = state.board[fromRow][fromCol];
    if (!unit) return false;
    if (state.board[toRow][toCol] !== null) return false;

    state.board[fromRow][fromCol] = null;
    state.board[toRow][toCol] = unit;
    emit('boardChanged', { board: state.board, from: { row: fromRow, col: fromCol }, to: { row: toRow, col: toCol }, unit });
    return true;
  }

  function setEnemyUnits(units) {
    state.enemyUnits = units;
    emit('enemyUnitsChanged', units);
  }

  function clearEnemyUnits() {
    state.enemyUnits = [];
    emit('enemyUnitsChanged', []);
  }

  function setShopUnits(units) {
    state.shopUnits = units;
    emit('shopChanged', units);
  }

  function updateUnitHP(unitId, newHP, isEnemy = false) {
    if (isEnemy) {
      const unit = state.enemyUnits.find(u => u.id === unitId);
      if (unit) {
        unit.currentHp = Math.max(0, newHP);
        emit('unitHPChanged', { unit, isEnemy: true });
      }
    } else {
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 8; col++) {
          if (state.board[row][col] && state.board[row][col].id === unitId) {
            state.board[row][col].currentHp = Math.max(0, newHP);
            emit('unitHPChanged', { unit: state.board[row][col], isEnemy: false, row, col });
            return;
          }
        }
      }
    }
  }

  function removeDeadUnit(unitId, isEnemy = false) {
    if (isEnemy) {
      state.enemyUnits = state.enemyUnits.filter(u => u.id !== unitId);
      emit('unitDied', { unitId, isEnemy: true });
    } else {
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 8; col++) {
          if (state.board[row][col] && state.board[row][col].id === unitId) {
            state.board[row][col] = null;
            emit('unitDied', { unitId, isEnemy: false, row, col });
            return;
          }
        }
      }
    }
  }

  function reset() {
    state = {
      gold: 10,
      round: 1,
      phase: 'prep',
      playerHealth: 100,
      board: createEmptyBoard(),
      bench: Array(8).fill(null),
      enemyUnits: [],
      shopUnits: []
    };
    emit('reset', state);
  }

  return {
    // Event emitter
    on,
    off,
    emit,
    // Getters
    getState,
    getGold,
    getRound,
    getPhase,
    getPlayerHealth,
    getBoard,
    getBench,
    getEnemyUnits,
    getShopUnits,
    getPlayerUnits,
    // Modifiers
    setGold,
    addGold,
    spendGold,
    setPhase,
    nextRound,
    damagePlayer,
    addUnitToBench,
    removeFromBench,
    addUnitToBoard,
    removeFromBoard,
    moveUnitOnBoard,
    setEnemyUnits,
    clearEnemyUnits,
    setShopUnits,
    updateUnitHP,
    removeDeadUnit,
    reset
  };
})();

// Expose on window for testing
window.gameState = gameState;
