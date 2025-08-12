import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import axios from 'axios';
import ImageEditor from '../client/src/components/ImageEditor';
import InstallWizard from '../client/src/components/InstallWizard';

// Мокаем axios
jest.mock('axios');
const mockedAxios = axios;

// Мокаем fabric
jest.mock('fabric', () => ({
  Canvas: jest.fn().mockImplementation(() => ({
    width: 800,
    height: 600,
    clear: jest.fn(),
    add: jest.fn(),
    renderAll: jest.fn(),
    getObjects: jest.fn().mockReturnValue([]),
    on: jest.fn(),
    off: jest.fn(),
    dispose: jest.fn(),
    setActiveObject: jest.fn(),
    remove: jest.fn(),
  })),
  Image: {
    fromURL: jest.fn().mockImplementation((url, callback) => {
      // Моковое изображение
      callback({
        width: 100,
        height: 100,
        scale: jest.fn().mockReturnThis(),
        center: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        filters: [],
        applyFilters: jest.fn(),
      });
    }),
  },
  IText: jest.fn().mockImplementation(() => ({
    set: jest.fn().mockReturnThis(),
  })),
  ImageFilters: {
    Brightness: jest.fn(),
    Contrast: jest.fn(),
    Saturation: jest.fn(),
  },
}));

describe('InstallWizard Component', () => {
  beforeEach(() => {
    mockedAxios.get.mockClear();
    mockedAxios.post.mockClear();
  });

  test('renders installation wizard', () => {
    const onInstallationComplete = jest.fn();
    render(<InstallWizard onInstallationComplete={onInstallationComplete} />);
    
    expect(screen.getByText('Мастер установки')).toBeInTheDocument();
    expect(screen.getByText('Добро пожаловать в Social Image Editor')).toBeInTheDocument();
  });

  test('checks system requirements on mount', async () => {
    const onInstallationComplete = jest.fn();
    mockedAxios.get.mockResolvedValue({
      data: {
        nodeVersion: 'v16.0.0',
        platform: 'linux',
        arch: 'x64',
        totalMemory: '8 GB',
        freeMemory: '4 GB',
        cpus: 4,
        nodeSupported: true,
        memorySupported: true,
      }
    });
    
    render(<InstallWizard onInstallationComplete={onInstallationComplete} />);
    
    await waitFor(() => {
      expect(mockedAxios.get).toHaveBeenCalledWith('/api/install/system-requirements');
    });
  });

  test('tests database connection', async () => {
    const onInstallationComplete = jest.fn();
    mockedAxios.post.mockResolvedValue({
      data: {
        success: true,
        message: 'Соединение с базой данных установлено успешно'
      }
    });
    
    render(<InstallWizard onInstallationComplete={onInstallationComplete} />);
    
    // Заполняем форму подключения к базе данных
    fireEvent.change(screen.getByLabelText(/Хост/i), { target: { value: 'localhost' } });
    fireEvent.change(screen.getByLabelText(/Порт/i), { target: { value: '5432' } });
    fireEvent.change(screen.getByLabelText(/Имя базы данных/i), { target: { value: 'testdb' } });
    fireEvent.change(screen.getByLabelText(/Пользователь/i), { target: { value: 'testuser' } });
    fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'testpass' } });
    
    // Нажимаем кнопку тестирования соединения
    fireEvent.click(screen.getByText(/Проверить соединение/i));
    
    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith('/api/install/test-db-connection', {
        host: 'localhost',
        port: '5432',
        database: 'testdb',
        user: 'testuser',
        password: 'testpass'
      });
    });
  });

  test('completes installation', async () => {
    const onInstallationComplete = jest.fn();
    mockedAxios.post.mockResolvedValue({
      data: {
        success: true,
        message: 'Операция выполнена успешно'
      }
    });
    
    render(<InstallWizard onInstallationComplete={onInstallationComplete} />);
    
    // Заполняем форму подключения к базе данных
    fireEvent.change(screen.getByLabelText(/Хост/i), { target: { value: 'localhost' } });
    fireEvent.change(screen.getByLabelText(/Порт/i), { target: { value: '5432' } });
    fireEvent.change(screen.getByLabelText(/Имя базы данных/i), { target: { value: 'testdb' } });
    fireEvent.change(screen.getByLabelText(/Пользователь/i), { target: { value: 'testuser' } });
    fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'testpass' } });
    
    // Нажимаем кнопку завершения установки
    fireEvent.click(screen.getByText(/Завершить установку/i));
    
    await waitFor(() => {
      expect(onInstallationComplete).toHaveBeenCalled();
    });
  });
});

describe('ImageEditor Component', () => {
  beforeEach(() => {
    mockedAxios.get.mockClear();
    mockedAxios.post.mockClear();
  });

  test('renders image editor', () => {
    const onImageSave = jest.fn();
    render(<ImageEditor onImageSave={onImageSave} />);
    
    expect(screen.getByText('Загрузить изображение')).toBeInTheDocument();
    expect(screen.getByText('Сохранить')).toBeInTheDocument();
    expect(screen.getByText('Сбросить')).toBeInTheDocument();
  });

  test('handles image upload', async () => {
    const onImageSave = jest.fn();
    mockedAxios.post.mockResolvedValue({
      data: {
        success: true,
        image: {
          id: 1,
          filename: 'test-image.jpg',
          path: '/uploads/original/test-image.jpg',
          width: 800,
          height: 600
        }
      }
    });
    
    render(<ImageEditor onImageSave={onImageSave} />);
    
    // Создаем тестовый файл
    const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
    const input = screen.getByLabelText(/Загрузить изображение/i).nextSibling;
    
    // Симулируем выбор файла
    Object.defineProperty(input, 'files', {
      value: [file]
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith('/api/upload', expect.any(FormData), {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
    });
  });

  test('saves edited image', async () => {
    const onImageSave = jest.fn();
    mockedAxios.post.mockResolvedValue({
      data: {
        success: true,
        image: {
          id: 2,
          filename: 'edited-image.png',
          path: '/uploads/original/edited-image.png',
          width: 800,
          height: 600
        }
      }
    });
    
    render(<ImageEditor onImageSave={onImageSave} />);
    
    // Нажимаем кнопку сохранения
    fireEvent.click(screen.getByText('Сохранить'));
    
    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith('/api/save', expect.any(FormData), {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
    });
  });

  test('adds text to canvas', () => {
    const onImageSave = jest.fn();
    render(<ImageEditor onImageSave={onImageSave} />);
    
    // Нажимаем кнопку добавления текста
    fireEvent.click(screen.getByText('Добавить текст'));
    
    // Проверяем, что был вызван метод добавления текста
    expect(require('fabric').IText).toHaveBeenCalledWith('Текст', expect.objectContaining({
      left: 100,
      top: 100,
      fontFamily: 'Arial',
      fontSize: 20,
      fill: '#000000'
    }));
  });

  test('resets all settings', () => {
    const onImageSave = jest.fn();
    render(<ImageEditor onImageSave={onImageSave} />);
    
    // Нажимаем кнопку сброса
    fireEvent.click(screen.getByText('Сбросить'));
    
    // Проверяем, что состояние было сброшено
    expect(screen.getByDisplayValue('0')).toBeInTheDocument(); // Яркость
    expect(screen.getByDisplayValue('0')).toBeInTheDocument(); // Контрастность
    expect(screen.getByDisplayValue('0')).toBeInTheDocument(); // Насыщенность
    expect(screen.getByDisplayValue('0')).toBeInTheDocument(); // Поворот
  });
});