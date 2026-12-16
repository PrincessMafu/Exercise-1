"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayMessage = document.getElementById("overlay-message");
const startButton = document.getElementById("start-button");
const scoreDisplay = document.getElementById("score");
const statusDisplay = document.getElementById("status");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const keys = new Set();
const stars = Array.from({ length: 95 }, () => ({
  x: Math.random() * WIDTH,
  y: Math.random() * HEIGHT,
  radius: 0.6 + Math.random() * 1.5,
  speed: 8 + Math.random() * 22
}));

let player;
let bullets = [];
let enemies = [];
let score = 0;
let running = false;
let lastTime = 0;
let enemyTimer = 0;
let shootTimer = 0;
let animationId = null;

function resetGame() {
  player = { x: WIDTH / 2, y: HEIGHT - 52, width: 44, height: 40, speed: 360 };
  bullets = [];
  enemies = [];
  score = 0;
  enemyTimer = 0.7;
  shootTimer = 0;
  keys.clear();
  scoreDisplay.textContent = "Score: 0";
  statusDisplay.textContent = "Playing";
}

function startGame() {
  if (animationId !== null) cancelAnimationFrame(animationId);
  resetGame();
  running = true;
  overlay.classList.add("hidden");
  lastTime = performance.now();
  animationId = requestAnimationFrame(loop);
}

function gameOver() {
  running = false;
  statusDisplay.textContent = "Game Over";
  overlayTitle.textContent = "Game Over";
  overlayMessage.textContent = `You scored ${score} points. Ready to try again?`;
  startButton.textContent = "Play Again";
  overlay.classList.remove("hidden");
}

function shoot() {
  bullets.push({ x: player.x, y: player.y - player.height / 2 - 8, width: 6, height: 18, speed: 570 });
  shootTimer = 0.22;
}

function spawnEnemy() {
  const size = 34 + Math.random() * 14;
  enemies.push({
    x: size / 2 + Math.random() * (WIDTH - size),
    y: -size,
    width: size,
    height: size * 0.8,
    speed: 65 + Math.random() * 35
  });
}

function intersects(a, b) {
  return Math.abs(a.x - b.x) * 2 < a.width + b.width &&
         Math.abs(a.y - b.y) * 2 < a.height + b.height;
}

function update(dt) {
  for (const star of stars) {
    star.y += star.speed * dt;
    if (star.y > HEIGHT) { star.y = 0; star.x = Math.random() * WIDTH; }
  }

  const direction = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
                    (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
  player.x = Math.max(player.width / 2, Math.min(WIDTH - player.width / 2, player.x + direction * player.speed * dt));

  shootTimer = Math.max(0, shootTimer - dt);
  if (keys.has("Space") && shootTimer <= 0) shoot();

  enemyTimer -= dt;
  if (enemyTimer <= 0) {
    spawnEnemy();
    enemyTimer = 0.95 + Math.random() * 0.65;
  }

  for (const bullet of bullets) bullet.y -= bullet.speed * dt;
  for (const enemy of enemies) enemy.y += enemy.speed * dt;

  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    if (bullet.y + bullet.height / 2 < 0) { bullets.splice(i, 1); continue; }
    for (let j = enemies.length - 1; j >= 0; j--) {
      if (intersects(bullet, enemies[j])) {
        bullets.splice(i, 1);
        enemies.splice(j, 1);
        score += 10;
        scoreDisplay.textContent = `Score: ${score}`;
        break;
      }
    }
  }

  enemies = enemies.filter(enemy => enemy.y - enemy.height / 2 <= HEIGHT);
  if (enemies.some(enemy => intersects(player, enemy))) gameOver();
}

function drawStars() {
  ctx.fillStyle = "#050b1d";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (const star of stars) {
    ctx.fillStyle = `rgba(194, 226, 255, ${0.35 + star.radius / 3})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = "#49dff5";
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.lineTo(22, 17);
  ctx.lineTo(9, 11);
  ctx.lineTo(0, 17);
  ctx.lineTo(-9, 11);
  ctx.lineTo(-22, 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e4fcff";
  ctx.fillRect(-4, -7, 8, 13);
  ctx.fillStyle = "#ffb15e";
  ctx.fillRect(-10, 18, 6, 10);
  ctx.fillRect(4, 18, 6, 10);
  ctx.restore();
}

function drawEnemies() {
  for (const enemy of enemies) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.scale(enemy.width / 44, enemy.height / 36);
    ctx.fillStyle = "#ff6586";
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.lineTo(-22, -12);
    ctx.lineTo(-10, -9);
    ctx.lineTo(0, -17);
    ctx.lineTo(10, -9);
    ctx.lineTo(22, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe4a0";
    ctx.fillRect(-5, -5, 10, 8);
    ctx.restore();
  }
}

function draw() {
  drawStars();
  if (player) drawPlayer();
  ctx.fillStyle = "#ffe66b";
  for (const bullet of bullets) {
    ctx.fillRect(bullet.x - bullet.width / 2, bullet.y - bullet.height / 2, bullet.width, bullet.height);
  }
  drawEnemies();
}

function loop(now) {
  if (!running) { animationId = null; draw(); return; }
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  update(dt);
  draw();
  animationId = running ? requestAnimationFrame(loop) : null;
}

window.addEventListener("keydown", event => {
  if (["ArrowLeft", "ArrowRight", "Space", "KeyA", "KeyD"].includes(event.code)) {
    if (running) event.preventDefault();
    keys.add(event.code);
  }
});
window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());
startButton.addEventListener("click", startGame);
resetGame();
statusDisplay.textContent = "Ready";
draw();
