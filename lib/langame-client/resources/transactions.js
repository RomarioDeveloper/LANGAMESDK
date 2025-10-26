const { filterByDate, filterByDateRange, filterByTransactionType, groupByDate } = require('../utils/filters');
const { defaultCache } = require('../utils/cache');

/**
 * Transactions - Модуль для работы с транзакциями (пополнения, расходы)
 */
class Transactions {
  /**
   * @param {LangameClient} client - Экземпляр базового клиента
   * @param {Object} [options] - Опции
   * @param {boolean} [options.useCache=true] - Использовать кэширование
   * @param {number} [options.cacheTTL=900000] - TTL кэша (по умолчанию 15 минут)
   */
  constructor(client, options = {}) {
    this.client = client;
    this.useCache = options.useCache !== false;
    this.cacheTTL = options.cacheTTL || 15 * 60 * 1000; // 15 минут
    this.cache = options.cache || defaultCache;
  }

  /**
   * Получить транзакции
   * 
   * @param {Object} [params] - Параметры запроса
   * @param {number} [params.page=1] - Номер страницы
   * @param {number} [params.page_limit=1000] - Количество на странице
   * @param {string} [params.date_from] - Дата начала (ISO формат)
   * @param {string} [params.date_to] - Дата окончания (ISO формат)
   * @returns {Promise<Object>} - Список транзакций
   * 
   * @example
   * const result = await transactions.list({ 
   *   page: 1, 
   *   page_limit: 100,
   *   date_from: '2024-01-01',
   *   date_to: '2024-12-31'
   * });
   */
  async list(params = {}) {
    const {
      page = 1,
      page_limit = 1000,
      date_from = null,
      date_to = null
    } = params;

    const queryParams = { page, page_limit };
    
    if (date_from) {
      queryParams.date_from = date_from;
    }
    
    if (date_to) {
      queryParams.date_to = date_to;
    }

    const result = await this.client.get('/transactions/list', queryParams);

    return {
      data: result.data || [],
      pagination: result.pagination || {},
      total: result.data?.length || 0
    };
  }

  /**
   * Получить транзакции гостя
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции запроса
   * @param {number} [options.page=1] - Номер страницы
   * @param {number} [options.page_limit=1000] - Количество на странице
   * @param {Date|string} [options.startDate] - Дата начала фильтрации
   * @param {Date|string} [options.endDate] - Дата окончания фильтрации
   * @param {string} [options.type='all'] - Тип транзакций ('all', 'deposit', 'expense')
   * @returns {Promise<Object>} - Транзакции гостя
   * 
   * @example
   * const result = await transactions.getByGuest(123, { 
   *   startDate: '2024-01-01',
   *   type: 'deposit'
   * });
   */
  async getByGuest(guestId, options = {}) {
    if (!guestId) {
      throw new Error('guestId обязателен');
    }

    const {
      page = 1,
      page_limit = 1000,
      startDate = null,
      endDate = null,
      type = 'all'
    } = options;

    const guestIdInt = parseInt(guestId);
    
    // Формируем параметры запроса
    const params = { page, page_limit };
    
    if (startDate) {
      const dateFrom = new Date(startDate);
      params.date_from = dateFrom.toISOString().slice(0, 10);
    }
    
    if (endDate) {
      const dateTo = new Date(endDate);
      params.date_to = dateTo.toISOString().slice(0, 10);
    }

    // Кэш только для запросов без явного диапазона дат
    const cacheKey = `transactions:guest:${guestIdInt}:${startDate || 'all'}:${type}`;
    
    if (this.useCache && !startDate && !endDate) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const result = await this.list(params);
    
    // Фильтруем по гостю
    let transactions = (result.data || []).filter(tx => tx.guest_id == guestIdInt);
    
    // Фильтруем по типу транзакции
    transactions = filterByTransactionType(transactions, type);

    const processedResult = {
      data: transactions,
      deposits: transactions.filter(tx => (tx.balance || 0) > 0),
      expenses: transactions.filter(tx => (tx.balance || 0) < 0),
      total: transactions.length
    };

    if (this.useCache && !startDate && !endDate) {
      this.cache.set(cacheKey, processedResult, this.cacheTTL);
    }

    return processedResult;
  }

  /**
   * Получить все транзакции гостя (автоматическая пагинация)
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Array>} - Все транзакции
   * 
   * @example
   * const allTransactions = await transactions.getAllByGuest(123, {
   *   startDate: '2024-01-01',
   *   type: 'deposit'
   * });
   */
  async getAllByGuest(guestId, options = {}) {
    const { startDate = null, endDate = null, type = 'all' } = options;
    
    const allTransactions = [];
    let page = 1;
    const page_limit = 500; // Меньший лимит для стабильности
    let hasMore = true;
    const maxPages = 20; // Защита от бесконечного цикла

    while (hasMore && page <= maxPages) {
      try {
        const result = await this.getByGuest(guestId, {
          page,
          page_limit,
          startDate,
          endDate,
          type
        });
        
        const transactions = result.data || [];
        allTransactions.push(...transactions);
        
        if (transactions.length < page_limit) {
          hasMore = false;
        } else {
          page++;
        }
      } catch (error) {
        console.error(`Ошибка получения страницы ${page}:`, error.message);
        // Продолжаем со следующей страницей если возможно
        if (error.code === 'SERVER_ERROR' && page_limit > 200) {
          // Уменьшаем размер страницы и пробуем снова
          continue;
        }
        break;
      }
    }

    return allTransactions;
  }

  /**
   * Получить новые транзакции с определенной даты
   * 
   * @param {number} guestId - ID гостя
   * @param {Date|string} fromDate - Дата начала
   * @returns {Promise<Object>} - Новые транзакции и депозиты
   * 
   * @example
   * const newTxs = await transactions.getNewTransactions(123, '2024-08-05');
   */
  async getNewTransactions(guestId, fromDate) {
    if (!guestId) {
      throw new Error('guestId обязателен');
    }
    
    if (!fromDate) {
      throw new Error('fromDate обязателен');
    }

    const dateFrom = new Date(fromDate);
    const dateTo = new Date();

    const result = await this.getByGuest(guestId, {
      startDate: dateFrom.toISOString(),
      endDate: dateTo.toISOString()
    });

    return {
      transactions: result.data || [],
      deposits: result.deposits || [],
      depositsCount: (result.deposits || []).length,
      totalAmount: (result.deposits || []).reduce((sum, tx) => sum + (tx.balance || 0), 0),
      dateRange: {
        from: dateFrom.toISOString(),
        to: dateTo.toISOString()
      }
    };
  }

  /**
   * Подсчитать общую сумму транзакций
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Object>} - Статистика по суммам
   * 
   * @example
   * const totals = await transactions.getTotals(123, { type: 'deposit' });
   * // { totalDeposits: 500, totalExpenses: -200, balance: 300 }
   */
  async getTotals(guestId, options = {}) {
    const transactions = await this.getAllByGuest(guestId, options);
    
    const deposits = transactions.filter(tx => (tx.balance || 0) > 0);
    const expenses = transactions.filter(tx => (tx.balance || 0) < 0);
    
    const totalDeposits = deposits.reduce((sum, tx) => sum + (tx.balance || 0), 0);
    const totalExpenses = expenses.reduce((sum, tx) => sum + Math.abs(tx.balance || 0), 0);

    return {
      totalDeposits: Math.round(totalDeposits * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      balance: Math.round((totalDeposits - totalExpenses) * 100) / 100,
      depositsCount: deposits.length,
      expensesCount: expenses.length,
      totalCount: transactions.length
    };
  }

  /**
   * Сгруппировать транзакции по датам
   * 
   * @param {number} guestId - ID гостя
   * @param {Object} [options] - Опции фильтрации
   * @returns {Promise<Object>} - Транзакции сгруппированные по датам
   * 
   * @example
   * const grouped = await transactions.groupByDate(123);
   * // { '2024-08-05': [...], '2024-08-06': [...] }
   */
  async groupByDate(guestId, options = {}) {
    const transactions = await this.getAllByGuest(guestId, options);
    return groupByDate(transactions, 'transactions');
  }

  /**
   * Получить статистику по транзакциям за период
   * 
   * @param {number} guestId - ID гостя
   * @param {Date|string} startDate - Дата начала
   * @param {Date|string} endDate - Дата окончания
   * @returns {Promise<Object>} - Детальная статистика
   * 
   * @example
   * const stats = await transactions.getPeriodStats(123, '2024-01-01', '2024-12-31');
   */
  async getPeriodStats(guestId, startDate, endDate) {
    const transactions = await this.getAllByGuest(guestId, { startDate, endDate });
    
    const deposits = transactions.filter(tx => (tx.balance || 0) > 0);
    const expenses = transactions.filter(tx => (tx.balance || 0) < 0);
    
    const totalDeposits = deposits.reduce((sum, tx) => sum + (tx.balance || 0), 0);
    const totalExpenses = expenses.reduce((sum, tx) => sum + Math.abs(tx.balance || 0), 0);
    
    const avgDeposit = deposits.length > 0 ? totalDeposits / deposits.length : 0;
    const avgExpense = expenses.length > 0 ? totalExpenses / expenses.length : 0;

    return {
      period: {
        from: new Date(startDate).toISOString(),
        to: new Date(endDate).toISOString()
      },
      deposits: {
        count: deposits.length,
        total: Math.round(totalDeposits * 100) / 100,
        avg: Math.round(avgDeposit * 100) / 100
      },
      expenses: {
        count: expenses.length,
        total: Math.round(totalExpenses * 100) / 100,
        avg: Math.round(avgExpense * 100) / 100
      },
      balance: Math.round((totalDeposits - totalExpenses) * 100) / 100,
      totalTransactions: transactions.length
    };
  }

  /**
   * Очистить кэш транзакций
   * @param {number} [guestId] - ID гостя (если не указан, очищается весь кэш)
   */
  clearCache(guestId = null) {
    const keys = this.cache.keys();
    keys.forEach(key => {
      if (guestId) {
        if (key.startsWith(`transactions:guest:${guestId}:`)) {
          this.cache.delete(key);
        }
      } else if (key.startsWith('transactions:')) {
        this.cache.delete(key);
      }
    });
  }
}

module.exports = Transactions;

