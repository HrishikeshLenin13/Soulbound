// Native buttons provide focus and screen-reader access to the Canvas menus.
function menuActions(state) {
  if(state.mode==="spirit-operations")return [["Previous operation","ArrowUp"],["Next operation","ArrowDown"],["Open","Enter"],["Back","Escape"]];
  if(state.mode==="spirit-profile")return [["Previous run","ArrowLeft"],["Next run","ArrowRight"],["Back","Escape"]];
  if(state.mode==="spirit-endgame")return [["Previous operation","ArrowUp"],["Next operation","ArrowDown"],["Deploy","Enter"],["Back","Escape"]];
  if(state.mode==="spirit-save")return [["Export","e"],["Import","i"],["Back","Escape"]];
  if(state.mode==="spirit-import")return [["Confirm import","Enter"],["Cancel","Escape"]];
  if(state.mode==="spirit-atlas")return [["Previous territory","ArrowLeft"],["Next territory","ArrowRight"],["Back","Escape"]];
  if(state.mode==="spirit-diplomacy")return [["Previous envoy","ArrowLeft"],["Next envoy","ArrowRight"],["Negotiate","Enter"],["Back","Escape"]];
  if(state.mode==="spirit-mastery")return [["Previous weapon","ArrowUp"],["Next weapon","ArrowDown"],["Change branch","ArrowRight"],["Select art","Enter"],["Equip sword","e"],["Back","Escape"]];
  if(state.mode==="spirit-story")return [["Previous chapter","ArrowLeft"],["Next chapter","ArrowRight"],["Change decision","ArrowDown"],["Search","f"],["Deploy","Enter"],["Back","Escape"]];
  if(state.mode==="spirit-gear")return [["Previous item","ArrowUp"],["Next item","ArrowDown"],["Previous filter","ArrowLeft"],["Next filter","ArrowRight"],["Craft","c"],["Enhance","u"],["Equip","Enter"],["Switch preset","p"],["Save preset","s"],["Load preset","l"],["Back","Escape"]];
  if(state.mode==="spirit-war")return [["Previous row","ArrowUp"],["Next row","ArrowDown"],["Previous option","ArrowLeft"],["Next option","ArrowRight"],["Deploy","Enter"],["Battlefield","v"],["Operations","o"],["Back","Escape"]];
  if(state.mode==="world-loadout")return [["Previous category","ArrowUp"],["Next category","ArrowDown"],["Previous option","ArrowLeft"],["Next option","ArrowRight"],["Back","Escape"]];
  if(state.mode.startsWith("world-"))return worldMenuActions(state);
  switch (state.mode) {
    case "controls":return [["Return","Escape"],...(state.tutorial?[["Skip tutorial","t"]]:[])];
    case "tutorial-complete":return [["Start Adventure","Enter"],["Title","Escape"]];
    case "lab-setup":return [["Previous field","ArrowUp"],["Next field","ArrowDown"],["Previous value","ArrowLeft"],["Next value","ArrowRight"],["Start","Enter"],["Back","Escape"]];
    case "build-summary":return [["Previous","ArrowLeft"],["Next","ArrowRight"],["Back","Escape"]];
    case "challenge-setup":return [["Previous","ArrowUp"],["Next","ArrowDown"],["Start","Enter"],["Back","Escape"]];
    case "raid-setup":return [["Previous boss","ArrowUp"],["Next boss","ArrowDown"],["Easier","ArrowLeft"],["Harder","ArrowRight"],["Toggle modifier","m"],["Toggle practice","p"],["Start raid","Enter"],["Back","Escape"]];
    case "forge":return [["Previous","ArrowUp"],["Next","ArrowDown"],["Previous action","ArrowLeft"],["Next action","ArrowRight"],["Change affix","a"],["Confirm","Enter"],["Back","Escape"]];
    case "expedition-setup":return [["Change layout","ArrowRight"],["New seed","n"],["Paste code","c"],["Start expedition","Enter"],["Back","Escape"]];
    case "replay-menu":return [["Toggle recording","r"],["Watch last replay","Enter"],["Analytics","ArrowRight"],["Back","Escape"]];
    case "title": return [
      ["Classic", "1"], ["Adventure", "2"], ["Endless", "3"], ["New dungeon", "4"], ...(state.hasDungeonSave ? [["Continue dungeon", "5"]] : []),
      ["Combat records", "d"], ["Weapon loadout", "i"], ["Challenges","9"], ["Spirit raids","8"], ["New expedition", "6"], ...(state.hasExpeditionSave?[["Continue expedition","7"]]:[]), ["World Beyond", "j"], ["Spirit War", ";"], ["Tournament", "u"], ["Rival practice", "k"],
      ["Start " + state.runType, "Enter"], ["Settings", "o"],
      ["Beginner tutorial", "F1"], ["Spiritual Armory", "F4"], ["Sword paths", "w"], ["Awakening mastery", "m"], ["Combat laboratory","0"], ["Training arena", "z"], ["Awakening trials", "l"], ["Artwork preview", "x"], ["Appearances", "v"], ["Records", "h"], ["Toggle challenge", "c"],
    ];
    case "trials": return [["Previous trial","ArrowUp"],["Next trial","ArrowDown"],["Previous difficulty","ArrowLeft"],["Next difficulty","ArrowRight"],["Start trial","Enter"],["Back","Escape"]];
    case "art-preview": return [["Previous weapon","ArrowUp"],["Next weapon","ArrowDown"],["Previous form","ArrowLeft"],["Next form","ArrowRight"],["Back","Escape"]];
    case "weapons": return [["Previous sword","ArrowUp"],["Next sword","ArrowDown"],["Equip sword","Enter"],["Back","Escape"]];
    case "mastery": return [["Previous mastery","ArrowUp"],["Next mastery","ArrowDown"],["Cycle unlocked color","c"],["Back","Escape"]];
    case "paused": return [["Resume", "p"], ["Controls","F1"], ["Build summary","v"], ...(state.dungeon ? [["Inventory", "i"], ["Skill tree", "y"]] : []), ["Settings", "o"], ["Return to title", "t"]];
    case "dialogue": return [["Continue", "Enter"], ["Leave", "Escape"]];
    case "quests":
    case "shop": return [["Previous", "ArrowUp"], ["Next", "ArrowDown"], ["Accept / Claim / Buy", "Enter"], ["Close", "Escape"]];
    case "map": return [["Close map", "Escape"]];
    case "skills": return [["Previous branch", "ArrowLeft"], ["Next branch", "ArrowRight"], ["Previous skill", "ArrowUp"], ["Next skill", "ArrowDown"], ["Purchase skill", "Enter"], ["Close skill tree", "Escape"]];
    case "inventory": return [["Previous item", "ArrowUp"], ["Next item", "ArrowDown"],
      ["Equip or use", "Enter"], ["Unequip", "u"], ["Forge","c"], ["Sort","s"], ["Filter","f"], ["Close inventory", "Escape"]];
    case "settings": return [
      ["Volume down", "ArrowLeft"], ["Volume up", "ArrowRight"],
      ["Ambience down", "["], ["Ambience up", "]"], ["Screen shake " + (settings.shake ? "on" : "off"), "s"],
      ["Reduced motion " + (settings.reducedMotion ? "on" : "off"), "m"], ["Notifications " + (settings.notifications ? "on" : "off"), "n"],
      ["Music " + (settings.musicMuted ? "muted" : "on"), "j"], ["Effects " + (settings.effectsMuted ? "muted" : "on"), "k"], ["Back", "o"],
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

function menuStatus(state) {
  if(state.mode==="spirit-operations")return WAR_OPERATIONS[state.warOperation][0];
  if(state.mode==="spirit-endgame")return WAR_ENDGAMES[state.warEndgame].name;
  if(state.mode==="spirit-atlas")return WORLD_REGIONS[state.warRegion].name;
  if(state.mode==="spirit-diplomacy")return WAR_FACTIONS[state.warEnvoy].name;
  if(state.mode==="spirit-mastery")return AWAKENING_PATHS[state.warPath].name+" · "+WAR_TECHNIQUES[AWAKENING_PATHS[state.warPath].id][state.warBranch*2];
  if(state.mode==="spirit-story")return WAR_STORY[state.warChapter]?.name||"Journal";
  if(state.mode==="spirit-gear")return spiritGearStatus();
  if(state.mode==="spirit-war")return spiritMenuStatus();
  if(state.mode==="expedition-setup")return expeditionCode(state.expeditionSetup.seed,state.expeditionSetup.algorithm);
  if(state.mode==="replay-menu")return "Recording "+(replayEnabled()?"on":"off")+(readReplay()?" · replay available":" · no replay");
  if(state.mode==="world-loadout")return "Loadout category "+["Blade","Blast","Transformation"][state.loadoutRow];
  if(state.mode.startsWith("world-"))return worldMenuStatus(state);
  if (state.mode === "trials") return trialMenuStatus();
  if (state.mode === "art-preview") return AWAKENING_PATHS[state.artSelection].name + " · " + ["Sealed","Awakened","Ultimate"][state.artForm];
  if (["weapons","mastery"].includes(state.mode)) return awakeningMenuStatus();
  if (state.mode === "title") return "Selected mode: " + state.runType+" · "+(MODE_DESCRIPTIONS[state.runType]||"");
  if (state.mode === "settings") return "Effects volume " + Math.round(settings.volume * 100) +
    " percent. Ambience " + Math.round(settings.ambience * 100) + " percent.";
  if (state.mode === "dialogue") {
    const npc = SANCTUARY_NPCS[state.serviceNpc];
    return npc.name + ". " + npc.role + ". " + npc.line;
  }
  if (state.mode === "quests" || state.mode === "shop") return serviceRows()[state.serviceSelection] || "";
  if (state.mode === "skills") {
    const skill = DUNGEON_SKILLS[state.skillSelection];
    return skill.name + ". " + skill.stat + " +" + skill.value + ". Cost " + skill.cost +
      ". Requires " + (skill.requires.map(id => DUNGEON_SKILLS[id].name).join(", ") || "none");
  }
  if (state.mode === "inventory") {
    const entry = visibleInventoryEntries(state.dungeon.inventory)[state.inventoryIndex];
    return entry ? entry.item.name + ". " + describeItemStats(entry.item) : "Empty inventory";
  }
  if (state.mode === "cosmetics") {
    const item = state.cosmeticCategory ? TRAIL_STYLES[state.trailSelection] : COSMETICS[state.cosmeticSelection];
    return item.name + ". " + (item.requirement(state.profile) ? "Unlocked" : "Locked. " + item.unlock);
  }
  if (state.mode === "records") {
    const mode = ["classic", "adventure", "endless"][state.recordMode];
    const realm = mode === "classic" ? -1 : state.recordRealm;
    const record = state.profile.realmRecords[mode + ":" + realm];
    return mode + ", " + (realm < 0 ? "Classic arena" : REALMS[realm].name) +
      (record ? ". Best score " + record.score + ", wave " + record.wave : ". No record yet");
  }
  return "";
}

let menuSignature = "";
function syncMenuControls() {
  const panel = document.getElementById("menu-controls");
  if (!panel) return;
  const actions = menuActions(game);
  const status = menuStatus(game);
  const signature = game.mode + JSON.stringify(actions) + status;
  if (signature === menuSignature) return;
  menuSignature = signature;
  const hadFocus = panel.contains(document.activeElement);
  const focusedKey = hadFocus ? document.activeElement.dataset.action : null;
  const previousMode = panel.dataset.mode;
  panel.dataset.mode = game.mode;
  const live = document.getElementById("menu-status");
  if (live) live.textContent = status;
  panel.replaceChildren();
  panel.hidden = !actions.length;
  if (!actions.length) {
    if (hadFocus) canvas.focus();
    return;
  }
  const heading = document.createElement("p");
  const warTitles={"spirit-war":"Command board","spirit-operations":"War operations","spirit-atlas":"Territory atlas",
    "spirit-gear":"War forge","spirit-story":"War journal","spirit-mastery":"War mastery",
    "spirit-endgame":"Endgame operations","spirit-profile":"Service record","spirit-save":"War save",
    "spirit-import":"Confirm import","spirit-diplomacy":"Diplomatic dispatch"};
  heading.textContent = (warTitles[game.mode]||(game.mode==="title"?"Select a mode or tool":"Game menu · "+game.mode)) + (status ? " · " + status : "");
  panel.appendChild(heading);
  const groups={Classic:"Arena modes","Combat records":"Challenges and raids","World Beyond":"World and war",
    ["Start "+game.runType]:"Play and settings","Beginner tutorial":"Training and armory"};
  let buttonTarget=panel;
  for (const [label, key] of actions) {
    if(game.mode==="title"&&groups[label]){
      buttonTarget=document.createElement("section");buttonTarget.className="menu-section";
      const group=document.createElement("p");group.className="menu-group";group.textContent=groups[label];
      buttonTarget.appendChild(group);panel.appendChild(buttonTarget);
    }
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = key;
    button.textContent = label;
    if(game.mode==="title"){
      const description=MODE_DESCRIPTIONS[["1","2","3","4"][Number(key)-1]]||MODE_DESCRIPTIONS[key];
      if(description)button.title=description;
    }
    button.addEventListener("click", () => {
      handleKeyDown({ key, repeat: false, preventDefault() {} });
      syncMenuControls();

    });
    buttonTarget.appendChild(button);
  }
  if (hadFocus) {
    const buttons = Array.from(panel.querySelectorAll("button"));
    const target = previousMode === game.mode && buttons.find(button => button.dataset.action === focusedKey);
    (target || buttons[0])?.focus();
  }
}
