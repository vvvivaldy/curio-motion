# Установка и проверка

## Curio Motion 3.0.0

[Выпуск](https://github.com/vvvivaldy/curio-motion/releases/tag/v3.0.0) · [Проект и галерея](https://github.com/vvvivaldy/curio-motion/releases/download/v3.0.0/curio-motion-3.0.0-macos.zip) · [SHA-256 проекта](https://github.com/vvvivaldy/curio-motion/releases/download/v3.0.0/curio-motion-3.0.0-macos.zip.sha256) · [Библиотека](https://github.com/vvvivaldy/curio-motion/releases/download/v3.0.0/curio-motion-3.0.0.tgz) · [Два приложения](https://github.com/vvvivaldy/curio-motion/releases/download/v3.0.0/curio-consumers-3.0.0.zip) · [Все суммы](https://github.com/vvvivaldy/curio-motion/releases/download/v3.0.0/SHA256SUMS.txt)

Для проекта скачайте ZIP с исходниками и его `.sha256`. В каталоге загрузки выполните следующие команды.

```sh
shasum -a 256 -c curio-motion-3.0.0-macos.zip.sha256
unzip -q curio-motion-3.0.0-macos.zip
cd curio-motion-3.0.0-macos
node scripts/verify-package.mjs
npm ci
npm run check
npm run check:api
npm run dev
```

Откройте `/viewer.html?example=north-star` на локальном сервере. Для установки в своё приложение скачайте `curio-motion-3.0.0.tgz` и сверьте его SHA-256. Выполните `npm install --save-exact /путь/к/curio-motion-3.0.0.tgz`. Доступны [установка, две миграции и откат](MIGRATION_3_RU.md), [ограничения](SUPPORT_RU.md) и [предыдущий выпуск 2.6.0](https://github.com/vvvivaldy/curio-motion/releases/tag/v2.6.0). Для получения кода из Git указывайте тег `v3.0.0`.

## Публичные версии 2.x

Скачайте [исходники выбранной версии](https://github.com/vvvivaldy/curio-motion/releases) вместе с файлом контрольной суммы. Сверьте его через `shasum -a 256 -c ИМЯ.zip.sha256`. В чистой папке распакованного архива выполните `node scripts/verify-package.mjs`, `npm ci`, `npm run check`, `npm run check:api` и `npm run dev`. Укажите `CHROME_PATH` для локального экспорта. Откройте [описание версий](../CHANGELOG.md) и [руководства](README.md).

## Ветка 2.6

Откройте [практикум по добавлению сцены](PROJECT_RU.md), [проверку рендереров](RENDERERS_RU.md) или [инструкцию по монтажу](MIXED_RU.md). Для проверки без дополнительных пакетов выберите `tide-mark` и `port-ticket` в [каталоге](EXAMPLES.md). Ветка сохраняет 20 стабильных имён исходного API.

## Архивный выпуск 2.3.0

[Скачать исходники 2.3.0](https://github.com/vvvivaldy/curio-motion/releases/download/v2.3.0/curio-motion-2.3.0-macos.zip) · [SHA-256](https://github.com/vvvivaldy/curio-motion/releases/download/v2.3.0/curio-motion-2.3.0-macos.zip.sha256) · [Релиз на GitHub](https://github.com/vvvivaldy/curio-motion/releases/tag/v2.3.0)

[Тизер в Full HD](https://github.com/vvvivaldy/curio-motion/releases/download/v2.3.0/Curio-Motion-2.3-Teaser.mp4) · [«Последняя страница» в Full HD](https://github.com/vvvivaldy/curio-motion/releases/download/v2.3.0/last-page.mp4)

Предыдущий публичный выпуск [2.2.0](https://github.com/vvvivaldy/curio-motion/releases/tag/v2.2.0) остаётся доступен по прежнему адресу.

[Тизер на английском, 54 с](assets/v2-3/curio-motion-2.3.mp4) · [Смотреть «Последнюю страницу»](assets/v2-3/last-page.mp4) · [Сравнить позы](reviews/2.3.md) · [Открыть все шесть примеров](EXAMPLES.md)

## Что попробовать

В распакованном ZIP откройте [тизер](assets/v2-3/compare.html#film) в браузере с поддержкой H.264 и AAC. В меню можно выбрать одну из 12 глав. Кнопка **CC** включает английские подписи под картинкой. Остановите фильм на 0:38 и нажмите **Inspect** для перехода к двум вариантам перехвата. На парных планах открывается текущий кадр исходника. Для титров и одиночных планов вне отрывка кнопка показывает номер ближайшего по смыслу примера.

Можно сразу открыть [страницу сравнения](assets/v2-3/compare.html). Стрелки переключают обе картины по одному кадру. На паузе выберите момент хвата, переноса или опоры. Можно замедлить воспроизведение вдвое и послушать любую из дорожек.

- **[Последняя страница](LAST_PAGE.md)**. За 18 секунд переплётчица едва не прихлопывает светляка крышкой атласа. Приподнимает её, ждёт и закрывает книгу, когда светляк уже сидит на манжете. Именованные события связывают взгляд, перехват, звук и контрольные кадры.
- **Вес**. Варианты `case-transfer-light` и `case-transfer-heavy` сняты одной камерой и длятся по пять секунд. Сравните, что делают плечи и свободная рука перед отрывом футляра. Старая постановка `case-transfer-sound` сохранена. Кнопка **Compare a later lift** открывает [две версии тяжёлого футляра](assets/v2-3/compare.html#delay). Хват остаётся на 28-м кадре, подъём сдвигается с 46-го на 49-й, приземление с 89-го на 92-й.
- **Форма**. В `raindrop` мягкий контур прилипает к стеклу, растягивается и срывается без сустава в точке контакта.
- **Глубина**. Сравните `window-turn` и `window-turn-side` на кадрах 34, 60 и 79. Две камеры смотрят на один и тот же хват. Та же геометрия локальных координат и перспективы работает на обложке. Зависимости и стабильный API остались прежними.
- **Звук**. В [панели подбора](SOUND_CHOICES_RU.md) можно сохранить разные дубли сразу для двух действий и выключить музыку. Для использованных записей есть ведомость с источниками. Две короткие партитуры и десять акцентов воспроизводятся из [кода синтеза](../scripts/compose-small-hours.mjs).
- **Первый опыт**. Viewer открывает код из реальных импортов всех 94 записей каталога. У нескольких сцен есть кнопка перехода к месту для правки. Кадр сохраняется при переходе из Viewer в Player и обратно.

Под каждой парой есть раздел **Try this edit in Codex** с запросом под конкретную сцену. В распакованном архиве **View source** ведёт к редактируемому файлу. На локальном сервере **Open in Viewer** открывает исходник и тот кадр, на котором вы остановились. Для сравнения версий и веса это тяжёлый футляр, для ракурсов — вид спереди. В упражнениях со звуком и перехватом открывается исходный вариант. Команда **Copy prompt** копирует текст. Когда браузер запрещает доступ к буферу обмена, текст выделяется для копирования вручную.

## Запуск

Сверьте SHA-256 архива с отдельной квитанцией, распакуйте в новую папку и выполните команды из неё.

```sh
node scripts/verify-package.mjs
npm ci
npm run check
npm run demo:page
```

В Viewer нажмите **Inspect frame 78**. Измените `handoverDelay` с 0 на 4 в [motion.ts](../src/examples/last-page/motion.ts). Момент передачи перейдёт с 78-го на 82-й кадр. Свет появится на 101-м, крышка ляжет на книгу на 397-м. Для проверки звука откройте **Play with sound**.

В обычном чате Codex с выбранной GPT-6.3 Astra можно попросить о той же правке своими словами.

> Дай переплётчице ещё четыре кадра на перехват атласа. Сохрани первый свет, полёт, мягкое закрытие и последнюю паузу. Покажи, на каком кадре перешёл вес, и проверь звук в готовом MP4.

Модель выбирается в клиенте. Проект не меняет настройки Codex. [Навык](../.agents/skills/curio-authoring/SKILL.md) просит одного автора вести работу самостоятельно, разовое делегирование возможно по прямой просьбе. Установка Hermes для локальной работы не нужна.

## Контроль и экспорт

Укажите исполняемый файл установленного Chromium через `CHROME_PATH`, если локальный поиск его не нашёл. В отдельном терминале выполните команды из той же папки.

```sh
EXAMPLE=last-page npm run check:port
COMPOSITION_ID=LastPage RENDER_AUDIO_CODEC=aac RENDER_OUTPUT=outputs/last-page.mp4 npm run render
```

Рядом с фильмом появится ведомость звука `.mp4.foley.json`. Для быстрой пробы добавьте `RENDER_RANGE=62:90` и другое имя файла. В обоих случаях просмотрите движение с выключенным звуком, затем сравните удары по книге со звуком. Автоматические проверки не оценивают актёрскую игру.

Проверяемая среда — macOS arm64, Node от 22.12, npm, WebGL и установленный браузер. Для Linux и Windows эта сборка отдельно не испытывалась. См. [подготовку окружения](DEVELOPMENT.md), [стабильный контракт](API_STABILITY.md), [переход с 1.x](MIGRATION_2_RU.md) и [состав ZIP](PACKAGING_RU.md).

Оригинальный код распространяется по MIT. У Remotion, иллюстраций и записей отдельные условия. См. [ASSETS](../ASSETS.md) и [THIRD_PARTY_NOTICES](../THIRD_PARTY_NOTICES.md).
