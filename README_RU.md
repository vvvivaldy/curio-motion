[![Переплётчица замечает свет под обложкой. Смотреть тизер Curio Motion 2.3.](docs/assets/v2-3/curio-motion-2.3.webp)](docs/assets/v2-3/curio-motion-2.3.mp4)

**[▶ Смотреть Four Frames Later · 54 с](docs/assets/v2-3/curio-motion-2.3.mp4)** · [Full HD](https://github.com/vvvivaldy/curio-motion/releases/download/v2.3.0/Curio-Motion-2.3-Teaser.mp4) · [Разобрать кадр офлайн](docs/assets/v2-3/compare.html#film) · [Главы, субтитры и авторы](docs/TEASER.md)

# Curio Motion

**Редактируемая 2,5D-анимация на TypeScript.** PixiJS рисует векторную геометрию. Remotion управляет кадрами, живым просмотром и экспортом MP4.

**Curio Motion 2.5.0** · [Скачать исходники](https://github.com/vvvivaldy/curio-motion/releases/download/v2.5.0/curio-motion-2.5.0-macos.zip) · [Релиз и SHA-256](https://github.com/vvvivaldy/curio-motion/releases/tag/v2.5.0) · [Изменения версии](CHANGELOG.md) · [Выпуск и установка](docs/RELEASE_RU.md) · [Выбор звука в Player и сборка MP4](docs/SOUND_CHOICES_RU.md) · [Переход с 1.x](docs/MIGRATION_2_RU.md) · [English](README.md) · [Документация](docs/README.md)

**Новое в 2.5.0** · [Ночная почта](docs/ACTING_RU.md) показывает три реакции совы и вторичное движение. [Камера](docs/CAMERA_RU.md) сравнивает наезд, смену объектива и орбиту. [За светляком](docs/PAGE_FOLLOW.md) сохраняет перехват книги из «Последней страницы» и переносит взгляд и камеру на новые функции.

**Без установки** открой [тизер](docs/assets/v2-3/compare.html#film) из распакованного архива. Поставь на паузу и нажми **Inspect**. Можно сразу перейти к [сравнению 2.2 и 2.3](docs/assets/v2-3/compare.html#versions). На кадре 46 сравни позы и положение футляра. Затем переключай вкладки, чтобы сравнить [вес](docs/assets/v2-3/compare.html#weight), [ракурсы](docs/assets/v2-3/compare.html#depth), [задержку перехвата](docs/assets/v2-3/compare.html#timing) и [два варианта звука](docs/assets/v2-3/compare.html#sound). Под каждой парой в **Try this edit in Codex** есть запрос для чата и ссылка на исходник.

## Запуск

Выпуск содержит редактируемые исходники проекта. Проверенная среда — **macOS arm64**, Node ≥22.12, npm и браузер с WebGL. Linux CI проверяет Node 22.12.0 и 26.13.0. Просмотр и экспорт на Windows/Linux пока не проверены.

Скачай [ZIP релиза](https://github.com/vvvivaldy/curio-motion/releases/download/v2.5.0/curio-motion-2.5.0-macos.zip) или клонируй репозиторий. В папке проекта выполни:

```sh
npm ci
npm run check
npm run dev
```

На локальном сервере открой `/viewer.html?example=last-page` или запусти пример напрямую командой `npm run demo:page`. Кнопка **Inspect frame 78** покажет момент перехвата и строку для первой правки. **Play with sound** перенесёт этот кадр в Player.

**Попробуй с GPT-6.3 Astra в Codex.** Открой папку проекта, выбери модель в клиенте и опиши правку. [Локальный навык](.agents/skills/curio-authoring/SKILL.md) по умолчанию поручает фильм одному автору.

> Пусть первая рука задержится на книге ещё на четыре кадра. Сохрани первый свет, полёт и последний аккорд. Покажи, на каком кадре перешёл вес, и проверь звук в готовом фильме.

[Первый опыт](docs/RELEASE_RU.md) · [Исходник позы](src/examples/last-page/motion.ts) · [Новые сцены](docs/EXAMPLES.md)

## Примеры

[«Ночной полёт»](docs/LANTERN_FLIGHT_RU.md) показывает, как звук привязать к светляку или комнате, сменить запись в Player и экспортировать выбранный дубль. [Руководство по звуку](docs/AUDIO_WORKFLOW_RU.md)

### Короткометражные мультфильмы

#### Флагманские мультфильмы

**[Последняя страница](docs/assets/v2-3/last-page.mp4)** · 18 с · 2.3

Переплётчица уже закрывает атлас, когда между страницами вспыхивает огонёк.

[![Светляк подлетает к переплётчице в ночной мастерской](docs/assets/v2-3/last-page.jpg)](docs/assets/v2-3/last-page.mp4)

[Смотреть мультфильм](docs/assets/v2-3/last-page.mp4) · [Сравнить версии и посмотреть ключевые позы](docs/reviews/2.3.md) · [Авторы записей](docs/assets/v2-3/CREDITS.md)

**У тени перерыв** · 24 с · GPT-6.2 Astra Extra High

Тень уличного музыканта садится на скамейку и отбивает для него ритм.

https://github.com/user-attachments/assets/b4c07a80-594a-458b-9581-b6a2ddf9340e

**Отбой!** · 20 с · GPT-6.2 Astra Extra High

Светляк выключает лампу у кровати и обнаруживает ещё один свет, который мешает ему заснуть.

https://github.com/user-attachments/assets/c59edb23-0d16-465f-8fec-a00641c37938

#### Другие мультфильмы

**Запасная луна** · 26 с · GPT-6.2 Astra Extra High

Краб подбирает светящуюся жемчужину и несёт её рыбе-удильщику с погасшим огоньком.

https://github.com/user-attachments/assets/0b45b2cf-4fa6-4aa1-b473-6ec600f26e9c

**Последний фонарь** · 26 с · GPT-6.2 Astra High

Мотылёк несёт искру сквозь шторм, чтобы снова зажечь маяк.

https://github.com/user-attachments/assets/561c1d3a-5719-42a5-bbe7-0dc780be49e5

**Ночной тост** · 23 с · GPT-6.2 Astra High

Маленький робот мчится с батарейкой по крышам. Конечная точка его маршрута — кухонный тостер.

https://github.com/user-attachments/assets/deb24d37-162a-413d-8620-608d32dfbb08

[Музыка и звуковые эффекты](docs/assets/short-films/CREDITS.md)


### Демонстрационные подборки

| Локации · непрерывный проезд | Персонажи · четыре сцены |
| --- | --- |
| [![Ветер шевелит вымпел у водяной мельницы](docs/assets/curio-locations.jpg)](docs/assets/curio-locations.mp4) | [![Янтарный робот поливает растение](docs/assets/curio-characters.jpg)](docs/assets/curio-characters.mp4) |
| Камера движется вправо мимо мельницы, окна, двери, горна, крана и пирса. [Смотреть MP4 · 25 с](docs/assets/curio-locations.mp4) | Переплётчик передаёт атлас из руки в руку, Янтарный робот поливает растение, каменотёс работает долотом, смотрительница обходит ящик у маяка. [Смотреть MP4 · 36 с](docs/assets/curio-characters.mp4) |

[Живые сцены и таймкоды](docs/EXAMPLES.md#демонстрационные-подборки)

### Полные ролики

| Пример | Живая сцена | Фильм |
| --- | --- | --- |
| Мастерская переплётчика в 2,5D | `/player.html?example=bookbinder-workshop-finish` | [8,5 секунды](docs/assets/bookbinder-workshop-25d.mp4) |
| Янтарный робот в 2,5D | `/player.html?example=amber-robot-25d` | [10 секунд](docs/assets/amber-robot-25d.mp4) |

[Каталог всех сцен и архив совместимости 1.x](docs/EXAMPLES.md).

В `/viewer.html?example=…` рядом с исходниками идёт живая сцена. На паузе в адресе сохраняются кадр и выбранный файл. Если у сцены есть готовый экспорт, его открывает ссылка **Film**. В `/index.html?example=…` виден только холст Pixi. Для включённых сцен приватные авторские референсы не нужны.

## Экспорт

Отдельно установи Chrome/Chromium. Автоматической загрузки браузера нет.

```sh
# Укажи путь только если установленный браузер не найден.
export CHROME_PATH="/path/to/installed/chrome"
COMPOSITION_ID=BookbinderWorkshopFinish npm run render
```

Результат — `outputs/bookbinder-workshop-finish-remotion.mp4`. [Другие композиции, PowerShell и решение проблем](docs/DEVELOPMENT.md).

## Своя сцена и агенты

Открой корень проекта в обычном чате Codex. Опиши правку по названию сцены или приложи цельный референс и задание для новой. Один автор ведёт работу до проверки. [Примеры запросов](docs/USAGE_RU.md) · [Стартовый текст](PROMPT_FOR_NEW_AGENT_RU.txt) · [AGENTS.md](AGENTS.md) · [Навык](.agents/skills/curio-authoring/SKILL.md).

`npm run create:example -- …` создаёт пустую типизированную сцену и инструкции. Рисунок и движение пишет автор. [Создание сцен](docs/AUTHORING.md) · [API](docs/API.md) · [Стабильные контракты](docs/API_STABILITY.md) · [Каталог звуков](docs/SFX_CATALOG_RU.md).

## Права и поддержка

Оригинальный код — [MIT](LICENSE). У рисунков, звуков и Remotion отдельные условия: [ASSETS](ASSETS.md), [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md).

[Поддержка](docs/SUPPORT_RU.md) · [Совместимость](docs/COMPATIBILITY_RU.md) · [Участие](CONTRIBUTING.md) · [Безопасность](SECURITY.md) · [История изменений](CHANGELOG.md).
