const axios = require('axios');

/**
 * LangameClient - Базовый HTTP клиент для работы с Langame API
 * 
 * @class
 * @example
 * const client = new LangameClient({
 *   baseURL: 'https://minsk.langame.ru',
 *   apiKey: 'your-api-key'
 * });
 */
class LangameClient {
  /**
   * @param {Object} config - Конфигурация клиента
   * @param {string} config.baseURL - Базовый URL (без /public_api)
   * @param {string} config.apiKey - API ключ для авторизации
   * @param {number} [config.timeout=15000] - Таймаут запросов в мс
   * @param {boolean} [config.debug=false] - Режим отладки
   */
  constructor(config) {
    if (!config.baseURL) {
      throw new Error('baseURL обязателен');
    }
    if (!config.apiKey) {
      throw new Error('apiKey обязателен');
    }

    // Нормализуем baseURL
    let baseURL = config.baseURL;
    if (baseURL.includes('/public_api')) {
      baseURL = baseURL.replace(/\/public_api$/, '');
    }
    baseURL = baseURL + '/public_api';

    this.config = {
      baseURL,
      apiKey: config.apiKey,
      timeout: config.timeout || 15000,
      debug: config.debug || false
    };

    // Создаем axios инстанс
    this.axios = axios.create({
      baseURL: this.config.baseURL,
      headers: {
        'X-API-Key': this.config.apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      timeout: this.config.timeout
    });

    // Добавляем interceptor для логирования
    if (this.config.debug) {
      this.axios.interceptors.request.use(
        (config) => {
          console.log(`🔧 [Langame] ${config.method.toUpperCase()} ${config.url}`, {
            params: config.params,
            data: config.data
          });
          return config;
        },
        (error) => {
          console.error('❌ [Langame] Request error:', error);
          return Promise.reject(error);
        }
      );

      this.axios.interceptors.response.use(
        (response) => {
          console.log(`✅ [Langame] ${response.status} ${response.config.url}`);
          return response;
        },
        (error) => {
          console.error(`❌ [Langame] ${error.response?.status || 'ERROR'} ${error.config?.url}`, {
            status: error.response?.status,
            data: error.response?.data,
            message: error.message
          });
          return Promise.reject(error);
        }
      );
    }
  }

  /**
   * Выполнить GET запрос
   * @param {string} path - Путь эндпоинта (например, '/guests/list')
   * @param {Object} [params] - Query параметры
   * @returns {Promise<Object>} - Ответ от API
   */
  async get(path, params = {}) {
    try {
      const response = await this.axios.get(path, { params });
      return response.data;
    } catch (error) {
      this._handleError(error);
    }
  }

  /**
   * Выполнить POST запрос
   * @param {string} path - Путь эндпоинта
   * @param {Object} [data] - Данные запроса
   * @returns {Promise<Object>} - Ответ от API
   */
  async post(path, data = {}) {
    try {
      const response = await this.axios.post(path, data);
      return response.data;
    } catch (error) {
      this._handleError(error);
    }
  }

  /**
   * Выполнить PUT запрос
   * @param {string} path - Путь эндпоинта
   * @param {Object} [data] - Данные запроса
   * @returns {Promise<Object>} - Ответ от API
   */
  async put(path, data = {}) {
    try {
      const response = await this.axios.put(path, data);
      return response.data;
    } catch (error) {
      this._handleError(error);
    }
  }

  /**
   * Выполнить DELETE запрос
   * @param {string} path - Путь эндпоинта
   * @param {Object} [params] - Query параметры
   * @returns {Promise<Object>} - Ответ от API
   */
  async delete(path, params = {}) {
    try {
      const response = await this.axios.delete(path, { params });
      return response.data;
    } catch (error) {
      this._handleError(error);
    }
  }

  /**
   * Обработка ошибок API
   * @private
   */
  _handleError(error) {
    const status = error.response?.status;
    const data = error.response?.data;
    const message = error.message;

    // Ошибка авторизации
    if (status === 403 || status === 401) {
      const authError = new Error(`Ошибка авторизации: ${data?.detail || 'Неверный API ключ'}`);
      authError.code = 'AUTH_ERROR';
      authError.status = status;
      throw authError;
    }

    // Ошибка таймаута
    if (error.code === 'ECONNABORTED') {
      const timeoutError = new Error(`Таймаут запроса: ${message}`);
      timeoutError.code = 'TIMEOUT';
      throw timeoutError;
    }

    // Ошибка валидации
    if (status === 400 || status === 422) {
      const validationError = new Error(`Ошибка валидации: ${data?.detail || message}`);
      validationError.code = 'VALIDATION_ERROR';
      validationError.status = status;
      validationError.details = data;
      throw validationError;
    }

    // Ошибка сервера
    if (status >= 500) {
      const serverError = new Error(`Ошибка сервера Langame: ${status}`);
      serverError.code = 'SERVER_ERROR';
      serverError.status = status;
      throw serverError;
    }

    // Прочие ошибки
    throw error;
  }

  /**
   * Получить текущую конфигурацию (без API ключа)
   * @returns {Object}
   */
  getConfig() {
    return {
      baseURL: this.config.baseURL,
      timeout: this.config.timeout,
      debug: this.config.debug
    };
  }
}

module.exports = LangameClient;

