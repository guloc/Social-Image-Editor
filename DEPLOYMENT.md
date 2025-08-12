<<<<<<< HEAD
# Инструкция по отправке проекта на GitHub

## Шаг 1: Создание репозитория на GitHub

1. Зайдите на сайт [GitHub](https://github.com)
2. Нажмите на кнопку "New repository" (Новый репозиторий)
3. Введите название репозитория (например, "social-image-editor")
4. Добавьте описание (например, "Редактор изображений с установщиком в стиле CMS")
5. Выберите видимость репозитория (Public или Private)
6. Нажмите "Create repository" (Создать репозиторий)

## Шаг 2: Подключение локального репозитория к GitHub

После создания репозитория на GitHub, скопируйте его URL. Затем выполните следующие команды в терминале:

```bash
# Перейдите в директорию проекта
cd "c:/Users/admin/Desktop/Нужно/Скрипты/Скрипты тесты/Social script"

# Подключите удаленный репозиторий (замените URL на свой)
git remote add origin https://github.com/ВАШ_ПОЛЬЗОВАТЕЛЬ/social-image-editor.git

# Отправьте код на GitHub
git push -u origin master
```

## Шаг 3: Альтернативный способ (через GitHub CLI)

Если у вас установлен GitHub CLI, вы можете выполнить:

```bash
# Перейдите в директорию проекта
cd "c:/Users/admin/Desktop/Нужно/Скрипты/Скрипты тесты/Social script"

# Создайте репозиторий на GitHub и отправьте код
gh repo create social-image-editor --public --source=. --remote=origin --push
```

## Шаг 4: Проверка

После выполнения команд вы сможете увидеть ваш проект на странице созданного репозитория на GitHub.

## Примечание

Если у вас возникнут проблемы с аутентификацией, вам может потребоваться создать персональный токен доступа (Personal Access Token) на GitHub и использовать его вместо пароля.
=======
# Инструкция по развертыванию Social Image Editor

Это руководство по развертыванию приложения Social Image Editor в production окружении.

## Содержание

1. [Подготовка сервера](#подготовка-сервера)
2. [Базовое развертывание](#базовое-развертывание)
3. [Развертывание с PM2](#развертывание-с-pm2)
4. [Развертывание с Docker](#развертывание-с-docker)
5. [Настройка Nginx в качестве обратного прокси](#настройка-nginx-в-качестве-обратного-прокси)
6. [Настройка SSL](#настройка-ssl)
7. [Мониторинг и логирование](#мониторинг-и-логирование)
8. [Резервное копирование](#резервное-копирование)
9. [Обновление приложения](#обновление-приложения)

## Подготовка сервера

### Системные требования

- Linux (Ubuntu 20.04+ или CentOS 8+)
- Минимум 2GB оперативной памяти (рекомендуется 4GB+)
- Минимум 2 ядра CPU (рекомендуется 4+)
- 20GB свободного места на диске

### Установка необходимого ПО

#### Ubuntu/Debian

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Node.js 16.x
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# Установка PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Установка Nginx
sudo apt install nginx -y

# Установка PM2
sudo npm install -g pm2

# Установка Git
sudo apt install git -y
```

#### CentOS/RHEL

```bash
# Обновление системы
sudo yum update -y

# Установка Node.js 16.x
curl -fsSL https://rpm.nodesource.com/setup_16.x | sudo bash -
sudo yum install -y nodejs

# Установка PostgreSQL
sudo yum install postgresql-server postgresql-contrib -y
sudo postgresql-setup initdb
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Установка Nginx
sudo yum install nginx -y

# Установка PM2
sudo npm install -g pm2

# Установка Git
sudo yum install git -y
```

### Настройка PostgreSQL

```bash
# Переключение на пользователя postgres
sudo -u postgres psql

# Создание базы данных и пользователя
CREATE DATABASE social_image_editor;
CREATE USER social_image_editor_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE social_image_editor TO social_image_editor_user;
\q

# Редактирование pg_hba.conf для разрешения подключений
sudo nano /etc/postgresql/12/main/pg_hba.conf
# Добавить строку: host social_image_editor social_image_editor_user 127.0.0.1/32 md5

# Перезапуск PostgreSQL
sudo systemctl restart postgresql
```

## Базовое развертывание

1. Клонируйте репозиторий:
   ```bash
   git clone https://github.com/yourusername/social-image-editor.git
   cd social-image-editor
   ```

2. Установите зависимости:
   ```bash
   npm run install-deps
   ```

3. Создайте файл конфигурации:
   ```bash
   cp .env.example .env
   nano .env
   ```

4. Отредактируйте файл `.env`:
   ```
   NODE_ENV=production
   PORT=5000
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=social_image_editor
   DB_USER=social_image_editor_user
   DB_PASSWORD=your_secure_password
   DB_CONFIGURED=true
   ```

5. Соберите проект:
   ```bash
   npm run build
   ```

6. Запустите приложение:
   ```bash
   npm start
   ```

## Развертывание с PM2

1. Создайте файл конфигурации PM2:
   ```bash
   nano ecosystem.config.js
   ```

2. Добавьте следующее содержимое:
   ```javascript
   module.exports = {
     apps: [{
       name: 'social-image-editor',
       script: 'server/index.js',
       instances: 'max',
       exec_mode: 'cluster',
       env: {
         NODE_ENV: 'production',
         PORT: 5000
       },
       error_file: './logs/err.log',
       out_file: './logs/out.log',
       log_file: './logs/combined.log',
       time: true
     }]
   };
   ```

3. Создайте директорию для логов:
   ```bash
   mkdir -p logs
   ```

4. Запустите приложение с PM2:
   ```bash
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

5. Проверьте статус:
   ```bash
   pm2 status
   pm2 logs social-image-editor
   ```

## Развертывание с Docker

1. Создайте Dockerfile:
   ```bash
   nano Dockerfile
   ```

2. Добавьте следующее содержимое:
   ```dockerfile
   FROM node:16-alpine
   
   WORKDIR /app
   
   # Копирование файлов package
   COPY package*.json ./
   
   # Установка зависимостей
   RUN npm ci --only=production
   
   # Копирование исходного кода
   COPY . .
   
   # Сборка клиента
   RUN npm run build
   
   # Создание директорий для загрузок
   RUN mkdir -p uploads/original uploads/processed uploads/temp
   
   # Экспорт порта
   EXPOSE 5000
   
   # Запуск приложения
   CMD ["npm", "start"]
   ```

3. Создайте .dockerignore:
   ```
   node_modules
   npm-debug.log
   .env
   .git
   .gitignore
   README.md
   .vscode
   uploads/*
   logs
   ```

4. Соберите образ:
   ```bash
   docker build -t social-image-editor .
   ```

5. Запустите контейнер:
   ```bash
   docker run -d \
     --name social-image-editor \
     -p 5000:5000 \
     -v $(pwd)/uploads:/app/uploads \
     --env-file .env \
     social-image-editor
   ```

6. Для использования Docker Compose, создайте docker-compose.yml:
   ```yaml
   version: '3.8'
   
   services:
     app:
       build: .
       ports:
         - "5000:5000"
       environment:
         - NODE_ENV=production
         - DB_HOST=postgres
         - DB_PORT=5432
         - DB_NAME=social_image_editor
         - DB_USER=social_image_editor_user
         - DB_PASSWORD=your_secure_password
         - DB_CONFIGURED=true
       volumes:
         - ./uploads:/app/uploads
       depends_on:
         - postgres
   
     postgres:
       image: postgres:12-alpine
       environment:
         - POSTGRES_DB=social_image_editor
         - POSTGRES_USER=social_image_editor_user
         - POSTGRES_PASSWORD=your_secure_password
       volumes:
         - postgres_data:/var/lib/postgresql/data
       ports:
         - "5432:5432"
   
   volumes:
     postgres_data:
   ```

7. Запустите с Docker Compose:
   ```bash
   docker-compose up -d
   ```

## Настройка Nginx в качестве обратного прокси

1. Создайте файл конфигурации Nginx:
   ```bash
   sudo nano /etc/nginx/sites-available/social-image-editor
   ```

2. Добавьте следующее содержимое:
   ```nginx
   server {
       listen 80;
       server_name your-domain.com www.your-domain.com;
       
       location / {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
       
       # Обслуживание статических файлов
       location /uploads/ {
           alias /path/to/your/project/uploads/;
           expires 30d;
           add_header Cache-Control "public, immutable";
       }
       
       # Ограничение размера загружаемых файлов
       client_max_body_size 10M;
   }
   ```

3. Активируйте конфигурацию:
   ```bash
   sudo ln -s /etc/nginx/sites-available/social-image-editor /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

## Настройка SSL

1. Установите Certbot:
   ```bash
   # Ubuntu/Debian
   sudo apt install certbot python3-certbot-nginx -y
   
   # CentOS/RHEL
   sudo yum install certbot python3-certbot-nginx -y
   ```

2. Получите SSL сертификат:
   ```bash
   sudo certbot --nginx -d your-domain.com -d www.your-domain.com
   ```

3. Проверьте автоматическое обновление:
   ```bash
   sudo certbot renew --dry-run
   ```

## Мониторинг и логирование

### Настройка логирования с PM2

1. Установите модуль для ротации логов:
   ```bash
   pm2 install pm2-logrotate
   ```

2. Настройте ротацию логов:
   ```bash
   pm2 set pm2-logrotate:max_size 10M
   pm2 set pm2-logrotate:retain 30
   pm2 set pm2-logrotate:compress true
   ```

### Мониторинг с PM2

1. Установите мониторинг:
   ```bash
   pm2 monitor
   ```

2. Проверьте статус процессов:
   ```bash
   pm2 status
   pm2 monit
   ```

### Мониторинг системных ресурсов

```bash
# Установка htop
sudo apt install htop -y  # Ubuntu/Debian
sudo yum install htop -y  # CentOS/RHEL

# Запуск htop
htop
```

## Резервное копирование

### Резервное копирование базы данных

1. Создайте скрипт для резервного копирования:
   ```bash
   nano backup-db.sh
   ```

2. Добавьте следующее содержимое:
   ```bash
   #!/bin/bash
   
   DATE=$(date +%Y%m%d_%H%M%S)
   BACKUP_DIR="/path/to/backups"
   DB_NAME="social_image_editor"
   DB_USER="social_image_editor_user"
   
   # Создание директории для бэкапов, если она не существует
   mkdir -p $BACKUP_DIR
   
   # Создание бэкапа
   pg_dump -h localhost -U $DB_USER -d $DB_NAME > $BACKUP_DIR/db_backup_$DATE.sql
   
   # Сжатие бэкапа
   gzip $BACKUP_DIR/db_backup_$DATE.sql
   
   # Удаление бэкапов старше 30 дней
   find $BACKUP_DIR -name "db_backup_*.sql.gz" -type f -mtime +30 -delete
   
   echo "Резервная копия создана: $BACKUP_DIR/db_backup_$DATE.sql.gz"
   ```

3. Сделайте скрипт исполняемым:
   ```bash
   chmod +x backup-db.sh
   ```

4. Настройте автоматическое выполнение через cron:
   ```bash
   crontab -e
   ```
   
   Добавьте строку для ежедневного резервного копирования в 2:00 ночи:
   ```
   0 2 * * * /path/to/backup-db.sh
   ```

### Резервное копирование файлов

1. Создайте скрипт для резервного копирования файлов:
   ```bash
   nano backup-files.sh
   ```

2. Добавьте следующее содержимое:
   ```bash
   #!/bin/bash
   
   DATE=$(date +%Y%m%d_%H%M%S)
   BACKUP_DIR="/path/to/backups"
   PROJECT_DIR="/path/to/project"
   
   # Создание директории для бэкапов, если она не существует
   mkdir -p $BACKUP_DIR
   
   # Создание бэкапа файлов
   tar -czf $BACKUP_DIR/files_backup_$DATE.tar.gz -C $PROJECT_DIR uploads/
   
   # Удаление бэкапов старше 30 дней
   find $BACKUP_DIR -name "files_backup_*.tar.gz" -type f -mtime +30 -delete
   
   echo "Резервная копия файлов создана: $BACKUP_DIR/files_backup_$DATE.tar.gz"
   ```

3. Сделайте скрипт исполняемым:
   ```bash
   chmod +x backup-files.sh
   ```

4. Настройте автоматическое выполнение через cron:
   ```bash
   crontab -e
   ```
   
   Добавьте строку для еженедельного резервного копирования в 3:00 ночи:
   ```
   0 3 * * 0 /path/to/backup-files.sh
   ```

## Обновление приложения

1. Создайте скрипт для обновления:
   ```bash
   nano update.sh
   ```

2. Добавьте следующее содержимое:
   ```bash
   #!/bin/bash
   
   echo "Начало обновления Social Image Editor..."
   
   # Переход в директорию проекта
   cd /path/to/project
   
   # Остановка приложения
   pm2 stop social-image-editor
   
   # Сохранение текущей версии (опционально)
   git stash
   
   # Получение последней версии
   git pull origin main
   
   # Установка зависимостей
   npm run install-deps
   
   # Сборка проекта
   npm run build
   
   # Перезапуск приложения
   pm2 restart social-image-editor
   
   echo "Обновление завершено!"
   ```

3. Сделайте скрипт исполняемым:
   ```bash
   chmod +x update.sh
   ```

4. Запустите обновление:
   ```bash
   ./update.sh
   ```

---

Следуя этой инструкции, вы сможете развернуть Social Image Editor в production окружении с высокой производительностью и надежностью.
>>>>>>> 0d102cc92b1b81e8b9858ec72b7461dc8ac01056
