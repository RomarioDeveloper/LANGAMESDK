/**
 * Простой in-memory кэш с TTL
 */
class MemoryCache {
  constructor() {
    this.cache = new Map();
    this.timers = new Map();
  }

  /**
   * Получить значение из кэша
   * @param {string} key - Ключ
   * @returns {*} - Значение или undefined
   */
  get(key) {
    if (!this.cache.has(key)) {
      return undefined;
    }

    const item = this.cache.get(key);
    
    // Проверяем, не истекло ли время жизни
    if (item.expiresAt && Date.now() > item.expiresAt) {
      this.delete(key);
      return undefined;
    }

    return item.value;
  }

  /**
   * Сохранить значение в кэш
   * @param {string} key - Ключ
   * @param {*} value - Значение
   * @param {number} [ttl] - Время жизни в миллисекундах
   */
  set(key, value, ttl) {
    // Очищаем старый таймер если есть
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key));
      this.timers.delete(key);
    }

    const expiresAt = ttl ? Date.now() + ttl : null;
    
    this.cache.set(key, {
      value,
      expiresAt,
      createdAt: Date.now()
    });

    // Устанавливаем таймер для автоматического удаления
    if (ttl) {
      const timer = setTimeout(() => {
        this.delete(key);
      }, ttl);
      this.timers.set(key, timer);
    }
  }

  /**
   * Проверить, существует ли ключ в кэше
   * @param {string} key - Ключ
   * @returns {boolean}
   */
  has(key) {
    return this.get(key) !== undefined;
  }

  /**
   * Удалить значение из кэша
   * @param {string} key - Ключ
   */
  delete(key) {
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key));
      this.timers.delete(key);
    }
    this.cache.delete(key);
  }

  /**
   * Очистить весь кэш
   */
  clear() {
    // Очищаем все таймеры
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.cache.clear();
  }

  /**
   * Получить размер кэша
   * @returns {number}
   */
  size() {
    return this.cache.size;
  }

  /**
   * Получить все ключи
   * @returns {string[]}
   */
  keys() {
    return Array.from(this.cache.keys());
  }

  /**
   * Получить статистику кэша
   * @returns {Object}
   */
  getStats() {
    const now = Date.now();
    let active = 0;
    let expired = 0;

    for (const [key, item] of this.cache.entries()) {
      if (item.expiresAt && now > item.expiresAt) {
        expired++;
      } else {
        active++;
      }
    }

    return {
      total: this.cache.size,
      active,
      expired
    };
  }
}

// Экспортируем singleton для использования по умолчанию
const defaultCache = new MemoryCache();

module.exports = {
  MemoryCache,
  defaultCache
};

