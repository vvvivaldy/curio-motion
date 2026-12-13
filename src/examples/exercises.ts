/** Suggested first edits affect only examples, never the runtime or its input records. */
type Exercise = {file:string; match:string; text:string; frame:number};
const lantern:Exercise={file:'lantern-flight/motion.ts',match:'coverDelay:',frame:91,
  text:'Keep the glow alive for three more frames. Change coverDelay from 0 to 3, save, then compare frames 91 and 94. The landing stays at 84.'};
const lift:Exercise={file:'case-transfer/scene.ts',match:'lift=progress',frame:45,
  text:'Make the technician hesitate. Move the start of the lift from 38 to 42, then step through frames 38–53. Check that the hand stays on the handle.'};
const room:Exercise={file:'bookbinder/room-camera.ts',match:',4.75);',frame:72,
  text:'Delay the camera. In cameraForWorkshop change the start from .32 to 1 second. Keep the end at 4.75 and compare the book at frame 72.'};
const sash:Exercise={file:'window-turn/motion.ts',match:'const openAngle=',frame:79,
    text:'Restrict the opening. Change openAngle from 52 to 32 degrees. Compare frame 79 in both views. The metal hinges should stay in place.'};
export const exercises:Readonly<Record<string,Exercise>>={
  'last-page':{file:'last-page/motion.ts',match:'const handoverDelay=',frame:78,
    text:'Set handoverDelay to 4. The glance, receiving fingers and tap follow the handover from frame 78 to 82. First light stays at 101.'},
  'window-turn':sash,'window-turn-side':sash,
  'case-transfer-light':{file:'case-transfer/weight-motion.ts',match:'const lift=',frame:46,
    text:'Compare the loaded case at frame 46. The empty one is already up. Switch to the loaded version and change hesitation there.'},
  'raindrop':{file:'raindrop/motion.ts',match:'const peelDelay=',frame:66,
    text:'Give the drop longer to decide. Set peelDelay to 5. The glass holds on for five more frames before the stretch begins. The snap stays at 77.'},
  'lantern-flight':lantern,'lantern-flight-room':lantern,
  'case-transfer-heavy':{file:'case-transfer/weight-motion.ts',match:'const hesitation=',frame:46,
    text:'Give the lift three more frames of anticipation. Set hesitation to 3. The grip stays at 28, the load lands at 92 and both boots stay planted.'},
  'case-transfer':lift,'case-transfer-sound':lift,
  'bookbinder-workshop-finish':room,'bookbinder-workshop-sound':room,
};
