# Langame Client SDK

JavaScript библиотека для работы с Langame API. Предоставляет удобный интерфейс для управления гостями, сессиями, транзакциями и продуктами компьютерных клубов.

## ✨ Возможности

- 🚀 **Простой и интуитивный API**
- 💾 **Встроенное кэширование** с настраиваемым TTL
- 📱 **Нормализация телефонных номеров**
- 📊 **Статистика и аналитика**
- 🔍 **Фильтрация по датам**
- ⚡ **Автоматическая пагинация**
- 🛡️ **Обработка ошибок**
- 📝 **TypeScript типизация** через JSDoc
- 🐛 **Режим отладки**

## 📦 Установка

```bash
# Если используется как часть проекта
npm install

# Зависимости
npm install axios
```

## 🚀 Быстрый старт

### Базовое использование

```javascript
const LangameSDK = require('./server/lib/langame-client');

// Инициализация SDK
const sdk = new LangameSDK({
  baseURL: 'https://minsk.langame.ru',
  apiKey: 'your-api-key',
  debug: true, // Включить логирование
  useCache: true // Использовать кэширование
});

// Проверка подключения
const isConnected = await sdk.testConnection();
console.log('Подключение:', isConnected ? 'OK' : 'Ошибка');
```

## 📚 Документация API

### Работа с гостями

#### Поиск гостя по телефону

```javascript
// Найти гостей по номеру телефона
const guests = await sdk.guests.findByPhone('+375 99 999-99-99');
console.log('Найдено гостей:', guests.length);

if (guests.length > 0) {
  const guest = guests[0];
  console.log('ID:', guest.guest_id);
  console.log('ФИО:', guest.fio);
  console.log('Телефон:', guest.phone);
}
```

#### Получить гостя по ID

```javascript
const guest = await sdk.guests.getById(123);

if (guest) {
  console.log('Гость найден:', guest.fio);
  console.log('Часы:', guest.current_count_hours);
  console.log('Баланс:', guest.balance);
}
```

#### Поиск по имени

```javascript
const guests = await sdk.guests.search('Иванов');
console.log('Найдено:', guests.length);
```

#### Получить список всех гостей

```javascript
const result = await sdk.guests.list({
  page: 1,
  page_limit: 50
});

console.log('Гости на странице:', result.data.length);
console.log('Пагинация:', result.pagination);
```

#### Статистика гостя

```javascript
const stats = await sdk.guests.getStats(123);

console.log('Часы:', stats.current_count_hours);
console.log('Последняя активность:', stats.date_last_activity);
console.log('Баланс:', stats.balance);
```

### Работа с сессиями

#### Получить сессии гостя

```javascript
// Получить все сессии
const sessions = await sdk.sessions.getAll(123);
console.log('Всего сессий:', sessions.length);

// С фильтром по дате
const filteredSessions = await sdk.sessions.getAll(123, {
  startDate: '2024-01-01',
  endDate: '2024-12-31'
});
```

#### Подсчет часов

```javascript
const totalHours = await sdk.sessions.getTotalHours(123, {
  startDate: '2024-08-05'
});

console.log('Общее время игры:', totalHours, 'часов');
```

#### Статистика по сессиям

```javascript
const stats = await sdk.sessions.getStats(123, {
  startDate: '2024-01-01'
});

console.log('Количество сессий:', stats.count);
console.log('Общее время:', stats.totalHours, 'часов');
console.log('Среднее время:', stats.avgHours, 'часов');
console.log('Общая стоимость:', stats.totalCost);
console.log('Средняя стоимость:', stats.avgCost);
```

#### Группировка по датам

```javascript
const grouped = await sdk.sessions.groupByDate(123);

// { '2024-08-05': [...], '2024-08-06': [...] }
for (const [date, sessions] of Object.entries(grouped)) {
  console.log(`${date}: ${sessions.length} сессий`);
}
```

### Работа с транзакциями

#### Получить транзакции гостя

```javascript
// Все транзакции
const result = await sdk.transactions.getByGuest(123);

console.log('Все транзакции:', result.data.length);
console.log('Пополнения:', result.deposits.length);
console.log('Расходы:', result.expenses.length);

// Только пополнения
const deposits = await sdk.transactions.getByGuest(123, {
  type: 'deposit',
  startDate: '2024-01-01'
});
```

#### Автоматическая пагинация

```javascript
// Загружает все страницы автоматически
const allTransactions = await sdk.transactions.getAllByGuest(123, {
  startDate: '2024-08-05',
  type: 'deposit'
});

console.log('Всего транзакций:', allTransactions.length);
```

#### Новые транзакции с определенной даты

```javascript
const newTxs = await sdk.transactions.getNewTransactions(123, '2024-08-05');

console.log('Новые депозиты:', newTxs.depositsCount);
console.log('Общая сумма:', newTxs.totalAmount, 'BYN');
console.log('Период:', newTxs.dateRange);
```

#### Подсчет сумм

```javascript
const totals = await sdk.transactions.getTotals(123, {
  startDate: '2024-01-01'
});

console.log('Пополнено:', totals.totalDeposits, 'BYN');
console.log('Потрачено:', totals.totalExpenses, 'BYN');
console.log('Баланс:', totals.balance, 'BYN');
console.log('Количество операций:', totals.totalCount);
```

#### Статистика за период

```javascript
const periodStats = await sdk.transactions.getPeriodStats(
  123,
  '2024-01-01',
  '2024-12-31'
);

console.log('Период:', periodStats.period);
console.log('Пополнения:', periodStats.deposits);
console.log('Расходы:', periodStats.expenses);
console.log('Баланс:', periodStats.balance);
```

### Работа с продуктами

#### Список продуктов

```javascript
const products = await sdk.products.list();

console.log('Продукты:', products.data);

// Найти продукт по ID
const product = await sdk.products.getById(456);
console.log('Продукт:', product.name, '-', product.price, 'BYN');
```

#### Расходы продуктов

```javascript
// Получить расходы
const expenses = await sdk.products.getExpenses({
  page: 1,
  page_limit: 50,
  date_from: '2024-01-01',
  date_to: '2024-12-31'
});

console.log('Расходы:', expenses.data.length);
console.log('Пагинация:', expenses.pagination);

// Все расходы (автопагинация)
const allExpenses = await sdk.products.getAllExpenses({
  date_from: '2024-01-01'
});
```

#### Расходы конкретного гостя

```javascript
const guestExpenses = await sdk.products.getExpensesByGuest(123, {
  startDate: '2024-01-01'
});

console.log('Покупок продуктов:', guestExpenses.length);

guestExpenses.forEach(expense => {
  console.log(`${expense.product_name}: ${expense.count} шт. на ${expense.sum} BYN`);
});
```

#### Статистика по продуктам

```javascript
const stats = await sdk.products.getStats({
  guest_id: 123,
  date_from: '2024-01-01'
});

console.log('Всего покупок:', stats.totalExpenses);
console.log('Общая сумма:', stats.totalAmount, 'BYN');
console.log('Уникальных продуктов:', stats.uniqueProducts);
console.log('Топ продуктов:', stats.topProducts);
```

### Полная статистика игрока

```javascript
// Получить всю статистику за один запрос
const stats = await sdk.getPlayerStats(123, {
  startDate: '2024-08-05'
});

console.log('Гость:', stats.guest);
console.log('Сессии:', stats.sessions);
console.log('Транзакции:', stats.transactions);
console.log('Продукты:', stats.products);
console.log('Рассчитано:', stats.calculatedAt);
```

### Поиск и статистика по телефону

```javascript
// Найти игрока по телефону и получить статистику
const playerStats = await sdk.findPlayerByPhone('+375 99 999-99-99', {
  startDate: '2024-01-01'
});

if (playerStats) {
  console.log('Имя:', playerStats.guest.fio);
  console.log('Часы:', playerStats.sessions.totalHours);
  console.log('Депозиты:', playerStats.transactions.totalDeposits, 'BYN');
} else {
  console.log('Игрок не найден');
}
```

## 🛠️ Утилиты

### Работа с телефонами

```javascript
const { utils } = require('./server/lib/langame-client');

// Нормализация
const normalized = utils.phone.normalizePhone('+375 99 999-99-99');
console.log(normalized); // "375999999999"

// Сравнение
const isSame = utils.phone.comparePhones('+375 99 999-99-99', '375999999999');
console.log(isSame); // true

// Форматирование
const formatted = utils.phone.formatPhone('375999999999');
console.log(formatted); // "+375 99 999-99-99"

const local = utils.phone.formatPhone('375999999999', 'local');
console.log(local); // "99 999-99-99"
```

### Фильтрация данных

```javascript
const { utils } = require('./server/lib/langame-client');

// Фильтр по дате
const filtered = utils.filters.filterByDate(
  transactions,
  '2024-08-05',
  'transactions'
);

// Фильтр по диапазону
const rangeFiltered = utils.filters.filterByDateRange(
  sessions,
  '2024-01-01',
  '2024-12-31',
  'sessions'
);

// Фильтр по типу транзакций
const deposits = utils.filters.filterByTransactionType(transactions, 'deposit');
const expenses = utils.filters.filterByTransactionType(transactions, 'expense');

// Группировка по датам
const grouped = utils.filters.groupByDate(transactions, 'transactions');
```

### Работа с кэшем

```javascript
// Очистить весь кэш
sdk.clearCache();

// Статистика кэша
const cacheStats = sdk.getCacheStats();
console.log('В кэше:', cacheStats.total, 'элементов');
console.log('Активных:', cacheStats.active);
console.log('Истекших:', cacheStats.expired);

// Очистить кэш конкретного ресурса
sdk.guests.clearCache();
sdk.sessions.clearCache(123); // Только для гостя 123
sdk.transactions.clearCache();
sdk.products.clearCache();

// Использовать собственный кэш
const { MemoryCache } = require('./server/lib/langame-client');
const myCache = new MemoryCache();

const sdk = new LangameSDK({
  baseURL: 'https://minsk.langame.ru',
  apiKey: 'your-api-key',
  cache: myCache
});
```

## ⚙️ Конфигурация

### Полная конфигурация

```javascript
const sdk = new LangameSDK({
  // Обязательные параметры
  baseURL: 'https://minsk.langame.ru',
  apiKey: 'your-api-key',
  
  // Опциональные параметры
  timeout: 15000, // Таймаут в мс (по умолчанию 15000)
  debug: true, // Включить отладочные логи (по умолчанию false)
  useCache: true, // Использовать кэширование (по умолчанию true)
  
  // Настройки TTL для кэша (в миллисекундах)
  cacheTTL: {
    guests: 30 * 60 * 1000, // 30 минут
    sessions: 10 * 60 * 1000, // 10 минут
    transactions: 15 * 60 * 1000, // 15 минут
    products: 30 * 60 * 1000 // 30 минут
  }
});

// Получить текущую конфигурацию (без API ключа)
const config = sdk.getConfig();
console.log('Конфигурация:', config);
```

### Отключение кэша

```javascript
// Глобально отключить кэш
const sdk = new LangameSDK({
  baseURL: 'https://minsk.langame.ru',
  apiKey: 'your-api-key',
  useCache: false
});

// Или использовать опции в методах
const guests = await sdk.guests.list({ page: 1, page_limit: 50 });
sdk.guests.clearCache(); // Очистить кэш после запроса
```

## 🚨 Обработка ошибок

```javascript
try {
  const guests = await sdk.guests.findByPhone('+375 99 999-99-99');
} catch (error) {
  if (error.code === 'AUTH_ERROR') {
    console.error('Ошибка авторизации:', error.message);
  } else if (error.code === 'TIMEOUT') {
    console.error('Таймаут запроса:', error.message);
  } else if (error.code === 'VALIDATION_ERROR') {
    console.error('Ошибка валидации:', error.message);
    console.error('Детали:', error.details);
  } else if (error.code === 'SERVER_ERROR') {
    console.error('Ошибка сервера:', error.status);
  } else {
    console.error('Неизвестная ошибка:', error.message);
  }
}
```

## 📋 Примеры использования

### Пример 1: Проверка активности игрока

```javascript
async function checkPlayerActivity(phone) {
  const stats = await sdk.findPlayerByPhone(phone, {
    startDate: '2024-01-01'
  });
  
  if (!stats) {
    console.log('Игрок не найден');
    return;
  }
  
  console.log(`Игрок: ${stats.guest.fio}`);
  console.log(`Сессий: ${stats.sessions.count}`);
  console.log(`Часов: ${stats.sessions.totalHours}`);
  console.log(`Потрачено: ${stats.transactions.totalDeposits} BYN`);
}

await checkPlayerActivity('+375 99 999-99-99');
```

### Пример 2: Анализ расходов за месяц

```javascript
async function analyzeMonthlyExpenses(guestId, year, month) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  
  const stats = await sdk.transactions.getPeriodStats(
    guestId,
    startDate.toISOString(),
    endDate.toISOString()
  );
  
  console.log(`Анализ за ${month}/${year}:`);
  console.log(`Пополнено: ${stats.deposits.total} BYN`);
  console.log(`Потрачено: ${stats.expenses.total} BYN`);
  console.log(`Средний чек: ${stats.deposits.avg} BYN`);
}

await analyzeMonthlyExpenses(123, 2024, 8);
```

### Пример 3: Топ игроков по времени

```javascript
async function getTopPlayersByHours(limit = 10) {
  const result = await sdk.guests.list({ page: 1, page_limit: 1000 });
  const guests = result.data;
  
  const sorted = guests
    .sort((a, b) => (b.current_count_hours || 0) - (a.current_count_hours || 0))
    .slice(0, limit);
  
  console.log(`Топ ${limit} игроков по времени:`);
  sorted.forEach((guest, i) => {
    console.log(`${i + 1}. ${guest.fio}: ${guest.current_count_hours} часов`);
  });
}

await getTopPlayersByHours(10);
```

## 📝 TypeScript поддержка

Библиотека имеет JSDoc типизацию для автокомплита в IDE:

```javascript
/** @type {import('./server/lib/langame-client')} */
const sdk = new LangameSDK({
  baseURL: 'https://minsk.langame.ru',
  apiKey: 'your-api-key'
});

// IDE покажет типы и автокомплит
const guests = await sdk.guests.findByPhone('+375 99 999-99-99');
```

## 📄 Лицензия

MIT

## 👥 Авторы

CyberRocket Team

## 🤝 Вклад в проект

Если вы хотите внести вклад в развитие библиотеки, пожалуйста:

1. Форкните репозиторий
2. Создайте ветку для фичи (`git checkout -b feature/amazing-feature`)
3. Закоммитьте изменения (`git commit -m 'Add some amazing feature'`)
4. Запушьте в ветку (`git push origin feature/amazing-feature`)
5. Откройте Pull Request

## 📞 Поддержка

По вопросам использования библиотеки обращайтесь к команде CyberRocket.

---

**Версия:** 1.0.0  
**Дата:** 2024

