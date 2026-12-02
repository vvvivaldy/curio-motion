import {useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type MouseEvent, type ReactNode, type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {Icon} from './icons';
import type {PlayerRef} from '@remotion/player';
import type {SceneSettings} from '../core/stage';
import {amberReviewAt, drawAmberOverlay} from './amber-overlay';
import {CarrierReview, drawCarrierReview} from './carrier-review';
import {
  frameNotesFile, readFrameNotes, mergeFrameNotes, noteGroup, resolveFrameNoteConflict,
  noteLength, noteLimit, type FrameNote,
} from './frame-notes';
import './frame-review.css';

interface Props {
  scene: string;
  revision: string;
  settings: SceneSettings;
  player: RefObject<PlayerRef>;
  children: ReactNode;
  transport?:ReactNode;
  enabled: boolean;
  panel: HTMLElement | null;
}

export function FrameReview({scene, revision, settings, player, children, transport, enabled, panel}: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const jumpInput = useRef<HTMLInputElement>(null);
  const requested = useRef<number | null>(null);
  const [frame, setFrame] = useState<number | null>(null);
  const [jumpField, setJumpField] = useState('0');
  const [geometry, setGeometry] = useState(false);
  const [trace, setTrace] = useState(false);
  const [pointing, setPointing] = useState(false);
  const [point, setPoint] = useState<FrameNote['point']>();
  const [draftFrame, setDraftFrame] = useState<number>();
  const [endField, setEndField] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const legacyKey = 'curio-frame-notes:' + scene;
  const storageKey = legacyKey + ':' + revision;
  const [notes, setNotes] = useState<FrameNote[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey) ?? localStorage.getItem(legacyKey);
      return saved ? readFrameNotes(saved, scene, revision, settings) : [];
    } catch {
      return [];
    }
  });
  const currentNotes = useRef(notes);
  const onRobot = scene === 'amber-robot-25d' || scene === 'amber-robot-25d-sound';
  const onCarrier = scene === 'carrier-material-sound';
  const lastFrame = settings.durationInFrames - 1;

  function displayedFrame() {
    const value = viewport.current?.querySelector<HTMLElement>('[data-testid="code-scene"]')?.dataset.frame;
    const displayed = value === undefined || value === '' ? NaN : Number(value);
    return Number.isInteger(displayed) && displayed >= 0 && displayed <= lastFrame ? displayed : null;
  }

  useEffect(() => {
    if (!enabled) return;
    const element = viewport.current!;
    const readDisplayedFrame = () => {
      const displayed = displayedFrame();
      setFrame(displayed);
      if (requested.current === displayed) requested.current = null;
      if (displayed !== null && document.activeElement !== jumpInput.current) setJumpField(String(displayed));
    };
    const observer = new MutationObserver(readDisplayedFrame);
    observer.observe(element, {attributes: true, attributeFilter: ['data-frame'], childList: true, subtree: true});
    readDisplayedFrame();
    return () => { observer.disconnect(); requested.current = null; };
  }, [enabled, lastFrame]);

  useEffect(() => { if (!enabled) setPointing(false); }, [enabled]);

  useLayoutEffect(() => {
    const context = overlay.current?.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, settings.width, settings.height);
    if (frame === null) return;
    if (geometry && onRobot) drawAmberOverlay(context, frame / settings.fps, settings.fps, trace);
    if (geometry && onCarrier) drawCarrierReview(context, frame);
    const marks = notes.filter(note => frame >= note.frame && frame <= (note.endFrame ?? note.frame))
      .flatMap(note => note.point ? [note.point] : []);
    if (point && draftFrame === frame) marks.push(point);
    for (const mark of marks) {
      const x=mark.x * settings.width, y=mark.y * settings.height;
      context.beginPath();
      context.arc(x, y, 11, 0, Math.PI * 2);
      context.strokeStyle = '#fff';
      context.lineWidth = 5;
      context.stroke();
      context.strokeStyle = '#9b2040';
      context.lineWidth = 2.5;
      context.stroke();
      context.beginPath();
      context.arc(x, y, 2.8, 0, Math.PI * 2);
      context.fillStyle = '#9b2040';
      context.fill();
    }
  }, [enabled, draftFrame, frame, geometry, notes, onCarrier, onRobot, point, settings, trace]);

  function updateNotes(next: FrameNote[], message: string) {
    currentNotes.current = next;
    setNotes(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(frameNotesFile(scene, revision, settings, next)));
      setStatus(message);
    } catch {
      setStatus(message + ' Память браузера недоступна. Скачайте замечания файлом.');
    }
  }

  function jump(next: number) {
    if (!Number.isInteger(next) || next < 0 || next > lastFrame) {
      setStatus('Введите номер кадра от 0 до ' + lastFrame + '.');
      return;
    }
    player.current?.pause();
    requested.current = next === displayedFrame() ? null : next;
    setJumpField(String(next));
    player.current?.seekTo(next);
  }

  function selectPoint(event: MouseEvent<HTMLCanvasElement>) {
    const displayed = displayedFrame();
    if (!pointing || displayed === null || requested.current !== null) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    setPoint({x: clamp((event.clientX - rect.left) / rect.width), y: clamp((event.clientY - rect.top) / rect.height)});
    setDraftFrame(displayed);
    setPointing(false);
  }

  function save() {
    const first = draftFrame ?? displayedFrame();
    const noteText = text.trim();
    if (first === null || !noteText || currentNotes.current.length >= noteLimit) return;
    const end = endField.trim() === '' ? first : Number(endField);
    if (!Number.isInteger(end) || end < first || end > lastFrame) {
      setStatus('Конец диапазона должен быть от кадра ' + first + ' до ' + lastFrame + '.');
      return;
    }
    const note = {id: crypto.randomUUID(), frame: first, text: noteText,
      ...(end > first && {endFrame: end}), ...(point && {point})};
    updateNotes([...currentNotes.current, note], 'Правка сохранена.');
    setPoint(undefined);
    setDraftFrame(undefined);
    setEndField('');
    setText('');
  }

  function download() {
    const file = JSON.stringify(frameNotesFile(scene, revision, settings, currentNotes.current), null, 2);
    const url = URL.createObjectURL(new Blob([file], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = scene + '-замечания.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importNotes(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw new Error('Файл замечаний слишком большой.');
      const incoming = readFrameNotes(await file.text(), scene, revision, settings);
      const merged = mergeFrameNotes(currentNotes.current, incoming);
      const novel = merged.notes.length !== currentNotes.current.length;
      const message = merged.conflicts ? 'Сохранены обе версии замечания. Выберите нужную.' :
        novel ? 'Файл замечаний открыт.' : 'Эти замечания уже есть.';
      updateNotes(merged.notes, message + (incoming.some(note => note.legacy) ? ' Старый файл без версии фильма.' : ''));
    } catch (error) {
      setStatus(error instanceof SyntaxError ? 'Файл замечаний не читается.' : (error as Error).message);
    }
  }

  async function fullscreen() {
    try {
      if (document.fullscreenElement === viewport.current) await document.exitFullscreen();
      else await viewport.current!.requestFullscreen();
    } catch {
      setStatus('Полноэкранный режим недоступен на этой странице.');
    }
  }

  const metrics = frame !== null && geometry && onRobot ? amberReviewAt(frame / settings.fps).measurements : undefined;
  const groups = new Map<string, number>();
  for (const note of notes) groups.set(noteGroup(note), (groups.get(noteGroup(note)) ?? 0) + 1);

  return <>
    <div className="review-viewport" ref={viewport} style={{'--review-aspect': settings.width / settings.height} as CSSProperties}>
      <div className="monitor-head"><span>Предпросмотр</span>
        <span className="format-meta">{settings.width} × {settings.height} <i/> {settings.fps} кадр/с</span>
        <button type="button" className="screen-toggle" title="На весь экран / свернуть" aria-label="Полноэкранный режим"
          onClick={fullscreen}><Icon name="expand"/></button>
      </div>
      <div className="stage-matte">
        <div className="review-screen">
          {children}
          {enabled && <canvas ref={overlay} className={pointing ? 'review-layer review-pointing' : 'review-layer'}
            width={settings.width} height={settings.height} onClick={selectPoint} aria-hidden="true"/>}
        </div>
      </div>
      {transport}
    </div>
    {enabled && panel && createPortal(<section className="review-panel" aria-label="Замечания к кадрам">
      <h2>Заметки к кадру</h2>
      <div className="review-toolbar review-position">
        <strong data-review-frame={frame ?? ''}>{frame === null ? 'Загрузка кадра' : 'Кадр ' + frame + ' · ' + (frame / settings.fps).toFixed(2) + ' с'}</strong>
        <button type="button" aria-label="На кадр назад" title="На кадр назад" disabled={frame === null || frame === 0}
          onClick={() => jump(Math.max(0, (requested.current ?? frame!) - 1))}>−1</button>
        <button type="button" aria-label="На кадр вперёд" title="На кадр вперёд" disabled={frame === null || frame >= lastFrame}
          onClick={() => jump(Math.min(lastFrame, (requested.current ?? frame!) + 1))}>+1</button>
        <form className="review-jump" onSubmit={event => {
          event.preventDefault();
          jump(/^\d+$/.test(jumpField.trim()) ? Number(jumpField) : NaN);
        }}>
          <input ref={jumpInput} type="text" inputMode="numeric" aria-label="Номер кадра"
            value={jumpField} onChange={event => setJumpField(event.target.value)}/>
          <button type="submit">Перейти</button>
        </form>
        {(onRobot || onCarrier) && <label><input type="checkbox" checked={geometry} onChange={event => setGeometry(event.target.checked)}/> {onCarrier?'Шаги и покрытия':'Разметка'}</label>}
        {onRobot && geometry && <label><input type="checkbox" checked={trace} onChange={event => setTrace(event.target.checked)}/> След носика</label>}
      </div>
      {metrics && <output className="review-metrics" aria-label="Геометрия робота">
        Хват {metrics.grip.toFixed(1)} px · Дно над уровнем скамьи {metrics.benchGap.toFixed(1)} · Носик {metrics.nozzle.map(value => value.toFixed(1)).join(', ')} px
        · {metrics.impact ? 'вода попадает в грунт' : metrics.inFlight ? 'вода в полёте' : 'струя отсутствует'}
      </output>}
      {onCarrier && geometry && frame !== null && <CarrierReview frame={frame} jump={jump}/>}
      <form className="review-form" onSubmit={event => {event.preventDefault(); save();}}>
        <div className="review-toolbar review-note-header">
          <label htmlFor="frame-note">Правка{draftFrame === undefined ? '' : ' к кадру ' + draftFrame}</label>
          <button type="button" disabled={frame === null} aria-pressed={pointing} onClick={() => {
            player.current?.pause();
            setPointing(!pointing);
          }}>{pointing ? 'Отменить выбор' : 'Отметить на картинке'}</button>
          {point && <button type="button" onClick={() => {setPoint(undefined); if (!text) setDraftFrame(undefined);}}>Убрать точку</button>}
        </div>
        <textarea id="frame-note" rows={2} maxLength={noteLength} value={text} placeholder="Что поправить в этом кадре"
          onChange={event => {
            if (draftFrame === undefined && event.target.value) setDraftFrame(displayedFrame() ?? undefined);
            setText(event.target.value);
            if (!event.target.value && !point) setDraftFrame(undefined);
          }}/>
        <div className="review-toolbar">
          <label>До кадра <input type="number" aria-label="До кадра включительно" min={draftFrame ?? frame ?? 0} max={lastFrame}
            value={endField} placeholder="—" onChange={event => setEndField(event.target.value)}/></label>
          <button type="submit" className="review-primary" disabled={!text.trim() || frame === null || notes.length >= noteLimit}>Сохранить правку</button>
        </div>
      </form>
      {notes.length > 0 && <ol className="review-notes">{notes.map(note => <li key={note.id}>
        <button type="button" onClick={() => jump(note.frame)}>Кадр {note.frame}{note.endFrame === undefined ? '' : '–' + note.endFrame}</button>
        <span>{note.text}</span>
        {note.legacy && <small>Без версии фильма</small>}
        {(groups.get(noteGroup(note)) ?? 0) > 1 && <>
          <small>Конфликт</small>
          <button type="button" onClick={() => updateNotes(resolveFrameNoteConflict(currentNotes.current, note), 'Выбран вариант правки.')}>Оставить эту</button>
        </>}
        <button type="button" onClick={() => updateNotes(currentNotes.current.filter(item => item.id !== note.id), 'Правка удалена.')}>Удалить</button>
      </li>)}</ol>}
      <div className="review-toolbar review-files">
        <button type="button" onClick={() => importInput.current?.click()}>Открыть файл</button>
        <button type="button" disabled={!notes.length} onClick={download}>Скачать замечания</button>
        <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={importNotes}/>
        <span role="status">{status}</span>
        <small title={revision} className="review-version">Версия {revision.slice(0, 10)}</small>
      </div>
    </section>, panel)}
  </>;
}
