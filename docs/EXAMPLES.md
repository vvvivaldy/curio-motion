# Примеры и история беты

## Примеры 2.3.1–3.0

Выполните `npm run dev`. Откройте `/viewer.html?example=` с нужным идентификатором или укажите имя композиции в `COMPOSITION_ID` для `npm run render`. Для всех примеров со звуком задайте `RENDER_AUDIO_CODEC=aac`.

| Композиция | Идентификатор | Контроль |
| --- | --- | --- |
| `NorthStar` | `north-star` | [Сравнение с установленным пакетом](MIGRATION_3_RU.md) на кадрах 30, 31, 39, 62, 97 и 119 |
| `ChimeBench` | `chime-bench` | [Семь нот](CONTACTS_RU.md) и семь моментов касания |
| `SignalKeeper` | `signal-keeper` | [Три реакции совы](ACTING_RU.md) на один сигнал |
| `HarborSharp`, `HarborFocus` | `harbor-sharp`, `harbor-focus` | [Крупность и глубина](CAMERA_RU.md) на 32-м и 104-м кадрах |
| `PageFollow` | `page-follow` | [Книга и светляк](PAGE_FOLLOW.md) в новой постановке |
| `TideMark` | `tide-mark` | [Свой звук](PROJECT_RU.md) и [два режима вывода](RENDERERS_RU.md) на кадрах 24 и 66 |
| `PortTicket` | `port-ticket` | [Поворот билета](MIXED_RU.md) и пауза чтения. У самостоятельной сцены нет звука |

[Фильм «До маяка»](MIXED_RU.md) использует тот же рисунок билета и отдельный монтажный проект. Примеры с 2.4 также можно проверить через [анализ кадров](REVIEW_TOOLS_RU.md).

## Архивные примеры 2.3

Запусти `npm run dev` и открой нужный путь по адресу Vite. Нажми на имя композиции в первом столбце, чтобы посмотреть готовый MP4. Это же имя нужно для `COMPOSITION_ID`. Для фильма со звуком используй `RENDER_AUDIO_CODEC=aac`.

| Композиция | Viewer | Что сравнить |
| --- | --- | --- |
| [`LastPage`](assets/v2-3/last-page.mp4) | `/viewer.html?example=last-page&frame=78` | [Перехват](LAST_PAGE.md), просвет на 113-м, посадка на 311-м и мягкое закрытие на 397-м |
| [`CaseTransferLight`](assets/v2-3/case-transfer-light.mp4) | `/viewer.html?example=case-transfer-light&frame=46` | К 46-му кадру лёгкий футляр уже в воздухе |
| [`CaseTransferHeavy`](assets/v2-3/case-transfer-heavy.mp4) | `/viewer.html?example=case-transfer-heavy&frame=46` | Тяжёлый только начинает подниматься, опора под обеими ногами сохраняется |
| [`Raindrop`](assets/v2-3/raindrop.mp4) | `/viewer.html?example=raindrop&frame=68` | Растяжение при неподвижном крае и отрыв на 77-м |
| [`WindowTurn`](assets/v2-3/window-turn.mp4) | `/viewer.html?example=window-turn&frame=79` | Хват и движение тени на подоконнике |
| [`WindowTurnSide`](assets/v2-3/window-turn-side.mp4) | `/viewer.html?example=window-turn-side&frame=79` | Те же мировые координаты с другой камеры |

Для сравнения открой [исходный экспорт 2.2](assets/v2-3/case-2.2.mp4) или загрузи `case-transfer-sound` в Viewer. У новых вариантов изменены и рисунок, и постановка. Для сравнения только веса используй пару Light и Heavy. На кадре 46 нажми **Compare empty** или **Compare loaded**. У «Створки» ссылки **Side view** и **Front view** меняют ракурс на текущем кадре.

[Записи, музыка и условия использования](assets/v2-3/CREDITS.md)

## Демонстрационные подборки

Короткие монтажи из официальных экспортов. В ролике с локациями камера идёт вправо, а переходы проходят за ближними краями. Для живого просмотра откройте указанный адрес после `npm run dev`.

| Подборка | Начало | Сцена | Живой Player |
| --- | --- | --- | --- |
| [Локации · непрерывный проезд](assets/curio-locations.mp4) | 0:00 | Мельница, вымпел и течение | `/player.html?example=mill-weather` |
| | 0:04,7 | Порыв у окна и отрыв листа | `/player.html?example=window-gust` |
| | 0:07,1 | Дверь на проезде камеры | `/player.html?example=workshop-door` |
| | 0:10,5 | Свет горна и тень от стойки | `/player.html?example=forge-glow` |
| | 0:13,3 | Кран поднимает, переносит и ставит груз | `/player.html?example=yard-crane` |
| | 0:22,2 | Волны у пирса и луч маяка | `/player.html?example=harbor-weather` |
| [Персонажи · четыре сцены](assets/curio-characters.mp4) | 0:00 | Переплётчик перехватывает атлас и ставит его на стол | `/player.html?example=bookbinder-workshop-finish` |
| | 0:08,5 | Янтарный робот дважды поливает растение | `/player.html?example=amber-robot-25d` |
| | 0:18,5 | Каменотёс дважды ударяет по долоту | `/player.html?example=stone-yard` |
| | 0:24,5 | Смотрительница обходит ящик под птицами и лучом маяка | `/player.html?example=lighthouse-round` |

Время для локаций указано от начала перехода. После пирса камера возвращается к мельнице, продолжая движение вправо.

## Полные фильмы 2.0

| Пример | Player / composition | Фильм |
| --- | --- | --- |
| Мастерская переплётчика | `bookbinder-workshop-finish` / `BookbinderWorkshopFinish` | [Наезд и перехват атласа](assets/bookbinder-workshop-25d.mp4) |
| Янтарный робот | `amber-robot-25d` / `AmberRobot25d` | [Боковой проезд и две струи](assets/amber-robot-25d.mp4) |

[Переход с 1.x](MIGRATION_2_RU.md) · [Рецепты фоновой анимации](AUTHORING_25D_RU.md)

## Совместимые сцены 1.x

Живые примеры сохранены для совместимости. Фильмы для сравнения доступны в [архиве 1.0.0](https://github.com/vvvivaldy/curio-motion/tree/v1.0.0/docs/assets). Рисунок, пропорции и постановка заданы исходниками каждой сцены.

| Пример | Player / composition | Фильм и описание |
| --- | --- | --- |
| «Ноябрь отменён», английская версия | `november-cancelled` / `NovemberCancelled` | [Фильм](assets/november-cancelled-en.mp4), [исходники и экспорт](NOVEMBER_CANCELLED.md) |
| Утренний маршрут | `morning-delivery` / `MorningDelivery` | [Фильм](assets/morning-delivery-accepted-v1.mp4), [устройство](MORNING_DELIVERY_RU.md) |
| Енот и письмо | `raccoon-courier` / `RaccoonCourier` | [Фильм](assets/raccoon-courier-anatomy-sound-v3.mp4), [устройство](RACCOON_COURIER_RU.md) |
| Учебная инфографика | `delivery-infographic` / `DeliveryInfographic` | [Фильм](assets/delivery-infographic-first-pass.mp4), [данные](DELIVERY_INFOGRAPHIC_RU.md) |
| Кот, часы и картина, V3 | `cat-picture-story-v3` / `CatPictureStoryV3` | [Фильм](assets/cat-picture-story-v3.mp4), [устройство](CAT_PICTURE_STORY.md) |
| Чёрный кот и стул, V3 | `black-cat-chair` / `BlackCatChair` | [Фильм](assets/black-cat-chair-v3.mp4), [исходники и команды](BLACK_CAT.md) |
| Человек, записанные шаги и деревянный стул | `human-chair-sound-v2` / `HumanChairSoundV2` | [Фильм](assets/human-chair-sound-v2.mp4), [звук](HUMAN_CHAIR_SOUND_RU.md) |
| Неон: уверенная / осторожная игра | `human-chair-neon-confident` / `human-chair-neon-cautious` | [Уверенный](assets/human-chair-neon-confident-v1.mp4), [осторожный](assets/human-chair-neon-cautious-v1.mp4) |
| Тушь / бумажная рисовка | `human-chair-ink` / `human-chair-paper` | [Тушь](assets/human-chair-ink-v1.mp4), [бумага](assets/human-chair-paper-v1.mp4) |
| Робот с лейкой, V2 | `amber-robot` / `AmberRobot` | [Фильм](assets/amber-robot-v2.mp4), [повторное использование API](REUSE.md) |
| Обезьяна на эскалаторе, V5 | `pink-monkey` / `PinkMonkey` | [Фильм](assets/demo-v5.mp4) |
| Перенос коробки | `ivory-carrier` / `IvoryCarrier` | Живая сцена и экспорт из исходников; готовый фильм не включён |
| Перенос коробки со звуком | `carrier-surface-sound` / `CarrierSurfaceSound` | Дерево и плитка, постановка на деревянную скамью. Для экспорта укажите `RENDER_AUDIO_CODEC=aac`. |

Открывай `/player.html?example=<имя>` для сцены с плеером или `/viewer.html?example=<имя>` для покадрового просмотра рядом с исходниками. **Film** открывает готовый экспорт при его наличии. Значения инфографики 12/18/30 — учебные. Немой `human-chair-v3.mp4` сохранён как технический baseline команд записанного звука и стилей, отдельно от звуковой версии.

## Бета и ранние пробы

Эти работы сделаны **до стабильного релиза** и не являются текущей витриной качества.

| Проба | Статус |
| --- | --- |
| Кабан A/B (`serious-boar`, `serious-boar-v2`) | Историческая проверка самостоятельного автора. B и его исходники оставлены для изучения механизмов; в галерее вынесен в раздел «Бета». A и сравнения — в истории Git. |
| `motion-foundations` | Техническая проба контактов и движения, а не законченный мультфильм. Вынесена в раздел «Бета». |
| Рассадная оранжерея (`greenhouse-vent` / `GreenhouseVent`) | Независимый перенос фонового рецепта на верхнюю фрамугу. Проверьте открытие в глубине одновременно с постановкой поддона. [Рецепт и команды](AUTHORING_25D_RU.md#как-проверить-перенос-фонового-рецепта) |
| Кот V1/V2 | Ранние варианты до исправлений ориентации, суставов и бега. Заменены V3; старые экспорты удалены из текущей папки. |
| `human-chair-sound`, звук V1 | Отклонённый владельцем синтезированный звук: шаги и посадка звучали как песок. Для использования выбирай записанный V2. |
| Первые версии обезьяны, робота, чёрного кота и человека | Заменены выбранными версиями из таблицы выше. Промежуточные MP4/GIF удалены из текущей папки. |

[Старые фильмы](https://github.com/vvvivaldy/curio-motion/tree/v1.0.0/docs/assets) · [исторические проверки и сравнения](https://github.com/vvvivaldy/curio-motion/tree/v1.0.0/docs/reviews) · [прежняя бета 0.2](https://github.com/vvvivaldy/curio-motion/releases/tag/v0.2.0-beta.1).

Исходники старых вариантов, необходимые тестам и актуальным сценам, сохранены. Для воспроизведения исторической проверки выбирай её исходный тег/commit: новый checkout не выдаётся за прежнюю среду и фильм. Существующие теги и выпущенные ZIP не менялись.
