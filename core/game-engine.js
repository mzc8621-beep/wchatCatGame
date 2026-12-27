const {
  shortestPath,
  shortestFirstSteps,
  neighbors,
  shortestBreakPath,
  pathLength,
  manhattan,
  key,
} = require('../utils/pathfinding');
const PersonalitySystem = require('./personality');

const CAT_TYPES = {
  orange: {
    label: '摸鱼橘猫',
    color: '#FF985E',
    desc: '每隔三回合会打盹，闻到小鱼干会改道。',
  },
  black: {
    label: '特种兵黑猫',
    color: '#3C3C3C',
    desc: '每隔四回合会连续移动两格。',
  },
  milk: {
    label: '欠揍奶牛猫',
    color: '#FFFFFF',
    desc: '有两条等长退路时会先做假动作。',
  },
  snow: {
    label: '社恐实习生',
    color: '#F8F4EE',
    desc: '胆小谨慎，会跟随附近的同伴。',
  },
  tiger: {
    label: '暴躁狸花猫',
    color: '#C9844A',
    desc: '每局可以撞碎一次普通纸箱。',
  },
};

function cloneCat(cat) {
  return {
    ...cat,
    lastPath: (cat.lastPath || []).slice(),
    smashTarget: cat.smashTarget ? cat.smashTarget.slice() : null,
    feint: cat.feint ? { ...cat.feint } : null,
  };
}

class GameEngine {
  constructor(level, { simulate = false } = {}) {
    this.level = level;
    this.rows = level.rows;
    this.cols = level.cols;
    this.walls = new Set(level.walls.map(([r, c]) => key(r, c)));
    this.exits = level.exits.map(([r, c]) => [r, c]);
    this.exitSet = new Set(level.exits.map(([r, c]) => key(r, c)));
    this.playerBlocks = new Set();
    this.steelBlocks = new Set();
    this.obstaclesLeft = level.obstacles;
    this.belts = new Map((level.belts||[]).map(([r,c,dr,dc])=>[key(r,c),[dr,dc]]));
    this.boosts = new Set((level.boosts || []).map(([r, c]) => key(r, c)));
    this.narrow = new Set((level.narrow || []).map(p=>key(...p)));
    this.glass = new Set((level.glass || []).map(p => key(...p)));
    if(level.cats.some(cat=>cat.type==='pudding')) {
      for (const gap of this.narrow) this.walls.delete(gap);
    }
    this.gates = new Set((level.gates || []).map(p => key(...p)));
    this.plate = level.plate && key(...level.plate);
    this.spentTiles = new Set();
    this.turn = 0;
    this.status = 'playing';
    this.message = '';
    this.events = [];
    this.history = [];
    this.undoStack = [];
    this.undoLimit = level.undoLimit || 1;
    this.undoUsed = 0;
    this.fish = level.fish ? { row: level.fish[0], col: level.fish[1], eaten: false } : null;
    const items = level.items || {};
    this.fishCount = items.fish != null ? items.fish : (level.id >= 4 ? 1 : 0);
    this.coffeeCount = items.coffee != null ? items.coffee : (level.id >= 7 ? 1 : 0);
    const hasTiger = (level.cats || []).some((cat) => cat.type === 'tiger');
    this.steelCount = items.steel != null ? items.steel : (hasTiger && (level.id || 0) >= 10 ? 1 : 0);
    this.itemsUsed = 0;
    this.coffee = null;
    this.coffeeSkip = false;
    this.portals = this.buildPortals(level.elevators || []);
    this.movers = (level.movers || []).map((item) => ({ ...item }));
    this.jam = null;
    this.pendingEvent = '';
    this.pendingEventCell = null;
    this.eventNotice = '';
    this.eventBubble = '';
    this.eventPlan = Array.isArray(level.eventPlan) ? level.eventPlan.slice() : null;
    this.eventsOn = level.events === true || !!level.dailyKey;
    const flags = level.abilities || {};
    this.abilities = {
      orangeSleep: flags.orangeSleep !== false,
      flashSprint: flags.flashSprint !== false,
      milkFeint: flags.milkFeint !== false,
      riceFollow: flags.riceFollow !== false,
      tigerSmash: flags.tigerSmash !== false,
    };
    this.personality = new PersonalitySystem(!simulate);
    this.cats = level.cats.map((cat,index)=>this.makeCat(cat,index));

    for (const cat of this.cats) {
      const nearest = this.exits.slice().sort((a, b) => {
        const da = Math.abs(a[0] - cat.row) + Math.abs(a[1] - cat.col);
        const db = Math.abs(b[0] - cat.row) + Math.abs(b[1] - cat.col);
        return da - db;
      })[0];
      if (nearest && nearest[1] < cat.col) cat.facing = 'left';
      this.personality.noteEncounter(cat.type);
      cat.lastPath = this.findExitPath(cat) || [];
    }

    this.refreshTelegraphs(true);
    this.refreshEventTelegraph();
  }

  makeCat(cat,index) {
    return {
      id: `${cat.type}_${index}`,
      type: cat.type,
      row: cat.pos[0],
      col: cat.pos[1],
      escaped: false,
      trapped: false,
      lastPath: [],
      bumpTimer: 0,
      taunt: '',
      mood: 'calm',
      reaction: null,
      facing: 'right',
      sleeping: false,
      yawning: false,
      charging: false,
      smashTarget: null,
      smashUsed: false,
      feint: null,
      feintCooldown: 0,
      followId: null,
      followDisabled: 0,
      lastFollowPair: '',
      caughtNoted: false,
      pose: 'idle',
      skillFrame: 0,
    };
  }

  callBackup() {
    const backup=this.level.reinforcement;
    if (!backup || backup.turn!==this.turn || this.cats.some(cat=>cat.escaped)) return;
    const [r,c]=backup.pos;
    const blocked=this.playerBlocks.has(key(r,c))||this.cats.some(cat=>cat.row===r&&cat.col===c);
    if (!blocked) {
      this.cats.push(this.makeCat(backup,this.cats.length));
      this.refreshTelegraphs(false);
    }
    this.pushEvent({kind:blocked?'blockedBackup':'backup'});
  }

  buildPortals(pairs) {
    const map = {};
    (pairs || []).forEach((pair) => {
      if (!pair || pair.length < 2) return;
      map[key(pair[0][0], pair[0][1])] = [pair[1][0], pair[1][1]];
      map[key(pair[1][0], pair[1][1])] = [pair[0][0], pair[0][1]];
    });
    return map;
  }

  moverKeys() {
    return this.movers.map((item) => key(item.row, item.col));
  }

  clonePointSet(includeJam = true, includeMovers = true) {
    const extra = includeMovers ? this.moverKeys() : [];
    if (includeJam && this.jam) extra.push(key(this.jam.row, this.jam.col));
    return new Set([...this.walls, ...this.playerBlocks, ...extra]);
  }

  inside(row, col) {
    return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
  }

  isExit(row, col) {
    return this.exitSet.has(key(row, col));
  }

  isFishCell(row, col) {
    return this.fish && !this.fish.eaten && this.fish.row === row && this.fish.col === col;
  }

  abilityOn(name, cat) {
    if (!this.abilities[name]) return false;
    if (name === 'orangeSleep') return cat.type === 'orange';
    if (name === 'flashSprint') return cat.type === 'black';
    if (name === 'milkFeint') return cat.type === 'milk';
    if (name === 'riceFollow') return cat.type === 'snow';
    if (name === 'tigerSmash') return cat.type === 'tiger';
    return false;
  }

  occupiedByOthers(cat, extra = null, includeJam = true) {
    const blocks = extra || this.clonePointSet(includeJam);
    for (const other of this.cats) {
      if (other === cat || other.escaped) continue;
      blocks.add(key(other.row, other.col));
    }
    return blocks;
  }

  walkBlocked(cat, ignoreCats = false, includeJam = true, includeMovers = true) {
    const blocks = ignoreCats
      ? this.clonePointSet(includeJam, includeMovers)
      : this.occupiedByOthers(cat, null, includeJam);
    if(cat.type!=='pudding') for (const gap of this.narrow) blocks.add(gap);
    return (row, col) => !this.inside(row, col) || blocks.has(key(row, col));
  }

  furnitureBlocked(row, col, includeJam = true, includeMovers = true) {
    if (!this.inside(row, col) || this.walls.has(key(row, col))) return true;
    if (includeMovers && this.movers.some((item) => item.row === row && item.col === col)) return true;
    return !!(includeJam && this.jam && this.jam.row === row && this.jam.col === col);
  }

  isPlayerBox(row, col) {
    return this.playerBlocks.has(key(row, col));
  }

  isSteelBox(row, col) {
    return this.steelBlocks.has(key(row, col));
  }

  isBreakableBox(row, col) {
    return this.isPlayerBox(row, col) && !this.isSteelBox(row, col);
  }

  findExitPath(cat, ignoreCats = false, includeJam = true, includeMovers = true) {
    const blocked=this.walkBlocked(cat,ignoreCats,includeJam,includeMovers);
    const start=[cat.row,cat.col];
    if(!this.level.preferSpace)return shortestPath(start,this.exits,blocked,this.portals);
    // Sprint only: break equal-distance ties by the number of open escape routes.
    const {path,firstSteps}=shortestFirstSteps(start,this.exits,blocked,this.portals);
    if(firstSteps.length<2)return path;
    const space=([r,c])=>neighbors(r,c,this.portals).filter(([a,b])=>!blocked(a,b)).length;
    const step=firstSteps.reduce((best,next)=>space(next)>space(best)?next:best);
    return [start,...shortestPath(step,this.exits,blocked,this.portals)];
  }

  findFishPath(cat) {
    if (!this.fish || this.fish.eaten) return null;
    return shortestPath(
      [cat.row, cat.col],
      [[this.fish.row, this.fish.col]],
      this.walkBlocked(cat),
      this.portals
    );
  }

  findBreakPath(cat, ignoreCats = false, includeJam = true, includeMovers = true) {
    if (!this.abilityOn('tigerSmash', cat) || cat.smashUsed) return null;
    const catsBlock = new Set();
    if (!ignoreCats) {
      for (const other of this.cats) {
        if (other === cat || other.escaped) continue;
        catsBlock.add(key(other.row, other.col));
      }
    }
    return shortestBreakPath(
      [cat.row, cat.col],
      this.exits,
      (row, col) => this.furnitureBlocked(row, col, includeJam, includeMovers) || catsBlock.has(key(row, col)),
      (row, col) => this.isBreakableBox(row, col),
      this.portals
    );
  }

  adjacent(cat, row, col) {
    return manhattan([cat.row, cat.col], [row, col]) === 1;
  }

  setFacing(cat, nextCol) {
    if (nextCol < cat.col) cat.facing = 'left';
    if (nextCol > cat.col) cat.facing = 'right';
  }

  speak(cat, scene, extra = {}) {
    cat.reaction = this.personality.buildReaction(cat.type, scene, {
      turn: this.turn,
      extra,
    });
    cat.mood = cat.reaction.mood;
    cat.taunt = extra.line || cat.reaction.line;
  }

  pushEvent(event) {
    this.events.push(event);
  }

  canPlaceOn(row, col) {
    if (this.status !== 'playing') return { ok: false, reason: '当前不可操作' };
    if (!this.inside(row, col)) return { ok: false, reason: '点错位置了' };
    const cellKey = key(row, col);
    if (this.narrow.has(cellKey)) return {ok:false,reason:'窄缝不能放箱子'};
    if (this.glass.has(cellKey)) return { ok: false, reason: '玻璃地面不能放东西' };
    if (this.gates.has(cellKey)) return { ok: false, reason: '闸口不能放东西，用箱子压开关' };
    if (this.walls.has(cellKey)) return { ok: false, reason: '这里本来就有家具' };
    if (this.movers.some((item) => item.row === row && item.col === col)) {
      return { ok: false, reason: '移动工位不能堵' };
    }
    if (this.jam && this.jam.row === row && this.jam.col === col) {
      return { ok: false, reason: '打印机正卡着' };
    }
    if (this.playerBlocks.has(cellKey)) return { ok: false, reason: '这里已经有障碍物了' };
    if (this.exitSet.has(cellKey)) return { ok: false, reason: '出口不能堵' };
    if (this.isFishCell(row, col)) return { ok: false, reason: '不能盖住小鱼干' };
    if (this.cats.some((cat) => !cat.escaped && cat.row === row && cat.col === col)) {
      return { ok: false, reason: '不能放到猫身上' };
    }
    return { ok: true };
  }

  capture() {
    return {
      cats: this.cats.map(cloneCat),
      spentTiles: [...this.spentTiles],
      playerBlocks: [...this.playerBlocks],
      steelBlocks: [...this.steelBlocks],
      obstaclesLeft: this.obstaclesLeft,
      turn: this.turn,
      status: this.status,
      message: this.message,
      fish: this.fish ? { ...this.fish } : null,
      fishCount: this.fishCount,
      coffeeCount: this.coffeeCount,
      steelCount: this.steelCount,
      itemsUsed: this.itemsUsed,
      coffee: this.coffee ? { ...this.coffee } : null,
      coffeeSkip: this.coffeeSkip,
      movers: this.movers.map((item) => ({ ...item })),
      jam: this.jam ? { ...this.jam } : null,
      pendingEvent: this.pendingEvent,
      pendingEventCell: this.pendingEventCell ? { ...this.pendingEventCell } : null,
      eventNotice: this.eventNotice,
      eventBubble: this.eventBubble,
      undoUsed: this.undoUsed,
    };
  }

  exportState() {
    return this.capture();
  }

  importState(snapshot) {
    const ok = this.restore(snapshot);
    if (!ok) return false;
    this.undoUsed = snapshot.undoUsed || 0;
    this.undoStack = [];
    this.refreshTelegraphs(this.turn === 0);
    this.refreshEventTelegraph();
    return true;
  }

  restore(snapshot) {
    if (!snapshot) return false;
    this.cats = snapshot.cats.map(cloneCat);
    this.spentTiles = new Set(snapshot.spentTiles || []);
    this.playerBlocks = new Set(snapshot.playerBlocks);
    this.steelBlocks = new Set(snapshot.steelBlocks || []);
    this.obstaclesLeft = snapshot.obstaclesLeft;
    this.turn = snapshot.turn;
    this.status = snapshot.status;
    this.message = snapshot.message;
    this.fish = snapshot.fish ? { ...snapshot.fish } : null;
    this.fishCount = snapshot.fishCount;
    this.coffeeCount = snapshot.coffeeCount;
    this.steelCount = snapshot.steelCount || 0;
    this.itemsUsed = snapshot.itemsUsed;
    this.coffee = snapshot.coffee ? { ...snapshot.coffee } : null;
    this.coffeeSkip = !!snapshot.coffeeSkip;
    this.movers = (snapshot.movers || this.movers).map((item) => ({ ...item }));
    this.jam = snapshot.jam ? { ...snapshot.jam } : null;
    this.pendingEvent = snapshot.pendingEvent || '';
    this.pendingEventCell = snapshot.pendingEventCell ? { ...snapshot.pendingEventCell } : null;
    this.eventNotice = snapshot.eventNotice || '';
    this.eventBubble = snapshot.eventBubble || '';
    this.events = [];
    return true;
  }

  undoLeft() {
    return Math.max(0, this.undoLimit - this.undoUsed);
  }

  canUndo() {
    return this.status === 'playing' && this.undoStack.length > 0 && this.undoLeft() > 0;
  }

  peekUndoSnapshot() {
    return this.undoStack.length ? this.undoStack[this.undoStack.length - 1] : null;
  }

  undo() {
    if (!this.canUndo()) return false;
    const snapshot = this.undoStack.pop();
    this.history.pop();
    const restored = this.restore(snapshot);
    if (restored) this.undoUsed += 1;
    return restored;
  }

  plateBlocked(row, col) {
    return this.plate === key(row,col) && this.cats.some(cat => this.gates.has(key(cat.row, cat.col)));
  }

  commitAction(place, tool) {
    const closes = (tool === 'box' || tool === 'coffeeBox' || tool === 'steel') && this.plate === key(...place);
    if (closes) {
      // Latching shutters are permanent even if the tiger destroys the trigger box.
      this.spentTiles.add(this.plate);
      for (const cell of this.gates) {
        this.playerBlocks.add(cell);
        this.steelBlocks.add(cell);
      }
    }
    this.advanceCats();
    if(this.level.reinforcement)this.callBackup();
    this.evaluateState();
    this.history.push({
      turn: this.turn,
      place,
      tool,
      events: this.events.slice(),
      cats: this.cats.map(cloneCat),
      blocks: [...this.playerBlocks],
      status: this.status,
    });
    const result = { ok: true, events: this.events.slice() };
    if (closes) result.bonus = '闸门已锁定，虎哥也撞不开';
    return result;
  }

  activeTiles() {
    const shift = this.level.shift;
    return shift ? shift.cells.filter(cell => !this.spentTiles.has(key(cell.row, cell.col))) : [];
  }

  mirrorCell(row,col){
    const mode=this.level.mirror;
    if(!mode)return null;
    const r=mode==='horizontal'||mode==='center'?this.rows-1-row:row;
    const c=mode==='vertical'||mode==='center'?this.cols-1-col:col;
    return (r!==row||c!==col)&&this.canPlaceOn(r,c).ok?[r,c]:null;
  }

  placeObstacle(row, col, brew = false) {
    if (this.plateBlocked(row, col)) return { ok: false, reason: '猫咪在闸口，暂时不能落闸' };
    const check = this.canPlaceOn(row, col);
    if (!check.ok) return check;
    if (this.obstaclesLeft <= 0) return { ok: false, reason: '障碍物用完了' };

    // Coffee and a normal box form one reversible action. Never spend on a free pause.
    if (brew) {
      if (this.coffeeCount <= 0) return { ok: false, reason: '咖啡用完了' };
      if (this.coffeeSkip || (this.level.shift && this.level.shift.kind === 'pause' &&
          this.activeTiles().some(t => t.row === row && t.col === col))) {
        return { ok: false, reason: '本步已有暂停，换普通纸箱即可' };
      }
    }
    this.undoStack.push(this.capture());
    if (brew) {
      this.coffeeCount--;
      this.itemsUsed++;
      this.coffeeSkip = true;
    }
    this.playerBlocks.add(key(row, col));
    this.obstaclesLeft -= 1;
    const tiles = this.activeTiles();
    const tile = tiles.find(cell => cell.row === row && cell.col === col);
    let bonus = '';
    if(this.level.mirror){
      const other=this.mirrorCell(row,col);
      if(other)this.playerBlocks.add(key(...other));
      bonus=other?'镜像生效 · 放下两箱':'没有可用镜像格 · 只放一箱';
    }
    if (tile) {
      this.spentTiles.add(key(row, col));
      const kind = this.level.shift.kind;
      if (kind === 'weld') {
        this.steelBlocks.add(key(row, col));
        bonus = '焊接完成，虎哥撞不碎了';
      } else if (kind === 'pause') {
        this.coffeeSkip = true;
        bonus = '午休铃响，猫咪暂停一步';
      } else if (kind === 'free') {
        this.obstaclesLeft += 1;
        bonus = '快递签收，本次不耗箱';
      } else if (kind === 'pair') {
        const other = tiles.find(cell => cell !== tile);
        if (other && this.canPlaceOn(other.row, other.col).ok) {
          const id = key(other.row, other.col);
          this.playerBlocks.add(id);
          this.spentTiles.add(id);
          bonus = '双格联动，一次放两箱';
        } else {
          bonus = '另一格被占，只放了一箱';
        }
      }
    }
    if (this.level.supply && !this.spentTiles.has('supply')) {
      this.spentTiles.add('supply');
      this.obstaclesLeft++;
      bonus = '机关补给 · 返还一个纸箱';
    }
    const result = this.commitAction([row, col], brew ? 'coffeeBox' : 'box');
    if (bonus) result.bonus = bonus;
    if (brew) result.bonus = result.bonus ? '咖啡暂停 · ' + result.bonus : '咖啡生效！猫咪本步休息';
    return result;
  }

  placeFish(row, col) {
    const check = this.canPlaceOn(row, col);
    if (!check.ok) return check;
    if (this.fishCount <= 0) return { ok: false, reason: '小鱼干用完了' };
    if (this.fish && !this.fish.eaten) return { ok: false, reason: '场上已经有小鱼干了' };

    this.undoStack.push(this.capture());
    this.fish = { row, col, eaten: false };
    this.fishCount -= 1;
    this.itemsUsed += 1;
    return this.commitAction([row, col], 'fish');
  }

  placeCoffee(row, col) {
    return this.placeObstacle(row, col, true);
  }

  // Pre-1.6 replay only. These turns did not put a box on the board.
  replayLegacyCoffee(row, col) {
    const check = this.canPlaceOn(row, col);
    if (!check.ok) return check;
    if (this.coffeeCount <= 0) return { ok: false, reason: '咖啡用完了' };

    this.undoStack.push(this.capture());
    this.coffee = { row, col };
    this.coffeeCount -= 1;
    this.itemsUsed += 1;
    this.coffeeSkip = true;
    return this.commitAction([row, col], 'coffee');
  }

  placeSteel(row, col) {
    if (this.plateBlocked(row, col)) return { ok: false, reason: '猫咪在闸口，暂时不能落闸' };
    const check = this.canPlaceOn(row, col);
    if (!check.ok) return check;
    if (this.steelCount <= 0) return { ok: false, reason: '加固纸箱用完了' };

    this.undoStack.push(this.capture());
    this.playerBlocks.add(key(row, col));
    this.steelBlocks.add(key(row, col));
    this.steelCount -= 1;
    this.itemsUsed += 1;
    return this.commitAction([row, col], 'steel');
  }

  sortCats(list) {
    return list.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  }

  advanceCats() {
    this.turn += 1;
    this.events = [];
    this.movedThisTurn = {};
    this.clearTransient();

    if (this.coffeeSkip) {
      this.coffeeSkip = false;
      this.cats.forEach((cat) => {
        if (cat.escaped) return;
        cat.pose = 'idle';
        this.pushEvent({ kind: 'coffee', id: cat.id });
      });
      this.shiftMovers();
      this.resolveWorldEvent();
      this.refreshTelegraphs(false);
      this.refreshEventTelegraph();
      this.coffee = null;
      return;
    }

    const snapshot = {};
    this.cats.forEach((cat) => {
      snapshot[cat.id] = { row: cat.row, col: cat.col };
    });

    const leaders = this.sortCats(this.cats.filter((cat) => cat.type !== 'tiger' && cat.type !== 'snow'));
    const tigers = this.sortCats(this.cats.filter((cat) => cat.type === 'tiger'));
    const rice = this.sortCats(this.cats.filter((cat) => cat.type === 'snow'));

    leaders.forEach((cat) => this.actCat(cat, snapshot));
    tigers.forEach((cat) => this.actCat(cat, snapshot));
    rice.forEach((cat) => this.actRice(cat, snapshot));
    if (this.boosts.size) {
      // Resolve once after normal actions. Landing on another pad cannot chain.
      [...leaders, ...tigers, ...rice].forEach(cat => this.applyBoost(cat));
    }
    this.cats.forEach((cat) => {
      if (!cat.escaped) cat.lastPath = this.findExitPath(cat) || [];
    });

    // Conveyors resolve once, even when two belts meet.
    if(this.belts.size)for(const cat of this.cats){
      const delta=this.belts.get(key(cat.row,cat.col));
      if(!delta||cat.escaped||!this.movedThisTurn[cat.id])continue;
      const r=cat.row+delta[0],c=cat.col+delta[1];
      if(this.canEnter(cat,r,c))this.stepTo(cat,r,c,false,0,'belt');
    }
    this.applySynergy();
    this.applyElevators();
    this.shiftMovers();
    this.resolveWorldEvent();
    this.refreshTelegraphs(false);
    this.refreshEventTelegraph();
  }

  applyBoost(cat) {
    if (!this.movedThisTurn[cat.id] || cat.escaped || cat.charging || cat.sleeping) return;
    if (!this.boosts.has(key(cat.row, cat.col))) return;
    const steps = cat.type === 'black' ? 2 : 1;
    for (let i = 0; i < steps; i += 1) {
      const path = this.findExitPath(cat);
      if (!path || path.length < 2 || !this.canEnter(cat, ...path[1])) break;
      if (!i) this.pushEvent({ kind: 'boost', id: cat.id, at: [cat.row, cat.col] });
      this.stepTo(cat, path[1][0], path[1][1], true, i, 'boost');
      if (cat.escaped || this.portals[key(cat.row, cat.col)]) break;
    }
  }

  clearTransient() {
    this.cats.forEach((cat) => {
      cat.feint = null;
      cat.yawning = false;
      cat.pose = cat.sleeping ? 'sleep' : 'idle';
      cat.skillFrame = 0;
      if (cat.feintCooldown > 0) cat.feintCooldown -= 1;
      if (cat.followDisabled > 0) cat.followDisabled -= 1;
    });
  }

  noteLook(cat) {
    if (!cat || cat.escaped || cat.sleeping) return;
    const prev = cat.lastPath || [];
    const next = this.findExitPath(cat);
    if (!next || next.length < 2 || prev.length < 2) return;
    const oldStep = prev[1];
    const newStep = next[1];
    if (oldStep[0] === newStep[0] && oldStep[1] === newStep[1]) return;
    this.pushEvent({ kind: 'look', id: cat.id });
  }

  pushBox(cat) {
    for (const [dr,dc] of [[-1,0],[0,1],[0,-1],[1,0]]) {
      const r=cat.row+dr,c=cat.col+dc;
      const dest=key(r+dr,c+dc);
      if(!this.isBreakableBox(r,c) || !this.canPlaceOn(r+dr,c+dc).ok ||
        this.plate===dest || this.portals[dest] || this.plate===key(r,c)) continue;
      this.playerBlocks.delete(key(r,c));
      this.playerBlocks.add(dest);
      cat.smashUsed=true;
      break;
    }
  }

  actCat(cat, snapshot) {
    if (cat.escaped) return;
    this.noteLook(cat);
    if (cat.type==='sesame' && !cat.smashUsed) this.pushBox(cat);
    if ((cat.type==='tea' && this.turn%2===0) || (cat.type==='fu' && this.turn===1)
        || (cat.type==='nut' && this.turn===3) || (cat.type==='sage' && this.turn%4===0)) {
      cat.pose='sleep';
      return;
    }
    if ((cat.type==='cake' && this.turn%3===0) || (cat.type==='cola' && this.turn===2)
        || (cat.type==='coal' && this.turn%2===0) || (cat.type==='gold' && this.turn===1)) {
      return this.moveTowardExit(cat,2);
    }
    if (cat.type === 'tiger') {
      this.actTiger(cat);
      return;
    }
    if (this.tryOrangeFish(cat)) return;
    if (this.tryOrangeSleep(cat)) return;
    this.moveTowardExit(cat, this.abilityOn('flashSprint', cat) && this.turn % 4 === 0 ? 2 : 1);
  }

  tryOrangeFish(cat) {
    if (!this.abilityOn('orangeSleep', cat) || !this.fish || this.fish.eaten) return false;
    const path = this.findFishPath(cat);
    if (!path || pathLength(path) > 3) return false;

    const wokeUp = cat.sleeping;
    cat.sleeping = false;
    cat.yawning = false;
    if (wokeUp) {
      this.speak(cat, 'wake', { fish: true, line: '我就闻一下，真的。' });
      this.pushEvent({ kind: 'wake', id: cat.id, fish: [this.fish.row, this.fish.col] });
    }
    this.speak(cat, 'smell', { fish: true, line: '我就闻一下，真的。' });
    cat.pose = 'smell';
    this.pushEvent({ kind: 'smell', id: cat.id, fish: [this.fish.row, this.fish.col] });

    if (path.length <= 1) {
      this.eatFish(cat);
      return true;
    }

    this.stepAlong(cat, path, false, 'fish');
    if (this.isFishCell(cat.row, cat.col)) this.eatFish(cat);
    return true;
  }

  eatFish(cat) {
    if (!this.fish || this.fish.eaten) return;
    this.fish.eaten = true;
    cat.pose = 'eat';
    this.speak(cat, 'eat', { fish: true, line: '我就闻一下，真的。' });
    this.pushEvent({ kind: 'eat', id: cat.id, fish: [this.fish.row, this.fish.col] });
  }

  tryOrangeSleep(cat) {
    if (!this.abilityOn('orangeSleep', cat)) return false;
    if (this.turn % 3 === 0) {
      cat.sleeping = true;
      cat.trapped = false;
      cat.pose = 'sleep';
      cat.lastPath = [];
      this.speak(cat, 'sleep', { sleep: true });
      this.pushEvent({ kind: 'sleep', id: cat.id });
      return true;
    }
    cat.sleeping = false;
    return false;
  }

  moveTowardExit(cat, steps) {
    let moved = false;
    const sprint = steps > 1;
    if (sprint) {
      cat.pose = 'ready';
      this.pushEvent({ kind: 'sprintReady', id: cat.id });
    }
    if (this.abilityOn('milkFeint', cat)) this.prepareFeint(cat);

    for (let i = 0; i < steps; i += 1) {
      const path = this.findExitPath(cat);
      cat.lastPath = path || [];
      if (!path || path.length < 2) {
        this.markTrapped(cat, path);
        break;
      }

      if (path.length <= 3) this.speak(cat, 'nearExit', { distance: path.length });

      const [nextRow, nextCol] = path[1];
      if (!this.canEnter(cat, nextRow, nextCol)) {
        this.markBlocked(cat, 'occupied');
        break;
      }

      this.stepTo(cat, nextRow, nextCol, sprint, i);
      moved = true;
      if (sprint) this.pushEvent({ kind: 'dust', id: cat.id, at: [cat.row, cat.col] });
      if (cat.escaped) break;
    }

    if (!moved && !cat.escaped && !cat.trapped && !cat.sleeping) {
      this.markTrapped(cat, cat.lastPath);
    }

    if (this.abilityOn('orangeSleep', cat) && moved && (this.turn % 3 === 2)) {
      cat.yawning = true;
      cat.pose = 'yawn';
      this.speak(cat, 'yawn', { yawn: true });
      this.pushEvent({ kind: 'yawn', id: cat.id });
    }

    if (sprint && moved) {
      this.pushEvent({ kind: 'sprint', id: cat.id });
    }
  }

  prepareFeint(cat) {
    if (cat.feintCooldown > 0) return;
    const options = shortestFirstSteps([cat.row, cat.col], this.exits, this.walkBlocked(cat), this.portals);
    if (!options.firstSteps || options.firstSteps.length < 2) return;
    const real = options.path[1];
    const fake = options.firstSteps.find(([row, col]) => row !== real[0] || col !== real[1]);
    if (!fake) return;
    cat.feint = { row: fake[0], col: fake[1] };
    cat.feintCooldown = 2;
    cat.pose = 'feint';
    this.speak(cat, 'feint', { fake, line: '诶嘿，骗你的！' });
    this.pushEvent({
      kind: 'feint',
      id: cat.id,
      from: [cat.row, cat.col],
      to: fake,
      real,
    });
  }

  actTiger(cat) {
    if (cat.charging) {
      const stillNeed = this.tigerNeedsSmash(cat);
      if (stillNeed && cat.smashTarget && this.isBreakableBox(cat.smashTarget[0], cat.smashTarget[1])) {
        this.smashBox(cat);
        return;
      }
      cat.charging = false;
      cat.smashTarget = null;
      this.pushEvent({ kind: 'cancelCharge', id: cat.id });
    }

    const path = this.findExitPath(cat);
    if (path && path.length >= 2) {
      this.moveTowardExit(cat, 1);
      return;
    }

    const breakInfo = this.findBreakPath(cat);
    if (!breakInfo || !breakInfo.brokeBox) {
      this.markTrapped(cat, path);
      return;
    }

    const [boxRow, boxCol] = breakInfo.brokeBox;
    if (this.adjacent(cat, boxRow, boxCol)) {
      this.beginCharge(cat, boxRow, boxCol);
      return;
    }

    const approach = this.pathToAdjacentBox(cat, boxRow, boxCol);
    if (approach && approach.length >= 2) {
      this.stepAlong(cat, approach, false, 'exit');
      if (this.adjacent(cat, boxRow, boxCol) && this.tigerNeedsSmash(cat)) {
        this.beginCharge(cat, boxRow, boxCol);
      }
      return;
    }

    this.markTrapped(cat, path);
  }

  tigerNeedsSmash(cat) {
    const path = this.findExitPath(cat);
    if (path && path.length >= 2) return false;
    const breakInfo = this.findBreakPath(cat);
    return !!(breakInfo && breakInfo.brokeBox);
  }

  pathToAdjacentBox(cat, boxRow, boxCol) {
    const spots = [];
    [[boxRow - 1, boxCol], [boxRow + 1, boxCol], [boxRow, boxCol - 1], [boxRow, boxCol + 1]].forEach(([row, col]) => {
      if (!this.inside(row, col)) return;
      if (this.walls.has(key(row, col)) || this.playerBlocks.has(key(row, col))) return;
      if (this.cats.some((other) => other !== cat && !other.escaped && other.row === row && other.col === col)) return;
      spots.push([row, col]);
    });
    if (!spots.length) return null;
    return shortestPath([cat.row, cat.col], spots, this.walkBlocked(cat));
  }

  beginCharge(cat, boxRow, boxCol) {
    cat.charging = true;
    cat.smashTarget = [boxRow, boxCol];
    cat.trapped = false;
    cat.pose = 'charge';
    this.speak(cat, 'charge', { box: [boxRow, boxCol], line: '退后，我来！' });
    this.pushEvent({ kind: 'stare', id: cat.id, box: [boxRow, boxCol] });
    this.pushEvent({ kind: 'charge', id: cat.id, box: [boxRow, boxCol] });
  }

  smashBox(cat) {
    const [boxRow, boxCol] = cat.smashTarget;
    this.playerBlocks.delete(key(boxRow, boxCol));
    this.steelBlocks.delete(key(boxRow, boxCol));
    cat.smashUsed = true;
    cat.charging = false;
    cat.smashTarget = null;
    cat.trapped = false;
    cat.pose = 'smash';
    this.speak(cat, 'smash', { box: [boxRow, boxCol], line: '退后，我来！' });
    this.pushEvent({ kind: 'smash', id: cat.id, box: [boxRow, boxCol] });
    this.pendingThanks = cat.id;
  }

  actRice(cat, snapshot) {
    if (cat.escaped) return;
    this.noteLook(cat);
    if (!this.abilityOn('riceFollow', cat) || cat.followDisabled > 0) {
      cat.followId = null;
      this.moveTowardExit(cat, 1);
      return;
    }

    const friend = this.pickFollowTarget(cat, snapshot);
    if (!friend) {
      cat.followId = null;
      this.moveTowardExit(cat, 1);
      return;
    }

    cat.followId = friend.id;
    const origin = snapshot[friend.id];
    const vacated = origin && (friend.row !== origin.row || friend.col !== origin.col);
    const canEnterOrigin = vacated
      && this.adjacent(cat, origin.row, origin.col)
      && this.canEnter(cat, origin.row, origin.col);

    this.pushEvent({ kind: 'fear', id: cat.id, friendId: friend.id });
    this.pushEvent({ kind: 'spotFriend', id: cat.id, friendId: friend.id });
    cat.pose = 'follow';
    this.speak(cat, 'follow', { friend: friend.type, line: '等等我呀！' });

    if (canEnterOrigin) {
      this.stepTo(cat, origin.row, origin.col, false, 0, 'follow');
      this.noteFollowPair(cat, origin);
      this.pushEvent({ kind: 'wave', id: cat.id });
      return;
    }

    this.moveTowardExit(cat, 1);
    this.pushEvent({ kind: 'wave', id: cat.id });
  }

  pickFollowTarget(cat, snapshot) {
    const friends = this.cats.filter((other) => {
      if (other === cat || other.escaped || other.type === 'snow') return false;
      const pos = snapshot[other.id] || other;
      return manhattan([cat.row, cat.col], [pos.row, pos.col]) <= 2;
    });
    if (!friends.length) return null;
    friends.sort((a, b) => {
      const da = manhattan([cat.row, cat.col], [snapshot[a.id].row, snapshot[a.id].col]);
      const db = manhattan([cat.row, cat.col], [snapshot[b.id].row, snapshot[b.id].col]);
      if (da !== db) return da - db;
      if (a.type === 'tiger' && b.type !== 'tiger') return -1;
      if (b.type === 'tiger' && a.type !== 'tiger') return 1;
      return a.id < b.id ? -1 : 1;
    });
    return friends[0];
  }

  noteFollowPair(cat, origin) {
    const pair = `${origin.row},${origin.col}>${cat.row},${cat.col}`;
    if (cat.lastFollowPair && cat.lastFollowPair === pair) {
      cat.followDisabled = 1;
    }
    cat.lastFollowPair = pair;
  }

  canEnter(cat, row, col) {
    if (!this.inside(row, col)) return false;
    if (this.walls.has(key(row, col)) || this.playerBlocks.has(key(row, col))) return false;
    if (this.movers.some((item) => item.row === row && item.col === col)) return false;
    if (this.jam && this.jam.row === row && this.jam.col === col) return false;
    return !this.cats.some((other) => other !== cat && !other.escaped && other.row === row && other.col === col);
  }

  stepAlong(cat, path, sprint, reason) {
    const [nextRow, nextCol] = path[1];
    if (!this.canEnter(cat, nextRow, nextCol) && !this.isExit(nextRow, nextCol)) {
      this.markBlocked(cat, 'occupied');
      return false;
    }
    this.stepTo(cat, nextRow, nextCol, sprint, 0, reason);
    cat.lastPath = path;
    return true;
  }

  stepTo(cat, nextRow, nextCol, sprint, stepIndex, reason = 'exit') {
    const from = [cat.row, cat.col];
    this.setFacing(cat, nextCol);
    cat.row = nextRow;
    cat.col = nextCol;
    cat.trapped = false;
    cat.sleeping = false;
    cat.pose = sprint ? 'sprint' : 'walk';
    cat.arrivedFrom = from;
    this.movedThisTurn = this.movedThisTurn || {};
    this.movedThisTurn[cat.id] = true;
    this.pushEvent({
      kind: 'move',
      id: cat.id,
      from,
      to: [nextRow, nextCol],
      sprint: !!sprint,
      stepIndex: stepIndex || 0,
      reason,
    });

    if (this.isExit(cat.row, cat.col)) {
      cat.escaped = true;
      this.speak(cat, 'escaped', { success: true });
      this.personality.noteEscaped(cat.type);
      this.pushEvent({ kind: 'escape', id: cat.id, from, to: [nextRow, nextCol] });
    }
  }

  applyElevators() {
    this.cats.forEach((cat) => {
      if (cat.escaped) return;
      if (!this.movedThisTurn || !this.movedThisTurn[cat.id]) return;
      const dest = this.portals[key(cat.row, cat.col)];
      if (!dest) return;
      const cameFromPair = cat.arrivedFrom
        && cat.arrivedFrom[0] === dest[0]
        && cat.arrivedFrom[1] === dest[1];
      if (cameFromPair) return;
      const occupied = this.cats.some((other) => (
        other !== cat && !other.escaped && other.row === dest[0] && other.col === dest[1]
      ));
      if (occupied || this.furnitureBlocked(dest[0], dest[1]) || this.playerBlocks.has(key(dest[0], dest[1]))) {
        return;
      }
      const from = [cat.row, cat.col];
      cat.row = dest[0];
      cat.col = dest[1];
      this.pushEvent({ kind: 'teleport', id: cat.id, from, to: dest.slice() });
      if (this.isExit(cat.row, cat.col)) {
        cat.escaped = true;
        this.speak(cat, 'escaped', { success: true });
        this.personality.noteEscaped(cat.type);
        this.pushEvent({ kind: 'escape', id: cat.id, from, to: dest.slice() });
      }
    });
  }

  shiftMovers() {
    this.movers.forEach((mover) => {
      const delta = mover.dir === 'left' || mover.dir === 'up' ? -1 : 1;
      let nextRow = mover.row;
      let nextCol = mover.col;
      if (mover.dir === 'left' || mover.dir === 'right') nextCol += delta;
      else nextRow += delta;
      const min = mover.min;
      const max = mover.max;
      const axis = mover.dir === 'left' || mover.dir === 'right' ? nextCol : nextRow;
      if (axis < min || axis > max) {
        mover.dir = mover.dir === 'left' ? 'right' : (mover.dir === 'right' ? 'left' : (mover.dir === 'up' ? 'down' : 'up'));
        return;
      }
      const blocked = this.walls.has(key(nextRow, nextCol))
        || this.playerBlocks.has(key(nextRow, nextCol))
        || this.exitSet.has(key(nextRow, nextCol))
        || this.portals[key(nextRow, nextCol)]
        || (this.jam && this.jam.row === nextRow && this.jam.col === nextCol)
        || this.cats.some((cat) => !cat.escaped && cat.row === nextRow && cat.col === nextCol)
        || this.movers.some((other) => other !== mover && other.row === nextRow && other.col === nextCol);
      if (blocked) {
        mover.dir = mover.dir === 'left' ? 'right' : (mover.dir === 'right' ? 'left' : (mover.dir === 'up' ? 'down' : 'up'));
        return;
      }
      mover.row = nextRow;
      mover.col = nextCol;
    });
  }

  eventCycle() {
    return ['boss', 'delivery', 'printer'];
  }

  eventKindAt(turn) {
    if (this.eventPlan && this.eventPlan.length) {
      const hit = this.eventPlan.find((item) => item && item.turn === turn);
      if (hit && hit.kind) return hit.kind === 'takeout' ? 'delivery' : hit.kind;
    }
    const cycle = this.eventCycle();
    return cycle[(turn / 4 - 1) % cycle.length];
  }

  eventCopy(kind) {
    const map = {
      supply: { telegraph: '下一回合：纸箱补给', bubble: '补给到达，纸箱 +1', resolve: '夜班补给送来一个纸箱' },
      boss: { telegraph: '下一回合：老板巡查', bubble: '老板来了！', resolve: '老板来了，猫咪先装忙一回合' },
      delivery: { telegraph: '下一回合：外卖到了', bubble: '谁点的小鱼干？', resolve: '外卖到了，贪吃猫会先闻过去' },
      printer: { telegraph: '下一回合：打印机故障', bubble: '又卡纸了！', resolve: '打印机卡住，这格暂时不能走' },
    };
    return map[kind] || map.boss;
  }

  refreshEventTelegraph() {
    if (!this.eventsOn || this.status !== 'playing') {
      this.pendingEvent = '';
      this.pendingEventCell = null;
      return;
    }
    if ((this.turn + 1) % 4 === 0) {
      this.pendingEvent = this.eventKindAt(this.turn + 1);
      this.pendingEventCell = (this.pendingEvent === 'delivery' || this.pendingEvent === 'printer')
        ? this.findEmptyCell()
        : null;
      this.eventNotice = this.eventCopy(this.pendingEvent).telegraph;
      this.eventBubble = '';
    } else if (!this.eventNotice || this.eventNotice.indexOf('下一回合') === 0) {
      this.pendingEvent = '';
      this.pendingEventCell = null;
      if (this.eventNotice && this.eventNotice.indexOf('下一回合') === 0) this.eventNotice = '';
    }
  }

  findEmptyCell() {
    for (let row = 0; row < this.rows; row += 1) {
      for (let col = 0; col < this.cols; col += 1) {
        const cellKey = key(row, col);
        if (this.walls.has(cellKey) || this.playerBlocks.has(cellKey) || this.exitSet.has(cellKey)) continue;
        if (this.portals[cellKey]) continue;
        if (this.movers.some((item) => item.row === row && item.col === col)) continue;
        if (this.jam && this.jam.row === row && this.jam.col === col) continue;
        if (this.fish && !this.fish.eaten && this.fish.row === row && this.fish.col === col) continue;
        if (this.cats.some((cat) => !cat.escaped && cat.row === row && cat.col === col)) continue;
        return { row, col };
      }
    }
    return null;
  }

  cellStillEmpty(cell) {
    if (!cell) return false;
    const cellKey = key(cell.row, cell.col);
    if (!this.inside(cell.row, cell.col)) return false;
    if (this.walls.has(cellKey) || this.playerBlocks.has(cellKey) || this.exitSet.has(cellKey)) return false;
    if (this.portals[cellKey]) return false;
    if (this.movers.some((item) => item.row === cell.row && item.col === cell.col)) return false;
    if (this.cats.some((cat) => !cat.escaped && cat.row === cell.row && cat.col === cell.col)) return false;
    if (this.fish && !this.fish.eaten && this.fish.row === cell.row && this.fish.col === cell.col) return false;
    return true;
  }

  elevatorOpen(row, col) {
    const dest = this.portals[key(row, col)];
    if (!dest) return false;
    const occupied = this.cats.some((cat) => !cat.escaped && cat.row === dest[0] && cat.col === dest[1]);
    if (occupied) return false;
    if (this.furnitureBlocked(dest[0], dest[1]) || this.playerBlocks.has(key(dest[0], dest[1]))) return false;
    return true;
  }

  plannedMoverTarget(mover) {
    const delta = mover.dir === 'left' || mover.dir === 'up' ? -1 : 1;
    let nextRow = mover.row;
    let nextCol = mover.col;
    if (mover.dir === 'left' || mover.dir === 'right') nextCol += delta;
    else nextRow += delta;
    const axis = mover.dir === 'left' || mover.dir === 'right' ? nextCol : nextRow;
    if (axis < mover.min || axis > mover.max) return { row: mover.row, col: mover.col, wait: true };
    const blocked = this.walls.has(key(nextRow, nextCol))
      || this.playerBlocks.has(key(nextRow, nextCol))
      || this.exitSet.has(key(nextRow, nextCol))
      || this.portals[key(nextRow, nextCol)]
      || (this.jam && this.jam.row === nextRow && this.jam.col === nextCol)
      || this.cats.some((cat) => !cat.escaped && cat.row === nextRow && cat.col === nextCol)
      || this.movers.some((other) => other !== mover && other.row === nextRow && other.col === nextCol);
    if (blocked) return { row: mover.row, col: mover.col, wait: true };
    return { row: nextRow, col: nextCol, wait: false };
  }

  resolveWorldEvent() {
    this.jam = null;
    this.eventBubble = '';
    if (!this.eventsOn || this.turn <= 0 || this.turn % 4 !== 0) return;
    const kind = this.eventKindAt(this.turn);
    const copy = this.eventCopy(kind);
    const planned = this.cellStillEmpty(this.pendingEventCell) ? this.pendingEventCell : this.findEmptyCell();
    if (kind === 'supply') {
      this.obstaclesLeft += 1;
      this.eventNotice = copy.resolve;
    } else if (kind === 'boss') {
      this.coffeeSkip = true;
      this.eventNotice = copy.resolve;
    } else if (kind === 'delivery' || kind === 'takeout') {
      if (planned && (!this.fish || this.fish.eaten)) {
        this.fish = { row: planned.row, col: planned.col, eaten: false };
      }
      this.eventNotice = copy.resolve;
    } else if (kind === 'printer') {
      if (planned) this.jam = planned;
      this.eventNotice = copy.resolve;
    }
    this.eventBubble = copy.bubble;
    this.pendingEvent = '';
    this.pendingEventCell = null;
    this.pushEvent({ kind: 'world', name: kind === 'takeout' ? 'delivery' : kind, notice: this.eventNotice, bubble: copy.bubble });
  }

  markTrapped(cat, path) {
    cat.trapped = true;
    cat.lastPath = path || [];
    cat.pose = 'blocked';
    this.speak(cat, 'trapped', { blockedCount: this.turn });
    if (!cat.caughtNoted) {
      cat.caughtNoted = true;
      this.personality.noteCaught(cat.type);
    }
    this.pushEvent({ kind: 'trapped', id: cat.id });
  }

  markBlocked(cat, reason) {
    cat.trapped = true;
    cat.bumpTimer = 1;
    cat.pose = 'blocked';
    this.speak(cat, 'blocked', { reason });
    this.pushEvent({ kind: 'blocked', id: cat.id, reason });
  }

  applySynergy() {
    if (this.pendingThanks) {
      const rice = this.cats.find((cat) => cat.type === 'snow' && !cat.escaped && !cat.trapped);
      const tiger = this.cats.find((cat) => cat.id === this.pendingThanks);
      if (rice && tiger) {
        rice.pose = 'thanks';
        this.pushEvent({ kind: 'thanks', id: rice.id, friendId: tiger.id });
      }
      this.pendingThanks = null;
      return;
    }

    const sleeper = this.cats.find((cat) => cat.type === 'orange' && cat.sleeping);
    const milk = this.cats.find((cat) => cat.type === 'milk' && !cat.escaped);
    if (sleeper && milk && manhattan([sleeper.row, sleeper.col], [milk.row, milk.col]) <= 1) {
      milk.pose = 'tiptoe';
      this.speak(milk, 'tiptoe', { sleeper: sleeper.id });
      this.pushEvent({ kind: 'tiptoe', id: milk.id, friendId: sleeper.id });
    }
  }

  refreshTelegraphs(opening) {
    this.cats.forEach((cat) => {
      cat.telegraph = null;
      if (cat.escaped) return;

      if (this.abilityOn('flashSprint', cat) && (this.turn + 1) % 4 === 0) {
        cat.telegraph = 'bolt';
        cat.pose = 'ready';
        this.pushEvent({ kind: 'telegraph', id: cat.id, telegraph: 'bolt' });
      }

      if (this.abilityOn('tigerSmash', cat) && !cat.smashUsed) {
        if (opening && this.tigerNeedsSmash(cat)) {
          const info = this.findBreakPath(cat);
          if (info && info.brokeBox && this.adjacent(cat, info.brokeBox[0], info.brokeBox[1])) {
            this.beginCharge(cat, info.brokeBox[0], info.brokeBox[1]);
          }
        } else if (cat.charging && cat.smashTarget) {
          cat.telegraph = 'crack';
        }
      }
    });
  }

  evaluateState() {
    if (this.cats.some((cat) => cat.escaped)) {
      this.status = 'lost';
      this.message = '有猫咪成功下班了！';
      return;
    }

    if (this.cats.every((cat) => this.isCatDisconnected(cat))) {
      this.status = 'won';
      this.message = '全部猫咪都被留下来了！';
      return;
    }

    if (this.level.limit && this.turn >= this.level.limit) {
      this.status = 'lost';
      this.message = '围堵超时';
      return;
    }

    if (this.obstaclesLeft <= 0 && this.steelCount <= 0) {
      this.status = 'lost';
      this.message = '纸箱用完了，猫咪还是能下班。';
    }
  }

  isCatDisconnected(cat) {
    if (cat.escaped) return false;
    const path = this.findExitPath(cat, true, false, false);
    if (path && path.length >= 2) return false;
    if (this.abilityOn('tigerSmash', cat) && !cat.smashUsed) {
      const breakInfo = this.findBreakPath(cat, true, false, false);
      if (breakInfo && breakInfo.path && breakInfo.distance >= 1) return false;
    }
    return true;
  }

  isCatTrapped(cat) {
    return this.isCatDisconnected(cat);
  }

  getStats() {
    return {
      turn: this.turn,
      obstaclesLeft: this.obstaclesLeft,
      status: this.status,
      message: this.message,
      fish: this.fish ? { ...this.fish } : null,
      fishCount: this.fishCount,
      coffeeCount: this.coffeeCount,
      steelCount: this.steelCount,
      itemsUsed: this.itemsUsed,
      events: this.events.slice(),
      cats: this.cats.map(cloneCat),
    };
  }
}

module.exports = {
  GameEngine,
  CAT_TYPES,
};
