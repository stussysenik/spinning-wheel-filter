import { FilesetResolver, FaceLandmarker } from "@mediapipe/tasks-vision";

export class FaceTracker {
        constructor() {
                this.faceLandmarker = null;
                this.lastVideoTime = -1;
                this.results = undefined;
                this.isLoaded = false;
        }

        async init() {
                const filesetResolver = await FilesetResolver.forVisionTasks(
                        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm",
                );
                this.faceLandmarker = await FaceLandmarker.createFromOptions(
                        filesetResolver,
                        {
                                baseOptions: {
                                        modelAssetPath:
                                                "/models/face_landmarker.task",
                                        delegate: "GPU",
                                },
                                outputFaceBlendshapes: true,
                                outputFacialTransformationMatrixes: true,
                                runningMode: "VIDEO",
                                numFaces: 1,
                                smoothLandmarks: true, // Enable temporal smoothing for more stable tracking
                        },
                );
                this.isLoaded = true;
                console.log("FaceLandmarker loaded");
        }

        detect(videoElement, time) {
                if (!this.isLoaded || !this.faceLandmarker) return null;

                if (time !== this.lastVideoTime) {
                        this.lastVideoTime = time;
                        this.results = this.faceLandmarker.detectForVideo(
                                videoElement,
                                time,
                        );
                }
                return this.results;
        }

        getLandmarkData(results) {
                if (
                        !results ||
                        !results.facialTransformationMatrixes ||
                        results.facialTransformationMatrixes.length === 0
                ) {
                        return null;
                }

                // Key landmarks for positioning:
                // 1: nose tip (center of face)
                // 10: forehead center (top of head area)
                // 152: chin

                const matrix = results.facialTransformationMatrixes[0].data;
                const landmarks = results.faceLandmarks
                        ? results.faceLandmarks[0]
                        : null;

                if (!landmarks) {
                        return { matrix };
                }

                return {
                        matrix,
                        noseTip: landmarks[1],
                        foreheadCenter: landmarks[10],
                        chin: landmarks[152],
                        allLandmarks: landmarks,
                };
        }
}
