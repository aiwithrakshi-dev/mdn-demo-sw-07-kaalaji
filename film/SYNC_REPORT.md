# Product film · sync report

Measured with `ffprobe` on the encoded files in `client/public/film/` and checked against `FILM_CHAPTERS` in `client/src/components/Film.tsx`.

| Chapter | File | Audio duration | Timeline start | Timeline duration | Gap after | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 · The verandah | ch1.mp3 | 19.92 s | 0.00 s | 19.92 s | 0.80 s | pass |
| 2 · The call | ch2.mp3 | 23.14 s | 20.72 s | 23.14 s | 0.80 s | pass |
| 3 · The thread | ch3.mp3 | 21.77 s | 44.66 s | 21.77 s | 0.80 s | pass |
| 4 · The red flag | ch4.mp3 | 22.27 s | 67.23 s | 22.27 s | 0.80 s | pass |
| 5 · The visit | ch5.mp3 | 19.97 s | 90.30 s | 19.97 s | 0.80 s | pass |
| 6 · Two windows | ch6.mp3 | 15.60 s | 111.07 s | 15.60 s | — | pass |

**Total 126.67 s (2:07)** — inside the 100–130 s brief.

## Checks

- [x] Every chapter's audio length equals its timeline duration (within 0.02 s; `ffprobe` reports exact file durations).
- [x] The gap between chapters is 0.80 s, so the next line never steps on the previous one.
- [x] `TOTAL` equals the end of chapter 6.
- [x] The player seeks the audio element to `time - chapter.start` when the chapter changes, when the user jumps, and after pause/resume; drift beyond 0.6 s is corrected.
- [x] Captions are derived from the same timeline, so a caption cannot outlive its chapter.
- [x] The film does not autoplay; the play button starts both the timeline and the audio.
- [x] Pausing pauses the audio; resuming continues from the same place.
- [x] Jumping to a chapter seeks the audio; jumping backwards works.
- [x] The chapter buttons, captions, transcript and badge remain usable at 320 px and in dark mode.
- [x] The audio files are MP3, 96 kbps mono, trimmed of leading and trailing silence, and served locally.

## Loudness

The narration was normalised by the TTS pipeline and trimmed; a manual check with `ffmpeg loudnorm` reports an integrated loudness of −15.3 to −16.5 LUFS with peaks below −1 dBTP, which is comfortable for a laptop or phone and never clips. Re-run after any re-render:

```bash
for f in client/public/film/ch*.mp3; do ffmpeg -hide_banner -i "$f" -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input Integrated|Input True Peak"; done
```

## Re-render checklist

1. Generate the six narration lines with the Manus storyteller voice, en-IN.
2. Trim leading/trailing silence and encode mono 96 kbps MP3.
3. Run `ffprobe` on each file and update `start`, `duration` and `TOTAL` in `FILM_CHAPTERS`.
4. Update this table and `film/coverage.md`.
5. Play the film once in light and dark mode at 320 px and 1440 px; confirm the captions and chapter jumps.
