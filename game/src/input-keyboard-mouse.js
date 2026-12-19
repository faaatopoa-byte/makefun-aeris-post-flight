// Keyboard and mouse together: WASD/arrows fly, mouse position banks and
// pitches gently, Shift boosts, F drops a decoy flare, H runs silent, C
// swaps chase and cockpit, Space drops cargo, P pauses, M mutes.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys, mouseX: 0.5, mouseY: 0.5, mouseDown: false, clicked: null,
    get left() { return keys.has("a") || keys.has("arrowleft"); },
    get right() { return keys.has("d") || keys.has("arrowright"); },
    get climb() { return keys.has("arrowup"); },
    get dive() { return keys.has("arrowdown"); },
    get throttleUp() { return keys.has("w"); },
    get throttleDown() { return keys.has("s"); },
    get boost() { return keys.has("shift"); },
    get brake() { return keys.has("b"); },
    get mouseBank() { return this.mouseDown ? (this.mouseX - 0.5) * 1.5 : 0; },
    get mousePitch() { return this.mouseDown ? (0.5 - this.mouseY) * 0.9 : 0; },
  };
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    keys.add(key === " " ? "space" : key);
    input.pressed = key === " " ? "space" : key;
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    keys.delete(key === " " ? "space" : key);
  });
  const locate = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) / rect.width;
    input.mouseY = (event.clientY - rect.top) / rect.height;
    return { x: input.mouseX * canvas.width, y: input.mouseY * canvas.height };
  };
  canvas.addEventListener("pointermove", locate);
  canvas.addEventListener("pointerdown", (event) => { input.mouseDown = true; input.clicked = locate(event); });
  window.addEventListener("pointerup", () => { input.mouseDown = false; });
  input.takeClick = () => { const click = input.clicked; input.clicked = null; return click; };
  input.takePressed = () => { const pressed = input.pressed; input.pressed = null; return pressed; };
  return input;
}

export const CONTROL_LINES = [
  "W / S throttle      A / D bank      ↑ / ↓ pitch",
  "Hold mouse to steer   Shift boost   B brake",
  "F decoy flare   H silent running   Space drop cargo",
  "C cockpit / chase   G gear   P pause   M mute",
];
