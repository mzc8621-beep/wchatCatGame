const ASSET_CONFIG = require('../data/asset-config');

const cache = {};

function joinUrl(base, src) {
  if (!base) return src;
  if (/^(https?:)?\/\//.test(src) || src.indexOf('cloud://') === 0 || src.indexOf('wxfile://') === 0) {
    return src;
  }
  return `${String(base).replace(/\/$/, '')}/${String(src).replace(/^\//, '')}`;
}

function resolveSrc(src) {
  return joinUrl(ASSET_CONFIG.baseUrl || '', src);
}

function downloadCloudFile(fileID) {
  return new Promise((resolve, reject) => {
    if (!wx.cloud || !wx.cloud.downloadFile) {
      reject(new Error(`云存储未初始化: ${fileID}`));
      return;
    }
    wx.cloud.downloadFile({
      fileID,
      success: (res) => resolve(res.tempFilePath || fileID),
      fail: (error) => reject(error || new Error(`云文件下载失败: ${fileID}`)),
    });
  });
}

function loadRawImage(src) {
  return new Promise((resolve, reject) => {
    const image = wx.createImage();
    image.onload = () => resolve(image);
    image.onerror = (error) => {
      reject(error || new Error(`图片加载失败: ${src}`));
    };
    image.src = src;
  });
}

function loadImage(src) {
  const resolved = resolveSrc(src);
  if (cache[resolved] && cache[resolved].ready) {
    return Promise.resolve(cache[resolved].image);
  }

  const readySrc = resolved.indexOf('cloud://') === 0
    ? downloadCloudFile(resolved)
    : Promise.resolve(resolved);

  return readySrc.then((localSrc) => loadRawImage(localSrc)).then((image) => {
    cache[resolved] = { image, ready: true };
    return image;
  });
}

function loadImages(map) {
  const entries = Object.entries(map);
  return Promise.all(entries.map(([, src]) => loadImage(src))).then((images) => {
    const result = {};
    entries.forEach(([key], index) => {
      result[key] = images[index];
    });
    return result;
  });
}

function getVisibleBounds(image) {
  try {
    const canvas = wx.createCanvas();
    const width = image.width;
    const height = image.height;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, width, height).data;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha > 24) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) {
      return { x: 0, y: 0, w: 1, h: 1 };
    }
    return {
      x: minX / width,
      y: minY / height,
      w: (maxX - minX) / width,
      h: (maxY - minY) / height,
    };
  } catch (error) {
    return { x: 0.06, y: 0.06, w: 0.88, h: 0.88 };
  }
}

module.exports = {
  loadImage,
  loadImages,
  getVisibleBounds,
  resolveSrc,
};
