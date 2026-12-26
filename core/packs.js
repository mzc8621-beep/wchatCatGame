const loaded = {};

function loadPack(name) {
  if (loaded[name]) return Promise.resolve();
  if (typeof wx === 'undefined' || typeof wx.loadSubpackage !== 'function') {
    loaded[name] = true;
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    wx.loadSubpackage({
      name,
      success: () => {
        loaded[name] = true;
        resolve();
      },
      fail: (error) => {
        loaded[name] = false;
        reject(error || new Error(`分包加载失败: ${name}`));
      },
    });
  });
}

function ensurePacks(names) {
  return Promise.all((names || []).map(loadPack));
}

module.exports = {
  ensurePacks,
};
