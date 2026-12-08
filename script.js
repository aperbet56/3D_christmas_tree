/**
 * Sapin de Noël 3D/2D animé sur Canvas HTML5
 * Inclut : Projection 3D en spirale, flocons avec parallaxe,
 * étoile pulsante, modes d'éclairage et étincelles interactives.
 */

// Récupération des éléments HTML5
const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const modeBtn = document.getElementById("mode__btn");

// Création des variales widht et height
let width, height;

// Modes d'éclairage disponibles stockés dans la constante modes
const modes = [
  { id: "soft", label: "✨ Mode : Doux" },
  { id: "party", label: "🎉 Mode : Festif" },
  { id: "steady", label: "💡 Mode : Fixe" },
  { id: "off", label: "🌑 Mode : Éteint" },
];

// Création de la variable currentModeIndex réglé de base à 0
let currentModeIndex = 0;

// Tableaux d'objets animés
let snowflakes = [];
let treeParticles = [];
let rotationAngle = 0;

// Couleurs des boules de Noël
const ornamentColors = [
  "#ff2a55", // Rouge rubis
  "#ffd700", // Or
  "#00d2ff", // Bleu glacier
  "#e2e8f0", // Argent
  "#ff7b00", // Ambre
];

/**
 * Déclaration de la fonction resize
 * Redimensionne le canvas et recalcule les éléments si nécessaire
 */
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}

// Ecoute de l'événement "resize" sur la fenêtre
window.addEventListener("resize", resize);
resize();

// GESTION DE LA NEIGE (Arrière-plan avec profondeur)
class Snowflake {
  constructor() {
    this.reset(true);
  }

  reset(initial = false) {
    this.x = Math.random() * width;
    this.y = initial ? Math.random() * height : -10;
    this.z = Math.random() * 0.8 + 0.2; // Profondeur (0.2 = loin, 1 = proche)
    this.radius = this.z * 3.2;
    this.speedY = this.z * 1.3 + 0.4;
    this.swingSpeed = Math.random() * 0.02 + 0.01;
    this.swingAmplitude = this.z * 1.2;
    this.angle = Math.random() * Math.PI * 2;
    this.opacity = this.z * 0.75 + 0.15;
  }

  update() {
    this.y += this.speedY;
    this.angle += this.swingSpeed;
    this.x += Math.sin(this.angle) * this.swingAmplitude;

    if (this.y > height + 10) {
      this.reset();
    }
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
    ctx.fill();
  }
}

// Déclaration de la fonction initTree pour la création des particules du sapin 3D (Feuillage, guirlandes et boules)
function initTree() {
  treeParticles = [];
  const totalParticles = 650;

  for (let i = 0; i < totalParticles; i++) {
    // t varie de 0 (sommet) à 1 (base)
    const t = i / totalParticles;

    // Formation en double spirale conique
    const spiralTurns = 11;
    const angle = t * Math.PI * 2 * spiralTurns + (i % 2 === 0 ? 0 : Math.PI);

    // Légère dispersion organique pour simuler les branches
    const spread = (Math.random() - 0.5) * 0.14 * t;
    const radius = t + spread; // Normalisé (sera mis à l'échelle selon l'écran)

    // Déterminer le type de particule (boule de Noël, lumière de guirlande ou aiguille)
    let type = "leaf";
    let color = `hsl(${135 + Math.random() * 25}, 75%, ${
      28 + Math.random() * 20
    }%)`;
    let baseSize = 2.2;

    if (i % 14 === 0 && t > 0.06) {
      type = "ornament";
      color = ornamentColors[Math.floor(Math.random() * ornamentColors.length)];
      baseSize = 5.5;
    } else if (i % 4 === 0) {
      type = "light";
      color = Math.random() > 0.5 ? "#ffeaa7" : "#fdcb6e";
      baseSize = 3;
    }

    treeParticles.push({
      t,
      angle,
      radius,
      type,
      color,
      baseSize,
      phase: Math.random() * Math.PI * 2, // Décalage pour le scintillement asynchrone
    });
  }
}

/**
 * Déclaration de la fonction drawStar
 * Dessine l'étoile dorée au sommet avec un halo pulsant
 */
function drawStar(cx, cy, time) {
  const pulse = Math.sin(time * 0.004) * 0.2 + 1;
  const outerRadius = 22 * pulse;
  const innerRadius = 9 * pulse;
  const spikes = 5;

  ctx.save();
  ctx.translate(cx, cy);

  // Halo lumineux (Glow)
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, outerRadius * 2.5);
  glow.addColorStop(0, "rgba(255, 245, 180, 0.95)");
  glow.addColorStop(0.4, "rgba(255, 200, 0, 0.45)");
  glow.addColorStop(1, "rgba(255, 180, 0, 0)");

  ctx.beginPath();
  ctx.arc(0, 0, outerRadius * 2.5, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();

  // Dessin de l'étoile à 5 branches
  ctx.beginPath();
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;

  ctx.moveTo(0, -outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(Math.cos(rot) * outerRadius, Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(Math.cos(rot) * innerRadius, Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();

  ctx.fillStyle = "#fff5b8";
  ctx.shadowColor = "#ffd700";
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.restore();
}

/**
 * Déclaration de la fonction drawTree
 * Projette et dessine l'ensemble du sapin en 3D
 */
function drawTree(time) {
  const treeHeight = Math.min(height * 0.62, 540);
  const maxRadius = Math.min(width * 0.34, treeHeight * 0.44);
  const topY = height * 0.16;
  const centerX = width / 2;

  // Tronc discret à la base
  const trunkWidth = maxRadius * 0.16;
  const trunkHeight = treeHeight * 0.11;
  const trunkGrad = ctx.createLinearGradient(
    centerX - trunkWidth / 2,
    0,
    centerX + trunkWidth / 2,
    0
  );
  trunkGrad.addColorStop(0, "#2c1810");
  trunkGrad.addColorStop(0.5, "#4a2c1d");
  trunkGrad.addColorStop(1, "#1e100a");
  ctx.fillStyle = trunkGrad;
  ctx.fillRect(
    centerX - trunkWidth / 2,
    topY + treeHeight - 5,
    trunkWidth,
    trunkHeight
  );

  // Ombre portée douce au sol sous le sapin
  const floorGlow = ctx.createRadialGradient(
    centerX,
    topY + treeHeight + trunkHeight,
    5,
    centerX,
    topY + treeHeight + trunkHeight,
    maxRadius * 1.1
  );
  floorGlow.addColorStop(0, "rgba(255, 215, 100, 0.15)");
  floorGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = floorGlow;
  ctx.beginPath();
  ctx.ellipse(
    centerX,
    topY + treeHeight + trunkHeight,
    maxRadius * 1.1,
    22,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Calcul de la position 3D de chaque particule
  const projected = treeParticles.map((p) => {
    const currentAngle = p.angle + rotationAngle;
    const r = p.radius * maxRadius;

    const x3d = Math.cos(currentAngle) * r;
    const z3d = Math.sin(currentAngle) * r;
    const y3d = p.t * treeHeight;

    // Perspective 3D
    const fov = 650;
    const scale = fov / (fov + z3d + maxRadius);

    return {
      ...p,
      x2d: centerX + x3d * scale,
      y2d: topY + y3d * scale + (1 - scale) * 40,
      z3d,
      scale,
    };
  });

  // Tri du fond vers l'avant (algorithme du peintre) pour un effet 3D réaliste
  projected.sort((a, b) => b.z3d - a.z3d);

  const mode = modes[currentModeIndex].id;

  // Rendu des particules
  projected.forEach((p) => {
    let alpha = 1;
    let size = p.baseSize * p.scale;
    let glowBlur = 0;

    if (p.type === "light" || p.type === "ornament") {
      if (mode === "off") {
        alpha = p.type === "ornament" ? 0.45 : 0.1;
      } else if (mode === "steady") {
        alpha = 1;
        glowBlur = p.type === "light" ? 10 : 6;
      } else if (mode === "soft") {
        const twinkle = Math.sin(time * 0.003 + p.phase) * 0.4 + 0.6;
        alpha = twinkle;
        glowBlur = 12 * twinkle;
      } else if (mode === "party") {
        const fastTwinkle = Math.sin(time * 0.015 + p.phase * 3) > 0 ? 1 : 0.2;
        alpha = fastTwinkle;
        size *= fastTwinkle === 1 ? 1.25 : 0.85;
        glowBlur = fastTwinkle === 1 ? 16 : 0;
      }
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0.1, alpha);
    ctx.beginPath();
    ctx.arc(p.x2d, p.y2d, Math.max(1, size), 0, Math.PI * 2);
    ctx.fillStyle = p.color;

    if (glowBlur > 0) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = glowBlur;
    }
    ctx.fill();

    // Reflet blanc sur les boules de Noël
    if (p.type === "ornament") {
      ctx.beginPath();
      ctx.arc(
        p.x2d - size * 0.3,
        p.y2d - size * 0.3,
        size * 0.28,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.fill();
    }
    ctx.restore();
  });

  // Appel de la fonction drawStar() pour dessiner l'étoile au sommet
  drawStar(centerX, topY - 8, time);
}

/**
 * Changement de mode lumineux via le bouton
 * Ecoute de l'événement click sur le bouton */
modeBtn.addEventListener("click", () => {
  currentModeIndex = (currentModeIndex + 1) % modes.length;
  modeBtn.textContent = modes[currentModeIndex].label;
});

// Déclaration de la fonction init
function init() {
  snowflakes = Array.from({ length: 140 }, () => new Snowflake());
  // Appel de la fonction initTree()
  initTree();
}

// Déclaration de la fonction animate pour une boucle d'animation (60 FPS)
function animate(time) {
  ctx.clearRect(0, 0, width, height);
  // 1. Neige en arrière-plan
  snowflakes.forEach((flake) => {
    flake.update();
    flake.draw();
  });
  // 2. Rotation lente et dessin du sapin 3D
  rotationAngle += 0.006;
  // Appel de la fonction drawTree()
  drawTree(time);
  // Appel de la fonction requestAnimationFrame(animate)
  requestAnimationFrame(animate);
}

// Appel de la fonction init()
init();
// Appel de la fonction requestAnimationFrame(animate)
requestAnimationFrame(animate);
