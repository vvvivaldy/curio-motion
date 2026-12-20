import {northStarScene} from './north-star/scene';
import {portTicketScene} from './port-ticket/scene';
import {tideMarkScene} from './tide-mark/scene';
import {tideMarkSound} from './tide-mark/sound';
import {pageFollowScene} from './page-follow/scene';
import {pageFollowSound} from './page-follow/sound';
import {signalKeeperScene} from './signal-keeper/scene';
import {sharpScene,focusScene} from './signal-keeper/lens';
import {sharpSound,focusSound,keeperSound} from './signal-keeper/sound';
import {chimeBenchScene} from './chime-bench/scene';
import {chimeSound} from './chime-bench/sound';
import {lastPageSound} from './last-page/sound';
import {lastPageScene} from './last-page/scene';
import {frontSound,sideSound} from './window-turn/sound';
import {windowTurnScene,windowSideScene} from './window-turn/scene';
import {dropSound} from './raindrop/sound';
import {raindropScene} from './raindrop/scene';
import {heavyCase,lightCase} from './case-transfer/weight-scene';
import {heavyStudy,lightStudy} from './case-transfer/weight-sound';
import {lanternFlightScene} from './lantern-flight/scene';
import {lanternScreenSound,lanternRoomSound} from './lantern-flight/sound';
import {greenhouseVentScene} from './greenhouse-vent/scene';
import {craftYardScene} from './craft-yard/scene';
import {caseTransferScene} from './case-transfer/scene';
import {riverSamplingScene} from './river-sampling/scene';
import {riverAudio,RiverSamplingSound} from './river-sampling/sound';
import {rainStationScene} from './rain-station/scene';
import {windowGustScene} from './window-gust/scene';
import {windowGustAudio,WindowGustSound} from './window-gust/sound';
import {harborWeatherScene} from './harbor-weather/scene';
import {millWeatherScene} from './mill-weather/scene';
import {forgeGlowScene} from './forge-glow/scene';
import {stoneYardScene} from './stone-yard/scene';
import {robotDropStudyScene} from './robot-drop-study/scene';
import {AmberRobot25dSound, CarrierMaterialRoomSound, CarrierMaterialSound, DeliveryInfographicDataSound, DeliveryInfographicEightSound, DeliveryInfographicSound, carrierAudio, carrierTileChoices, carrierMaterialScene, carrierRoomAudio, deliveryAudio, MorningDeliverySound, robotAudio, WorkshopDoorSound} from './sound-stage';
import {eightDistrictsChartAudio, regionalChartAudio, regionalCardChoices} from './delivery-infographic/foley';
import {workshopDoorScene} from './workshop-door/scene';
import {yardCraneScene} from './yard-crane/scene';
import {craneAudio,YardCraneSound} from './yard-crane/sound';
import {lighthouseRoundScene} from './lighthouse-round/scene';
import {handMotionStudyScene} from './hand-motion-study/scene';
import {bookbinderHandoffScene,bookbinderWorkshopFinishScene} from './bookbinder/handoff-scene';
import {bookbinderAudio,BookbinderWorkshopSound,BookbinderWorkshopSoundFlat} from './bookbinder/workshop-sound';
import {bookbinderPressScene} from './bookbinder/press-scene';
import {bookbinderRoomStepScene} from './bookbinder/room-step-scene';
import {bookbinderRoomCameraScene,bookbinderRoomLensTrialsScene,bookbinderRoomWalkScene} from './bookbinder/room-camera-scene';
import {bookbinderRoomMatrixScene,bookbinderRoomScene} from './bookbinder/room-scene';
import {bookbinderMaterialsScene} from './bookbinder/materials-scene';
import {bookbinderJumpStudyScene} from './bookbinder/jump-study-scene';
import {bookbinderLandingStudyScene} from './bookbinder/landing-study-scene';
import {bookbinderLongJumpScene} from './bookbinder/long-jump-scene';
import {bookbinderForwardJumpScene, bookbinderJumpScene} from './bookbinder/jump-scene';
import {bookbinderGripScene} from './bookbinder/grip-scene';
import {bookbinderScene} from './bookbinder/scene';
import {raccoonCourierScene} from './raccoon-courier/scene';
import {scene as novemberCancelledScene} from './november-cancelled/reel';
import {NovemberCancelled} from './november-cancelled/sound';
import {morningDeliveryScene} from './morning-delivery/scene';
import {MorningDelivery} from './morning-delivery/sound';
import {RaccoonCourier} from './raccoon-courier/sound';
import {deliveryInfographicScene} from './delivery-infographic/scene';
import {eightDistrictsChartScene,regionalChartScene} from './delivery-infographic/chart-scene';
import {CatPictureStoryV3} from './cat-picture-story/sound-v3';
import {catPictureStoryV3Scene} from './cat-picture-story/scene-v3';
import {CatPictureStoryV2} from './cat-picture-story/spatial-sound';
import {catPictureStoryV2Scene} from './cat-picture-story/spatial-scene';
import {CatPictureStory} from './cat-picture-story/sound';
import {catPictureStoryScene} from './cat-picture-story/scene';
import {confidentNeonScene,cautiousNeonScene} from './human-chair-neon/scene';
import {HumanChairNeonConfident,HumanChairNeonCautious} from './human-chair-neon/sound';
import {humanChairInkScene} from './human-chair-art/ink';
import {humanChairPaperScene} from './human-chair-art/paper';
import {HumanChairInk,HumanChairPaper} from './human-chair-art/sound';
import {HumanChairSoundV2} from './human-chair-sound-v2/sound';
import {HumanChairSound} from './human-chair-sound/sound';
import {humanChairScene} from './human-chair/scene';
import {blackCatChairScene} from './black-cat-chair/scene';
import {motionFoundationsScene} from './motion-foundations/scene';
import {carrierVariants} from './ivory-carrier/variants';
import {ivoryCarrierScene,createCarrierScene} from './ivory-carrier/scene';
import {carrierSurfaceSoundScene,CarrierSurfaceSound} from './ivory-carrier/surface-sound';
import {createPixiStage,type SceneDefinition,type StageOptions} from '../core/stage';
import {pinkMonkeyScene} from './pink-monkey/scene';
import {amberRobotScene} from './amber-robot/scene';
import {amberRobot25dScene} from './amber-robot-25d/scene';
import {seriousBoarV2Scene} from './serious-boar-v2/scene';
import {seriousBoarScene} from './serious-boar/scene';
import {createRemotionScene} from '../remotion/create-scene';
import {rainStationAudio,RainStationSound,RainStationSoundFlat} from './rain-station/sound';
import {craftYardAudio,CraftYardSound,CraftYardSoundFlat} from './craft-yard/sound';
import {caseTransferAudio,CaseTransferSound} from './case-transfer/sound';
import {stoneYardAudio,StoneYardSound} from './stone-yard/sound';
import {SpaceCutSound,SpaceCutSoundFlat,spaceCutAudio,spaceCutScene} from './sound-trials/space-cut';
import {VoiceMixSound,VoiceMixSoundFlat,voiceMixAudio} from './sound-trials/voice-mix';
function entry<P,D>(id:string,scene:SceneDefinition<P,D>){
 return {id,settings:scene.settings,pose:scene.pose,Component:createRemotionScene(scene),createStage:(host:HTMLElement,options?:StageOptions)=>createPixiStage(host,scene,options)};
}
// Demo registration stays outside core. All preview/export entry points select
// the same typed scene; a third example needs no new renderer branch.
export const scenes={
 'north-star': entry('NorthStar', northStarScene),
 'port-ticket': entry('PortTicket', portTicketScene),
 'tide-mark': {...entry('TideMark', tideMarkScene), ...tideMarkSound},
 'signal-keeper':{...entry('SignalKeeper',signalKeeperScene),...keeperSound},
 'harbor-sharp':{...entry('HarborSharp',sharpScene),...sharpSound},
 'harbor-focus':{...entry('HarborFocus',focusScene),...focusSound},
 'page-follow':{...entry('PageFollow',pageFollowScene),...pageFollowSound},
 'last-page':{...entry('LastPage',lastPageScene),...lastPageSound},
 'chime-bench':{...entry('ChimeBench',chimeBenchScene),...chimeSound},
 'window-turn':{...entry('WindowTurn',windowTurnScene),...frontSound},
 'window-turn-side':{...entry('WindowTurnSide',windowSideScene),...sideSound},
 'raindrop':{...entry('Raindrop',raindropScene),...dropSound},
 'lantern-flight':{...entry('LanternFlight',lanternFlightScene),...lanternScreenSound},
 'lantern-flight-room':{...entry('LanternFlightRoom',lanternFlightScene),...lanternRoomSound},
 'workshop-door':entry('WorkshopDoor',workshopDoorScene),
 'workshop-door-sound':{...entry('WorkshopDoorSound',workshopDoorScene),Component:WorkshopDoorSound},
 'window-gust':entry('WindowGust',windowGustScene),
 'window-gust-sound':{...entry('WindowGustSound',windowGustScene),Component:WindowGustSound,audioReview:windowGustAudio},
 'harbor-weather':entry('HarborWeather',harborWeatherScene),
 'mill-weather':entry('MillWeather',millWeatherScene),
 'forge-glow':entry('ForgeGlow',forgeGlowScene),
 'greenhouse-vent':entry('GreenhouseVent',greenhouseVentScene),
 'craft-yard':entry('CraftYard',craftYardScene),
 'craft-yard-sound':{...entry('CraftYardSound',craftYardScene),Component:CraftYardSound,audioReview:craftYardAudio},
 'craft-yard-sound-flat':{...entry('CraftYardSoundFlat',craftYardScene),Component:CraftYardSoundFlat},
 'case-transfer-light':{...entry('CaseTransferLight',lightCase),...lightStudy},
 'case-transfer-heavy':{...entry('CaseTransferHeavy',heavyCase),...heavyStudy},
 'case-transfer':entry('CaseTransfer',caseTransferScene),
 'case-transfer-sound':{...entry('CaseTransferSound',caseTransferScene),Component:CaseTransferSound,audioReview:caseTransferAudio},
 'river-sampling':entry('RiverSampling',riverSamplingScene),
 'river-sampling-sound':{...entry('RiverSamplingSound',riverSamplingScene),Component:RiverSamplingSound,audioReview:riverAudio},
 'rain-station':entry('RainStation',rainStationScene),
 'rain-station-sound':{...entry('RainStationSound',rainStationScene),Component:RainStationSound,audioReview:rainStationAudio},
 'rain-station-sound-flat':{...entry('RainStationSoundFlat',rainStationScene),Component:RainStationSoundFlat},
 'stone-yard':entry('StoneYard',stoneYardScene),
 'stone-yard-sound':{...entry('StoneYardSound',stoneYardScene),Component:StoneYardSound,audioReview:stoneYardAudio},
 'robot-drop-study':entry('RobotDropStudy',robotDropStudyScene),
 'yard-crane':entry('YardCrane',yardCraneScene),
 'yard-crane-sound':{...entry('YardCraneSound',yardCraneScene),Component:YardCraneSound,audioReview:craneAudio},
 'space-cut-sound':{...entry('SpaceCutSound',spaceCutScene),Component:SpaceCutSound,audioReview:spaceCutAudio},
 'space-cut-sound-flat':{...entry('SpaceCutSoundFlat',spaceCutScene),Component:SpaceCutSoundFlat},
 'voice-mix-sound':{...entry('VoiceMixSound',yardCraneScene),Component:VoiceMixSound,audioReview:voiceMixAudio},
 'voice-mix-sound-flat':{...entry('VoiceMixSoundFlat',yardCraneScene),Component:VoiceMixSoundFlat},
 'lighthouse-round':entry('LighthouseRound',lighthouseRoundScene),
 'hand-motion-study':entry('HandMotionStudy',handMotionStudyScene),
 'bookbinder-workshop-finish':entry('BookbinderWorkshopFinish',bookbinderWorkshopFinishScene),
 'bookbinder-workshop-sound':{...entry('BookbinderWorkshopSound',bookbinderWorkshopFinishScene),
  Component:BookbinderWorkshopSound,audioReview:bookbinderAudio},
 'bookbinder-workshop-sound-flat':{...entry('BookbinderWorkshopSoundFlat',bookbinderWorkshopFinishScene),
  Component:BookbinderWorkshopSoundFlat},
 'bookbinder-handoff':entry('BookbinderHandoff',bookbinderHandoffScene),
 'bookbinder-press':entry('BookbinderPress',bookbinderPressScene),
 'bookbinder-room-step':entry('BookbinderRoomStep',bookbinderRoomStepScene),
 'bookbinder-room-camera':entry('BookbinderRoomCamera',bookbinderRoomCameraScene),
 'bookbinder-room-lens':entry('BookbinderRoomLens',bookbinderRoomLensTrialsScene),
 'bookbinder-room-walk':entry('BookbinderRoomWalk',bookbinderRoomWalkScene),
 'bookbinder-room':entry('BookbinderRoom',bookbinderRoomScene),
 'bookbinder-room-matrix':entry('BookbinderRoomMatrix',bookbinderRoomMatrixScene),
 'bookbinder-materials':entry('BookbinderMaterials',bookbinderMaterialsScene),
 'bookbinder-long-jump':entry('BookbinderLongJump',bookbinderLongJumpScene),
 'bookbinder-jump-study':entry('BookbinderJumpStudy',bookbinderJumpStudyScene),
 'bookbinder-landing-study':entry('BookbinderLandingStudy',bookbinderLandingStudyScene),
 'bookbinder-forward-jump':entry('BookbinderForwardJump',bookbinderForwardJumpScene),
 'bookbinder-jump':entry('BookbinderJump',bookbinderJumpScene),
 'bookbinder-grip':entry('BookbinderGrip',bookbinderGripScene),
 'bookbinder-trial':entry('BookbinderTrial',bookbinderScene),
 'november-cancelled':{...entry('NovemberCancelled',novemberCancelledScene),Component:NovemberCancelled},
 'morning-delivery':{...entry('MorningDelivery',morningDeliveryScene),Component:MorningDelivery},
 'morning-delivery-sound':{...entry('MorningDeliverySound',morningDeliveryScene),Component:MorningDeliverySound,audioReview:deliveryAudio},
 'raccoon-courier':{...entry('RaccoonCourier',raccoonCourierScene),Component:RaccoonCourier},
 'delivery-infographic':entry('DeliveryInfographic',deliveryInfographicScene),
 'delivery-infographic-data':{...entry('DeliveryInfographicData',regionalChartScene),Component:DeliveryInfographicDataSound,audioReview:regionalChartAudio,soundChoices:regionalCardChoices},
 'delivery-infographic-eight':{...entry('DeliveryInfographicEight',eightDistrictsChartScene),Component:DeliveryInfographicEightSound,audioReview:eightDistrictsChartAudio},
 'delivery-infographic-sound':{...entry('DeliveryInfographicSound',deliveryInfographicScene),Component:DeliveryInfographicSound},
 'cat-picture-story-v3':{...entry('CatPictureStoryV3',catPictureStoryV3Scene),Component:CatPictureStoryV3},
 'cat-picture-story-v2':{...entry('CatPictureStoryV2',catPictureStoryV2Scene),Component:CatPictureStoryV2},
 'cat-picture-story':{...entry('CatPictureStory',catPictureStoryScene),Component:CatPictureStory},
 'human-chair-neon-confident':{...entry('HumanChairNeonConfident',confidentNeonScene),Component:HumanChairNeonConfident},
 'human-chair-neon-cautious':{...entry('HumanChairNeonCautious',cautiousNeonScene),Component:HumanChairNeonCautious},
 'human-chair-ink':{...entry('HumanChairInk',humanChairInkScene),Component:HumanChairInk},
 'human-chair-paper':{...entry('HumanChairPaper',humanChairPaperScene),Component:HumanChairPaper},
 'human-chair':entry('HumanChair',humanChairScene),
 'human-chair-sound':{...entry('HumanChairSound',humanChairScene),Component:HumanChairSound},
 'human-chair-sound-v2':{...entry('HumanChairSoundV2',humanChairScene),Component:HumanChairSoundV2},
 'black-cat-chair':entry('BlackCatChair',blackCatChairScene),
 'motion-foundations':entry('MotionFoundations',motionFoundationsScene),
 ...Object.fromEntries(carrierVariants.map(v=>[v.key,entry(v.id,createCarrierScene(v.design))])),
 'ivory-carrier':entry('IvoryCarrier',ivoryCarrierScene),
 'carrier-surface-sound':{...entry('CarrierSurfaceSound',carrierSurfaceSoundScene),Component:CarrierSurfaceSound},
 'carrier-material-sound':{...entry('CarrierMaterialSound',carrierMaterialScene),Component:CarrierMaterialSound,audioReview:carrierAudio,soundChoices:carrierTileChoices},
 'carrier-material-room-sound':{...entry('CarrierMaterialRoomSound',carrierMaterialScene),
  Component:CarrierMaterialRoomSound,audioReview:carrierRoomAudio},
 'pink-monkey':entry('PinkMonkey',pinkMonkeyScene),
 'amber-robot-25d':entry('AmberRobot25d',amberRobot25dScene),
 'amber-robot-25d-sound':{...entry('AmberRobot25dSound',amberRobot25dScene),Component:AmberRobot25dSound,audioReview:robotAudio},
 'amber-robot':entry('AmberRobot',amberRobotScene),
 'serious-boar':entry('SeriousBoar',seriousBoarScene),
 'serious-boar-v2':entry('SeriousBoarV2',seriousBoarV2Scene),
} as const;
