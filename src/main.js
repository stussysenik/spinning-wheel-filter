import './style.css';
import { FaceTracker } from './ar/FaceTracker.js';
import { Scene } from './ar/Scene.js';
import { NodDetector } from './ar/NodDetector.js';
import { Recorder } from './ui/Recorder.js';

// App State
const state = {
  mode: 'IDLE', // IDLE, SPINNING, RESULT, PLAY_AGAIN
  currentRotation: 0,
  targetRotation: 0,
  spinStartTime: 0,
  spinDuration: 4000, // 4 seconds spin
  resultTime: 0,
  isRareWin: false
};

// Easing function for smooth deceleration
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// Calculate the target rotation based on probability
function calculateTargetRotation() {
  // 10% chance for rare (green), 90% for common (red)
  const isRare = Math.random() < 0.1;
  state.isRareWin = isRare;

  // Wheel segments:
  // - Rare (green): 0° to 36° from top (in standard coords: -90° to -54°)
  // - Common (red): 36° to 360° from top

  // The pointer is at the top, we need to calculate where the wheel should stop
  // so the pointer lands in the correct segment

  // To land on RARE: pointer should point to 0-36° range (from top, clockwise)
  // To land on COMMON: pointer should point to 36-360° range

  // Since wheel rotates, we need the final rotation angle such that:
  // - For rare: final angle mod 360 should put pointer in 0-36° segment
  // - For common: final angle mod 360 should put pointer in 36-360° segment

  let landingAngle;
  if (isRare) {
    // Land in the rare segment (first 36 degrees)
    // Add small offset to be clearly in the segment
    landingAngle = 5 + Math.random() * 26; // 5-31 degrees (clearly in green)
  } else {
    // Land in the common segment (36 to 360 degrees)
    landingAngle = 50 + Math.random() * 280; // 50-330 degrees (clearly in red)
  }

  // Add multiple full rotations for dramatic effect (5-8 rotations)
  const fullRotations = (5 + Math.random() * 3) * Math.PI * 2;

  // Convert landing angle to radians
  const landingRadians = (landingAngle * Math.PI) / 180;

  // Total rotation (current + spins + landing)
  const totalRotation = state.currentRotation + fullRotations + landingRadians;

  return totalRotation;
}

async function main() {
  const video = document.getElementById('webcam');
  const canvas = document.getElementById('output_canvas');
  const recordBtn = document.getElementById('record-btn');

  // 1. Setup Camera
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: 'user',
      width: { ideal: 1920 },
      height: { ideal: 1080 }
    },
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false
    }
  });

  video.srcObject = stream;
  await video.play();

  // 2. Setup Modules
  const faceTracker = new FaceTracker();
  await faceTracker.init();

  const scene = new Scene(canvas, video);
  const nodDetector = new NodDetector();
  const recorder = new Recorder(canvas, stream);

  // 3. UI logic
  recordBtn.addEventListener('click', () => {
    if (recorder.isRecording) {
      recorder.stop();
      recordBtn.classList.remove('recording');
    } else {
      recorder.start();
      recordBtn.classList.add('recording');
    }
  });

  // 4. Game Logic Functions
  function startSpin(time) {
    state.mode = 'SPINNING';
    state.spinStartTime = time;
    state.targetRotation = calculateTargetRotation();
    scene.updateText("SPINNING...");
  }

  function updateSpin(time) {
    const elapsed = time - state.spinStartTime;
    const progress = Math.min(elapsed / state.spinDuration, 1);

    // Apply easing for smooth deceleration
    const easedProgress = easeOutCubic(progress);

    // Interpolate rotation
    const startRotation = state.currentRotation;
    const rotationDelta = state.targetRotation - startRotation;
    const currentAngle = startRotation + rotationDelta * easedProgress;

    // Update wheel visual
    scene.updateWheelRotation(currentAngle);

    // Check if spin is complete
    if (progress >= 1) {
      state.currentRotation = state.targetRotation;
      state.mode = 'RESULT';
      state.resultTime = 0;
      scene.showResult(state.isRareWin);
    }
  }

  function updateResult(dt) {
    state.resultTime += dt;
    // Show result for 3 seconds then go to PLAY_AGAIN
    if (state.resultTime > 3000) {
      goToPlayAgain();
    }
  }

  function goToPlayAgain() {
    state.mode = 'PLAY_AGAIN';
    scene.updateText("NOD TO SPIN AGAIN");
    // Reset wheel highlight
    scene.updateWheelRotation(state.currentRotation, false, false);
  }

  // 5. Main Loop
  let lastTime = 0;

  function loop(time) {
    if (!lastTime) lastTime = time;
    const dt = time - lastTime;
    lastTime = time;

    // Detect Faces
    const results = faceTracker.detect(video, time);

    if (results && results.facialTransformationMatrixes && results.facialTransformationMatrixes.length > 0) {
      const matrix = results.facialTransformationMatrixes[0].data;

      // Update AR Anchor
      scene.updateAnchor(matrix);

      // Handle Game Logic
      const nodded = nodDetector.update(matrix, time);

      if (state.mode === 'IDLE') {
        if (nodded) startSpin(time);
      }
      else if (state.mode === 'PLAY_AGAIN') {
        if (nodded) startSpin(time);
      }
      else if (state.mode === 'SPINNING') {
        updateSpin(time);
      }
      else if (state.mode === 'RESULT') {
        updateResult(dt);
      }

      scene.filterGroup.visible = true;
    } else {
      scene.filterGroup.visible = false;
    }

    // Render
    scene.render();

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

main();
