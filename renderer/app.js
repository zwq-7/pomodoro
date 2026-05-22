const MODES = {
  work:        { name: '专注',   duration: 25 * 60 },
  'short-break': { name: '短休息', duration: 5 * 60 },
  'long-break':  { name: '长休息', duration: 15 * 60 }
};

const CIRCUMFERENCE = 2 * Math.PI * 120; // ~753.98

let currentMode = 'work';
let timeRemaining = MODES.work.duration;
let totalTime = MODES.work.duration;
let timerInterval = null;
let completedSessions = 0;
let isRunning = false;

// DOM
const modeLabel     = document.getElementById('modeLabel');
const timerText     = document.getElementById('timerText');
const ringElapsed   = document.getElementById('ringElapsed');
const ringRemaining = document.getElementById('ringRemaining');
const btnStart      = document.getElementById('btnStart');
const btnReset      = document.getElementById('btnReset');
const btnSkip       = document.getElementById('btnSkip');
const sessionDots   = document.getElementById('sessionDots');
const toggleOnTop   = document.getElementById('toggleOnTop');

// Initialize rings
ringElapsed.style.strokeDasharray = `0 ${CIRCUMFERENCE}`;
ringRemaining.style.strokeDasharray = CIRCUMFERENCE;
ringRemaining.style.strokeDashoffset = '0';

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

function updateDisplay() {
  const txt = formatTime(timeRemaining);
  timerText.textContent = txt;

  const elapsed = 1 - timeRemaining / totalTime;
  ringElapsed.style.strokeDasharray = `${CIRCUMFERENCE * elapsed} ${CIRCUMFERENCE}`;
  ringRemaining.style.strokeDashoffset = CIRCUMFERENCE * elapsed;

  document.title = `${txt} - ${MODES[currentMode].name}`;
  window.electronAPI?.updateTray(`番茄时钟 - ${MODES[currentMode].name} ${txt}`);
}

function switchMode(mode) {
  currentMode = mode;
  timeRemaining = MODES[mode].duration;
  totalTime = MODES[mode].duration;
  modeLabel.textContent = MODES[mode].name;
  document.body.className = mode;
  updateDisplay();
}

function startTimer() {
  if (isRunning) return;
  isRunning = true;
  btnStart.textContent = '暂停';

  timerInterval = setInterval(() => {
    timeRemaining--;
    updateDisplay();
    if (timeRemaining <= 0) {
      clearInterval(timerInterval);
      isRunning = false;
      btnStart.textContent = '开始';
      onComplete();
    }
  }, 1000);
}

function pauseTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  btnStart.textContent = '开始';
}

function resetTimer() {
  pauseTimer();
  timeRemaining = MODES[currentMode].duration;
  totalTime = MODES[currentMode].duration;
  updateDisplay();
}

function onComplete() {
  playChime();

  if (currentMode === 'work') {
    completedSessions++;
    updateDots();
    if (completedSessions % 4 === 0) {
      switchMode('long-break');
      window.electronAPI?.sendNotification('工作完成！', '享受 15 分钟的长休息吧');
    } else {
      switchMode('short-break');
      window.electronAPI?.sendNotification('工作完成！', '休息 5 分钟吧');
    }
  } else {
    switchMode('work');
    window.electronAPI?.sendNotification('休息结束！', '开始新的番茄钟吧');
  }
}

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.35);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.35);
    });
  } catch (_) {}
}

function updateDots() {
  const dots = sessionDots.querySelectorAll('.dot');
  dots.forEach((d, i) => d.classList.toggle('active', i < completedSessions % 4));
}

// ---- Event listeners ----
btnStart.addEventListener('click', () => {
  isRunning ? pauseTimer() : startTimer();
});

btnReset.addEventListener('click', resetTimer);

btnSkip.addEventListener('click', () => {
  pauseTimer();
  timeRemaining = 0;
  updateDisplay();
  onComplete();
});

toggleOnTop.addEventListener('change', () => {
  window.electronAPI?.setAlwaysOnTop(toggleOnTop.checked);
});

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    isRunning ? pauseTimer() : startTimer();
  }
});

// Titlebar buttons
document.getElementById('btnMin').addEventListener('click', () => {
  window.electronAPI?.minimizeWindow();
});
document.getElementById('btnClose').addEventListener('click', () => {
  window.electronAPI?.closeWindow();
});

// ---- Init ----
switchMode('work');
updateDots();
