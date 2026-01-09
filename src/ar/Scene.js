import * as THREE from "three";

// Colors for the wheel segments
const COLORS = {
        RARE: "#FF5B00", // Orange - 1% chance
        COMMON: "#4169E1", // Royal blue - 99% chance
        POINTER: "#ffffff", // White pointer
        TEXT: "#ffffff", // White text
};

export class Scene {
        constructor(canvasElement, videoElement) {
                this.canvas = canvasElement;
                this.video = videoElement;
                this.currentWheelRotation = 0;
                this.showingResult = false;
                this.resultColor = null;

                // Position smoothing for stable tracking
                this.POSITION_SMOOTHING = 0.3; // Lower = smoother, higher = more responsive
                this.smoothedNoseY = null;

                // Setup Renderer
                this.renderer = new THREE.WebGLRenderer({
                        canvas: this.canvas,
                        alpha: true,
                        antialias: true,
                });
                this.renderer.setSize(window.innerWidth, window.innerHeight);
                this.renderer.setPixelRatio(window.devicePixelRatio);
                this.renderer.outputColorSpace = THREE.SRGBColorSpace;

                // Setup Scene & Camera
                this.scene = new THREE.Scene();

                const fov = 63;
                this.camera = new THREE.PerspectiveCamera(
                        fov,
                        window.innerWidth / window.innerHeight,
                        0.1,
                        1000,
                );
                this.camera.position.z = 10;

                // Lighting
                const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
                this.scene.add(ambientLight);
                const directionalLight = new THREE.DirectionalLight(
                        0xffffff,
                        1.0,
                );
                directionalLight.position.set(0, 5, 5);
                this.scene.add(directionalLight);

                // Filter Group (The AR overlay)
                this.filterGroup = new THREE.Group();
                this.scene.add(this.filterGroup);

                // Initial wheel sprite
                this.wheelSprite = this.createWheelSprite(0);
                this.filterGroup.add(this.wheelSprite);
                this.wheelSprite.position.y = 2;

                // Text sprite for instructions/results
                this.textSprite = this.createTextSprite("NOD TO SPIN");
                this.filterGroup.add(this.textSprite);
                this.textSprite.position.y = -15;

                // Resize Handler
                window.addEventListener("resize", this.onResize.bind(this));

                // Background Video Plane
                this.videoTexture = new THREE.VideoTexture(this.video);
                this.videoTexture.colorSpace = THREE.SRGBColorSpace;
                this.videoTexture.minFilter = THREE.LinearFilter;
                this.videoTexture.magFilter = THREE.LinearFilter;

                this.setupBackgroundPlane();
        }

        setupBackgroundPlane() {
                this.scene.background = null;

                const geometry = new THREE.PlaneGeometry(1, 1);
                const material = new THREE.MeshBasicMaterial({
                        map: this.videoTexture,
                });
                this.bgPlane = new THREE.Mesh(geometry, material);
                this.bgPlane.position.z = -100;
                this.bgPlane.name = "background_video";
                this.scene.add(this.bgPlane);
        }

        updateBackgroundDimensions() {
                const distance = 100 + 10;
                const vFov = (this.camera.fov * Math.PI) / 180;
                const planeHeight = 2 * Math.tan(vFov / 2) * distance;
                const planeWidth = planeHeight * this.camera.aspect;

                if (!this.video.videoWidth) return;

                const videoAspect =
                        this.video.videoWidth / this.video.videoHeight;
                const planeAspect = planeWidth / planeHeight;

                let scaleX, scaleY;

                if (planeAspect > videoAspect) {
                        scaleX = planeWidth;
                        scaleY = planeWidth / videoAspect;
                } else {
                        scaleY = planeHeight;
                        scaleX = planeHeight * videoAspect;
                }

                this.bgPlane.scale.set(scaleX, scaleY, 1);
        }

        createWheelSprite(
                rotation,
                highlightResult = false,
                resultIsRare = false,
        ) {
                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("2d");
                const size = 512;
                canvas.width = size;
                canvas.height = size;

                const centerX = size / 2;
                const centerY = size / 2;
                const radius = size * 0.42;

                ctx.clearRect(0, 0, size, size);

                // No outer glow

                // Apply rotation for the wheel segments
                ctx.save();
                ctx.translate(centerX, centerY);
                ctx.rotate(rotation);
                ctx.translate(-centerX, -centerY);

                // Draw segments
                // Visual proportions: Orange takes 97% of wheel, Blue takes 3%
                // NOTE: This is just visual - the actual probability is still 1%/99%
                const orangeAngle = (349.2 * Math.PI) / 180; // 97% = 349.2 degrees
                const blueAngle = (10.8 * Math.PI) / 180; // 3% = 10.8 degrees

                // Start from top (-90 degrees offset)
                const startOffset = -Math.PI / 2;

                // Draw RARE segment (orange) - 90% of wheel visual
                ctx.beginPath();
                ctx.moveTo(centerX, centerY);
                ctx.arc(
                        centerX,
                        centerY,
                        radius,
                        startOffset,
                        startOffset + orangeAngle,
                );
                ctx.closePath();
                ctx.fillStyle = COLORS.RARE;
                if (highlightResult && resultIsRare) {
                        ctx.shadowColor = COLORS.RARE;
                        ctx.shadowBlur = 30;
                }
                ctx.fill();
                ctx.shadowBlur = 0;

                // Draw COMMON segment (royal blue) - 10% of wheel visual
                ctx.beginPath();
                ctx.moveTo(centerX, centerY);
                ctx.arc(
                        centerX,
                        centerY,
                        radius,
                        startOffset + orangeAngle,
                        startOffset + orangeAngle + blueAngle,
                );
                ctx.closePath();
                ctx.fillStyle = COLORS.COMMON;
                if (highlightResult && !resultIsRare) {
                        ctx.shadowColor = COLORS.COMMON;
                        ctx.shadowBlur = 30;
                }
                ctx.fill();
                ctx.shadowBlur = 0;

                ctx.restore(); // Restore to unrotated state for static elements

                // No center circle - basic pie shape only

                // Draw pointer at top (triangle pointing down)
                const pointerSize = 25;
                ctx.beginPath();
                ctx.moveTo(centerX, centerY - radius + pointerSize * 2);
                ctx.lineTo(
                        centerX - pointerSize,
                        centerY - radius - pointerSize * 0.5,
                );
                ctx.lineTo(
                        centerX + pointerSize,
                        centerY - radius - pointerSize * 0.5,
                );
                ctx.closePath();
                ctx.fillStyle = COLORS.POINTER;
                ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
                ctx.shadowBlur = 10;
                ctx.fill();
                ctx.shadowBlur = 0;

                // No outer ring

                // Create texture and sprite
                const texture = new THREE.CanvasTexture(canvas);
                texture.colorSpace = THREE.SRGBColorSpace; // Fix faded colors
                texture.needsUpdate = true;

                const material = new THREE.SpriteMaterial({
                        map: texture,
                        transparent: true,
                        depthTest: false,
                        depthWrite: false,
                });
                const sprite = new THREE.Sprite(material);

                const spriteSize = 5.5; // Approx 500px
                sprite.scale.set(spriteSize, spriteSize, 1);

                return sprite;
        }

        createTextSprite(message) {
                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("2d");
                canvas.width = 512;
                canvas.height = 128;

                ctx.clearRect(0, 0, canvas.width, canvas.height);

                const centerX = canvas.width / 2;
                const centerY = canvas.height / 2;
                const fontSize = 30; // ~15px at base scale

                ctx.font = `bold ${fontSize}px Arial, sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillStyle = "white";

                ctx.shadowColor = "rgba(0,0,0,0.7)";
                ctx.shadowBlur = 15;
                ctx.fillText(message, centerX, centerY);

                const texture = new THREE.CanvasTexture(canvas);
                texture.colorSpace = THREE.SRGBColorSpace; // Fix faded colors
                const material = new THREE.SpriteMaterial({
                        map: texture,
                        transparent: true,
                        depthTest: false,
                        depthWrite: false,
                });
                const sprite = new THREE.Sprite(material);

                const width = 6; // Small scale for 15px appearance
                const height = width * (canvas.height / canvas.width);
                sprite.scale.set(width, height, 1);

                return sprite;
        }

        updateWheelRotation(
                angle,
                highlightResult = false,
                resultIsRare = false,
        ) {
                this.currentWheelRotation = angle;

                // Remove old wheel sprite
                if (this.wheelSprite) {
                        this.filterGroup.remove(this.wheelSprite);
                        if (this.wheelSprite.material.map) {
                                this.wheelSprite.material.map.dispose();
                        }
                        this.wheelSprite.material.dispose();
                }

                // Create new wheel sprite with updated rotation
                this.wheelSprite = this.createWheelSprite(
                        angle,
                        highlightResult,
                        resultIsRare,
                );
                this.filterGroup.add(this.wheelSprite);
                this.wheelSprite.position.y = 2;
        }

        updateText(text) {
                // Remove old text sprite
                if (this.textSprite) {
                        this.filterGroup.remove(this.textSprite);
                        if (this.textSprite.material.map) {
                                this.textSprite.material.map.dispose();
                        }
                        this.textSprite.material.dispose();
                }

                this.textSprite = this.createTextSprite(text);
                this.filterGroup.add(this.textSprite);
                this.textSprite.position.y = -15;
        }

        showResult(isRare) {
                this.showingResult = true;
                this.resultColor = isRare ? "rare" : "common";

                // Update wheel with highlight
                this.updateWheelRotation(
                        this.currentWheelRotation,
                        true,
                        isRare,
                );

                // Show result text
                const resultText = isRare ? "WOW" : "DO YOU WANT A PRIZE?";
                this.updateText(resultText);
        }

        hideText() {
                if (this.textSprite) {
                        this.textSprite.visible = false;
                }
        }

        showText() {
                if (this.textSprite) {
                        this.textSprite.visible = true;
                }
        }

        updateAnchor(matrix, landmarks = null) {
                const m = new THREE.Matrix4();
                m.fromArray(matrix);

                const position = new THREE.Vector3();
                const quaternion = new THREE.Quaternion();
                const scale = new THREE.Vector3();
                m.decompose(position, quaternion, scale);

                this.filterGroup.quaternion.copy(quaternion);
                this.filterGroup.scale.copy(scale);

                // Precise AR positioning using nose tip as center reference
                // Landmark 1: Nose tip - center of face, optimal for face covering
                let noseY = 0;
                let faceWidth = 1.5; // Default fallback

                if (landmarks && landmarks.noseTip) {
                        noseY = landmarks.noseTip.y;

                        // Calculate face width for precise scaling
                        if (landmarks.allLandmarks) {
                                // Use left and right face edges (landmarks 234 and 454)
                                const leftCheek = landmarks.allLandmarks[234];
                                const rightCheek = landmarks.allLandmarks[454];
                                if (leftCheek && rightCheek) {
                                        faceWidth = Math.abs(
                                                leftCheek.x - rightCheek.x,
                                        );
                                }
                        }
                }

                // Wheel covers face centered on nose tip
                // Z position ensures it's in front of the face
                const wheelZ = 1.2; // Slightly in front for depth effect

                // Apply position smoothing to reduce jitter
                if (this.smoothedNoseY === null) {
                        this.smoothedNoseY = noseY;
                } else {
                        this.smoothedNoseY = this.smoothedNoseY + (noseY - this.smoothedNoseY) * this.POSITION_SMOOTHING;
                }
                const smoothedY = this.smoothedNoseY;

                this.wheelSprite.position.set(0, smoothedY, wheelZ);

                // Text positioned below the wheel (wheel radius + spacing)
                // Wheel sprite radius is 2.75 in world units
                const wheelRadius = 2.75;
                const textSpacing = wheelRadius + faceWidth * 0.3;

                // Don't force text visible - let hideText/showText control visibility
                this.textSprite.position.set(0, smoothedY - textSpacing, wheelZ);
        }

        render() {
                if (this.video.readyState >= this.video.HAVE_CURRENT_DATA) {
                        this.videoTexture.needsUpdate = true;
                        this.updateBackgroundDimensions();
                }
                this.renderer.render(this.scene, this.camera);
        }

        onResize() {
                const w = window.innerWidth;
                const h = window.innerHeight;
                this.renderer.setSize(w, h);
                this.camera.aspect = w / h;
                this.camera.updateProjectionMatrix();
        }
}
