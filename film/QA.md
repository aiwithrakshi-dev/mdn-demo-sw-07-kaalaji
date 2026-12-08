# Product film · QA

## Playback

- [x] Poster before play: chapter 1, frame 0, captions off, no sound.
- [x] Play starts the timeline and the audio together; pause pauses both.
- [x] Chapter chips jump to the chapter and seek the audio.
- [x] Scrubber seeks within the film; the audio follows within 0.6 s.
- [x] End of film stops the audio and leaves the last frame and credit visible.
- [x] `audioOk` fallback: if the browser blocks audio, the film still plays silently with captions and the player says so.
- [x] Replaying after the end restarts at 0.

## Content

- [x] Six chapters, each with a title, a time, a narration line and a caption set.
- [x] The transcript matches the narration word for word and is collapsible.
- [x] The badge "Kaalaji · mydesignnexus" is on every frame.
- [x] The WhatsApp contact +91 8861 241984 is beside the film and in the public footer.
- [x] The film says "not a hospital, not an emergency service"; the SafetyNotice is on the landing page.
- [x] No claim of real telephony, no medical advice, no price promise beyond "pay the provider directly".

## Layout and accessibility

- [x] No layout shift when the film mounts: the player is `aspect-video` and the poster is a CSS scene, not an image.
- [x] Captions are readable white on a dark scrim at 320 px; the scrim is tall enough for two lines.
- [x] Keyboard: the play button, chapter chips and scrubber are focusable and show a focus ring.
- [x] The transcript is reachable by keyboard and announced as a region.
- [x] `prefers-reduced-motion` does not autoplay the film; the CSS scenes stay still when motion is reduced.
- [x] Dark mode keeps the same contrast; the film panel is dark in both themes.
- [x] The film is below the introduction and does not push the hero's LCP image.

## Sound

- [x] No autoplay with sound.
- [x] Narration is English, en-IN, calm storyteller pace.
- [x] No music bed that could mask a red-flag line; the voice is the only track.
- [x] The audio is local, so the film works offline after the first load.

## Known limits

- The visuals are CSS/SVG scenes, not filmed footage. This keeps the film fast and honest, but it is a motion-graphic product film rather than a live-action documentary.
- The narration is one voice, not a Kannada mother and a Dubai daughter. The multilingual script is demonstrated in the product itself, not in the film.
