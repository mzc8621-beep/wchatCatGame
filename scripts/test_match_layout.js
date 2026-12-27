const { computeMatchLayout, cellFromPoint, rectsOverlap } = require('../core/match-layout');

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

const screens = [
  { name: '320x568', windowWidth: 320, windowHeight: 568, safeArea: { top: 20, bottom: 568 } },
  { name: '360x640', windowWidth: 360, windowHeight: 640, safeArea: { top: 24, bottom: 640 } },
  { name: '375x667', windowWidth: 375, windowHeight: 667, safeArea: { top: 20, bottom: 667 } },
  { name: '390x844', windowWidth: 390, windowHeight: 844, safeArea: { top: 47, bottom: 810 } },
  { name: '414x896', windowWidth: 414, windowHeight: 896, safeArea: { top: 48, bottom: 862 } },
];

const boards = [
  { rows: 5, cols: 5 },
  { rows: 5, cols: 6 },
  { rows: 6, cols: 6 },
  { rows: 6, cols: 7 },
  { rows: 7, cols: 7 },
  { rows: 7, cols: 8 },
  { rows: 8, cols: 8 },
];

let passed = 0;

screens.forEach((screen) => {
  boards.forEach((board) => {
    [true, false].forEach((skillVisible) => {
      [true, false].forEach((showSteel) => {
        const menu = {
          left: screen.windowWidth - 96,
          top: (screen.safeArea.top || 20) + 4,
          width: 87,
          height: 32,
        };
        const layout = computeMatchLayout({
          info: screen,
          rows: board.rows,
          cols: board.cols,
          skillVisible,
          showSteel,
          menu,
        });
        const tag = `${screen.name} ${board.rows}x${board.cols} skill=${skillVisible} steel=${showSteel}`;

        assert(layout.boardW === layout.cell * board.cols, `${tag} 棋盘宽度被拉伸`);
        assert(layout.boardH === layout.cell * board.rows, `${tag} 棋盘高度被拉伸`);
        assert(Math.abs((layout.boardX + layout.boardW / 2) - screen.windowWidth / 2) < 1.1, `${tag} 棋盘未水平居中`);
        assert(layout.boardX >= 0 && layout.boardY >= 0, `${tag} 棋盘坐标越界`);
        assert(layout.boardFrame.y >= layout.boardTop - 0.5, `${tag} 棋盘压住上方区域`);
        assert(layout.boardFrame.y + layout.boardFrame.h <= layout.hintBar.y + 0.5, `${tag} 棋盘压住提示条`);
        assert(layout.hintBar.y + layout.hintBar.h <= layout.tray.y + 0.5, `${tag} 提示条压住道具栏`);
        assert(layout.tray.y + layout.tray.h <= screen.windowHeight - layout.safeBottom + 0.5, `${tag} 底部被裁切`);
        assert(!rectsOverlap(layout.pause, layout.restart, 2), `${tag} 暂停与重开重叠`);
        assert(!rectsOverlap(layout.restart, layout.title, 2), `${tag} 重开与标题重叠`);
        assert(!rectsOverlap(layout.title, layout.capsule, 2), `${tag} 标题与胶囊重叠`);
        assert(!rectsOverlap(layout.pause, layout.title, 2), `${tag} 暂停与标题重叠`);
        if (skillVisible) {
          assert(layout.skill && layout.skip, `${tag} 教学区缺失`);
          assert(!rectsOverlap(layout.skill, layout.title, 0), `${tag} 教学卡压住标题`);
          assert(layout.skip.x + layout.skip.w <= layout.skill.x + layout.skill.w, `${tag} 跳过按钮越出卡片`);
        } else {
          assert(!layout.skill, `${tag} 教学关闭后仍占位`);
        }

        const expected = showSteel ? 6 : 5;
        assert(layout.trayItems.length === expected, `${tag} 道具数量不对`);
        const sizes = layout.trayItems.map((item) => item.w);
        assert(sizes.every((size) => size === sizes[0]), `${tag} 道具尺寸不统一`);
        for (let i = 1; i < layout.trayItems.length; i += 1) {
          const prev = layout.trayItems[i - 1];
          const next = layout.trayItems[i];
          assert(next.x >= prev.x + prev.w - 0.5, `${tag} 道具重叠`);
        }
        layout.trayItems.forEach((item) => {
          assert(item.x >= layout.tray.x, `${tag} 道具超出托盘左侧`);
          assert(item.x + item.w <= layout.tray.x + layout.tray.w + 0.5, `${tag} 道具超出托盘右侧`);
          assert(item.nameY <= layout.tray.y + layout.tray.h, `${tag} 道具名称被裁切`);
        });

        const origin = cellFromPoint(layout, layout.boardX + 1, layout.boardY + 1, board.rows, board.cols);
        assert(origin && origin.row === 0 && origin.col === 0, `${tag} 棋盘触摸原点偏移`);
        const last = cellFromPoint(
          layout,
          layout.boardX + layout.boardW - 1,
          layout.boardY + layout.boardH - 1,
          board.rows,
          board.cols
        );
        assert(last && last.row === board.rows - 1 && last.col === board.cols - 1, `${tag} 棋盘右下角触摸偏移`);
        const midX = layout.boardX + layout.cell * 1.5;
        const midY = layout.boardY + layout.cell * 1.5;
        const mid = cellFromPoint(layout, midX, midY, board.rows, board.cols);
        assert(mid && mid.row === 1 && mid.col === 1, `${tag} 棋盘中格触摸偏移`);
        passed += 1;
      });
    });
  });
});

console.log(`match layout tests passed: ${passed}`);

const GamePage = require('../pages/game');
const cats = require('../data/cats');
const longest = Object.values(cats).flatMap(cat => Object.values(cat.catchphrases).flat())
  .reduce((a, b) => a.length > b.length ? a : b);
const page = new GamePage({});
let bubbles = 0;
const ctx = {
  save() {}, restore() {},
  measureText(text) { return { width: text.length * parseInt(this.font.split(' ')[1], 10) }; },
  fillText(text, x, y, width) {
    assert(/^bold 1[34]px/.test(this.font), '猫咪台词字号过小');
    assert(this.fillStyle === '#40261D', '浅底气泡需要深色字');
    assert(this.measureText(text).width <= width, '台词被压缩');
    bubbles++;
  },
};
page.drawPanel = (_, panel) => {
  assert(panel.fill === '#FFFDF6', '气泡底色应与文字对比鲜明');
  assert(panel.x >= 8 && panel.x + panel.w <= page.layout.w - 8, '气泡被屏幕截断');
};
for (const info of screens) {
  for (const board of boards) {
    for (const skillVisible of [false, true]) {
      page.layout = computeMatchLayout({ info, ...board, skillVisible });
      const { boardX, boardY, boardW, boardH, cell } = page.layout;
      for (const cx of [boardX + cell / 2, boardX + boardW - cell / 2]) {
        for (const cy of [boardY + cell / 2, boardY + boardH - cell / 2]) {
          const occupied = [];
          page.drawBubble(ctx, { cx, cy, text: longest }, occupied);
          assert(occupied.length === 1, '棋盘角落台词消失');
        }
      }
      const cx = boardX + boardW / 2, cy = boardY + boardH / 2;
      const occupied = [];
      page.drawBubble(ctx, { cx, cy, text: '还不动手？' }, occupied);
      const radius = Math.max(9, Math.min(13, cell * 0.22));
      assert(occupied[0].y + occupied[0].h < cy - cell * 0.36 - radius, '气泡压住行动顺序');
      page.drawBubble(ctx, { cx: cx + cell, cy, text: '怎么还没下班？' }, occupied);
      assert(occupied.length === 2 && !rectsOverlap(...occupied, 3), '相邻猫咪气泡重叠');
    }
  }
}
assert(bubbles === screens.length * boards.length * 2 * 6, '台词未完整绘制');
console.log('Speech bubble checks passed:', bubbles);
