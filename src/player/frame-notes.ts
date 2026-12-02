import type {SceneSettings} from '../core/stage';

export interface FrameNote {
  id: string;
  frame: number;
  endFrame?: number;
  text: string;
  point?: {x: number; y: number};
  conflictOf?: string;
  legacy?: true;
}

export const noteLimit = 200;
export const noteLength = 1000;
const format = 'curio-frame-notes-v2';
const legacyFormat = 'curio-frame-notes-v1';

export function frameNotesFile(scene: string, revision: string, settings: SceneSettings, notes: readonly FrameNote[]) {
  const {width, height, fps, durationInFrames} = settings;
  return {format, scene, revision, width, height, fps, durationInFrames, notes};
}

const validId = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80;

export function readFrameNotes(value: string, scene: string, revision: string, settings: SceneSettings): FrameNote[] {
  const file = JSON.parse(value);
  if (!file || (file.format !== format && file.format !== legacyFormat) ||
      file.scene !== scene || file.width !== settings.width || file.height !== settings.height ||
      file.fps !== settings.fps || file.durationInFrames !== settings.durationInFrames) {
    throw new Error('Файл относится к другой сцене, шкале кадров или формату.');
  }
  if (file.format === format && file.revision !== revision) {
    throw new Error('Файл относится к другой версии фильма.');
  }
  if (!Array.isArray(file.notes) || file.notes.length > noteLimit) throw new Error('Некорректный список замечаний.');
  const ids = new Set<string>();
  return file.notes.map((note: FrameNote) => {
    if (!note || !validId(note.id) || ids.has(note.id) ||
        !Number.isInteger(note.frame) || note.frame < 0 || note.frame >= settings.durationInFrames ||
        (note.endFrame !== undefined && (!Number.isInteger(note.endFrame) || note.endFrame < note.frame ||
          note.endFrame >= settings.durationInFrames)) ||
        (note.conflictOf !== undefined && (!validId(note.conflictOf) || note.conflictOf === note.id)) ||
        typeof note.text !== 'string' || !note.text.trim() || note.text.length > noteLength) {
      throw new Error('В файле есть некорректное замечание.');
    }
    const point = note.point;
    if (point !== undefined && (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
        point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1)) {
      throw new Error('Точка замечания лежит за пределами кадра.');
    }
    ids.add(note.id);
    return {
      id: note.id, frame: note.frame, text: note.text,
      ...(note.endFrame !== undefined && note.endFrame !== note.frame && {endFrame: note.endFrame}),
      ...(point && {point: {x: point.x, y: point.y}}),
      ...(note.conflictOf && {conflictOf: note.conflictOf}),
      ...((file.format === legacyFormat || note.legacy === true) && {legacy: true as const}),
    };
  });
}

export const noteGroup = (note: FrameNote) => note.conflictOf ?? note.id;

export function mergeFrameNotes(current: readonly FrameNote[], incoming: readonly FrameNote[]) {
  const notes = [...current];
  const conflicts = new Set<string>();
  for (const candidate of incoming) {
    const group = noteGroup(candidate);
    const matches = notes.filter(note => noteGroup(note) === group);
    if (matches.some(note => note.frame === candidate.frame && note.endFrame === candidate.endFrame &&
      note.text === candidate.text && note.point?.x === candidate.point?.x && note.point?.y === candidate.point?.y)) continue;
    if (matches.length) {
      notes.push({...candidate, id: crypto.randomUUID(), conflictOf: group});
      conflicts.add(group);
    } else if (notes.some(note => note.id === candidate.id)) {
      notes.push({...candidate, id: crypto.randomUUID(), conflictOf: group});
    } else {
      notes.push(candidate);
    }
  }
  if (notes.length > noteLimit) throw new Error('Достигнут предел списка замечаний.');
  return {notes, conflicts: conflicts.size};
}

export function resolveFrameNoteConflict(notes: readonly FrameNote[], selected: FrameNote) {
  const group = noteGroup(selected);
  return notes.filter(note => noteGroup(note) !== group || note.id === selected.id)
    .map(note => note.id === selected.id ? {...note, id: group, conflictOf: undefined} : note);
}
