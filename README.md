# Экран-реактор (Emoji Rain)

Интерактивное веб-приложение для мероприятий: зрители отправляют эмодзи со смартфонов, а на главном экране в реальном времени появляется «дождь» из реакций.

**Без CDN, без внешних зависимостей** — всё работает локально из npm-реестра, подходит для использования в РФ.

## Быстрый старт

### Требования

- Node.js 18+
- npm

### Установка и запуск

```bash
npm install
cd client && npm install && cd ..
npm run build
npm start
```

Откройте http://localhost:3000/ — создайте комнату или присоединитесь по коду.

## Комнаты (как в Cloud-Tags)

| Роль | URL |
|------|-----|
| **Главная** (создать / войти) | `/` |
| **Главный экран** (проектор) | `/room/{код}` |
| **Зрители** (смартфоны) | `/room/{код}/input` |
| **Панель организатора** (секретная) | `/room/{код}/host/{токен}` |

- Код комнаты — 6 символов (например `abc123`)
- Токен организатора выдаётся при создании — сохраните ссылку панели
- Каждая комната изолирована: эмодзи не попадают в другие комнаты
- QR-код на экране и в панели ведёт зрителей на `/input`

## Структура проекта

```
emoji-rain/
├── server.js              # Express + Socket.io
├── emojiQueue.js          # Очередь эмодзи с батчингом 200 мс
├── client/                # React (Vite)
│   └── src/
│       ├── pages/
│       │   ├── Screen.jsx       # Главный экран
│       │   └── ReactPanel.jsx   # Страница зрителя
│       └── components/          # Canvas, админка, сетка эмодзи
└── deploy/                # nginx + PM2 конфиги
```

## Использование на мероприятии

### 1. Подготовка

1. Запустите сервер на ноутбуке, подключённом к проектору/экрану.
2. Откройте **главный экран**: `http://<IP-сервера>:3000/screen`
3. Раздайте зрителям QR-код или ссылку: `http://<IP-сервера>:3000/`
4. Убедитесь, что все устройства в одной Wi-Fi сети.

### 2. Пульт управления

На главном экране:
- Нажмите **шестерёнку** (правый верхний угол) или **свайпните снизу вверх**
- Введите пароль: `admin123`
- Доступны: режимы, скорость, шквал, пауза, очистка, имя спикера

### 3. Сценарии использования

| Мероприятие | Режим | Скорость |
|-------------|-------|----------|
| Стендап (шутка зашла) | rain | fast |
| Стендап (вялая реакция) | wave | slow |
| PechaKucha (финал доклада) | firework | normal |
| Презентация (вопрос к залу) | chaos | normal |
| Батл (победитель объявлен) | firework → burst | insane |
| Свадьба («Горько!») | firework + burst | fast |

### 4. Секретный шквал

Если зритель отправит 🚀 три раза подряд — активируется режим «шквал» (50–100 эмодзи за 2 секунды).

## API

| Метод | Endpoint | Описание |
|-------|----------|----------|
| POST | `/api/mode` | `{ "mode": "rain\|firework\|wave\|chaos" }` |
| POST | `/api/speed` | `{ "speed": "slow\|normal\|fast\|insane" }` |
| POST | `/api/clear` | Очистить экран |
| POST | `/api/pause` | `{ "paused": true\|false }` |
| POST | `/api/burst` | Запустить шквал |
| POST | `/api/speaker` | `{ "name": "Имя спикера" }` |
| GET | `/api/stats` | Статистика |

### WebSocket-события

- `emoji:send` — зритель отправляет `{ emoji, id }`
- `emoji:batch` — сервер рассылает батч `{ emojis, mode, speed }`
- `screen:status` — текущие настройки
- `screen:clear` / `screen:burst` — команды экрану

## Деплой на VPS (Timeweb / Beget / Ampire)

### 1. Подготовка сервера

```bash
# Установка Node.js 20 (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx

# Клонирование проекта
git clone <ваш-репозиторий> /opt/emoji-rain
cd /opt/emoji-rain
npm install
cd client && npm install && cd ..
npm run build
```

### 2. PM2

```bash
sudo npm install -g pm2
pm2 start deploy/ecosystem.config.js
pm2 save
pm2 startup
```

### 3. Nginx

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/emoji-rain
sudo ln -s /etc/nginx/sites-available/emoji-rain /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 4. Firewall

```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
```

Для HTTPS настройте Let's Encrypt через certbot.

## Советы

- **Перед мероприятием** протестируйте на 10+ устройствах в той же сети.
- Проверьте, что Wi-Fi выдерживает нагрузку (каждый зритель — 1 запрос/сек макс.).
- Для крупных залов (500+ человек) рассмотрите выделенную точку доступа рядом со сценой.
- На проекторе откройте главный экран в полноэкранном режиме (F11).
- QR-код отображается на странице зрителя — можно вывести на отдельный монитор у входа.

## Скрипты

| Команда | Описание |
|---------|----------|
| `npm run dev` | Сервер (3000) + Vite (5173) |
| `npm run build` | Сборка React в `client/dist` |
| `npm start` | Production-сервер |
| `npm run local` | Запуск с автоопределением IP |

## Лицензия

MIT
