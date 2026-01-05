# 🎡 Spin The Wheel - AR Filter

An augmented reality face filter that displays a spinning wheel above your head. Nod to spin and see your fate!

![Demo](https://img.shields.io/badge/Platform-Mobile%20First-blue) ![Tech](https://img.shields.io/badge/Tech-MediaPipe%20%2B%20Three.js-green)

## 🎯 The Game

**Two outcomes with extreme odds:**

| Color | Result | Probability |
|-------|--------|-------------|
| 🟢 Emerald Green | **RARE WIN!** | 10% |
| 🔴 Hot Red | Common | 90% |

**How to play:**
1. Allow camera access
2. Look at the camera so your face is detected
3. **Nod your head** to spin the wheel
4. Watch the wheel spin and decelerate
5. See your result!
6. Nod again to play again

## 🛠 Tech Stack

- **[MediaPipe Face Landmarker](https://developers.google.com/mediapipe/solutions/vision/face_landmarker)** - Real-time face detection & tracking
- **[Three.js](https://threejs.org/)** - 3D rendering engine
- **[Vite](https://vitejs.dev/)** - Fast development server with HTTPS support
- **Canvas 2D** - Wheel rendering with dynamic rotation

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A device with a camera (webcam or mobile)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/spinningwheel_filter.git
cd spinningwheel_filter

# Install dependencies
npm install

# Start the development server
npm run dev
```

### Mobile Testing

The dev server exposes network URLs by default:

```
➜  Network: https://192.168.x.x:5173/
```

1. Connect your phone to the same WiFi network
2. Open the network URL on your mobile browser
3. Accept the self-signed certificate warning
4. Allow camera permissions

> **Note:** HTTPS is required for camera access on mobile. The `@vitejs/plugin-basic-ssl` plugin handles this automatically.

## 📁 Project Structure

```
spinningwheel_filter/
├── index.html          # Entry point
├── src/
│   ├── main.js         # Game logic & state machine
│   ├── style.css       # Mobile-first styles
│   ├── ar/
│   │   ├── FaceTracker.js   # MediaPipe face detection
│   │   ├── NodDetector.js   # Head nod gesture detection
│   │   └── Scene.js         # Three.js scene & wheel rendering
│   └── ui/
│       └── Recorder.js      # Video recording & sharing
├── public/
│   └── models/
│       └── face_landmarker.task  # MediaPipe model
├── vite.config.js      # Vite configuration
└── package.json
```

## 🎮 Game States

```
IDLE → SPINNING → RESULT → PLAY_AGAIN
  ↑                            │
  └────────────────────────────┘
```

| State | Description |
|-------|-------------|
| `IDLE` | Waiting for first nod |
| `SPINNING` | Wheel is rotating with physics-based easing |
| `RESULT` | Showing the outcome (3 seconds) |
| `PLAY_AGAIN` | Waiting for nod to restart |

## ⚙️ Configuration

### Adjusting Probabilities

In `src/main.js`, modify the probability threshold:

```javascript
// Currently 10% rare, 90% common
const isRare = Math.random() < 0.1;

// For 50/50 odds:
const isRare = Math.random() < 0.5;
```

### Adjusting Spin Duration

```javascript
const state = {
  spinDuration: 4000, // 4 seconds - adjust as needed
};
```

### Adjusting Nod Sensitivity

In `src/ar/NodDetector.js`:

```javascript
// Lower = more sensitive, Higher = requires more pronounced nod
if (delta > 0.3) { // 0.3 radians ≈ 17 degrees
```

## 📹 Recording

Tap the record button to capture your spin! The app will:
1. Record the canvas at 60fps
2. Include microphone audio
3. Offer to share via Web Share API (mobile)
4. Fall back to direct download (desktop)

## 📝 License

MIT

## 🙏 Credits

- Original CV filter concept adapted for spinning wheel mechanics
- MediaPipe by Google
- Three.js community