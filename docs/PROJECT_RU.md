# Новая сцена со своим звуком

Готовый [«Прилив»](../src/examples/tide-mark/scene.ts) показывает два сигнала буя за четыре секунды. Запустите `npm ci` в корне исходников. Для просмотра выполните `npm run dev` и откройте [просмотр сцены](http://127.0.0.1:4176/viewer.html?example=tide-mark) или [Player](http://127.0.0.1:4176/player.html?example=tide-mark). Команда `dev` занимает своё окно терминала.

```sh
npm run sound:check
npm run check
EXAMPLE=tide-mark npm run check:port
COMPOSITION_ID=TideMark RENDER_AUDIO_CODEC=aac RENDER_OUTPUT=outputs/tide-mark.mp4 npm run render
node scripts/check-tide-export.mjs outputs/tide-mark.mp4
```

Нужны установленный Chrome, FFmpeg и ffprobe. Путь к Chrome можно передать в `CHROME_PATH`. Последняя команда сопоставляет вспышки на кадрах 24 и 66 с атаками в готовом звуке. Проверьте весь кадр. У заклёпок не должно быть линий до края изображения, волна проходит по поплавку, обе ноты слышны по одному разу.

## Пример создания в чистой рабочей копии

Рецепт `node scripts/tide-inputs.mjs` один раз создаёт эскиз, исходное задание, декларацию и WAV в свободной папке `qa/tide study`. Эскиз нужен только для работы автора. Для нового проекта выберите свои ключ и название композиции. Команды ниже используют `my-tide`, чтобы не менять готовую сцену.

```sh
node scripts/tide-inputs.mjs
studio='qa/tide study'
npm run -s create:example -- --id my-tide --composition MyTide \
  --reference "$studio/whole.svg" --action-file "$studio/ACTION.txt" \
  --provenance 'Original Tide study' --title 'My tide' \
  --width 960 --height 540 --fps 24 --frames 96 \
  --audio "$studio/audio.json" --register --dry-run > qa/my-tide.diff
git apply --check qa/my-tide.diff
cat qa/my-tide.diff
```

Режим `--dry-run` не меняет проект. Два фрагмента регистрации выводятся в stdout, сведения о будущих файлах в stderr. Если всё верно, выполните команду создания без `--dry-run`. Не применяйте патч отдельно.

```sh
npm run -s create:example -- --id my-tide --composition MyTide \
  --reference "$studio/whole.svg" --action-file "$studio/ACTION.txt" \
  --provenance 'Original Tide study' --title 'My tide' \
  --width 960 --height 540 --fps 24 --frames 96 \
  --audio "$studio/audio.json" --register
git diff -- src/examples/scenes.ts src/examples/metadata.ts
npm run sound:update
git diff -- assets/sfx/foley/stock.json
npm run sound:check
npm run dev
```

По адресу [новой сцены](http://127.0.0.1:4176/player.html?example=my-tide) появится однотонное поле с двумя нотами. Напишите позы и рисование в `src/examples/my-tide/scene.ts`. В `authoring/my-tide.json` замените стартовые наблюдения, действия, кадры и критерии. Обновите описание в `metadata.ts`. Затем выполните `npm run check`, `EXAMPLE=my-tide npm run check:port` и `COMPOSITION_ID=MyTide RENDER_AUDIO_CODEC=aac npm run render`. Для четырёх авторских проходов см. [порядок проверки](AUTHORING.md). Без `--register` сохраняется прежняя ручная регистрация. Без `--audio` создаётся немая сцена.

В реестрах поддерживаются литералы объектов и известная таблица вариантов носильщика. Динамические ключи с другой структурой, совпадение композиции или имени импорта требуют разрешить конфликт в коде. Изменения двух файлов выполняются поочерёдно через временные файлы с проверкой исходных байтов. При ошибке CLI пытается откатить собственные записи. При одновременном редактировании или прерывании процесса проверьте `git diff` до повтора. Защита не обеспечивает транзакцию между разными процессами.

## Декларация контактов

```json
{
  "version": 1,
  "tracks": [{
    "id": "hollow-bell",
    "input": "bell at sea.wav",
    "author": "Curio Motion",
    "page": "scripts/tide-inputs.mjs",
    "license": "MIT",
    "method": "synthesized",
    "distribution": "public",
    "attack": 0.041666666666666664,
    "cues": [{"frame": 24, "gain": 0.82}, {"frame": 66, "gain": 0.69}]
  }]
}
```

- Относительный путь `input` вычисляется от файла декларации. Принимается обычный WAV PCM16, моно или стерео. Для каждого файла задайте уникальный `id`, атаку в секундах и уникальные номера контактов с нуля внутри этой дорожки. Громкость лежит в диапазоне 0…1. Для фоновых дорожек и огибающих используйте [compileSceneSound](../src/audio/scene-sound.ts).
- Автор указывает действительный источник, лицензию и способ получения (`recorded` или `synthesized`). Поддержаны MIT, CC0-1.0, CC-BY-3.0, CC-BY-4.0 и project-original. Последний вариант отсылает к [условиям проекта](../ASSETS.md). Добавьте требуемые уведомления правообладателя до распространения. Поле `distribution` задаёт явное намерение включить WAV в публичную сборку. При отсутствии разрешения опустите `--audio`. Валидатор проверяет декларацию и байты, правомочность разрешения устанавливает автор.
- WAV и CREDITS.txt попадают в `public/audio/projects/<id>/`. В `src/examples/<id>/audio.json` записываются длительность, SHA-256 и события без исходного пути. Его используют и дорожка, и проверка учёта. `sound:update` обновляет общий список после проверки деклараций. Проверьте diff, в том числе изменения старых записей. `sound:check` работает только на чтение.
- Копия цельного референса исключена из Git и статической сборки по манифесту. Текст задания, сведения о происхождении, код и публичный WAV могут попасть в исходный архив. При работе с закрытым материалом используйте отдельную локальную копию и проверяйте состав перед передачей.
