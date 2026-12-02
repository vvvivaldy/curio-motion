"""Build the optional cleaned Foley, seamless bed and original cue palette."""
from array import array
from hashlib import sha256
import json
from math import cos, exp, log10, pi, sin, sqrt
from pathlib import Path
from subprocess import check_output
import wave

RATE = 48000
BANK = Path('public/audio/sfx/material-study')
ORIGINAL = Path('src/examples/sound-stage-catalog.json')
OUTPUT = Path('src/examples/sound-mix-catalog.json')

def decode(file, filters, cut=None):
    command = ['ffmpeg','-v','error','-xerror','-i',str(file)]
    if cut is not None:
        start, end = cut
        command += ['-ss',str(start),'-t',str(end-start)]
    raw = check_output(command + ['-ac','1','-ar',str(RATE),'-af',filters,'-f','f32le','-'])
    return array('f', raw)

def digest(path):
    return sha256(path.read_bytes()).hexdigest()

def rms(samples):
    return sqrt(sum(sample * sample for sample in samples) / len(samples))

def lower_recording_floor(samples, below_peak_db):
    """Gentle expansion of quiet regions. Interpolate gain, preserving sample positions."""
    block = RATE // 100
    levels = [rms(samples[i:i+block]) for i in range(0,len(samples),block)]
    peak = max(levels)
    if peak == 0:
        return samples
    # Look around each block so the gain begins to open before a transient.
    gains = []
    for i, _ in enumerate(levels):
        db = 20 * log10(max(1e-8, max(levels[max(0,i-2):i+3]) / peak))
        gains.append(.20 + .80 * min(1,max(0,(db-below_peak_db+10)/10)))
    gains.append(gains[-1])
    return (value * (gains[i//block] + (gains[i//block+1]-gains[i//block]) * (i%block)/block)
            for i,value in enumerate(samples))

def seamless_room(samples):
    length, overlap = round(6*RATE), round(.75*RATE)
    source = samples[2*RATE:2*RATE+length+overlap]
    assert len(source) == length + overlap
    blend = []
    for i in range(overlap):
        u=(1-cos(pi*i/(overlap-1)))/2
        blend.append((1-u)*source[length+i]+u*source[i])
    return blend + list(source[overlap:length])

def tone(seconds, low_hz, high_hz, level, family):
    """Dry authored tones. The mechanism has no vibrating noise floor."""
    phase=0.0
    for i in range(round(RATE*seconds)):
        t=i/RATE
        u=t/seconds
        curve=1-exp(-5*u)
        hz=low_hz+(high_hz-low_hz)*curve
        phase+=2*pi*hz/RATE
        if family=='bubble':
            shape=(1-exp(-t/.003))*exp(-t/(seconds*.27)) * (1-u)**1.25
            yield level*shape*(sin(phase)+.17*exp(-16*u)*sin(2.06*phase))
        else:
            shape=sin(pi*u)**1.5
            tick=.21*exp(-t/.016)*sin(2*pi*2590*t)
            yield level*(shape*(sin(phase)+.07*sin(2*phase))+tick)*min(1,t/.004)

def write_recording(id,samples,attack=0,source=None):
    path=BANK/(id+'.wav')
    data=array('h',(round(max(-1,min(1,sample))*32767) for sample in samples))
    with wave.open(str(path),'wb') as out:
        out.setparams((1,2,RATE,len(data),'NONE','not compressed'))
        out.writeframes(data.tobytes())
    return {'id':id,'file':path.relative_to('public').as_posix(),'attack':attack,'seconds':len(data)/RATE,
            'sha256':digest(path),**(source or {})}

def cosine_ramp(position):
    return .5 - .5*cos(pi * min(1,max(0,position)))


def prepare_contact(id, file, cut, filters, fades, target, attack, *, root=Path('public')):
    """Align a selected contact and print its short, sample-level edge fades."""
    source = root/file
    samples = decode(source, filters, cut)
    fade_in, fade_out = fades
    last = len(samples)-1
    shaped = [sample*cosine_ramp(i/(RATE*fade_in))*cosine_ramp((last-i)/(RATE*fade_out))
              for i,sample in enumerate(samples)]
    block = RATE//40
    peak = max(rms(shaped[i:i+block]) for i in range(0,len(shaped)-block+1,block//5))
    gain = 10**(target/20)/peak
    return write_recording('mix-'+id,(sample*gain for sample in shaped),attack,{
        'sourceFile':file,'sourceSha256':digest(source),'cutSeconds':cut,'filter':filters,
        'fadesSeconds':fades,'shortRmsTargetDbFS':target,'gain':gain,'bakedFades':True,
    })


def prepare_robot_contacts(original):
    """Match the selected grip and load probe, plus a quieter release."""
    return {id:prepare_contact(id,original[source_id]['file'],cut,filters,fades,target,attack)
            for id,source_id,cut,filters,fades,target,attack in [
        ('robot-grip-contact','door-unlatch',(.073,.157),'highpass=f=155,lowpass=f=4400',(.004,.017),-29,.028),
        ('robot-load-contact','joint-trim',(.038,.177),'highpass=f=150,lowpass=f=2060',(.008,.041),-34,.040),
        ('robot-release-contact','jaw-release',(.033,.144),'highpass=f=140,lowpass=f=3600',(.006,.026),-42,.030),
    ]}


def prepare_material_contacts():
    return {id:prepare_contact(id,'audio/sfx/material-study/'+file+'.wav',cut,filters,fades,target,attack)
            for id,file,cut,filters,fades,target,attack in [
        ('carrier-grip-early','mix-cardboard-grip',(0,.106),'anull',(.003,.030),-24.5,.007),
        ('carrier-off-floor-short','mix-cardboard-lift',(.071,.223),'anull',(.009,.047),-27.5,.060),
        ('bag-lip-single','mix-bag-lip-flex',(.199,.391),'anull',(.012,.055),-21.5,.074),
        ('bag-settle-soft','mix-bag-weight-settle',(.014,.153),'lowpass=f=1800',(.009,.048),-37.5,.031),
    ]}


def prepare_bookbinder_pickup():
    pickup_source = 'assets/sfx/material-study/sources/kevinpro-book-sounds-hq.mp3'
    pickup = prepare_contact('atlas-pickup', pickup_source, (.372,.502),
                             'highpass=f=105,lowpass=f=4900', (.012,.037), -33.5, .042, root=Path('.'))
    pickup.update(sourceCreator='kevinpro', sourceTitle='Book Sounds',
                  sourcePage='https://freesound.org/people/kevinpro/sounds/382231/',
                  sourcePreview='https://cdn.freesound.org/previews/382/382231_3142833-hq.mp3',
                  license='CC0-1.0', licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/')
    return pickup


def prepare_bookbinder_contacts():
    source = 'assets/sfx/material-study/sources/sheyvan-putting-down-book-hq.mp3'
    land = prepare_contact('atlas-to-table', source, (6.459,6.759),
                           'highpass=f=55,lowpass=f=6900', (.009,.078), -25.5, .084, root=Path('.'))
    land.update(sourceCreator='Sheyvan', sourceTitle='Putting Down Book',
                sourcePage='https://freesound.org/people/Sheyvan/sounds/480891/',
                sourcePreview='https://cdn.freesound.org/previews/480/480891_3248005-hq.mp3',
                license='CC0-1.0', licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/')
    return {'atlas-pickup': prepare_bookbinder_pickup(), 'atlas-to-table': land}


def prepare_carrier_tail():
    source = BANK/'mix-wood-3.wav'
    with wave.open(str(source),'rb') as wav:
        samples = array('h',wav.readframes(wav.getnframes()))
    start, end = round(.18*RATE), round(.242*RATE)
    for i in range(start,len(samples)):
        samples[i] = round(samples[i]*(.5+.5*cos(pi*min(1,(i-start)/(end-start)))))
    return write_recording('mix-carrier-last-step-tail',(sample/32767 for sample in samples),.1,{
        'sourceFile':source.relative_to('public').as_posix(),'sourceSha256':digest(source),
        'tailFadeSeconds':[.18,.242],'bakedFades':True,
    })


def prepare_chart_phrase():
    """Two groups of three plucked beats, then a soft resolution on the total."""
    fps, beat_frames, phrase_frames = 24, 14, 101
    notes = [
        (0,261.63,.88),(1,329.63,.49),(2,293.66,.35),(3,349.23,.78),
        (4,392.00,.38),(5,329.63,.31),(6,261.63,1),(6,329.63,.43),(6,392,.31),
    ]
    basses = [(0,130.81,.49),(3,174.61,.39),(6,130.81,.56)]
    samples = [0.0]*round(phrase_frames/fps*RATE)

    def strike(beat, frequency, level, bass=False):
        offset = round(beat*beat_frames/fps*RATE)
        length = min(len(samples)-offset,round((.74 if bass else .58)*RATE))
        for i in range(length):
            t = i/RATE
            attack = cosine_ramp(t/.020)
            decay = exp(-t/(.20 if bass else .127))
            release = 1-cosine_ramp((t-(.49 if bass else .32))/.25)
            phase = 2*pi*frequency*t
            body = sin(phase)+(.13 if bass else .26)*sin(2*phase)*exp(-t/.09)
            wood = .10*sin(3.017*phase)*exp(-t/.028)
            samples[offset+i] += level*attack*decay*release*(body+wood)

    for note in notes:
        strike(*note)
    for note in basses:
        strike(*note,bass=True)
    target = -31.5
    block = RATE//40
    peak = max(rms(samples[i:i+block]) for i in range(0,len(samples)-block+1,block//10))
    gain = 10**(target/20)/peak
    return write_recording('mix-chart-rhythm-phrase',(sample*gain for sample in samples),source={
        'recipe':'two groups of three plucked beats','beatFrames':beat_frames,'fps':fps,
        'resolutionOffsetFrames':6*beat_frames,'shortRmsTargetDbFS':target,
    })

def main():
    original=json.loads(ORIGINAL.read_text())['recordings']
    copies={}
    designed={}

    eligible={'wood','tile','concrete','box','box-rustle','door-normal','latch','leather','water'}
    recorded=[(entry['file'],entry['attack'],entry['source']) for entry in original.values()
              if entry['source'] in eligible]
    recorded += [('audio/sfx/courier/'+name+'.wav',attack,'courier') for name,attack in {
        'paper-soft-brush':.01,'shoe-wood-leather-02':.045,'shoe-wood-leather-01':.04,
        'wood-desk-touch':.03,'paper-pickup-note':.025,'paper-finger-pass':.005,'paper-turn-book':.13,
    }.items()]
    for file,attack,source in recorded:
        original_file=Path('public')/file
        filters='highpass=f=70,lowpass=f=8200'
        threshold=-31 if source=='water' else -24
        samples=decode(original_file,filters)
        id='mix-'+original_file.stem
        copies[file]=write_recording(id,lower_recording_floor(samples,threshold),attack,
                           {'sourceFile':file,'sourceSha256':digest(original_file),'filter':filters,
                            'expandBelowPeakDb':threshold})

    room_file=Path('public')/original['room-tone']['file']
    neutral=seamless_room(decode(room_file,'highpass=f=165,lowpass=f=1400'))
    gain=10**(-49/20)/rms(neutral)
    designed['air']=write_recording('mix-room-loop',(v*gain for v in neutral),
                          source={'sourceFile':original['room-tone']['file'],'sourceSha256':digest(room_file)})
    for name,length,low,high,level,family in [
        ('arm-reach',.28,925,1350,.048,'joint'),('arm-lift',.34,1050,1580,.055,'joint'),
        ('arm-settle',.19,1450,840,.041,'joint'),('arm-return',.25,1210,950,.048,'joint'),
        ('joint-close',.087,1900,1170,.062,'joint'),('joint-release',.094,1540,960,.048,'joint'),
        ('joint-light',.105,1650,1200,.029,'joint'),('joint-head',.13,1120,920,.032,'joint'),
        ('bubble-title',.15,890,550,.067,'bubble'),('bubble-growth-a',.14,960,590,.080,'bubble'),
        ('bubble-growth-b',.16,1325,750,.082,'bubble'),('bubble-total',.26,1510,780,.115,'bubble'),
        ('bubble-accent',.20,1740,990,.079,'bubble'),
    ]:
        designed[name]=write_recording('mix-'+name,tone(length,low,high,level,family),
                             source={'recipe':family,'frequenciesHz':[low,high],'level':level})
    designed.update(prepare_robot_contacts(original))
    designed['chart-rhythm-phrase']=prepare_chart_phrase()
    designed.update(prepare_material_contacts())
    designed['carrier-last-step-tail']=prepare_carrier_tail()
    designed.update(prepare_bookbinder_contacts())
    OUTPUT.write_text(json.dumps({'recorded':copies,'designed':designed},indent=2)+'\n')

if __name__ == '__main__':
    main()
