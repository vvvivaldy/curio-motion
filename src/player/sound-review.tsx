import {createPortal} from 'react-dom';
import {useEffect, useState, type ReactNode, type RefObject} from 'react';
import type {PlayerRef} from '@remotion/player';
import {AudioReviewContext} from '../audio/track';
import type {AudioProgram, AudioRole} from '../audio/timeline';

const roleNames: Record<AudioRole, string> = {
  contact:'Контакты', motion:'Движение', ambience:'Фон', music:'Музыка', voice:'Голос',
};

interface Props {
  program: AudioProgram;
  player: RefObject<PlayerRef>;
  fps: number;
  children: ReactNode;
  panel: HTMLElement | null;
  open: boolean;
}

export function SoundReview({program, player, fps, children, panel, open}: Props) {
  const [reference, setReference] = useState(false);
  const [solo, setSolo] = useState<AudioRole | null>(null);
  const [selectedId, setSelectedId] = useState('');
  useEffect(() => {
    if (!open) { setReference(false); setSolo(null); }
  }, [open]);
  const track = reference ? program.reference?.cues ?? program.cues : program.cues;
  const roles = Object.keys(roleNames).filter(role => track.some(cue => cue.role === role)) as AudioRole[];
  const activeRole = solo !== null && roles.includes(solo) ? solo : null;
  const cues = track.filter(cue => activeRole === null || activeRole === cue.role)
    .map(cue => ({cue, attack: cue.from + (cue.attackOffset ?? 0)})).sort((a, b) => a.attack - b.attack);
  const selected = cues.find(({cue}) => cue.id === selectedId) ?? cues[0];

  return <>
    {open && panel && createPortal(<section className="review-panel" id="sound-review" aria-label="Проверка звука">
      <h2>Дорожки сцены</h2>
      {program.reference && <div className="review-toolbar" role="group" aria-label="Сравнить дорожки">
        <button type="button" aria-pressed={reference} onClick={() => setReference(true)}>{program.reference.label}</button>
        <button type="button" aria-pressed={!reference} onClick={() => setReference(false)}>B · рабочий микс</button>
      </div>}
      {!reference && !!program.missingSounds?.length && <ul aria-label="События без назначенного звука">
        {program.missingSounds.map(({id, label, frame}) => <li key={id}>
          {label} · кадр {frame} · звук не назначен{' '}
          <button type="button" onClick={() => {
            player.current?.pause();
            player.current?.seekTo(frame);
          }}>К кадру {frame}</button>
        </li>)}
      </ul>}
      <div className="review-toolbar">
        <label htmlFor="sound-role">Слой</label>
        <select id="sound-role" value={activeRole ?? ''} onChange={event => {
          const role = roles.find(value => value === event.target.value);
          setSolo(role ?? null);
        }}>
          <option value="">Весь микс</option>
          {roles.map(role => <option value={role} key={role}>{roleNames[role]}</option>)}
        </select>
        <label htmlFor="sound-cue">Звук</label>
        <select id="sound-cue" value={selected?.cue.id ?? ''} onChange={event => setSelectedId(event.target.value)}>
          {cues.map(({cue, attack}) => <option value={cue.id} key={cue.id}>
            {cue.label ?? cue.id} · {(attack / fps).toFixed(2)} с
          </option>)}
        </select>
        <button type="button" disabled={!selected} onClick={() => {
          player.current?.pause();
          player.current?.seekTo(selected.attack);
        }}>К началу звука</button>
      </div>
    </section>, panel)}
    <AudioReviewContext.Provider value={{reference:open && reference, solo:open ? activeRole : null}}>
      {children}
    </AudioReviewContext.Provider>
  </>;
}
