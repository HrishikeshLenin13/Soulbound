class Player {
  constructor(x, y) {
    // TODO: Set the starting position, health, energy, experience, and blade stage.
  }

  update(deltaTime, input) {
    // TODO: Move with WASD and keep the player within the arena.
  }

  draw(context) {
    // TODO: Draw the player's shape and orient the sword toward the mouse.
  }

  takeDamage(amount) {
    // TODO: Reduce health and signal the end of the run when health reaches zero.
  }

  gainExperience(amount) {
    // TODO: Add experience from defeated enemies and check for level-ups.
  }

  gainEnergy(amount) {
    // TODO: Absorb spiritual energy from defeated enemies up to the player's maximum.
  }
}
