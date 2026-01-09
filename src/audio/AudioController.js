export class AudioController {
        constructor() {
                this.ctx = new (window.AudioContext || window.webkitAudioContext)();
                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.value = 0.5; // Master volume
                this.masterGain.connect(this.ctx.destination);
        }

        async ensureContext() {
                if (this.ctx.state === 'suspended') {
                        await this.ctx.resume();
                }
        }

        // High pitch blip for UI feedback (Nod confirm)
        playClick() {
                this.ensureContext();
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.connect(gain);
                gain.connect(this.masterGain);

                osc.type = 'sine';
                osc.frequency.setValueAtTime(800, this.ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.1);

                gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

                osc.start();
                osc.stop(this.ctx.currentTime + 0.1);
        }

        // Mechanical click/tick for spinning
        // Variation helps realism
        playTick() {
                this.ensureContext();
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.connect(gain);
                gain.connect(this.masterGain);

                // Filtered square wave for "tick" sound
                osc.type = 'triangle';
                // Randomize pitch slightly
                const freq = 600 + Math.random() * 200;
                osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

                gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);

                osc.start();
                osc.stop(this.ctx.currentTime + 0.05);
        }

        // Dramatic "Tum Dum Dum" reveal
        // Timpani-like sound
        playReveal() {
                this.ensureContext();
                const now = this.ctx.currentTime;

                // 3 notes sequence: Tum... Dum... DUM!
                this.playTimpaniNote(now, 100, 0.5);       // Tum
                this.playTimpaniNote(now + 0.5, 100, 0.6); // Dum
                this.playTimpaniNote(now + 1.0, 150, 1.0); // DUM! (Higher pitch, louder)
        }

        playTimpaniNote(time, freq, volume) {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.connect(gain);
                gain.connect(this.masterGain);

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, time);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.8, time + 0.5); // Pitch drop

                gain.gain.setValueAtTime(volume, time);
                gain.gain.exponentialRampToValueAtTime(0.01, time + 1.5); // Long decay

                osc.start(time);
                osc.stop(time + 1.5);
        }
}
