import {useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type MouseEvent, type ReactNode, type RefObject} from 'react';
import type {PlayerRef} from '@remotion/player';
import type {SceneSettings} from '../core/stage';
import {drawAmberOverlay} from './amber-overlay';
import {frameNotesFile, readFrameNotes, noteLength, noteLimit, type FrameNote} from './frame-notes';
import './frame-review.css';

interface Props {
  scene: string;
  settings: SceneSettings;
  player: RefObject<PlayerRef>;
  children: ReactNode;
}

export function FrameReview({scene, settings, player, children}: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [frame, setFrame] = useState<number | null>(null);
  const [geometry, setGeometry] = useState(true);
  const [pointing, setPointing] = useState(false);
  const [point, setPoint] = useState<FrameNote['point']>();
  const [draftFrame, setDraftFrame] = useState<number>();
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const storageKey = 'curio-frame-notes:' + scene;
  const [notes, setNotes] = useState<FrameNote[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? readFrameNotes(saved, scene, settings) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!enabled) return;
    const element = viewport.current!;
    const readDisplayedFrame = () => {
      const drawn = element.querySelector<HTMLElement>('[data-testid="code-scene"]')?.dataset.frame;
      setFrame(drawn === undefined ? null : Number(drawn));
    };
    const observer = new MutationObserver(readDisplayedFrame);
    observer.observe(element, {attributes: true, attributeFilter: ['data-frame'], childList: true, subtree: true});
    readDisplayedFrame();
    return () => observer.disconnect();
  }, [enabled]);

  const currentNotes = useRef(notes);

  useLayoutEffect(() => {
    const context = overlay.current?.getContext('2d');
    if (!context || frame === null) return;
    context.clearRect(0, 0, settings.width, settings.height);
    if (geometry && scene === 'amber-robot-25d') drawAmberOverlay(context, frame / settings.fps);
    const marks = notes.filter(note => note.frame === frame).flatMap(note => note.point ? [note.point] : []);
    if (point && draftFrame === frame) marks.push(point);
    for (const mark of marks) {
      context.beginPath();
      context.arc(mark.x * settings.width, mark.y * settings.height, 8, 0, Math.PI * 2);
      context.fillStyle = '#a22d45';
      context.fill();
      context.strokeStyle = '#fff';
      context.lineWidth = 2;
      context.stroke();
    }
  }, [enabled, draftFrame, frame, geometry, notes, point, scene, settings]);

  function updateNotes(next: FrameNote[], message: string) {
    currentNotes.current = next;
    setNotes(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(frameNotesFile(scene, settings, next)));
      setStatus(message);
    } catch {
      setStatus('Память браузера недоступна. Скачайте замечания файлом.');
    }
  }

  function jump(next: number) {
    player.current?.pause();
    player.current?.seekTo(next);
  }

  function selectPoint(event: MouseEvent<HTMLCanvasElement>) {
    if (!pointing || frame === null) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPoint({x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height});
    setDraftFrame(frame);
    setPointing(false);
  }

  function save() {
    const noteFrame = draftFrame ?? frame;
    if (noteFrame === null || !text.trim() || notes.length >= noteLimit) return;
    const note = {id: crypto.randomUUID(), frame: noteFrame, text: text.trim(), ...(point && {point})};
    updateNotes([...notes, note], 'Замечание сохранено.');
    setPoint(undefined);
    setDraftFrame(undefined);
    setText('');
  }

  function download() {
    const file = JSON.stringify(frameNotesFile(scene, settings, notes), null, 2);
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
      const incoming = readFrameNotes(await file.text(), scene, settings);
      const existing = currentNotes.current;
      const additions = incoming.filter(note => !existing.some(local => local.id === note.id));
      if (existing.length + additions.length > noteLimit) throw new Error('Достигнут предел списка замечаний.');
      updateNotes([...existing, ...additions], 'Файл замечаний открыт.');
    } catch (error) {
      setStatus(error instanceof SyntaxError ? 'Файл замечаний не читается.' : (error as Error).message);
    }
  }

  return <>
    <div className="review-toolbar">
      <button type="button" aria-expanded={enabled} onClick={() => {
        if (!enabled) player.current?.pause();
        setEnabled(!enabled);
        setPointing(false);
      }}>Проверка кадра</button>
    </div>
    <div className="review-viewport" ref={viewport}>
      {children}
      {enabled && <canvas ref={overlay} className={pointing ? 'review-layer review-pointing' : 'review-layer'}
        width={settings.width} height={settings.height} onClick={selectPoint} aria-hidden="true"/>}
    </div>
    {enabled && <section className="review-panel" aria-label="Замечания к кадрам">
      <div className="review-toolbar">
        <span data-review-frame={frame ?? ''}>{frame === null ? 'Загрузка кадра' : 'Кадр ' + frame + ' · ' + (frame / settings.fps).toFixed(2) + ' с'}</span>
        <button type="button" disabled={frame === null || frame === 0} onClick={() => jump(frame! - 1)}>На кадр назад</button>
        <button type="button" disabled={frame === null || frame >= settings.durationInFrames - 1} onClick={() => jump(frame! + 1)}>На кадр вперёд</button>
        {scene === 'amber-robot-25d' && <label><input type="checkbox" checked={geometry} onChange={event => setGeometry(event.target.checked)}/> Разметка</label>}
      </div>
      <form className="review-form" onSubmit={event => {event.preventDefault(); save();}}>
        <label htmlFor="frame-note">Замечание{draftFrame === undefined ? '' : ' к кадру ' + draftFrame}</label>
        <textarea id="frame-note" rows={2} maxLength={noteLength} value={text} onChange={event => {
          if (draftFrame === undefined && frame !== null && event.target.value) setDraftFrame(frame);
          setText(event.target.value);
          if (!event.target.value && !point) setDraftFrame(undefined);
        }}/>
        <div className="review-toolbar">
          <button type="button" disabled={frame === null} aria-pressed={pointing} onClick={() => {
            player.current?.pause();
            setPointing(!pointing);
          }}>{pointing ? 'Отменить выбор' : 'Отметить место'}</button>
          {point && <button type="button" onClick={() => {setPoint(undefined); if (!text) setDraftFrame(undefined);}}>Убрать отметку</button>}
          <button type="submit" disabled={!text.trim() || frame === null || notes.length >= noteLimit}>Сохранить</button>
        </div>
      </form>
      {notes.length > 0 && <ol className="review-notes">{notes.map(note => <li key={note.id}>
        <button type="button" onClick={() => jump(note.frame)}>Кадр {note.frame}</button>
        <span>{note.text}</span>
        <button type="button" onClick={() => updateNotes(notes.filter(item => item.id !== note.id), 'Замечание удалено.')}>Удалить</button>
      </li>)}</ol>}
      <div className="review-toolbar">
        <button type="button" onClick={() => importInput.current?.click()}>Открыть файл</button>
        <button type="button" disabled={!notes.length} onClick={download}>Скачать замечания</button>
        <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={importNotes}/>
        <span role="status">{status}</span>
      </div>
    </section>}
  </>;
}
