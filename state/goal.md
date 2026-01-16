# Goal: Production-Ready Auto Chess Game

Build a browser-based auto chess battler game that is:

1. **Production-ready** for retail consumer gamers
2. **Mobile-friendly** with touch support
3. **Fully playable** end-to-end:
   - Buy units from shop
   - Place units on board (drag/drop + touch)
   - Click FIGHT button to trigger combat
   - Watch units battle with visible HP changes
   - Round advances after combat
   - Win/lose conditions work

## Critical Requirements

- Use #id selectors consistently (no .class mismatches)
- FIGHT BUTTON must trigger combat (not timer-based)
- All game systems exposed on window.* for testing
- Touch events alongside mouse events
- Mobile-first responsive CSS

## What Must Work

A user must be able to:
1. Load the game and see shop with units
2. Click a shop unit to buy it (gold decreases, unit appears on bench)
3. Drag unit from bench to board
4. Click FIGHT button
5. See enemy units appear
6. Watch combat happen (units attack each other)
7. See HP change after combat
8. See round advance to next prep phase
9. Repeat until win or lose

## Files to Create

- src/index.html - Game HTML with #id selectors
- src/styles.css - Mobile-first CSS
- src/gameState.js - Central state manager
- src/units.js - Unit definitions
- src/shop.js - Shop system
- src/placement.js - Drag/drop + touch
- src/enemyAI.js - Enemy spawning
- src/combat.js - Combat with movement
- src/gameLoop.js - Game flow controller
- src/renderer.js - UI updates
- tests/gameplay-test.js - Playwright tests that ACTUALLY PLAY the game
