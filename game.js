'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Skins ─────────────────────────────────────────────────────────────────────
const SKIN_STORAGE_KEY = 'asteroids-skin';
const SKINS = [
  {
    id: 'clasica',
    nombre: 'Clásica',
    color: '#ffffff',
    flame: 'rgba(255, 130, 0, 0.85)',
    trail: 'rgba(255, 255, 255, 0.35)',
    drawHull() {
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-12, -9);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-12, 9);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    id: 'delta',
    nombre: 'Delta',
    color: '#7df9ff',
    flame: 'rgba(255, 160, 60, 0.9)',
    trail: 'rgba(125, 249, 255, 0.55)',
    drawHull() {
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-14, -12);
      ctx.lineTo(-5, -3);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-5, 3);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    id: 'aguja',
    nombre: 'Aguja',
    color: '#b6ff7a',
    flame: 'rgba(255, 180, 70, 0.9)',
    trail: 'rgba(182, 255, 122, 0.5)',
    drawHull() {
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(-10, -6);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.stroke();
      // Detalle central
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, 0);
      ctx.stroke();
    },
  },
  {
    id: 'nova',
    nombre: 'Nova',
    color: '#ff8ad8',
    flame: 'rgba(255, 210, 90, 0.95)',
    trail: 'rgba(255, 138, 216, 0.5)',
    drawHull() {
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(2, -6);
      ctx.lineTo(-12, -11);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, 11);
      ctx.lineTo(2, 6);
      ctx.closePath();
      ctx.stroke();
      // Cabina
      ctx.beginPath();
      ctx.moveTo(8, -3);
      ctx.lineTo(2, 0);
      ctx.lineTo(8, 3);
      ctx.stroke();
    },
  },
  {
    id: 'azul',
    nombre: 'Azul XL',
    color: '#4da3ff',
    flame: 'rgba(255, 170, 70, 0.95)',
    trail: 'rgba(77, 163, 255, 0.55)',
    scale: 2,
    scoreMult: 2,
    drawHull() {
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-12, -9);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-12, 9);
      ctx.closePath();
      ctx.stroke();
    },
  },
];

let currentSkinIndex = 0;
let skinMessageTimer = 0;

function loadSkin() {
  try {
    const saved = localStorage.getItem(SKIN_STORAGE_KEY);
    const idx = SKINS.findIndex(s => s.id === saved);
    if (idx >= 0) currentSkinIndex = idx;
  } catch (_) {
    // Sin acceso a localStorage: usar skin por defecto.
  }
}

function saveSkin() {
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, SKINS[currentSkinIndex].id);
  } catch (_) {
    // Ignorar errores de persistencia.
  }
}

function currentSkin() {
  return SKINS[currentSkinIndex];
}

function currentSkinScale() {
  return currentSkin().scale || 1;
}

function scoreMultiplier() {
  return currentSkin().scoreMult || 1;
}

function applyShipSkin(ship) {
  if (!ship) return;
  const s = currentSkinScale();
  ship.radius = 12 * s;
  ship.nose = 21 * s;
}

function cycleSkin() {
  currentSkinIndex = (currentSkinIndex + 1) % SKINS.length;
  saveSkin();
  if (typeof ship !== 'undefined' && ship) applyShipSkin(ship);
  skinMessageTimer = 2;
}

loadSkin();

// ── Habilidades ───────────────────────────────────────────────────────────────
const TRIPLE_SHOT_DURATION = 5;
const TRIPLE_SHOT_SPREAD = (4 * Math.PI) / 180; // 4° entre trayectorias


// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz ────────────────────────────────────────────────────────────
class ShootingStar {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(90, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = 16;
    this.rot = rand(0, Math.PI * 2);
    this.rotSpeed = rand(-2.5, 2.5);
    this.ttl = 7;
    this.life = 7;
    this.dead = false;
    this.points = 150;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl < 2 ? Math.max(0, this.ttl / 2) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Estela
    const speed = Math.hypot(this.vx, this.vy) || 1;
    const nx = -this.vx / speed;
    const ny = -this.vy / speed;
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x + nx * 10, this.y + ny * 10);
    ctx.lineTo(this.x + nx * 34, this.y + ny * 34);
    ctx.stroke();

    // Estrella de 5 puntas
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#ffd36a';
    ctx.fillStyle = 'rgba(255, 211, 106, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const spikes = 5;
    const outer = this.radius;
    const inner = this.radius * 0.45;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / spikes;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

// ── Escudo ────────────────────────────────────────────────────────────────────
const SHIELD_MAX          = 100;
const SHIELD_DRAIN        = 32;   // energía por segundo mientras está activo
const SHIELD_REGEN        = 18;   // energía por segundo al recargar
const SHIELD_REGEN_DELAY  = 0.8;  // pausa antes de empezar a recargar
const SHIELD_MIN_ACTIVATE = 25;   // mínimo para reactivar tras agotarse

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.nose   = 21;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
    this.speedBoost    = 0;
    this.tripleShot    = 0;

    this.shieldEnergy     = SHIELD_MAX;
    this.shieldActive     = false;
    this.shieldRegenDelay = 0;
    this.shieldLocked     = false;
    this.shieldFlash      = 0;
    applyShipSkin(this);
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.shieldFlash   > 0) this.shieldFlash   -= dt;

    // Escudo manual: E lo activa y desactiva; mientras está activo consume energía.
    if (pressed('KeyE')) this.toggleShield();

    if (this.shieldActive) {
      this.shieldEnergy = Math.max(0, this.shieldEnergy - SHIELD_DRAIN * dt);
      this.shieldRegenDelay = SHIELD_REGEN_DELAY;
      if (this.shieldEnergy <= 0) {
        this.shieldActive = false;
        this.shieldLocked = true;
      }
    } else {
      if (this.shieldRegenDelay > 0) {
        this.shieldRegenDelay -= dt;
      } else {
        this.shieldEnergy = Math.min(SHIELD_MAX, this.shieldEnergy + SHIELD_REGEN * dt);
      }
      if (this.shieldEnergy >= SHIELD_MIN_ACTIVATE) this.shieldLocked = false;
    }

    const ROT   = 3.5;   // rad/s
    const THRUST = 260;  // px/s²
    const DRAG   = 0.987;
    const boost  = this.speedBoost > 0 ? SPEED_BOOST_MULT : 1;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * boost * dt;
      this.vy += Math.sin(this.angle) * THRUST * boost * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = this.nose || 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;

    if (this.tripleShot > 0) {
      return [
        new Bullet(ox, oy, this.angle - TRIPLE_SHOT_SPREAD),
        new Bullet(ox, oy, this.angle),
        new Bullet(ox, oy, this.angle + TRIPLE_SHOT_SPREAD),
      ];
    }

    return [new Bullet(ox, oy, this.angle)];
  }

  toggleShield() {
    if (this.shieldActive) {
      this.shieldActive = false;
    } else if (!this.shieldLocked && this.shieldEnergy > 0) {
      this.shieldActive = true;
    }
  }

  drawShield() {
    const ratio  = Math.max(0, Math.min(1, this.shieldEnergy / SHIELD_MAX));
    const pulse  = 1 + Math.sin(Date.now() * 0.008) * (this.shieldActive ? 0.06 : 0.02);
    const radius = (this.radius + 13 * currentSkinScale()) * pulse;
    const color  = this.shieldLocked ? '255, 100, 100' : '125, 249, 255';
    const ringAlpha = this.shieldLocked ? 0.3 : this.shieldActive ? 0.22 : 0.14;
    const arcAlpha  = this.shieldActive ? 0.85 : this.shieldLocked ? 0.5 : 0.32;
    const start = -Math.PI / 2;
    const end   = start + Math.PI * 2 * ratio;

    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.shieldActive) {
      ctx.fillStyle = `rgba(${color}, 0.07)`;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Aro tenue de fondo: siempre visible alrededor de la nave.
    ctx.strokeStyle = `rgba(${color}, ${ringAlpha})`;
    ctx.lineWidth = this.shieldActive ? 4 : this.shieldLocked ? 2.5 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Arco de energía: crece al recargar y se ilumina al estar activo.
    if (ratio > 0) {
      ctx.strokeStyle = this.shieldFlash > 0
        ? 'rgba(255, 255, 255, 0.95)'
        : `rgba(${color}, ${arcAlpha})`;
      ctx.lineWidth = this.shieldFlash > 0 ? 3.5 : this.shieldActive ? 2.4 : 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, radius, start, end);
      ctx.stroke();
    }

    ctx.restore();
  }

  draw() {
    if (this.dead) return;
    this.drawShield();
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = currentSkin();
    const s = currentSkinScale();

    // Estela sencilla mientras la velocidad está activa
    if (this.speedBoost > 0 && (this.thrusting || Math.hypot(this.vx, this.vy) > 40)) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.scale(s, s);
      ctx.strokeStyle = skin.trail;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 2; i++) {
        const back = 18 + i * 8;
        const spread = 5 + i * 2;
        ctx.beginPath();
        ctx.moveTo(-back, -spread);
        ctx.lineTo(-back - 10, 0);
        ctx.lineTo(-back, spread);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.scale(s, s);
    ctx.strokeStyle = skin.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    skin.drawHull();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = skin.flame;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Power-up ──────────────────────────────────────────────────────────────────
const SPEED_BOOST_DURATION = 5;
const SPEED_BOOST_MULT = 2;

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.radius = 14;
    this.dead = false;
    this.age = 0;
  }

  update(dt) {
    this.age += dt;
  }

  draw() {
    const pulse = 1 + Math.sin(this.age * 6) * 0.08;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('»', 1, 0);
    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps, shootingStars;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let nextPowerUpAt;
let nextShootingStarAt;

function scheduleNextPowerUp() {
  nextPowerUpAt = rand(12, 18);
}

function scheduleNextShootingStar() {
  nextShootingStarAt = rand(15, 25);
}

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function spawnPowerUp() {
  const SAFE_DIST = 120;
  let x, y;
  for (let i = 0; i < 40; i++) {
    x = rand(30, W - 30);
    y = rand(50, H - 30);
    const farFromShip = Math.hypot(x - ship.x, y - ship.y) > SAFE_DIST;
    const farFromAsteroids = asteroids.every(a => Math.hypot(x - a.x, y - a.y) > a.radius + 45);
    if (farFromShip && farFromAsteroids) {
      powerUps.push(new PowerUp(x, y, 'speed'));
      return;
    }
  }
}

function spawnShootingStar() {
  const SAFE_DIST = 140;
  let x, y;
  for (let i = 0; i < 40; i++) {
    x = rand(30, W - 30);
    y = rand(50, H - 30);
    const farFromShip = Math.hypot(x - ship.x, y - ship.y) > SAFE_DIST;
    const farFromAsteroids = asteroids.every(a => Math.hypot(x - a.x, y - a.y) > a.radius + 40);
    if (farFromShip && farFromAsteroids) {
      shootingStars.push(new ShootingStar(x, y));
      return;
    }
  }
}

function initGame() {
  ship         = new Ship();
  bullets      = [];
  asteroids    = [];
  particles    = [];
  powerUps     = [];
  shootingStars = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  scheduleNextPowerUp();
  scheduleNextShootingStar();
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets      = [];
  particles    = [];
  powerUps     = [];
  shootingStars = [];
  scheduleNextPowerUp();
  scheduleNextShootingStar();
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

// Resuelve un impacto contra la nave. Devuelve true si el escudo lo bloqueó.
function resolveShipImpact() {
  if (ship.shieldActive) {
    ship.shieldFlash = 0.25;
    return true;
  }
  killShip();
  return false;
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.shieldActive = false;
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (skinMessageTimer > 0) skinMessageTimer = Math.max(0, skinMessageTimer - dt);

  // Cambiar skin (disponible en cualquier estado)
  if (pressed('KeyC')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    powerUps.forEach(p => p.update(dt));
    powerUps = powerUps.filter(p => !p.dead);
    shootingStars.forEach(s => s.update(dt));
    shootingStars = shootingStars.filter(s => !s.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Triple shot (T): activar/desactivar
  if (pressed('KeyT')) {
    ship.tripleShot = ship.tripleShot > 0 ? 0 : TRIPLE_SHOT_DURATION;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));
  shootingStars.forEach(s => s.update(dt));

  bullets      = bullets.filter(b => !b.dead);
  particles    = particles.filter(p => !p.dead);
  powerUps     = powerUps.filter(p => !p.dead);
  shootingStars = shootingStars.filter(s => !s.dead);

  // Aparición de power-up de velocidad (solo uno a la vez)
  nextPowerUpAt -= dt;
  if (nextPowerUpAt <= 0 && powerUps.length === 0) {
    spawnPowerUp();
    scheduleNextPowerUp();
  }

  // Aparición de estrella fugaz (solo una a la vez)
  nextShootingStarAt -= dt;
  if (nextShootingStarAt <= 0 && shootingStars.length === 0) {
    spawnShootingStar();
    scheduleNextShootingStar();
  }

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += POINTS[a.size] * scoreMultiplier();
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Bala vs estrella fugaz
  for (const b of bullets) {
    for (const s of shootingStars) {
      if (!s.dead && !b.dead && dist(b, s) < s.radius) {
        b.dead = true;
        s.dead = true;
        score += s.points * scoreMultiplier();
        explode(s.x, s.y, 10);
      }
    }
  }
  bullets = bullets.filter(b => !b.dead);
  shootingStars = shootingStars.filter(s => !s.dead);

  // Nave vs power-up
  for (const p of powerUps) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'speed') ship.speedBoost = SPEED_BOOST_DURATION;
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Nave vs asteroide / estrella fugaz
  if (ship.invincible <= 0) {
    const blockedAsteroids = [];
    for (const a of asteroids) {
      if (!a.dead && dist(ship, a) < ship.radius + a.radius * 0.82) {
        if (resolveShipImpact()) {
          a.dead = true;
          explode(a.x, a.y, a.size * 5);
          blockedAsteroids.push(...a.split());
        } else {
          break;
        }
      }
    }
    asteroids = asteroids.filter(a => !a.dead).concat(blockedAsteroids);

    if (state === 'playing' && !ship.dead) {
      for (const s of shootingStars) {
        if (!s.dead && dist(ship, s) < ship.radius + s.radius * 0.82) {
          if (resolveShipImpact()) {
            s.dead = true;
            explode(s.x, s.y, 10);
          } else {
            break;
          }
        }
      }
      shootingStars = shootingStars.filter(s => !s.dead);
    }
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = currentSkin();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(0.45, 0.45);
  ctx.strokeStyle = skin.color;
  ctx.lineWidth   = 2.4;
  ctx.lineJoin    = 'round';
  skin.drawHull();
  ctx.restore();
}

function drawTimerBar(x, y, label, time, duration, color) {
  const t = Math.max(0, time);
  const ratio = Math.min(1, t / duration);
  const barW = 170;
  const barH = 8;
  const barY = y + 8;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.font = '13px monospace';
  ctx.fillText(`${label} ${t.toFixed(1)}s`, x, y);

  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, barY, barW, barH);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, barY + 1, (barW - 2) * ratio, barH - 2);
  ctx.restore();
}

function drawHUD() {
  const skin = currentSkin();
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '12px monospace';
  const mult = scoreMultiplier();
  ctx.fillText(`SKIN [C]: ${skin.nombre}${mult > 1 ? `  x${mult} PUNTOS` : ''}`, 14, H - 14);

  if (skinMessageTimer > 0) {
    const alpha = Math.min(1, skinMessageTimer / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = skin.color;
    ctx.font = '16px monospace';
    ctx.fillText(`SKIN: ${skin.nombre}`, W / 2, H - 18);
    ctx.restore();
  }

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  let timerY = 38;
  if (ship && ship.speedBoost > 0) {
    drawTimerBar(14, timerY, 'VELOCIDAD', ship.speedBoost, SPEED_BOOST_DURATION, '#7df9ff');
    timerY += 32;
  }
  if (ship && ship.tripleShot > 0) {
    drawTimerBar(14, timerY, 'TRIPLE', ship.tripleShot, TRIPLE_SHOT_DURATION, '#ffcf4d');
  }

  if (ship && !ship.dead) {
    const ratio = Math.max(0, Math.min(1, ship.shieldEnergy / SHIELD_MAX));
    const status = ship.shieldActive
      ? 'ACTIVO'
      : ship.shieldLocked
        ? 'BLOQUEADO'
        : ship.shieldEnergy < SHIELD_MAX
          ? 'RECARGANDO'
          : 'LISTO';
    const color = ship.shieldLocked
      ? '#ff7b7b'
      : ship.shieldActive
        ? '#7df9ff'
        : 'rgba(125, 249, 255, 0.8)';

    const x = 14;
    const labelY = H - 34;
    const barY = H - 26;
    const barW = 170;
    const barH = 8;

    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = '13px monospace';
    ctx.fillStyle = color;
    ctx.fillText(`ESCUDO [E] ${status}`, x, labelY);

    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, barY, barW, barH);

    ctx.globalAlpha = 0.35;
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, barY + 1, (barW - 2) * ratio, barH - 2);
    ctx.restore();
  }
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  shootingStars.forEach(s => s.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
