const { filterByDate, filterByDateRange, groupByDate } = require('../utils/filters');
const { defaultCache } = require('../utils/cache');

/**
 * Sessions - Модуль для работы с игровыми сессиями
 */
class Sessions {
  /**
   * @param {LangameClient} client - Экземпляр базового клиента
   * @param {Object} [options] - Опции
   * @param {boolean} [options.useCache=true] - Использовать кэширование
   * @param {number} [options.cacheTTL=600000] - TTL кэша (по умолчанию 10 минут)
   */
  constructor(client, options = {}) {
    this.client = client;
    this.useCache = options.useCache !== false;
    this.cacheTTL = options.cacheTTL || 10 * 60 * 1000; // 10 минут
    this.cache = options.cache || defaultCache;
  }

  /**
   * Получить сессии гостя
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [params] - Параметры запроса
   * @param {number} [params.page=1] - Номер страницы
   * @param {number} [params.page_limit=1000] - Количество на странице
   * @param {Date|string} [params.startDate] - Фильтр по дате начала
   * @returns {Promise<Object>} - Список сессий
   * 
   * @example
   * const result = await sessions.list(123, { page: 1, page_limit: 100 });
   * console.log(result.data); // Массив сессий
   */
  async list(guestId, params = {}) {
    if (!guestId) {
      throw new Error('guestId обязателен');
    }

    const {
      page = 1,
      page_limit = 1000,
      startDate = null
    } = params;

    const guestIdInt = parseInt(guestId);
    const cacheKey = `sessions:${guestIdInt}:${page}:${page_limit}:${startDate || 'all'}`;
    
    if (this.useCache && !startDate) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const result = await this.client.get('/guests/sessions', {
      guest_id: guestIdInt,
      page,
      page_limit
    });

    let sessions = result.data || [];

    // Фильтрация по дате если указана
    if (startDate) {
      sessions = filterByDate(sessions, startDate, 'sessions');
    }

    const processedResult = {
      data: sessions,
      pagination: result.pagination || {},
      total: sessions.length
    };

    if (this.useCache && !startDate) {
      this.cache.set(cacheKey, processedResult, this.cacheTTL);
    }

    return processedResult;
  }

  /**
   * Получить все сессии гостя (автоматическая пагинация)
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции
   * @param {Date|string} [options.startDate] - Фильтр по дате начала
   * @param {Date|string} [options.endDate] - Фильтр по дате окончания
   * @returns {Promise<Array>} - Все сессии
   * 
   * @example
   * const allSessions = await sessions.getAll(123, { startDate: '2024-01-01' });
   */
  async getAll(guestId, options = {}) {
    const { startDate = null, endDate = null } = options;
    
    const allSessions = [];
    let page = 1;
    const page_limit = 1000;
    let hasMore = true;

    while (hasMore) {
      const result = await this.list(guestId, { page, page_limit, startDate });
      const sessions = result.data || [];
      
      allSessions.push(...sessions);
      
      if (sessions.length < page_limit) {
        hasMore = false;
      } else {
        page++;
      }
    }

    // Дополнительная фильтрация по диапазону если указан endDate
    if (endDate) {
      return filterByDateRange(allSessions, startDate, endDate, 'sessions');
    }

    return allSessions;
  }

  /**
   * Подсчитать общее количество часов из сессий
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<number>} - Общее количество часов
   * 
   * @example
   * const totalHours = await sessions.getTotalHours(123, { startDate: '2024-01-01' });
   */
  async getTotalHours(guestId, options = {}) {
    const sessions = await this.getAll(guestId, options);
    
    return sessions.reduce((total, session) => {
      // Вычисляем продолжительность в часах
      const start = new Date(session.date_start);
      const stop = new Date(session.date_stop);
      const durationHours = (stop - start) / (1000 * 60 * 60);
      
      return total + Math.max(0, durationHours);
    }, 0);
  }

  /**
   * Получить статистику по сессиям
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Object>} - Статистика
   * 
   * @example
   * const stats = await sessions.getStats(123);
   * // { count: 10, totalHours: 25.5, avgHours: 2.55, ... }
   */
  async getStats(guestId, options = {}) {
    const sessions = await this.getAll(guestId, options);
    
    if (sessions.length === 0) {
      return {
        count: 0,
        totalHours: 0,
        avgHours: 0,
        totalCost: 0,
        avgCost: 0
      };
    }

    let totalHours = 0;
    let totalCost = 0;

    sessions.forEach(session => {
      const start = new Date(session.date_start);
      const stop = new Date(session.date_stop);
      const durationHours = (stop - start) / (1000 * 60 * 60);
      
      totalHours += Math.max(0, durationHours);
      totalCost += parseFloat(session.cost || 0);
    });

    return {
      count: sessions.length,
      totalHours: Math.round(totalHours * 100) / 100,
      avgHours: Math.round((totalHours / sessions.length) * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
      avgCost: Math.round((totalCost / sessions.length) * 100) / 100
    };
  }

  /**
   * Сгруппировать сессии по датам
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Object>} - Сессии сгруппированные по датам
   * 
   * @example
   * const grouped = await sessions.groupByDate(123);
   * // { '2024-08-05': [...], '2024-08-06': [...] }
   */
  async groupByDate(guestId, options = {}) {
    const sessions = await this.getAll(guestId, options);
    return groupByDate(sessions, 'sessions');
  }

  /**
   * Очистить кэш сессий
   * @param {number} [guestId] - ID гостя (если не указан, очищается весь кэш)
   */
  clearCache(guestId = null) {
    const keys = this.cache.keys();
    keys.forEach(key => {
      if (guestId) {
        if (key.startsWith(`sessions:${guestId}:`)) {
          this.cache.delete(key);
        }
      } else if (key.startsWith('sessions:')) {
        this.cache.delete(key);
      }
    });
  }
}

module.exports = Sessions;

