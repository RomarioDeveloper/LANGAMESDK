/**
 * @typedef {Object} LangameConfig
 * @property {string} baseURL - Базовый URL API (например, 'https://minsk.langame.ru')
 * @property {string} apiKey - API ключ для авторизации
 * @property {number} [timeout=15000] - Таймаут запросов в миллисекундах
 * @property {boolean} [debug=false] - Режим отладки
 */

/**
 * @typedef {Object} Guest
 * @property {number} guest_id - ID гостя
 * @property {string} fio - ФИО гостя
 * @property {string} phone - Номер телефона
 * @property {number} [current_count_hours] - Текущее количество часов
 * @property {string} [date_last_activity] - Дата последней активности
 * @property {number} [balance] - Баланс
 * @property {number} [discount] - Скидка в процентах
 */

/**
 * @typedef {Object} Session
 * @property {number} session_id - ID сессии
 * @property {number} guest_id - ID гостя
 * @property {string} date_start - Дата и время начала
 * @property {string} date_stop - Дата и время окончания
 * @property {string} date_update - Дата последнего обновления
 * @property {number} duration - Продолжительность в часах
 * @property {number} cost - Стоимость сессии
 * @property {string} [device_name] - Название устройства
 */

/**
 * @typedef {Object} Transaction
 * @property {number} transaction_id - ID транзакции
 * @property {number} guest_id - ID гостя
 * @property {number} balance - Изменение баланса (положительное - пополнение, отрицательное - расход)
 * @property {string} date - Дата транзакции
 * @property {string} date_update - Дата обновления
 * @property {string} [description] - Описание транзакции
 * @property {string} [type] - Тип транзакции
 */

/**
 * @typedef {Object} Product
 * @property {number} product_id - ID продукта
 * @property {string} name - Название продукта
 * @property {number} price - Цена продукта
 * @property {string} [category] - Категория продукта
 * @property {boolean} [is_active] - Активен ли продукт
 */

/**
 * @typedef {Object} ProductExpense
 * @property {number} expense_id - ID расхода
 * @property {number} product_id - ID продукта
 * @property {string} product_name - Название продукта
 * @property {number} real_guest_id - ID гостя
 * @property {number} count - Количество
 * @property {number} sum - Общая сумма
 * @property {string} date - Дата расхода
 */

/**
 * @typedef {Object} PaginationParams
 * @property {number} [page=1] - Номер страницы
 * @property {number} [page_limit=100] - Количество элементов на странице
 */

/**
 * @typedef {Object} DateFilterParams
 * @property {Date|string} [startDate] - Дата начала фильтрации
 * @property {Date|string} [endDate] - Дата окончания фильтрации
 */

/**
 * @typedef {Object} SessionsStats
 * @property {number} count - Количество сессий
 * @property {number} totalHours - Общее количество часов
 * @property {number} avgHours - Среднее количество часов на сессию
 * @property {number} totalCost - Общая стоимость
 * @property {number} avgCost - Средняя стоимость сессии
 */

/**
 * @typedef {Object} TransactionsTotals
 * @property {number} totalDeposits - Общая сумма пополнений
 * @property {number} totalExpenses - Общая сумма расходов
 * @property {number} balance - Баланс (пополнения - расходы)
 * @property {number} depositsCount - Количество пополнений
 * @property {number} expensesCount - Количество расходов
 * @property {number} totalCount - Общее количество транзакций
 */

/**
 * @typedef {Object} ProductsStats
 * @property {number} totalExpenses - Общее количество расходов
 * @property {number} totalAmount - Общая сумма
 * @property {number} uniqueProducts - Количество уникальных продуктов
 * @property {Array<Object>} topProducts - Топ продуктов по популярности
 */

/**
 * @typedef {Object} PlayerStats
 * @property {Guest|null} guest - Информация о госте
 * @property {SessionsStats} sessions - Статистика по сессиям
 * @property {TransactionsTotals} transactions - Статистика по транзакциям
 * @property {ProductsStats} products - Статистика по продуктам
 * @property {string} calculatedAt - Время расчета статистики (ISO string)
 */

/**
 * @typedef {Object} CacheStats
 * @property {number} total - Общее количество элементов в кэше
 * @property {number} active - Количество активных элементов
 * @property {number} expired - Количество истекших элементов
 */

/**
 * @typedef {Object} PeriodStats
 * @property {Object} period - Период статистики
 * @property {string} period.from - Дата начала (ISO string)
 * @property {string} period.to - Дата окончания (ISO string)
 * @property {Object} deposits - Статистика пополнений
 * @property {number} deposits.count - Количество
 * @property {number} deposits.total - Общая сумма
 * @property {number} deposits.avg - Средняя сумма
 * @property {Object} expenses - Статистика расходов
 * @property {number} expenses.count - Количество
 * @property {number} expenses.total - Общая сумма
 * @property {number} expenses.avg - Средняя сумма
 * @property {number} balance - Баланс за период
 * @property {number} totalTransactions - Общее количество транзакций
 */

module.exports = {};

