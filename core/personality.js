const CAT_ROSTER = require('../data/cats');
const { readMemory, saveMemory } = require('./memory');

function pickOne(list, seed = 0) {
  if (!list || !list.length) return '';
  return list[Math.abs(seed) % list.length];
}

function hashText(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

class PersonalitySystem {
  constructor(persist = true) {
    this.persist = persist;
    this.memory = persist ? readMemory() : {
      encounterCount: {},
      catchCount: {},
      escapeCount: {},
      recentSpeech: {},
    };
  }

  save() {
    if (this.persist) saveMemory(this.memory);
  }

  getCatMeta(type) {
    return CAT_ROSTER[type] || CAT_ROSTER.orange;
  }

  noteEncounter(type) {
    this.memory.encounterCount[type] = (this.memory.encounterCount[type] || 0) + 1;
  }

  noteCaught(type) {
    this.memory.catchCount[type] = (this.memory.catchCount[type] || 0) + 1;
  }

  noteEscaped(type) {
    this.memory.escapeCount[type] = (this.memory.escapeCount[type] || 0) + 1;
  }

  chooseSpeech(type, scene, context = {}) {
    const meta = this.getCatMeta(type);
    const pool = ((meta.catchphrases && meta.catchphrases[scene]) || []).slice();
    const caught = this.memory.catchCount[type] || 0;
    const escaped = this.memory.escapeCount[type] || 0;
    if (caught >= 3 && (scene === 'trapped' || scene === 'blocked')) {
      pool.push('又是你，老板。');
    }
    if (caught >= 6 && (scene === 'idle' || scene === 'bored')) {
      pool.push('你怎么又来加班？');
    }
    if (escaped >= 3 && (scene === 'escaped' || scene === 'nearExit')) {
      pool.push('这招我熟。');
    }
    if (escaped >= 6 && (scene === 'idle' || scene === 'nearExit')) {
      pool.push('这扇门我走过好多次。');
    }
    const hour = new Date().getHours();
    if (hour < 5 && (scene === 'idle' || scene === 'bored')) {
      pool.push('这么晚还不睡？');
    }
    if (new Date().getDay() === 1 && (scene === 'idle' || scene === 'bored')) {
      pool.push('周一别加戏。');
    }
    if (!pool.length) return '';

    const turnSeed = context.turn || 0;
    const catSeed = hashText(type + scene + JSON.stringify(context.extra || {}));
    const index = (turnSeed + catSeed) % pool.length;
    const line = pool[index];

    const last = this.memory.recentSpeech[type];
    if (last === line && pool.length > 1) {
      return pool[(index + 1) % pool.length];
    }

    this.memory.recentSpeech[type] = line;
    return line;
  }

  buildReaction(type, eventName, context = {}) {
    const meta = this.getCatMeta(type);
    const line = this.chooseSpeech(type, eventName, context);

    return {
      type: eventName,
      line,
      meta,
      mood: this.getMoodByEvent(eventName, meta.reactionType),
    };
  }

  getMoodByEvent(eventName, reactionType) {
    const map = {
      lazy: {
        blocked: 'calm',
        nearExit: 'smug',
        trapped: 'sleepy',
        escaped: 'happy',
        idle: 'bored',
        yawn: 'bored',
        sleep: 'sleepy',
        smell: 'curious',
        eat: 'happy',
        wake: 'curious',
      },
      cool: {
        blocked: 'focused',
        nearExit: 'alert',
        trapped: 'annoyed',
        escaped: 'confident',
        idle: 'watching',
        charge: 'alert',
        smash: 'confident',
      },
      mischief: {
        blocked: 'mocking',
        nearExit: 'smug',
        trapped: 'angry',
        escaped: 'playful',
        idle: 'curious',
        feint: 'smug',
        tiptoe: 'playful',
      },
      shy: {
        blocked: 'nervous',
        nearExit: 'worried',
        trapped: 'wronged',
        escaped: 'relieved',
        idle: 'timid',
        follow: 'worried',
      },
    };

    const group = map[reactionType] || map.lazy;
    return group[eventName] || 'calm';
  }
}

module.exports = PersonalitySystem;
