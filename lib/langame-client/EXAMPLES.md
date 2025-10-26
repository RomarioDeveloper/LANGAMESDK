# Примеры использования Langame Client SDK

Коллекция практических примеров использования библиотеки.

## 📋 Содержание

- [Базовая настройка](#базовая-настройка)
- [Работа с гостями](#работа-с-гостями)
- [Работа с сессиями](#работа-с-сессиями)
- [Работа с транзакциями](#работа-с-транзакциями)
- [Работа с продуктами](#работа-с-продуктами)
- [Интеграция с Express](#интеграция-с-express)
- [Фоновые задачи](#фоновые-задачи)

## Базовая настройка

### Простая инициализация

```javascript
const LangameSDK = require('./server/lib/langame-client');

const sdk = new LangameSDK({
  baseURL: process.env.LANGAME_BASE_URL,
  apiKey: process.env.LANGAME_API_KEY,
  debug: process.env.NODE_ENV === 'development'
});

// Проверка подключения
(async () => {
  const isConnected = await sdk.testConnection();
  if (isConnected) {
    console.log('✅ Подключение к Langame API успешно');
  } else {
    console.error('❌ Не удалось подключиться к Langame API');
  }
})();
```

### Настройка для разных клубов

```javascript
class LangameManager {
  constructor() {
    this.clubs = new Map();
  }
  
  addClub(clubId, config) {
    const sdk = new LangameSDK(config);
    this.clubs.set(clubId, sdk);
  }
  
  getClub(clubId) {
    return this.clubs.get(clubId);
  }
}

const manager = new LangameManager();

// Добавляем клубы
manager.addClub('minsk', {
  baseURL: 'https://minsk.langame.ru',
  apiKey: 'minsk-api-key'
});

manager.addClub('moscow', {
  baseURL: 'https://moscow.langame.ru',
  apiKey: 'moscow-api-key'
});

// Используем
const minskSdk = manager.getClub('minsk');
const guests = await minskSdk.guests.list();
```

## Работа с гостями

### Регистрация и поиск игрока

```javascript
async function findOrCreateGuest(phone, fio = null) {
  // Ищем существующего гостя
  const guests = await sdk.guests.findByPhone(phone);
  
  if (guests.length > 0) {
    console.log('Гость найден:', guests[0].fio);
    return guests[0];
  }
  
  console.log('Гость не найден. Необходимо создать в системе Langame.');
  return null;
}

// Использование
const guest = await findOrCreateGuest('+375 99 999-99-99');
```

### Синхронизация данных игрока

```javascript
async function syncPlayerData(playerId, langameGuestId) {
  try {
    // Получаем полную статистику из Langame
    const stats = await sdk.getPlayerStats(langameGuestId, {
      startDate: '2024-01-01'
    });
    
    // Обновляем в своей БД
    await Player.update(
      {
        totalHours: stats.sessions.totalHours,
        totalSpent: stats.transactions.totalDeposits,
        totalScore: calculateScore(stats)
      },
      { where: { id: playerId } }
    );
    
    console.log(`✅ Данные игрока ${playerId} синхронизированы`);
    return stats;
  } catch (error) {
    console.error(`❌ Ошибка синхронизации игрока ${playerId}:`, error);
    throw error;
  }
}

function calculateScore(stats) {
  // Ваша логика подсчета очков
  return Math.floor(
    stats.sessions.totalHours * 10 +
    stats.transactions.depositsCount * 5
  );
}
```

### Массовый импорт игроков

```javascript
async function importAllGuests() {
  const allGuests = [];
  let page = 1;
  let hasMore = true;
  
  console.log('Начинаем импорт гостей...');
  
  while (hasMore) {
    const result = await sdk.guests.list({
      page,
      page_limit: 100
    });
    
    const guests = result.data || [];
    allGuests.push(...guests);
    
    console.log(`Загружено ${allGuests.length} гостей...`);
    
    if (guests.length < 100) {
      hasMore = false;
    } else {
      page++;
    }
  }
  
  console.log(`✅ Импорт завершен. Всего гостей: ${allGuests.length}`);
  
  // Сохраняем в БД
  for (const guest of allGuests) {
    await saveGuestToDatabase(guest);
  }
  
  return allGuests;
}

async function saveGuestToDatabase(guest) {
  // Ваша логика сохранения
  console.log(`Сохраняем ${guest.fio}...`);
}
```

## Работа с сессиями

### Отчет по игровому времени

```javascript
async function generateSessionReport(guestId, startDate, endDate) {
  const stats = await sdk.sessions.getStats(guestId, {
    startDate,
    endDate
  });
  
  const grouped = await sdk.sessions.groupByDate(guestId, {
    startDate,
    endDate
  });
  
  const report = {
    period: { from: startDate, to: endDate },
    summary: {
      totalSessions: stats.count,
      totalHours: stats.totalHours,
      avgSessionDuration: stats.avgHours,
      totalCost: stats.totalCost
    },
    byDate: {}
  };
  
  // Заполняем данные по датам
  for (const [date, sessions] of Object.entries(grouped)) {
    const dayHours = sessions.reduce((sum, s) => {
      const start = new Date(s.date_start);
      const stop = new Date(s.date_stop);
      return sum + (stop - start) / (1000 * 60 * 60);
    }, 0);
    
    report.byDate[date] = {
      sessions: sessions.length,
      hours: Math.round(dayHours * 100) / 100
    };
  }
  
  return report;
}

// Использование
const report = await generateSessionReport(123, '2024-08-01', '2024-08-31');
console.log('Отчет по сессиям:', JSON.stringify(report, null, 2));
```

### Отслеживание активных сессий

```javascript
async function getActiveSessions(guestIds) {
  const now = new Date();
  const activeSessions = [];
  
  for (const guestId of guestIds) {
    const sessions = await sdk.sessions.list(guestId, {
      page: 1,
      page_limit: 10
    });
    
    // Проверяем последнюю сессию
    if (sessions.data.length > 0) {
      const lastSession = sessions.data[0];
      const stopTime = new Date(lastSession.date_stop);
      
      // Если сессия закончилась менее 5 минут назад - считаем активной
      if (now - stopTime < 5 * 60 * 1000) {
        activeSessions.push({
          guestId,
          session: lastSession
        });
      }
    }
  }
  
  return activeSessions;
}
```

## Работа с транзакциями

### Отслеживание новых пополнений

```javascript
async function trackNewDeposits(guestId, lastCheckDate) {
  const newTxs = await sdk.transactions.getNewTransactions(
    guestId,
    lastCheckDate
  );
  
  if (newTxs.depositsCount > 0) {
    console.log(`🎉 Новые пополнения для гостя ${guestId}:`);
    console.log(`Количество: ${newTxs.depositsCount}`);
    console.log(`Сумма: ${newTxs.totalAmount} BYN`);
    
    // Обработка каждого пополнения
    for (const deposit of newTxs.deposits) {
      await processDeposit(guestId, deposit);
    }
  }
  
  return newTxs;
}

async function processDeposit(guestId, deposit) {
  const amount = deposit.balance;
  
  console.log(`Обрабатываем пополнение ${amount} BYN`);
  
  // Начисляем билеты (например, 1 билет за каждые 20 BYN)
  const tickets = Math.floor(amount / 20);
  
  if (tickets > 0) {
    // await grantTickets(guestId, tickets);
    console.log(`Начислено ${tickets} билетов`);
  }
}
```

### Финансовый отчет

```javascript
async function generateFinancialReport(guestIds, startDate, endDate) {
  const report = {
    period: { from: startDate, to: endDate },
    players: [],
    totals: {
      deposits: 0,
      expenses: 0,
      balance: 0
    }
  };
  
  for (const guestId of guestIds) {
    const stats = await sdk.transactions.getPeriodStats(
      guestId,
      startDate,
      endDate
    );
    
    const guest = await sdk.guests.getById(guestId);
    
    report.players.push({
      guestId,
      name: guest?.fio || 'Unknown',
      deposits: stats.deposits.total,
      expenses: stats.expenses.total,
      balance: stats.balance,
      transactionsCount: stats.totalTransactions
    });
    
    report.totals.deposits += stats.deposits.total;
    report.totals.expenses += stats.expenses.total;
    report.totals.balance += stats.balance;
  }
  
  // Сортируем по сумме пополнений
  report.players.sort((a, b) => b.deposits - a.deposits);
  
  return report;
}
```

### Автоматическая синхронизация транзакций

```javascript
class TransactionSyncService {
  constructor(sdk) {
    this.sdk = sdk;
    this.lastSync = new Map();
  }
  
  async syncPlayerTransactions(playerId, langameGuestId) {
    const lastSyncDate = this.lastSync.get(playerId) || '2024-01-01';
    
    try {
      const newTxs = await this.sdk.transactions.getNewTransactions(
        langameGuestId,
        lastSyncDate
      );
      
      // Сохраняем в локальную БД
      for (const tx of newTxs.transactions) {
        await this.saveTransaction(playerId, tx);
      }
      
      // Обновляем время последней синхронизации
      this.lastSync.set(playerId, new Date().toISOString());
      
      console.log(`✅ Синхронизировано ${newTxs.transactions.length} транзакций`);
      
      return newTxs;
    } catch (error) {
      console.error(`❌ Ошибка синхронизации транзакций:`, error);
      throw error;
    }
  }
  
  async saveTransaction(playerId, transaction) {
    // Логика сохранения в вашу БД
    console.log(`Сохраняем транзакцию для игрока ${playerId}`);
  }
}

// Использование
const syncService = new TransactionSyncService(sdk);
await syncService.syncPlayerTransactions(1, 123);
```

## Работа с продуктами

### Инвентарь игрока

```javascript
async function getPlayerInventory(guestId, startDate = null) {
  const expenses = await sdk.products.getExpensesByGuest(guestId, {
    startDate: startDate || '2024-01-01'
  });
  
  // Группируем по продуктам
  const inventory = {};
  
  expenses.forEach(expense => {
    const productId = expense.product_id;
    
    if (!inventory[productId]) {
      inventory[productId] = {
        product_id: productId,
        product_name: expense.product_name,
        totalCount: 0,
        totalSum: 0,
        purchases: []
      };
    }
    
    inventory[productId].totalCount += parseInt(expense.count) || 0;
    inventory[productId].totalSum += parseFloat(expense.sum) || 0;
    inventory[productId].purchases.push({
      date: expense.date,
      count: expense.count,
      sum: expense.sum
    });
  });
  
  return Object.values(inventory);
}

// Использование
const inventory = await getPlayerInventory(123);
console.log('Инвентарь игрока:', inventory);
```

### Популярные продукты

```javascript
async function getPopularProducts(dateFrom, dateTo, limit = 10) {
  const allExpenses = await sdk.products.getAllExpenses({
    date_from: dateFrom,
    date_to: dateTo
  });
  
  const productStats = {};
  
  allExpenses.forEach(expense => {
    const productId = expense.product_id;
    
    if (!productStats[productId]) {
      productStats[productId] = {
        product_id: productId,
        product_name: expense.product_name,
        totalCount: 0,
        totalSum: 0,
        uniqueBuyers: new Set()
      };
    }
    
    productStats[productId].totalCount += parseInt(expense.count) || 0;
    productStats[productId].totalSum += parseFloat(expense.sum) || 0;
    productStats[productId].uniqueBuyers.add(expense.real_guest_id);
  });
  
  // Конвертируем Set в число
  const products = Object.values(productStats).map(p => ({
    ...p,
    uniqueBuyers: p.uniqueBuyers.size
  }));
  
  // Сортируем по количеству продаж
  products.sort((a, b) => b.totalCount - a.totalCount);
  
  return products.slice(0, limit);
}

// Использование
const popular = await getPopularProducts('2024-08-01', '2024-08-31', 5);
console.log('Топ 5 продуктов:', popular);
```

## Интеграция с Express

### REST API эндпоинты

```javascript
const express = require('express');
const LangameSDK = require('./server/lib/langame-client');

const app = express();
const sdk = new LangameSDK({
  baseURL: process.env.LANGAME_BASE_URL,
  apiKey: process.env.LANGAME_API_KEY
});

// Middleware для обработки ошибок
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Поиск гостя по телефону
app.get('/api/guests/search', asyncHandler(async (req, res) => {
  const { phone } = req.query;
  
  if (!phone) {
    return res.status(400).json({ error: 'Phone is required' });
  }
  
  const guests = await sdk.guests.findByPhone(phone);
  res.json({ guests });
}));

// Статистика игрока
app.get('/api/players/:guestId/stats', asyncHandler(async (req, res) => {
  const { guestId } = req.params;
  const { startDate } = req.query;
  
  const stats = await sdk.getPlayerStats(parseInt(guestId), {
    startDate: startDate || '2024-01-01'
  });
  
  res.json(stats);
}));

// Транзакции игрока
app.get('/api/players/:guestId/transactions', asyncHandler(async (req, res) => {
  const { guestId } = req.params;
  const { type, startDate, endDate } = req.query;
  
  const result = await sdk.transactions.getByGuest(parseInt(guestId), {
    type: type || 'all',
    startDate,
    endDate
  });
  
  res.json(result);
}));

// Обработчик ошибок
app.use((error, req, res, next) => {
  console.error('API Error:', error);
  
  if (error.code === 'AUTH_ERROR') {
    return res.status(401).json({ error: 'Langame API authorization failed' });
  }
  
  if (error.code === 'TIMEOUT') {
    return res.status(504).json({ error: 'Langame API timeout' });
  }
  
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

## Фоновые задачи

### Регулярная синхронизация

```javascript
const cron = require('node-cron');

class LangameSyncJob {
  constructor(sdk) {
    this.sdk = sdk;
  }
  
  // Запускаем каждые 15 минут
  startSync() {
    cron.schedule('*/15 * * * *', async () => {
      console.log('🔄 Запуск синхронизации...');
      await this.syncAllPlayers();
    });
  }
  
  async syncAllPlayers() {
    try {
      // Получаем всех игроков из своей БД
      const players = await Player.findAll();
      
      for (const player of players) {
        if (player.langameGuestId) {
          await this.syncPlayer(player);
        }
      }
      
      console.log('✅ Синхронизация завершена');
    } catch (error) {
      console.error('❌ Ошибка синхронизации:', error);
    }
  }
  
  async syncPlayer(player) {
    try {
      const stats = await this.sdk.getPlayerStats(player.langameGuestId, {
        startDate: '2024-01-01'
      });
      
      await player.update({
        totalHours: stats.sessions.totalHours,
        totalSpent: stats.transactions.totalDeposits,
        lastSync: new Date()
      });
      
      console.log(`✅ Синхронизирован игрок ${player.id}`);
    } catch (error) {
      console.error(`❌ Ошибка синхронизации игрока ${player.id}:`, error);
    }
  }
}

// Запуск
const syncJob = new LangameSyncJob(sdk);
syncJob.startSync();
```

---

Больше примеров будут добавлены в будущих версиях!

