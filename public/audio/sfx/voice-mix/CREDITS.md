# Материалы пробы речи и музыки

- `look-out.wav` — unfa, «Look out, Tex!», Freesound 187359, CC0 1.0.
  В поставке вырезка из официального публичного HQ MP3-превью. Полный FLAC на странице требует входа. Превью и разрешение на распространение указаны по отдельности. Запись используется только как звук офлайн-реплики.
- `yard-score.wav` — оригинальная музыкальная фраза Curio Motion. Исходник в `compose-bed.py`, запись 48 кГц, моно, 11 секунд. Музыка и рецепт поставляются под лицензией проекта.

[Страница автора и CC0](https://freesound.org/people/unfa/sounds/187359/) · [Официальное HQ MP3-превью](https://cdn.freesound.org/previews/187/187359_1038806-hq.mp3) · [Текст CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

SHA-256 превью `bc3f59797670052e2fa3bc2df91368513ad8eed91aa41b4fa27fe805c697cce3`.

```sh
ffmpeg -i voice-hq.mp3 -af 'highpass=f=85,lowpass=f=10500,afade=t=in:st=0:d=0.015,afade=t=out:st=1.86:d=0.056' -ac 1 -ar 48000 -t 1.916667 -c:a pcm_s16le public/audio/sfx/voice-mix/look-out.wav
python3 assets/sfx/voice-mix/compose-bed.py
```

| WAV | SHA-256 |
| --- | --- |
| `look-out.wav` | `75349b7e4d7b3a5d67323ccbcaabe9667d70e2e8710e712cebece9bd49b9a336` |
| `yard-score.wav` | `4ce5cb42e6ba3f064b7ecf60dc9f1a19c1e45c365e931e50ac715153115c17c8` |
