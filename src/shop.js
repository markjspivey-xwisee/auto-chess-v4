// Shop System
// Manages shop display, buying units, and refreshing

const shop = (function() {
  const SHOP_SIZE = 5;
  const REFRESH_COST = 2;

  let shopUnits = [];

  // Generate random shop units
  function generateShop() {
    shopUnits = [];
    for (let i = 0; i < SHOP_SIZE; i++) {
      const type = getRandomUnitType();
      shopUnits.push({
        slot: i,
        type: type,
        unit: unitTypes[type]
      });
    }
    gameState.setShopUnits(shopUnits);
    return shopUnits;
  }

  // Buy unit from shop
  function buyUnit(slotIndex) {
    if (slotIndex < 0 || slotIndex >= shopUnits.length) {
      console.log('Invalid shop slot');
      return false;
    }

    const shopItem = shopUnits[slotIndex];
    if (!shopItem) {
      console.log('Shop slot is empty');
      return false;
    }

    const cost = shopItem.unit.cost;
    if (gameState.getGold() < cost) {
      console.log('Not enough gold');
      return false;
    }

    // Check if bench has space
    const bench = gameState.getBench();
    const hasSpace = bench.some(slot => slot === null);
    if (!hasSpace) {
      console.log('Bench is full');
      return false;
    }

    // Spend gold
    if (!gameState.spendGold(cost)) {
      return false;
    }

    // Create unit and add to bench
    const newUnit = createUnit(shopItem.type);
    const benchSlot = gameState.addUnitToBench(newUnit);

    if (benchSlot === -1) {
      // Refund if couldn't add
      gameState.addGold(cost);
      return false;
    }

    // Remove from shop
    shopUnits[slotIndex] = null;
    gameState.setShopUnits([...shopUnits]);

    console.log(`Bought ${newUnit.name} for ${cost}g, placed in bench slot ${benchSlot}`);
    return true;
  }

  // Refresh shop (costs gold)
  function refreshShop() {
    if (gameState.getGold() < REFRESH_COST) {
      console.log('Not enough gold to refresh');
      return false;
    }

    gameState.spendGold(REFRESH_COST);
    generateShop();
    console.log('Shop refreshed');
    return true;
  }

  // Free refresh (at round start)
  function freeRefresh() {
    generateShop();
    console.log('Shop refreshed (free)');
  }

  // Get current shop units
  function getShopUnits() {
    return shopUnits;
  }

  // Initialize shop
  function init() {
    generateShop();

    // Bind refresh button
    const refreshBtn = document.getElementById('refresh-button');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', refreshShop);
      refreshBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        refreshShop();
      });
    }
  }

  return {
    init,
    generateShop,
    buyUnit,
    refreshShop,
    freeRefresh,
    getShopUnits,
    REFRESH_COST
  };
})();

// Expose on window for testing
window.shop = shop;
