// 图片最终放到云存储时，把 baseUrl 改成 HTTPS 前缀或 cloud:// 环境路径。
// 留空则继续读取本地 assets/ 目录，方便开发者工具直接预览。
const ASSET_CONFIG = {
  baseUrl: '',
};

module.exports = ASSET_CONFIG;
