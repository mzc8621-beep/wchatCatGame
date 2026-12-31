const LoadingPage = require('../pages/loading');
const HomePage = require('../pages/home');
const LevelSelectPage = require('../pages/level-select');
const GamePage = require('../pages/game');
const ResultPage = require('../pages/result');
const CafePage = require('../pages/cafe');
const BookPage = require('../pages/book');
const RankPage = require('../pages/rank');
const AchievementsPage = require('../pages/achievements');
const ShopPage = require('../pages/shop');
const DecorPage = require('../pages/decor');
const DailyPage = require('../pages/daily');
const ChallengePage = require('../pages/challenge');
const duel = require('./duel');
const {
  playBgm,
  pauseBgm,
  resumeBgm,
  unlockAudio,
  bindInterrupts,
  clearSfx,
} = require('./audio');

const routes = {
  visit:require('../pages/visit'),
  sprint:require('../pages/sprint'),
  mirror:require('../pages/mirror'),
  boss:require('../pages/boss'),
  season:require('../pages/season'),
  studio:require('../pages/studio'),
  arcade:require('../pages/arcade'),
  escape:require('../pages/escape'),
  weekly:require('../pages/weekly'),
  headquarters:require('../pages/headquarters'),
  crew:require('../pages/crew'),
  wishes:require('../pages/wishes'),
  team:require('../pages/team'),
  owner:require('../pages/owner'),
  street:require("../pages/street"),
  company:require('../pages/company'),
  story:require('../pages/story'),
  endless: require('../pages/endless'),
  loading: LoadingPage,
  home: HomePage,
  levels: LevelSelectPage,
  game: GamePage,
  result: ResultPage,
  book: BookPage,
  cafe: CafePage,
  rank: RankPage,
  achievements: AchievementsPage,
  shop: ShopPage,
  decor: DecorPage,
  daily: DailyPage,
  challenge: ChallengePage,
};

class App {
  static bootstrap() {
    const app = new App();
    app.init();
    globalThis.__CAT_GAME_APP__ = app;
    return app;
  }

  constructor() {
    this.systemInfo = wx.getSystemInfoSync();
    this.pageStack = [];
    this.currentPage = null;
    this.rafId = null;
    this.hidden = false;
  }

  init() {
    this.canvas = wx.createCanvas();
    this.ctx = this.canvas.getContext('2d');
    require('../utils/polyfill')(this.ctx);
    this.resizeCanvas();
    wx.onWindowResize(() => {
      this.resizeCanvas();
      if (this.currentPage && this.currentPage.onResize) {
        this.currentPage.onResize();
      }
      this.render();
    });
    this.setupTouch();
    this.setupShare();
    bindInterrupts();
    if (wx.onHide) wx.onHide(() => {
      this.hidden = true;
      this.syncLoop();
      if (this.currentPage && this.currentPage.persistMatch) {
        this.currentPage.persistMatch();
      }
      pauseBgm();
    });
    if (wx.onShow) {
      wx.onShow((res) => {
        this.hidden = false;
        this.syncLoop();
        if (this.currentPage && this.currentPage.syncClock) this.currentPage.syncClock();
        resumeBgm();
        this.render();
        this.handleShowQuery(res && res.query);
      });
    }
    this.navigateTo('loading', { replace: true });
  }

  finishLaunch() {
    this.openLaunchOrHome();
  }

  openLaunchOrHome() {
    const launch = this.readLaunchQuery();
    if (launch.room) return this.navigateTo('visit',{replace:true,query:{room:launch.room}});
    if (launch.season === 'move') return this.navigateTo('season',{replace:true});
    if (launch.endless === '1') return this.navigateTo('endless', { replace:true });
    const route = this.resolveChallenge(launch);
    if (route) {
      this.navigateTo('challenge', { query: route, replace: true });
      return;
    }
    if (launch && (launch.seed || launch.levelId) && typeof wx !== 'undefined' && wx.showToast) {
      wx.showToast({ title: launch.seed ? '这场挑战已结束' : '这份挑战已经失效', icon: 'none' });
    }
    this.navigateTo('home', { replace: true });
  }

  resolveChallenge(query) {
    return duel.invite(query);
  }

  handleShowQuery(query) {
    if (!query || (!query.room && !query.seed && !query.levelId && query.endless !== '1' && query.season !== 'move')) return;
    if (!this.currentPage || this.pageStack[0] && this.pageStack[0].routeName === 'loading') return;
    if (query.room) {
      if (this.currentPage instanceof routes.visit && this.currentPage.query.room===query.room)return;
      if (!require('./room-card').parse(query.room)) {
        if (wx.showToast)wx.showToast({title:'这张工位卡片无法打开',icon:'none'});
        return;
      }
      if(this.currentPage.persistMatch)this.currentPage.persistMatch();
      return this.navigateTo('visit',{replace:true,query:{room:query.room}});
    }
    if (query.endless === '1' || query.season === 'move') {
      if (this.currentPage.persistMatch) this.currentPage.persistMatch();
      return this.navigateTo(query.season==='move'?'season':'endless', { replace:true });
    }
    const route = this.resolveChallenge(query);
    if (!route) {
      if (typeof wx !== 'undefined' && wx.showToast) {
        wx.showToast({ title: query.seed ? '这场挑战已结束' : '这份挑战已经失效', icon: 'none' });
      }
      return;
    }
    const page = this.currentPage;
    const sameDaily = route.mode === 'daily' && page.mode === 'daily';
    const sameChallenge = route.mode === 'challenge' && page.mode === 'challenge'
      && String(page.level && page.level.id) === String(route.levelId);
    if ((sameDaily || sameChallenge) && page.query.target === route.target) return;
    if (page.persistMatch) page.persistMatch();
    this.navigateTo('challenge', { query: route, replace: true });
  }

  readLaunchQuery() {
    try {
      const launch = wx.getLaunchOptionsSync ? wx.getLaunchOptionsSync() : {};
      return (launch && launch.query) || {};
    } catch (error) {
      return {};
    }
  }

  setupShare() {
    try {
      if (wx.showShareMenu) wx.showShareMenu({ withShareTicket: true });
      if (wx.onShareAppMessage) {
        wx.onShareAppMessage(() => {
          if (this.currentPage && this.currentPage.sharePayload) {
            return this.currentPage.sharePayload();
          }
          return {
            title: '别让猫猫下班，你能拦住它们吗？',
            query: '',
          };
        });
      }
    } catch (error) {
      // ignore
    }
  }

  resizeCanvas() {
    const info = wx.getSystemInfoSync();
    this.systemInfo = info;
    this.canvas.width = info.windowWidth;
    this.canvas.height = info.windowHeight;
  }

  setupTouch() {
    wx.onTouchStart((event) => {
      unlockAudio();
      if (this.currentPage && this.currentPage.onTouchStart) {
        this.currentPage.onTouchStart(event);
      }
    });

    wx.onTouchMove((event) => {
      if (this.currentPage && this.currentPage.onTouchMove) {
        this.currentPage.onTouchMove(event);
      }
    });

    if (wx.onTouchCancel) wx.onTouchCancel(() => {
      if (this.currentPage && this.currentPage.onTouchCancel) this.currentPage.onTouchCancel();
    });

    wx.onTouchEnd((event) => {
      if (this.currentPage && this.currentPage.onTouchEnd) {
        this.currentPage.onTouchEnd(event);
      }
    });
  }

  navigateTo(routeName, options = {}) {
    const PageCtor = routes[routeName];
    if (!PageCtor) {
      throw new Error(`Unknown route: ${routeName}`);
    }

    if (this.currentPage && this.currentPage.onUnload) {
      this.currentPage.onUnload();
    }
    clearSfx();

    const query = options.query || {};
    const page = new PageCtor(this, query);
    this.currentPage = page;

    if (!options.replace) {
      this.pageStack.push({ routeName, query });
    } else {
      this.pageStack = [{ routeName, query }];
    }

    if (page.onLoad) page.onLoad();
    if (routeName === 'arcade' || routeName === 'endless' || routeName === 'home' || routeName === 'levels' || routeName === 'cafe' || routeName === 'book' || routeName === 'result' || routeName === 'rank' || routeName === 'achievements' || routeName === 'loading') {
      playBgm('home');
    }
    if (routeName === 'game' || routeName === 'mirror' || routeName === 'boss' || routeName === 'sprint') playBgm(query.mode === 'daily' ? 'daily' : 'game');
    this.render();
    this.syncLoop();
  }

  goBack(defaultRoute = 'home') {
    if (this.pageStack.length > 1) {
      this.pageStack.pop();
      const prev = this.pageStack[this.pageStack.length - 1];
      this.navigateTo(prev.routeName, { query: prev.query, replace: true });
      return;
    }
    this.navigateTo(defaultRoute, { replace: true });
  }

  restartCurrent() {
    if (!this.pageStack.length) return;
    const current = this.pageStack[this.pageStack.length - 1];
    this.navigateTo(current.routeName, { query: current.query, replace: true });
  }

  syncLoop() {
    const raf = (this.canvas && this.canvas.requestAnimationFrame)
      ? this.canvas.requestAnimationFrame.bind(this.canvas)
      : requestAnimationFrame;
    const caf = (this.canvas && this.canvas.cancelAnimationFrame)
      ? this.canvas.cancelAnimationFrame.bind(this.canvas)
      : cancelAnimationFrame;

    if (this.rafId != null) {
      caf(this.rafId);
      this.rafId = null;
    }
    const page = this.currentPage;
    if (!this.hidden && page && page.needsAnimation) {
      const tick = (time) => {
        if (this.hidden || page !== this.currentPage) return;
        if (!page.needsAnimation) {
          this.rafId = null;
          return;
        }
        if (page.frameMs && Date.now() - (page.lastFrame || 0) < page.frameMs) {
          this.rafId = raf(tick);
          return;
        }
        if (page.frameMs) page.lastFrame = Date.now();
        if (page.update) page.update(time || Date.now());
        if (page !== this.currentPage || this.hidden) return;
        this.render();
        this.rafId = raf(tick);
      };
      this.rafId = raf(tick);
    }
  }

  render() {
    if (!this.currentPage) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.currentPage.render(this.ctx);
  }
}

module.exports = App;
