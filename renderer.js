const TIMER_CONFIGS = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

let state = {
  mode: 'pomodoro',
  timeLeft: TIMER_CONFIGS.pomodoro,
  running: false,
  total: TIMER_CONFIGS.pomodoro,
  intervalId: null,
  sessionsToday: parseInt(localStorage.getItem('pomodoro_sessions') || '0'),
};

const elements = {
  display: document.getElementById('timerDisplay'),
  startBtn: document.getElementById('startBtn'),
  resetBtn: document.getElementById('resetBtn'),
  closeBtn: document.getElementById('closeBtn'),
  minimizeBtn: document.getElementById('minimizeBtn'),
  modeBtns: document.querySelectorAll('.mode-btn'),
  progress: document.querySelector('.progress'),
  sessionCount: document.getElementById('sessionCount'),
  container: document.querySelector('.container'),
};

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateDisplay() {
  elements.display.textContent = formatTime(state.timeLeft);
  const circumference = 2 * Math.PI * 100;
  const offset = circumference * (1 - state.timeLeft / state.total);
  elements.progress.style.strokeDashoffset = offset;
}

function updateStartButton() {
  if (state.running) {
    elements.startBtn.textContent = '暂停';
    elements.startBtn.classList.add('running');
  } else {
    elements.startBtn.textContent = state.timeLeft < state.total ? '继续' : '开始';
    elements.startBtn.classList.remove('running');
  }
}

function playAlarm() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);

    setTimeout(() => {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.frequency.value = 660;
      osc2.type = 'sine';
      gain2.gain.setValueAtTime(0.3, ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc2.start(ctx.currentTime);
      osc2.stop(ctx.currentTime + 0.5);
    }, 200);
  } catch (e) {}
}

function onTimerComplete() {
  playAlarm();
  state.running = false;
  clearInterval(state.intervalId);
  state.intervalId = null;

  const modeNames = {
    pomodoro: '专注',
    shortBreak: '短休息',
    longBreak: '长休息',
  };

  window.electronAPI.showNotification({
    title: '番茄钟',
    body: `${modeNames[state.mode]}时间到！`,
  });

  if (state.mode === 'pomodoro') {
    state.sessionsToday++;
    localStorage.setItem('pomodoro_sessions', String(state.sessionsToday));
    updateStats();
  }

  updateStartButton();
  updateDisplay();
}

function tick() {
  state.timeLeft--;
  updateDisplay();
  if (state.timeLeft <= 0) {
    onTimerComplete();
  }
}

function toggleTimer() {
  if (state.running) {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.running = false;
  } else {
    state.running = true;
    state.intervalId = setInterval(tick, 1000);
  }
  updateStartButton();
  window.electronAPI.sendTimerState({ running: state.running });
}

function resetTimer() {
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.running = false;
  state.timeLeft = state.total;
  state.mode = document.querySelector('.mode-btn.active').dataset.mode;
  state.total = TIMER_CONFIGS[state.mode];
  state.timeLeft = state.total;
  updateDisplay();
  updateStartButton();
  window.electronAPI.sendTimerState({ running: false });
}

function switchMode(mode) {
  if (state.running) {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.running = false;
  }

  state.mode = mode;
  state.total = TIMER_CONFIGS[mode];
  state.timeLeft = state.total;

  elements.modeBtns.forEach(btn => btn.classList.remove('active'));
  document.querySelector(`[data-mode="${mode}"]`).classList.add('active');

  elements.container.className = 'container';
  if (mode !== 'pomodoro') {
    elements.container.classList.add(`mode-${mode}`);
  }

  updateDisplay();
  updateStartButton();
  window.electronAPI.sendTimerState({ running: false });
}

function updateStats() {
  elements.sessionCount.textContent = `今日完成: ${state.sessionsToday} 个`;
}

elements.startBtn.addEventListener('click', toggleTimer);
elements.resetBtn.addEventListener('click', resetTimer);
elements.closeBtn.addEventListener('click', () => window.electronAPI.closeApp());
elements.minimizeBtn.addEventListener('click', () => window.electronAPI.minimizeWindow());

elements.modeBtns.forEach(btn => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

window.electronAPI.onTrayToggle(() => {
  toggleTimer();
});

updateDisplay();
updateStartButton();
updateStats();
