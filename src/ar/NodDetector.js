import * as THREE from 'three';

export class NodDetector {
        constructor() {
                this.pitchHistory = [];
                this.HISTORY_SIZE = 15; // Increased from 10 for longer sampling window
                this.NOD_THRESHOLD = 0.45; // Increased from 0.3 - requires ~26° movement
                this.consecutiveNods = 0;
                this.lastState = 'neutral'; // 'up', 'down', 'neutral'
                this.cooldown = 0;
                this.smoothedPitch = null; // For temporal smoothing
                this.SMOOTHING_FACTOR = 0.4; // Lower = smoother, less responsive to noise
        }

        update(matrix, timestamp) {
                if (this.cooldown > 0) {
                        this.cooldown--;
                        return false;
                }

                // Extract Pitch (Rotation around X axis)
                // Three.js Euler generic
                const m = new THREE.Matrix4();
                m.fromArray(matrix);

                const rotation = new THREE.Euler().setFromRotationMatrix(m);
                // rotation.x is roughly pitch if head is aligned

                const rawPitch = rotation.x;

                // Apply temporal smoothing to filter out jitter/noise
                if (this.smoothedPitch === null) {
                        this.smoothedPitch = rawPitch;
                } else {
                        this.smoothedPitch = this.smoothedPitch + (rawPitch - this.smoothedPitch) * this.SMOOTHING_FACTOR;
                }
                const pitch = this.smoothedPitch;

                this.pitchHistory.push(pitch);
                if (this.pitchHistory.length > this.HISTORY_SIZE) {
                        this.pitchHistory.shift();
                }

                // Check for pattern: Neutral -> Down -> Up -> Neutral or similar
                // Simple heuristic: Delta between Max and Min in history > Threshold
                // Require full history before detecting to prevent initial false triggers

                if (this.pitchHistory.length < this.HISTORY_SIZE) {
                        return false;
                }

                const min = Math.min(...this.pitchHistory);
                const max = Math.max(...this.pitchHistory);
                const delta = max - min;

                if (delta > this.NOD_THRESHOLD) { // 0.45 rad is ~26 degrees, requires deliberate nod
                        this.pitchHistory = []; // Reset
                        this.smoothedPitch = null; // Reset smoothed pitch
                        this.cooldown = 45; // Increased from 30 - 0.75s at 60fps
                        return true;
                }

                return false;
        }
}
