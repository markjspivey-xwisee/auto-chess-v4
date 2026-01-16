// Placement System - Drag/Drop and Touch Support
// Handles moving units between bench and board

const placement = (function() {
  let draggedUnit = null;
  let dragSource = null; // { type: 'bench'|'board', index/row/col }
  let dragPreview = null;
  let isDragging = false;

  // Create drag preview element
  function createDragPreview(unit) {
    const preview = document.createElement('div');
    preview.id = 'drag-preview';
    preview.className = 'unit';
    preview.setAttribute('data-tier', unit.tier);
    preview.innerHTML = `<span class="unit-name">${unit.name}</span>`;
    document.body.appendChild(preview);
    return preview;
  }

  // Update drag preview position
  function updatePreviewPosition(x, y) {
    if (dragPreview) {
      dragPreview.style.left = x + 'px';
      dragPreview.style.top = y + 'px';
    }
  }

  // Remove drag preview
  function removeDragPreview() {
    if (dragPreview) {
      dragPreview.remove();
      dragPreview = null;
    }
  }

  // Start drag from bench
  function startDragFromBench(slotIndex, unit, x, y) {
    if (gameState.getPhase() !== 'prep') {
      console.log('Cannot move units during combat');
      return;
    }

    draggedUnit = unit;
    dragSource = { type: 'bench', index: slotIndex };
    isDragging = true;

    // Mark source as dragging
    const slotEl = document.getElementById(`bench-slot-${slotIndex}`);
    if (slotEl) {
      const unitEl = slotEl.querySelector('.unit');
      if (unitEl) unitEl.classList.add('dragging');
    }

    dragPreview = createDragPreview(unit);
    updatePreviewPosition(x, y);
  }

  // Start drag from board
  function startDragFromBoard(row, col, unit, x, y) {
    if (gameState.getPhase() !== 'prep') {
      console.log('Cannot move units during combat');
      return;
    }

    draggedUnit = unit;
    dragSource = { type: 'board', row, col };
    isDragging = true;

    // Mark source as dragging
    const cellEl = document.getElementById(`cell-${row}-${col}`);
    if (cellEl) {
      const unitEl = cellEl.querySelector('.unit');
      if (unitEl) unitEl.classList.add('dragging');
    }

    dragPreview = createDragPreview(unit);
    updatePreviewPosition(x, y);
  }

  // Handle drag move
  function onDragMove(x, y) {
    if (!isDragging) return;
    updatePreviewPosition(x, y);
  }

  // End drag
  function endDrag(targetElement) {
    if (!isDragging || !draggedUnit) {
      cleanup();
      return;
    }

    let success = false;

    // Determine drop target
    if (targetElement) {
      const targetId = targetElement.id;

      // Drop on board cell
      if (targetId && targetId.startsWith('cell-')) {
        const row = parseInt(targetElement.dataset.row);
        const col = parseInt(targetElement.dataset.col);
        success = dropOnBoard(row, col);
      }
      // Drop on bench slot
      else if (targetId && targetId.startsWith('bench-slot-')) {
        const slotIndex = parseInt(targetElement.dataset.slot);
        success = dropOnBench(slotIndex);
      }
    }

    if (!success && dragSource) {
      console.log('Invalid drop location, returning unit');
    }

    cleanup();
  }

  // Drop unit on board
  function dropOnBoard(row, col) {
    if (!draggedUnit || !dragSource) return false;

    const board = gameState.getBoard();

    // Check if target is occupied
    if (board[row][col] !== null) {
      console.log('Cell is occupied');
      return false;
    }

    // Remove from source
    if (dragSource.type === 'bench') {
      gameState.removeFromBench(dragSource.index);
    } else if (dragSource.type === 'board') {
      gameState.removeFromBoard(dragSource.row, dragSource.col);
    }

    // Add to board
    gameState.addUnitToBoard(draggedUnit, row, col);
    console.log(`Placed ${draggedUnit.name} at (${row}, ${col})`);
    return true;
  }

  // Drop unit on bench
  function dropOnBench(slotIndex) {
    if (!draggedUnit || !dragSource) return false;

    const bench = gameState.getBench();

    // Check if target is occupied
    if (bench[slotIndex] !== null) {
      console.log('Bench slot is occupied');
      return false;
    }

    // Remove from source
    if (dragSource.type === 'bench') {
      gameState.removeFromBench(dragSource.index);
    } else if (dragSource.type === 'board') {
      gameState.removeFromBoard(dragSource.row, dragSource.col);
    }

    // Add to bench at specific slot
    bench[slotIndex] = draggedUnit;
    gameState.emit('benchChanged', { bench, slot: slotIndex, unit: draggedUnit });
    console.log(`Placed ${draggedUnit.name} on bench slot ${slotIndex}`);
    return true;
  }

  // Cleanup after drag
  function cleanup() {
    // Remove dragging class from source
    if (dragSource) {
      if (dragSource.type === 'bench') {
        const slotEl = document.getElementById(`bench-slot-${dragSource.index}`);
        if (slotEl) {
          const unitEl = slotEl.querySelector('.unit');
          if (unitEl) unitEl.classList.remove('dragging');
        }
      } else if (dragSource.type === 'board') {
        const cellEl = document.getElementById(`cell-${dragSource.row}-${dragSource.col}`);
        if (cellEl) {
          const unitEl = cellEl.querySelector('.unit');
          if (unitEl) unitEl.classList.remove('dragging');
        }
      }
    }

    // Clear drag-over classes
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));

    removeDragPreview();
    draggedUnit = null;
    dragSource = null;
    isDragging = false;
  }

  // Get element at position (for touch)
  function getElementAtPoint(x, y) {
    // Hide preview temporarily to get element underneath
    if (dragPreview) dragPreview.style.display = 'none';
    const element = document.elementFromPoint(x, y);
    if (dragPreview) dragPreview.style.display = '';
    return element;
  }

  // Mouse event handlers
  function handleMouseDown(e) {
    const target = e.target.closest('.unit');
    if (!target) return;

    const parent = target.parentElement;
    if (!parent) return;

    e.preventDefault();

    if (parent.id.startsWith('bench-slot-')) {
      const slotIndex = parseInt(parent.dataset.slot);
      const bench = gameState.getBench();
      const unit = bench[slotIndex];
      if (unit) {
        startDragFromBench(slotIndex, unit, e.clientX, e.clientY);
      }
    } else if (parent.id.startsWith('cell-')) {
      const row = parseInt(parent.dataset.row);
      const col = parseInt(parent.dataset.col);
      const board = gameState.getBoard();
      const unit = board[row][col];
      if (unit) {
        startDragFromBoard(row, col, unit, e.clientX, e.clientY);
      }
    }
  }

  function handleMouseMove(e) {
    if (!isDragging) return;
    e.preventDefault();
    onDragMove(e.clientX, e.clientY);

    // Highlight drop targets
    const target = getElementAtPoint(e.clientX, e.clientY);
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    if (target && (target.id.startsWith('cell-') || target.id.startsWith('bench-slot-'))) {
      target.classList.add('drag-over');
    }
  }

  function handleMouseUp(e) {
    if (!isDragging) return;
    e.preventDefault();
    const target = getElementAtPoint(e.clientX, e.clientY);
    endDrag(target);
  }

  // Touch event handlers
  function handleTouchStart(e) {
    const touch = e.touches[0];
    const target = e.target.closest('.unit');
    if (!target) return;

    const parent = target.parentElement;
    if (!parent) return;

    e.preventDefault();

    if (parent.id.startsWith('bench-slot-')) {
      const slotIndex = parseInt(parent.dataset.slot);
      const bench = gameState.getBench();
      const unit = bench[slotIndex];
      if (unit) {
        startDragFromBench(slotIndex, unit, touch.clientX, touch.clientY);
      }
    } else if (parent.id.startsWith('cell-')) {
      const row = parseInt(parent.dataset.row);
      const col = parseInt(parent.dataset.col);
      const board = gameState.getBoard();
      const unit = board[row][col];
      if (unit) {
        startDragFromBoard(row, col, unit, touch.clientX, touch.clientY);
      }
    }
  }

  function handleTouchMove(e) {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.touches[0];
    onDragMove(touch.clientX, touch.clientY);

    // Highlight drop targets
    const target = getElementAtPoint(touch.clientX, touch.clientY);
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    if (target && (target.id.startsWith('cell-') || target.id.startsWith('bench-slot-'))) {
      target.classList.add('drag-over');
    }
  }

  function handleTouchEnd(e) {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.changedTouches[0];
    const target = getElementAtPoint(touch.clientX, touch.clientY);
    endDrag(target);
  }

  // Initialize placement system
  function init() {
    // Mouse events
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    // Touch events
    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd, { passive: false });

    console.log('Placement system initialized');
  }

  // Disable placement (during combat)
  function disable() {
    // Placement checks phase internally
  }

  // Enable placement (during prep)
  function enable() {
    // Placement checks phase internally
  }

  return {
    init,
    disable,
    enable,
    isDragging: () => isDragging
  };
})();

// Expose on window for testing
window.placement = placement;
