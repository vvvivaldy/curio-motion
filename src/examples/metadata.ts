import {northStarSettings} from './north-star/settings';
import {portTicketSettings} from './port-ticket/settings';
import {tideMarkSettings} from './tide-mark/settings';
import {pageFollowSettings} from './page-follow/settings';
import {signalKeeperSettings} from './signal-keeper/settings';
import {chimeBenchSettings} from './chime-bench/settings';
import {lastPageSettings} from './last-page/settings';
import {windowTurnSettings} from './window-turn/settings';
import {raindropSettings} from './raindrop/settings';
import {lanternFlightSettings} from './lantern-flight/settings';
import {greenhouseVentSettings} from './greenhouse-vent/settings';
import {craftYardSettings} from './craft-yard/settings';
import {caseTransferSettings} from './case-transfer/settings';
import {riverSamplingSettings} from './river-sampling/settings';
import {rainStationSettings} from './rain-station/settings';
import {windowGustSettings} from './window-gust/settings';
import {harborWeatherSettings} from './harbor-weather/settings';
import {millWeatherSettings} from './mill-weather/settings';
import {forgeGlowSettings} from './forge-glow/settings';
import {stoneYardSettings} from './stone-yard/settings';
import {robotDropStudySettings} from './robot-drop-study/settings';
import {workshopDoorSettings} from './workshop-door/settings';
import {yardCraneSettings} from './yard-crane/settings';
import {lighthouseRoundSettings} from './lighthouse-round/settings';
import {handMotionStudySettings} from './hand-motion-study/settings';
import {bookbinderHandoffSettings,bookbinderPressSettings} from './bookbinder/handoff-settings';
import {bookbinderRoomStepSettings} from './bookbinder/room-step-settings';
import {roomCameraSettings,roomLensTrialSettings,roomWalkSettings} from './bookbinder/room-camera-settings';
import {bookbinderRoomMatrixSettings,bookbinderRoomSettings} from './bookbinder/room-settings';
import {bookbinderMaterialsSettings} from './bookbinder/materials-settings';
import {bookbinderLongJumpSettings} from './bookbinder/long-jump-settings';
import {bookbinderJumpSettings,bookbinderJumpStudySettings,bookbinderLandingStudySettings} from './bookbinder/jump-settings';
import {bookbinderGripSettings} from './bookbinder/grip-settings';
import {bookbinderSettings} from './bookbinder/settings';
import {raccoonCourierSettings} from './raccoon-courier/settings';
import {scene as novemberCancelledScene} from './november-cancelled/reel';
import {morningDeliverySettings} from './morning-delivery/settings';
import {barChartSettings,deliveryInfographicSettings,denseBarChartSettings} from './delivery-infographic/settings';
import {catPictureStorySettings} from './cat-picture-story/settings';
import {actingSettings} from './human-chair-neon/settings';
import {humanChairInkSettings,humanChairPaperSettings} from './human-chair-art/settings';
import {humanChairSettings} from './human-chair/settings';
import {blackCatChairSettings} from './black-cat-chair/settings';
import {motionFoundationsSettings} from './motion-foundations/settings';
import {carrierVariants} from './ivory-carrier/variants';
import {ivoryCarrierSettings} from './ivory-carrier/settings';
import { pinkMonkeySettings } from './pink-monkey/settings';
import { amberRobotSettings } from './amber-robot/settings';
import {amberRobot25dSettings} from './amber-robot-25d/settings';
import { seriousBoarV2Settings } from './serious-boar-v2/settings';
import { seriousBoarSettings } from './serious-boar/settings';
import {spaceCutSettings} from './sound-trials/settings';
// Demo navigation only. The reusable stage and Remotion bridge know no example IDs.
export const examples={
 'north-star': {title: "Полярная звезда", settings: northStarSettings, reference: null, film: '', description: 'The red needle crosses north, corrects and settles under the star. Also available in the standalone browser project.'},
 'port-ticket': {title: "До маяка", settings: portTicketSettings, reference: null, film: '', description: 'A paper pass turns from a compass to the lighthouse seal. Pause on frame 27 to read the destination.'},
 'tide-mark': {title: "Tide · 09", settings: tideMarkSettings, audio: true, reference: null, film: '', description: 'Two waves lift a buoy. Watch the lamp and listen for the high points through a brass porthole.'},
 'signal-keeper':{title:'Night Mail',settings:signalKeeperSettings,audio:true,film:'',reference:null,description:'A post owl watches the harbor signal. Three short takes compare the timing of eyes, head and body, with the same view and supports.'},
 'harbor-sharp':{title:'Night Mail · camera',settings:signalKeeperSettings,audio:true,film:'',reference:null,description:'Compare a dolly move, a longer lens and a short orbit through the harbor. The decks and boots share a plane.'},
 'harbor-focus':{title:'Night Mail · focus',settings:signalKeeperSettings,audio:true,film:'',reference:null,description:'The same three camera moves with a depth-dependent soft background. The postal signal stays sharp.'},
 'page-follow':{title:'The Last Page · Follow the light',settings:pageFollowSettings,audio:true,film:'',reference:null,description:'The original handover and flight, with a moving gaze and a separate camera track. Watch the light cross the moon and land.'},
 'last-page':{title:'The Last Page',settings:lastPageSettings,audio:true,film:'docs/assets/v2-3/last-page.mp4',reference:null,description:'A bookbinder is about to shut a heavy atlas. A speck of light changes her mind. A wordless story told in four camera setups.'},
 'chime-bench':{title:'The Chime Bench',settings:chimeBenchSettings,audio:true,film:'',reference:null,description:'Follow a ball across seven brass keys. Compare the contact light to the attack of each note.'},
 'window-turn':{title:'The swinging sash',settings:windowTurnSettings,audio:true,film:'docs/assets/v2-3/window-turn.mp4',reference:null,description:'Follow the thumb on the near face as four fingertips wrap around the far side of the frame.'},
 'window-turn-side':{title:'The swinging sash · side view',settings:windowTurnSettings,audio:true,film:'docs/assets/v2-3/window-turn-side.mp4',reference:null,description:'A higher viewpoint on the same hand, frame and hinges. Compare frames 34 and 79.'},
 'raindrop':{title:'A Drop of Courage',settings:raindropSettings,audio:true,film:'docs/assets/v2-3/raindrop.mp4',reference:null,description:'A curious drop meets a garden snail. A single changing contour stretches against the glass, snaps free and settles on a leaf.'},
 'lantern-flight':{title:'Ночной полёт · звук по экрану',settings:lanternFlightSettings,reference:null,film:'',audio:true,description:'Светляк летит к бусине и садится на сукно. Звук следует за ним в кадре.'},
 'lantern-flight-room':{title:'Ночной полёт · звук по комнате',settings:lanternFlightSettings,reference:null,film:'',audio:true,description:'Тот же полёт. Звук сохраняет положение относительно комнаты при движении камеры.'},
 'workshop-door':{beta:true,title:'Дверь в мастерской',settings:workshopDoorSettings,film:'',reference:null,description:'Створка поворачивается вокруг петель во время проезда камеры.'},
 'workshop-door-sound':{beta:true,title:'Дверь в мастерской · звук',settings:workshopDoorSettings,reference:null,film:'',audio:true,description:'Открытие, пауза, движение петли и касание упора.'},
 'craft-yard-sound':{beta:true,title:'Ремесленный двор со звуком',settings:craftYardSettings,film:'',reference:null,audio:true,
  description:'Ручная пила, шаги по плитам, вращение вертела, укладка заготовки и воздух двора.'},
 'craft-yard-sound-flat':{beta:true,hidden:true,title:'Ремесленный двор · A',settings:craftYardSettings,film:'',reference:null,audio:true,description:''},
 'case-transfer-sound':{beta:true,title:'Футляр · хват и опора со звуком',settings:caseTransferSettings,film:'',reference:null,audio:true,
  description:'Кожаная перчатка подхватывает ручку. Футляр принимает вес и садится на деревянную опору.'},
 'rain-station-sound':{beta:true,title:'Дождливый вокзал со звуком',settings:rainStationSettings,film:'',reference:null,audio:true,
  description:'Непрерывный дождь, пластиковая карта, шаги пассажира и отход поезда.'},
 'rain-station-sound-flat':{beta:true,hidden:true,title:'Дождливый вокзал · A',settings:rainStationSettings,film:'',reference:null,audio:true,description:''},
 'stone-yard-sound':{beta:true,title:'Каменотёс со звуком',settings:stoneYardSettings,film:'',reference:null,audio:true,
  description:'Два удара по камню и отдельное движение осыпающихся осколков.'},
 'space-cut-sound':{beta:true,title:'Из комнаты во двор · звук',settings:spaceCutSettings,film:'',reference:null,audio:true,
  description:'Один монтажный стык и два способа сменить звуковой фон.'},
 'space-cut-sound-flat':{beta:true,hidden:true,title:'Из комнаты во двор · A',settings:spaceCutSettings,film:'',reference:null,audio:true,description:''},
 'voice-mix-sound':{beta:true,title:'Кран · речь, музыка и груз',settings:yardCraneSettings,film:'',reference:null,audio:true,
  description:'Речь, музыка и работа крана. Посадка груза слышна под репликой.'},
 'voice-mix-sound-flat':{beta:true,hidden:true,title:'Кран · речь и музыка · A',settings:yardCraneSettings,film:'',reference:null,audio:true,description:''},
 'window-gust':{beta:true,title:'Порыв у окна',settings:windowGustSettings,film:'',reference:null,description:'Ветка сгибается от ветра, лист отделяется от кончика и вылетает за окно.'},
 'window-gust-sound':{beta:true,title:'Порыв у окна со звуком',settings:windowGustSettings,film:'',reference:null,audio:true,
  description:'Ветер и листья следуют одной силе порыва. Тихий звук комнаты остаётся в паузах.'},
 'harbor-weather':{beta:true,title:'Вода и свет на пирсе',settings:harborWeatherSettings,film:'',reference:null,description:'Подвижные гребни и блики между неподвижных опор, луч привязан к фонарю маяка.'},
 'mill-weather':{beta:true,title:'Ветер у мельницы',settings:millWeatherSettings,film:'',reference:null,description:'Вымпел и ветка отвечают на порыв. Гребни идут по протоке, колесо приводит вал.'},
 'forge-glow':{beta:true,title:'Свет горна во дворе',settings:forgeGlowSettings,film:'',reference:null,description:'Отблеск огня держится на кладке и прерывается тенью стойки.'},
 'greenhouse-vent':{beta:true,title:'Рассадная оранжерея',settings:greenhouseVentSettings,film:'',reference:null,description:'Садовник ставит поддон с рассадой, а дальняя фрамуга открывается вокруг верхней оси.'},
 'craft-yard':{beta:true,title:'Работа в ремесленном дворе',settings:craftYardSettings,film:'',reference:null,description:'Двое пилят бревно, помощник несёт заготовку, повар вращает вертел.'},
 'case-transfer-light':{title:'The empty case',settings:caseTransferSettings,film:'docs/assets/v2-3/case-transfer-light.mp4',reference:null,audio:true,
   description:'The technician lifts an empty case high, waits and lowers it onto the bench. Compare the loaded take at frame 45.'},
 'case-transfer-heavy':{title:'The loaded case',settings:caseTransferSettings,film:'docs/assets/v2-3/case-transfer-heavy.mp4',reference:null,audio:true,
   description:'Watch the knees and the free hand. The technician braces before lifting, then yields as the weight reaches the bench.'},
 'case-transfer':{beta:true,title:'Техник переставляет футляр',settings:caseTransferSettings,film:'',reference:null,description:'Короткая рука подхватывает ручку, выдерживает вес и опускает футляр на соседнюю опору.'},
 'river-sampling':{beta:true,title:'Речной пункт приёма проб',settings:riverSamplingSettings,film:'',reference:null,description:'Боковой проезд, перекрытие ближней стойкой и постановка цилиндра в приёмное гнездо.'},
 'river-sampling-sound':{beta:true,title:'Речной пункт приёма проб со звуком',settings:riverSamplingSettings,film:'',reference:null,description:'Река за окнами, шаги по плитке, посадка цилиндра и подтверждение прибора.'},
 'rain-station':{beta:true,title:'Дождливый вокзал',settings:rainStationSettings,film:'',reference:null,description:'Дежурный подаёт сигнал поезду. Пассажиры пользуются турникетом, ждут и обходят тележку.'},
 'stone-yard':{beta:true,title:'Каменотёс во дворе',settings:stoneYardSettings,film:'',reference:null,description:'Удар, полёт осколков и рассеивание пыли у каменного блока.'},
 'robot-drop-study':{beta:true,title:'Полив в оранжерее',settings:robotDropStudySettings,film:'',reference:null,description:'Робот поливает растение. Струя падает на грунт, её хвост долетает после выпрямления лейки.'},
 'yard-crane':{beta:true,title:'Кран на стройплощадке',settings:yardCraneSettings,film:'',reference:null,description:'Поворот стрелы, ход тележки и передача груза на поддон.'},
 'yard-crane-sound':{beta:true,title:'Кран на стройплощадке со звуком',settings:yardCraneSettings,
  film:'',reference:null,audio:true,description:'Лебёдка, движение стрелы и тележки, посадка груза и тихий фон площадки.'},
 'lighthouse-round':{beta:true,title:'Обход у маяка',settings:lighthouseRoundSettings,film:'',reference:null,description:'Смотрительница проходит по двум сторонам ящика с верёвкой. Камера смещается вдоль пирса.'},
 'hand-motion-study':{beta:true,hidden:true,title:'Кисть в движении',settings:handMotionStudySettings,film:'',reference:null,description:'Одна пространственная поза в трёх проекциях. Раскрытие пальцев, нажатие и захват бирки.'},
 'bookbinder-workshop-finish':{beta:true,title:'Переплётчик · мастерская крупным планом',settings:bookbinderHandoffSettings,film:'docs/assets/bookbinder-workshop-25d.mp4',reference:null,description:'Наезд от общего вида мастерской к перехвату атласа. Полотно, дерево, бумага и переплёт.'},
 'bookbinder-workshop-sound':{beta:true,title:'Переплётчик · звук и перспектива',settings:bookbinderHandoffSettings,film:'',reference:null,audio:true,description:'Хват, отрыв и постановка атласа. Громкость ближних и дальних контактов сравнивается на одном наезде камеры.'},
 'bookbinder-workshop-sound-flat':{beta:true,hidden:true,title:'Переплётчик · ровная перспектива',settings:bookbinderHandoffSettings,film:'',reference:null,audio:true,description:'Те же контакты и фон на исходной картинке с неизменной звуковой перспективой.'},
 'bookbinder-handoff':{beta:true,hidden:true,title:'Переплётчик · перехват атласа',settings:bookbinderHandoffSettings,film:'',reference:null,description:'Передача атласа с бокового хвата на поддержку снизу.'},
 'bookbinder-press':{beta:true,hidden:true,title:'Мастерская · шарнир переплётного пресса',settings:bookbinderPressSettings,film:'',reference:null,description:'Два звена на подвижном основании держат ползун пресса на направляющей.'},
 'bookbinder-room-step':{beta:true,hidden:true,title:'Мастерская · боковой шаг и обход камерой',settings:bookbinderRoomStepSettings,film:'',reference:null,description:'Перенос веса поперёк взгляда и дуга камеры вокруг спокойной стойки.'},
 'bookbinder-room-camera':{beta:true,hidden:true,title:'Мастерская · наезд и свет',settings:roomCameraSettings,film:'',reference:null,description:'Перспективный наезд и небольшое панорамирование во время хвата.'},
 'bookbinder-room-lens':{beta:true,hidden:true,title:'Мастерская · три движения камеры',settings:roomLensTrialSettings,film:'',reference:null,description:'Наезд, оптический зум и dolly zoom на одной позе.'},
 'bookbinder-room-walk':{beta:true,hidden:true,title:'Мастерская · проход перед столом и за ним',settings:roomWalkSettings,film:'',reference:null,description:'Одна проходка в двух глубинах с общим полом и перекрытиями.'},
 'bookbinder-room':{beta:true,hidden:true,title:'Мастерская 2,5D',settings:bookbinderRoomSettings,film:'',reference:null,description:'Один проезд мимо десяти планов мастерской.'},
 'bookbinder-room-matrix':{beta:true,hidden:true,title:'Мастерская 2,5D · сравнение глубин',settings:bookbinderRoomMatrixSettings,film:'',reference:null,description:'Один проезд камеры с 2, 3, 4, 5, 6 и 10 планами.'},
 'bookbinder-materials':{beta:true,hidden:true,title:'Переплётчик · материалы и крупность',settings:bookbinderMaterialsSettings,film:'',reference:null,description:'Один жест на общем и крупном планах. Ткань, кожа, бумага и дерево.'},
 'bookbinder-long-jump':{beta:true,hidden:true,title:'Переплётчик · прыжок в длину',settings:bookbinderLongJumpSettings,film:'',reference:null,description:'Разбег, толчок одной ногой с планки и посадка в песок.'},
 'bookbinder-jump-study':{beta:true,hidden:true,title:'Переплётчик · фазы прыжка',settings:bookbinderJumpStudySettings,film:'',reference:null,description:'Три прыжка с места и отдельный прыжок в длину с разбега.'},
 'bookbinder-landing-study':{beta:true,hidden:true,title:'Переплётчик · две посадки',settings:bookbinderLandingStudySettings,film:'',reference:null,description:'Мягкая и тяжёлая посадки после одинакового прыжка вперёд.'},
 'bookbinder-forward-jump':{beta:true,hidden:true,title:'Переплётчик · прыжок вперёд',settings:bookbinderJumpSettings,film:'',reference:null,description:'Прыжок вперёд с места с переносом веса на новую опору.'},
 'bookbinder-jump':{beta:true,hidden:true,title:'Переплётчик · вес и прыжок',settings:bookbinderJumpSettings,film:'',reference:null,description:'Короткий прыжок с места, приземление с амортизацией и спокойная стойка.'},
 'bookbinder-grip':{beta:true,hidden:true,title:'Переплётчик · хват атласа',settings:bookbinderGripSettings,film:'',reference:null,description:'Боковой хват за корешок, подъём, наклон и возврат книги на стол.'},
 'bookbinder-trial':{beta:true,hidden:true,title:'Переплётчик',settings:bookbinderSettings,film:'',reference:null,description:'Профиль и перекрытия в двух проходах.'},
 'november-cancelled':{title:'November Cancelled · English',settings:novemberCancelledScene.settings,reference:null,audio:true,film:'docs/assets/november-cancelled-en.mp4',description:'A 50-second vertical cartoon: a polar bear cancels November and December goes behind a paywall. English dialogue, captions and on-screen lettering.'},
 'morning-delivery':{title:'Утренний маршрут · персонаж и инфографика',settings:morningDeliverySettings,reference:null,audio:true,film:'docs/assets/morning-delivery-accepted-v1.mp4',description:'36-секундная рабочая задача: живые исходники принятого енота, записанные контакты с затуханием ухода, учебная сводка 12/18/30 и новые векторные титры. Итоговый фильм принят владельцем и включён в 1.0.'},
 'morning-delivery-sound':{beta:true,title:'Утренняя доставка · звук',settings:morningDeliverySettings,reference:null,film:'',audio:true,description:'Бумага, сумка, ближние и удаляющиеся шаги и тихий фон.'},
 'raccoon-courier':{title:'Енот-почтальон · конверт и сумка',settings:raccoonCourierSettings,reference:null,audio:true,film:'docs/assets/raccoon-courier-anatomy-sound-v3.mp4',description:'Принятая владельцем 16-секундная авторская сцена: обычный бег, одноручный переворот, поддержанные перехваты и вкладка конверта в сумку. Новые записи обуви по дереву, бумаги и кожи. Фильм сохранён точно; изменения исходников требуют своей проверки.'},
 'delivery-infographic':{title:'Утренние доставки · учебная инфографика',settings:deliveryInfographicSettings,reference:null,audio:false,film:'docs/assets/delivery-infographic-first-pass.mp4',description:'12-секундная живая векторная инфографика на учебных данных трёх пунктов: общий ноль и масштаб 0–30, вычисляемые доли и итог. Последние три секунды неподвижны. Без звука.'},
 'delivery-infographic-data':{beta:true,title:'Баланс доставок · 4 района',settings:barChartSettings,reference:null,audio:true,film:'',
  description:'Столбцы с общей нулевой линией, знаками, дробными значениями, единицей и источником.'},
 'delivery-infographic-eight':{beta:true,title:'Баланс доставок · 8 районов',settings:denseBarChartSettings,reference:null,audio:true,film:'',
  description:'Восемь категорий с длинными подписями. Два одинаковых максимума показаны без выбранного лидера.'},
 'delivery-infographic-sound':{beta:true,title:'Утренние доставки · инфографика со звуком',settings:deliveryInfographicSettings,reference:null,film:'',audio:true,description:'Звуковые акценты при появлении заголовка, росте столбцов, итоговой карточке и выделении лидера.'},
 'cat-picture-story-v3':{title:"Paper cat V3 · ordinary run",settings:catPictureStorySettings,audio:true,reference:null,film:'docs/assets/cat-picture-story-v3.mp4',description:"Current owner-accepted 35-second authored story with upright running, rear heel recovery, shoulder-driven elbow backswing, spatial surfaces and recorded event sounds. Superseded V1/V2 exports are available in Git history."},
 'cat-picture-story-v2':{beta:true,hidden:true,title:"Paper cat V2 · historical spatial study",settings:catPictureStorySettings,audio:true,reference:null,film:'',description:"Historical beta study; its export is available in the v1.0.0 Git snapshot. The current example is cat-picture-story-v3."},
 'cat-picture-story':{beta:true,hidden:true,title:"Paper cat V1 · historical story",settings:catPictureStorySettings,audio:true,reference:null,film:'',description:"Historical beta version; its export is available in the v1.0.0 Git snapshot. The current example is cat-picture-story-v3."},
 'human-chair-neon-confident':{title:"Human · confident — neon",settings:actingSettings('confident'),reference:null,film:'docs/assets/human-chair-neon-confident-v1.mp4',audio:true,description:"An authored confident 8-second sitting scene with opaque cyan forms, colored neon glow and a subtle vector floor reflection. Recorded tile footsteps and wooden-chair creak follow contacts."},
 'human-chair-neon-cautious':{title:"Human · cautious — neon",settings:actingSettings('cautious'),reference:null,film:'docs/assets/human-chair-neon-cautious-v1.mp4',audio:true,description:"An authored cautious 9.5-second sitting scene: chair inspection, guarded hands, a deliberate pause and relaxation after seat contact. Colored glow, floor reflection and recorded contacts."},
 'human-chair-ink':{title:"Human · ink drawing",settings:humanChairInkSettings,reference:null,film:'docs/assets/human-chair-ink-v1.mp4',audio:true,description:"Ink and pencil linework with restrained hatching over the chair action and recorded soundtrack."},
 'human-chair-paper':{title:"Human · cut-paper drawing",settings:humanChairPaperSettings,reference:null,film:'docs/assets/human-chair-paper-v1.mp4',audio:true,description:"Cut-paper pieces with fibers, overlapping layers and soft shadows over the chair action and recorded soundtrack."},
 'human-chair':{beta:true,hidden:true,title:"Human · historical silent V3",settings:humanChairSettings,reference:null,film:'docs/assets/human-chair-v3.mp4',description:"Owner-accepted silent V3, preserved for comparison. The normal gallery uses the recorded-sound version."},
 'human-chair-sound':{beta:true,hidden:true,title:"Human · rejected synthesized sound V1",settings:humanChairSettings,reference:null,film:'',audio:true,description:"Owner-rejected V1: steps and seat sounded sand-like. Rejected export removed from the current checkout; use recorded sound V2. Source retained for regression; numerical passes did not approve sound identity."},
 'human-chair-sound-v2':{title:"Human · chair and recorded sound",settings:humanChairSettings,reference:null,film:'docs/assets/human-chair-sound-v2.mp4',audio:true,description:"Recorded hard-floor footsteps and wooden-chair creak over the accepted chair action. Sources, licenses and preparation are listed in the SFX catalog."},
 'black-cat-chair':{title:'Black cat · chair climb',settings:blackCatChairSettings,reference:null,film:'docs/assets/black-cat-chair-v3.mp4',description:'A whole-reference authored vector mascot walks, grips and climbs a red chair, sits, jumps down onto four paws and rises.'},
 'motion-foundations':{beta:true,title:'Motion foundations · mechanical study',settings:motionFoundationsSettings,reference:null,film:'docs/assets/motion-foundations.mp4',description:'Pre-1.0 beta mechanics study, not a finished character film: controlled transfer path, finitely damped pointer, strict locked contact/joint bounds and a separately marked rejected target.'},
 ...Object.fromEntries(carrierVariants.map(v=>[v.key,{hidden:true,title:v.title,settings:ivoryCarrierSettings,reference:null,film:'',description:'Owner-accepted finite size variant of the same box-transfer scene (29 October 2026). Preserved official movies are local QA artifacts; use live code preview here.'}])),
 'ivory-carrier':{title:'Ivory carrier · box transfer',settings:ivoryCarrierSettings,reference:null,film:'',description:'Owner-accepted box transfer and eight finite size variants (29 October 2026). Preserved official movies remain in local QA; use live Player or direct preview here.'},
 'carrier-surface-sound':{beta:true,title:'Перенос коробки · дерево и плитка',settings:ivoryCarrierSettings,reference:null,film:'',audio:true,description:'Записанные шаги меняются на стыке пола, а постановка коробки привязана к касанию скамьи.'},
 'carrier-material-sound':{beta:true,title:'Перенос коробки · три покрытия',settings:ivoryCarrierSettings,reference:null,film:'',audio:true,description:'Одна обувь на дереве, плитке и бетоне, со звуком постановки коробки.'},
 'carrier-material-room-sound':{beta:true,title:'Перенос коробки · фон помещения',settings:ivoryCarrierSettings,
  reference:null,film:'',audio:true,description:'Шаги и коробка на фоне помещения. В Player доступно сравнение с версией без фона.'},
  'serious-boar-v2':{beta:true,title:"Boar B · beta authoring study",settings:seriousBoarV2Settings,
    film:'docs/assets/serious-boar-v2.mp4',reference:null,
    description:"Pre-1.0 beta study: an independent authored implementation using shared ownership, contact and limb helpers. The whole video reference is private and excluded; runtime uses code."},
  'pink-monkey':{title:'Pink monkey · escalator',settings:pinkMonkeySettings,
    film:'docs/assets/demo-v5.mp4',reference:'reference/pink-monkey-reference.png',
    description:'Walk, turn, board, ride and scratch the nose. The preserved first film.'},
  'amber-robot-25d':{beta:true,title:'Янтарный робот · 2,5D',settings:amberRobot25dSettings,film:'docs/assets/amber-robot-25d.mp4',reference:'reference/amber-robot/design.svg',description:'Робот берёт лейку со скамьи и дважды поливает открытый грунт. Боковой проезд показывает глубину скамьи, горшка и мастерской.'},
 'amber-robot-25d-sound':{beta:true,title:'Янтарный робот · полив со звуком',settings:amberRobot25dSettings,reference:null,film:'',audio:true,description:'Два полива с раздельными фазами струи, попадания и затухания.'},
  'amber-robot':{title:'Amber robot · a little care',settings:amberRobotSettings,
    film:'docs/assets/amber-robot-v2.mp4',reference:'reference/amber-robot/design.svg',
    description:'Take the watering can, pour twice, return it, release and hold. A second authored example through the same API.'},
  'serious-boar':{beta:true,hidden:true,title:"Boar A · preserved original",settings:seriousBoarSettings,
    film:'',reference:null,
    description:"Historical beta trial; its export and A/B comparison are available in the v1.0.0 Git snapshot. The whole owner input is private and excluded."},
} as const;
