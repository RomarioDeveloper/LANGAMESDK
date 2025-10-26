const { filterByDate, groupByDate } = require('../utils/filters');
const { defaultCache } = require('../utils/cache');

/**
 * Products - Модуль для работы с продуктами и их расходами
 */
class Products {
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
   * Получить список продуктов
   * 
   * @returns {Promise<Object>} - Список продуктов
   * 
   * @example
   * const products = await products.list();
   * console.log(products.data); // Массив продуктов
   */
  async list() {
    const cacheKey = 'products:list';
    
    if (this.useCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const result = await this.client.get('/products/list');

    if (this.useCache) {
      this.cache.set(cacheKey, result, this.cacheTTL);
    }

    return result;
  }

  /**
   * Получить продукт по ID
   * 
   * @param {number} productId - ID продукта
   * @returns {Promise<Object|null>} - Данные продукта или null
   * 
   * @example
   * const product = await products.getById(123);
   */
  async getById(productId) {
    if (!productId) {
      throw new Error('productId обязателен');
    }

    const productIdInt = parseInt(productId);
    const result = await this.list();
    const products = result.data || [];
    
    return products.find(p => p.product_id === productIdInt) || null;
  }

  /**
   * Получить расходы продуктов
   * 
   * @param {Object} [params] - Параметры запроса
   * @param {number} [params.page=1] - Номер страницы
   * @param {number} [params.page_limit=100] - Количество на странице
   * @param {string} [params.date_from] - Дата начала (YYYY-MM-DD)
   * @param {string} [params.date_to] - Дата окончания (YYYY-MM-DD)
   * @param {number} [params.guest_id] - ID гостя для фильтрации
   * @returns {Promise<Object>} - Список расходов продуктов
   * 
   * @example
   * const expenses = await products.getExpenses({ 
   *   page: 1, 
   *   page_limit: 50,
   *   date_from: '2024-01-01',
   *   date_to: '2024-12-31'
   * });
   */
  async getExpenses(params = {}) {
    const {
      page = 1,
      page_limit = 100,
      date_from = null,
      date_to = null,
      guest_id = null
    } = params;

    const queryParams = { page, page_limit };
    
    if (date_from) {
      queryParams.date_from = date_from;
    }
    
    if (date_to) {
      queryParams.date_to = date_to;
    }

    const result = await this.client.get('/products/expense', queryParams);

    let expenses = result.data || [];

    // Дополнительная фильтрация по гостю если указан
    if (guest_id) {
      const guestIdInt = parseInt(guest_id);
      expenses = expenses.filter(expense => expense.real_guest_id == guestIdInt);
    }

    return {
      data: expenses,
      pagination: result.pagination || {
        on_page: result.on_page,
        total_pages: result.total_pages,
        current_page: page
      },
      total: expenses.length
    };
  }

  /**
   * Получить все расходы продуктов (автоматическая пагинация)
   * 
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Array>} - Все расходы
   * 
   * @example
   * const allExpenses = await products.getAllExpenses({
   *   date_from: '2024-01-01',
   *   guest_id: 123
   * });
   */
  async getAllExpenses(options = {}) {
    const { date_from = null, date_to = null, guest_id = null } = options;
    
    const allExpenses = [];
    let page = 1;
    const page_limit = 100;
    let hasMore = true;

    while (hasMore) {
      const result = await this.getExpenses({
        page,
        page_limit,
        date_from,
        date_to,
        guest_id
      });
      
      const expenses = result.data || [];
      allExpenses.push(...expenses);
      
      if (expenses.length < page_limit) {
        hasMore = false;
      } else {
        page++;
      }
    }

    return allExpenses;
  }

  /**
   * Получить расходы продуктов по гостю
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Array>} - Расходы гостя
   * 
   * @example
   * const guestExpenses = await products.getExpensesByGuest(123, {
   *   date_from: '2024-01-01'
   * });
   */
  async getExpensesByGuest(guestId, options = {}) {
    if (!guestId) {
      throw new Error('guestId обязателен');
    }

    const { startDate = null, endDate = null } = options;
    
    const params = { guest_id: guestId };
    
    if (startDate) {
      params.date_from = new Date(startDate).toISOString().slice(0, 10);
    }
    
    if (endDate) {
      params.date_to = new Date(endDate).toISOString().slice(0, 10);
    }

    return await this.getAllExpenses(params);
  }

  /**
   * Получить статистику по продуктам
   * 
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Object>} - Статистика
   * 
   * @example
   * const stats = await products.getStats({ 
   *   date_from: '2024-01-01', 
   *   guest_id: 123 
   * });
   */
  async getStats(options = {}) {
    const expenses = await this.getAllExpenses(options);
    
    if (expenses.length === 0) {
      return {
        totalExpenses: 0,
        totalAmount: 0,
        uniqueProducts: 0,
        topProducts: []
      };
    }

    // Подсчитываем общую сумму
    const totalAmount = expenses.reduce((sum, expense) => {
      return sum + (parseFloat(expense.sum) || 0);
    }, 0);

    // Группируем по продуктам
    const productStats = {};
    
    expenses.forEach(expense => {
      const productId = expense.product_id;
      
      if (!productStats[productId]) {
        productStats[productId] = {
          product_id: productId,
          product_name: expense.product_name || 'Неизвестно',
          count: 0,
          totalSum: 0
        };
      }
      
      productStats[productId].count += parseInt(expense.count) || 0;
      productStats[productId].totalSum += parseFloat(expense.sum) || 0;
    });

    // Топ продуктов по количеству
    const topProducts = Object.values(productStats)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map(p => ({
        ...p,
        totalSum: Math.round(p.totalSum * 100) / 100
      }));

    return {
      totalExpenses: expenses.length,
      totalAmount: Math.round(totalAmount * 100) / 100,
      uniqueProducts: Object.keys(productStats).length,
      topProducts
    };
  }

  /**
   * Сгруппировать расходы по датам
   * 
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Object>} - Расходы сгруппированные по датам
   * 
   * @example
   * const grouped = await products.groupExpensesByDate({ guest_id: 123 });
   */
  async groupExpensesByDate(options = {}) {
    const expenses = await this.getAllExpenses(options);
    return groupByDate(expenses, 'general');
  }

  /**
   * Очистить кэш продуктов
   */
  clearCache() {
    const keys = this.cache.keys();
    keys.forEach(key => {
      if (key.startsWith('products:')) {
        this.cache.delete(key);
      }
    });
  }
}

module.exports = Products;

