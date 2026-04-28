# Radio K5 • Digital Oscillator

A dependency-free, self-hosted WebAudio synth package.

## Run locally

```bash
./start.sh
```

Then open:

```text
http://127.0.0.1:8787
```

To stop the local server:

```bash
./stop.sh
```

## Optional settings

Change the port:

```bash
PORT=9000 ./start.sh
```

Open the browser automatically when starting:

```bash
OPEN_BROWSER=1 ./start.sh
```

Bind to all network interfaces for LAN testing:

```bash
BIND_HOST=0.0.0.0 ./start.sh
```

## Controls

- Press **Start Audio** first if the browser blocks sound.
- Computer keyboard: **A W S E D F T G Y H U J K**.
- Octave down/up: **Z / X**.
- The on-screen piano supports mouse, touch, and stylus.
- **Panic / Stop All** immediately releases stuck voices.

## Improvements over the original sketch

- Fixed the invalid oscillator type: `saw` is now WebAudio-valid `sawtooth`.
- AudioContext is unlocked by user gesture, avoiding browser autoplay failures.
- Added true polyphony instead of one global oscillator.
- Added touch, mouse, pointer, and computer-keyboard support.
- Added live waveform, filter, resonance, volume, and delay updates.
- Added sub oscillator, filter envelope, delay, compressor, and soft clipper safety.
- Added oscilloscope visualizer.
- Added local server scripts with PID/log handling.
- Removed external dependencies. Everything needed is inside this folder.
