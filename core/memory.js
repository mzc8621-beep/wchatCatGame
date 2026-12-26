const Storage = require('./storage');

function emptyMemory() {
  return {
    encounterCount: {},
    catchCount: {},
    escapeCount: {},
    recentSpeech: {},
  };
}

function readMemory() {
  const raw = Storage.get('personalityMemory', emptyMemory()) || emptyMemory();
  return {
    encounterCount: raw.encounterCount || {},
    catchCount: raw.catchCount || {},
    escapeCount: raw.escapeCount || {},
    recentSpeech: raw.recentSpeech || {},
  };
}

function saveMemory(memory) {
  Storage.set('personalityMemory', memory || emptyMemory());
}

module.exports = {
  emptyMemory,
  readMemory,
  saveMemory,
};
