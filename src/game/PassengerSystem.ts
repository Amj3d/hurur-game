import * as THREE from 'three';
import {
  AnomalyType,
  PassengerProfile,
  PropType,
  SpawnedPassenger,
} from '../types/game';
import { drawPassengerFace, FaceDrawState, getInitialFaceState } from './AnomalySystem';
import { TextureBundle } from './TextureFactory';

interface PassengerActor {
  data: SpawnedPassenger;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  neckPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  shadowDisc: THREE.Mesh;
  faceCanvas: HTMLCanvasElement;
  faceCtx: CanvasRenderingContext2D;
  faceTex: THREE.CanvasTexture;
  faceState: FaceDrawState;
  lastFaceSignature: string;
  // Synchronized reflection clone inside elevator mirror alcove
  mirrorRoot: THREE.Group;
  mirrorNeckPivot: THREE.Group;
  mirrorFaceCanvas: HTMLCanvasElement;
  mirrorFaceCtx: CanvasRenderingContext2D;
  mirrorFaceTex: THREE.CanvasTexture;
  mirrorFaceState: FaceDrawState;
  mirrorLastSig: string;
  // Animation state
  blinkTimer: number;
  blinkProgress: number;
  dartTimer: number;
  targetX: number;
  targetZ: number;
  curX: number;
  curZ: number;
  baseNeckTilt: number;
  snapTimer: number;
  shiftTimer: number;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Builds composite multi-part 3D passengers with procedural faces, grounded shadows,
 * subtle props, realistic breathing/blinking, AND mirrored doppelgangers inside
 * the elevator's recessed mirror alcove.
 */
export class PassengerSystem {
  public readonly corridorContainer = new THREE.Group();
  public readonly mirrorContainer: THREE.Group;
  private readonly textures: TextureBundle;
  private readonly maxAniso: number;
  private readonly enableShadows: boolean;
  private actors: PassengerActor[] = [];

  constructor(
    mirrorContainer: THREE.Group,
    textures: TextureBundle,
    maxAniso: number,
    enableShadows: boolean
  ) {
    this.mirrorContainer = mirrorContainer;
    this.textures = textures;
    this.maxAniso = Math.min(8, maxAniso);
    this.enableShadows = enableShadows;
  }

  public clear(): void {
    for (const actor of this.actors) {
      this.corridorContainer.remove(actor.root);
      this.mirrorContainer.remove(actor.mirrorRoot);
      actor.faceTex.dispose();
      actor.mirrorFaceTex.dispose();
      actor.disposables.forEach((d) => d.dispose());
    }
    this.actors = [];
  }

  public spawn(passengers: SpawnedPassenger[]): void {
    this.clear();

    passengers.forEach((data) => {
      const actor = this.buildActor(data);
      this.actors.push(actor);
      this.corridorContainer.add(actor.root);
      this.mirrorContainer.add(actor.mirrorRoot);
    });
  }

  public getInteractableMeshes(): THREE.Object3D[] {
    return this.actors.map((a) => a.root);
  }

  public triggerExpressionShiftAll(): void {
    for (const actor of this.actors) {
      if (actor.data.isAbnormal) {
        actor.data.expressionShifted = true;
        actor.faceState.smileMode = 'hollow_grin';
        actor.faceState.eyeMode = 'hollow_black';
        actor.faceState.paleTint = 0.6;
        this.redrawFace(actor, false);
      }
    }
  }

  public triggerMirrorGlitch(): void {
    for (const actor of this.actors) {
      actor.mirrorFaceState.smileMode = 'hollow_grin';
      actor.mirrorFaceState.eyeMode = 'hollow_black';
      actor.mirrorFaceState.paleTint = 0.8;
      actor.mirrorNeckPivot.rotation.z = 0.42;
      this.redrawFace(actor, true);
    }
  }

  public setReaction(instanceId: string, reaction: SpawnedPassenger['reaction']): void {
    const actor = this.actors.find((a) => a.data.instanceId === instanceId);
    if (!actor) return;
    actor.data.reaction = reaction;
    if (reaction === 'enter') {
      actor.targetZ = -1.65;
    } else if (reaction === 'reject_normal') {
      actor.targetZ = -4.2;
      actor.targetX = actor.data.slotX + (actor.data.slotX >= 0 ? 1.2 : -1.2);
    } else if (reaction === 'reject_abnormal') {
      actor.targetZ = -4.8;
      actor.faceState.smileMode = 'hollow_grin';
      actor.faceState.eyeMode = 'hollow_black';
      this.redrawFace(actor, false);
    } else if (reaction === 'lunge') {
      actor.targetZ = -1.78;
      actor.faceState.smileMode = 'hollow_grin';
      actor.faceState.eyeMode = 'hollow_black';
      actor.faceState.paleTint = 0.8;
      this.redrawFace(actor, false);
    } else if (reaction === 'vanish') {
      actor.root.visible = false;
      actor.mirrorRoot.visible = false;
    }
  }

  public setAllReactions(reaction: SpawnedPassenger['reaction']): void {
    this.actors.forEach((a) => this.setReaction(a.data.instanceId, reaction));
  }

  private buildMeshGroup(
    profile: PassengerProfile,
    anomaly: AnomalyType | null,
    isMirror: boolean,
    disposables: Array<{ dispose: () => void }>
  ): {
    root: THREE.Group;
    bodyGroup: THREE.Group;
    neckPivot: THREE.Group;
    headGroup: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    shadowDisc: THREE.Mesh;
    faceCanvas: HTMLCanvasElement;
    faceCtx: CanvasRenderingContext2D;
    faceTex: THREE.CanvasTexture;
    faceState: FaceDrawState;
  } {
    const root = new THREE.Group();
    const isLong = anomaly === 'long_proportions';
    const hScale = profile.heightScale * (isLong ? 1.15 : 1.0);
    const wScale = profile.shoulderScale * (isLong ? 0.88 : 1.0);

    const coatMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(profile.coatColor),
      roughness: 0.82,
      metalness: 0.04,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(profile.shirtColor),
      roughness: 0.78,
      metalness: 0.02,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(profile.pantsColor),
      roughness: 0.86,
      metalness: 0.02,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(profile.shoeColor),
      roughness: 0.42,
      metalness: 0.14,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(profile.skinTone),
      roughness: 0.68,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(profile.hairColor),
      roughness: 0.88,
      metalness: 0.02,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(profile.accentColor),
      roughness: 0.72,
      metalness: 0.08,
    });
    const brassBtnMat = new THREE.MeshStandardMaterial({
      color: 0xb99455,
      roughness: 0.35,
      metalness: 0.85,
    });

    disposables.push(
      coatMat,
      shirtMat,
      pantsMat,
      shoeMat,
      skinMat,
      hairMat,
      accentMat,
      brassBtnMat
    );

    const makeMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = true) => {
      disposables.push(geo);
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = !isMirror && this.enableShadows && cast;
      m.receiveShadow = !isMirror;
      return m;
    };

    // Grounded soft radial contact shadow disc
    const shGeo = new THREE.PlaneGeometry(0.84, 0.84);
    const shMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: anomaly === 'missing_shadow' || isMirror ? 0.0 : 0.68,
    });
    disposables.push(shGeo, shMat);
    const shadowDisc = new THREE.Mesh(shGeo, shMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.008;
    root.add(shadowDisc);

    // Legs & Shoes (grounded strictly at y = 0!)
    const legLen = 0.76 * hScale;
    const legGeo = new THREE.CylinderGeometry(0.072, 0.06, legLen, 10);
    const shoeGeo = new THREE.BoxGeometry(0.11, 0.075, 0.24);
    for (const side of [-1, 1]) {
      const lx = side * 0.115 * wScale;
      const shoe = makeMesh(shoeGeo, shoeMat);
      shoe.position.set(lx, 0.0375, 0.045);
      root.add(shoe);

      const leg = makeMesh(legGeo, pantsMat);
      leg.position.set(lx, 0.07 + legLen / 2, 0);
      root.add(leg);
    }

    // Body group (pivoted above hips for natural breathing sway)
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.07 + legLen;
    root.add(bodyGroup);

    // Tailored overcoat skirt hem
    const hemH = 0.28 * hScale;
    const hem = makeMesh(
      new THREE.CylinderGeometry(0.185 * wScale, 0.22 * wScale, hemH, 12),
      coatMat
    );
    hem.position.y = hemH * 0.35 - 0.14;
    bodyGroup.add(hem);

    // Torso coat
    const torsoH = 0.56 * hScale;
    const torso = makeMesh(
      new THREE.BoxGeometry(0.41 * wScale, torsoH, 0.23),
      coatMat
    );
    torso.position.y = torsoH / 2 + 0.02;
    bodyGroup.add(torso);

    // Crisp shirt V-front & tie/scarf accent
    const shirt = makeMesh(
      new THREE.BoxGeometry(0.13 * wScale, 0.22 * hScale, 0.04),
      shirtMat
    );
    shirt.position.set(0, torsoH - 0.09, 0.11);
    bodyGroup.add(shirt);

    const tie = makeMesh(
      new THREE.BoxGeometry(0.052, 0.24 * hScale, 0.048),
      accentMat
    );
    tie.position.set(0, torsoH - 0.13, 0.116);
    bodyGroup.add(tie);

    // Brass coat buttons
    const btnGeo = new THREE.SphereGeometry(0.012, 8, 8);
    disposables.push(btnGeo);
    for (let i = 0; i < 3; i++) {
      const btn = makeMesh(btnGeo, brassBtnMat, false);
      btn.position.set(0.04, 0.14 + i * 0.12 * hScale, 0.12);
      bodyGroup.add(btn);
    }

    // Arms & Hands
    const armLen = 0.58 * hScale;
    const armGeo = new THREE.CylinderGeometry(0.056, 0.046, armLen, 9);
    const handGeo = new THREE.SphereGeometry(0.044, 8, 8);

    const buildArm = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.245 * wScale, torsoH - 0.04, 0);
      const sleeve = makeMesh(armGeo, coatMat);
      sleeve.position.y = -armLen / 2 + 0.02;
      pivot.add(sleeve);

      const hand = makeMesh(handGeo, skinMat);
      hand.position.y = -armLen;
      pivot.add(hand);

      bodyGroup.add(pivot);
      return pivot;
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // Optional held prop on right hand (or left for umbrella/bouquet)
    if (profile.prop !== 'none') {
      this.attachProp(profile.prop, rightArm, armLen, disposables);
    }

    // Neck pivot (allows unnatural tilt/snap/elongation!)
    const neckLen = (isLong ? 0.18 : 0.11) * hScale;
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, torsoH + 0.02, 0);
    bodyGroup.add(neckPivot);

    const neck = makeMesh(new THREE.CylinderGeometry(0.054, 0.062, neckLen, 10), skinMat);
    neck.position.y = neckLen / 2;
    neckPivot.add(neck);

    // Head group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, neckLen + 0.13, 0);
    neckPivot.add(headGroup);

    // Back skull
    const skull = makeMesh(new THREE.SphereGeometry(0.128, 16, 14), skinMat);
    skull.scale.set(0.92, 1.12, 0.96);
    headGroup.add(skull);

    // Ears
    const earGeo = new THREE.SphereGeometry(0.028, 8, 8);
    disposables.push(earGeo);
    for (const side of [-1, 1]) {
      const ear = makeMesh(earGeo, skinMat, false);
      ear.scale.set(0.55, 1.1, 0.8);
      ear.position.set(side * 0.118, 0.0, -0.01);
      headGroup.add(ear);
    }

    // Procedural expressive front face plane (slightly curved cylinder segment)
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 256;
    faceCanvas.height = 256;
    const faceCtx = faceCanvas.getContext('2d')!;
    const faceState = getInitialFaceState(anomaly, isMirror);
    drawPassengerFace(faceCtx, profile, faceState);

    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.colorSpace = THREE.SRGBColorSpace;
    faceTex.anisotropy = this.maxAniso;
    faceTex.needsUpdate = true;

    const faceGeo = new THREE.CylinderGeometry(0.123, 0.114, 0.255, 16, 1, true, -0.78, 1.56);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.72,
      metalness: 0.0,
    });
    disposables.push(faceGeo, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.set(0, -0.005, 0.012);
    headGroup.add(faceMesh);

    // Hair / Hat styling
    this.attachHair(profile, headGroup, hairMat, accentMat, disposables);

    // Tag all child meshes for raycast inspection
    root.traverse((obj) => {
      obj.userData.interactable = 'passenger';
    });

    return {
      root,
      bodyGroup,
      neckPivot,
      headGroup,
      leftArm,
      rightArm,
      shadowDisc,
      faceCanvas,
      faceCtx,
      faceTex,
      faceState,
    };
  }

  private attachProp(
    prop: PropType,
    armPivot: THREE.Group,
    armLen: number,
    disposables: Array<{ dispose: () => void }>
  ): void {
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.52, metalness: 0.1 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x5d6066, roughness: 0.38, metalness: 0.8 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xc2b9a5, roughness: 0.9 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0x6e2530, roughness: 0.85 });
    disposables.push(leatherMat, metalMat, paperMat, flowerMat);

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      disposables.push(geo);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      armPivot.add(m);
      return m;
    };

    if (prop === 'briefcase') {
      addPart(new THREE.BoxGeometry(0.09, 0.28, 0.38), leatherMat, 0.04, -armLen - 0.14, 0.03);
      addPart(new THREE.BoxGeometry(0.03, 0.06, 0.12), metalMat, 0.04, -armLen + 0.02, 0.03);
    } else if (prop === 'suitcase') {
      addPart(new THREE.BoxGeometry(0.14, 0.36, 0.48), leatherMat, 0.07, -armLen - 0.18, 0.04);
    } else if (prop === 'satchel') {
      addPart(new THREE.BoxGeometry(0.11, 0.22, 0.28), leatherMat, 0.05, -armLen - 0.1, 0.04);
    } else if (prop === 'umbrella') {
      const stick = addPart(new THREE.CylinderGeometry(0.012, 0.018, 0.82, 8), metalMat, 0.02, -armLen - 0.28, 0.04);
      stick.rotation.x = 0.08;
    } else if (prop === 'clipboard') {
      addPart(new THREE.BoxGeometry(0.02, 0.3, 0.22), leatherMat, 0.02, -armLen - 0.06, 0.12);
      addPart(new THREE.BoxGeometry(0.025, 0.24, 0.18), paperMat, 0.024, -armLen - 0.06, 0.12);
    } else if (prop === 'bouquet') {
      addPart(new THREE.ConeGeometry(0.09, 0.24, 8), paperMat, 0.02, -armLen + 0.05, 0.12).rotation.x = -0.6;
      addPart(new THREE.SphereGeometry(0.075, 8, 8), flowerMat, 0.02, -armLen + 0.14, 0.18);
    } else if (prop === 'camera') {
      addPart(new THREE.BoxGeometry(0.14, 0.11, 0.09), metalMat, 0.0, -armLen + 0.02, 0.09);
    }
  }

  private attachHair(
    profile: PassengerProfile,
    headGroup: THREE.Group,
    hairMat: THREE.Material,
    accentMat: THREE.Material,
    disposables: Array<{ dispose: () => void }>
  ): void {
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
      disposables.push(geo);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      headGroup.add(m);
      return m;
    };

    if (profile.hairStyle === 'hat') {
      add(new THREE.CylinderGeometry(0.18, 0.18, 0.018, 16), hairMat, 0, 0.105, 0);
      add(new THREE.CylinderGeometry(0.11, 0.125, 0.12, 16), hairMat, 0, 0.165, 0);
      add(new THREE.CylinderGeometry(0.126, 0.126, 0.02, 16), accentMat, 0, 0.125, 0);
    } else if (profile.hairStyle === 'bun') {
      add(new THREE.SphereGeometry(0.128, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, 0, 0.03, -0.01, 0.96, 1.05, 1.02);
      add(new THREE.SphereGeometry(0.068, 10, 10), hairMat, 0, 0.075, -0.145);
    } else if (profile.hairStyle === 'bob') {
      add(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat, 0, 0.03, -0.01, 1.02, 1.08, 1.04);
      add(new THREE.BoxGeometry(0.055, 0.18, 0.16), hairMat, -0.115, -0.04, -0.025);
      add(new THREE.BoxGeometry(0.055, 0.18, 0.16), hairMat, 0.115, -0.04, -0.025);
    } else if (profile.hairStyle === 'balding') {
      add(new THREE.TorusGeometry(0.115, 0.028, 6, 14, Math.PI), hairMat, 0, 0.03, -0.03).rotation.x = Math.PI / 2;
    } else {
      // parted or slicked
      add(new THREE.SphereGeometry(0.132, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat, 0, 0.038, -0.015, 0.95, 1.02, 1.0);
    }
  }

  private buildActor(data: SpawnedPassenger): PassengerActor {
    const disposables: Array<{ dispose: () => void }> = [];

    const main = this.buildMeshGroup(data.profile, data.anomalyType, false, disposables);
    const mirror = this.buildMeshGroup(data.profile, data.anomalyType, true, disposables);

    main.root.position.set(data.slotX, 0, data.slotZ);

    // Position the synchronized mirror clone inside the right-wall mirror chamber
    // Looking through the right mirror (at x=1.42, facing -X), passenger faces the mirror viewer (-X)
    mirror.root.position.set(0.92, 0, data.slotX * 0.65);
    mirror.root.rotation.y = -Math.PI / 2;
    mirror.root.visible = data.anomalyType !== 'missing_reflection';

    if (data.anomalyType === 'wrong_reflection') {
      mirror.neckPivot.rotation.z = 0.34;
    }

    const baseNeckTilt =
      data.anomalyType === 'neck_tilt' ? (Math.random() > 0.5 ? 0.44 : -0.44) : 0;

    return {
      data,
      ...main,
      lastFaceSignature: '',
      mirrorRoot: mirror.root,
      mirrorNeckPivot: mirror.neckPivot,
      mirrorFaceCanvas: mirror.faceCanvas,
      mirrorFaceCtx: mirror.faceCtx,
      mirrorFaceTex: mirror.faceTex,
      mirrorFaceState: mirror.faceState,
      mirrorLastSig: '',
      blinkTimer: 2.0 + Math.random() * 2.5,
      blinkProgress: 0,
      dartTimer: 0.4,
      targetX: data.slotX,
      targetZ: data.slotZ,
      curX: data.slotX,
      curZ: data.slotZ,
      baseNeckTilt,
      snapTimer: 2.5,
      shiftTimer: 3.2 + Math.random() * 2.0,
      disposables,
    };
  }

  private redrawFace(actor: PassengerActor, mirrorOnly: boolean): void {
    if (!mirrorOnly) {
      const s = actor.faceState;
      const sig = `${s.blink.toFixed(2)}|${s.eyeOffsetX.toFixed(2)}|${s.eyeOffsetY.toFixed(2)}|${s.smileMode}|${s.eyeMode}|${s.paleTint.toFixed(2)}`;
      if (sig !== actor.lastFaceSignature) {
        actor.lastFaceSignature = sig;
        drawPassengerFace(actor.faceCtx, actor.data.profile, s);
        actor.faceTex.needsUpdate = true;
      }
    }
    const ms = actor.mirrorFaceState;
    const msig = `${ms.blink.toFixed(2)}|${ms.eyeOffsetX.toFixed(2)}|${ms.eyeOffsetY.toFixed(2)}|${ms.smileMode}|${ms.eyeMode}|${ms.paleTint.toFixed(2)}`;
    if (msig !== actor.mirrorLastSig) {
      actor.mirrorLastSig = msig;
      drawPassengerFace(actor.mirrorFaceCtx, actor.data.profile, ms);
      actor.mirrorFaceTex.needsUpdate = true;
    }
  }

  public update(dt: number, elapsed: number, canObserveShift: boolean): boolean {
    let shiftedNow = false;

    for (const actor of this.actors) {
      const { data } = actor;
      const isFrozen = data.anomalyType === 'frozen_mannequin' && data.reaction === 'none';

      // Smooth positional motion (approaching or reacting)
      const moveSpeed = data.reaction === 'lunge' ? 9.5 : 3.2;
      actor.curX = THREE.MathUtils.damp(actor.curX, actor.targetX, moveSpeed, dt);
      actor.curZ = THREE.MathUtils.damp(actor.curZ, actor.targetZ, moveSpeed, dt);
      actor.root.position.set(actor.curX, 0, actor.curZ);

      // Subtle breathing & idle posture
      if (!isFrozen) {
        const phase = actor.data.slotIndex * 1.7;
        actor.bodyGroup.scale.y = 1 + Math.sin(elapsed * 1.65 + phase) * 0.014;
        actor.leftArm.rotation.z = 0.04 + Math.sin(elapsed * 1.2 + phase) * 0.018;
        actor.rightArm.rotation.z = -0.04 - Math.sin(elapsed * 1.2 + phase) * 0.018;
        actor.headGroup.rotation.y = Math.sin(elapsed * 0.45 + phase) * 0.06;
      } else {
        actor.bodyGroup.scale.y = 1;
        actor.leftArm.rotation.z = 0.02;
        actor.rightArm.rotation.z = -0.02;
      }

      // Neck tilt & unnatural snap anomaly
      if (data.anomalyType === 'neck_tilt') {
        actor.snapTimer -= dt;
        let snap = 0;
        if (actor.snapTimer <= 0) {
          actor.snapTimer = 1.8 + Math.random() * 2.2;
          actor.baseNeckTilt = -actor.baseNeckTilt;
        } else if (actor.snapTimer < 0.14) {
          snap = (Math.random() - 0.5) * 0.18;
        }
        actor.neckPivot.rotation.z = THREE.MathUtils.damp(
          actor.neckPivot.rotation.z,
          actor.baseNeckTilt + snap,
          12,
          dt
        );
      } else if (data.reaction === 'reject_abnormal') {
        actor.neckPivot.rotation.z = Math.sin(elapsed * 18) * 0.22;
      } else {
        actor.neckPivot.rotation.z = THREE.MathUtils.damp(
          actor.neckPivot.rotation.z,
          0,
          6,
          dt
        );
      }

      // Delayed expression shift anomaly!
      if (canObserveShift && data.anomalyType === 'expression_shift' && !data.expressionShifted) {
        actor.shiftTimer -= dt;
        if (actor.shiftTimer <= 0) {
          data.expressionShifted = true;
          actor.faceState.smileMode = 'hollow_grin';
          actor.faceState.eyeMode = 'wide';
          actor.faceState.paleTint = 0.45;
          shiftedNow = true;
        }
      }

      // Blinking logic (no_blink never blinks!)
      if (data.anomalyType === 'no_blink' || data.expressionShifted) {
        actor.faceState.blink = 0;
      } else {
        actor.blinkTimer -= dt;
        if (actor.blinkTimer <= 0) {
          actor.blinkProgress += dt * 7.5;
          actor.faceState.blink = Math.sin(Math.min(1, actor.blinkProgress) * Math.PI);
          if (actor.blinkProgress >= 1) {
            actor.blinkProgress = 0;
            actor.faceState.blink = 0;
            actor.blinkTimer = 2.4 + Math.random() * 3.0;
          }
        }
      }

      // Eye darting anomaly
      if (data.anomalyType === 'eye_dart') {
        actor.dartTimer -= dt;
        if (actor.dartTimer <= 0) {
          actor.dartTimer = 0.18 + Math.random() * 0.45;
          actor.faceState.eyeOffsetX = (Math.random() - 0.5) * 2.0;
          actor.faceState.eyeOffsetY = (Math.random() - 0.5) * 1.4;
        }
      } else {
        actor.faceState.eyeOffsetX = Math.sin(elapsed * 0.55) * 0.14;
        actor.faceState.eyeOffsetY = 0;
      }

      // Mirror sync (or uncanny divergence for wrong_reflection!)
      if (data.anomalyType !== 'wrong_reflection') {
        actor.mirrorFaceState.blink = actor.faceState.blink;
        actor.mirrorFaceState.eyeOffsetX = actor.faceState.eyeOffsetX;
        actor.mirrorFaceState.eyeOffsetY = actor.faceState.eyeOffsetY;
        actor.mirrorFaceState.smileMode = actor.faceState.smileMode;
        actor.mirrorFaceState.eyeMode = actor.faceState.eyeMode;
        actor.mirrorFaceState.paleTint = actor.faceState.paleTint;
        actor.mirrorNeckPivot.rotation.z = actor.neckPivot.rotation.z;
      } else {
        // Uncanny reflection subtly tilts further & tracks you!
        actor.mirrorNeckPivot.rotation.z = 0.36 + Math.sin(elapsed * 0.8) * 0.08;
        actor.mirrorFaceState.eyeOffsetX = Math.sin(elapsed * 1.6) * 0.45;
      }

      this.redrawFace(actor, false);
    }

    return shiftedNow;
  }

  public dispose(): void {
    this.clear();
  }
}
