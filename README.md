# Tiny Factory

Простая браузерная мини-игра про фабрику-конвейер, сделанная на HTML/CSS/JS с использованием ассетов Kenney **Tiny Factory**.

## Ссылка на игру (GitHub Pages)

Формат ссылки такой же, как в примере:

- Пример: https://aozorin.github.io/tower-defence/
- Tiny Factory: https://<ваш-github-username>.github.io/tiny-factory/

> Замените `<ваш-github-username>` на ваш логин GitHub.

## Как запустить локально

1. Откройте папку `tiny-factory`.
2. Запустите локальный сервер (например):
   - `python -m http.server 8000`
3. Откройте в браузере: `http://localhost:8000`

## Как опубликовать на GitHub Pages

1. Создайте репозиторий на GitHub с названием `tiny-factory`.
2. Загрузите в репозиторий содержимое этой папки (файлы `index.html`, `style.css`, `game.js`, `README.md`, папка `assets`).
3. В GitHub откройте **Settings → Pages**.
4. В разделе **Build and deployment** выберите:
   - Source: `Deploy from a branch`
   - Branch: `main` / `(root)`
5. Сохраните. GitHub выдаст ссылку вида `https://<ваш-github-username>.github.io/tiny-factory/`.

## Управление

- **Клик по станции** — дать буст (ускорение) станции.
- **Кнопка "Улучшить станцию"** — улучшает самую слабую/медленную станцию за монеты.
- **Пауза / Esc** — пауза.

## Цель игры

Выполнить заказ: произвести и отгрузить нужное количество товаров до конца таймера. С каждым уровнем заказ больше, а времени меньше.

## Ассеты

- Kenney — Tiny Factory: https://kenney.nl/assets/tiny-factory
- Лицензия: CC0 (см. `assets/License.txt`)