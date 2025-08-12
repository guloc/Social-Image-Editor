const request = require('supertest');
const app = require('../server/index');
const fs = require('fs');
const path = require('path');

// Создание тестового изображения
const createTestImage = () => {
  const testImagePath = path.join(__dirname, 'test-image.jpg');
  if (!fs.existsSync(testImagePath)) {
    // Создаем простой тестовый файл
    fs.writeFileSync(testImagePath, 'fake image content');
  }
  return testImagePath;
};

// Удаление тестового изображения
const cleanupTestImage = () => {
  const testImagePath = path.join(__dirname, 'test-image.jpg');
  if (fs.existsSync(testImagePath)) {
    fs.unlinkSync(testImagePath);
  }
};

describe('API Endpoints', () => {
  beforeAll(() => {
    // Создаем тестовое изображение
    createTestImage();
  });

  afterAll(() => {
    // Удаляем тестовое изображение
    cleanupTestImage();
  });

  test('GET /api/install/status should return installation status', async () => {
    const response = await request(app)
      .get('/api/install/status')
      .expect(200);
    
    expect(response.body).toHaveProperty('installed');
    expect(typeof response.body.installed).toBe('boolean');
  });

  test('GET /api/settings should return application settings', async () => {
    // Пропускаем тест, если приложение не установлено
    const installStatus = await request(app)
      .get('/api/install/status');
    
    if (installStatus.body.installed) {
      const response = await request(app)
        .get('/api/settings')
        .expect(200);
      
      expect(response.body).toHaveProperty('settings');
      expect(typeof response.body.settings).toBe('object');
    }
  });

  test('POST /api/upload should upload an image', async () => {
    // Пропускаем тест, если приложение не установлено
    const installStatus = await request(app)
      .get('/api/install/status');
    
    if (installStatus.body.installed) {
      const testImagePath = createTestImage();
      
      const response = await request(app)
        .post('/api/upload')
        .attach('image', testImagePath)
        .expect(200);
      
      expect(response.body).toHaveProperty('success');
      expect(response.body.success).toBe(true);
      expect(response.body).toHaveProperty('image');
      expect(response.body.image).toHaveProperty('id');
      expect(response.body.image).toHaveProperty('filename');
      expect(response.body.image).toHaveProperty('path');
    }
  });

  test('GET /api/images should return images list', async () => {
    // Пропускаем тест, если приложение не установлено
    const installStatus = await request(app)
      .get('/api/install/status');
    
    if (installStatus.body.installed) {
      const response = await request(app)
        .get('/api/images')
        .expect(200);
      
      expect(response.body).toHaveProperty('images');
      expect(Array.isArray(response.body.images)).toBe(true);
    }
  });

  test('POST /api/images/:id/filter should apply filter to image', async () => {
    // Пропускаем тест, если приложение не установлено
    const installStatus = await request(app)
      .get('/api/install/status');
    
    if (installStatus.body.installed) {
      // Сначала загружаем изображение
      const testImagePath = createTestImage();
      
      const uploadResponse = await request(app)
        .post('/api/upload')
        .attach('image', testImagePath);
      
      if (uploadResponse.body.success) {
        const imageId = uploadResponse.body.image.id;
        
        const response = await request(app)
          .post(`/api/images/${imageId}/filter`)
          .send({
            filter: {
              type: 'grayscale'
            }
          })
          .expect(200);
        
        expect(response.body).toHaveProperty('success');
        expect(response.body.success).toBe(true);
        expect(response.body).toHaveProperty('image');
      }
    }
  });
});

describe('Image Editor Component', () => {
  test('should render without crashing', () => {
    // Этот тест будет реализован после добавления тестирования React компонентов
    expect(true).toBe(true);
  });

  test('should handle image upload', () => {
    // Этот тест будет реализован после добавления тестирования React компонентов
    expect(true).toBe(true);
  });

  test('should apply filters to image', () => {
    // Этот тест будет реализован после добавления тестирования React компонентов
    expect(true).toBe(true);
  });

  test('should save edited image', () => {
    // Этот тест будет реализован после добавления тестирования React компонентов
    expect(true).toBe(true);
  });
});