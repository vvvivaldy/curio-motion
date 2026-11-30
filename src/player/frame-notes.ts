import type {SceneSettings} from '../core/stage';

export interface FrameNote {
  id: string;
  frame: number;
  text: string;
  point?: {x: number; y: number};
}

export const noteLimit = 200;
export const noteLength = 1000;
const format = 'curio-frame-notes-v1';

export function frameNotesFile(scene: string, settings: SceneSettings, notes: readonly FrameNote[]) {
  const {width, height, fps, durationInFrames} = settings;
  return {format, scene, width, height, fps, durationInFrames, notes};
}

export function readFrameNotes(value: string, scene: string, settings: SceneSettings): FrameNote[] {
  const file = JSON.parse(value);
  if (!file || file.format !== format || file.scene !== scene ||
      file.width !== settings.width || file.height !== settings.height ||
      file.fps !== settings.fps || file.durationInFrames !== settings.durationInFrames) {
    throw new Error('Файл относится к другой сцене или шкале кадров.');
  }
  if (!Array.isArray(file.notes) || file.notes.length > noteLimit) throw new Error('Некорректный список замечаний.');
  const ids = new Set<string>();
  return file.notes.map((note: FrameNote) => {
    if (!note || typeof note.id !== 'string' || !note.id || note.id.length > 80 || ids.has(note.id) ||
        !Number.isInteger(note.frame) || note.frame < 0 || note.frame >= settings.durationInFrames ||
        typeof note.text !== 'string' || !note.text.trim() || note.text.length > noteLength) {
      throw new Error('В файле есть некорректное замечание.');
    }
    const point = note.point;
    if (point !== undefined && (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
        point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1)) {
      throw new Error('Точка замечания лежит за пределами кадра.');
    }
    ids.add(note.id);
    return {id: note.id, frame: note.frame, text: note.text, ...(point && {point: {x: point.x, y: point.y}})};
  });
}
