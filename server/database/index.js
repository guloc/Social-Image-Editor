const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

class Database {
  constructor() {
    this.pool = null;
  }

  // Инициализация пула соединений
  init(config) {
    this.pool = new Pool({
      host: config.host,
      port: config.port || 5432,
      database: config.database,
      user: config.user,
      password: config.password,
    });
    
    return this.pool;
  }

  // Проверка соединения
  async testConnection() {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT NOW()');
      client.release();
      return { success: true, message: 'Соединение с базой данных установлено успешно' };
    } catch (error) {
      return { success: false, message: `Ошибка соединения: ${error.message}` };
    }
  }

  // Выполнение SQL файла
  async executeSqlFile(filePath) {
    try {
      const sql = fs.readFileSync(filePath, 'utf8');
      await this.pool.query(sql);
      return { success: true, message: 'SQL файл выполнен успешно' };
    } catch (error) {
      return { success: false, message: `Ошибка выполнения SQL файла: ${error.message}` };
    }
  }

  // Инициализация базы данных
  async initDatabase() {
    try {
      const initSqlPath = path.join(__dirname, 'init.sql');
      return await this.executeSqlFile(initSqlPath);
    } catch (error) {
      return { success: false, message: `Ошибка инициализации базы данных: ${error.message}` };
    }
  }

  // Получение настроек
  async getSettings() {
    try {
      const query = 'SELECT * FROM settings';
      const result = await this.pool.query(query);
      
      const settings = {};
      result.rows.forEach(row => {
        settings[row.key] = row.value;
      });
      
      return { success: true, settings };
    } catch (error) {
      return { success: false, message: `Ошибка получения настроек: ${error.message}` };
    }
  }

  // Обновление настройки
  async updateSetting(key, value) {
    try {
      const query = `
        INSERT INTO settings (key, value) 
        VALUES ($1, $2) 
        ON CONFLICT (key) 
        DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP
      `;
      
      await this.pool.query(query, [key, value]);
      return { success: true, message: 'Настройка обновлена успешно' };
    } catch (error) {
      return { success: false, message: `Ошибка обновления настройки: ${error.message}` };
    }
  }

  // Добавление изображения
  async addImage(imageData) {
    try {
      const query = `
        INSERT INTO images (filename, original_name, file_path, file_size, mime_type, width, height)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `;
      
      const values = [
        imageData.filename,
        imageData.originalName,
        imageData.filePath,
        imageData.size,
        imageData.mimeType,
        imageData.width,
        imageData.height
      ];
      
      const result = await this.pool.query(query, values);
      return { success: true, id: result.rows[0].id };
    } catch (error) {
      return { success: false, message: `Ошибка добавления изображения: ${error.message}` };
    }
  }

  // Получение изображения
  async getImage(id) {
    try {
      const query = 'SELECT * FROM images WHERE id = $1';
      const result = await this.pool.query(query, [id]);
      
      if (result.rows.length === 0) {
        return { success: false, message: 'Изображение не найдено' };
      }
      
      return { success: true, image: result.rows[0] };
    } catch (error) {
      return { success: false, message: `Ошибка получения изображения: ${error.message}` };
    }
  }

  // Получение списка изображений
  async getImages(limit = 20, offset = 0) {
    try {
      const query = 'SELECT * FROM images ORDER BY created_at DESC LIMIT $1 OFFSET $2';
      const result = await this.pool.query(query, [limit, offset]);
      
      return { success: true, images: result.rows };
    } catch (error) {
      return { success: false, message: `Ошибка получения списка изображений: ${error.message}` };
    }
  }

  // Удаление изображения
  async deleteImage(id) {
    try {
      // Сначала получаем информацию об изображении для удаления файла
      const imageResult = await this.getImage(id);
      if (!imageResult.success) {
        return imageResult;
      }
      
      // Удаляем запись из базы данных
      const query = 'DELETE FROM images WHERE id = $1';
      await this.pool.query(query, [id]);
      
      return { success: true, image: imageResult.image };
    } catch (error) {
      return { success: false, message: `Ошибка удаления изображения: ${error.message}` };
    }
  }

  // Добавление записи в историю редактирования
  async addHistoryRecord(imageId, action, parameters) {
    try {
      const query = `
        INSERT INTO image_history (image_id, action, parameters)
        VALUES ($1, $2, $3)
      `;
      
      await this.pool.query(query, [imageId, action, JSON.stringify(parameters)]);
      return { success: true, message: 'Запись в историю добавлена успешно' };
    } catch (error) {
      return { success: false, message: `Ошибка добавления записи в историю: ${error.message}` };
    }
  }

  // Получение истории редактирования изображения
  async getImageHistory(imageId) {
    try {
      const query = 'SELECT * FROM image_history WHERE image_id = $1 ORDER BY created_at DESC';
      const result = await this.pool.query(query, [imageId]);
      
      return { success: true, history: result.rows };
    } catch (error) {
      return { success: false, message: `Ошибка получения истории редактирования: ${error.message}` };
    }
  }

  // Закрытие пула соединений
  async close() {
    if (this.pool) {
      await this.pool.end();
    }
  }
}

module.exports = new Database();