# Curio Motion 2.0.0

Curio Motion 2.0 добавляет авторские 2,5D-сцены на TypeScript. Мастерская переплётчика показывает наезд, материалы и перехват атласа. Янтарный робот показывает боковой проезд и две подачи воды. Сцены с фрамугой, краном, мельницей и маяком демонстрируют фоновые действия. [Подборки, полные фильмы и живые сцены](EXAMPLES.md)

Контракт исходников 1.x и исходная композиция Янтарного робота доступны в 2.0. Новые средства перспективы и постановки пока имеют статус experimental. [Переход с 1.x](MIGRATION_2_RU.md) · [Стабильный API](API_STABILITY.md)

## Установка

На [странице выпуска](https://github.com/vvvivaldy/curio-motion/releases/tag/v2.0.0) скачайте `curio-motion-2.0.0-macos.zip` и его `.sha256`. Выбирайте архив с этим именем в списке Assets. После проверки SHA-256 распакуйте ZIP и выполните:

```sh
node scripts/verify-package.mjs
npm ci
npm run check
npm run dev
```

Откройте показанный Vite адрес. Для первого просмотра откройте `/player.html?example=bookbinder-workshop-finish`. Для экспорта укажите установленный Chrome или Chromium. [Команды запуска и MP4](DEVELOPMENT.md)

Полный путь установки, просмотра и экспорта проверяется на **macOS arm64**. Linux CI проверяет установку, типы, тесты и сборку. Браузер и MP4 на Windows и Linux пока не проверены. [Поддерживаемая среда](SUPPORT_RU.md)

## Проверка выпуска

Точный коммит тега, SHA-256, чистая установка, проверка GitHub и результат скачивания публичного ZIP указаны во внешнем [отчёте](https://github.com/vvvivaldy/curio-motion/releases/download/v2.0.0/RELEASE_VERIFICATION_RU.md) и [квитанции проверки](https://github.com/vvvivaldy/curio-motion/releases/download/v2.0.0/RELEASE_PUBLIC_VERIFICATION.json).

Поставка содержит редактируемые исходники и остаётся `private: true`. Оригинальный код распространяется по MIT. У Remotion, рисунков и записанных звуков отдельные условия. [Происхождение материалов](../ASSETS.md) · [Сторонние лицензии](../THIRD_PARTY_NOTICES.md) · [История 1.0.1](https://github.com/vvvivaldy/curio-motion/releases/tag/v1.0.1)
