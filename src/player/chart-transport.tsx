import {useEffect, useState, type CSSProperties, type RefObject} from 'react';
import type {PlayerRef} from '@remotion/player';
import {Icon} from './icons';

export const chartPlaybackRates = [.5, 1, 1.5, 2] as const;

interface Props {
  player: RefObject<PlayerRef>;
  lastFrame: number;
  fps: number;
  rate: number;
  onRate: (value: number) => void;
  cue?: {frame: number; label: string; open: () => void};
}

function clock(seconds: number, precision = false) {
  const centiseconds = Math.round(seconds * 100);
  const minutes = Math.floor(centiseconds / 6000);
  const whole = String(Math.floor(centiseconds / 100) % 60).padStart(2, '0');
  return minutes + ':' + whole + (precision ? ',' + String(centiseconds % 100).padStart(2, '0') : '');
}

export function ChartTransport({player, lastFrame, fps, rate, onRate, cue}: Props) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  useEffect(() => {
    const instance = player.current;
    if (!instance) return;
    const play = () => setPlaying(true);
    const pause = () => setPlaying(false);
    const update = ({detail}: {detail: {frame: number}}) => setFrame(detail.frame);
    const updateVolume = ({detail}: {detail: {volume:number}}) => setVolume(detail.volume);
    const updateMute = ({detail}: {detail: {isMuted:boolean}}) => setMuted(detail.isMuted);
    function onKey(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.repeat || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
      if ((event.target as HTMLElement)?.closest('button, input, textarea, select, a, summary, [contenteditable=true]')) return;
      event.preventDefault();
      player.current?.toggle();
    }
    instance.addEventListener('play', play);
    instance.addEventListener('pause', pause);
    instance.addEventListener('ended', pause);
    instance.addEventListener('frameupdate', update);
    instance.addEventListener('volumechange', updateVolume);
    instance.addEventListener('mutechange', updateMute);
    document.addEventListener('keydown', onKey);
    setFrame(instance.getCurrentFrame());
    setPlaying(instance.isPlaying());
    setVolume(instance.getVolume());
    setMuted(instance.isMuted());
    return () => {
      instance.removeEventListener('play', play);
      instance.removeEventListener('pause', pause);
      instance.removeEventListener('ended', pause);
      instance.removeEventListener('frameupdate', update);
      instance.removeEventListener('volumechange', updateVolume);
      instance.removeEventListener('mutechange', updateMute);
      document.removeEventListener('keydown', onKey);
    };
  }, [player]);
  const duration = (lastFrame + 1) / fps;
  return <div className="chart-transport" role="group" aria-label="Воспроизведение сцены">
    <div className="transport-controls">
      <button className="main-play" type="button" aria-label={playing ? 'Пауза' : 'Воспроизвести сцену'}
        title="Воспроизведение / пауза (пробел)" onClick={event => player.current?.toggle(event)}>
        <Icon name={playing ? 'pause' : 'play'}/>
      </button>
      <output className="play-clock" aria-label="Позиция в сцене">{clock(frame / fps, true)} <small>/ {clock(duration)}</small></output>
      <div className="volume-control">
        <button type="button" className="icon-btn" aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          onClick={() => {
            if (muted) {
              if (volume === 0) player.current?.setVolume(1);
              player.current?.unmute();
            } else player.current?.mute();
          }}><Icon name={muted || !volume ? 'muted' : 'speaker'}/></button>
        <input type="range" min="0" max="1" step=".05" aria-label="Громкость" value={muted ? 0 : volume}
          onChange={event => {player.current?.setVolume(Number(event.currentTarget.value)); player.current?.unmute();}}/>
      </div>
      <select value={rate} aria-label="Скорость воспроизведения" onChange={event => onRate(Number(event.currentTarget.value))}>
        {chartPlaybackRates.map(value => <option key={value} value={value}>{String(value).replace('.', ',')}×</option>)}
      </select>
    </div>
    <div className="timeline" style={{'--progress':100 * frame / Math.max(1, lastFrame) + '%'} as CSSProperties}>
      {cue && <button className="timeline-cue" type="button" style={{left:100 * cue.frame / Math.max(1,lastFrame) + '%'}}
        aria-label={'К действию «' + cue.label + '»'} title={cue.label + ' · ' + clock(cue.frame / fps, true)}
        onClick={cue.open}><i/><span>{cue.label}</span></button>}
      <input className="scrubber" type="range" min="0" max={lastFrame} step="1" value={frame} aria-label="Позиция воспроизведения"
        aria-valuetext={clock(frame / fps, true)} onChange={event => {
          const next = Number(event.currentTarget.value);
          setFrame(next);
          player.current?.seekTo(next);
        }}/>
      <div className="ruler" aria-hidden="true">{[0, .25, .5, .75, 1].map(fraction =>
        <span key={fraction}>{clock(duration * fraction)}</span>)}</div>
    </div>
  </div>;
}
