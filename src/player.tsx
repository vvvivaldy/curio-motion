import {StageContext} from './remotion/create-scene';
import {takeGroups} from './audio/choice';
import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player, type PlayerRef} from '@remotion/player';
import {scenes} from './examples/scenes';
import {examples} from './examples/metadata';
import {exampleChoice,previewFrame,previewRenderer} from './example-choice';
import {FrameReview} from './player/frame-review';
import {SoundReview} from './player/sound-review';
import {ChartTransport, chartPlaybackRates} from './player/chart-transport';
import {SoundChoicePanel} from './player/sound-choice-panel';
import {Icon} from './player/icons';
import './player/workspace.css';

const example = exampleChoice(location.search);
const entry = scenes[example];
const {settings, Component: Scene} = entry;
const groups = 'soundChoices' in entry && entry.soundChoices ? takeGroups(entry.soundChoices) : [];
const requested = new URLSearchParams(location.search).get('sound');
const firstGroup = Math.max(0,groups.findIndex(group=>group.original.id===requested));
const initialFrame=previewFrame(location.search,settings.durationInFrames,
  requested && groups[firstGroup]?.original.id===requested ? groups[firstGroup].original.from+(groups[firstGroup].original.attackOffset??0) : 0);
const program = 'audioReview' in entry ? entry.audioReview : undefined;
const names = {choice:'Подбор звука', frame:'Заметки', mix:'Микс'};
type Tool = keyof typeof names;
const tools: Tool[] = [...(groups.length ? ['choice' as const] : []), 'frame', ...(program ? ['mix' as const] : [])];
const sceneOptions = Object.entries(examples).filter(([id, scene]) => id === example || !('hidden' in scene && scene.hidden));

function Preview() {
  const [activeGroup,changeGroup]=useState(firstGroup);
  const choices=groups[activeGroup];
  const eventFrame=choices && choices.original.from+(choices.original.attackOffset??0);

  const player = useRef<PlayerRef>(null);
  const [rate, setRate] = useState(1);
  const [tool, setTool] = useState<Tool>(choices ? 'choice' : 'frame');
  const [expanded, setExpanded] = useState(Boolean(choices));
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [menu, setMenu] = useState(false);
  const menuRoot = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    Object.assign(window, {curioPlayer: player.current});
  }, []);
  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: PointerEvent) => {
      if (!menuRoot.current?.contains(event.target as Node)) setMenu(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenu(false); menuButton.current?.focus(); }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape); };
  }, [menu]);
  function showTool(next: Tool) {
    player.current?.pause();
    setTool(next);
    setExpanded(true);
  }
  function showEvent() {
    showTool('choice');
    if (eventFrame !== undefined) player.current?.seekTo(eventFrame);
  }
  const frameSearch=()=>'?example='+example+'&frame='+(player.current?.getCurrentFrame()??initialFrame);
  const transport = <ChartTransport player={player} lastFrame={settings.durationInFrames - 1} fps={settings.fps}
    rate={rate} onRate={setRate} cue={choices && eventFrame !== undefined ? {frame:eventFrame, label:choices.label, open:showEvent} : undefined}/>;
  const frameMode = expanded && tool === 'frame';
  const screen = <FrameReview transport={transport} panel={panel} enabled={frameMode}
    scene={example} revision={__CURIO_REVIEW_REVISION__} settings={settings} player={player}>
    <Player ref={player} component={Scene} durationInFrames={settings.durationInFrames} fps={settings.fps}
      initialFrame={initialFrame}
      numberOfSharedAudioTags={8} compositionWidth={settings.width} compositionHeight={settings.height}
      controls={false} spaceKeyToPlayOrPause={false} clickToPlay={!frameMode} loop allowFullscreen={false} playbackRate={rate} showPlaybackRateControl={[...chartPlaybackRates]}
      errorFallback={({error}) => <p role="alert" className="review-player-error">{
        /simultaneously mount .*Audio/i.test(error.message)
          ? 'Слишком много одновременных звуков. Player поддерживает до восьми активных звуковых клипов.'
          : 'Player не смог открыть сцену. ' + error.message
      }</p>} style={{width:'100%', aspectRatio:settings.width + ' / ' + settings.height}}/>
  </FrameReview>;
  const reviewed = program ? <SoundReview program={program} player={player} fps={settings.fps}
    panel={panel} open={expanded && tool === 'mix'}>{screen}</SoundReview> : screen;
  return <>
    <header className="appbar">
      <div className="brand"><span className="brand-mark" aria-hidden="true"><i/><i/><i/></span>Curio Motion</div>
      <label className="scene-picker"><span>Сцена</span>
        <span className="scene-field"><select aria-label="Выбрать сцену" value={example} onChange={event => {
          const url = new URL(location.href);
          url.searchParams.set('example', event.target.value);
          url.searchParams.delete('sound');
          url.searchParams.delete('frame');
          location.assign(url.href);
        }}>{[false, true].map(beta => <optgroup key={String(beta)} label={beta ? 'Экспериментальные сцены' : 'Сцены'}>
          {sceneOptions.filter(([, item]) => Boolean('beta' in item && item.beta) === beta)
            .map(([id, item]) => <option key={id} value={id}>{item.title}</option>)}
        </optgroup>)}</select><Icon name="chevron"/></span>
      </label>
      <div className="header-actions">
        <button type="button" className="panel-toggle" aria-label={expanded ? 'Скрыть панель' : 'Открыть инструменты'}
          aria-expanded={expanded} aria-controls="inspector" onClick={() => { player.current?.pause(); setExpanded(!expanded); }}>
          <Icon name="panel"/><span>Инструменты</span>
        </button>
        <div className="more-wrap" ref={menuRoot}>
          <button type="button" ref={menuButton} className="icon-btn" aria-label="Другие способы просмотра"
            aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="more"/></button>
          {menu && <nav aria-label="Другие способы просмотра" className="more-menu">
            <a id="viewer-link" href={'viewer.html'+frameSearch()}
              onClick={event=>{event.currentTarget.href='viewer.html'+frameSearch();}}>Исходники и кадр</a>
            <a id="direct-link" href={'index.html'+frameSearch()}
              onClick={event=>{event.currentTarget.href='index.html'+frameSearch();}}>Просмотр в Pixi</a>
          </nav>}
        </div>
      </div>
    </header>
    <main className="workspace" data-inspector={expanded}>
      <section className="monitor" aria-label="Предпросмотр сцены">
        {choices ? <SoundChoicePanel composition={entry.id} groups={groups} index={activeGroup} changeGroup={changeGroup}
          hasMusic={!!program?.cues.some(cue=>cue.role==='music')} player={player} settings={settings}
          panel={panel} open={expanded && tool === 'choice'}>{reviewed}</SoundChoicePanel> : reviewed}
      </section>
      <aside className="inspector" id="inspector" hidden={!expanded}>
        <nav className="tool-switch" aria-label="Инструменты сцены">{tools.map(value =>
          <button key={value} type="button" aria-pressed={tool === value} onClick={() => showTool(value)}>{names[value]}</button>)}</nav>
        <div className="tool-content" ref={setPanel}/>
      </aside>
    </main>
  </>;
}
createRoot(document.querySelector('#player')!).render(<StageContext.Provider value={previewRenderer(location.search)}><Preview/></StageContext.Provider>);
