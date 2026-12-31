const Storage = require('./storage');

const LEGACY_KEY = 'matchSave';
const MODES = ['campaign', 'daily', 'challenge', 'trial'];

function matchId(mode, level, seed) {
  if (mode === 'daily') return `daily:v2:${(level && level.dailyKey) || seed || ''}`;
  if (level && level.revision) return mode + ':' + level.id + ':' + level.revision;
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
  const mode = modeOfId(legacy.id);
  if (!mode || !snapshotOk(legacy.snapshot)) return;
  try {
    if (!Storage.read(slotKey(mode)) && !Storage.set(slotKey(mode),legacy)) return;
    Storage.remove(LEGACY_KEY);
  } catch (_) { /* Retry later without discarding the legacy run. */ }
}

function read(mode) {
  migrateLegacy();
  return Storage.get(slotKey(mode), null);
}

function write(payload) {
  const mode = modeOfId(payload && payload.id) || (payload && payload.mode) || 'campaign';
  return Storage.set(slotKey(mode), payload) ? payload : null;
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

// Retain only what undo and the post-game replay need, without animation frames.
function saveTurns(engine) {
  return engine.history.map(({ tool, place }, index) => ({
    tool, place, before: engine.undoStack[index],
  }));
}

function restoreTurns(engine, turns) {
  if (!Array.isArray(turns) || !turns.length || turns.length > engine.turn) return false;
  const valid = turns.every((entry, i) => entry && snapshotOk(entry.before)
    && entry.before.turn === engine.turn - turns.length + i
    && ['box', 'fish', 'coffee', 'legacyCoffee', 'coffeeBox', 'steel'].includes(entry.tool)
    && Array.isArray(entry.place) && entry.place.length === 2
    && entry.place.every(Number.isInteger) && engine.inside(...entry.place));
  if (!valid) return false;
  engine.history = turns.map(({ tool, place }) => ({ tool: tool === 'coffee' ? 'legacyCoffee' : tool, place }));
  engine.undoStack = turns.map(entry => entry.before);
  return true;
}

module.exports = {
  saveTurns,
  restoreTurns,
  matchId,
  slotKey,
  read,
  write,
  clear,
  matches,
  snapshotOk,
};
