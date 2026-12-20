# Переход с 1.x и 2.x на 3.0.0

Существующие проекты можно оставить на исходных путях. Локальный ESM-пакет нужен, когда вы берёте расчёты в Node или собираете собственный проигрыватель. В нём нет галереи, команд рендера, исходных футажей и каталога эффектов. В полном проекте остаются примеры и команды автора. Оба манифеста сохраняют `private: true`. Установка идёт из файла.

## Что сохранить

Сделайте отдельную копию проекта, lock-файла и последнего принятого фильма. Запишите версии Node и Chrome, режим Pixi, частоту, размеры, выбор звука, частоту дискретизации и ключевые кадры. Проверьте лицензии записей и материалов. Указатель `main` не закрепляет версию.

## Импорты

В таблице префикс `../../` приведён для файла в папке сцены. В собственном проекте он зависит от глубины. [Реестр](API_STABILITY.json) и [границы пакета](API_STABILITY.md) фиксируют 20 стабильных имён и статус остальных функций.

| Как было | Как импортировать из пакета | Что сохраняется |
| --- | --- | --- |
| `../../core/time` | `curio-motion/time` | `Timeline`, `FrameContext`, `clamp`, `mix`, `smooth`, `tween`, `validateTimeline`, `evaluateFrame` |
| `../../core/spatial` | `curio-motion/spatial` | `Point2`, `Frame2D`, `transformPoint`, `inverseTransformPoint` |
| `../../core/contacts` | `curio-motion/contacts` | `Step2D`, `Staircase2D`, `sampleStep`, `treadPoint` |
| `../../core/stage` | `curio-motion/pixi` | `SceneSettings`, `SceneDefinition`, `createPixiStage` |
| `../../remotion/create-scene` | `curio-motion/remotion` | `createRemotionScene` |
| `../../core/trajectory` | `curio-motion/trajectory` | Экспериментальные траектории |
| `../../core/camera`, `../../core/attention` и остальные чистые модули | `curio-motion/math` или `curio-motion` | Экспериментальные расчёты |
| `../../core/framing`, `motion-inspection`, `readability` | `curio-motion/diagnostics` | Анализ траекторий, поверхностей и чтения |
| `../../audio/scene-sound`, `timeline`, `spatial`, `choice` | `curio-motion/audio` | Расчёт реплик, контактов и уровней |
| `../../audio/track`, `spatial-clip` | `curio-motion/audio/remotion` | Проигрывание и подготовленные пространственные клипы |

Пять стабильных путей входят и в `exports` с префиксом `curio-motion/src/`. Допустимы имя без расширения, исходное `.ts` или `.tsx` по типу файла и `.js`. Пример для сохранения `../../src/core/time` без редактирования потребителя — файл `src/core/time.ts` в его проекте с одной строкой `export * from 'curio-motion/src/core/time'`. Такой переход проверяется на [неизменённом потребителе](../scripts/fixtures/public-api-scene.ts). Разрешение произвольных путей `lib/*` закрыто.

Поза по-прежнему получает секунды. Для точного целочисленного кадра используйте `poseAtFrame`. Длительность задаётся числом кадров, правая граница окна не включена. По умолчанию остаются WebGL, непрозрачная сцена и один вызов `destroy()` владельцем. На событиях у начала клипа сверяйте слышимую атаку с контактом. [В версии 2.3.1](CONTACTS_RU.md) поправлен отсчёт при обрезке.

## Собрать локально

Потребуются Node от 22.12, npm, системный `tar` и исходники этой версии. Ниже команды для POSIX-оболочки. Для браузера укажите путь к установленному Chrome или Chromium. Папка назначения должна быть новой.

```sh
npm ci
npm run check
npm run check:api
npm run pack:local
npm run verify:local
node scripts/library/check-delivery.mjs
dest="$(mktemp -d)/curio"
node scripts/library/examples.mjs "$dest"
```

Команда `pack:local` запускает `npm pack --offline --ignore-scripts` в отдельном каталоге из явного списка файлов. Упаковка корня каталога захватит материалы галереи. Результат находится в `outputs/library`. Рядом записаны SHA-256, список файлов с хешами, точки входа и проверенные шаблоны ключей. Исполняемый код и каждую декларацию сравниваем с локальной сборкой. Поиск известных шаблонов не гарантирует обнаружение любого секрета. Проверка чужой копии требует доверенной суммы и той же ревизии исходников.

```sh
npm run verify:local -- /path/to/curio-motion-3.0.0.tgz "$EXPECTED_SHA256"
```

Генератор использует резолюции полного lock-файла и записывает собственный lock каждого потребителя в офлайн-режиме. Запускайте его после `npm ci` в полном проекте. Если уже получили готовые каталоги `math` и `browser`, можно сразу перейти к их установке.

### Node

```sh
cd "$dest/math"
npm ci --offline --ignore-scripts
npm test
```

Только `curio-motion`. В проекте нет DOM, React, Pixi и Remotion. В изолированной папке `npm test -- --isolated` дополнительно проверит, что браузерные зависимости недоступны даже из родительских папок. На кадре 24 из 49 позиция равна `[120, 0]`, скорость `[90, 0]`. Повторный кадр 12 возвращает `[45.9375, 24]`. Для интеграции в другое приложение выполните в нём `npm install --save-exact /path/to/curio-motion-3.0.0.tgz` и сохраните архив по указанному пути вместе с lock-файлом.

```js
import {evaluateFrame} from 'curio-motion/time';
import {createTrajectory} from 'curio-motion/trajectory';

const path = createTrajectory([{time: 0, position: [0, 16]}, {time: 1, position: [64, 0]}]);
console.log(evaluateFrame({fps: 24, durationInFrames: 25}, path.sample, 12).pose.position);
// [32, 8]
```

### Браузер

```sh
cd "$dest/browser"
export CHROME_PATH="/path/to/installed/chrome"
npm ci
npm run check
npm run check:legacy
npm run check:port
COMPOSITION_ID=NorthStar npm run render
npm run dev
```

Откройте локальный URL Vite. Пятисекундный этюд `NorthStar` без звука показывает, как стрелка проходит север, делает две убывающие поправки и замирает под звездой. Посмотрите кадры 30–31, 39, 62, 97 и 119. Фильм и квитанция находятся в `browser/outputs`. Результаты проверки — в `browser/qa`. На кадр приходится один вызов отрисовки, код сцены переносится напрямую из [примера](../src/examples/north-star/scene.ts). Пути из [таблицы](#импорты) меняются при копировании. В старом потребителе сохраняются три исходных файла и пять локальных модулей совместимости.

В собственном проекте подключайте `pixi.js@8.22.0` только для рисования. Для Remotion установите `react@18.3.1`, `react-dom@18.3.1` и `remotion@4.0.539`. Проигрывателю нужен `@remotion/player@4.0.539`, для видео установите `@remotion/bundler@4.0.539` и `@remotion/renderer@4.0.539`. В примере всё закреплено. Изучите [условия зависимостей](../THIRD_PARTY_NOTICES.md), включая отдельную лицензию Remotion. Three.js и демонстрационные зависимости D3 здесь не нужны.

Компилятор TypeScript 5.9.3 использует `Bundler` для приложения, для Node подходит `NodeNext`. Проверка `tsc -p tsconfig.library.json` запускается первой с `skipLibCheck: false` для всех поставленных деклараций. В самом приложении включены `strict` и `skipLibCheck: true`, как в основном проекте. У привязанных версий PixiJS и Remotion различаются объявления экспериментального `captureElementImage`. При полной проверке чужих типов также встречается необъявленный `Timer` в Remotion. Не добавляйте без необходимости одновременно глобальные определения медиа Vite и Remotion.

### Сверить результат

Из каталога полных исходников, на той же машине с тем же Chrome и режимом рендера выполните команды ниже. Подставьте путь к потребителю через `dest`. Сравнение проверит все установленные файлы библиотеки, целостность архива из lock-файла, хеши изображений и MP4. Между разными графическими стеками требуется осмотр различий.

```sh
npm run check:api:browser
node scripts/library/compare.mjs "$dest/browser" Legacy qa/public-api/result.json
EXAMPLE=north-star PORT_ALL_FRAMES=1 npm run check:port
COMPOSITION_ID=NorthStar RENDER_AUDIO_CODEC=aac RENDER_OUTPUT=outputs/north-star.mp4 npm run render
node scripts/library/compare.mjs "$dest/browser" NorthStar qa/port-check.json outputs/north-star.mp4
```

## Перенос двух сцен 2.6

В `browser/src/films.ts` заданы три композиции. Регистрация живёт в приложении. Генератор копирует только перечисленные файлы. Код движения, геометрия и настройки остаются теми же. Если встретится неизвестный импорт из основных слоёв, генератор остановится с его именем.

| Сцена | Какие файлы перенести | Как проверить |
| --- | --- | --- |
| `TideMark` | `tide-mark`, общий `paint.ts`, `public/audio/projects/tide-mark` вместе с кредитами | Запустите компонент `tideMarkSound.Component`. В нём ровно один `AudioTrack`. Свет и две атаки колокола приходятся на 24 и 66 |
| `PortTicket` | `port-ticket` и общий `paint.ts` | Соберите `createRemotionScene(portTicketScene)`. На кадре 8 виден торец, на 27–78 лицевая сторона неподвижна. Звуковая дорожка не нужна |

Пример проверки в терминале из корня исходников после сборки `browser`. Для этого сравнения нужен локальный результат `check:port` до смены композиции. Все три режима используют один и тот же установленный Chrome.

```sh
for spec in TideMark:tide-mark PortTicket:port-ticket
do
  id=${spec%:*}
  key=${spec#*:}
  COMPOSITION_ID="$id" npm --prefix "$dest/browser" run check:port
  COMPOSITION_ID="$id" npm --prefix "$dest/browser" run render
  EXAMPLE="$key" PORT_ALL_FRAMES=1 npm run check:port
  COMPOSITION_ID="$id" RENDER_AUDIO_CODEC=aac RENDER_OUTPUT="outputs/$key.mp4" npm run render
  node scripts/library/compare.mjs "$dest/browser" "$id" qa/port-check.json "outputs/$key.mp4"
done
```

Для смешанного монтажа используйте [полный проект и комплект медиа](MIXED_RU.md). Пакет для приложений не содержит декодер, внешний клип, материалы волчка и утилиты Three.js.

## Вернуться на 2.6

Откройте другую рабочую папку с сохранёнными исходниками, сценой и прежним lock-файлом. Для репозитория можно использовать `git worktree add --detach ../curio-before 7377a90891bc9ffb53c23873503e5a37a826ae38`. Для ZIP распакуйте отдельно `curio-motion-2.6.0-macos.zip` и проверьте опубликованную с ним сумму. Восстановите прежние относительные импорты и собственные медиа из копии. Выполните `npm ci`, `npm run check` и команду экспорта исходной композиции. Сверьте выбранные кадры и звук с сохранённым фильмом. У 2.6 нет устанавливаемого пакета npm. Не переносите новый `node_modules` в старый проект.
