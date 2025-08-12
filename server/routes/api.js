const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const sharp = require('sharp');
const database = require('../database');

// Инициализация пула соединений с базой данных
const pool = database.init({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Настройка хранилища для загруженных файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/original');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// Фильтр для проверки типа файла
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Недопустимый тип файла'), false);
  }
};

// Настройка загрузчика
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: fileFilter
});

// Загрузка изображения
router.post('/upload', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Файл не загружен' });
    }

    // Получение метаданных изображения
    const metadata = await sharp(req.file.path).metadata();
    
    // Сохранение информации в базу данных
    const imageData = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      filePath: req.file.path,
      size: req.file.size,
      mimeType: req.file.mimetype,
      width: metadata.width,
      height: metadata.height
    };
    
    const result = await database.addImage(imageData);
    if (!result.success) {
      throw new Error(result.message);
    }
    
    const imageId = result.id;
    
    res.json({
      success: true,
      image: {
        id: imageId,
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: `/uploads/original/${req.file.filename}`,
        size: req.file.size,
        mimeType: req.file.mimetype,
        width: metadata.width,
        height: metadata.height
      }
    });
  } catch (error) {
    console.error('Ошибка загрузки изображения:', error);
    res.status(500).json({ error: 'Ошибка загрузки изображения' });
  }
});

// Получение списка изображений
router.get('/images', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;
    
    const result = await database.getImages(limit, offset);
    if (!result.success) {
      throw new Error(result.message);
    }
    
    const images = result.images.map(image => ({
      ...image,
      path: `/uploads/original/${image.filename}`
    }));
    
    res.json({ images });
  } catch (error) {
    console.error('Ошибка получения списка изображений:', error);
    res.status(500).json({ error: 'Ошибка получения списка изображений' });
  }
});

// Получение информации об изображении
router.get('/images/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await database.getImage(id);
    
    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }
    
    const image = {
      ...result.image,
      path: `/uploads/original/${result.image.filename}`
    };
    
    res.json({ image });
  } catch (error) {
    console.error('Ошибка получения информации об изображении:', error);
    res.status(500).json({ error: 'Ошибка получения информации об изображении' });
  }
});

// Применение фильтров к изображению
router.post('/images/:id/filter', async (req, res) => {
  try {
    const { id } = req.params;
    const { filter } = req.body;
    
    // Получение информации об изображении
    const imageQuery = 'SELECT * FROM images WHERE id = $1';
    const imageResult = await pool.query(imageQuery, [id]);
    
    if (imageResult.rows.length === 0) {
      return res.status(404).json({ error: 'Изображение не найдено' });
    }
    
    const image = imageResult.rows[0];
    const inputPath = path.join(__dirname, '../../uploads/original', image.filename);
    const processedDir = path.join(__dirname, '../../uploads/processed');
    
    if (!fs.existsSync(processedDir)) {
      fs.mkdirSync(processedDir, { recursive: true });
    }
    
    const outputFilename = `filtered_${uuidv4()}${path.extname(image.filename)}`;
    const outputPath = path.join(processedDir, outputFilename);
    
    // Применение фильтров с помощью Sharp
    let sharpInstance = sharp(inputPath);
    
    switch (filter.type) {
      case 'grayscale':
        sharpInstance = sharpInstance.grayscale();
        break;
      case 'sepia':
        sharpInstance = sharpInstance.tint({ r: 255, g: 240, b: 196 });
        break;
      case 'blur':
        sharpInstance = sharpInstance.blur(filter.value || 3);
        break;
      case 'sharpen':
        sharpInstance = sharpInstance.sharpen();
        break;
      case 'brightness':
        sharpInstance = sharpInstance.modulate({ brightness: filter.value || 1.2 });
        break;
      case 'contrast':
        sharpInstance = sharpInstance.linear(filter.value || 1.2, 0);
        break;
      case 'resize':
        sharpInstance = sharpInstance.resize(
          filter.width || null,
          filter.height || null,
          { fit: filter.fit || 'cover' }
        );
        break;
      case 'crop':
        sharpInstance = sharpInstance.extract({
          left: filter.left || 0,
          top: filter.top || 0,
          width: filter.width || 100,
          height: filter.height || 100
        });
        break;
      case 'rotate':
        sharpInstance = sharpInstance.rotate(filter.angle || 90);
        break;
      case 'flip':
        sharpInstance = sharpInstance.flip();
        break;
      case 'flop':
        sharpInstance = sharpInstance.flop();
        break;
      default:
        break;
    }
    
    // Сохранение обработанного изображения
    await sharpInstance.toFile(outputPath);
    
    // Получение метаданных обработанного изображения
    const metadata = await sharp(outputPath).metadata();
    
    // Сохранение информации об обработанном изображении в базу данных
    const processedQuery = `
      INSERT INTO images (filename, original_name, file_path, file_size, mime_type, width, height)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `;
    
    const stats = fs.statSync(outputPath);
    const processedValues = [
      outputFilename,
      `processed_${image.original_name}`,
      outputPath,
      stats.size,
      image.mime_type,
      metadata.width,
      metadata.height
    ];
    
    const processedResult = await pool.query(processedQuery, processedValues);
    const processedImageId = processedResult.rows[0].id;
    
    res.json({
      success: true,
      image: {
        id: processedImageId,
        filename: outputFilename,
        originalName: `processed_${image.original_name}`,
        path: `/uploads/processed/${outputFilename}`,
        size: stats.size,
        mimeType: image.mime_type,
        width: metadata.width,
        height: metadata.height
      }
    });
  } catch (error) {
    console.error('Ошибка применения фильтра:', error);
    res.status(500).json({ error: 'Ошибка применения фильтра' });
  }
});

// Удаление изображения
router.delete('/images/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Получение информации об изображении
    const query = 'SELECT * FROM images WHERE id = $1';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Изображение не найдено' });
    }
    
    const image = result.rows[0];
    
    // Удаление файла
    if (fs.existsSync(image.file_path)) {
      fs.unlinkSync(image.file_path);
    }
    
    // Удаление записи из базы данных
    const deleteQuery = 'DELETE FROM images WHERE id = $1';
    await pool.query(deleteQuery, [id]);
    
    res.json({ success: true, message: 'Изображение удалено' });
  } catch (error) {
    console.error('Ошибка удаления изображения:', error);
    res.status(500).json({ error: 'Ошибка удаления изображения' });
  }
});

// Сохранение отредактированного изображения
router.post('/save', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Файл не загружен' });
    }

    const { originalImageId } = req.body;
    
    // Получение метаданных изображения
    const metadata = await sharp(req.file.path).metadata();
    
    // Сохранение информации в базу данных
    const imageData = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      filePath: req.file.path,
      size: req.file.size,
      mimeType: req.file.mimetype,
      width: metadata.width,
      height: metadata.height
    };
    
    const result = await database.addImage(imageData);
    if (!result.success) {
      throw new Error(result.message);
    }
    
    const imageId = result.id;
    
    // Если указан ID оригинального изображения, добавляем запись в историю
    if (originalImageId) {
      await database.addHistoryRecord(
        originalImageId,
        'edit',
        { editedImageId: imageId, timestamp: new Date().toISOString() }
      );
    }
    
    res.json({
      success: true,
      image: {
        id: imageId,
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: `/uploads/original/${req.file.filename}`,
        size: req.file.size,
        mimeType: req.file.mimetype,
        width: metadata.width,
        height: metadata.height
      }
    });
  } catch (error) {
    console.error('Ошибка сохранения изображения:', error);
    res.status(500).json({ error: 'Ошибка сохранения изображения' });
  }
});

// Получение истории редактирования изображения
router.get('/images/:id/history', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await database.getImageHistory(id);
    
    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }
    
    res.json({ history: result.history });
  } catch (error) {
    console.error('Ошибка получения истории редактирования:', error);
    res.status(500).json({ error: 'Ошибка получения истории редактирования' });
  }
});

// Получение настроек приложения
router.get('/settings', async (req, res) => {
  try {
    const result = await database.getSettings();
    
    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }
    
    res.json({ settings: result.settings });
  } catch (error) {
    console.error('Ошибка получения настроек:', error);
    res.status(500).json({ error: 'Ошибка получения настроек' });
  }
});

module.exports = router;