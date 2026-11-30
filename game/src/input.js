// Keyboard and mouse input. Edge-triggered actions are consumed on read().

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let eatFlag = false;
  let buildFlag = null;
  let mouseClicked = false;
  let mouseDown = false;
  let mouseX = 0;
  let mouseY = 0;

  function keyOf(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  function onKeyDown(e) {
    const k = keyOf(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(k);
    if (k === 'Enter' || k === ' ') actions |= ACTION_CONFIRM;
    if (k === 'p' || k === 'Escape') actions |= ACTION_PAUSE;
    if (k === 'm') actions |= ACTION_MUTE;
    if (k === 'r') eatFlag = true;
    if (k === 'b') buildFlag = 'campfire';
    if (k === 'v') buildFlag = 'wall';
    if (k === 'c') buildFlag = 'shelter';
    if (k === 't') buildFlag = 'torch';
  }

  function onKeyUp(e) {
    keys.delete(keyOf(e));
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
  }

  function onMouseDown(e) {
    onMouseMove(e);
    mouseDown = true;
    mouseClicked = true;
  }

  function onMouseUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    read() {
      let moveX = 0;
      let moveY = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) moveX -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) moveX += 1;
      if (keys.has('w') || keys.has('ArrowUp')) moveY -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) moveY += 1;
      const result = {
        moveX,
        moveY,
        gather: keys.has('e'),
        mouseGather: false,
        attack: keys.has(' ') || mouseDown,
        eat: eatFlag,
        build: buildFlag,
        mouseX,
        mouseY,
        mouseClicked,
      };
      eatFlag = false;
      buildFlag = null;
      mouseClicked = false;
      return result;
    },
    takeActions() {
      const bits = actions;
      actions = 0;
      return bits;
    },
  };
}
