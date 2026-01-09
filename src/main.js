import "./style.css";
import { FaceTracker } from "./ar/FaceTracker.js";
import { Scene } from "./ar/Scene.js";
import { NodDetector } from "./ar/NodDetector.js";
import { Recorder } from "./ui/Recorder.js";
import { AudioController } from "./audio/AudioController.js";

// App State
const state = {
        mode: "IDLE", // IDLE, SPINNING, RESULT, PLAY_AGAIN
        currentRotation: 0,
        targetRotation: 0,
        spinStartTime: 0,
        spinDuration: 10000, // 10 seconds spin
        resultTime: 0,
        isRareWin: false,
};

// Single continuous easing function - no jerky transitions
// Creates a smooth, dramatic slowdown for the entire animation
function customEaseOut(t) {
        // Combination of exponential and polynomial easing
        // for smooth deceleration throughout the entire animation
        const base = 1 - Math.pow(1 - t, 4);
        const dramaticSlowdown = Math.pow(t, 0.3);
        return base * 0.7 + dramaticSlowdown * 0.3;
}

// Calculate the target rotation based on probability
function calculateTargetRotation() {
        // 1% chance for rare (WOW), 99% for common (DO YOU WANT A PRIZE?)
        const isRare = Math.random() < 0.01;
        state.isRareWin = isRare;

        // Wheel visual segments (NOTE: visual proportions, not probability):
        // - Orange: 0° to 350° from top (97% of wheel visual)
        // - Blue: 350° to 360° from top (3% of wheel visual - small for excitement!)
        // Probability remains: 1% rare (lands on orange), 99% common (lands on blue)

        // The pointer is at the top, we need to calculate where the wheel should stop
        // so the pointer lands in the correct segment

        // Since wheel rotates, we need the final rotation angle such that:
        // - For rare: final angle mod 360 should put pointer in 0-350° segment (orange)
        // - For common: final angle mod 360 should put pointer in 350-360° segment (blue)

        let landingAngle;
        if (isRare) {
                // Land in the orange segment (0 to 350 degrees)
                landingAngle = 5 + Math.random() * 340; // 5-345 degrees (clearly in orange)
        } else {
                // Land in the blue segment (350 to 360 degrees)
                landingAngle = 351 + Math.random() * 8; // 351-359 degrees (clearly in blue)
        }

        // Add multiple full rotations for dramatic effect (F1 speed!)
        const fullRotations = (20 + Math.random() * 10) * Math.PI * 2;

        // Convert landing angle to radians
        const landingRadians = (landingAngle * Math.PI) / 180;

        // Total rotation (current + spins + landing)
        const totalRotation =
                state.currentRotation + fullRotations + landingRadians;

        return totalRotation;
}

async function main() {
        const video = document.getElementById("webcam");
        const canvas = document.getElementById("output_canvas");
        const recordBtn = document.getElementById("record-btn");
        const loadingScreen = document.getElementById("loading-screen");
        const loadingText = loadingScreen?.querySelector(".loading-text");

        // 1. Setup Camera
        if (loadingText) loadingText.textContent = "Accessing camera...";
        const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                        facingMode: "user",
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                },
                audio: {
                        echoCancellation: false,
                        noiseSuppression: false,
                        autoGainControl: false,
                },
        });

        video.srcObject = stream;
        await video.play();

        // 2. Setup Modules
        if (loadingText) loadingText.textContent = "Loading face tracker...";
        const faceTracker = new FaceTracker();
        await faceTracker.init();

        const scene = new Scene(canvas, video);
        const nodDetector = new NodDetector();
        const recorder = new Recorder(canvas, stream);
        const audio = new AudioController();

        // Hide loading screen with fade
        if (loadingScreen) {
                loadingScreen.classList.add("hidden");
                // Remove from DOM after transition
                setTimeout(() => loadingScreen.remove(), 400);
        }

        // 3. UI logic
        recordBtn.addEventListener("click", () => {
                if (recorder.isRecording) {
                        recorder.stop();
                        recordBtn.classList.remove("recording");
                } else {
                        recorder.start();
                        recordBtn.classList.add("recording");
                }
        });

        // 4. Game Logic Functions
        function startSpin(time) {
                state.mode = "SPINNING";
                state.spinStartTime = time;
                state.targetRotation = calculateTargetRotation();
                state.lastTickAngle = null;
                // Hide text below wheel during spin
                scene.hideText();
                audio.playClick();
        }

        function updateSpin(time) {
                const elapsed = time - state.spinStartTime;
                const progress = Math.min(elapsed / state.spinDuration, 1);

                // Apply custom easing for dramatic slowdown in last 3 seconds
                const easedProgress = customEaseOut(progress);

                // Interpolate rotation
                const startRotation = state.currentRotation;
                const rotationDelta = state.targetRotation - startRotation;
                const currentAngle =
                        startRotation + rotationDelta * easedProgress;

                // Update wheel visual
                scene.updateWheelRotation(currentAngle);

                // Play tick sound based on rotation
                // Simple heuristic: play tick every ~20 degrees (0.35 rad)
                const lastAngle = state.lastTickAngle || startRotation;
                if (Math.abs(currentAngle - lastAngle) > 0.35) {
                        audio.playTick();
                        state.lastTickAngle = currentAngle;
                }

                // Check if spin is complete
                if (progress >= 1) {
                        state.currentRotation = state.targetRotation;
                        state.mode = "RESULT";
                        state.resultTime = 0;
                        // Show result below wheel
                        scene.showResult(state.isRareWin);
                        scene.showText();
                        audio.playReveal();
                }
        }

        function updateResult(dt) {
                state.resultTime += dt;
                // Phase 3: Show result for 5 seconds then go to PLAY_AGAIN
                if (state.resultTime > 5000) {
                        goToPlayAgain();
                }
        }

        function goToPlayAgain() {
                state.mode = "PLAY_AGAIN";
                scene.updateText("NOD TO SPIN AGAIN");
                scene.showText();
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

                if (
                        results &&
                        results.facialTransformationMatrixes &&
                        results.facialTransformationMatrixes.length > 0
                ) {
                        // Get landmark data for dynamic positioning
                        const landmarkData =
                                faceTracker.getLandmarkData(results);
                        const matrix = landmarkData.matrix;
                        const landmarks = landmarkData.allLandmarks
                                ? landmarkData
                                : null;

                        // Update AR Anchor with landmarks
                        scene.updateAnchor(matrix, landmarks);

                        // Handle Game Logic
                        const nodded = nodDetector.update(matrix, time);

                        if (state.mode === "IDLE") {
                                // Phase 1: Wheel covers face, "NOD TO SPIN" below wheel
                                if (nodded) startSpin(time);
                        } else if (state.mode === "PLAY_AGAIN") {
                                // Phase 3 continued: "NOD TO SPIN AGAIN" below wheel
                                if (nodded) startSpin(time);
                        } else if (state.mode === "SPINNING") {
                                // Phase 2: Wheel covers face, no text showing
                                updateSpin(time);
                        } else if (state.mode === "RESULT") {
                                // Phase 3: Wheel covers face, outcome title below wheel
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
