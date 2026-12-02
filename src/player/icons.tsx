const paths = {
  play: 'm8 5 11 7-11 7Z',
  pause: 'M8 5v14M16 5v14',
  headphones: 'M4 14v-3a8 8 0 0 1 16 0v3M4 12h3v7H5a1 1 0 0 1-1-1Zm16 0h-3v7h2a1 1 0 0 0 1-1Z',
  layers: 'm3 8 9-5 9 5-9 5ZM4 12l8 5 8-5M4 16l8 5 8-5',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  check: 'm5 12 4 4L19 6',
  reset: 'M4 11a8 8 0 1 1 1 6M4 5v6h6',
  speaker: 'M4 9h4l5-4v14l-5-4H4ZM16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12',
  muted: 'M4 9h4l5-4v14l-5-4H4Zm12 0 5 6m0-6-5 6',
  panel: 'M3 5h18v14H3ZM14 5v14',
  chevron: 'm7 10 5 5 5-5',
  more: 'M5 12h1m5 0h1m5 0h1',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2',
};
export function Icon({name}: {name: keyof typeof paths}) {
  return <svg className="ui-icon" viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth={name === 'pause' ? 3.6 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]}/>
  </svg>;
}
