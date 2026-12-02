"""Prepare recorded material variants from public HQ previews listed in the catalog."""
from array import array
from hashlib import sha256
import json
from math import sqrt
from pathlib import Path
import re
from subprocess import check_output
import sys
import wave

RATE = 48000
BANK = Path('public/audio/sfx/material-study')
LICENSE = 'https://creativecommons.org/publicdomain/zero/1.0/'
SOURCES = {
    'wood': ('sturmankin', 273374, 'wood.mp3'),
    'tile': ('sturmankin', 272157, 'tile.mp3'),
    'concrete': ('sturmankin', 272263, 'concrete.mp3'),
    'water': ('Ultra-Edward', 839096, 'water.mp3'),
    'hinge': ('chonkdonk', 619819, 'hinge.mp3'),
    'room': ('richwise', 881436, 'room-complete.mp3'),
}
DETAIL_SOURCES = {
    'box': ('thatkellytrna', 425775, 'box.mp3'),
    'box-rustle': ('WasabiWielder', 334213, 'box-rustle.mp3'),
    'servo': ('derjuli', 824121, 'servo.mp3'),
    'motor': ('Sadiquecat', 851404, 'motor.mp3'),
    'leather': ('IENBA', 536187, 'leather.mp3'),
    'door-normal': ('peridactyloptrix', 195849, 'door-normal.mp3'),
    'latch': ('RutgerMuller', 104020, 'latch.mp3'),
}
DETAIL_FILTERS = {
    'box': 'highpass=f=115,lowpass=f=5700',
    'box-rustle': 'highpass=f=115,lowpass=f=5400',
    'servo': 'highpass=f=230,lowpass=f=3900',
    'motor': 'highpass=f=240,lowpass=f=4000',
    'leather': 'highpass=f=125,lowpass=f=3200',
    'door-normal': 'highpass=f=200,lowpass=f=3900',
    'latch': 'highpass=f=220,lowpass=f=4500',
}
# Approximate 25-ms activity peaks, in seconds. Each cut contains one physical step.
STEPS = {
    'wood': (1.600, 2.950, 17.375, 22.875),
    'tile': (1.900, 3.800, 15.525, 18.950),
    'concrete': (7.050, 17.350, 24.125, 43.250),
}

def digest(file):
    return sha256(file.read_bytes()).hexdigest()

def peak_rms(samples, window):
    return max(sqrt(sum(x*x for x in samples[i:i+window])/window)
               for i in range(0, len(samples)-window+1, window))

def main():
    inputs = Path(sys.argv[1])
    details = Path(sys.argv[2])
    BANK.mkdir(parents=True, exist_ok=True)
    metadata = {}
    decoded = {}
    for key, (author, sound_id, mp3) in (SOURCES | DETAIL_SOURCES).items():
        folder = details if key in DETAIL_SOURCES else inputs
        path = folder / mp3
        html = (folder / (key + '.html')).read_text()
        assert 'creativecommons.org/publicdomain/zero/1.0' in html
        preview = re.search(r'https://cdn\.freesound\.org/previews/\d+/\d+_\d+-hq\.mp3', html)[0]
        metadata[key] = {'author': author, 'page': f'https://freesound.org/people/{author}/sounds/{sound_id}/',
                         'preview': preview, 'inputFile': mp3, 'sourceSha256': digest(path),
                         'sourceKind': 'official HQ MP3 preview', 'license': 'CC0-1.0', 'licenseUrl': LICENSE}
        cutoff = 180 if key == 'water' else 65
        filters = DETAIL_FILTERS.get(key, f'highpass=f={cutoff}')
        pcm = check_output(['ffmpeg', '-v', 'error', '-xerror', '-i', str(path), '-ac', '1',
                            '-ar', str(RATE), '-af', filters, '-f', 'f32le', '-'])
        samples = array('f')
        samples.frombytes(pcm)
        decoded[key] = samples
        if key in DETAIL_FILTERS:
            metadata[key]['filters'] = filters

    entries = {}
    def cut(id, source, start, end, target_db, contact=False):
        samples = decoded[source][round(start*RATE):round(end*RATE)]
        assert len(samples) == round(end*RATE)-round(start*RATE)
        window = RATE // 200
        maximum = peak_rms(samples, window)
        assert maximum > 0
        anchor = 0
        if contact:
            anchor = next(i for i in range(0,len(samples)-window+1,window)
                          if sqrt(sum(x*x for x in samples[i:i+window])/window) >= maximum*.32) / RATE
        gain = min(10**(target_db/20)/peak_rms(samples, RATE//40), .68/max(map(abs,samples)))
        fade_in = round(.003 * RATE)
        fade_out = round((.055 if contact else .035) * RATE)
        pcm = array('h', (round(32767*x*gain*min(1,i/fade_in,(len(samples)-1-i)/fade_out))
                          for i,x in enumerate(samples)))
        path = BANK / (id + '.wav')
        with wave.open(str(path),'wb') as out:
            out.setparams((1,2,RATE,len(pcm),'NONE','not compressed'))
            out.writeframes(pcm.tobytes())
        entries[id] = {'id': id, 'file': path.relative_to('public').as_posix(), 'seconds': len(pcm)/RATE,
                       'attack': anchor, 'source': source, 'cutSeconds': [start,end], 'gain': gain,
                       'sha256': digest(path)}

    for material, times in STEPS.items():
        for i, t in enumerate(times, 1):
            cut(f'{material}-{i}', material, t-.085, t+.235, -19.5, True)
    cut('soil-pour-a','water',5.1,7.0,-25)
    cut('soil-pour-b','water',14.25,16.15,-25)
    cut('steady-flow','water',5.75,7.75,-29)
    cut('hinge-open','hinge',.27,2.77,-25)
    cut('hinge-close','hinge',4.01,6.26,-25)
    cut('room-tone','room',5,22,-42)
    cut('cardboard-grip','box',2.12,2.50,-19,True)
    cut('cardboard-lift','box-rustle',.77,1.20,-24,True)
    cut('drive-reach','servo',1.33,2.20,-25)
    cut('drive-lift','servo',2.62,3.68,-25)
    cut('drive-return','servo',5.65,6.51,-26)
    cut('drive-retract','servo',7.23,8.06,-26)
    cut('joint-trim','motor',.040,.340,-29,True)
    cut('jaw-close','servo',10.32,10.54,-23,True)
    cut('jaw-release','servo',11.00,11.24,-25,True)
    cut('door-unlatch','latch',.35,.67,-24,True)
    cut('door-swing-open','door-normal',1.00,1.43,-28)
    cut('door-swing-close','door-normal',4.00,4.24,-28)
    cut('door-latch-home','door-normal',10.69,11.21,-19,True)
    cut('bag-lip-flex','leather',.43,1.06,-22,True)
    cut('bag-weight-settle','leather',6.15,6.88,-26,True)

    Path('src/examples/sound-stage-catalog.json').write_text(json.dumps({'sources':metadata,'recordings':entries},indent=2)+'\n')

if __name__ == '__main__':
    main()
