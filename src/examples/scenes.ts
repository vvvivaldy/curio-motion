import {greenhouseVentScene} from './greenhouse-vent/scene';
import {craftYardScene} from './craft-yard/scene';
import {rainStationScene} from './rain-station/scene';
import {windowGustScene} from './window-gust/scene';
import {harborWeatherScene} from './harbor-weather/scene';
import {millWeatherScene} from './mill-weather/scene';
import {forgeGlowScene} from './forge-glow/scene';
import {stoneYardScene} from './stone-yard/scene';
import {robotDropStudyScene} from './robot-drop-study/scene';
import {workshopDoorScene} from './workshop-door/scene';
import {yardCraneScene} from './yard-crane/scene';
import {lighthouseRoundScene} from './lighthouse-round/scene';
import {handMotionStudyScene} from './hand-motion-study/scene';
import {bookbinderHandoffScene,bookbinderWorkshopFinishScene} from './bookbinder/handoff-scene';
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
import {createPixiStage,type SceneDefinition} from '../core/stage';
import {pinkMonkeyScene} from './pink-monkey/scene';
import {amberRobotScene} from './amber-robot/scene';
import {amberRobot25dScene} from './amber-robot-25d/scene';
import {seriousBoarV2Scene} from './serious-boar-v2/scene';
import {seriousBoarScene} from './serious-boar/scene';
import {createRemotionScene} from '../remotion/create-scene';
function entry<P,D>(id:string,scene:SceneDefinition<P,D>){
 return {id,settings:scene.settings,pose:scene.pose,Component:createRemotionScene(scene),createStage:(host:HTMLElement)=>createPixiStage(host,scene)};
}
// Demo registration stays outside core. All preview/export entry points select
// the same typed scene; a third example needs no new renderer branch.
export const scenes={
 'workshop-door':entry('WorkshopDoor',workshopDoorScene),
 'window-gust':entry('WindowGust',windowGustScene),
 'harbor-weather':entry('HarborWeather',harborWeatherScene),
 'mill-weather':entry('MillWeather',millWeatherScene),
 'forge-glow':entry('ForgeGlow',forgeGlowScene),
 'greenhouse-vent':entry('GreenhouseVent',greenhouseVentScene),
 'craft-yard':entry('CraftYard',craftYardScene),
 'rain-station':entry('RainStation',rainStationScene),
 'stone-yard':entry('StoneYard',stoneYardScene),
 'robot-drop-study':entry('RobotDropStudy',robotDropStudyScene),
 'yard-crane':entry('YardCrane',yardCraneScene),
 'lighthouse-round':entry('LighthouseRound',lighthouseRoundScene),
 'hand-motion-study':entry('HandMotionStudy',handMotionStudyScene),
 'bookbinder-workshop-finish':entry('BookbinderWorkshopFinish',bookbinderWorkshopFinishScene),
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
 'raccoon-courier':{...entry('RaccoonCourier',raccoonCourierScene),Component:RaccoonCourier},
 'delivery-infographic':entry('DeliveryInfographic',deliveryInfographicScene),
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
 'pink-monkey':entry('PinkMonkey',pinkMonkeyScene),
 'amber-robot-25d':entry('AmberRobot25d',amberRobot25dScene),
 'amber-robot':entry('AmberRobot',amberRobotScene),
 'serious-boar':entry('SeriousBoar',seriousBoarScene),
 'serious-boar-v2':entry('SeriousBoarV2',seriousBoarV2Scene),
} as const;
