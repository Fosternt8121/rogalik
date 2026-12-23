// js/input.js

export const input = {
  keys: {},
  mouse: { x: 0, y: 0, down: false },
  touch: {
    active: false,
    moveId: null,
    aimId: null,
    moveStart: { x: 0, y: 0 },
    moveCur: { x: 0, y: 0 },
    aimStart: { x: 0, y: 0 },
    aimCur: { x: 0, y: 0 },
    dashPressed: false
  },
  dashPressed: false,
  isTouch: false
};

export function initInput(canvas) {
  input.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    input.keys[e.code] = true;
    if (e.code === 'Space') input.dashPressed = true;
  });

  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
  });

  window.addEventListener('blur', () => {
    input.keys = {};
    input.mouse.down = false;
    input.touch.active = false;
    input.touch.moveId = null;
    input.touch.aimId = null;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      input.mouse.down = true;
      const r = canvas.getBoundingClientRect();
      input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouse.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    for (const t of e.changedTouches) {
      const x = (t.clientX - r.left) * (canvas.width / r.width);
      const y = (t.clientY - r.top) * (canvas.height / r.height);
      const side = x < canvas.width / 2 ? 'move' : 'aim';
      if (side === 'move' && input.touch.moveId === null) {
        input.touch.moveId = t.identifier;
        input.touch.moveStart = { x, y };
        input.touch.moveCur = { x, y };
      } else if (side === 'aim' && input.touch.aimId === null) {
        input.touch.aimId = t.identifier;
        input.touch.aimStart = { x, y };
        input.touch.aimCur = { x, y };
      }
    }
    input.touch.active = true;
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    for (const t of e.changedTouches) {
      const x = (t.clientX - r.left) * (canvas.width / r.width);
      const y = (t.clientY - r.top) * (canvas.height / r.height);
      if (t.identifier === input.touch.moveId) {
        input.touch.moveCur = { x, y };
      } else if (t.identifier === input.touch.aimId) {
        input.touch.aimCur = { x, y };
      }
    }
  }, { passive: false });

  const endTouch = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === input.touch.moveId) {
        input.touch.moveId = null;
      } else if (t.identifier === input.touch.aimId) {
        input.touch.aimId = null;
      }
    }
    if (input.touch.moveId === null && input.touch.aimId === null) {
      input.touch.active = false;
    }
  };

  canvas.addEventListener('touchend', endTouch, { passive: false });
  canvas.addEventListener('touchcancel', endTouch, { passive: false });
}

export function getMoveVector() {
  let x = 0, y = 0;

  if (input.keys['KeyA'] || input.keys['ArrowLeft']) x -= 1;
  if (input.keys['KeyD'] || input.keys['ArrowRight']) x += 1;
  if (input.keys['KeyW'] || input.keys['ArrowUp']) y -= 1;
  if (input.keys['KeyS'] || input.keys['ArrowDown']) y += 1;

  if (x === 0 && y === 0 && input.touch.moveId !== null) {
    const dx = input.touch.moveCur.x - input.touch.moveStart.x;
    const dy = input.touch.moveCur.y - input.touch.moveStart.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    const dead = 8;
    if (len > dead) {
      const scale = Math.min(1, (len - dead) / 40);
      x = (dx / len) * scale;
      y = (dy / len) * scale;
    }
  }

  return { x, y };
}

export function getAimVector(playerScreenX, playerScreenY) {
  if (input.touch.aimId !== null) {
    const dx = input.touch.aimCur.x - input.touch.aimStart.x;
    const dy = input.touch.aimCur.y - input.touch.aimStart.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len > 6) {
      return { x: dx / len, y: dy / len, active: true };
    }
    return { x: 0, y: 0, active: false };
  }

  const dx = input.mouse.x - playerScreenX;
  const dy = input.mouse.y - playerScreenY;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return { x: 1, y: 0, active: input.mouse.down };
  return { x: dx / len, y: dy / len, active: input.mouse.down || input.touch.aimId !== null };
}

export function consumeDash() {
  if (input.dashPressed) {
    input.dashPressed = false;
    return true;
  }
  return false;
}

export function isShooting() {
  return input.mouse.down || input.touch.aimId !== null;
}
