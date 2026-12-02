import type {AudioCue} from '../audio/timeline';
import {carrierFloorTop,carrierSole} from '../examples/ivory-carrier/scene';
import {
  carrierAudio,carrierFootfalls,carrierMaterialFloor,carrierMaterialNames,carrierMaterialScene,
  carrierSurfaceAt,type CarrierMaterial,
} from '../examples/sound-stage';

const materials = ['wood','tile','concrete'] as const;
const colors: Record<CarrierMaterial,string> = {wood:'#ffcb8d',tile:'#a8dcf4',concrete:'#baefcf'};
const footNames = ['Ближняя стопа','Дальняя стопа'];
const stepSounds = new Map(carrierAudio.cues.map(cue=>[cue.id,cue]));
const attackOf = (cue:AudioCue) => cue.from+(cue.attackOffset??0);
const fileName = (cue:AudioCue) => cue.file.split('/').at(-1);

export function carrierReviewAt(frame:number) {
  const pose=carrierMaterialScene.pose(frame/carrierMaterialScene.settings.fps);
  const feet=pose.feet.map((foot,side)=>{
    const sole=carrierSole(foot.position,pose.design.heightScale);
    return {side,sole,planted:foot.planted,material:carrierSurfaceAt(sole.centre[0]),
      crossesSeam:carrierSurfaceAt(sole.left)!==carrierSurfaceAt(sole.right)};
  });
  const contact=carrierFootfalls.find(step=>step.frame===frame);
  const activeCues=carrierAudio.cues.filter(cue=>frame>=cue.from&&frame<cue.from+cue.durationInFrames);
  return {feet,contact,activeCues};
}

export function drawCarrierReview(g:CanvasRenderingContext2D, frame:number) {
  const {feet,contact}=carrierReviewAt(frame);
  const {tileFrom,concreteFrom}=carrierMaterialFloor;
  g.save();
  g.lineCap='round';
  g.font='600 25px system-ui';
  for(const [x,material] of [[tileFrom,'tile'],[concreteFrom,'concrete']] as const) {
    g.setLineDash([6,8]);
    g.beginPath();
    g.moveTo(x,carrierFloorTop);
    g.lineTo(x,g.canvas.height);
    g.lineWidth=3;
    g.strokeStyle=colors[material];
    g.stroke();
  }
  g.setLineDash([]);
  const labelY=g.canvas.height-20;
  for(const [x,material] of [[22,'wood'],[tileFrom+16,'tile'],[concreteFrom+16,'concrete']] as const) {
    g.fillStyle='#19282d';
    g.fillRect(x-8,labelY-24,g.measureText(carrierMaterialNames[material]).width+16,31);
    g.fillStyle=colors[material];
    g.fillText(carrierMaterialNames[material],x,labelY);
  }
  for(const foot of [...feet].reverse()) {
    const {left,right,centre:[x,y]}=foot.sole;
    g.strokeStyle=foot.planted?colors[foot.material]:'#e4e6dc';
    g.fillStyle=g.strokeStyle;
    g.lineWidth=foot.side===contact?.side?5:3;
    g.setLineDash(foot.planted?[]:[4,5]);
    g.beginPath();
    g.moveTo(left,y+4);
    g.lineTo(right,y+4);
    g.stroke();
    if(foot.planted) {
      g.beginPath();
      g.arc(x,y+4,foot.side===contact?.side?7:4,0,Math.PI*2);
      g.fill();
    }
  }
  g.restore();
}

export function CarrierReview({frame,jump}:{frame:number;jump:(frame:number)=>void}) {
  const {feet,contact,activeCues}=carrierReviewAt(frame);
  return <section className="carrier-review" aria-label="Шаги и покрытия" data-carrier-review-frame={frame}>
    <div className="carrier-support">
      {feet.map(foot=><span key={foot.side} data-foot-side={foot.side} data-material={foot.material} data-planted={foot.planted}>
        {footNames[foot.side]} · {foot.planted?carrierMaterialNames[foot.material]:'в воздухе'}
        {foot.planted&&foot.crossesSeam&&' по центру, на стыке'}
      </span>)}
    </div>
    {contact && <strong className="carrier-contact" data-contact={contact.id}>
      Контакт · {footNames[contact.side].toLowerCase()} · {carrierMaterialNames[contact.material]}
    </strong>}
    <ul className="carrier-cues" aria-label="Клипы на кадре">
      {activeCues.length===0 && <li>На этом кадре звуковых клипов нет.</li>}
      {activeCues.map(cue=>{
        const attack=attackOf(cue);
        return <li key={cue.id} data-cue-id={cue.id} data-file={cue.file} data-attack={attack}>
          {cue.label} · {frame===attack?'атака':frame<attack?'до атаки':'после атаки'} · <code>{fileName(cue)}</code>
        </li>;
      })}
    </ul>
    <div className="carrier-steps" aria-label="Кадры контактов">
      {materials.map(material=><div key={material} className="carrier-material">
        <span>{carrierMaterialNames[material]}</span>
        {carrierFootfalls.filter(step=>step.material===material).map(step=>{
          const cue=stepSounds.get(step.id);
          return <button type="button" key={step.id} aria-current={frame===step.frame?'step':undefined}
            title={cue ? (fileName(cue) ?? cue.file):'Запись отсутствует'}
            aria-label={carrierMaterialNames[material]+', кадр '+step.frame}
            onClick={()=>jump(step.frame)}>{step.frame}</button>;
        })}
      </div>)}
    </div>
  </section>;
}
