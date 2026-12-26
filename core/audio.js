const { resolveSrc } = require('./assets');
const { readSettings } = require('./settings');

const AUDIO_PATHS = {
  bgmHome: 'assets/audio/bgm_home.mp3',
  bgmGame: 'assets/audio/bgm_game.mp3',
  bgmDaily: 'assets/audio/bgm_daily.mp3',
  click: 'assets/audio/sfx_click.mp3',
  place: 'assets/audio/sfx_place.mp3',
  fish: 'assets/audio/sfx_fish.mp3',
  coffee: 'assets/audio/sfx_coffee.mp3',
  meow: 'assets/audio/sfx_meow.mp3',
  smash: 'assets/audio/sfx_smash.mp3',
  win: 'assets/audio/sfx_win.mp3',
  lose: 'assets/audio/sfx_lose.mp3',
  boss: 'assets/audio/sfx_boss.mp3',
  delivery: 'assets/audio/sfx_delivery.mp3',
  printer: 'assets/audio/sfx_printer.mp3',
  chest_open: 'assets/audio/sfx_chest_open.mp3',
  dress_up: 'assets/audio/sfx_dress_up.mp3',
  task_reward: 'assets/audio/sfx_task_reward.mp3',
  orange: 'assets/audio/sfx_orange.mp3',
  flash: 'assets/audio/sfx_flash.mp3',
  milk: 'assets/audio/sfx_milk.mp3',
  rice: 'assets/audio/sfx_rice.mp3',
  tiger: 'assets/audio/sfx_tiger.mp3',
  yawn: 'assets/audio/sfx_yawn.mp3',
  feint: 'assets/audio/sfx_feint.mp3',
  wave: 'assets/audio/sfx_wave.mp3',
  office: 'assets/audio/sfx_office.mp3',
  clock: 'assets/audio/sfx_clock.mp3',
};

const BGM_VOLUME = 0.25;
const SFX_VOLUME = 0.75;
const FADE_MS = 350;
const HANDOFF_SEC = 0.1;
const DUCK_VOLUME = 0.08;

let unlocked = false;
let pendingBgm = 'home';
let currentBgm = '';
let ducked = false;
let hiddenPaused = false;
const bgmPlayers = [null, null];
const fadeTimers = [null, null];
let activePlayer = 0;
let homeHandoff = false;
const sfxPool = {};
let lastMeowAt = 0;
let resultPlayed = false;
let officePlayer = null;
let officeOn = false;
const CAT_SFX = {
  orange: 'orange',
  black: 'flash',
  flash: 'flash',
  milk: 'milk',
  snow: 'rice',
  rice: 'rice',
  tiger: 'tiger',
};

function canUseAudio() {
  return typeof wx !== 'undefined' && typeof wx.createInnerAudioContext === 'function';
}

function targetBgmVolume() {
  if (!readSettings().music) return 0;
  if (currentBgm === 'daily' || pendingBgm === 'daily') return ducked ? DUCK_VOLUME : 0.3;
  return ducked ? DUCK_VOLUME : BGM_VOLUME;
}

function createContext() {
  if (!canUseAudio()) return null;
  try {
    const ctx = wx.createInnerAudioContext();
    ctx.obeyMuteSwitch = true;
    ctx.onError(() => {});
    return ctx;
  } catch (error) {
    return null;
  }
}

function ensureBgmPlayers() {
  if (bgmPlayers[0] && bgmPlayers[1]) return;
  bgmPlayers[0] = createContext();
  bgmPlayers[1] = createContext();
  bgmPlayers.forEach((player, index) => {
    if (!player) return;
    player.loop = false;
    player.volume = 0;
    player.onTimeUpdate(() => onBgmTime(index));
    player.onEnded(() => onBgmEnded(index));
  });
}

function srcOf(name) {
  const key = name === 'game' ? 'bgmGame' : (name === 'daily' ? 'bgmDaily' : 'bgmHome');
  return resolveSrc(AUDIO_PATHS[key]);
}

function normalizeBgm(name) {
  if (name === 'game' || name === 'daily') return name;
  return 'home';
}

function stopFade(index) {
  if (index == null) {
    stopFade(0);
    stopFade(1);
    return;
  }
  if (fadeTimers[index]) {
    clearTimeout(fadeTimers[index]);
    fadeTimers[index] = null;
  }
}

function fadeTo(index, to, ms, done) {
  const player = bgmPlayers[index];
  if (!player) {
    if (done) done();
    return;
  }
  stopFade(index);
  const from = player.volume || 0;
  const start = Date.now();
  const tick = () => {
    const t = Math.min(1, (Date.now() - start) / ms);
    player.volume = from + (to - from) * t;
    if (t < 1) {
      fadeTimers[index] = setTimeout(tick, 32);
    } else {
      fadeTimers[index] = null;
      if (done) done();
    }
  };
  tick();
}

function playPlayer(index, name, volume) {
  const player = bgmPlayers[index];
  if (!player) return;
  try {
    player.stop();
    player.loop = name === 'game' || name === 'daily';
    player.src = srcOf(name);
    player.volume = volume;
    player.play();
  } catch (error) {
    // ignore missing or interrupted audio
  }
}

function stopPlayer(index) {
  const player = bgmPlayers[index];
  if (!player) return;
  try { player.stop(); } catch (error) { /* ignore */ }
}

function onBgmTime(index) {
  if (index !== activePlayer || currentBgm !== 'home' || homeHandoff) return;
  const player = bgmPlayers[index];
  if (!player || !player.duration) return;
  const remain = player.duration - player.currentTime;
  if (remain <= HANDOFF_SEC && remain > 0) {
    homeHandoff = true;
    playPlayer(1 - index, 'home', player.volume);
  }
}

function onBgmEnded(index) {
  if (index !== activePlayer) return;
  if (currentBgm !== 'home') return;
  const nextIndex = 1 - index;
  activePlayer = nextIndex;
  homeHandoff = false;
  const next = bgmPlayers[nextIndex];
  if (next) {
    next.volume = targetBgmVolume();
    if (next.paused) {
      try { next.play(); } catch (error) { /* ignore */ }
    }
  }
  stopPlayer(index);
}

function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  if (pendingBgm) playBgm(pendingBgm);
}

function playBgm(name) {
  pendingBgm = normalizeBgm(name);
  if (!unlocked) return;
  const settings = readSettings();
  if (!settings.music) {
    stopBgm(false);
    return;
  }
  if (currentBgm === pendingBgm && bgmPlayers[activePlayer] && !hiddenPaused) return;

  ensureBgmPlayers();
  const switching = !!currentBgm;
  const nextIndex = switching ? 1 - activePlayer : 0;
  const outgoingIndex = switching ? activePlayer : -1;
  stopFade();
  homeHandoff = false;
  playPlayer(nextIndex, pendingBgm, 0);
  fadeTo(nextIndex, targetBgmVolume(), FADE_MS);
  if (outgoingIndex >= 0) {
    fadeTo(outgoingIndex, 0, FADE_MS, () => stopPlayer(outgoingIndex));
    const leftover = 1 - outgoingIndex;
    if (leftover !== nextIndex) stopPlayer(leftover);
  }
  activePlayer = nextIndex;
  currentBgm = pendingBgm;
}

function stopBgm(clearPending) {
  stopFade();
  bgmPlayers.forEach((_, index) => stopPlayer(index));
  currentBgm = '';
  homeHandoff = false;
  if (clearPending) pendingBgm = '';
}

function playSfx(name) {
  if (!unlocked) return;
  if (!readSettings().sfx) return;
  const src = AUDIO_PATHS[name];
  if (!src) return;
  if (name === 'meow' || CAT_SFX[name] || name === 'orange' || name === 'flash' || name === 'milk' || name === 'rice' || name === 'tiger') {
    const now = Date.now();
    if (now - lastMeowAt < 1500) return;
    lastMeowAt = now;
  }
  if ((name === 'win' || name === 'lose') && resultPlayed) return;
  if (name === 'win' || name === 'lose') resultPlayed = true;

  if (!sfxPool[name]) sfxPool[name] = createContext();
  const ctx = sfxPool[name];
  if (!ctx) return;
  try {
    ctx.stop();
    ctx.src = resolveSrc(src);
    ctx.volume = name === 'office' ? 0.12 : SFX_VOLUME;
    ctx.play();
  } catch (error) {
    // ignore
  }
}

function playCatSfx(type) {
  playSfx(CAT_SFX[type] || 'meow');
}

function playOffice() {
  if (!unlocked || !readSettings().sfx) return;
  if (officeOn && officePlayer) return;
  if (!officePlayer) officePlayer = createContext();
  if (!officePlayer) return;
  try {
    officePlayer.loop = true;
    officePlayer.src = resolveSrc(AUDIO_PATHS.office);
    officePlayer.volume = 0.12;
    officePlayer.play();
    officeOn = true;
  } catch (error) {
    officeOn = false;
  }
}

function stopOffice() {
  officeOn = false;
  if (!officePlayer) return;
  try { officePlayer.stop(); } catch (error) { /* ignore */ }
}

function clearSfx() {
  resultPlayed = false;
  Object.keys(sfxPool).forEach((name) => {
    const ctx = sfxPool[name];
    if (!ctx) return;
    try { ctx.stop(); } catch (error) { /* ignore */ }
  });
}

function duckBgm(on) {
  ducked = !!on;
  const player = bgmPlayers[activePlayer];
  if (player && currentBgm) player.volume = targetBgmVolume();
}

function syncFromSettings() {
  const settings = readSettings();
  if (!settings.sfx) stopOffice();
  else if (pendingBgm === 'home') playOffice();
  if (!settings.music) {
    stopBgm(false);
    return;
  }
  if (unlocked && pendingBgm) {
    const resume = pendingBgm;
    currentBgm = '';
    playBgm(resume);
  }
}

function pauseBgm() {
  hiddenPaused = true;
  bgmPlayers.forEach((player) => {
    if (!player) return;
    try { player.pause(); } catch (error) { /* ignore */ }
  });
  if (officePlayer) {
    try { officePlayer.pause(); } catch (error) { /* ignore */ }
  }
}

function resumeBgm() {
  if (!hiddenPaused) return;
  hiddenPaused = false;
  if (!unlocked) return;
  if (readSettings().music) {
    const player = bgmPlayers[activePlayer];
    if (player && currentBgm) {
      player.volume = targetBgmVolume();
      try { player.play(); } catch (error) { /* ignore */ }
    } else if (pendingBgm) {
      playBgm(pendingBgm);
    }
  }
  if (officePlayer && readSettings().sfx && pendingBgm === 'home') {
    try { officePlayer.play(); } catch (error) { /* ignore */ }
  }
}

function bindInterrupts() {
  if (typeof wx === 'undefined') return;
  if (wx.onAudioInterruptionBegin) {
    wx.onAudioInterruptionBegin(() => pauseBgm());
  }
  if (wx.onAudioInterruptionEnd) {
    wx.onAudioInterruptionEnd(() => resumeBgm());
  }
}

module.exports = {
  AUDIO_PATHS,
  unlockAudio,
  playBgm,
  stopBgm,
  playSfx,
  playCatSfx,
  playOffice,
  stopOffice,
  clearSfx,
  duckBgm,
  syncFromSettings,
  pauseBgm,
  resumeBgm,
  bindInterrupts,
};
