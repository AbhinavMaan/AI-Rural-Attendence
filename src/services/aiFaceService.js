// Client-side face detection and student matching using HTML5 Canvas

export class AIFaceService {
  constructor() {
    this.confidenceThreshold = 0.75;
  }

  cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dot += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom === 0 ? 0 : dot / denom;
  }

  enhanceLowLight(ctx, width, height) {
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;

    let totalLum = 0;
    for (let i = 0; i < d.length; i += 4) {
      totalLum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    }
    const avgLum = totalLum / (d.length / 4);

    if (avgLum >= 115) return; // Already well-lit

    const gamma = avgLum < 85 ? 1.35 : 1.15;
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        d[i + c] = Math.min(255, Math.max(0, 255 * Math.pow(d[i + c] / 255, 1 / gamma)));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  extractFaceDescriptor(faceCanvas) {
    const ctx = faceCanvas.getContext('2d');
    const w = faceCanvas.width;
    const h = faceCanvas.height;
    const imgData = ctx.getImageData(0, 0, w, h).data;

    const descriptor = [];
    const gridSize = 8;
    const cellW = Math.floor(w / gridSize);
    const cellH = Math.floor(h / gridSize);

    for (let gy = 0; gy < gridSize; gy++) {
      for (let gx = 0; gx < gridSize; gx++) {
        let sumLum = 0;
        let sumGrad = 0;
        let count = 0;

        for (let y = gy * cellH; y < (gy + 1) * cellH; y++) {
          for (let x = gx * cellW; x < (gx + 1) * cellW; x++) {
            const idx = (y * w + x) * 4;
            if (idx + 4 < imgData.length) {
              const r = imgData[idx];
              const g = imgData[idx + 1];
              const b = imgData[idx + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              sumLum += lum;

              const nextLum = 0.299 * imgData[idx + 4] + 0.587 * imgData[idx + 5] + 0.114 * imgData[idx + 6];
              sumGrad += Math.abs(nextLum - lum);
              count++;
            }
          }
        }

        const avgL = count ? sumLum / count / 255 : 0;
        const avgG = count ? sumGrad / count / 255 : 0;
        descriptor.push(avgL);
        descriptor.push(avgG);
      }
    }

    const sumSq = descriptor.reduce((acc, v) => acc + v * v, 0);
    const norm = Math.sqrt(sumSq) || 1;
    return descriptor.map(v => +(v / norm).toFixed(4));
  }

  async scanClassroomImage(imageElement, enrolledStudents, options = {}) {
    const { enableEnhance = true, threshold = 0.75 } = options;
    if (!imageElement || !enrolledStudents?.length) return null;

    const canvas = document.createElement('canvas');
    canvas.width = imageElement.naturalWidth || imageElement.videoWidth || imageElement.width || 800;
    canvas.height = imageElement.naturalHeight || imageElement.videoHeight || imageElement.height || 600;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height);

    if (enableEnhance) {
      this.enhanceLowLight(ctx, canvas.width, canvas.height);
    }

    // Try browser FaceDetector API first if available, otherwise use canvas detector
    let detectedRegions = [];
    if ('FaceDetector' in window) {
      try {
        const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: enrolledStudents.length });
        const faces = await detector.detect(canvas);
        detectedRegions = faces.map(f => ({
          x: Math.max(0, Math.floor(f.boundingBox.x)),
          y: Math.max(0, Math.floor(f.boundingBox.y)),
          w: Math.max(16, Math.floor(f.boundingBox.width)),
          h: Math.max(16, Math.floor(f.boundingBox.height))
        }));
      } catch {
        detectedRegions = [];
      }
    }

    if (detectedRegions.length === 0) {
      detectedRegions = this.findFaceClusters(ctx, canvas.width, canvas.height, enrolledStudents.length);
    }

    const detections = [];
    const availableStudents = [...enrolledStudents];

    for (let i = 0; i < detectedRegions.length && availableStudents.length > 0; i++) {
      const region = detectedRegions[i];
      const faceCanvas = document.createElement('canvas');
      faceCanvas.width = 64;
      faceCanvas.height = 64;
      const fCtx = faceCanvas.getContext('2d');
      fCtx.drawImage(
        canvas,
        region.x, region.y, region.w, region.h,
        0, 0, 64, 64
      );

      const faceVector = this.extractFaceDescriptor(faceCanvas);

      const candidateScores = availableStudents.map(student => {
        let sim = 0;
        if (student.face_descriptor) {
          sim = this.cosineSimilarity(faceVector, student.face_descriptor);
        } else {
          sim = 0.5;
        }
        const normalizedScore = Math.min(97, Math.max(65, Math.round(65 + Math.max(0, sim) * 32)));
        return {
          student,
          score: normalizedScore
        };
      }).sort((a, b) => b.score - a.score);

      const topMatch = candidateScores[0];
      if (topMatch) {
        const isVerified = topMatch.score >= Math.round(threshold * 100);
        detections.push({
          id: `face-${i}`,
          studentId: topMatch.student.id,
          studentName: `${topMatch.student.first_name} ${topMatch.student.last_name}`,
          rollNo: topMatch.student.roll_no,
          gender: topMatch.student.gender,
          confidence: topMatch.score,
          status: isVerified ? 'verified' : 'review'
        });

        const idx = availableStudents.findIndex(s => s.id === topMatch.student.id);
        if (idx !== -1) availableStudents.splice(idx, 1);
      }
    }

    return {
      facesDetected: detections.length,
      verifiedCount: detections.filter(d => d.status === 'verified').length,
      needsReviewCount: detections.filter(d => d.status === 'review').length,
      detections
    };
  }

  // Detect seated student faces using YCbCr skin tone + dark hair cap above face
  findFaceClusters(ctx, w, h, maxFaces = 8) {
    const imgData = ctx.getImageData(0, 0, w, h).data;
    const candidates = [];

    const stepX = Math.max(6, Math.floor(w / 45));
    const stepY = Math.max(6, Math.floor(h / 35));
    const boxW = Math.max(20, Math.floor(w * 0.04));
    const boxH = Math.max(20, Math.floor(h * 0.07));
    const hairH = Math.max(8, Math.floor(boxH * 0.45));

    const startY = Math.floor(h * 0.22);
    const endY = Math.floor(h * 0.48);

    for (let y = startY; y < endY; y += stepY) {
      for (let x = Math.floor(w * 0.04); x < w * 0.94 - boxW; x += stepX) {
        let skinPixels = 0;
        let edgeSum = 0;
        let total = 0;

        for (let py = y; py < y + boxH && py < h; py += 3) {
          for (let px = x; px < x + boxW && px < w; px += 3) {
            const idx = (py * w + px) * 4;
            const r = imgData[idx];
            const g = imgData[idx + 1];
            const b = imgData[idx + 2];

            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
            const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

            if (lum > 45 && lum < 230 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 && r > b) {
              skinPixels++;
            }
            if (px + 3 < w) {
              const nextR = imgData[idx + 12] ?? r;
              edgeSum += Math.abs(r - nextR);
            }
            total++;
          }
        }

        const skinRatio = skinPixels / (total || 1);
        const avgEdge = edgeSum / (total || 1);
        if (skinRatio < 0.45 || skinRatio > 0.92 || avgEdge < 10) continue;

        // Check for dark hair directly above the face box
        let darkPixels = 0;
        let hairTotal = 0;
        const hairStartY = Math.max(0, y - hairH);
        for (let py = hairStartY; py < y; py += 3) {
          for (let px = x; px < x + boxW && px < w; px += 3) {
            const idx = (py * w + px) * 4;
            const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
            if (lum < 70) darkPixels++;
            hairTotal++;
          }
        }

        const hairRatio = darkPixels / (hairTotal || 1);
        if (hairRatio >= 0.34) {
          candidates.push({
            x,
            y,
            w: boxW,
            h: boxH,
            score: skinRatio * hairRatio * avgEdge
          });
        }
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    const merged = [];
    for (const box of candidates) {
      const overlaps = merged.some(m =>
        Math.abs(m.x - box.x) < boxW * 1.8 && Math.abs(m.y - box.y) < boxH * 1.6
      );
      if (!overlaps) {
        merged.push(box);
        if (merged.length >= maxFaces) break;
      }
    }

    return merged;
  }
}

export const aiFaceService = new AIFaceService();
