/**
 * Middleware для оптимизации производительности сервера
 */

const compression = require('compression');
const helmet = require('helmet');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');

// Кэш для запросов к базе данных
const queryCache = new Map();
const CACHE_TTL = 60 * 1000; // 1 минута

/**
 * Middleware для сжатия ответов
 */
const compressionMiddleware = compression({
  level: 6,
  threshold: 1024, // Сжимать только ответы больше 1KB
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
});

/**
 * Middleware для установки заголовков безопасности
 */
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
});

/**
 * Middleware для ограничения частоты запросов
 */
const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // максимум 100 запросов за 15 минут
  message: {
    error: 'Слишком много запросов с вашего IP, попробуйте позже.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Middleware для кэширования статических файлов
 */
const staticCache = express.static('uploads', {
  maxAge: '1d',
  etag: true,
  lastModified: true,
  setHeaders: (res, path) => {
    if (path.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  },
});

/**
 * Middleware для кэширования ответов API
 */
const apiCache = (duration = 60) => {
  return (req, res, next) => {
    // Пропускаем кэширование для POST, PUT, DELETE запросов
    if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
      return next();
    }
    
    const key = req.originalUrl || req.url;
    const cachedResponse = queryCache.get(key);
    
    if (cachedResponse && Date.now() - cachedResponse.timestamp < duration * 1000) {
      return res.json(cachedResponse.data);
    }
    
    // Переопределяем метод res.json для кэширования ответов
    const originalJson = res.json;
    res.json = function (body) {
      queryCache.set(key, {
        data: body,
        timestamp: Date.now(),
      });
      return originalJson.call(this, body);
    };
    
    next();
  };
};

/**
 * Middleware для оптимизации запросов к базе данных
 */
const dbQueryOptimizer = (pool) => {
  return (req, res, next) => {
    // Добавляем метод для выполнения запросов с кэшированием
    req.dbQuery = async (query, params, useCache = true) => {
      const cacheKey = useCache ? `${query}:${JSON.stringify(params)}` : null;
      
      if (useCache && cacheKey && queryCache.has(cacheKey)) {
        const cached = queryCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
          return cached.data;
        }
      }
      
      const start = Date.now();
      const result = await pool.query(query, params);
      const duration = Date.now() - start;
      
      // Логируем медленные запросы
      if (duration > 500) {
        console.warn(`Медленный запрос (${duration}мс): ${query}`);
      }
      
      if (useCache && cacheKey) {
        queryCache.set(cacheKey, {
          data: result,
          timestamp: Date.now(),
        });
      }
      
      return result;
    };
    
    next();
  };
};

/**
 * Middleware для обработки ошибок
 */
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  
  // Отправляем ошибку в зависимости от окружения
  if (process.env.NODE_ENV === 'development') {
    res.status(500).json({
      error: err.message,
      stack: err.stack,
    });
  } else {
    res.status(500).json({
      error: 'Внутренняя ошибка сервера',
    });
  }
};

/**
 * Middleware для проверки размера загружаемых файлов
 */
const uploadSizeLimit = (maxSize = 10 * 1024 * 1024) => {
  return (req, res, next) => {
    if (req.headers['content-length']) {
      const contentLength = parseInt(req.headers['content-length'], 10);
      if (contentLength > maxSize) {
        return res.status(413).json({
          error: `Размер файла превышает допустимый лимит (${maxSize / (1024 * 1024)}MB)`,
        });
      }
    }
    next();
  };
};

/**
 * Middleware для оптимизации изображений
 */
const imageOptimizer = (req, res, next) => {
  // Проверяем, поддерживает ли клиент WebP
  const acceptsWebP = req.headers.accept && req.headers.accept.includes('image/webp');
  
  // Добавляем информацию о поддержке форматов в запрос
  req.imageOptimization = {
    supportsWebP: acceptsWebP,
    quality: 80, // Качество по умолчанию
  };
  
  next();
};

/**
 * Middleware для очистки кэша
 */
const cacheCleaner = () => {
  return (req, res, next) => {
    // Очищаем кэш после изменений
    const originalJson = res.json;
    res.json = function (body) {
      if (req.method === 'POST' || req.method === 'PUT' || req.method === 'DELETE') {
        queryCache.clear();
      }
      return originalJson.call(this, body);
    };
    next();
  };
};

/**
 * Middleware для мониторинга производительности
 */
const performanceMonitor = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
    
    // Логируем медленные запросы
    if (duration > 1000) {
      console.warn(`Медленный запрос (${duration}мс): ${req.method} ${req.originalUrl}`);
    }
  });
  
  next();
};

/**
 * Применение всех middleware оптимизации
 */
const applyOptimizationMiddleware = (app, pool) => {
  // Базовая оптимизация
  app.use(performanceMonitor);
  app.use(securityHeaders);
  app.use(compressionMiddleware);
  app.use(rateLimiter);
  app.use(staticCache);
  app.use(uploadSizeLimit());
  app.use(imageOptimizer);
  
  // Оптимизация для API
  app.use('/api', apiCache(60));
  app.use('/api', cacheCleaner());
  app.use('/api', dbQueryOptimizer(pool));
  
  // Обработка ошибок
  app.use(errorHandler);
};

module.exports = {
  compressionMiddleware,
  securityHeaders,
  rateLimiter,
  staticCache,
  apiCache,
  dbQueryOptimizer,
  errorHandler,
  uploadSizeLimit,
  imageOptimizer,
  cacheCleaner,
  performanceMonitor,
  applyOptimizationMiddleware,
};