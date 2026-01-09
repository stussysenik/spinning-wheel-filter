# 🎡 Spin The Wheel - AR Filter

An augmented reality face filter that displays a spinning wheel covering your face. Nod to spin and see your fate!

![Platform](https://img.shields.io/badge/Platform-Mobile%20First-blue) ![Tech](https://img.shields.io/badge/Tech-MediaPipe%20%2B%20Three.js-green) ![License](https://img.shields.io/badge/License-MIT-yellow)

## 🎯 The Game

**Two outcomes with extreme odds:**

| Segment | Result | Probability | Wheel Coverage |
|---------|--------|-------------|----------------|
| � Orange | **WOW** (Rare Win!) | 1% | 97% visual |
| � Blue | DO YOU WANT A PRIZE? | 99% | 3% visual |

> **Design Note:** The wheel shows orange covering 97% of the visual pie, making wins *look* likely—but probability is inverted for dramatic effect!

**How to play:**
1. Allow camera access (loading spinner shows progress)
2. Position your face in the camera view
3. **Nod your head deliberately (~26° motion)** to spin the wheel
4. Watch the F1-speed spin with dramatic slowdown
5. See your result!
6. Nod again to play again

---

## 🛠 Tech Stack

| Technology | Purpose |
|------------|---------|
| [MediaPipe Face Landmarker](https://developers.google.com/mediapipe/solutions/vision/face_landmarker) | Real-time 468-landmark face mesh with GPU acceleration |
| [Three.js](https://threejs.org/) | WebGL-based 3D rendering engine |
| [Vite](https://vitejs.dev/) | Fast build tool with HTTPS for mobile camera access |
| Canvas 2D | Dynamic wheel sprite generation with rotation |
| Web Audio API | Click/tick/reveal sound effects |
| MediaRecorder API | Video capture with Web Share support |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ or Bun
- Device with camera (webcam or mobile phone)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/spinningwheel_filter.git
cd spinningwheel_filter

# Install dependencies
npm install   # or: bun install

# Start the development server
npm run dev   # or: bun run dev
```

### Mobile Testing

The dev server exposes network URLs with HTTPS:

```
➜  Local:   https://localhost:5173/
➜  Network: https://192.168.x.x:5173/
```

1. Connect your phone to the same WiFi network
2. Open the network URL on your mobile browser
3. Accept the self-signed certificate warning
4. Allow camera permissions

> **Note:** HTTPS is required for camera access on mobile. The `@vitejs/plugin-basic-ssl` plugin provides automatic SSL certificates.

---

## 📁 Project Structure

```
spinningwheel_filter/
├── index.html              # Entry point with loading screen
├── src/
│   ├── main.js             # Game state machine & loop
│   ├── style.css           # Mobile-first styles + loading screen
│   ├── ar/
│   │   ├── FaceTracker.js  # MediaPipe face detection wrapper
│   │   ├── NodDetector.js  # Head gesture detection with smoothing
│   │   └── Scene.js        # Three.js scene, wheel & text sprites
│   ├── audio/
│   │   └── AudioController.js  # Sound effects
│   └── ui/
│       └── Recorder.js     # Video recording & sharing
├── public/
│   └── models/
│       └── face_landmarker.task  # MediaPipe WASM model (~4MB)
├── vite.config.js          # Vite + SSL configuration
└── package.json
```

---

## 🎮 Game States

```
IDLE → SPINNING → RESULT → PLAY_AGAIN
  ↑                            │
  └────────────────────────────┘
```

| State | Duration | Description |
|-------|----------|-------------|
| `IDLE` | ∞ | Wheel visible, "NOD TO SPIN" below, waiting for nod |
| `SPINNING` | 10s | Wheel rotates with cubic easing, tick sounds play |
| `RESULT` | 5s | Shows "WOW" or "DO YOU WANT A PRIZE?" below wheel |
| `PLAY_AGAIN` | ∞ | Shows "NOD TO SPIN AGAIN", waiting for nod |

---

## ⚙️ Configuration

### Probability (main.js)

```javascript
// Line ~32: Currently 1% rare, 99% common
const isRare = Math.random() < 0.01;

// For 50/50 odds:
const isRare = Math.random() < 0.5;
```

### Spin Duration (main.js)

```javascript
const state = {
  spinDuration: 10000, // 10 seconds - adjust as needed
};
```

### Nod Sensitivity (NodDetector.js)

```javascript
// Current settings (less sensitive to prevent accidental triggers):
this.HISTORY_SIZE = 15;      // Frames to sample
this.NOD_THRESHOLD = 0.45;   // Radians (~26°) required
this.cooldown = 45;          // Frames before next trigger (0.75s at 60fps)
this.SMOOTHING_FACTOR = 0.4; // Pitch value smoothing
```

### Face Tracking Smoothness (Scene.js)

```javascript
// Position lerping factor (lower = smoother, higher = more responsive)
this.POSITION_SMOOTHING = 0.3;
```

---

## 🧠 Technical Details

### Face Tracking Pipeline

1. **MediaPipe FaceLandmarker** runs on GPU (`delegate: "GPU"`)
2. Outputs 468 facial landmarks + transformation matrix per frame
3. `smoothLandmarks: true` enables temporal filtering on landmarks
4. Scene extracts nose tip position + cheek landmarks for face width
5. Lerp-based smoothing reduces jitter on position updates

### Nod Detection Algorithm

```
1. Extract pitch (rotation.x) from face transformation matrix
2. Apply temporal smoothing: smoothedPitch += (raw - smoothed) * 0.4
3. Maintain rolling 15-frame history of smoothed pitch values
4. Detect nod when: max(history) - min(history) > 0.45 radians
5. Enter 45-frame cooldown to prevent rapid re-triggers
```

### Wheel Visual vs Probability Illusion

The wheel segments are intentionally deceptive:
- **Orange segment:** 349.2° (97% of wheel) → Actually wins only 1% of spins
- **Blue segment:** 10.8° (3% of wheel) → Actually wins 99% of spins

Landing angle is calculated based on true probability, then mapped to the correct visual segment.

---

## 📹 Recording

Tap the record button to capture your spin:

1. Records canvas at native framerate via MediaRecorder
2. Captures microphone audio (if permitted)
3. Uses Web Share API on mobile for instant sharing
4. Falls back to direct download on desktop

---

## 🏗 Build & Deploy

```bash
# Production build
npm run build

# Preview production build locally
npm run preview
```

Output is in `dist/` — deploy to any static hosting (Vercel, Netlify, GitHub Pages).

---

## 📝 License

MIT — fork, modify, and share freely.

## 🙏 Credits

- [MediaPipe](https://mediapipe.dev/) by Google for real-time face tracking
- [Three.js](https://threejs.org/) community for the 3D rendering engine
- Original CV filter concept adapted for spinning wheel mechanics