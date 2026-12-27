class Enemy {
  constructor(x, y) {
    // TODO: Set the enemy's starting position, speed, and health.
  }

  update(deltaTime, player) {
    // TODO: Follow the player and look for an opening to attack.
  }

  attack(player) {
    // TODO: Telegraph an attack and apply damage if the player is still in range.
  }

  draw(context) {
    // TODO: Draw the enemy and show when it is preparing an attack.
  }
}

class Boss extends Enemy {
  update(deltaTime, player) {
    // TODO: Track the boss phase and decide when to use a special attack.
  }

  attack(player) {
    // TODO: Choose and telegraph a boss attack based on the current phase.
  }
}

function spawnWave(waveNumber) {
  // TODO: Create enemies for the given wave and place them around the arena.
}
