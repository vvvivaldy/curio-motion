import {registerRoot,Composition} from 'remotion';
import {StageContext} from 'curio-motion/remotion';
import type {RendererInfo} from 'curio-motion/pixi';
import {films} from './films';

const onReady=(info:RendererInfo)=>console.log('CURIO_RENDERER '+JSON.stringify(info));
const components=films.map(({id,Component,settings})=>{
  const Picture=()=><StageContext.Provider value={{onReady}}><Component/></StageContext.Provider>;
  return <Composition key={id} id={id} component={Picture} {...settings}/>;
});
registerRoot(()=><>{components}</>);
