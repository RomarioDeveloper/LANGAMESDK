/**
 * Langame Client - JavaScript библиотека для работы с Langame API
 * 
 * @module langame-client
 * @version 1.0.0
 * @author CyberRocket Team
 * @license MIT
 * 
 * @example
 * const LangameSDK = require('./langame-client');
 * 
 * const sdk = new LangameSDK({
 *   baseURL: 'https://minsk.langame.ru',
 *   apiKey: 'your-api-key',
 *   debug: true
 * });
 * 
 * // Работа с гостями
 * const guests = await sdk.guests.findByPhone('+375 99 999-99-99');
 * 
 * // Получение статистики
 * const stats = await sdk.sessions.getStats(123);
 */

const LangameClient = require('./client');
const Guests = require('./resources/guests');
const Sessions = require('./resources/sessions');
const Transactions = require('./resources/transactions');
const Products = require('./resources/products');
const { MemoryCache, defaultCache } = require('./utils/cache');
const phoneUtils = require('./utils/phone');
const filterUtils = require('./utils/filters');

/**
 * LangameSDK - Главный класс для работы с Langame API
 * 
 * @class
 */
class LangameSDK {
  /**
   * @param {Object} config - Конфигурация SDK
   * @param {string} config.baseURL - Базовый URL (например, 'https://minsk.langame.ru')
   * @param {string} config.apiKey - API ключ
   * @param {number} [config.timeout=15000] - Таймаут запросов в миллисекундах
   * @param {boolean} [config.debug=false] - Режим отладки
   * @param {boolean} [config.useCache=true] - Использовать кэширование
   * @param {Object} [config.cacheTTL] - Настройки TTL для разных типов данных
   * @param {number} [config.cacheTTL.guests=1800000] - TTL для гостей (30 мин)
   * @param {number} [config.cacheTTL.sessions=600000] - TTL для сессий (10 мин)
   * @param {number} [config.cacheTTL.transactions=900000] - TTL для транзакций (15 мин)
   * @param {number} [config.cacheTTL.products=1800000] - TTL для продуктов (30 мин)
   * 
   * @example
   * const sdk = new LangameSDK({
   *   baseURL: 'https://minsk.langame.ru',
   *   apiKey: 'your-api-key',
   *   debug: true,
   *   useCache: true
   * });
   */
  constructor(config) {
    // Валидация конфигурации
    if (!config) {
      throw new Error('Конфигурация обязательна');
    }

    if (!config.baseURL) {
      throw new Error('baseURL обязателен');
    }

    if (!config.apiKey) {
      throw new Error('apiKey обязателен');
    }

    // Сохраняем конфигурацию
    this.config = {
      baseURL: config.baseURL,
      apiKey: config.apiKey,
      timeout: config.timeout || 15000,
      debug: config.debug || false,
      useCache: config.useCache !== false,
      cacheTTL: {
        guests: config.cacheTTL?.guests || 30 * 60 * 1000,
        sessions: config.cacheTTL?.sessions || 10 * 60 * 1000,
        transactions: config.cacheTTL?.transactions || 15 * 60 * 1000,
        products: config.cacheTTL?.products || 30 * 60 * 1000
      }
    };

    // Создаем базовый HTTP клиент
    this.client = new LangameClient({
      baseURL: this.config.baseURL,
      apiKey: this.config.apiKey,
      timeout: this.config.timeout,
      debug: this.config.debug
    });

    // Создаем кэш
    this.cache = new MemoryCache();

    // Инициализируем модули ресурсов
    this.guests = new Guests(this.client, {
      useCache: this.config.useCache,
      cacheTTL: this.config.cacheTTL.guests,
      cache: this.cache
    });

    this.sessions = new Sessions(this.client, {
      useCache: this.config.useCache,
      cacheTTL: this.config.cacheTTL.sessions,
      cache: this.cache
    });

    this.transactions = new Transactions(this.client, {
      useCache: this.config.useCache,
      cacheTTL: this.config.cacheTTL.transactions,
      cache: this.cache
    });

    this.products = new Products(this.client, {
      useCache: this.config.useCache,
      cacheTTL: this.config.cacheTTL.products,
      cache: this.cache
    });
  }

  /**
   * Получить полную статистику игрока
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции фильтрации
   * @param {Date|string} [options.startDate] - Дата начала подсчета
   * @param {Date|string} [options.endDate] - Дата окончания
   * @returns {Promise<Object>} - Полная статистика игрока
   * 
   * @example
   * const stats = await sdk.getPlayerStats(123, { startDate: '2024-01-01' });
   * console.log(stats);
   * // {
   * //   guest: { guest_id: 123, fio: 'Иванов Иван', ... },
   * //   sessions: { count: 10, totalHours: 25.5, ... },
   * //   transactions: { totalDeposits: 500, totalExpenses: 200, ... },
   * //   products: { totalExpenses: 50, ... }
   * // }
   */
  async getPlayerStats(guestId, options = {}) {
    if (!guestId) {
      throw new Error('guestId обязателен');
    }

    const { startDate = null, endDate = null } = options;

    // Параллельно загружаем все данные
    const [guest, sessionsStats, transactionsTotals, productsStats] = await Promise.all([
      this.guests.getById(guestId),
      this.sessions.getStats(guestId, { startDate, endDate }),
      this.transactions.getTotals(guestId, { startDate, endDate }),
      this.products.getStats({ guest_id: guestId, date_from: startDate, date_to: endDate })
    ]);

    return {
      guest: guest || null,
      sessions: sessionsStats,
      transactions: transactionsTotals,
      products: productsStats,
      calculatedAt: new Date().toISOString()
    };
  }

  /**
   * Найти игрока по номеру телефона и получить его статистику
   * 
   * @param {string} phone - Номер телефона
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Object|null>} - Статистика игрока или null
   * 
   * @example
   * const stats = await sdk.findPlayerByPhone('+375 99 999-99-99');
   */
  async findPlayerByPhone(phone, options = {}) {
    const guests = await this.guests.findByPhone(phone);
    
    if (!guests || guests.length === 0) {
      return null;
    }

    // Берем первого найденного гостя
    const guest = guests[0];
    return await this.getPlayerStats(guest.guest_id, options);
  }

  /**
   * Очистить весь кэш SDK
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Получить статистику кэша
   * @returns {Object}
   */
  getCacheStats() {
    return this.cache.getStats();
  }

  /**
   * Получить конфигурацию SDK (без API ключа)
   * @returns {Object}
   */
  getConfig() {
    return {
      baseURL: this.config.baseURL,
      timeout: this.config.timeout,
      debug: this.config.debug,
      useCache: this.config.useCache,
      cacheTTL: this.config.cacheTTL
    };
  }

  /**
   * Проверить соединение с API
   * @returns {Promise<boolean>}
   */
  async testConnection() {
    try {
      await this.guests.list({ page: 1, page_limit: 1 });
      return true;
    } catch (error) {
      if (this.config.debug) {
        console.error('Ошибка подключения к Langame API:', error.message);
      }
      return false;
    }
  }
}

// Экспортируем главный класс
module.exports = LangameSDK;

// Экспортируем дополнительные утилиты и компоненты
module.exports.LangameClient = LangameClient;
module.exports.Guests = Guests;
module.exports.Sessions = Sessions;
module.exports.Transactions = Transactions;
module.exports.Products = Products;
module.exports.MemoryCache = MemoryCache;
module.exports.utils = {
  phone: phoneUtils,
  filters: filterUtils,
  cache: { MemoryCache, defaultCache }
};

// Версия библиотеки
module.exports.VERSION = '1.0.0';

