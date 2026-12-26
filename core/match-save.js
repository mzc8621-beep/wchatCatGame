const Storage = require('./storage');

const LEGACY_KEY = 'matchSave';
const MODES = ['campaign', 'daily', 'challenge', 'trial'];

function matchId(mode, level, seed) {
  if (mode === 'daily') return `daily:v2:${(level && level.dailyKey) || seed || ''}`;
  if (mode === 'trial' || mode === 'challenge') return `${mode}:${(level && level.id) || 0}`;
  return `campaign:${(level && level.id) || 0}`;
}

function slotKey(mode) {
  return `matchSave:${MODES.indexOf(mode) >= 0 ? mode : 'campaign'}`;
}

function modeOfId(id) {
  const mode = String(id || '').split(':')[0];
  return MODES.indexOf(mode) >= 0 ? mode : '';
}

function snapshotOk(snapshot) {
  if (!snapshot || snapshot.status !== 'playing') return false;
  if (!Array.isArray(snapshot.cats) || !snapshot.cats.length) return false;
  if (!Array.isArray(snapshot.playerBlocks)) return false;
  return Number.isFinite(Number(snapshot.turn));
}

function migrateLegacy() {
  const legacy = Storage.get(LEGACY_KEY, null);
  if (!legacy) return;
  Storage.remove(LEGACY_KEY);
  const mode = modeOfId(legacy.id);
  if (mode && snapshotOk(legacy.snapshot) && !Storage.get(slotKey(mode), null)) {
    Storage.set(slotKey(mode), legacy);
  }
}

function read(mode) {
  migrateLegacy();
  return Storage.get(slotKey(mode), null);
}

function write(payload) {
  const mode = modeOfId(payload && payload.id) || (payload && payload.mode) || 'campaign';
  Storage.set(slotKey(mode), payload);
  return payload;
}

function clear(mode) {
  if (!mode) {
    Storage.remove(LEGACY_KEY);
    MODES.forEach((item) => Storage.remove(slotKey(item)));
    return;
  }
  Storage.remove(slotKey(mode));
}

function matches(saved, mode, level, seed) {
  if (!saved || !snapshotOk(saved.snapshot)) return false;
  return saved.id === matchId(mode, level, seed);
}

module.exports = {
  matchId,
  slotKey,
  read,
  write,
  clear,
  matches,
  snapshotOk,
};
