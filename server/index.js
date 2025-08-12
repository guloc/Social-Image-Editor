const express = require('express');
const cors = require('cors');
const path = require('path');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
require('dotenv').config();

// Импорт модулей
const database = require('./database');

// Импорт роутеров и middleware
const installRouter = require('./routes/install');
const apiRouter = require('./routes/api');
const { applyOptimizationMiddleware } = require('./middleware/performance');

// Инициализация приложения
const app = express();
const PORT = process.env.PORT || 5000;

// Инициализация пула соединений с базой данных
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20, // Максимальное количество соединений
  idleTimeoutMillis: 30000, // Таймаут простоя
  connectionTimeoutMillis: 2000, // Таймаут соединения
});

// Базовая настройка
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Применение middleware оптимизации
applyOptimizationMiddleware(app, pool);

// Статические файлы
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Роуты
app.use('/api/install', installRouter);
app.use('/api', apiRouter);

// Проверка, установлено ли приложение
app.use((req, res, next) => {
  // Если приложение не установлено, перенаправляем на страницу установки
  if (!process.env.DB_CONFIGURED && req.path !== '/api/install/status') {
    return res.redirect('/install');
  }
  next();
});

// Обработка 404
app.use((req, res) => {
  res.status(404).json({ error: 'Страница не найдена' });
});

// Инициализация базы данных, если приложение настроено
if (process.env.DB_CONFIGURED === 'true') {
  database.init({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
  
  console.log('База данных инициализирована');
}

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
  console.log(`Окружение: ${process.env.NODE_ENV || 'development'}`);
});

// Обработка завершения работы
process.on('SIGINT', () => {
  console.log('Завершение работы сервера...');
  pool.end(() => {
    console.log('Соединения с базой данных закрыты');
    process.exit(0);
  });
});

module.exports = { app, pool };