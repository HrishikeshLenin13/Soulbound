// Scale the usable travel outside a circular dead zone to the full unit range.
function filterStick(x, y, deadZone = 0.18) {
  const length = Math.hypot(x, y);
  if (!Number.isFinite(length) || length <= deadZone) return { x: 0, y: 0 };
  const strength = (Math.min(1, length) - deadZone) / (1 - deadZone);
  return { x: x / length * strength, y: y / length * strength };
}

// Standard-layout gamepads only. Browser slots may be null after a disconnect.
function readGamepad(navigation) {
  if (!navigation || typeof navigation.getGamepads !== "function") return null;
  let pads;
  try { pads = navigation.getGamepads(); } catch { return null; }
  const pad = Array.from(pads || []).find(item => item && item.connected && item.mapping === "standard");
  if (!pad) return null;
  function axis(index) {
    const value = pad.axes[index];
    return Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
  }
  function stick(x, y) {
    return filterStick(x, y);
  }
  return {
    index: pad.index,
    move: stick(axis(0), axis(1)),
    aim: stick(axis(2), axis(3)),
    buttons: Array.from(pad.buttons || [], button => Boolean(button && button.pressed)),
  };
}
