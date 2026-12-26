// Row-major blueprints. # furniture, E exit, X glass, P plate, G shutter.
// Cat initials O/B/M/S/T stand for orange, black, milk, snow and tiger.
const designs = [
  [6, '快递闸门', 0, 4, [
    '##E###', '..G.#.', '#...P.', '.O.#..', '..#.O.', '###..E']],
  [9, '玻璃连廊', 0, 5, [
    '##E##.', '.#X...', '..#.B.', 'O..#..', '#....#', '##E###']],
  [13, '会议倒数', 5, 5, [
    '#E##E#', '......', '.#..#.', '..O.B.', '..#...', '#E#..#']],
  [16, '远程落闸', 0, 6, [
    '#E#.#E#', '.G.#.G.', '.#...#.', '..B.M..', '#..O..#', '..#.#..', 'P.#E#..']],
  [19, '打卡截止', 5, 5, [
    '##E####', '.#.X#..', 'E#.B..#', '#....O.', '..#X...', '.M.##E.']],
  [22, '中庭双闸', 0, 5, [
    '#E###E#', 'XG..#G#', '#.M##..', '..#..O.', '..#X...', 'P#...##', 'E.#E###']],
  [25, '最后一班车', 4, 4, [
    '#E.#.E#', '.#...#.', '..O.B..', '#.###.#', '.......', '##E#E##']],
  [28, '玻璃会议室', 0, 3, [
    '.#E#E#.', '##X.X..', '#.#.O..', 'B....#M', '.##..#.', '.#.X.#.', '###E###']],
  [31, '门禁倒计时', 5, 4, [
    'E#.E##E', 'G.....G', '.#...#.', '..O.M..', '..#X#..', '#B...P.', '###E###']],
  [34, '错层走廊', 6, 4, [
    '.E###E#', '...#...', '#.X.X#.', '..M#O..', '.S.#.B.', '...#.#.', '#E.##E#']],
  [37, '午间封楼', 0, 2, [
    '#.#E###', 'P..G#.#', '.#.###.', '...T.#.', '....#..', '.O##X..', '##E#E##']],
  [39, '透明栈道', 5, 4, [
    '#E###E#', '..X.X..', '...B...', '#M###O#', '..X.X..', '.......', '#E###E#']],
  [42, '双闸夜巡', 6, 2, [
    '#E##E#E.', '#G.#.XG#', '#..###..', '.T.#O..#', '#.X#.#B.', '..#.##..', 'P#E#####']],
  [44, '跟班专线', 0, 3, [
    '###E.##', '.P.G#..', '#....##', '#.S.M.E', '###O###', '..X.X.#', '##E#E##']],
  [47, '门禁交接', 5, 5, [
    '#E###E#', 'XG...G.', '..B.M..', '#...###', 'E#.O#.#', '.#.X.#.', 'P.#E#..']],
  [49, '熄灯之前', 6, 2, [
    '#E#E##E.', '.G.#..G#', '###..#..', '..M.T.O.', '....#..#', '#..B..X#', '.#...#..', 'P##E.E#.']],
];

function build([id, name, limit, star3, rows]) {
  const level = { id, name: '第' + id + '关：' + name, revision: 'office1',
    rows: rows.length, cols: rows[0].length, walls: [], exits: [], cats: [],
    glass: [], gates: [], limit, obstacles: 8, star3, star2: Math.max(1, star3 - 2) };
  const cats = { O: 'orange', B: 'black', M: 'milk', S: 'snow', T: 'tiger' };
  const marks = { '#': 'walls', E: 'exits', X: 'glass', G: 'gates' };
  rows.forEach((row,r) => {
    if (row.length !== level.cols) throw Error('Invalid row at ' + id);
    [...row].forEach((token,c) => {
      if (marks[token]) level[marks[token]].push([r,c]);
      else if (cats[token]) level.cats.push({ type: cats[token], pos: [r,c] });
      else if (token === 'P') level.plate = [r,c];
      else if (token !== '.') throw Error('Unknown office tile ' + token);
    });
  });
  return level;
}

module.exports = designs.map(build);
