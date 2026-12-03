# Curio Motion

**Редактируемая 2,5D-анимация на TypeScript.** PixiJS рисует векторную геометрию; Remotion управляет кадрами, живым просмотром и экспортом MP4.

Это исходная поставка **Curio Motion 2.2.0**. [Изменения версии](CHANGELOG.md) · [Выпуск и установка](docs/RELEASE_RU.md) · [Выбор звука в Player и сборка MP4](docs/SOUND_CHOICES_RU.md) · [Переход с 1.x](docs/MIGRATION_2_RU.md) · [English](README.md) · [Документация](docs/README.md)

## Запуск

Это исходный проект, не npm-пакет. Проверенная среда — **macOS arm64**, Node ≥22.12, npm и браузер с WebGL. Linux CI проверяет Node 22.12.0 и 26.13.0. Просмотр и экспорт на Windows/Linux пока не проверены.

Скачай ZIP релиза или клонируй репозиторий. В папке проекта выполни:

```sh
npm ci
npm run check
npm run dev
```

По адресу, напечатанному Vite, открой `/player.html?example=bookbinder-workshop-finish`. Проект работает локально.

## Примеры

[«Ночной полёт»](docs/LANTERN_FLIGHT_RU.md) показывает, как звук привязать к светляку или комнате, сменить запись в Player и экспортировать выбранный дубль. [Руководство по звуку](docs/AUDIO_WORKFLOW_RU.md)

### Короткометражные мультфильмы

Пять фильмов на Curio Motion. Нажмите на кадр или название, чтобы открыть английский MP4. Если GitHub покажет страницу скачивания, нажмите **View raw**.

| Кадр | Фильм | Модель |
| --- | --- | --- |
| [<img src="docs/assets/short-films/shadow-on-break.jpg" width="216" alt="Музыкант и его тень на скамейке">](docs/assets/short-films/shadow-on-break.mp4) | **[У тени перерыв](docs/assets/short-films/shadow-on-break.mp4)** · 24 с<br>Тень уличного музыканта садится на скамейку и отбивает для него ритм. | GPT-6.2 Astra Extra High |
| [<img src="docs/assets/short-films/spare-moon.jpg" width="216" alt="Краб поднимает жемчужину к рыбе-удильщику">](docs/assets/short-films/spare-moon.mp4) | **[Запасная луна](docs/assets/short-films/spare-moon.mp4)** · 26 с<br>Краб подбирает светящуюся жемчужину и несёт её рыбе-удильщику с погасшим огоньком. | GPT-6.2 Astra Extra High |
| [<img src="docs/assets/short-films/last-lantern.jpg" width="216" alt="Мотылёк с искрой возле маяка">](docs/assets/short-films/last-lantern.mp4) | **[Последний фонарь](docs/assets/short-films/last-lantern.mp4)** · 26 с<br>Мотылёк несёт искру сквозь шторм, чтобы снова зажечь маяк. | GPT-6.2 Astra High |
| [<img src="docs/assets/short-films/midnight-toast.jpg" width="216" alt="Маленький робот возле большого красного тостера">](docs/assets/short-films/midnight-toast.mp4) | **[Ночной тост](docs/assets/short-films/midnight-toast.mp4)** · 23 с<br>Маленький робот мчится с батарейкой по крышам. Конечная точка его маршрута — кухонный тостер. | GPT-6.2 Astra High |
| [<img src="docs/assets/short-films/lights-out.jpg" width="216" alt="Светляк тянется к цепочке лампы">](docs/assets/short-films/lights-out.mp4) | **[Отбой!](docs/assets/short-films/lights-out.mp4)** · 20 с<br>Светляк выключает лампу у кровати и обнаруживает ещё один свет, который мешает ему заснуть. | GPT-6.2 Astra Extra High |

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

`/viewer.html?example=…` показывает сохранённый фильм и исходники; `/index.html?example=…` — прямую отрисовку Pixi. Для включённых сцен приватные авторские референсы не нужны.

## Экспорт

Отдельно установи Chrome/Chromium. Автоматической загрузки браузера нет.

```sh
# Укажи путь только если установленный браузер не найден.
export CHROME_PATH="/path/to/installed/chrome"
COMPOSITION_ID=BookbinderWorkshopFinish npm run render
```

Результат — `outputs/bookbinder-workshop-finish-remotion.mp4`. [Другие композиции, PowerShell и решение проблем](docs/DEVELOPMENT.md).

## Своя сцена и агенты

Открой папку в кодинг-агенте, приложи цельный референс и явное задание. Начни с [AGENTS.md](AGENTS.md), [локального навыка](.agents/skills/curio-authoring/SKILL.md) и [рекомендаций пользователю и команде](docs/USAGE_RU.md). Для небольшой задачи достаточно автора и человека; сложные взаимодействия стоит проверять независимым критиком.

`npm run create:example -- …` создаёт пустую типизированную сцену и инструкции. Рисунок и движение пишет автор. [Создание сцен](docs/AUTHORING.md) · [API](docs/API.md) · [Стабильные контракты](docs/API_STABILITY.md) · [Каталог звуков](docs/SFX_CATALOG_RU.md).

## Права и поддержка

Оригинальный код — [MIT](LICENSE). У рисунков, звуков и Remotion отдельные условия: [ASSETS](ASSETS.md), [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md).

[Поддержка](docs/SUPPORT_RU.md) · [Совместимость](docs/COMPATIBILITY_RU.md) · [Участие](CONTRIBUTING.md) · [Безопасность](SECURITY.md) · [История изменений](CHANGELOG.md).
