const PREFIX = 'cat_game_';

class Storage {
  static get(key, defaultValue = null) {
    try {
      const value = wx.getStorageSync(PREFIX + key);
      return value === '' || value === undefined || value === null ? defaultValue : value;
    } catch (error) {
      return defaultValue;
    }
  }

  static set(key, value) {
    try {
      wx.setStorageSync(PREFIX + key, value);
    } catch (error) {
      // ignore
    }
  }

  static remove(key) {
    try {
      wx.removeStorageSync(PREFIX + key);
    } catch (error) {
      // ignore
    }
  }
}

module.exports = Storage;
