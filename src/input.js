export function attachInputHandlers({ canvas, onAction }) {
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerActive = false;
  let lastTapTime = 0;

  function handleKeyDown(e) {
    if (
      e.target &&
      (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)
    ) {
      return;
    }

    const code = e.code;
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;

    if (code === 'ArrowLeft' || code === 'KeyA') onAction('left');
    else if (code === 'ArrowRight' || code === 'KeyD') onAction('right');
    else if (code === 'ArrowUp' || code === 'KeyW') onAction('jump');
    else if (code === 'ArrowDown' || code === 'KeyS') onAction('roll');
    else if (code === 'Space') onAction('hoverboard');
    else if (code === 'KeyE') onAction('headstart');
    else if (code === 'KeyQ') onAction('booster');
    else if (code === 'KeyP' || code === 'Escape') onAction('pause');
    else if (code === 'Enter') onAction('confirm');
  }

  function handlePointerDown(e) {
    pointerActive = true;
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
  }

  function handlePointerMove(e) {
    if (!pointerActive) return;
    const dx = e.clientX - pointerStartX;
    const dy = e.clientY - pointerStartY;
    const threshold = 28;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    pointerActive = false;
    if (Math.abs(dx) > Math.abs(dy)) {
      onAction(dx > 0 ? 'right' : 'left');
    } else {
      onAction(dy < 0 ? 'jump' : 'roll');
    }
  }

  function handlePointerUp() {
    if (!pointerActive) return;
    pointerActive = false;
    const now = performance.now();
    if (now - lastTapTime < 280) {
      onAction('hoverboard');
      lastTapTime = 0;
    } else {
      lastTapTime = now;
    }
  }

  function handleDoubleClick() {
    onAction('hoverboard');
  }

  window.addEventListener('keydown', handleKeyDown);
  canvas.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('dblclick', handleDoubleClick);

  return () => {
    window.removeEventListener('keydown', handleKeyDown);
    canvas.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    canvas.removeEventListener('dblclick', handleDoubleClick);
  };
}
