import {tween} from '../../core/time';
import {deliveryData} from './data';
export const chart={left:125,right:856,zero:549,pixelsPerDelivery:10,centers:[253,488,723],width:126};
export const infographicTiming = {
 title: [0,.7], axes: [.6,1.35], growth: [1.45,4.25], total: [4.6,5.25], accent: [6.4,6.75],
} as const;
export function infographicPose(t:number, data=deliveryData){
 const growth=tween(t,...infographicTiming.growth),accent=tween(t,...infographicTiming.accent)*(1-tween(t,7.65,8.1));
 return {t,title:tween(t,...infographicTiming.title),axis:tween(t,...infographicTiming.axes),growth,totals:tween(t,...infographicTiming.total),accent,
 bars:data.categories.map((c,i)=>({...c,x:chart.centers[i],height:c.value*chart.pixelsPerDelivery*growth,valueShown:Math.round(c.value*growth)}))};
}
export type InfographicPose=ReturnType<typeof infographicPose>;
