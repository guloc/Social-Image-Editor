const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const os = require('os');
const database = require('../database');

// Проверка системных требований
router.get('/system-requirements', (req, res) => {
  const requirements = {
    nodeVersion: process.version,
    platform: os.platform(),
    arch: os.arch(),
    totalMemory: Math.round(os.totalmem() / (1024 * 1024 * 1024)) + ' GB',
    freeMemory: Math.round(os.freemem() / (1024 * 1024 * 1024)) + ' GB',
    cpus: os.cpus().length,
    nodeSupported: parseFloat(process.version.slice(1)) >= 16.0,
    memorySupported: os.totalmem() >= 2 * 1024 * 1024 * 1024, // 2GB
    diskSpace: {
      total: 'Не определено',
      free: 'Не определено'
    }
  };

  res.json(requirements);
});

// Проверка соединения с базой данных
router.post('/test-db-connection', async (req, res) => {
  const { host, port, database, user, password } = req.body;
  
  try {
    const config = {
      host,
      port: parseInt(port) || 5432,
      database,
      user,
      password
    };
    
    const pool = new Pool(config);
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();
    await pool.end();
    
    res.json({ success: true, message: 'Соединение с базой данных установлено успешно' });
  } catch (error) {
    res.status(400).json({ success: false, message: `Ошибка соединения: ${error.message}` });
  }
});

// Создание таблиц в базе данных
router.post('/setup-database', async (req, res) => {
  const { host, port, database, user, password } = req.body;
  
  try {
    const config = {
      host,
      port: parseInt(port) || 5432,
      database,
      user,
      password
    };
    
    // Инициализируем временное соединение с базой данных
    const tempPool = new Pool(config);
    
    // Выполняем SQL файл инициализации
    const initSqlPath = path.join(__dirname, '../database/init.sql');
    const sql = fs.readFileSync(initSqlPath, 'utf8');
    
    await tempPool.query(sql);
    await tempPool.end();
    
    res.json({ success: true, message: 'База данных настроена успешно' });
  } catch (error) {
    res.status(400).json({ success: false, message: `Ошибка настройки базы данных: ${error.message}` });
  }
});

// Создание файла конфигурации
router.post('/create-config', (req, res) => {
  const { host, port, database, user, password } = req.body;
  
  const configContent = `# Конфигурация базы данных
DB_HOST=${host}
DB_PORT=${port}
DB_NAME=${database}
DB_USER=${user}
DB_PASSWORD=${password}

# Конфигурация приложения
PORT=5000
NODE_ENV=production
DB_CONFIGURED=true
`;
  
  const configPath = path.join(__dirname, '../../.env');
  
  try {
    fs.writeFileSync(configPath, configContent);
    res.json({ success: true, message: 'Файл конфигурации создан успешно' });
  } catch (error) {
    res.status(400).json({ success: false, message: `Ошибка создания файла конфигурации: ${error.message}` });
  }
});

// Проверка статуса установки
router.get('/status', (req, res) => {
  const isConfigured = process.env.DB_CONFIGURED === 'true';
  res.json({ installed: isConfigured });
});

// Создание необходимых директорий
router.post('/create-directories', (req, res) => {
  const directories = [
    path.join(__dirname, '../../uploads'),
    path.join(__dirname, '../../uploads/original'),
    path.join(__dirname, '../../uploads/processed'),
    path.join(__dirname, '../../uploads/temp')
  ];
  
  try {
    directories.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
    
    res.json({ success: true, message: 'Директории созданы успешно' });
  } catch (error) {
    res.status(400).json({ success: false, message: `Ошибка создания директорий: ${error.message}` });
  }
});

module.exports = router;