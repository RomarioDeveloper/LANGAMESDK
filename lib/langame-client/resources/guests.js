const { normalizePhone } = require('../utils/phone');
const { defaultCache } = require('../utils/cache');

/**
 * Guests - Модуль для работы с гостями Langame
 */
class Guests {
  /**
   * @param {LangameClient} client - Экземпляр базового клиента
   * @param {Object} [options] - Опции
   * @param {boolean} [options.useCache=true] - Использовать кэширование
   * @param {number} [options.cacheTTL=1800000] - TTL кэша (по умолчанию 30 минут)
   */
  constructor(client, options = {}) {
    this.client = client;
    this.useCache = options.useCache !== false;
    this.cacheTTL = options.cacheTTL || 30 * 60 * 1000; // 30 минут
    this.cache = options.cache || defaultCache;
  }

  /**
   * Получить список всех гостей
   * 
   * @param {Object} [params] - Параметры запроса
   * @param {number} [params.page=1] - Номер страницы
   * @param {number} [params.page_limit=100] - Количество на странице
   * @returns {Promise<Object>} - Список гостей с пагинацией
   * 
   * @example
   * const result = await guests.list({ page: 1, page_limit: 50 });
   * console.log(result.data); // Массив гостей
   */
  async list(params = {}) {
    const { page = 1, page_limit = 100 } = params;
    
    const cacheKey = `guests:list:${page}:${page_limit}`;
    
    if (this.useCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const result = await this.client.get('/guests/list', {
      page,
      page_limit
    });

    if (this.useCache) {
      this.cache.set(cacheKey, result, this.cacheTTL);
    }

    return result;
  }

  /**
   * Найти гостя по номеру телефона
   * 
   * @param {string} phone - Номер телефона
   * @returns {Promise<Array>} - Массив найденных гостей
   * 
   * @example
   * const guests = await guests.findByPhone('+375 99 999-99-99');
   * console.log(guests); // [{ guest_id: 123, phone: '375999999999', ... }]
   */
  async findByPhone(phone) {
    const normalizedPhone = normalizePhone(phone);
    
    if (!normalizedPhone) {
      throw new Error('Номер телефона обязателен');
    }

    const cacheKey = `guests:phone:${normalizedPhone}`;
    
    if (this.useCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const result = await this.client.get('/guests/list', {
      phone_number: normalizedPhone
    });

    const guests = result.data || [];

    if (this.useCache) {
      this.cache.set(cacheKey, guests, this.cacheTTL);
    }

    return guests;
  }

  /**
   * Получить гостя по ID
   * 
   * @param {number} guestId - ID гостя
   * @returns {Promise<Object|null>} - Данные гостя или null
   * 
   * @example
   * const guest = await guests.getById(123);
   * console.log(guest); // { guest_id: 123, fio: 'Иванов Иван', ... }
   */
  async getById(guestId) {
    if (!guestId) {
      throw new Error('guestId обязателен');
    }

    const guestIdInt = parseInt(guestId);
    const cacheKey = `guests:id:${guestIdInt}`;
    
    if (this.useCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    // Загружаем список гостей и ищем нужного
    // Примечание: API Langame не имеет эндпоинта для получения одного гостя
    const result = await this.client.get('/guests/list', {
      page: 1,
      page_limit: 50000 // Большой лимит для поиска
    });

    const guests = result.data || [];
    const guest = guests.find(g => g.guest_id === guestIdInt);

    if (guest && this.useCache) {
      this.cache.set(cacheKey, guest, this.cacheTTL);
    }

    return guest || null;
  }

  /**
   * Получить статистику гостя (часы, баланс и т.д.)
   * 
   * @param {number} guestId - ID гостя
   * @returns {Promise<Object>} - Статистика гостя
   * 
   * @example
   * const stats = await guests.getStats(123);
   * console.log(stats); // { current_count_hours: 15.5, ... }
   */
  async getStats(guestId) {
    const guest = await this.getById(guestId);
    
    if (!guest) {
      return null;
    }

    return {
      guest_id: guest.guest_id,
      fio: guest.fio,
      phone: guest.phone,
      current_count_hours: guest.current_count_hours || 0,
      date_last_activity: guest.date_last_activity,
      balance: guest.balance || 0,
      discount: guest.discount || 0
    };
  }

  /**
   * Поиск гостей по имени
   * 
   * @param {string} searchTerm - Поисковый запрос
   * @returns {Promise<Array>} - Массив найденных гостей
   * 
   * @example
   * const guests = await guests.search('Иванов');
   * console.log(guests); // [{ guest_id: 123, fio: 'Иванов Иван', ... }]
   */
  async search(searchTerm) {
    if (!searchTerm || searchTerm.length < 2) {
      throw new Error('Поисковый запрос должен содержать минимум 2 символа');
    }

    const result = await this.client.get('/guests/list', {
      page: 1,
      page_limit: 1000
    });

    const guests = result.data || [];
    const searchLower = searchTerm.toLowerCase();

    return guests.filter(guest => {
      const fio = (guest.fio || '').toLowerCase();
      const phone = (guest.phone || '').toLowerCase();
      
      return fio.includes(searchLower) || phone.includes(searchLower);
    });
  }

  /**
   * Очистить кэш гостей
   */
  clearCache() {
    const keys = this.cache.keys();
    keys.forEach(key => {
      if (key.startsWith('guests:')) {
        this.cache.delete(key);
      }
    });
  }

  /**
   * Получить статистику кэша
   * @returns {Object}
   */
  getCacheStats() {
    const keys = this.cache.keys();
    const guestKeys = keys.filter(key => key.startsWith('guests:'));
    
    return {
      total: guestKeys.length,
      keys: guestKeys
    };
  }
}

module.exports = Guests;

