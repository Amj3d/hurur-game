import * as THREE from 'three';
import { FloorDisplayTexture, TextureBundle } from './TextureFactory';

/**
 * The Grand Meridian Hotel Elevator Cab.
 * Dimensions: width 2.8m (x: -1.4..1.4), depth 2.6m (z: -1.3..1.3), height 3.0m.
 * Includes a real recessed mirror alcove on the right wall (+X) that hosts
 * a synchronized phantom reflection passenger group — crisp parallax, zero extra render pass!
 */
export class ElevatorCab {
  public readonly group = new THREE.Group();
  public readonly mirrorChamber = new THREE.Group();
  public readonly ceilingLight: THREE.PointLight;
  public readonly emergencyLight: THREE.PointLight;
  public readonly displayTexture: FloorDisplayTexture;
  public readonly interactables: THREE.Object3D[] = [];

  private readonly ceilingPanelMat: THREE.MeshStandardMaterial;
  private readonly emergencyBarMat: THREE.MeshStandardMaterial;
  private readonly buttonMats: THREE.MeshStandardMaterial[] = [];
  private readonly allowLedMat: THREE.MeshStandardMaterial;
  private readonly denyLedMat: THREE.MeshStandardMaterial;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private cabShake = 0;

  constructor(textures: TextureBundle, maxAnisotropy: number) {
    this.displayTexture = new FloorDisplayTexture(maxAnisotropy);

    const wallSteelMat = new THREE.MeshStandardMaterial({
      color: 0xa6aab2,
      map: textures.steelColor,
      roughnessMap: textures.steelRough,
      roughness: 0.56,
      metalness: 0.72,
    });
    const dadoMat = new THREE.MeshStandardMaterial({
      color: 0x3b2a1d,
      map: textures.oakColor,
      roughness: 0.62,
      metalness: 0.14,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc29a5b,
      map: textures.brassColor,
      roughness: 0.3,
      metalness: 0.9,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x191b20,
      roughness: 0.45,
      metalness: 0.85,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xd0c9be,
      map: textures.marbleColor,
      roughnessMap: textures.marbleRough,
      roughness: 0.38,
      metalness: 0.18,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x202124,
      roughness: 0.72,
      metalness: 0.45,
    });
    this.ceilingPanelMat = new THREE.MeshStandardMaterial({
      color: 0xf4e7cf,
      emissive: 0xffdfad,
      emissiveIntensity: 1.5,
      roughness: 0.35,
    });
    this.emergencyBarMat = new THREE.MeshStandardMaterial({
      color: 0x3a0f13,
      emissive: 0xc92a35,
      emissiveIntensity: 0.25,
      roughness: 0.4,
    });
    this.allowLedMat = new THREE.MeshStandardMaterial({
      color: 0x204233,
      emissive: 0x38b37e,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    this.denyLedMat = new THREE.MeshStandardMaterial({
      color: 0x451519,
      emissive: 0xd43540,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    const mirrorGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x8ea0a8,
      roughness: 0.1,
      metalness: 0.35,
      transparent: true,
      opacity: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      depthWrite: false,
    });
    const mirrorBackdropMat = new THREE.MeshStandardMaterial({
      color: 0x101317,
      roughness: 0.9,
      metalness: 0.05,
    });

    this.disposables.push(
      wallSteelMat,
      dadoMat,
      brassMat,
      darkMetalMat,
      floorMat,
      ceilingMat,
      this.ceilingPanelMat,
      this.emergencyBarMat,
      this.allowLedMat,
      this.denyLedMat,
      mirrorGlassMat,
      mirrorBackdropMat
    );

    const addBox = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      receiveShadow = true,
      castShadow = false
    ) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      this.disposables.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = receiveShadow;
      mesh.castShadow = castShadow;
      this.group.add(mesh);
      return mesh;
    };

    // Floor & Ceiling
    addBox(2.9, 0.08, 2.7, 0, -0.04, 0, floorMat, true, false);
    addBox(2.9, 0.08, 2.7, 0, 3.04, 0, ceilingMat, false, false);

    // Ceiling coffered brass frame + recessed flickering light diffuser
    addBox(2.5, 0.08, 0.12, 0, 2.96, -1.05, brassMat, false);
    addBox(2.5, 0.08, 0.12, 0, 2.96, 1.05, brassMat, false);
    addBox(0.12, 0.08, 2.2, -1.19, 2.96, 0, brassMat, false);
    addBox(0.12, 0.08, 2.2, 1.19, 2.96, 0, brassMat, false);

    // Main fluorescent / Art Deco light fixture
    addBox(1.5, 0.05, 0.65, 0, 2.98, -0.1, darkMetalMat, false);
    addBox(1.36, 0.03, 0.52, 0, 2.96, -0.1, this.ceilingPanelMat, false);
    // Brass louver ribs across light
    for (let i = -2; i <= 2; i++) {
      addBox(0.025, 0.04, 0.52, i * 0.28, 2.945, -0.1, brassMat, false);
    }

    // Back wall (z = +1.30)
    addBox(2.86, 3.0, 0.08, 0, 1.5, 1.34, wallSteelMat);
    addBox(2.82, 0.96, 0.04, 0, 0.48, 1.29, dadoMat);
    addBox(2.82, 0.07, 0.06, 0, 0.97, 1.28, brassMat);
    addBox(2.82, 0.12, 0.05, 0, 0.06, 1.28, darkMetalMat);

    // Left wall (x = -1.40)
    addBox(0.08, 3.0, 2.7, -1.44, 1.5, 0, wallSteelMat);
    addBox(0.04, 0.96, 2.6, -1.39, 0.48, 0, dadoMat);
    addBox(0.06, 0.07, 2.6, -1.38, 0.97, 0, brassMat);
    addBox(0.05, 0.12, 2.6, -1.38, 0.06, 0, darkMetalMat);
    // Decorative brass ribs on left wall
    for (const rz of [-0.65, 0, 0.65]) {
      addBox(0.03, 1.9, 0.04, -1.39, 1.95, rz, brassMat);
    }

    // Right wall (x = +1.40) with recessed mirror opening (z: -0.95..0.55, y: 0.98..2.45)
    // Lower solid dado
    addBox(0.08, 0.98, 2.7, 1.44, 0.49, 0, wallSteelMat);
    addBox(0.04, 0.96, 2.6, 1.39, 0.48, 0, dadoMat);
    addBox(0.06, 0.07, 2.6, 1.38, 0.97, 0, brassMat);
    addBox(0.05, 0.12, 2.6, 1.38, 0.06, 0, darkMetalMat);
    // Upper header above mirror
    addBox(0.08, 0.55, 2.7, 1.44, 2.725, 0, wallSteelMat);
    // Front pillar beside mirror
    addBox(0.08, 1.47, 0.38, 1.44, 1.715, -1.14, wallSteelMat);
    // Back pillar beside mirror
    addBox(0.08, 1.47, 0.78, 1.44, 1.715, 0.94, wallSteelMat);

    // Ornate brass mirror frame
    addBox(0.08, 0.06, 1.62, 1.39, 2.46, -0.2, brassMat);
    addBox(0.08, 0.06, 1.62, 1.39, 0.98, -0.2, brassMat);
    addBox(0.08, 1.54, 0.06, 1.39, 1.72, -0.98, brassMat);
    addBox(0.08, 1.54, 0.06, 1.39, 1.72, 0.58, brassMat);

    // Semi-reflective mirror glass pane
    const glassGeo = new THREE.PlaneGeometry(1.5, 1.42);
    this.disposables.push(glassGeo);
    const mirrorGlass = new THREE.Mesh(glassGeo, mirrorGlassMat);
    mirrorGlass.position.set(1.385, 1.72, -0.2);
    mirrorGlass.rotation.y = -Math.PI / 2;
    mirrorGlass.renderOrder = 3;
    mirrorGlass.userData.interactable = 'mirror';
    this.group.add(mirrorGlass);
    this.interactables.push(mirrorGlass);

    // Recessed mirror chamber (dark reflected alcove behind the glass)
    // A faint corridor reflection strip + the phantom passenger clone live in here!
    this.mirrorChamber.position.set(1.42, 0, -0.2);
    const backWallGeo = new THREE.BoxGeometry(0.08, 2.6, 2.6);
    const floorRefGeo = new THREE.BoxGeometry(1.8, 0.04, 2.6);
    const wallRefGeo = new THREE.BoxGeometry(1.8, 2.6, 0.04);
    const ceilRefGeo = new THREE.BoxGeometry(1.8, 0.04, 2.6);
    const mirrorCarpetMat = new THREE.MeshStandardMaterial({
      color: 0x30181b,
      roughness: 0.92,
      metalness: 0.0,
    });
    const mirrorWallMat = new THREE.MeshStandardMaterial({
      color: 0x26231e,
      roughness: 0.85,
      metalness: 0.05,
    });
    const mirrorSconceMat = new THREE.MeshStandardMaterial({
      color: 0xffd28c,
      emissive: 0xffaa44,
      emissiveIntensity: 1.2,
    });
    const sconceGeo = new THREE.BoxGeometry(0.08, 0.24, 0.1);
    this.disposables.push(
      backWallGeo,
      floorRefGeo,
      wallRefGeo,
      ceilRefGeo,
      mirrorCarpetMat,
      mirrorWallMat,
      mirrorSconceMat,
      sconceGeo
    );

    const mb = new THREE.Mesh(backWallGeo, mirrorBackdropMat);
    mb.position.set(1.8, 1.3, 0);
    this.mirrorChamber.add(mb);

    const mf = new THREE.Mesh(floorRefGeo, mirrorCarpetMat);
    mf.position.set(0.9, 0.0, 0);
    this.mirrorChamber.add(mf);

    const mc = new THREE.Mesh(ceilRefGeo, mirrorWallMat);
    mc.position.set(0.9, 2.6, 0);
    this.mirrorChamber.add(mc);

    const ml = new THREE.Mesh(wallRefGeo, mirrorWallMat);
    ml.position.set(0.9, 1.3, -1.28);
    this.mirrorChamber.add(ml);

    const mr = new THREE.Mesh(wallRefGeo, mirrorWallMat);
    mr.position.set(0.9, 1.3, 1.28);
    this.mirrorChamber.add(mr);

    // Subtle warm sconce glow inside reflection room so passengers are clearly legible in mirror
    const mLight = new THREE.PointLight(0xffe0b2, 4.2, 4.2, 1.6);
    mLight.position.set(0.65, 2.25, 0.0);
    this.mirrorChamber.add(mLight);

    const ms1 = new THREE.Mesh(sconceGeo, mirrorSconceMat);
    ms1.position.set(1.72, 1.95, -0.58);
    this.mirrorChamber.add(ms1);
    const ms2 = new THREE.Mesh(sconceGeo, mirrorSconceMat);
    ms2.position.set(1.72, 1.95, 0.58);
    this.mirrorChamber.add(ms2);

    this.group.add(this.mirrorChamber);

    // Front wall around elevator doorway (z = -1.30, doorway opening x: -0.82..0.82, y: 0..2.26)
    addBox(0.62, 3.0, 0.14, -1.13, 1.5, -1.30, wallSteelMat);
    addBox(0.62, 3.0, 0.14, 1.13, 1.5, -1.30, wallSteelMat);
    addBox(1.66, 0.74, 0.14, 0, 2.63, -1.30, wallSteelMat);

    // Door frame brass architrave
    addBox(0.08, 2.34, 0.18, -0.84, 1.17, -1.28, brassMat);
    addBox(0.08, 2.34, 0.18, 0.84, 1.17, -1.28, brassMat);
    addBox(1.76, 0.08, 0.18, 0, 2.30, -1.28, brassMat);

    // Digital Floor Display above doorway
    addBox(0.92, 0.30, 0.07, 0, 2.58, -1.22, darkMetalMat);
    addBox(0.96, 0.025, 0.08, 0, 2.735, -1.22, brassMat);
    addBox(0.96, 0.025, 0.08, 0, 2.425, -1.22, brassMat);

    const screenGeo = new THREE.PlaneGeometry(0.84, 0.26);
    const screenMat = new THREE.MeshBasicMaterial({
      map: this.displayTexture.texture,
    });
    this.disposables.push(screenGeo, screenMat);
    const displayMesh = new THREE.Mesh(screenGeo, screenMat);
    displayMesh.position.set(0, 2.58, -1.182);
    this.group.add(displayMesh);

    // Emergency crimson light bar just beneath header
    addBox(0.56, 0.045, 0.06, 0, 2.37, -1.21, darkMetalMat);
    addBox(0.48, 0.028, 0.04, 0, 2.365, -1.195, this.emergencyBarMat);

    // Handrails (brass tubes with mounting brackets)
    const railGeo = new THREE.CylinderGeometry(0.022, 0.022, 2.32, 12);
    const bracketGeo = new THREE.BoxGeometry(0.08, 0.04, 0.04);
    this.disposables.push(railGeo, bracketGeo);

    const backRail = new THREE.Mesh(railGeo, brassMat);
    backRail.rotation.z = Math.PI / 2;
    backRail.position.set(0, 0.94, 1.18);
    this.group.add(backRail);
    for (const bx of [-0.95, 0, 0.95]) {
      addBox(0.04, 0.04, 0.11, bx, 0.94, 1.24, darkMetalMat);
    }

    const leftRail = new THREE.Mesh(railGeo, brassMat);
    leftRail.scale.set(1, 0.92, 1);
    leftRail.rotation.x = Math.PI / 2;
    leftRail.position.set(-1.28, 0.94, 0);
    this.group.add(leftRail);
    for (const bz of [-0.85, 0, 0.85]) {
      addBox(0.11, 0.04, 0.04, -1.34, 0.94, bz, darkMetalMat);
    }

    // Right front interactive brass control panel
    const panelX = 1.09;
    const panelZ = -1.20;
    addBox(0.30, 0.96, 0.06, panelX, 1.24, panelZ, brassMat);
    addBox(0.24, 0.88, 0.04, panelX, 1.24, panelZ + 0.022, darkMetalMat);

    const btnGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.02, 12);
    this.disposables.push(btnGeo);

    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 2; col++) {
        const bMat = new THREE.MeshStandardMaterial({
          color: 0x3b352c,
          emissive: 0x996d32,
          emissiveIntensity: row === 2 && col === 0 ? 0.95 : 0.08,
          roughness: 0.35,
          metalness: 0.65,
        });
        this.disposables.push(bMat);
        this.buttonMats.push(bMat);
        const btn = new THREE.Mesh(btnGeo, bMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(panelX + (col === 0 ? -0.052 : 0.052), 1.54 - row * 0.095, panelZ + 0.044);
        btn.userData.interactable = 'panel';
        this.group.add(btn);
        this.interactables.push(btn);
      }
    }

    // Physical ALLOW & DENY indicator buttons mounted at bottom of elevator panel
    const allowBtn = new THREE.Mesh(btnGeo, this.allowLedMat);
    allowBtn.scale.set(1.25, 1, 1.25);
    allowBtn.rotation.x = Math.PI / 2;
    allowBtn.position.set(panelX - 0.055, 0.96, panelZ + 0.046);
    allowBtn.userData.interactable = 'allow';
    this.group.add(allowBtn);
    this.interactables.push(allowBtn);

    const denyBtn = new THREE.Mesh(btnGeo, this.denyLedMat);
    denyBtn.scale.set(1.25, 1, 1.25);
    denyBtn.rotation.x = Math.PI / 2;
    denyBtn.position.set(panelX + 0.055, 0.96, panelZ + 0.046);
    denyBtn.userData.interactable = 'deny';
    this.group.add(denyBtn);
    this.interactables.push(denyBtn);

    // Primary elevator ceiling light
    this.ceilingLight = new THREE.PointLight(0xffe1b5, 8.2, 8.5, 1.5);
    this.ceilingLight.position.set(0, 2.75, -0.08);
    this.ceilingLight.castShadow = false;
    this.group.add(this.ceilingLight);

    // Emergency crimson fill light
    this.emergencyLight = new THREE.PointLight(0xc92a35, 0.35, 6.0, 1.7);
    this.emergencyLight.position.set(0, 2.28, -1.0);
    this.group.add(this.emergencyLight);
  }

  public setLighting(
    mainIntensity: number,
    mainColorHex: number,
    emergencyIntensity: number
  ): void {
    this.ceilingLight.intensity = mainIntensity;
    this.ceilingLight.color.setHex(mainColorHex);
    this.ceilingPanelMat.emissive.setHex(mainColorHex);
    this.ceilingPanelMat.emissiveIntensity = THREE.MathUtils.clamp(mainIntensity / 5.5, 0.04, 1.8);

    this.emergencyLight.intensity = emergencyIntensity;
    this.emergencyBarMat.emissiveIntensity = THREE.MathUtils.clamp(emergencyIntensity / 2.2, 0.08, 2.2);
  }

  public highlightFloorButton(floor: number): void {
    const idx = Math.abs(floor) % this.buttonMats.length;
    this.buttonMats.forEach((mat, i) => {
      mat.emissiveIntensity = i === idx ? 1.1 : 0.08;
    });
  }

  public setActionLeds(canDecide: boolean): void {
    this.allowLedMat.emissiveIntensity = canDecide ? 1.35 : 0.2;
    this.denyLedMat.emissiveIntensity = canDecide ? 1.35 : 0.2;
  }

  public update(dt: number, isMoving: boolean, time: number): void {
    // Subtle realistic vibration while elevator travels between floors
    const targetShake = isMoving ? 0.0045 : 0.0;
    this.cabShake = THREE.MathUtils.damp(this.cabShake, targetShake, 6, dt);
    if (this.cabShake > 0.0002) {
      this.group.position.x = Math.sin(time * 36) * this.cabShake * 0.6;
      this.group.position.y = Math.sin(time * 52) * this.cabShake;
    } else {
      this.group.position.set(0, 0, 0);
    }
  }

  public dispose(): void {
    this.displayTexture.dispose();
    this.disposables.forEach((d) => d.dispose());
  }
}
