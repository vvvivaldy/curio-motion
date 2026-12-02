import {useEffect, useState} from 'react';
import {staticFile} from 'remotion';

const envelopes = new Map<string, number[]>();

/** One small amplitude envelope per local recording. The sound controls work while it loads. */
export function Waveform({file}: {file: string}) {
  const [peaks, setPeaks] = useState(() => envelopes.get(file));
  useEffect(() => {
    const cached = envelopes.get(file);
    if (cached) { setPeaks(cached); return; }
    const controller = new AbortController();
    async function read() {
      const response = await fetch(staticFile(file), {signal: controller.signal});
      if (!response.ok) return;
      const bytes = await response.arrayBuffer();
      const buffer = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(bytes);
      const samples = buffer.getChannelData(0);
      const bins = Array.from({length: 24}, (_, bin) => {
        let peak = 0;
        for (let i = Math.floor(bin * samples.length / 24); i < (bin + 1) * samples.length / 24; i++) {
          peak = Math.max(peak, Math.abs(samples[i]));
        }
        return peak;
      });
      const max = Math.max(...bins, .00001);
      const normalized = bins.map(x => Math.max(2, Math.round(21 * x / max)));
      envelopes.set(file, normalized);
      if (!controller.signal.aborted) setPeaks(normalized);
    }
    void read().catch(() => { /* An unavailable thumbnail leaves playback independent. */ });
    return () => controller.abort();
  }, [file]);
  return <span className="waveform" aria-hidden="true">{peaks?.map((height, i) => <i key={i} style={{height}}/>)}</span>;
}
