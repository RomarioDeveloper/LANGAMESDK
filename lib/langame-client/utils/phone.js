/**
 * Утилиты для работы с номерами телефонов
 */

/**
 * Нормализовать номер телефона для поиска в Langame
 * Убирает знак + и пробелы
 * 
 * @param {string} phone - Номер телефона
 * @returns {string} - Нормализованный номер (например: "375999999999")
 * 
 * @example
 * normalizePhone('+375 99 999-99-99') // "375999999999"
 * normalizePhone('375999999999') // "375999999999"
 */
function normalizePhone(phone) {
  if (!phone) return phone;
  
  // Убираем знак +, пробелы, дефисы, скобки
  return phone
    .replace(/^\+/, '')
    .replace(/[\s\-\(\)]/g, '')
    .trim();
}

/**
 * Сравнить два номера телефона (нормализованное сравнение)
 * 
 * @param {string} phone1 - Первый номер
 * @param {string} phone2 - Второй номер
 * @returns {boolean} - True если номера совпадают
 * 
 * @example
 * comparePhones('+375 99 999-99-99', '375999999999') // true
 */
function comparePhones(phone1, phone2) {
  return normalizePhone(phone1) === normalizePhone(phone2);
}

/**
 * Форматировать номер телефона для отображения
 * 
 * @param {string} phone - Номер телефона
 * @param {string} [format='international'] - Формат ('international', 'local')
 * @returns {string} - Отформатированный номер
 * 
 * @example
 * formatPhone('375999999999') // "+375 99 999-99-99"
 * formatPhone('375999999999', 'local') // "99 999-99-99"
 */
function formatPhone(phone, format = 'international') {
  if (!phone) return phone;
  
  const normalized = normalizePhone(phone);
  
  // Белорусский формат: +375 XX XXX-XX-XX
  if (normalized.startsWith('375') && normalized.length === 12) {
    const countryCode = normalized.slice(0, 3);
    const operatorCode = normalized.slice(3, 5);
    const part1 = normalized.slice(5, 8);
    const part2 = normalized.slice(8, 10);
    const part3 = normalized.slice(10, 12);
    
    if (format === 'local') {
      return `${operatorCode} ${part1}-${part2}-${part3}`;
    }
    return `+${countryCode} ${operatorCode} ${part1}-${part2}-${part3}`;
  }
  
  // Российский формат: +7 XXX XXX-XX-XX
  if (normalized.startsWith('7') && normalized.length === 11) {
    const countryCode = normalized.slice(0, 1);
    const operatorCode = normalized.slice(1, 4);
    const part1 = normalized.slice(4, 7);
    const part2 = normalized.slice(7, 9);
    const part3 = normalized.slice(9, 11);
    
    if (format === 'local') {
      return `${operatorCode} ${part1}-${part2}-${part3}`;
    }
    return `+${countryCode} ${operatorCode} ${part1}-${part2}-${part3}`;
  }
  
  // Для остальных случаев просто добавляем +
  return format === 'international' ? `+${normalized}` : normalized;
}

module.exports = {
  normalizePhone,
  comparePhones,
  formatPhone
};

