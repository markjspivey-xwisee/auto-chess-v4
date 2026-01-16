# Project Context

## Key Decisions

- Use #id selectors exclusively (lesson from v2 CSS/HTML mismatch bug)
- FIGHT button triggers combat (not timer-based)
- All systems exposed on window.* for testing
- Mobile-first responsive design
- Touch events alongside mouse events

## Patterns

- State manager emits events for UI updates
- Units have: id, name, cost, hp, maxHp, currentHp, attack, attackSpeed, range
- Combat includes movement toward targets (units must reach each other)

## Integration Notes

- gameState.js must load first (others depend on it)
- renderer.js subscribes to gameState events
- combat.js uses both player board and enemy units
- gameLoop.js coordinates shop refresh, enemy spawning, combat triggering
