import { AnomalyType, PassengerProfile } from '../types/game';
import { ALL_ANOMALY_TYPES, ANOMALY_DEFINITIONS } from './PassengerData';

export interface FaceDrawState {
  blink: number; // 0 = open, 1 = closed
  eyeOffsetX: number;
  eyeOffsetY: number;
  smileMode: 'neutral' | 'warm' | 'wide_fixed' | 'hollow_grin' | 'smirk';
  eyeMode: 'normal' | 'wide' | 'hollow_black' | 'vertical_slit' | 'asymmetric';
  paleTint: number; // 0..1
}

/**
 * Draws a crisp, expressive 256x256 procedural face onto a passenger's CanvasTexture.
 * Used both for real passengers and for distorted mirror reflections!
 */
export function drawPassengerFace(
  ctx: CanvasRenderingContext2D,
  profile: PassengerProfile,
  state: FaceDrawState
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Skin base
  ctx.fillStyle = profile.skinTone;
  ctx.fillRect(0, 0, w, h);

  // Subtle pale / lifeless wash for certain anomalies
  if (state.paleTint > 0) {
    ctx.fillStyle = `rgba(218, 224, 218, ${state.paleTint * 0.42})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Facial contour shading (cheeks, forehead, jaw depth)
  const faceGrad = ctx.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.5, w * 0.56);
  faceGrad.addColorStop(0, 'rgba(255,244,230,0.12)');
  faceGrad.addColorStop(0.65, 'rgba(0,0,0,0.0)');
  faceGrad.addColorStop(1, 'rgba(18,10,8,0.48)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle eye socket shading
  const socketAlpha = state.eyeMode === 'hollow_black' ? 0.62 : state.eyeMode === 'wide' ? 0.34 : 0.2;
  for (const ex of [w * 0.34, w * 0.66]) {
    const sg = ctx.createRadialGradient(ex, h * 0.43, 4, ex, h * 0.43, 30);
    sg.addColorStop(0, `rgba(18,12,14,${socketAlpha})`);
    sg.addColorStop(1, 'rgba(18,12,14,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(ex - 32, h * 0.43 - 32, 64, 64);
  }

  // Eyebrows
  ctx.strokeStyle = profile.hairColor;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  const browLift = state.eyeMode === 'wide' ? -9 : state.smileMode === 'wide_fixed' ? -6 : 0;
  // Left eyebrow
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.35 + browLift);
  ctx.quadraticCurveTo(w * 0.34, h * 0.32 + browLift, w * 0.43, h * 0.35 + browLift);
  ctx.stroke();
  // Right eyebrow
  ctx.beginPath();
  ctx.moveTo(w * 0.57, h * 0.35 + browLift);
  ctx.quadraticCurveTo(w * 0.66, h * 0.32 + browLift, w * 0.76, h * 0.35 + browLift);
  ctx.stroke();

  // Eyes
  const eyePositions = [w * 0.34, w * 0.66];
  const eyeY = h * 0.43;

  eyePositions.forEach((ex, idx) => {
    const isAsym = state.eyeMode === 'asymmetric' && idx === 1;
    const eyeH = state.eyeMode === 'wide'
      ? 16
      : isAsym
        ? 15
        : state.eyeMode === 'hollow_black'
          ? 14
          : 11;
    const actualH = Math.max(1.5, eyeH * (1 - state.blink));
    const eyeW = isAsym ? 23 : 20;

    if (state.blink > 0.85) {
      // Closed eyelid line
      ctx.strokeStyle = 'rgba(32,20,16,0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(ex - eyeW, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + 4, ex + eyeW, eyeY);
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, eyeW, actualH, 0, 0, Math.PI * 2);
    ctx.clip();

    if (state.eyeMode === 'hollow_black') {
      ctx.fillStyle = '#070709';
      ctx.fillRect(ex - eyeW, eyeY - actualH, eyeW * 2, actualH * 2);
      // Tiny uncanny pinpoint glint
      ctx.fillStyle = 'rgba(235, 228, 214, 0.75)';
      ctx.beginPath();
      ctx.arc(ex + state.eyeOffsetX * 5, eyeY + state.eyeOffsetY * 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sclera
      ctx.fillStyle = state.eyeMode === 'wide' ? '#ece8df' : '#ded8cc';
      ctx.fillRect(ex - eyeW, eyeY - actualH, eyeW * 2, actualH * 2);

      // Iris
      const px = ex + state.eyeOffsetX * 9 + (isAsym ? 3 : 0);
      const py = eyeY + state.eyeOffsetY * 5 + (isAsym ? -2 : 0);
      ctx.fillStyle = profile.eyeColor;
      ctx.beginPath();
      if (state.eyeMode === 'vertical_slit') {
        ctx.ellipse(px, py, 6.5, 11, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, state.eyeMode === 'wide' ? 7.2 : 8.2, 0, Math.PI * 2);
      }
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#0a0a0c';
      ctx.beginPath();
      if (state.eyeMode === 'vertical_slit') {
        ctx.ellipse(px, py, 2.2, 9.5, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, state.eyeMode === 'wide' ? 3.2 : 4.2, 0, Math.PI * 2);
      }
      ctx.fill();

      // Corneal catchlight
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(px - 2.6, py - 2.6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Eyelid outline
    ctx.strokeStyle = 'rgba(26,18,15,0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, eyeW, actualH, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Subtle nose shadow bridge
  ctx.strokeStyle = 'rgba(26,16,12,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.44);
  ctx.lineTo(w * 0.485, h * 0.58);
  ctx.lineTo(w * 0.515, h * 0.59);
  ctx.stroke();
  // Nostrils
  ctx.fillStyle = 'rgba(22,12,10,0.45)';
  ctx.beginPath();
  ctx.ellipse(w * 0.465, h * 0.605, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.535, h * 0.605, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouth / Smile modes
  const my = h * 0.74;
  if (state.smileMode === 'wide_fixed') {
    // Unnaturally wide grinning smile showing clenched teeth
    ctx.fillStyle = '#180c0d';
    ctx.beginPath();
    ctx.moveTo(w * 0.24, my - 8);
    ctx.quadraticCurveTo(w * 0.5, my + 42, w * 0.76, my - 8);
    ctx.quadraticCurveTo(w * 0.5, my + 12, w * 0.24, my - 8);
    ctx.closePath();
    ctx.fill();

    // Teeth strip
    ctx.fillStyle = '#d6cfc0';
    ctx.beginPath();
    ctx.moveTo(w * 0.28, my - 2);
    ctx.quadraticCurveTo(w * 0.5, my + 24, w * 0.72, my - 2);
    ctx.quadraticCurveTo(w * 0.5, my + 11, w * 0.28, my - 2);
    ctx.closePath();
    ctx.fill();

    // Individual tooth lines
    ctx.strokeStyle = 'rgba(40,22,20,0.55)';
    ctx.lineWidth = 1.6;
    for (let tx = 0.34; tx <= 0.66; tx += 0.055) {
      ctx.beginPath();
      ctx.moveTo(w * tx, my + 2);
      ctx.lineTo(w * tx, my + 14);
      ctx.stroke();
    }

    // Stretched cheek creases
    ctx.strokeStyle = 'rgba(30,14,12,0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, my - 16);
    ctx.quadraticCurveTo(w * 0.19, my - 2, w * 0.25, my + 8);
    ctx.moveTo(w * 0.78, my - 16);
    ctx.quadraticCurveTo(w * 0.81, my - 2, w * 0.75, my + 8);
    ctx.stroke();
  } else if (state.smileMode === 'hollow_grin') {
    // Disturbing gaping dark grin
    ctx.fillStyle = '#0c0506';
    ctx.beginPath();
    ctx.moveTo(w * 0.28, my - 4);
    ctx.quadraticCurveTo(w * 0.5, my + 58, w * 0.72, my - 4);
    ctx.quadraticCurveTo(w * 0.5, my + 12, w * 0.28, my - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(195,180,165,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, my + 2);
    ctx.quadraticCurveTo(w * 0.5, my + 22, w * 0.68, my + 2);
    ctx.stroke();
  } else if (state.smileMode === 'warm') {
    ctx.strokeStyle = '#6c3c36';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.38, my);
    ctx.quadraticCurveTo(w * 0.5, my + 10, w * 0.62, my);
    ctx.stroke();
  } else if (state.smileMode === 'smirk') {
    ctx.strokeStyle = '#5c2f2b';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.37, my + 3);
    ctx.quadraticCurveTo(w * 0.52, my + 6, w * 0.66, my - 12);
    ctx.stroke();
  } else {
    // Calm neutral mouth
    ctx.strokeStyle = '#653b35';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.40, my);
    ctx.quadraticCurveTo(w * 0.5, my + 2, w * 0.60, my);
    ctx.stroke();
  }

  // Optional vintage glasses frame
  if (profile.hasGlasses) {
    ctx.strokeStyle = 'rgba(176,144,88,0.92)';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(w * 0.21, h * 0.365, w * 0.25, h * 0.135);
    ctx.strokeRect(w * 0.54, h * 0.365, w * 0.25, h * 0.135);
    ctx.beginPath();
    ctx.moveTo(w * 0.46, h * 0.41);
    ctx.lineTo(w * 0.54, h * 0.41);
    ctx.stroke();
  }
}

export function pickAnomalyType(
  maxDifficulty: 1 | 2 | 3,
  recentlyUsed: AnomalyType[]
): AnomalyType {
  const pool = ALL_ANOMALY_TYPES.filter(
    (t) => ANOMALY_DEFINITIONS[t].difficulty <= maxDifficulty
  );
  const fresh = pool.filter((t) => !recentlyUsed.includes(t));
  const candidates = fresh.length > 0 ? fresh : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function getInitialFaceState(
  anomaly: AnomalyType | null,
  isMirrorCopy: boolean
): FaceDrawState {
  const base: FaceDrawState = {
    blink: 0,
    eyeOffsetX: 0,
    eyeOffsetY: 0,
    smileMode: 'neutral',
    eyeMode: 'normal',
    paleTint: 0,
  };

  if (isMirrorCopy && anomaly === 'wrong_reflection') {
    return {
      ...base,
      smileMode: 'hollow_grin',
      eyeMode: 'wide',
      paleTint: 0.65,
    };
  }

  switch (anomaly) {
    case 'fixed_smile':
      return { ...base, smileMode: 'wide_fixed', eyeMode: 'wide', paleTint: 0.2 };
    case 'wrong_face_detail':
      return {
        ...base,
        eyeMode: Math.random() > 0.35 ? 'hollow_black' : 'vertical_slit',
        paleTint: 0.35,
      };
    case 'no_blink':
      return { ...base, eyeMode: 'wide', paleTint: 0.28 };
    case 'eye_dart':
      return { ...base, eyeMode: 'asymmetric', paleTint: 0.15 };
    case 'frozen_mannequin':
      return { ...base, smileMode: 'smirk', paleTint: 0.42 };
    case 'expression_shift':
      // Starts deceptively calm until shifted!
      return { ...base, smileMode: 'neutral', eyeMode: 'normal', paleTint: 0.0 };
    default:
      return base;
  }
}
