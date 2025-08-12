<<<<<<< HEAD
# Руководство разработчика Social Image Editor

Это руководство для разработчиков, которые хотят внести свой вклад в развитие проекта Social Image Editor.

## Содержание

1. [Структура проекта](#структура-проекта)
2. [Локальная разработка](#локальная-разработка)
3. [Стиль кода](#стиль-кода)
4. [Коммиты](#коммиты)
5. [Pull Request](#pull-request)
6. [Тестирование](#тестирование)
7. [Сборка и развертывание](#сборка-и-развертывание)
8. [Архитектура приложения](#архитектура-приложения)

## Структура проекта

```
social-image-editor/
├── client/                 # React frontend
│   ├── public/            # Статические файлы
│   │   ├── index.html     # Главный HTML файл
│   │   └── manifest.json  # Манифест PWA
│   ├── src/               # Исходный код
│   │   ├── components/    # Компоненты React
│   │   │   ├── App.tsx    # Главный компонент
│   │   │   ├── InstallWizard.tsx  # Мастер установки
│   │   │   ├── ImageEditor.tsx    # Редактор изображений
│   │   │   └── LoadingSpinner.tsx # Индикатор загрузки
│   │   ├── hooks/         # Кастомные хуки
│   │   ├── services/      # Сервисы для работы с API
│   │   ├── utils/         # Утилиты
│   │   ├── styles/        # Стили CSS
│   │   ├── index.tsx      # Точка входа
│   │   └── index.css      # Глобальные стили
│   ├── package.json       # Зависимости клиентской части
│   └── tsconfig.json      # Конфигурация TypeScript
├── server/                # Node.js backend
│   ├── routes/            # Роуты API
│   │   ├── api.js        # Основные API роуты
│   │   └── install.js    # Роуты для установки
│   ├── middleware/       # Middleware
│   │   └── performance.js # Middleware оптимизации
│   ├── database/         # Модули работы с БД
│   │   ├── index.js      # Инициализация БД
│   │   └── init.sql      # SQL скрипты инициализации
│   ├── utils/            # Утилиты сервера
│   └── index.js          # Точка входа
├── uploads/              # Загруженные изображения
│   ├── original/         # Оригинальные изображения
│   ├── processed/        # Обработанные изображения
│   └── temp/             # Временные файлы
├── package.json          # Зависимости проекта
├── .env.example          # Пример файла конфигурации
├── README.md             # Основная документация
├── INSTALL.md            # Инструкция по установке
├── DEPLOYMENT.md         # Инструкция по развертыванию
└── CONTRIBUTING.md       # Руководство разработчика
```

## Локальная разработка

### Требования

- Node.js >= 16.0.0
- PostgreSQL >= 12.0
- Git

### Настройка окружения

1. Клонируйте репозиторий:
   ```bash
   git clone https://github.com/yourusername/social-image-editor.git
   cd social-image-editor
   ```

2. Установите зависимости:
   ```bash
   npm run install-deps
   ```

3. Настройте базу данных:
   - Убедитесь, что PostgreSQL запущен
   - Создайте базу данных:
     ```sql
     CREATE DATABASE social_image_editor_dev;
     CREATE USER social_image_editor_dev WITH PASSWORD 'password';
     GRANT ALL PRIVILEGES ON DATABASE social_image_editor_dev TO social_image_editor_dev;
     ```
   - Настройте переменные окружения:
     ```bash
     cp .env.example .env
     # Отредактируйте .env файл с вашими настройками
     ```

4. Запустите мастер установки:
   ```bash
   npm start
   ```
   - Откройте http://localhost:5000/install
   - Пройдите все шаги установки

### Запуск в режиме разработки

```bash
npm run dev
```

Эта команда запустит:
- Backend сервер на порту 5000
- React frontend на порту 3000

### Работа с ветками

1. Создайте новую ветку для своей задачи:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Внесите изменения и закоммитьте их:
   ```bash
   git add .
   git commit -m "Add your feature"
   ```

3. Отправьте ветку в репозиторий:
   ```bash
   git push origin feature/your-feature-name
   ```

## Стиль кода

### JavaScript/TypeScript

- Используйте ESLint и Prettier для форматирования кода
- Используйте camelCase для именования переменных и функций
- Используйте PascalCase для именования классов и компонентов
- Используйте UPPER_SNAKE_CASE для констант

```javascript
// Хорошо
const userName = 'John';
function getUserData() {
  return { name: userName };
}

class UserProfile {
  constructor() {
    this.MAX_LOGIN_ATTEMPTS = 3;
  }
}

// Плохо
const user_name = 'John';
function getuserdata() {
  return { name: user_name };
}
```

### React

- Используйте функциональные компоненты и хуки
- Используйте TypeScript для типизации пропсов и состояния
- Разделяйте компоненты на небольшие, переиспользуемые части
- Используйте мемоизацию для оптимизации производительности

```typescript
// Хорошо
interface UserProps {
  name: string;
  age: number;
}

const UserCard: React.FC<UserProps> = React.memo(({ name, age }) => {
  return (
    <div className="user-card">
      <h2>{name}</h2>
      <p>Age: {age}</p>
    </div>
  );
});

// Плохо
function UserCard(props) {
  return (
    <div className="user-card">
      <h2>{props.name}</h2>
      <p>Age: {props.age}</p>
    </div>
  );
}
```

### Node.js/Express

- Используйте async/await для асинхронных операций
- Обрабатывайте ошибки с помощью try/catch
- Используйте middleware для повторяющихся задач
- Разделяйте роуты по функциональности

```javascript
// Хорошо
router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Плохо
router.get('/users/:id', (req, res) => {
  User.findById(req.params.id, (err, user) => {
    if (err) {
      res.status(500).json({ error: 'Internal server error' });
    } else if (!user) {
      res.status(404).json({ error: 'User not found' });
    } else {
      res.json(user);
    }
  });
});
```

## Коммиты

### Формат коммитов

Используйте следующую структуру для коммитов:

```
<тип>: <описание>

[опциональное тело]

[опциональный футер]
```

### Типы коммитов

- `feat`: Новая функциональность
- `fix`: Исправление ошибки
- `docs`: Изменения в документации
- `style`: Изменения в форматировании кода
- `refactor`: Изменения в коде, не связанные с исправлением ошибок или добавлением функциональности
- `test`: Добавление или изменение тестов
- `chore`: Изменения в сборке, вспомогательных инструментах и т.д.

### Примеры

```
feat: add image filters

Add blur, sharpen and grayscale filters to the image editor.
Users can now apply these filters from the toolbar.

Closes #123
```

```
fix: correct image upload error

Fix the issue where images larger than 5MB were not uploaded.
The problem was in the file size validation logic.
```

## Pull Request

### Процесс создания Pull Request

1. Убедитесь, что ваш код соответствует стилю проекта
2. Напишите тесты для новой функциональности
3. Убедитесь, что все тесты проходят
4. Обновите документацию, если необходимо
5. Создайте Pull Request в GitHub

### Шаблон Pull Request

```markdown
## Описание
Краткое описание изменений.

## Тип изменений
- [ ] Bug fix (исправление ошибки)
- [ ] New feature (новая функциональность)
- [ ] Breaking change (изменения, ломающие обратную совместимость)
- [ ] Documentation (документация)

## Контекст
Почему эти изменения необходимы? Какую проблему они решают?

## Как протестировать
Инструкции по тестированию изменений.

## Скриншоты (если применимо)
Добавьте скриншоты, чтобы визуально показать изменения.

## Проверка
- [ ] Мой код соответствует стилю проекта
- [ ] Я написал тесты для новой функциональности
- [ ] Все тесты проходят
- [ ] Я обновил документацию
```

## Тестирование

### Тестирование компонентов React

Используйте React Testing Library и Jest для тестирования компонентов:

```typescript
import { render, screen } from '@testing-library/react';
import UserCard from './UserCard';

test('renders user card with name and age', () => {
  render(<UserCard name="John" age={30} />);
  
  expect(screen.getByText('John')).toBeInTheDocument();
  expect(screen.getByText('Age: 30')).toBeInTheDocument();
});
```

### Тестирование API

Используйте Supertest для тестирования API эндпоинтов:

```javascript
const request = require('supertest');
const app = require('../server/index');

describe('Image API', () => {
  test('should upload an image', async () => {
    const response = await request(app)
      .post('/api/upload')
      .attach('image', 'path/to/test-image.jpg');
    
    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
  });
});
```

### Запуск тестов

```bash
# Запуск всех тестов
npm test

# Запуск тестов с покрытием
npm run test:coverage

# Запуск тестов в режиме watch
npm run test:watch
```

## Сборка и развертывание

### Локальная сборка

```bash
# Сборка для production
npm run build

# Запуск в production режиме
npm start
```

### Развертывание на тестовом сервере

1. Соберите проект:
   ```bash
   npm run build
   ```

2. Загрузите файлы на сервер:
   ```bash
   rsync -avz --exclude 'node_modules' --exclude '.git' ./ user@server:/path/to/project/
   ```

3. Установите зависимости на сервере:
   ```bash
   ssh user@server 'cd /path/to/project && npm install --production'
   ```

4. Перезапустите приложение:
   ```bash
   ssh user@server 'cd /path/to/project && pm2 restart social-image-editor'
   ```

## Архитектура приложения

### Клиентская часть (React)

- **Компоненты**: Переиспользуемые части UI
- **Хуки**: Логика состояния и побочные эффекты
- **Сервисы**: Взаимодействие с API
- **Утилиты**: Вспомогательные функции

### Серверная часть (Node.js/Express)

- **Роуты**: Обработка HTTP запросов
- **Middleware**: Промежуточные обработчики
- **Модели**: Работа с базой данных
- **Контроллеры**: Бизнес-логика

### База данных (PostgreSQL)

- **Таблицы**: Хранение данных
- **Индексы**: Оптимизация запросов
- **Триггеры**: Автоматические действия

### Поток данных

1. Пользователь взаимодействует с UI (React компоненты)
2. Компоненты вызывают сервисы для взаимодействия с API
3. Сервисы отправляют HTTP запросы на сервер
4. Сервер обрабатывает запросы через роуты и middleware
5. Контроллеры выполняют бизнес-логику
6. Модели взаимодействуют с базой данных
7. Ответ возвращается обратно клиенту
8. Компоненты обновляются на основе полученных данных

---

=======
# Руководство разработчика Social Image Editor

Это руководство для разработчиков, которые хотят внести свой вклад в развитие проекта Social Image Editor.

## Содержание

1. [Структура проекта](#структура-проекта)
2. [Локальная разработка](#локальная-разработка)
3. [Стиль кода](#стиль-кода)
4. [Коммиты](#коммиты)
5. [Pull Request](#pull-request)
6. [Тестирование](#тестирование)
7. [Сборка и развертывание](#сборка-и-развертывание)
8. [Архитектура приложения](#архитектура-приложения)

## Структура проекта

```
social-image-editor/
├── client/                 # React frontend
│   ├── public/            # Статические файлы
│   │   ├── index.html     # Главный HTML файл
│   │   └── manifest.json  # Манифест PWA
│   ├── src/               # Исходный код
│   │   ├── components/    # Компоненты React
│   │   │   ├── App.tsx    # Главный компонент
│   │   │   ├── InstallWizard.tsx  # Мастер установки
│   │   │   ├── ImageEditor.tsx    # Редактор изображений
│   │   │   └── LoadingSpinner.tsx # Индикатор загрузки
│   │   ├── hooks/         # Кастомные хуки
│   │   ├── services/      # Сервисы для работы с API
│   │   ├── utils/         # Утилиты
│   │   ├── styles/        # Стили CSS
│   │   ├── index.tsx      # Точка входа
│   │   └── index.css      # Глобальные стили
│   ├── package.json       # Зависимости клиентской части
│   └── tsconfig.json      # Конфигурация TypeScript
├── server/                # Node.js backend
│   ├── routes/            # Роуты API
│   │   ├── api.js        # Основные API роуты
│   │   └── install.js    # Роуты для установки
│   ├── middleware/       # Middleware
│   │   └── performance.js # Middleware оптимизации
│   ├── database/         # Модули работы с БД
│   │   ├── index.js      # Инициализация БД
│   │   └── init.sql      # SQL скрипты инициализации
│   ├── utils/            # Утилиты сервера
│   └── index.js          # Точка входа
├── uploads/              # Загруженные изображения
│   ├── original/         # Оригинальные изображения
│   ├── processed/        # Обработанные изображения
│   └── temp/             # Временные файлы
├── package.json          # Зависимости проекта
├── .env.example          # Пример файла конфигурации
├── README.md             # Основная документация
├── INSTALL.md            # Инструкция по установке
├── DEPLOYMENT.md         # Инструкция по развертыванию
└── CONTRIBUTING.md       # Руководство разработчика
```

## Локальная разработка

### Требования

- Node.js >= 16.0.0
- PostgreSQL >= 12.0
- Git

### Настройка окружения

1. Клонируйте репозиторий:
   ```bash
   git clone https://github.com/yourusername/social-image-editor.git
   cd social-image-editor
   ```

2. Установите зависимости:
   ```bash
   npm run install-deps
   ```

3. Настройте базу данных:
   - Убедитесь, что PostgreSQL запущен
   - Создайте базу данных:
     ```sql
     CREATE DATABASE social_image_editor_dev;
     CREATE USER social_image_editor_dev WITH PASSWORD 'password';
     GRANT ALL PRIVILEGES ON DATABASE social_image_editor_dev TO social_image_editor_dev;
     ```
   - Настройте переменные окружения:
     ```bash
     cp .env.example .env
     # Отредактируйте .env файл с вашими настройками
     ```

4. Запустите мастер установки:
   ```bash
   npm start
   ```
   - Откройте http://localhost:5000/install
   - Пройдите все шаги установки

### Запуск в режиме разработки

```bash
npm run dev
```

Эта команда запустит:
- Backend сервер на порту 5000
- React frontend на порту 3000

### Работа с ветками

1. Создайте новую ветку для своей задачи:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Внесите изменения и закоммитьте их:
   ```bash
   git add .
   git commit -m "Add your feature"
   ```

3. Отправьте ветку в репозиторий:
   ```bash
   git push origin feature/your-feature-name
   ```

## Стиль кода

### JavaScript/TypeScript

- Используйте ESLint и Prettier для форматирования кода
- Используйте camelCase для именования переменных и функций
- Используйте PascalCase для именования классов и компонентов
- Используйте UPPER_SNAKE_CASE для констант

```javascript
// Хорошо
const userName = 'John';
function getUserData() {
  return { name: userName };
}

class UserProfile {
  constructor() {
    this.MAX_LOGIN_ATTEMPTS = 3;
  }
}

// Плохо
const user_name = 'John';
function getuserdata() {
  return { name: user_name };
}
```

### React

- Используйте функциональные компоненты и хуки
- Используйте TypeScript для типизации пропсов и состояния
- Разделяйте компоненты на небольшие, переиспользуемые части
- Используйте мемоизацию для оптимизации производительности

```typescript
// Хорошо
interface UserProps {
  name: string;
  age: number;
}

const UserCard: React.FC<UserProps> = React.memo(({ name, age }) => {
  return (
    <div className="user-card">
      <h2>{name}</h2>
      <p>Age: {age}</p>
    </div>
  );
});

// Плохо
function UserCard(props) {
  return (
    <div className="user-card">
      <h2>{props.name}</h2>
      <p>Age: {props.age}</p>
    </div>
  );
}
```

### Node.js/Express

- Используйте async/await для асинхронных операций
- Обрабатывайте ошибки с помощью try/catch
- Используйте middleware для повторяющихся задач
- Разделяйте роуты по функциональности

```javascript
// Хорошо
router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Плохо
router.get('/users/:id', (req, res) => {
  User.findById(req.params.id, (err, user) => {
    if (err) {
      res.status(500).json({ error: 'Internal server error' });
    } else if (!user) {
      res.status(404).json({ error: 'User not found' });
    } else {
      res.json(user);
    }
  });
});
```

## Коммиты

### Формат коммитов

Используйте следующую структуру для коммитов:

```
<тип>: <описание>

[опциональное тело]

[опциональный футер]
```

### Типы коммитов

- `feat`: Новая функциональность
- `fix`: Исправление ошибки
- `docs`: Изменения в документации
- `style`: Изменения в форматировании кода
- `refactor`: Изменения в коде, не связанные с исправлением ошибок или добавлением функциональности
- `test`: Добавление или изменение тестов
- `chore`: Изменения в сборке, вспомогательных инструментах и т.д.

### Примеры

```
feat: add image filters

Add blur, sharpen and grayscale filters to the image editor.
Users can now apply these filters from the toolbar.

Closes #123
```

```
fix: correct image upload error

Fix the issue where images larger than 5MB were not uploaded.
The problem was in the file size validation logic.
```

## Pull Request

### Процесс создания Pull Request

1. Убедитесь, что ваш код соответствует стилю проекта
2. Напишите тесты для новой функциональности
3. Убедитесь, что все тесты проходят
4. Обновите документацию, если необходимо
5. Создайте Pull Request в GitHub

### Шаблон Pull Request

```markdown
## Описание
Краткое описание изменений.

## Тип изменений
- [ ] Bug fix (исправление ошибки)
- [ ] New feature (новая функциональность)
- [ ] Breaking change (изменения, ломающие обратную совместимость)
- [ ] Documentation (документация)

## Контекст
Почему эти изменения необходимы? Какую проблему они решают?

## Как протестировать
Инструкции по тестированию изменений.

## Скриншоты (если применимо)
Добавьте скриншоты, чтобы визуально показать изменения.

## Проверка
- [ ] Мой код соответствует стилю проекта
- [ ] Я написал тесты для новой функциональности
- [ ] Все тесты проходят
- [ ] Я обновил документацию
```

## Тестирование

### Тестирование компонентов React

Используйте React Testing Library и Jest для тестирования компонентов:

```typescript
import { render, screen } from '@testing-library/react';
import UserCard from './UserCard';

test('renders user card with name and age', () => {
  render(<UserCard name="John" age={30} />);
  
  expect(screen.getByText('John')).toBeInTheDocument();
  expect(screen.getByText('Age: 30')).toBeInTheDocument();
});
```

### Тестирование API

Используйте Supertest для тестирования API эндпоинтов:

```javascript
const request = require('supertest');
const app = require('../server/index');

describe('Image API', () => {
  test('should upload an image', async () => {
    const response = await request(app)
      .post('/api/upload')
      .attach('image', 'path/to/test-image.jpg');
    
    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
  });
});
```

### Запуск тестов

```bash
# Запуск всех тестов
npm test

# Запуск тестов с покрытием
npm run test:coverage

# Запуск тестов в режиме watch
npm run test:watch
```

## Сборка и развертывание

### Локальная сборка

```bash
# Сборка для production
npm run build

# Запуск в production режиме
npm start
```

### Развертывание на тестовом сервере

1. Соберите проект:
   ```bash
   npm run build
   ```

2. Загрузите файлы на сервер:
   ```bash
   rsync -avz --exclude 'node_modules' --exclude '.git' ./ user@server:/path/to/project/
   ```

3. Установите зависимости на сервере:
   ```bash
   ssh user@server 'cd /path/to/project && npm install --production'
   ```

4. Перезапустите приложение:
   ```bash
   ssh user@server 'cd /path/to/project && pm2 restart social-image-editor'
   ```

## Архитектура приложения

### Клиентская часть (React)

- **Компоненты**: Переиспользуемые части UI
- **Хуки**: Логика состояния и побочные эффекты
- **Сервисы**: Взаимодействие с API
- **Утилиты**: Вспомогательные функции

### Серверная часть (Node.js/Express)

- **Роуты**: Обработка HTTP запросов
- **Middleware**: Промежуточные обработчики
- **Модели**: Работа с базой данных
- **Контроллеры**: Бизнес-логика

### База данных (PostgreSQL)

- **Таблицы**: Хранение данных
- **Индексы**: Оптимизация запросов
- **Триггеры**: Автоматические действия

### Поток данных

1. Пользователь взаимодействует с UI (React компоненты)
2. Компоненты вызывают сервисы для взаимодействия с API
3. Сервисы отправляют HTTP запросы на сервер
4. Сервер обрабатывает запросы через роуты и middleware
5. Контроллеры выполняют бизнес-логику
6. Модели взаимодействуют с базой данных
7. Ответ возвращается обратно клиенту
8. Компоненты обновляются на основе полученных данных

---

>>>>>>> 0d102cc92b1b81e8b9858ec72b7461dc8ac01056
Следуя этому руководству, вы сможете эффективно вносить свой вклад в развитие проекта Social Image Editor.