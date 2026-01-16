// Unit Definitions and Factory
// Defines all unit types with stats and provides factory function

let unitIdCounter = 0;

const unitTypes = {
  // Tier 1 - Cost 1
  warrior: {
    name: 'Warrior',
    cost: 1,
    hp: 100,
    attack: 10,
    attackSpeed: 1.0,
    range: 1,
    tier: 1
  },
  archer: {
    name: 'Archer',
    cost: 1,
    hp: 60,
    attack: 15,
    attackSpeed: 1.2,
    range: 3,
    tier: 1
  },

  // Tier 2 - Cost 2
  knight: {
    name: 'Knight',
    cost: 2,
    hp: 150,
    attack: 12,
    attackSpeed: 0.8,
    range: 1,
    tier: 2
  },
  mage: {
    name: 'Mage',
    cost: 2,
    hp: 50,
    attack: 25,
    attackSpeed: 0.9,
    range: 4,
    tier: 2
  },

  // Tier 3 - Cost 3
  berserker: {
    name: 'Berserker',
    cost: 3,
    hp: 120,
    attack: 20,
    attackSpeed: 1.5,
    range: 1,
    tier: 3
  },
  sniper: {
    name: 'Sniper',
    cost: 3,
    hp: 40,
    attack: 35,
    attackSpeed: 0.7,
    range: 5,
    tier: 3
  },

  // Tier 4 - Cost 4
  paladin: {
    name: 'Paladin',
    cost: 4,
    hp: 200,
    attack: 15,
    attackSpeed: 0.9,
    range: 1,
    tier: 4
  },
  assassin: {
    name: 'Assassin',
    cost: 4,
    hp: 70,
    attack: 30,
    attackSpeed: 2.0,
    range: 1,
    tier: 4
  },

  // Tier 5 - Cost 5
  dragon: {
    name: 'Dragon',
    cost: 5,
    hp: 250,
    attack: 40,
    attackSpeed: 1.0,
    range: 2,
    tier: 5
  }
};

// Factory function to create unit instances
function createUnit(type) {
  const template = unitTypes[type];
  if (!template) {
    console.error(`Unknown unit type: ${type}`);
    return null;
  }

  unitIdCounter++;

  return {
    id: `unit-${unitIdCounter}`,
    type: type,
    name: template.name,
    cost: template.cost,
    hp: template.hp,
    maxHp: template.hp,
    currentHp: template.hp,
    attack: template.attack,
    attackSpeed: template.attackSpeed,
    range: template.range,
    tier: template.tier,
    // Combat state
    x: 0,
    y: 0,
    targetId: null,
    lastAttackTime: 0
  };
}

// Utility: Get random unit type (weighted by tier)
function getRandomUnitType() {
  const types = Object.keys(unitTypes);
  const weights = types.map(t => {
    const tier = unitTypes[t].tier;
    // Higher tier = less common
    return Math.max(1, 6 - tier);
  });

  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;

  for (let i = 0; i < types.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return types[i];
    }
  }
  return types[0];
}

// Utility: Get unit types by cost
function getUnitTypesByCost(cost) {
  return Object.entries(unitTypes)
    .filter(([_, unit]) => unit.cost === cost)
    .map(([type, _]) => type);
}

// Utility: Get all unit type names
function getAllUnitTypes() {
  return Object.keys(unitTypes);
}

// Expose on window for testing
window.unitTypes = unitTypes;
window.createUnit = createUnit;
window.getRandomUnitType = getRandomUnitType;
window.getUnitTypesByCost = getUnitTypesByCost;
window.getAllUnitTypes = getAllUnitTypes;
