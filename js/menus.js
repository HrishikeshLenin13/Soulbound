// Native buttons provide focus and screen-reader access to the Canvas menus.
function menuActions(state) {
  switch (state.mode) {
    case "title": return [
      ["Classic", "1"], ["Adventure", "2"], ["Endless", "3"],
      ["Start " + state.runType, "Enter"], ["Settings", "o"],
      ["Appearances", "v"], ["Records", "h"], ["Toggle challenge", "c"],
    ];
    case "paused": return [["Resume", "p"], ["Settings", "o"], ["Return to title", "t"]];
    case "settings": return [
      ["Volume down", "ArrowLeft"], ["Volume up", "ArrowRight"],
      ["Ambience down", "["], ["Ambience up", "]"], ["Toggle screen shake", "s"],
      ["Toggle reduced motion", "m"], ["Toggle notifications", "n"],
      ["Toggle music", "j"], ["Toggle effects", "k"], ["Back", "o"],
    ];
    case "upgrade": return state.choices.map((choice, i) => [choice.label + ". " + choice.description, String(i + 1)]);
    case "cosmetics": return [["Previous category", "ArrowUp"], ["Next item", "ArrowRight"],
      ["Previous item", "ArrowLeft"], ["Equip selected", "Enter"], ["Back", "Escape"]];
    case "records": return [["Previous mode", "ArrowLeft"], ["Next mode", "ArrowRight"],
      ["Previous realm", "ArrowUp"], ["Next realm", "ArrowDown"], ["Back", "Escape"]];
    case "gameover":
    case "victory": return [["Restart", "r"], ["Run summary", "u"], ["Title", "t"]];
    default: return [];
  }
}

let menuSignature = "";
function syncMenuControls() {
  const panel = document.getElementById("menu-controls");
  if (!panel) return;
  const actions = menuActions(game);
  const signature = game.mode + JSON.stringify(actions);
  if (signature === menuSignature) return;
  menuSignature = signature;
  const hadFocus = panel.contains(document.activeElement);
  panel.replaceChildren();
  panel.hidden = !actions.length;
  if (!actions.length) {
    if (hadFocus) canvas.focus();
    return;
  }
  const heading = document.createElement("p");
  heading.textContent = "Game menu · " + game.mode;
  panel.appendChild(heading);
  for (const [label, key] of actions) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => {
      handleKeyDown({ key, repeat: false, preventDefault() {} });
      syncMenuControls();
      if (!panel.hidden) panel.querySelector("button")?.focus();
    });
    panel.appendChild(button);
  }
  if (hadFocus) panel.querySelector("button")?.focus();
}
