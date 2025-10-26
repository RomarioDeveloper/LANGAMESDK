/**
 * Утилиты для фильтрации данных Langame
 */

/**
 * Фильтровать данные по дате начала
 * 
 * @param {Array} data - Массив данных для фильтрации
 * @param {Date|string} startDate - Дата начала фильтрации
 * @param {string} [dataType='general'] - Тип данных ('general', 'transactions', 'sessions')
 * @returns {Array} - Отфильтрованный массив
 * 
 * @example
 * const filtered = filterByDate(transactions, '2024-08-05', 'transactions');
 */
function filterByDate(data, startDate, dataType = 'general') {
  if (!startDate || !data || !Array.isArray(data)) {
    return data || [];
  }

  const startDateTime = new Date(startDate);
  
  if (isNaN(startDateTime.getTime())) {
    console.warn('Невалидная дата для фильтрации:', startDate);
    return data;
  }

  return data.filter(item => {
    const itemDate = getItemDate(item, dataType);
    
    if (!itemDate) {
      // Если не удалось распознать дату, включаем запись
      return true;
    }
    
    return itemDate >= startDateTime;
  });
}

/**
 * Получить дату элемента в зависимости от типа данных
 * @private
 */
function getItemDate(item, dataType) {
  let itemDate = null;
  let possibleFields = [];

  if (dataType === 'transactions') {
    possibleFields = [
      'date_update', 'date_start', 'date_stop', 'date',
      'created_at', 'updated_at', 'date_time', 'datetime',
      'operation_date', 'dateOperation', 'date_created',
      'dateCreate', 'date_add', 'dateTime'
    ];
  } else if (dataType === 'sessions') {
    possibleFields = [
      'date_update', 'date_start', 'date_stop', 'date'
    ];
  } else {
    // Для общих данных пробуем все возможные поля
    possibleFields = [
      'date_update', 'date_start', 'date_stop', 'date',
      'created_at', 'updated_at', 'date_time', 'datetime'
    ];
  }

  for (const field of possibleFields) {
    if (item[field]) {
      const parsedDate = new Date(item[field]);
      if (!isNaN(parsedDate.getTime())) {
        itemDate = parsedDate;
        break;
      }
    }
  }

  return itemDate;
}

/**
 * Фильтровать данные по диапазону дат
 * 
 * @param {Array} data - Массив данных
 * @param {Date|string} startDate - Дата начала
 * @param {Date|string} endDate - Дата окончания
 * @param {string} [dataType='general'] - Тип данных
 * @returns {Array} - Отфильтрованный массив
 * 
 * @example
 * const filtered = filterByDateRange(sessions, '2024-01-01', '2024-12-31', 'sessions');
 */
function filterByDateRange(data, startDate, endDate, dataType = 'general') {
  if (!data || !Array.isArray(data)) {
    return [];
  }

  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;

  if (start && isNaN(start.getTime())) {
    console.warn('Невалидная дата начала:', startDate);
    return data;
  }

  if (end && isNaN(end.getTime())) {
    console.warn('Невалидная дата окончания:', endDate);
    return data;
  }

  return data.filter(item => {
    const itemDate = getItemDate(item, dataType);
    
    if (!itemDate) {
      return true;
    }
    
    if (start && itemDate < start) {
      return false;
    }
    
    if (end && itemDate > end) {
      return false;
    }
    
    return true;
  });
}

/**
 * Фильтровать транзакции по типу (пополнения/расходы)
 * 
 * @param {Array} transactions - Массив транзакций
 * @param {string} type - Тип ('deposit', 'expense', 'all')
 * @returns {Array} - Отфильтрованный массив
 * 
 * @example
 * const deposits = filterByTransactionType(transactions, 'deposit');
 */
function filterByTransactionType(transactions, type = 'all') {
  if (!transactions || !Array.isArray(transactions)) {
    return [];
  }

  if (type === 'all') {
    return transactions;
  }

  if (type === 'deposit') {
    return transactions.filter(tx => (tx.balance || 0) > 0);
  }

  if (type === 'expense') {
    return transactions.filter(tx => (tx.balance || 0) < 0);
  }

  return transactions;
}

/**
 * Сгруппировать данные по дате
 * 
 * @param {Array} data - Массив данных
 * @param {string} [dataType='general'] - Тип данных
 * @returns {Object} - Объект с группировкой по датам
 * 
 * @example
 * const grouped = groupByDate(transactions, 'transactions');
 * // { '2024-08-05': [...], '2024-08-06': [...] }
 */
function groupByDate(data, dataType = 'general') {
  if (!data || !Array.isArray(data)) {
    return {};
  }

  const grouped = {};

  for (const item of data) {
    const itemDate = getItemDate(item, dataType);
    
    if (!itemDate) {
      continue;
    }

    const dateKey = itemDate.toISOString().split('T')[0];
    
    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    
    grouped[dateKey].push(item);
  }

  return grouped;
}

module.exports = {
  filterByDate,
  filterByDateRange,
  filterByTransactionType,
  groupByDate
};

