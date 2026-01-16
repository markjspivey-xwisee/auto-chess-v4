// Playwright End-to-End Gameplay Tests
// Tests the full game flow from user perspective

const { test, expect } = require('@playwright/test');

// Helper to wait for game to be ready
async function waitForGameReady(page) {
  await page.waitForFunction(() => {
    return window.gameState && window.shop && window.combat && window.gameLoop;
  }, { timeout: 5000 });
}

// Helper to get game state
async function getGameState(page) {
  return await page.evaluate(() => ({
    gold: window.gameState.getGold(),
    round: window.gameState.getRound(),
    phase: window.gameState.getPhase(),
    health: window.gameState.getPlayerHealth(),
    benchCount: window.gameState.getBench().filter(u => u !== null).length,
    boardCount: window.gameState.getPlayerUnits().length,
    enemyCount: window.gameState.getEnemyUnits().length,
    shopCount: window.gameState.getShopUnits().filter(u => u !== null).length
  }));
}

test.describe('Auto Chess Gameplay', () => {

  test.beforeEach(async ({ page }) => {
    // Navigate to the game
    await page.goto('http://localhost:8080/index.html');
    await waitForGameReady(page);
  });

  test('should load game and display shop with units', async ({ page }) => {
    // Verify shop is visible
    const shop = page.locator('#shop');
    await expect(shop).toBeVisible();

    // Verify shop has units
    const shopUnits = page.locator('#shop-units .shop-unit');
    const count = await shopUnits.count();
    expect(count).toBe(5);

    // Verify gold display
    const goldValue = page.locator('#gold-value');
    await expect(goldValue).toHaveText('10');
  });

  test('should buy unit and see it on bench', async ({ page }) => {
    // Get initial state
    const initialState = await getGameState(page);
    expect(initialState.gold).toBe(10);
    expect(initialState.benchCount).toBe(0);

    // Click first shop unit
    const firstUnit = page.locator('#shop-units .shop-unit').first();
    await firstUnit.click();

    // Wait for state update
    await page.waitForTimeout(100);

    // Check gold decreased and bench has unit
    const newState = await getGameState(page);
    expect(newState.gold).toBeLessThan(initialState.gold);
    expect(newState.benchCount).toBe(1);

    // Verify bench visually has a unit
    const benchUnit = page.locator('#bench .unit');
    await expect(benchUnit).toBeVisible();
  });

  test('should drag unit from bench to board', async ({ page }) => {
    // Buy a unit first
    await page.locator('#shop-units .shop-unit').first().click();
    await page.waitForTimeout(100);

    // Get the bench unit
    const benchUnit = page.locator('#bench .unit').first();
    await expect(benchUnit).toBeVisible();

    // Get target board cell
    const targetCell = page.locator('#cell-2-3');

    // Perform drag and drop
    await benchUnit.dragTo(targetCell);
    await page.waitForTimeout(100);

    // Verify unit is on board
    const state = await getGameState(page);
    expect(state.boardCount).toBe(1);
    expect(state.benchCount).toBe(0);

    // Verify visually
    const boardUnit = page.locator('#cell-2-3 .unit');
    await expect(boardUnit).toBeVisible();
  });

  test('should start combat when FIGHT button clicked', async ({ page }) => {
    // Buy and place a unit
    await page.locator('#shop-units .shop-unit').first().click();
    await page.waitForTimeout(100);

    const benchUnit = page.locator('#bench .unit').first();
    const targetCell = page.locator('#cell-2-3');
    await benchUnit.dragTo(targetCell);
    await page.waitForTimeout(100);

    // Verify prep phase
    const prepState = await getGameState(page);
    expect(prepState.phase).toBe('prep');

    // Click fight button
    const fightButton = page.locator('#fight-button');
    await fightButton.click();

    // Wait for combat phase
    await page.waitForFunction(() => window.gameState.getPhase() === 'combat', { timeout: 2000 });

    // Verify combat phase
    const combatState = await getGameState(page);
    expect(combatState.phase).toBe('combat');
  });

  test('should spawn enemy units during combat', async ({ page }) => {
    // Buy and place a unit
    await page.locator('#shop-units .shop-unit').first().click();
    await page.waitForTimeout(100);

    const benchUnit = page.locator('#bench .unit').first();
    await benchUnit.dragTo(page.locator('#cell-2-3'));
    await page.waitForTimeout(100);

    // Start combat
    await page.locator('#fight-button').click();

    // Wait for enemies to spawn
    await page.waitForFunction(() => window.gameState.getEnemyUnits().length > 0, { timeout: 3000 });

    // Verify enemies
    const state = await getGameState(page);
    expect(state.enemyCount).toBeGreaterThan(0);

    // Verify enemy elements visible on enemy grid
    const enemyUnits = page.locator('#enemy-board .enemy-unit');
    const count = await enemyUnits.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should see HP changes during combat', async ({ page }) => {
    // Buy and place a strong unit
    await page.locator('#shop-units .shop-unit').first().click();
    await page.waitForTimeout(100);

    const benchUnit = page.locator('#bench .unit').first();
    await benchUnit.dragTo(page.locator('#cell-0-3')); // Front row
    await page.waitForTimeout(100);

    // Get unit ID for tracking
    const unitId = await page.evaluate(() => {
      const units = window.gameState.getPlayerUnits();
      return units[0]?.id;
    });

    // Start combat
    await page.locator('#fight-button').click();

    // Wait for combat to progress and HP to change
    await page.waitForFunction(() => {
      const units = window.gameState.getPlayerUnits();
      const enemies = window.gameState.getEnemyUnits();
      // Either player or enemy should have taken damage
      const playerDamaged = units.some(u => u.currentHp < u.maxHp);
      const enemyDamaged = enemies.some(e => e.currentHp < e.maxHp);
      return playerDamaged || enemyDamaged;
    }, { timeout: 10000 });

    // Combat is progressing
    console.log('HP changes detected during combat');
  });

  test('should advance round after combat ends', async ({ page }) => {
    // Buy and place a unit
    await page.locator('#shop-units .shop-unit').first().click();
    await page.waitForTimeout(100);

    const benchUnit = page.locator('#bench .unit').first();
    await benchUnit.dragTo(page.locator('#cell-0-3'));
    await page.waitForTimeout(100);

    // Verify round 1
    const initialRound = await page.evaluate(() => window.gameState.getRound());
    expect(initialRound).toBe(1);

    // Start combat
    await page.locator('#fight-button').click();

    // Wait for combat to end and round to advance
    await page.waitForFunction(() => {
      return window.gameState.getRound() > 1 || window.gameState.getPlayerHealth() <= 0;
    }, { timeout: 30000 });

    const finalState = await getGameState(page);
    // Either we advanced to round 2, or we died
    expect(finalState.round > 1 || finalState.health <= 0).toBe(true);
  });

  test('should play multiple rounds successfully', async ({ page }) => {
    // Play 3 rounds
    for (let round = 1; round <= 3; round++) {
      console.log(`Starting round ${round}`);

      // Buy units
      const shopUnits = page.locator('#shop-units .shop-unit');
      const firstUnit = shopUnits.first();
      if (await firstUnit.isVisible()) {
        await firstUnit.click();
        await page.waitForTimeout(100);
      }

      // Place units on board
      const benchUnits = page.locator('#bench .unit');
      const benchCount = await benchUnits.count();
      for (let i = 0; i < benchCount; i++) {
        const unit = page.locator('#bench .unit').first();
        if (await unit.isVisible()) {
          const targetCell = page.locator(`#cell-0-${i}`);
          await unit.dragTo(targetCell);
          await page.waitForTimeout(100);
        }
      }

      // Start combat
      await page.locator('#fight-button').click();

      // Wait for combat to end
      await page.waitForFunction(() => window.gameState.getPhase() === 'prep' || window.gameState.getPlayerHealth() <= 0, { timeout: 30000 });

      const state = await getGameState(page);

      // Check if game is over
      if (state.health <= 0) {
        console.log(`Game over at round ${round}`);
        break;
      }

      console.log(`Round ${round} complete. Health: ${state.health}, Gold: ${state.gold}`);
    }
  });

  test('should show game over when health reaches 0', async ({ page }) => {
    // Force lose by not placing units
    for (let i = 0; i < 10; i++) {
      const state = await getGameState(page);
      if (state.health <= 0) break;

      // Start combat with no units (will lose)
      await page.locator('#fight-button').click();

      // Wait for combat to end
      await page.waitForFunction(() => window.gameState.getPhase() === 'prep' || window.gameState.getPlayerHealth() <= 0, { timeout: 30000 });

      if (await page.evaluate(() => window.gameState.getPlayerHealth() <= 0)) {
        break;
      }
    }

    // Check for game over overlay
    const gameOverOverlay = page.locator('#game-over-overlay');
    await expect(gameOverOverlay).toBeVisible({ timeout: 5000 });
  });

  test('should handle touch events on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Buy unit with touch
    const firstUnit = page.locator('#shop-units .shop-unit').first();
    await firstUnit.tap();
    await page.waitForTimeout(100);

    // Verify purchase
    const state = await getGameState(page);
    expect(state.benchCount).toBe(1);

    // Touch fight button
    await page.locator('#fight-button').tap();

    // Verify combat started
    await page.waitForFunction(() => window.gameState.getPhase() === 'combat', { timeout: 2000 });
  });

  test('should refresh shop for gold', async ({ page }) => {
    // Get initial shop units
    const initialShop = await page.evaluate(() =>
      window.gameState.getShopUnits().map(u => u?.type)
    );

    // Click refresh
    const refreshBtn = page.locator('#refresh-button');
    await refreshBtn.click();
    await page.waitForTimeout(100);

    // Verify gold decreased
    const state = await getGameState(page);
    expect(state.gold).toBe(8); // 10 - 2 refresh cost

    // Shop should have new units (might be same by chance, but usually different)
    const newShop = await page.evaluate(() =>
      window.gameState.getShopUnits().map(u => u?.type)
    );

    // At least verify shop still has 5 units
    expect(newShop.filter(u => u).length).toBe(5);
  });

});
