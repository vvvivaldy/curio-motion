import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {lastPageSound} from '../last-page/sound';
import {pageFollowScene} from './scene';

const Picture=createRemotionScene(pageFollowScene);
const {audioReview,soundChoices}=lastPageSound;
export const pageFollowSound={audioReview,soundChoices,
  Component:()=> <><Picture/><AudioTrack {...audioReview} premountFor={8}/></>};
