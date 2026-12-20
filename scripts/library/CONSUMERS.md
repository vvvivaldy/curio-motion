# Curio Motion · два независимых проекта

Здесь по одной копии проверенного локального `.tgz` в каждом проекте. Требуется Node от 22.12 и npm. Команды даны для терминала macOS. Запускайте их из этой папки. Для браузера задайте путь к установленному Chrome или Chromium. npm для сборки браузерного примера загрузит зафиксированные зависимости, если их нет в локальном кеше.

## Математика

```sh
(cd math && shasum -a 256 -c *.tgz.sha256)
npm --prefix math ci --offline --ignore-scripts
npm --prefix math test
```

На кадре 24 из 49 кривая проходит через `[120, 0]` со скоростью `[90, 0]`. Проверьте второй запрос кадра 12. Вызов хранится в `math/trajectory.mjs`. У проекта одна зависимость.

## Проигрыватель и видео

```sh
export CHROME_PATH="/path/to/installed/chrome"
(cd browser && shasum -a 256 -c *.tgz.sha256)
npm --prefix browser ci
npm --prefix browser run check
npm --prefix browser run check:legacy
for film in NorthStar TideMark PortTicket
do
  COMPOSITION_ID="$film" npm --prefix browser run check:port
  COMPOSITION_ID="$film" npm --prefix browser run render
done
npm --prefix browser run dev
```

Откройте адрес из Vite. Сцены переключаются вверху. Команда рендера использует Remotion с установленным Chrome, один поток, H.264 и AAC для звуковой сцены. Файлы и квитанции появятся в `browser/outputs`, кадры и отчёты о перемотке — в `browser/qa`.

| Композиция | Наблюдение |
| --- | --- |
| NorthStar | Стрелка пересекает север между кадрами 30 и 31 и останавливается под звездой к 94. Без звука |
| TideMark | Колокол и фонарь на гребнях волн в кадрах 24 и 66 |
| PortTicket | Ребро на 8, затем надпись «МАЯК» и корешок 09. Пауза чтения 27–78. Без звука |

Рисунок и движение находятся в `browser/src/examples`, регистрация в `browser/src/films.ts`. Пять совместимых модулей в `browser/src/core` и `browser/src/remotion` обслуживают неизменённые старые импорты из `browser/scripts/fixtures`. Остальные сцены берут типы и функции непосредственно из пакета.

Исходный код, три оригинальные иллюстрации и синтезированный звонок доступны по MIT. См. `LICENSE` в каждом проекте и `browser/public/audio/projects/tide-mark/CREDITS.txt`. У зависимостей отдельные лицензии. Проверьте условия Remotion в `browser/node_modules/remotion/LICENSE.md`. В полном комплекте в `docs/MIGRATION_3_RU.md` есть таблица импортов, ограничения сторонних типов и инструкции сверки с исходным проектом.
