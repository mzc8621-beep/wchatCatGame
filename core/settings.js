const Storage = require('./storage');

const DEFAULTS = {
  music: true,
  sfx: true,
  vibrate: true,
  reducedMotion: false,
};

function readSettings() {
  const raw = Storage.get('settings', null);
  const legacyMotion = Storage.get('reducedMotion', DEFAULTS.reducedMotion);
  return {
    music: raw && typeof raw.music === 'boolean' ? raw.music : DEFAULTS.music,
    sfx: raw && typeof raw.sfx === 'boolean' ? raw.sfx : DEFAULTS.sfx,
    vibrate: raw && typeof raw.vibrate === 'boolean' ? raw.vibrate : DEFAULTS.vibrate,
    reducedMotion: raw && typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : !!legacyMotion,
  };
}

function saveSettings(next) {
  const settings = {
    ...readSettings(),
    ...next,
  };
  Storage.set('settings', settings);
  Storage.set('reducedMotion', !!settings.reducedMotion);
  return settings;
}

function toggleSetting(key) {
  const settings = readSettings();
  settings[key] = !settings[key];
  return saveSettings(settings);
}

module.exports = {
  DEFAULTS,
  readSettings,
  saveSettings,
  toggleSetting,
};
