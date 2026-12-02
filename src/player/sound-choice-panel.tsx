import {useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject} from 'react';
import {Icon} from './icons';
import {Waveform} from './waveform';
import {createPortal, flushSync} from 'react-dom';
import type {PlayerRef} from '@remotion/player';
import {CueChoiceContext} from '../audio/track';
import {selectedCue, type SavedSoundChoice} from '../audio/choice';
import type {CueChoices} from '../audio/timeline';

interface Props {
  composition: string;
  choices: CueChoices;
  player: RefObject<PlayerRef>;
  settings: {fps: number; durationInFrames: number};
  children: ReactNode;
  panel: HTMLElement | null;
  open: boolean;
}

type Mode = 'scene' | 'solo';

export function SoundChoicePanel({composition, choices, player, settings, children, panel, open}: Props) {
  const {options, original} = choices;
  const [chosen, setChosen] = useState(original);
  const [candidate, setCandidate] = useState(original);
  const [mode, setMode] = useState<Mode>('scene');
  const [audition, setAudition] = useState<Mode | null>(null);
  const [storage, setStorage] = useState<'project' | 'browser' | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const endpoint = '/__curio/sound-choice?composition=' + encodeURIComponent(composition);
  const browserKey = 'curio.sound-choice.v1:' + composition;
  useEffect(() => {
    const controller = new AbortController();
    async function restore() {
      let target: 'project' | 'browser' = 'project';
      try {
        const response = await fetch(endpoint, {signal:controller.signal, cache:'no-store'});
        let record: SavedSoundChoice | null;
        if (response.status === 404 || (response.ok && response.headers.get('content-type')?.includes('text/html'))) {
          target = 'browser';
          record = JSON.parse(localStorage.getItem(browserKey) ?? 'null');
        } else {
          if (!response.ok) throw Error('Не удалось прочитать файл выбора.');
          record = (await response.json()).selection;
        }
        const cue = selectedCue(choices, record, composition);
        if (!controller.signal.aborted) { setChosen(cue); setCandidate(cue); }
      } catch (error) {
        if (!controller.signal.aborted) setSaveError(error instanceof Error ? error.message : 'Ошибка чтения выбора.');
      } finally {
        if (!controller.signal.aborted) setStorage(target);
      }
    }
    void restore();
    return () => controller.abort();
  }, [choices, composition, endpoint, browserKey]);

  const stopFrame = useRef<number | null>(null);
  const eventFrame = original.from + (original.attackOffset ?? 0);
  const time = (eventFrame / settings.fps).toLocaleString('ru-RU', {minimumFractionDigits:2, maximumFractionDigits:2});
  const currentLabel = options.find(option => option.cue === chosen)?.label ?? 'Исходный звук';
  const candidateLabel = options.find(option => option.cue === candidate)?.label;

  useEffect(() => {
    const instance = player.current;
    if (!instance) return;
    const finish = () => {
      stopFrame.current = null;
      setAudition(null);
    };
    const onFrame = ({detail}: {detail: {frame: number}}) => {
      if (stopFrame.current !== null && detail.frame >= stopFrame.current) instance.pause();
    };
    instance.addEventListener('frameupdate', onFrame);
    instance.addEventListener('pause', finish);
    instance.addEventListener('seeked', finish);
    instance.addEventListener('ended', finish);
    return () => {
      instance.removeEventListener('frameupdate', onFrame);
      instance.removeEventListener('pause', finish);
      instance.removeEventListener('seeked', finish);
      instance.removeEventListener('ended', finish);
    };
  }, [player]);

  useEffect(() => {
    if (!open) setCandidate(chosen);
  }, [open, chosen]);

  function playOption(cue: typeof original, nextMode: Mode, event: MouseEvent<HTMLButtonElement>) {
    const instance = player.current;
    if (!instance) return;
    instance.pause();
    instance.seekTo(Math.max(0, eventFrame - settings.fps));
    // Install the trial mix before Remotion starts advancing from the common lead-in.
    flushSync(() => {
      setCandidate(cue);
      setMode(nextMode);
      setAudition(nextMode);
    });
    const tail = Math.max(...options.map(option => option.cue.from + option.cue.durationInFrames));
    stopFrame.current = Math.min(settings.durationInFrames - 1, tail + Math.round(.55 * settings.fps));
    instance.play(event);
  }

  async function commit(cue: typeof original) {
    if (!storage || saving) return;
    player.current?.pause();
    setAudition(null);
    setSaving(true);
    const record: SavedSoundChoice | null = cue === original ? null :
      {version:1, composition, event:original.id, file:cue.file};
    try {
      if (storage === 'project') {
        const response = await fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(record)});
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw Error('Ошибка записи.');
      } else if (record) localStorage.setItem(browserKey, JSON.stringify(record));
      else localStorage.removeItem(browserKey);
      setChosen(cue);
      setCandidate(cue);
      setSaveError('');
    } catch { setSaveError('Выбор не сохранён. Можно повторить применение или вернуть исходный звук.'); }
    finally { setSaving(false); }
  }

  const pending = candidate !== chosen;
  return <>
    <CueChoiceContext.Provider value={{cue:audition ? candidate : chosen, audition}}>
      {children}
    </CueChoiceContext.Provider>
    {open && panel && createPortal(<section id="cue-choice-panel" aria-label="Подбор звука">
      <div className="choice-browse">
        <div className="choice-heading">
          <div className="event-line"><span>Действие</span><button className="choice-time" type="button"
            title="Перейти к действию" onClick={() => {player.current?.pause(); player.current?.seekTo(eventFrame);}}>
            <Icon name="clock"/>{time} с <span>· кадр {eventFrame}</span>
          </button></div>
          <h1>{choices.label}</h1>
          {options.length > 0 && <p>Послушайте варианты и примените один к сцене.</p>}
        </div>
        {options.length === 0 ? <p className="empty-choice" role="status">{choices.emptyReason ?? 'Для этого действия пока нет подходящих записей.'}</p> : <>
          <div className="choice-modes" role="group" aria-label="Как слушать">
            {(['scene', 'solo'] as const).map(value => <button type="button" key={value}
              disabled={!storage || saving} aria-pressed={mode === value} onClick={event => playOption(candidate, value, event)}>
              <Icon name={value === 'scene' ? 'layers' : 'headphones'}/>{value === 'scene' ? 'В сцене' : 'Только звук'}
            </button>)}
          </div>
          <div className="list-heading"><h2>Варианты звука</h2><span>{options.length}</span></div>
          <ul className="choice-options" aria-label="Варианты звука">{options.map(({cue, label, detail}) => {
            const listening = Boolean(audition && cue === candidate);
            return <li key={cue.file}><button type="button" aria-label={(listening ? 'Остановить: ' : 'Послушать: ') + label + (cue === chosen ? ', используется в сцене' : '')}
              disabled={!storage || saving} data-preview={cue === candidate} data-playing={listening} onClick={event => {
                if (listening) player.current?.pause(); else playOption(cue, mode, event);
              }}>
              <span className="choice-play"><Icon name={listening ? 'pause' : 'play'}/></span>
              <span className="choice-name"><strong>{label}</strong><small>{detail}</small></span>
              <Waveform file={cue.file}/>
              {cue === chosen && <span className="applied-mark" aria-label="Применён" title="Применён"><Icon name="check"/></span>}
            </button></li>;
          })}</ul>
        </>}
      </div>
      {options.length > 0 && <div className="choice-footer">
          <div className="choice-status" role="status"><span>Звук в сцене</span><strong>{currentLabel}</strong></div>
          {saveError && <p role="alert">{saveError}</p>}
          {storage === 'browser' && <small>Выбор хранится в этом браузере.</small>}
          <div className="choice-actions">
            <button type="button" className="choice-apply" disabled={!pending || !storage || saving} onClick={() => commit(candidate)}>
              <Icon name="check"/>{saving ? 'Сохранение…' : pending ? 'Применить «' + candidateLabel + '»' : 'Применено'}
            </button>
            {(chosen !== original || pending || saveError) && <button type="button" disabled={!storage || saving} className="choice-reset" title="Вернуть исходный звук"
              aria-label="Вернуть исходный звук" onClick={() => commit(original)}><Icon name="reset"/></button>}
          </div>
        </div>}
    </section>, panel)}
  </>;
}
