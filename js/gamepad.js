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
    const length = Math.hypot(x, y);
    return length > 1 ? { x: x / length, y: y / length } : { x, y };
  }
  return {
    index: pad.index,
    move: stick(axis(0), axis(1)),
    aim: stick(axis(2), axis(3)),
    buttons: Array.from(pad.buttons || [], button => Boolean(button && button.pressed)),
  };
}
