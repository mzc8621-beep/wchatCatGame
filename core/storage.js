const PREFIX = 'cat_game_';

class Storage {
  static read(key, defaultValue = null) {
    const value = wx.getStorageSync(PREFIX + key);
    return value === '' || value === undefined || value === null ? defaultValue : value;
  }

  static get(key, defaultValue = null) {
    try {
      return Storage.read(key, defaultValue);
    } catch (error) {
      return defaultValue;
    }
  }

  static set(key, value) {
    try {
      wx.setStorageSync(PREFIX + key, value);
      return true;
    } catch (error) {
      return false;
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
