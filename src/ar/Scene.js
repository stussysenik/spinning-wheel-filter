import * as THREE from 'three';

// Colors for the wheel segments
const COLORS = {
	RARE: '#10b981',    // Emerald green - 10% chance
	COMMON: '#ef4444',  // Hot red - 90% chance
	CENTER: '#1f2937',  // Dark center
	POINTER: '#ffffff', // White pointer
	TEXT: '#ffffff'     // White text
};

export class Scene {
	constructor(canvasElement, videoElement) {
		this.canvas = canvasElement;
		this.video = videoElement;
		this.currentWheelRotation = 0;
		this.showingResult = false;
		this.resultColor = null;

		// Setup Renderer
		this.renderer = new THREE.WebGLRenderer({
			canvas: this.canvas,
			alpha: true,
			antialias: true
		});
		this.renderer.setSize(window.innerWidth, window.innerHeight);
		this.renderer.setPixelRatio(window.devicePixelRatio);

		// Setup Scene & Camera
		this.scene = new THREE.Scene();

		const fov = 63;
		this.camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, 0.1, 1000);
		this.camera.position.z = 10;

		// Lighting
		const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
		this.scene.add(ambientLight);
		const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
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
		window.addEventListener('resize', this.onResize.bind(this));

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
		const material = new THREE.MeshBasicMaterial({ map: this.videoTexture });
		this.bgPlane = new THREE.Mesh(geometry, material);
		this.bgPlane.position.z = -100;
		this.bgPlane.name = "background_video";
		this.scene.add(this.bgPlane);
	}

	updateBackgroundDimensions() {
		const distance = 100 + 10;
		const vFov = this.camera.fov * Math.PI / 180;
		const planeHeight = 2 * Math.tan(vFov / 2) * distance;
		const planeWidth = planeHeight * this.camera.aspect;

		if (!this.video.videoWidth) return;

		const videoAspect = this.video.videoWidth / this.video.videoHeight;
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

	createWheelSprite(rotation, highlightResult = false, resultIsRare = false) {
		const canvas = document.createElement('canvas');
		const ctx = canvas.getContext('2d');
		const size = 512;
		canvas.width = size;
		canvas.height = size;

		const centerX = size / 2;
		const centerY = size / 2;
		const radius = size * 0.42;

		ctx.clearRect(0, 0, size, size);

		// Draw outer glow
		const gradient = ctx.createRadialGradient(centerX, centerY, radius * 0.8, centerX, centerY, radius * 1.1);
		gradient.addColorStop(0, 'transparent');
		gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.1)');
		gradient.addColorStop(1, 'transparent');
		ctx.beginPath();
		ctx.arc(centerX, centerY, radius * 1.1, 0, Math.PI * 2);
		ctx.fillStyle = gradient;
		ctx.fill();

		// Apply rotation for the wheel segments
		ctx.save();
		ctx.translate(centerX, centerY);
		ctx.rotate(rotation);
		ctx.translate(-centerX, -centerY);

		// Draw segments
		// Rare segment: 10% = 36 degrees
		// Common segment: 90% = 324 degrees
		const rareAngle = (36 * Math.PI) / 180;
		const commonAngle = (324 * Math.PI) / 180;

		// Start from top (-90 degrees offset)
		const startOffset = -Math.PI / 2;

		// Draw RARE segment (green) - 10%
		ctx.beginPath();
		ctx.moveTo(centerX, centerY);
		ctx.arc(centerX, centerY, radius, startOffset, startOffset + rareAngle);
		ctx.closePath();
		ctx.fillStyle = COLORS.RARE;
		if (highlightResult && resultIsRare) {
			ctx.shadowColor = COLORS.RARE;
			ctx.shadowBlur = 30;
		}
		ctx.fill();
		ctx.shadowBlur = 0;

		// Draw COMMON segment (red) - 90%
		ctx.beginPath();
		ctx.moveTo(centerX, centerY);
		ctx.arc(centerX, centerY, radius, startOffset + rareAngle, startOffset + rareAngle + commonAngle);
		ctx.closePath();
		ctx.fillStyle = COLORS.COMMON;
		if (highlightResult && !resultIsRare) {
			ctx.shadowColor = COLORS.COMMON;
			ctx.shadowBlur = 30;
		}
		ctx.fill();
		ctx.shadowBlur = 0;

		// Draw segment divider lines
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
		ctx.lineWidth = 3;
		
		// Line at start of rare segment
		ctx.beginPath();
		ctx.moveTo(centerX, centerY);
		ctx.lineTo(
			centerX + Math.cos(startOffset) * radius,
			centerY + Math.sin(startOffset) * radius
		);
		ctx.stroke();

		// Line at end of rare segment
		ctx.beginPath();
		ctx.moveTo(centerX, centerY);
		ctx.lineTo(
			centerX + Math.cos(startOffset + rareAngle) * radius,
			centerY + Math.sin(startOffset + rareAngle) * radius
		);
		ctx.stroke();

		ctx.restore(); // Restore to unrotated state for static elements

		// Draw center circle (spin button look)
		const centerRadius = radius * 0.22;
		
		// Center gradient
		const centerGradient = ctx.createRadialGradient(
			centerX - centerRadius * 0.3, 
			centerY - centerRadius * 0.3, 
			0, 
			centerX, 
			centerY, 
			centerRadius
		);
		centerGradient.addColorStop(0, '#374151');
		centerGradient.addColorStop(1, '#1f2937');
		
		ctx.beginPath();
		ctx.arc(centerX, centerY, centerRadius, 0, Math.PI * 2);
		ctx.fillStyle = centerGradient;
		ctx.fill();
		
		// Center highlight ring
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
		ctx.lineWidth = 2;
		ctx.stroke();

		// Draw "SPIN" text in center
		ctx.font = 'bold 32px Arial, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = COLORS.TEXT;
		ctx.fillText('SPIN', centerX, centerY);

		// Draw pointer at top (triangle pointing down)
		const pointerSize = 25;
		ctx.beginPath();
		ctx.moveTo(centerX, centerY - radius + pointerSize * 2);
		ctx.lineTo(centerX - pointerSize, centerY - radius - pointerSize * 0.5);
		ctx.lineTo(centerX + pointerSize, centerY - radius - pointerSize * 0.5);
		ctx.closePath();
		ctx.fillStyle = COLORS.POINTER;
		ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
		ctx.shadowBlur = 10;
		ctx.fill();
		ctx.shadowBlur = 0;

		// Draw outer ring
		ctx.beginPath();
		ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
		ctx.lineWidth = 4;
		ctx.stroke();

		// Create texture and sprite
		const texture = new THREE.CanvasTexture(canvas);
		texture.needsUpdate = true;
		
		const material = new THREE.SpriteMaterial({
			map: texture,
			transparent: true,
			depthTest: false,
			depthWrite: false
		});
		const sprite = new THREE.Sprite(material);

		const spriteSize = 30;
		sprite.scale.set(spriteSize, spriteSize, 1);

		return sprite;
	}

	createTextSprite(message) {
		const canvas = document.createElement('canvas');
		const ctx = canvas.getContext('2d');
		canvas.width = 1200;
		canvas.height = 256;

		ctx.clearRect(0, 0, canvas.width, canvas.height);

		const centerX = canvas.width / 2;
		const centerY = canvas.height / 2;
		const fontSize = 80;

		ctx.font = `bold ${fontSize}px Arial, sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = "white";

		ctx.shadowColor = "rgba(0,0,0,0.7)";
		ctx.shadowBlur = 15;
		ctx.fillText(message, centerX, centerY);

		const texture = new THREE.CanvasTexture(canvas);
		const material = new THREE.SpriteMaterial({
			map: texture,
			transparent: true,
			depthTest: false,
			depthWrite: false
		});
		const sprite = new THREE.Sprite(material);

		const width = 35;
		const height = width * (canvas.height / canvas.width);
		sprite.scale.set(width, height, 1);

		return sprite;
	}

	updateWheelRotation(angle, highlightResult = false, resultIsRare = false) {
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
		this.wheelSprite = this.createWheelSprite(angle, highlightResult, resultIsRare);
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
		this.resultColor = isRare ? 'rare' : 'common';
		
		// Update wheel with highlight
		this.updateWheelRotation(this.currentWheelRotation, true, isRare);
		
		// Show result text
		const resultText = isRare ? "🎉 RARE WIN! 🎉" : "COMMON";
		this.updateText(resultText);
	}

	updateAnchor(matrix) {
		const m = new THREE.Matrix4();
		m.fromArray(matrix);

		const position = new THREE.Vector3();
		const quaternion = new THREE.Quaternion();
		const scale = new THREE.Vector3();
		m.decompose(position, quaternion, scale);

		this.filterGroup.position.copy(position);
		this.filterGroup.quaternion.copy(quaternion);
		this.filterGroup.scale.copy(scale);

		// Position wheel above head
		this.wheelSprite.position.set(0, 25, 0);
		// Position text below wheel
		this.textSprite.position.set(0, -5, 0);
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
