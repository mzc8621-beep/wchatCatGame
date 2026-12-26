const LEVELS = require('../data/levels');
const { GameEngine } = require('../core/game-engine');
const { solveLevel, catDistances } = require('../core/level-solve');

function nameIssues(level) {
  const types = new Set((level.cats || []).map((cat) => cat.type));
  const name = level.name || '';
  const issues = [];
  if (/虎哥|拆箱/.test(name) && !types.has('tiger')) issues.push('关名提到虎哥/拆箱但没有虎哥');
  if (/奶盖|假动作|戏精/.test(name) && !types.has('milk')) issues.push('关名提到奶盖但没有奶盖');
  if (/糯米|跟班|社恐/.test(name) && !types.has('snow')) issues.push('关名提到糯米但没有糯米');
  if (/黑闪|闪电/.test(name) && !types.has('black')) issues.push('关名提到黑闪但没有黑闪');
  return issues;
}

const report = [];
LEVELS.forEach((level) => {
  const engine = new GameEngine({ ...level, events: false });
  const issues = nameIssues(level);
  if (engine.status !== 'playing') issues.push(`开局已结算:${engine.status}`);
  const distances = catDistances(level);
  if (distances.some((item) => item.dist <= 1)) issues.push('有猫咪开局贴着出口');
  const search = solveLevel(level);
  report.push({
    id: level.id,
    name: level.name,
    search: search.status,
    leftover: search.leftover,
    nodes: search.nodes,
    issues,
  });
  console.log(`L${level.id} search=${search.status} leftover=${search.leftover} nodes=${search.nodes}`);
});

const failedNames = report.filter((item) => item.issues.length);
const solved = report.filter((item) => item.search === 'won').length;
const unknown = report.filter((item) => item.search === 'unknown').map((item) => item.id);
const unsolved = report.filter((item) => item.search === 'lost').map((item) => item.id);
console.log(JSON.stringify({
  total: report.length,
  solved,
  unknown,
  unsolved,
  nameIssueCount: failedNames.length,
  failedNames,
}, null, 2));

if (unsolved.length || unknown.length) process.exit(1);
if (failedNames.length) process.exit(1);
