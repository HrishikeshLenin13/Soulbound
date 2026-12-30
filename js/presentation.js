// Presentation palettes are independent of collision, spawn and combat definitions.
const INK = "#292d32", PAPER = "#f4f1e8", STEEL = "#475f71", BRONZE = "#796232";
const DISPLAY_FONT = '"Iowan Old Style", "Palatino Linotype", Georgia, serif';
const GROUND_COLORS = {
  stone: ["#bcb49f", "#d0c7b0", "#776e5c"],
  leaf: ["#a3aa91", "#b9bda1", "#5c6b54"],
  ice: ["#aebfc0", "#c7d0cb", "#657b7f"],
  rift: ["#b6a599", "#d0bdb0", "#7e6059"],
  star: ["#bdb6a5", "#d4cdbb", "#7c745e"],
};

function paintGround(context, motif) {
  const [base, light, shade] = GROUND_COLORS[motif] || GROUND_COLORS.stone;
  // Local seeded generator keeps art independent of encounter and replay randomness.
  let seed = 1793;
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const wash = context.createRadialGradient(400, 190, 65, 560, 320, 690);
  wash.addColorStop(0, light);
  wash.addColorStop(1, base);
  context.fillStyle = wash;
  context.fillRect(0, 0, 960, 540);
  // Broken terraces frame the fighting space. They are scenery outside the collision system.
  context.save();
  context.fillStyle = shade;
  context.globalAlpha = .22;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(960, 0);
  context.lineTo(960, 31);
  context.quadraticCurveTo(800, 54, 667, 33);
  context.quadraticCurveTo(440, 13, 276, 47);
  context.quadraticCurveTo(116, 69, 0, 45);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(0, 497);
  context.quadraticCurveTo(156, 472, 252, 500);
  context.quadraticCurveTo(439, 539, 578, 511);
  context.quadraticCurveTo(763, 474, 960, 486);
  context.lineTo(960, 540);
  context.lineTo(0, 540);
  context.closePath();
  context.fill();
  context.restore();
  context.lineWidth = 1;
  for (let i = 0; i < 1350; i++) {
    const x = sample() * 960, y = sample() * 540;
    context.globalAlpha = .04 + sample() * .13;
    context.fillStyle = i % 3 ? shade : PAPER;
    context.fillRect(x, y, 1 + sample() * 7, .6 + sample() * 1.2);
  }
  for (let i = 0; i < 120; i++) {
    const x = sample() * 960, y = sample() * 540;
    if (x > 105 && x < 855 && y > 95 && y < 445 && i % 8) continue;
    const scale = 3 + sample() * 10;
    context.strokeStyle = shade;
    context.globalAlpha = .25 + sample() * .2;
    context.beginPath();
    if (motif === "leaf") {
      for (let blade = -2; blade <= 2; blade++) {
        context.moveTo(x, y);
        context.quadraticCurveTo(x + blade * scale * .4, y - scale, x + blade * scale, y - scale * (1.7 - Math.abs(blade) * .33));
      }
    } else if (motif === "ice" || motif === "rift") {
      context.moveTo(x - scale * 1.5, y + scale * .5);
      context.lineTo(x - scale * .4, y);
      context.lineTo(x + scale * .3, y + scale * .27);
      context.lineTo(x + scale * 1.5, y - scale * .65);
      context.moveTo(x + scale * .3, y + scale * .27);
      context.lineTo(x + scale * .64, y + scale);
    } else {
      context.moveTo(x - scale, y + 2);
      context.lineTo(x - scale * .65, y - scale * .45);
      context.lineTo(x + scale * .55, y - scale * .65);
      context.lineTo(x + scale, y + scale * .15);
      context.lineTo(x + scale * .6, y + scale * .5);
      context.closePath();
    }
    context.stroke();
  }
  context.globalAlpha = 1;
}

function groundShadow(context, radius) {
  context.save();
  context.fillStyle = "rgba(36, 40, 32, .26)";
  context.beginPath();
  context.ellipse(3, 5, radius * 1.1, radius * .69, .22, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function paintFighter(context, radius, kind, color, facing, hit = false) {
  groundShadow(context, radius);
  context.save();
  context.rotate(facing);
  context.scale(radius / 12, radius / 12);
  const player = kind === "player";
  const broad = kind === "brute" || kind === "boss";
  const winged = kind === "orbit";
  context.fillStyle = hit ? "#c58370" : player ? "#e7dfc9" : INK;
  context.strokeStyle = INK;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(7, -5);
  context.quadraticCurveTo(1, -12, -9, winged ? -17 : broad ? -12 : -8);
  context.lineTo(-5, -3);
  context.lineTo(-13, 0);
  context.lineTo(-5, 3);
  context.lineTo(-9, winged ? 17 : broad ? 12 : 8);
  context.quadraticCurveTo(1, 12, 7, 5);
  context.closePath();
  context.fill();
  context.stroke();
  context.strokeStyle = player ? "#8d4c37" : color;
  context.lineWidth = broad ? 4 : 2.5;
  context.beginPath();
  context.moveTo(1, -8);
  context.quadraticCurveTo(-5, 0, 1, 8);
  context.stroke();
  context.fillStyle = player ? "#333b36" : "#e1ceb0";
  context.beginPath();
  context.ellipse(5, 0, broad ? 6 : 4.5, broad ? 5 : 3.7, 0, 0, Math.PI * 2);
  context.fill();
  if (broad) {
    context.fillStyle = color;
    context.fillRect(1, -10, 5, 3);
    context.fillRect(1, 7, 5, 3);
  }
  context.restore();
}
