// Real mouse and keyboard input over CDP (CONTRACT.md §7).
//
// A click is a move, press and release at a point, and a drag moves between the
// press and the release; a key press is a key-down and key-up carrying the key's
// code, so the page sees the same events a user would produce. Chrome turns
// those mouse events into a native drag itself, drag events and dataTransfer
// included, as long as Input.setInterceptDrags is off.
//
// Private to the implementation: only cli.mjs is a command.

const KEY_DEFS = {
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13, text: '\r' },
  Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
  Backspace: { key: 'Backspace', code: 'Backspace', keyCode: 8 },
  Delete: { key: 'Delete', code: 'Delete', keyCode: 46 },
  Space: { key: ' ', code: 'Space', keyCode: 32, text: ' ' },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  Home: { key: 'Home', code: 'Home', keyCode: 36 },
  End: { key: 'End', code: 'End', keyCode: 35 },
  PageUp: { key: 'PageUp', code: 'PageUp', keyCode: 33 },
  PageDown: { key: 'PageDown', code: 'PageDown', keyCode: 34 },
};

// Past the few pixels a browser or a drag library ignores as a shaky click.
const DRAG_START_PX = 10;

function keyDef(key) {
  if (Object.hasOwn(KEY_DEFS, key)) {
    return KEY_DEFS[key];
  }
  const upper = key.toUpperCase();
  const keyCode = /^[A-Z0-9]$/.test(upper) ? upper.charCodeAt(0) : 0;
  return { key, keyCode, text: key };
}

/** Left-click at a point in CSS pixels. */
export async function clickAt(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

/** Press the left button at `from` and move enough for the page to start a drag. */
export async function pickUp(cdp, from) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...from });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...from, button: 'left', clickCount: 1 });
  await moveHeld(cdp, { x: from.x + DRAG_START_PX, y: from.y + DRAG_START_PX });
}

/** Move to a point with the left button held. */
export async function moveHeld(cdp, point) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point, button: 'left', buttons: 1 });
}

/** Release the left button at a point. */
export async function release(cdp, point) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
}

/** Press and release one named key or printable character. */
export async function pressKey(cdp, key) {
  const def = keyDef(key);
  const base = { key: def.key, code: def.code, windowsVirtualKeyCode: def.keyCode, nativeVirtualKeyCode: def.keyCode };
  await cdp.send('Input.dispatchKeyEvent', { type: def.text ? 'keyDown' : 'rawKeyDown', ...base, text: def.text, unmodifiedText: def.text });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

/** Insert text at the focused element as typed input. */
export async function insertText(cdp, text) {
  await cdp.send('Input.insertText', { text });
}
