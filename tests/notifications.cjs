const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  settings.notifications = false;
  queueAchievement("silent");
  settings.notifications = true;
  queueAchievement("one"); queueAchievement("one"); queueAchievement("two");
  updateAchievementQueue(0.1);
  const first = achievementQueue.current === "one" && achievementQueue.pending.length === 1;
  updateAchievementQueue(3.1);
  const second = achievementQueue.current === "two";
  settings.notifications = false; updateAchievementQueue(0.1);
  return first && second && !achievementQueue.current && !achievementQueue.pending.length;
})()`), true);
console.log("Achievement notification checks passed.");
