# Примеры и история беты

## Демонстрационные подборки

Короткие монтажи из официальных экспортов. Для живого просмотра откройте указанный адрес после `npm run dev`.

| Подборка | Время | Сцена | Живой Player |
| --- | --- | --- | --- |
| [Ветер, вода и свет](assets/curio-wind-water-light.mp4) | 0:00–0:08 | Мельница, вымпел и течение | `/player.html?example=mill-weather` |
| | 0:08–0:13 | Порыв у окна и отрыв листа | `/player.html?example=window-gust` |
| | 0:13–0:19 | Волны у пирса и луч маяка | `/player.html?example=harbor-weather` |
| | 0:19–0:23,5 | Свет горна и тень от стойки | `/player.html?example=forge-glow` |
| [Камера, механизмы и персонажи](assets/curio-camera-mechanisms.mp4) | 0:00–0:06 | Дверь во время проезда камеры | `/player.html?example=workshop-door` |
| | 0:06–0:17 | Кран поднимает, переносит и ставит груз | `/player.html?example=yard-crane` |
| | 0:17–0:23 | Два удара каменотёса | `/player.html?example=stone-yard` |
| | 0:23–0:34,9 | Смотрительница обходит ящик, летят птицы и поворачивается луч | `/player.html?example=lighthouse-round` |

## Полные фильмы кандидата 2.0

| Пример | Player / composition | Фильм |
| --- | --- | --- |
| Мастерская переплётчика | `bookbinder-workshop-finish` / `BookbinderWorkshopFinish` | [Наезд и перехват атласа](assets/bookbinder-workshop-25d.mp4) |
| Янтарный робот | `amber-robot-25d` / `AmberRobot25d` | [Боковой проезд и две струи](assets/amber-robot-25d.mp4) |

[Переход с 1.x](MIGRATION_2_RU.md) · [Рецепты фоновой анимации](AUTHORING_25D_RU.md)

## Примеры из 1.0

Это выбранные версии сцен, включённые в 1.0. Рисунок, пропорции и постановка заданы их исходниками; качество не распространяется автоматически на нового персонажа.

| Пример | Player / composition | Фильм и описание |
| --- | --- | --- |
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

Открывай `/player.html?example=<имя>` для живой сцены или `/viewer.html?example=<имя>` для сохранённого фильма. Значения инфографики 12/18/30 — учебные. Немой `human-chair-v3.mp4` сохранён как технический baseline команд записанного звука и стилей, отдельно от звуковой версии.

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
