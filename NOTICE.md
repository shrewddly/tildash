# Уведомления о правах и сторонних компонентах

## Оригинальные материалы «Тильдаша»

Название «Тильдаш», талисман-тюльпан Лале, логотип, цветовая палитра, вёрстка и оформление,
тексты уроков и объяснений, словарные статьи (переводы, произношение, примеры, заметки),
диалоги, тексты для чтения, упражнения, тесты, игры, достижения и программный код созданы
специально для этого проекта и распространяются по лицензии MIT (см. `LICENSE`).

© 2026 Тильдаш (Tildash) contributors.

Приложение не связано с сервисами Laf et / Laf et QRM, QRM Station или иными коммерческими
школами и не использует их названия, логотипы, изображения, тексты, аудио или иные материалы.
Подробный разбор функционального состава и отличий — в `docs/LAF_ET_ANALYSIS.md`.

## Сторонние компоненты

Все сторонние компоненты используются на условиях свободных лицензий и не требуют оплаты
или регистрации. В готовую сборку (`dist/`) попадают React, ReactDOM, шрифт Rubik и
аудиозаписи озвучивания; остальное используется на этапе разработки и сборки.

| Компонент | Назначение | Лицензия | Правообладатель |
| --- | --- | --- | --- |
| [React, ReactDOM](https://react.dev/) | Пользовательский интерфейс | MIT | Meta Platforms, Inc. и участники проекта |
| [Vite](https://vite.dev/) | Сборщик и dev-сервер | MIT | VoidZero Inc. и участники проекта |
| [TypeScript](https://www.typescriptlang.org/) | Проверка типов | Apache-2.0 | Microsoft Corporation |
| [Vitest](https://vitest.dev/) | Модульные тесты | MIT | VoidZero Inc. и участники проекта |
| [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) | Интеграция React с Vite | MIT | участники проекта Vite |
| [Rubik](https://fonts.google.com/specimen/Rubik) (пакет `@fontsource/rubik`) | Шрифт интерфейса | SIL Open Font License 1.1 | Hubert & Fischer; упаковка — Fontsource |
| [sharp](https://sharp.pixelplumbing.com/) | Генерация PNG-иконок из SVG (только при `npm run icons`) | Apache-2.0 | Lovell Fuller и участники проекта |
| [Piper](https://github.com/OHF-Voice/piper1-gpl) (`piper-tts`) | Синтез аудиозаписей озвучивания (только при `npm run build:audio`) | MIT (код), модели — Apache-2.0 | OHF Voice и участники проекта |
| [@types/node](https://github.com/DefinitelyTyped/DefinitelyTyped), [@types/react](https://github.com/DefinitelyTyped/DefinitelyTyped), [@types/react-dom](https://github.com/DefinitelyTyped/DefinitelyTyped) | Типы для TypeScript (только разработка) | MIT | участники DefinitelyTyped |

Тексты лицензий сторонних пакетов находятся в `node_modules/<пакет>/LICENSE` после
`npm install`. Шрифт Rubik распространяется по лицензии SIL OFL 1.1; его файлы
`woff2`/`woff` копируются в сборку плагином Vite при импорте CSS-файлов `@fontsource/rubik`.

## Изображения и эмодзи

- Логотип и иконки приложения (`public/icons/*`, `src/components/ui.tsx`, `src/components/Mascot.tsx`)
  нарисованы в виде векторных SVG специально для «Тильдаша» и сгенерированы скриптом
  `scripts/generate-icons.mjs` (sharp).
- Эмодзи в интерфейсе и словаре — обычные символы Unicode. Они отображаются системным
  шрифтом устройства (Segoe UI Emoji, Noto Color Emoji, Apple Color Emoji и т. п.)
  и в сборку не входят.
- Иконки интерфейса (`src/components/Icons.tsx`) — собственные SVG-контуры.

## Аудио

Аудиозаписи озвучивания (`public/audio/*.mp3`, 1155 коротких фрагментов) сгенерированы
специально для «Тильдаша» скриптом `scripts/generate-audio.mjs` из текстов приложения
открытой моделью Piper для крымскотатарского языка:

- [lororo/lororo-crh-voices](https://huggingface.co/lororo/lororo-crh-voices) — голоса
  `crh_sevil` (женский) и `crh_voice_e150` (мужской), лицензия Apache-2.0; в приложении
  используется `crh_sevil`;
- обучающие данные — [Yehor/qirimtatar-tts](https://huggingface.co/datasets/Yehor/qirimtatar-tts),
  лицензия Apache-2.0;
- синтезатор — [Piper](https://github.com/OHF-Voice/piper1-gpl) (код MIT).

Текст лицензии Apache-2.0 для модели и обучающих данных —
в `public/licenses/Apache-2.0.txt` (копируется в сборку как `licenses/Apache-2.0.txt`).
Сама модель в репозиторий и сборку не входит: она скачивается только при пересоздании
записей командой `npm run build:audio`. Готовые записи входят в офлайн-кэш service worker
и воспроизводятся без сети. Если запись недоступна, приложение использует запасной
вариант — встроенный синтезатор речи браузера (Web Speech API, голос `ru-RU`) по русской
фонетической записи; его качество и наличие зависят от устройства и браузера пользователя.
