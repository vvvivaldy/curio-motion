import {execFile} from 'node:child_process';
import {extname} from 'node:path';
import {promisify} from 'node:util';

const run = promisify(execFile);
const mediaTypes = {
  '.mp4':'video/mp4', '.webm':'video/webm', '.mov':'video/quicktime',
  '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.webp':'image/webp', '.gif':'image/gif', '.png':'image/png',
};

export function referenceMediaType(reference) {
  return reference.mediaType ?? mediaTypes[extname(reference.path).toLowerCase()] ?? 'application/octet-stream';
}

const hasText = value => typeof value === 'string' && value.trim().length > 0;

export function validateReferenceComparisons(plan, references) {
  const comparisons = plan.referenceComparisons;
  if (comparisons === undefined) return;
  if (!Array.isArray(comparisons) || !comparisons.length) throw Error('Invalid reference comparisons');
  const byId = new Map(references.map(reference => [reference.id, reference]));
  const seen = new Set();
  for (const comparison of comparisons) {
    const reference = byId.get(comparison?.referenceId);
    if (!reference || !Number.isSafeInteger(comparison.targetFrame) || comparison.targetFrame < 0 ||
      comparison.targetFrame >= plan.settings.durationInFrames || !hasText(comparison.observation) ||
      !hasText(comparison.transfer) || (comparison.shot !== undefined && !hasText(comparison.shot))) {
      throw Error('Reference comparison needs a known input, target frame, observation and transfer');
    }
    const key = `${reference.id}:${comparison.targetFrame}`;
    if (seen.has(key)) throw Error('Duplicate reference comparison for a target frame');
    seen.add(key);
    const {sourceFrame, sourceTimeUnknown} = comparison;
    const isVideo = reference.mediaType.startsWith('video/');
    if (isVideo) {
      const byFrame = Number.isSafeInteger(sourceFrame) && sourceFrame >= 0 && sourceTimeUnknown === undefined;
      const unknown = sourceFrame === undefined && hasText(sourceTimeUnknown);
      if (!byFrame && !unknown) throw Error('Video comparison needs a decoded frame index or a reason for unknown time');
    } else if (!reference.mediaType.startsWith('image/') || sourceFrame !== undefined || sourceTimeUnknown !== undefined) {
      throw Error('A still comparison has no source timeline');
    }
  }
}

async function presentationTimes(file) {
  const executable = process.env.FFPROBE_PATH || 'ffprobe';
  const args = ['-v','error','-select_streams','v:0','-show_frames','-show_entries',
    'frame=best_effort_timestamp_time','-of','json',file];
  try {
    const {stdout} = await run(executable, args, {encoding:'utf8', maxBuffer:64*1024*1024, windowsHide:true});
    const {frames} = JSON.parse(stdout);
    if (!frames?.length) throw Error('video contains no decoded frames');
    return frames.map(frame => {
      const time = frame.best_effort_timestamp_time;
      return hasText(time) && Number.isFinite(Number(time)) ? Number(time) : null;
    });
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('Set FFPROBE_PATH to an installed FFprobe to compare video frames', {cause:error});
    throw Error(`Could not read decoded reference timestamps for ${file}`, {cause:error});
  }
}

export async function resolveReferenceComparisons(plan, references) {
  const comparisons = plan.referenceComparisons ?? [];
  const selected = new Set(comparisons.filter(item => item.sourceFrame !== undefined).map(item => item.referenceId));
  const timings = new Map(await Promise.all(references.filter(ref => selected.has(ref.id))
    .map(async ref => [ref.id, await presentationTimes(ref.file)])));
  return comparisons.map(comparison => {
    const {referenceId, sourceFrame, sourceTimeUnknown, targetFrame} = comparison;
    const result = {...comparison, targetSeconds:targetFrame/plan.settings.fps};
    if (sourceTimeUnknown !== undefined) return {...result, sourceTiming:'unknown'};
    if (sourceFrame === undefined) return {...result, sourceTiming:'still'};
    const time = timings.get(referenceId)[sourceFrame];
    if (time === undefined) throw Error(`Reference ${referenceId} has no decoded frame ${sourceFrame}`);
    if (time === null) return {...result, sourceTiming:'unknown', sourceTimeUnknown:'Decoder supplied no presentation timestamp'};
    return {...result, sourceTiming:'presentation', sourceSeconds:time};
  });
}
