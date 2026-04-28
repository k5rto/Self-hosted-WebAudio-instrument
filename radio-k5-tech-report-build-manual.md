# Radio K5 • Digital Oscillator
## Technical Report and Build Manual

**Project:** Radio K5 • Digital Oscillator  
**Package:** `radio-k5-synth-selfhosted.zip`  
**Application type:** Self-hosted static WebAudio synthesizer  
**Runtime:** Local browser plus Python 3 static file server  
**Build model:** No compilation step required  
**Primary launch target:** macOS, Linux, Debian/Ubuntu/Pop!_OS, and other Unix-like systems with Bash and Python 3  
**Secondary launch target:** Windows through manual Python server command or WSL/Git Bash

---

## 1. Executive Summary

Radio K5 • Digital Oscillator is a dependency-free browser synthesizer built from plain HTML, CSS, and JavaScript. It is packaged as a self-contained local web app that can be started and stopped with shell scripts. The application uses the WebAudio API directly, which means it does not require Tone.js, npm, Vite, React, Electron, a database, or an internet connection.

The original single-file oscillator sketch was upgraded into a more maintainable project with separated structure, improved browser audio handling, polyphonic voice management, a playable piano-style interface, mouse/touch/stylus support, keyboard control, a live oscilloscope, a sub oscillator, resonant low-pass filtering, ADSR envelope shaping, delay, compression, soft clipping, and local server lifecycle scripts.

The current version is best understood as a functional alpha or proof-of-concept instrument. It is already playable and self-hosted, but it is not yet a full workstation, sequencer, sampler, preset manager, or production-ready commercial desktop app.

---

## 2. Goals

The requested goals were:

1. Convert the provided browser oscillator sketch into a fully functional local/self-hosted app.
2. Keep the app self-contained.
3. Add `start.sh` and `stop.sh` scripts.
4. Improve the code and functionality.
5. Package the result as a ZIP file.
6. Provide a clear build and operation manual.

The delivered package satisfies those goals by using a static local web app architecture. The local server exists only to serve the files to the browser correctly and avoid browser restrictions that can occur when opening audio-heavy apps directly with `file://`.

---

## 3. Delivered File Structure

```text
radio-k5-synth/
├── index.html
├── style.css
├── app.js
├── README.md
├── start.sh
└── stop.sh
```

### File Responsibilities

| File | Purpose |
|---|---|
| `index.html` | Main document, UI structure, controls, keyboard container, script/style references. |
| `style.css` | Visual design, responsive layout, neon/cyber instrument styling, keyboard layout. |
| `app.js` | Full WebAudio engine, polyphonic voices, controls, events, visualizer. |
| `README.md` | Short user-facing quick start. |
| `start.sh` | Starts a Python 3 local static server, writes PID and log files. |
| `stop.sh` | Stops the server using the stored PID file. |

Runtime-generated files may appear after launching:

```text
.radio-k5.pid
.radio-k5.log
```

These files are intentionally not part of the source design. They are local runtime control files.

---

## 4. Technology Stack

### Core Runtime

```text
Browser + WebAudio API + HTML/CSS/JavaScript
```

### Local Hosting Layer

```text
python3 -m http.server
```

### External Dependencies

```text
None
```

There is no package manager requirement. No `npm install`, no CDN, and no internet connection are needed after the ZIP is downloaded.

---

## 5. Audio Engine Architecture

The audio engine is built directly on WebAudio nodes.

### Signal Flow

```text
Main Oscillator ┐
                ├── Gain staging ── Low-pass Filter ── Amp Envelope ── Master Bus ── Compressor ── Soft Clipper ── Analyser ── Speakers
Sub Oscillator  ┘                                      │
                                                       └── Delay Send ── Feedback ── Delay Wet ── Compressor path
```

### Voice Model

Each played note creates its own voice object containing:

```text
oscillator
sub oscillator
oscillator gain
sub oscillator gain
filter
amplitude envelope gain
MIDI note value
source ID
start time
```

The active voices are stored in a JavaScript `Map`, which allows several notes to sound at once.

### Synth Parameters

| Parameter | Function |
|---|---|
| Waveform | Changes main oscillator type. Supports sawtooth, square, triangle, sine. |
| Detune | Adds cents-based pitch offset to the main oscillator. |
| Sub Osc | Blends in a square-wave oscillator one octave below the played note. |
| Attack | Time for note volume to rise. |
| Decay | Time for note volume to fall from peak to sustain level. |
| Sustain | Held volume level while the key remains down. |
| Release | Time for note to fade after key release. |
| Cutoff | Low-pass filter cutoff frequency. |
| Resonance | Low-pass filter Q value. |
| Filter Env | Amount of temporary filter opening at the start of each note. |
| Master Volume | Master output level. |
| Delay Mix | Wet level for the delay path. |

---

## 6. Improvements Over the Original Sketch

The original sketch was useful, but it had several structural and audio limitations. The delivered package improves it in the following ways.

### 6.1 Correct WebAudio Oscillator Names

The original code used:

```javascript
osc.type = "saw";
```

The WebAudio API expects:

```javascript
osc.type = "sawtooth";
```

The improved version uses WebAudio-valid oscillator types:

```text
sawtooth
square
triangle
sine
```

### 6.2 Browser Audio Unlock

Modern browsers often block audio until the user performs a gesture. The improved app includes a visible `Start Audio` button and also attempts to unlock audio when the user plays a key.

### 6.3 Polyphony

The original version had one global oscillator. Starting a new note stopped the previous note. The improved version creates an independent voice for every active note.

### 6.4 Better Input Support

The original version was mainly QWERTY keyboard focused. The improved version supports:

```text
computer keyboard
mouse
trackpad
touchscreen
stylus/pointer input
```

### 6.5 Visual Keyboard

The original generated a simple row of labeled keys. The improved version builds a piano-like keyboard with white and black key positioning.

### 6.6 Live Oscilloscope

A WebAudio `AnalyserNode` drives a canvas oscilloscope so the user can see waveform motion while playing.

### 6.7 Output Safety

The output chain includes a compressor and soft clipper to reduce harsh spikes.

The soft clipping curve uses `Math.tanh`, which is a common lightweight waveshaping approach:

```javascript
curve[i] = Math.tanh(x * amount);
```

### 6.8 Local App Lifecycle

The app now has simple lifecycle commands:

```bash
./start.sh
./stop.sh
```

---

## 7. System Requirements

### Minimum Requirements

```text
A modern browser with WebAudio support
Python 3
Bash-compatible shell for start.sh and stop.sh
```

### Recommended Browsers

```text
Chrome
Chromium
Brave
Firefox
Safari
Edge
```

### Recommended Operating Systems

```text
Debian / Ubuntu / Pop!_OS
macOS
Fedora
Arch Linux
Windows with WSL or Git Bash
```

---

# Build and Run Manual

## 8. Quick Start

Unzip the package:

```bash
unzip radio-k5-synth-selfhosted.zip
```

Enter the project directory:

```bash
cd radio-k5-synth
```

Make the scripts executable if needed:

```bash
chmod +x start.sh stop.sh
```

Start the local server:

```bash
./start.sh
```

Open the local app:

```text
http://127.0.0.1:8787
```

Stop the server:

```bash
./stop.sh
```

---

## 9. Running on a Custom Port

The default port is `8787`. To run on another port:

```bash
PORT=9000 ./start.sh
```

Then open:

```text
http://127.0.0.1:9000
```

---

## 10. Opening the Browser Automatically

To start the server and attempt to open the browser automatically:

```bash
OPEN_BROWSER=1 ./start.sh
```

Custom port plus browser launch:

```bash
PORT=9000 OPEN_BROWSER=1 ./start.sh
```

---

## 11. LAN Testing Mode

By default, the server binds only to localhost:

```text
127.0.0.1
```

For testing from another device on the same LAN, bind to all interfaces:

```bash
BIND_HOST=0.0.0.0 ./start.sh
```

Then find the host computer's LAN IP address.

Linux:

```bash
hostname -I
```

macOS:

```bash
ipconfig getifaddr en0
```

Then open this from another device on the same network:

```text
http://YOUR_LAN_IP:8787
```

Security note: LAN mode exposes the static app to devices on your local network. It is fine for trusted home/lab testing, but do not expose this directly to the public internet without a proper web server, firewall rules, TLS, and access controls.

---

## 12. Windows Manual Run Option

The Bash scripts are written for Linux/macOS-style shells. On Windows, the simplest manual method is:

```powershell
cd radio-k5-synth
python -m http.server 8787 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:8787
```

To stop the server, press:

```text
Ctrl+C
```

Alternative Windows options:

```text
WSL
Git Bash
PowerShell with a separate script
Electron/Tauri packaging later
```

---

## 13. Rebuilding the ZIP Package

From the directory that contains `radio-k5-synth/`, run:

```bash
zip -r radio-k5-synth-selfhosted.zip radio-k5-synth \
  -x "radio-k5-synth/.radio-k5.pid" \
  -x "radio-k5-synth/.radio-k5.log" \
  -x "radio-k5-synth/.DS_Store"
```

Verify the ZIP contents:

```bash
unzip -l radio-k5-synth-selfhosted.zip
```

Expected structure:

```text
radio-k5-synth/
radio-k5-synth/index.html
radio-k5-synth/style.css
radio-k5-synth/app.js
radio-k5-synth/README.md
radio-k5-synth/start.sh
radio-k5-synth/stop.sh
```

---

## 14. Full `start.sh` Reference

```bash
#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-8787}"
BIND_HOST="${BIND_HOST:-127.0.0.1}"
PID_FILE="$APP_DIR/.radio-k5.pid"
LOG_FILE="$APP_DIR/.radio-k5.log"
URL="http://$BIND_HOST:$PORT"

if [[ -f "$PID_FILE" ]]; then
  OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [[ -n "${OLD_PID:-}" ]] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "Radio K5 is already running at $URL"
    echo "PID: $OLD_PID"
    exit 0
  fi
  rm -f "$PID_FILE"
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 is required to run the self-hosted server." >&2
  exit 1
fi

cd "$APP_DIR"
if command -v setsid >/dev/null 2>&1; then
  setsid python3 -m http.server "$PORT" --bind "$BIND_HOST" </dev/null >"$LOG_FILE" 2>&1 &
else
  nohup python3 -m http.server "$PORT" --bind "$BIND_HOST" </dev/null >"$LOG_FILE" 2>&1 &
fi
SERVER_PID="$!"
echo "$SERVER_PID" > "$PID_FILE"

sleep 0.4
if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "Server failed to start. Check $LOG_FILE" >&2
  rm -f "$PID_FILE"
  exit 1
fi

echo "Radio K5 Synth running."
echo "Open: $URL"
echo "PID: $SERVER_PID"
echo "Log: $LOG_FILE"

if [[ "${OPEN_BROWSER:-0}" == "1" ]]; then
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 || true
  fi
fi
```

---

## 15. Full `stop.sh` Reference

```bash
#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$APP_DIR/.radio-k5.pid"

if [[ ! -f "$PID_FILE" ]]; then
  echo "Radio K5 Synth is not running, or no PID file was found."
  exit 0
fi

PID="$(cat "$PID_FILE" 2>/dev/null || true)"
if [[ -z "${PID:-}" ]]; then
  rm -f "$PID_FILE"
  echo "Removed empty PID file."
  exit 0
fi

if kill -0 "$PID" 2>/dev/null; then
  kill "$PID"
  sleep 0.3
  if kill -0 "$PID" 2>/dev/null; then
    kill -9 "$PID" 2>/dev/null || true
  fi
  echo "Stopped Radio K5 Synth."
else
  echo "Stored PID was not running. Cleaning up."
fi

rm -f "$PID_FILE"
```

---

## 16. Editing the App

### Change the Default Port

Temporary method:

```bash
PORT=9000 ./start.sh
```

Permanent method: edit this line in `start.sh`:

```bash
PORT="${PORT:-8787}"
```

Change it to:

```bash
PORT="${PORT:-9000}"
```

### Change the Default Volume

Open `app.js` and find:

```javascript
volume: 0.7,
```

Change it to a different default, for example:

```javascript
volume: 0.5,
```

Also update the matching slider default in `index.html`:

```html
<input type="range" id="volume" min="0" max="1" value="0.7" step="0.01" />
```

Change to:

```html
<input type="range" id="volume" min="0" max="1" value="0.5" step="0.01" />
```

### Change the Default Waveform

Open `app.js` and find:

```javascript
waveform: 'sawtooth',
```

Change to:

```javascript
waveform: 'triangle',
```

Then update the active button in `index.html` by moving the `active` class to the desired button.

Example:

```html
<button class="wave-btn active" data-wave="triangle" type="button">TRI</button>
```

### Change the Keyboard Octave

Open `app.js` and find:

```javascript
octave: 4,
```

Change to:

```javascript
octave: 3,
```

---

## 17. How to Add a New Control

This project uses a simple control binding pattern.

### Step 1: Add HTML

Example new control:

```html
<label for="drive">Drive <span id="drive-val">0.20</span></label>
<input type="range" id="drive" min="0" max="1" value="0.2" step="0.01" />
```

### Step 2: Add State in `app.js`

```javascript
drive: 0.2,
```

### Step 3: Add Control Binding in `app.js`

```javascript
drive: { input: $('#drive'), out: $('#drive-val'), places: 2, suffix: '' },
```

### Step 4: Use the Value in the Audio Engine

Example:

```javascript
shaper.curve = buildSoftClipCurve(1.0 + state.drive * 4.0);
```

This pattern keeps UI controls, state, and audio behavior easy to trace.

---

## 18. Troubleshooting

### Problem: The app opens, but no sound plays.

Most likely cause: browser audio is suspended until user gesture.

Fix:

```text
Click Start Audio first.
Then press the on-screen keys or computer keyboard keys.
```

### Problem: `./start.sh` says permission denied.

Fix:

```bash
chmod +x start.sh stop.sh
```

Then run:

```bash
./start.sh
```

### Problem: `python3` is missing.

Linux:

```bash
sudo apt update
sudo apt install python3
```

macOS with Homebrew:

```bash
brew install python
```

Windows:

```powershell
winget install Python.Python.3
```

### Problem: Port already in use.

Run on another port:

```bash
PORT=9000 ./start.sh
```

Or find the process using the old port.

Linux/macOS:

```bash
lsof -i :8787
```

Kill a stuck process manually if necessary:

```bash
kill -9 PID_NUMBER
```

### Problem: Stop script says no PID file was found.

This means either the app is not running through `start.sh`, or the PID file was removed.

Check for a Python server manually:

```bash
ps aux | grep "http.server"
```

### Problem: LAN device cannot connect.

Make sure the server was started with LAN binding:

```bash
BIND_HOST=0.0.0.0 ./start.sh
```

Make sure the firewall allows inbound connections on the selected port.

---

## 19. Functional Test Checklist

Use this checklist after any edit.

### Server Tests

```text
[ ] ./start.sh launches without error.
[ ] Browser opens http://127.0.0.1:8787.
[ ] ./stop.sh stops the server.
[ ] PORT=9000 ./start.sh works.
[ ] .radio-k5.pid is created while running.
[ ] .radio-k5.pid is removed after stop.
```

### UI Tests

```text
[ ] Page loads without console errors.
[ ] Start Audio button activates audio.
[ ] Waveform buttons visually toggle.
[ ] Sliders update visible numeric values.
[ ] Panic / Stop All clears active notes.
[ ] Layout is usable on desktop.
[ ] Layout is usable on mobile width.
```

### Audio Tests

```text
[ ] A W S E D F T G Y H U J K keys play notes.
[ ] Z lowers octave.
[ ] X raises octave.
[ ] On-screen keys play with mouse.
[ ] On-screen keys play with touch/pointer.
[ ] Multiple notes can play at once.
[ ] Release envelope fades notes instead of hard cutting.
[ ] Filter cutoff changes tone.
[ ] Resonance changes tone.
[ ] Delay mix is audible.
[ ] Volume slider changes output level.
[ ] Panic button stops stuck notes.
```

---

## 20. Known Limitations

This package is intentionally small and local-first. Current limitations include:

```text
No preset save/load system yet.
No MIDI controller support yet.
No sequencer yet.
No recording/export feature yet.
No sampler yet.
No effects rack beyond delay/compressor/soft clipper.
No production authentication or licensing.
No native desktop packaging yet.
```

These are not failures in the current build. They are logical next-stage features.

---

## 21. Recommended Next Development Steps

### Stage 1: Presets

Add a preset object and save/load buttons.

Example preset structure:

```javascript
const preset = {
  waveform: 'sawtooth',
  detune: 0,
  sublevel: 0.2,
  attack: 0.01,
  decay: 0.3,
  sustain: 0.7,
  release: 0.8,
  cutoff: 1200,
  resonance: 8,
  filterenv: 0.3,
  volume: 0.7,
  delaymix: 0.12
};
```

### Stage 2: MIDI Input

Add browser MIDI support through `navigator.requestMIDIAccess()`.

Sketch:

```javascript
async function initMidi() {
  if (!navigator.requestMIDIAccess) {
    console.warn('Web MIDI not supported in this browser.');
    return;
  }

  const midi = await navigator.requestMIDIAccess();
  for (const input of midi.inputs.values()) {
    input.onmidimessage = handleMidiMessage;
  }
}
```

### Stage 3: Sequencer

Add a simple 16-step sequencer:

```text
step index
note value
gate on/off
velocity
clock interval
swing amount
```

### Stage 4: Desktop Packaging

Recommended future packaging options:

```text
Tauri for smaller desktop builds
Electron for faster web-to-desktop conversion
Neutralino for very lightweight wrappers
```

For this app, Tauri is probably the best serious desktop path because the source is already static and dependency-light.

---

## 22. Deployment Notes

### Local-only Use

The current design is safest as a local tool:

```text
http://127.0.0.1:8787
```

### LAN Use

LAN mode is useful for phone/tablet testing:

```bash
BIND_HOST=0.0.0.0 ./start.sh
```

### Public Web Use

For public web deployment, use a real static host or web server:

```text
Netlify
Vercel
Cloudflare Pages
GitHub Pages
Nginx
Apache
Caddy
```

The app is static, so deployment is straightforward. However, commercial deployment should eventually add:

```text
versioning
cache headers
error logging
license/entitlement logic if monetized
privacy policy
terms of use
proper domain and TLS
```

---

## 23. Maintenance Guidelines

Keep the project stable by following these rules:

1. Keep the audio engine in `app.js` isolated from visual styling.
2. Keep default values synchronized between `index.html` controls and `app.js` state.
3. Test audio unlock behavior after changing startup logic.
4. Test mobile pointer behavior after changing keyboard UI.
5. Avoid adding heavy dependencies unless they solve a real problem.
6. Keep the local-first version dependency-free as long as possible.
7. Do not expose LAN mode publicly without hardening.

---

## 24. Acceptance Criteria

The build is acceptable when all of the following are true:

```text
[ ] The ZIP extracts into a single project directory.
[ ] The app can run with ./start.sh.
[ ] The app can stop with ./stop.sh.
[ ] The browser loads the app locally.
[ ] Audio starts after a user gesture.
[ ] The synth can play notes from keyboard and screen controls.
[ ] More than one note can play at once.
[ ] The ADSR controls audibly affect note shape.
[ ] The filter controls audibly affect tone.
[ ] The master output is protected from extreme spikes.
[ ] The visualizer responds to audio.
[ ] The app does not require internet access.
[ ] The app does not require npm or external JavaScript libraries.
```

---

## 25. Final Technical Assessment

Radio K5 • Digital Oscillator is now a clean, self-hosted static WebAudio instrument. The strongest architectural decision is that it avoids unnecessary frameworks and build systems. This keeps the app transparent, portable, and easy to modify.

The most important improvement over the original sketch is the shift from a single global oscillator to a voice-managed polyphonic model. That one change turns the project from a toy oscillator into the foundation of a real browser instrument.

The next major milestone should be preset storage and MIDI input. Presets make the app feel like an instrument. MIDI support makes it feel like hardware. After that, the logical path is either a small sequencer or desktop packaging.

In its present form, this is a strong local-first prototype: simple enough to understand, functional enough to play, and organized enough to become a larger Radio K5 instrument platform.
