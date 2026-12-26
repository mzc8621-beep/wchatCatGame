function key(row, col) {
  return `${row},${col}`;
}

function parseKey(cellKey) {
  return cellKey.split(',').map((item) => parseInt(item, 10));
}

function neighbors(row, col, portals) {
  const list = [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ];
  if (portals) {
    const dest = portals[key(row, col)];
    if (dest) list.push(dest);
  }
  return list;
}

function isTargetCell(targets, row, col) {
  return targets.some(([tr, tc]) => tr === row && tc === col);
}

function shortestPath(start, targets, isBlocked, portals) {
  const queue = [start];
  const visited = new Set([key(start[0], start[1])]);
  const parent = new Map();

  while (queue.length) {
    const [row, col] = queue.shift();
    if (isTargetCell(targets, row, col)) {
      const path = [];
      let cur = key(row, col);
      while (cur) {
        path.unshift(parseKey(cur));
        cur = parent.get(cur);
      }
      return path;
    }

    for (const [nr, nc] of neighbors(row, col, portals)) {
      const nk = key(nr, nc);
      if (visited.has(nk)) continue;
      if (isBlocked(nr, nc) && !isTargetCell(targets, nr, nc)) continue;
      visited.add(nk);
      parent.set(nk, key(row, col));
      queue.push([nr, nc]);
    }
  }

  return null;
}

function pathLength(path) {
  return path ? path.length - 1 : Infinity;
}

function shortestFirstSteps(start, targets, isBlocked, portals) {
  const path = shortestPath(start, targets, isBlocked, portals);
  if (!path || path.length < 2) {
    return { path, firstSteps: [], distance: path ? 0 : Infinity };
  }

  const distance = path.length - 1;
  const firstSteps = [];
  for (const [nr, nc] of neighbors(start[0], start[1], portals)) {
    if (isBlocked(nr, nc) && !isTargetCell(targets, nr, nc)) continue;
    const nextPath = shortestPath([nr, nc], targets, (row, col) => {
      if (row === start[0] && col === start[1]) return true;
      return isBlocked(row, col);
    }, portals);
    if (nextPath && nextPath.length === distance) {
      firstSteps.push([nr, nc]);
    }
  }

  return { path, firstSteps, distance };
}

function manhattan(a, b) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

function shortestBreakPath(start, targets, isHardBlocked, isBreakable, portals) {
  const startKey = `${start[0]},${start[1]},0`;
  const queue = [{ row: start[0], col: start[1], broke: 0 }];
  const visited = new Set([startKey]);
  const parent = new Map();

  while (queue.length) {
    const current = queue.shift();
    if (isTargetCell(targets, current.row, current.col)) {
      const path = [];
      let cur = `${current.row},${current.col},${current.broke}`;
      let brokeBox = null;
      while (cur) {
        const [row, col, broke] = cur.split(',').map((item) => parseInt(item, 10));
        path.unshift([row, col]);
        if (broke === 1 && isBreakable(row, col)) brokeBox = [row, col];
        cur = parent.get(cur);
      }
      return { path, brokeBox, distance: path.length - 1 };
    }

    for (const [nr, nc] of neighbors(current.row, current.col, portals)) {
      if (isHardBlocked(nr, nc) && !isTargetCell(targets, nr, nc)) continue;
      let broke = current.broke;
      if (isBreakable(nr, nc)) {
        if (current.broke >= 1) continue;
        broke = 1;
      }
      const nk = `${nr},${nc},${broke}`;
      if (visited.has(nk)) continue;
      visited.add(nk);
      parent.set(nk, `${current.row},${current.col},${current.broke}`);
      queue.push({ row: nr, col: nc, broke });
    }
  }

  return null;
}

module.exports = {
  key,
  parseKey,
  neighbors,
  shortestPath,
  shortestFirstSteps,
  shortestBreakPath,
  pathLength,
  manhattan,
};
