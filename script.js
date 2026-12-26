const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const lightEl = document.getElementById('light');
const waterEl = document.getElementById('water');
const soilEl = document.getElementById('soil');
const speedEl = document.getElementById('speed');
const lightVal = document.getElementById('light-val');
const waterVal = document.getElementById('water-val');
const soilVal = document.getElementById('soil-val');
const speedVal = document.getElementById('speed-val');
const dayEl = document.getElementById('day');
const heightEl = document.getElementById('height');
const healthEl = document.getElementById('health');
const rateEl = document.getElementById('rate');
const stageEl = document.getElementById('stage');
const idealNote = document.getElementById('ideal-note');

let running = false;
let day = 0;
let height = 0;
let health = 100;
let lastRate = 0;
let animId = null;
let lastTime = 0;
const IDEAL_RATE = 1.2;

function updateLabels() {
  lightVal.textContent = lightEl.value;
  waterVal.textContent = waterEl.value;
  soilVal.textContent = soilEl.value;
  speedVal.textContent = speedEl.value;
}

function growthFactor() {
  const l = Number(lightEl.value) / 100;
  const w = Number(waterEl.value) / 100;
  const s = Number(soilEl.value) / 100;
  // Peak around 0.7 light, 0.6 water, 0.8 soil
  const lightScore = 1 - Math.abs(l - 0.7) * 1.4;
  const waterScore = 1 - Math.abs(w - 0.6) * 1.6;
  const soilScore = 1 - Math.abs(s - 0.8) * 1.2;
  return Math.max(0, (lightScore + waterScore + soilScore) / 3);
}

function stageName(h, d) {
  if (d < 1) return 'Seed';
  if (h < 2) return 'Sprout';
  if (h < 8) return 'Seedling';
  if (h < 20) return 'Young plant';
  return 'Mature';
}

function drawPlant() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // Pot
  ctx.fillStyle = '#8b6f4e';
  ctx.fillRect(200, 280, 100, 80);
  ctx.fillStyle = '#a08264';
  ctx.beginPath();
  ctx.ellipse(250, 280, 55, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soil
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(210, 270, 80, 20);
  // Plant
  const scale = Math.min(height / 25, 1.2);
  const stemH = Math.max(10, height * 4);
  ctx.strokeStyle = health > 40 ? '#2d5a27' : '#6b4c2a';
  ctx.lineWidth = 4 + scale * 2;
  ctx.beginPath();
  ctx.moveTo(250, 270);
  ctx.lineTo(250, 270 - stemH);
  ctx.stroke();
  // Leaves
  if (height > 1) {
    const leafCount = Math.min(Math.floor(height / 3) + 1, 6);
    for (let i = 0; i < leafCount; i++) {
      const y = 270 - (stemH * (i + 1)) / (leafCount + 1);
      const size = 12 + scale * 18;
      const side = i % 2 === 0 ? 1 : -1;
      ctx.fillStyle = health > 50 ? '#3a7d34' : '#7a5c3a';
      ctx.beginPath();
      ctx.ellipse(250 + side * 20, y, size, size * 0.5, side * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Seed or base
  if (day < 1) {
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(250, 265, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function step(deltaDays) {
  if (health <= 0) {
    health = 0;
    lastRate = 0;
    return;
  }
  const factor = growthFactor();
  const rate = IDEAL_RATE * factor * (health / 100);
  height += rate * deltaDays;
  // Stress
  if (factor < 0.35) {
    health -= 8 * deltaDays;
  } else if (factor > 0.85) {
    health = Math.min(100, health + 2 * deltaDays);
  } else {
    health = Math.max(0, health - 1 * deltaDays);
  }
  health = Math.max(0, Math.min(100, health));
  lastRate = rate;
}

function updateUI() {
  dayEl.textContent = Math.floor(day);
  heightEl.textContent = height.toFixed(1);
  healthEl.textContent = Math.round(health);
  rateEl.textContent = lastRate.toFixed(2);
  stageEl.textContent = stageName(height, day);
  idealNote.textContent = `Measured rate: ${lastRate.toFixed(2)} cm/day. Ideal under perfect conditions: ${IDEAL_RATE.toFixed(1)} cm/day.`;
  drawPlant();
}

function loop(ts) {
  if (!running) return;
  if (!lastTime) lastTime = ts;
  const dt = (ts - lastTime) / 1000;
  lastTime = ts;
  const speed = Number(speedEl.value);
  const deltaDays = (dt * speed) / 2; // roughly 2s real = 1 day at 1x
  day += deltaDays;
  step(deltaDays);
  updateUI();
  animId = requestAnimationFrame(loop);
}

function start() {
  if (running) return;
  running = true;
  lastTime = 0;
  animId = requestAnimationFrame(loop);
}

function pause() {
  running = false;
  if (animId) cancelAnimationFrame(animId);
}

function reset() {
  pause();
  day = 0;
  height = 0;
  health = 100;
  lastRate = 0;
  updateUI();
}

function saveRun() {
  const data = {
    day, height, health,
    light: lightEl.value,
    water: waterEl.value,
    soil: soilEl.value,
    ts: Date.now()
  };
  localStorage.setItem('lantern-seed-last', JSON.stringify(data));
  alert('Run saved locally.');
}

function loadRun() {
  const raw = localStorage.getItem('lantern-seed-last');
  if (!raw) { alert('No saved run.'); return; }
  const data = JSON.parse(raw);
  day = data.day || 0;
  height = data.height || 0;
  health = data.health || 100;
  lightEl.value = data.light || 70;
  waterEl.value = data.water || 60;
  soilEl.value = data.soil || 80;
  updateLabels();
  lastRate = 0;
  updateUI();
}

lightEl.addEventListener('input', updateLabels);
waterEl.addEventListener('input', updateLabels);
soilEl.addEventListener('input', updateLabels);
speedEl.addEventListener('input', updateLabels);
document.getElementById('start').addEventListener('click', start);
document.getElementById('pause').addEventListener('click', pause);
document.getElementById('reset').addEventListener('click', reset);
document.getElementById('save').addEventListener('click', saveRun);
document.getElementById('load').addEventListener('click', loadRun);

updateLabels();
updateUI();
