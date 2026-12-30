import * as THREE from 'three';
import { createPlaqueTexture, TextureBundle } from './TextureFactory';

/**
 * Abandoned Grand Meridian Hotel Corridor outside the elevator (z: -1.35..-11.5).
 * Features numbered guest room doors, flickering sconces, waiting bench,
 * crooked painting (that can shift into an uncanny portrait), and a distant shadow silhouette.
 */
export class HotelCorridor {
  public readonly group = new THREE.Group();
  public readonly hallLightMain: THREE.PointLight;
  public readonly hallLightDeep: THREE.PointLight;
  public readonly shadowFigure = new THREE.Group();

  private readonly paintingMesh: THREE.Mesh;
  private readonly paintingMat: THREE.MeshStandardMaterial;
  private readonly sconceGlassMats: THREE.MeshStandardMaterial[] = [];
  private readonly plaqueMats: THREE.MeshBasicMaterial[] = [];
  private readonly textures: TextureBundle;
  private readonly aniso: number;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private paintingShifted = false;
  private shadowVisible = false;

  constructor(textures: TextureBundle, maxAnisotropy: number, enableShadows: boolean) {
    this.textures = textures;
    this.aniso = Math.min(8, maxAnisotropy);

    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0xb6a89c,
      map: textures.carpetColor,
      roughness: 0.94,
      metalness: 0.0,
    });
    const wallpaperMat = new THREE.MeshStandardMaterial({
      color: 0x9b9282,
      map: textures.wallpaperColor,
      roughness: 0.9,
      metalness: 0.02,
    });
    const baseboardMat = new THREE.MeshStandardMaterial({
      color: 0x1c140e,
      roughness: 0.65,
      metalness: 0.12,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x191815,
      roughness: 0.92,
      metalness: 0.05,
    });
    const oakMat = new THREE.MeshStandardMaterial({
      color: 0x6c4c34,
      map: textures.oakColor,
      roughness: 0.66,
      metalness: 0.08,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xb89252,
      map: textures.brassColor,
      roughness: 0.36,
      metalness: 0.84,
    });
    const underDoorGlowMat = new THREE.MeshBasicMaterial({
      color: 0xd19449,
    });
    this.paintingMat = new THREE.MeshStandardMaterial({
      map: textures.paintingNormal,
      roughness: 0.72,
      metalness: 0.05,
    });
    const velvetMat = new THREE.MeshStandardMaterial({
      color: 0x42151a,
      roughness: 0.95,
      metalness: 0.0,
    });
    const silhouetteMat = new THREE.MeshBasicMaterial({
      color: 0x050507,
    });
    const silhouetteEyeMat = new THREE.MeshBasicMaterial({
      color: 0xe6dfd3,
    });

    this.disposables.push(
      carpetMat,
      wallpaperMat,
      baseboardMat,
      ceilingMat,
      oakMat,
      brassMat,
      underDoorGlowMat,
      this.paintingMat,
      velvetMat,
      silhouetteMat,
      silhouetteEyeMat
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

    // Main waiting vestibule & deep hall floor (carpeted)
    addBox(9.6, 0.06, 11.0, 0, -0.03, -6.85, carpetMat, true, false);
    // Corridor ceiling
    addBox(9.6, 0.1, 11.0, 0, 3.25, -6.85, ceilingMat, false, false);

    // Waiting room front wall (surrounding exterior elevator frame at z = -1.42)
    addBox(3.9, 3.25, 0.14, -2.85, 1.625, -1.42, wallpaperMat);
    addBox(3.9, 3.25, 0.14, 2.85, 1.625, -1.42, wallpaperMat);
    addBox(1.85, 0.9, 0.14, 0, 2.8, -1.42, wallpaperMat);

    // Outer corridor side walls (cross-hallway wings)
    addBox(0.16, 3.25, 4.4, -4.65, 1.625, -3.55, wallpaperMat);
    addBox(0.16, 3.25, 4.4, 4.65, 1.625, -3.55, wallpaperMat);
    // Transitions narrowing into long mysterious corridor (z = -5.4..-12)
    addBox(2.85, 3.25, 0.18, -3.25, 1.625, -5.6, wallpaperMat);
    addBox(2.85, 3.25, 0.18, 3.25, 1.625, -5.6, wallpaperMat);

    // Deep hallway walls
    addBox(0.18, 3.25, 6.8, -1.9, 1.625, -8.9, wallpaperMat);
    addBox(0.18, 3.25, 6.8, 1.9, 1.625, -8.9, wallpaperMat);
    // Deep far dead-end wall
    addBox(4.0, 3.25, 0.2, 0, 1.625, -12.1, wallpaperMat);

    // Baseboards & crown moldings
    addBox(9.2, 0.16, 0.05, 0, 0.08, -1.5, baseboardMat);
    addBox(2.8, 0.16, 0.06, -3.25, 0.08, -5.49, baseboardMat);
    addBox(2.8, 0.16, 0.06, 3.25, 0.08, -5.49, baseboardMat);
    addBox(0.06, 0.16, 6.8, -1.78, 0.08, -8.9, baseboardMat);
    addBox(0.06, 0.16, 6.8, 1.78, 0.08, -8.9, baseboardMat);
    addBox(3.8, 0.14, 0.06, 0, 3.12, -11.98, baseboardMat);
    addBox(2.8, 0.12, 0.06, -3.25, 3.12, -5.49, baseboardMat);
    addBox(2.8, 0.12, 0.06, 3.25, 3.12, -5.49, baseboardMat);

    // Guest room doors (numbered dynamically per floor!)
    const doorConfigs = [
      { x: -1.76, z: -6.95, rotY: Math.PI / 2, lit: false },
      { x: 1.76, z: -6.95, rotY: -Math.PI / 2, lit: true },
      { x: -1.76, z: -9.85, rotY: Math.PI / 2, lit: false },
      { x: 1.76, z: -9.85, rotY: -Math.PI / 2, lit: false },
      { x: -3.25, z: -5.46, rotY: 0, lit: true },
    ];

    const doorGeo = new THREE.BoxGeometry(0.96, 2.22, 0.07);
    const frameTopGeo = new THREE.BoxGeometry(1.12, 0.09, 0.12);
    const frameSideGeo = new THREE.BoxGeometry(0.09, 2.28, 0.12);
    const knobGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const plaqueGeo = new THREE.PlaneGeometry(0.24, 0.12);
    const crackGeo = new THREE.PlaneGeometry(0.92, 0.025);
    this.disposables.push(doorGeo, frameTopGeo, frameSideGeo, knobGeo, plaqueGeo, crackGeo);

    doorConfigs.forEach((cfg, idx) => {
      const dg = new THREE.Group();
      dg.position.set(cfg.x, 0, cfg.z);
      dg.rotation.y = cfg.rotY;

      const leaf = new THREE.Mesh(doorGeo, oakMat);
      leaf.position.set(0, 1.11, 0);
      leaf.receiveShadow = true;
      dg.add(leaf);

      const ft = new THREE.Mesh(frameTopGeo, baseboardMat);
      ft.position.set(0, 2.25, 0.02);
      dg.add(ft);

      const fl = new THREE.Mesh(frameSideGeo, baseboardMat);
      fl.position.set(-0.52, 1.14, 0.02);
      dg.add(fl);
      const fr = new THREE.Mesh(frameSideGeo, baseboardMat);
      fr.position.set(0.52, 1.14, 0.02);
      dg.add(fr);

      const knob = new THREE.Mesh(knobGeo, brassMat);
      knob.position.set(0.36, 1.0, 0.07);
      dg.add(knob);

      const plaqueMat = new THREE.MeshBasicMaterial({
        map: createPlaqueTexture(`${100 + idx + 1}`, this.aniso),
      });
      this.plaqueMats.push(plaqueMat);
      this.disposables.push(plaqueMat);
      const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
      plaque.position.set(0, 1.72, 0.042);
      dg.add(plaque);

      if (cfg.lit) {
        const crack = new THREE.Mesh(crackGeo, underDoorGlowMat);
        crack.position.set(0, 0.014, 0.045);
        dg.add(crack);
      }

      this.group.add(dg);
    });

    // Wall sconces along corridor
    const sconcePositions = [
      { x: -1.78, y: 2.1, z: -5.45, rotY: 0 },
      { x: 1.78, y: 2.1, z: -5.45, rotY: 0 },
      { x: -1.74, y: 2.1, z: -8.35, rotY: Math.PI / 2 },
      { x: 1.74, y: 2.1, z: -8.35, rotY: -Math.PI / 2 },
    ];
    const plateGeo = new THREE.BoxGeometry(0.14, 0.28, 0.03);
    const bulbGeo = new THREE.CylinderGeometry(0.055, 0.035, 0.22, 10);
    this.disposables.push(plateGeo, bulbGeo);

    sconcePositions.forEach((p) => {
      const sg = new THREE.Group();
      sg.position.set(p.x, p.y, p.z);
      sg.rotation.y = p.rotY;

      const plate = new THREE.Mesh(plateGeo, brassMat);
      sg.add(plate);

      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xffd799,
        emissive: 0xffb357,
        emissiveIntensity: 1.6,
        roughness: 0.35,
      });
      this.sconceGlassMats.push(glassMat);
      this.disposables.push(glassMat);

      const shade = new THREE.Mesh(bulbGeo, glassMat);
      shade.position.set(0, 0.04, 0.09);
      sg.add(shade);

      this.group.add(sg);
    });

    // Crooked Hotel Painting on the far right vestibule wall (visible straight through doors)
    const pGroup = new THREE.Group();
    pGroup.position.set(2.95, 1.72, -5.46);
    const pFrameGeo = new THREE.BoxGeometry(1.12, 1.38, 0.06);
    const pCanvasGeo = new THREE.PlaneGeometry(0.96, 1.22);
    this.disposables.push(pFrameGeo, pCanvasGeo);

    const pFrame = new THREE.Mesh(pFrameGeo, brassMat);
    pGroup.add(pFrame);
    this.paintingMesh = new THREE.Mesh(pCanvasGeo, this.paintingMat);
    this.paintingMesh.position.set(0, 0, 0.034);
    pGroup.add(this.paintingMesh);
    pGroup.rotation.z = -0.055; // Slightly crooked
    this.group.add(pGroup);

    // Also add a distant painting at the dead end wall
    const endFrame = new THREE.Mesh(pFrameGeo, brassMat);
    endFrame.scale.set(0.95, 1.05, 1);
    endFrame.position.set(0, 1.78, -11.96);
    this.group.add(endFrame);
    const endArt = new THREE.Mesh(pCanvasGeo, this.paintingMat);
    endArt.scale.set(0.95, 1.05, 1);
    endArt.position.set(0, 1.78, -11.925);
    this.group.add(endArt);

    // Velvet Waiting Bench on left side of vestibule
    const bench = new THREE.Group();
    bench.position.set(-2.55, 0, -4.75);
    const seatGeo = new THREE.BoxGeometry(1.36, 0.14, 0.52);
    const legGeo = new THREE.CylinderGeometry(0.03, 0.022, 0.38, 8);
    this.disposables.push(seatGeo, legGeo);
    const seat = new THREE.Mesh(seatGeo, velvetMat);
    seat.position.set(0, 0.44, 0);
    seat.castShadow = enableShadows;
    seat.receiveShadow = true;
    bench.add(seat);
    for (const lx of [-0.56, 0.56]) {
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(legGeo, brassMat);
        leg.position.set(lx, 0.19, lz);
        bench.add(leg);
      }
    }
    this.group.add(bench);

    // Brass Floor Stanchion on right foreground of vestibule
    const stGeoBase = new THREE.CylinderGeometry(0.16, 0.18, 0.04, 16);
    const stGeoPole = new THREE.CylinderGeometry(0.022, 0.026, 0.92, 10);
    const stGeoTop = new THREE.SphereGeometry(0.048, 12, 12);
    this.disposables.push(stGeoBase, stGeoPole, stGeoTop);
    const stanchion = new THREE.Group();
    stanchion.position.set(1.62, 0, -3.1);
    const sb = new THREE.Mesh(stGeoBase, brassMat);
    sb.position.y = 0.02;
    const sp = new THREE.Mesh(stGeoPole, brassMat);
    sp.position.y = 0.48;
    const st = new THREE.Mesh(stGeoTop, brassMat);
    st.position.y = 0.95;
    stanchion.add(sb, sp, st);
    this.group.add(stanchion);

    // Distant Supernatural Shadow Silhouette (hidden unless horror event / double_presence triggers)
    const shBodyGeo = new THREE.CylinderGeometry(0.18, 0.25, 1.48, 10);
    const shHeadGeo = new THREE.SphereGeometry(0.14, 10, 10);
    const shEyeGeo = new THREE.SphereGeometry(0.018, 6, 6);
    this.disposables.push(shBodyGeo, shHeadGeo, shEyeGeo);
    const sBody = new THREE.Mesh(shBodyGeo, silhouetteMat);
    sBody.position.y = 0.74;
    const sHead = new THREE.Mesh(shHeadGeo, silhouetteMat);
    sHead.position.set(0.04, 1.68, 0);
    sHead.scale.set(0.92, 1.18, 0.9);
    const sEyeL = new THREE.Mesh(shEyeGeo, silhouetteEyeMat);
    sEyeL.position.set(-0.01, 1.7, 0.13);
    const sEyeR = new THREE.Mesh(shEyeGeo, silhouetteEyeMat);
    sEyeR.position.set(0.08, 1.7, 0.13);
    this.shadowFigure.add(sBody, sHead, sEyeL, sEyeR);
    this.shadowFigure.position.set(0.55, 0, -9.2);
    this.shadowFigure.visible = false;
    this.group.add(this.shadowFigure);

    // Corridor key lighting (one primary shadow-casting light for passengers!)
    this.hallLightMain = new THREE.PointLight(0xffd496, 14.5, 13.0, 1.5);
    this.hallLightMain.position.set(0, 2.85, -2.55);
    this.hallLightMain.castShadow = enableShadows;
    if (enableShadows) {
      this.hallLightMain.shadow.mapSize.set(1024, 1024);
      this.hallLightMain.shadow.bias = -0.001;
      this.hallLightMain.shadow.normalBias = 0.025;
      this.hallLightMain.shadow.camera.near = 0.5;
      this.hallLightMain.shadow.camera.far = 11;
    }
    this.group.add(this.hallLightMain);

    this.hallLightDeep = new THREE.PointLight(0xe5a45c, 6.2, 10.0, 1.7);
    this.hallLightDeep.position.set(0, 2.75, -7.8);
    this.group.add(this.hallLightDeep);
  }

  public setFloorNumber(floor: number): void {
    const base = Math.max(1, floor) * 100;
    this.plaqueMats.forEach((mat, i) => {
      mat.map?.dispose();
      mat.map = createPlaqueTexture(`${base + i + 1}`, this.aniso);
      mat.needsUpdate = true;
    });
  }

  public setPaintingShifted(shifted: boolean): void {
    if (this.paintingShifted === shifted) return;
    this.paintingShifted = shifted;
    this.paintingMat.map = shifted ? this.textures.paintingUncanny : this.textures.paintingNormal;
    this.paintingMat.needsUpdate = true;
    this.paintingMesh.parent!.rotation.z = shifted ? 0.14 : -0.055;
  }

  public setShadowFigureVisible(visible: boolean, x = 0.55, z = -8.6): void {
    this.shadowVisible = visible;
    this.shadowFigure.visible = visible;
    this.shadowFigure.position.set(x, 0, z);
  }

  public setLighting(
    mainIntensity: number,
    deepIntensity: number,
    colorHex: number
  ): void {
    this.hallLightMain.intensity = mainIntensity;
    this.hallLightMain.color.setHex(colorHex);
    this.hallLightDeep.intensity = deepIntensity;
    this.hallLightDeep.color.setHex(colorHex);

    const emissiveStrength = THREE.MathUtils.clamp(mainIntensity / 9.5, 0.05, 1.8);
    this.sconceGlassMats.forEach((mat) => {
      mat.emissive.setHex(colorHex);
      mat.emissiveIntensity = emissiveStrength;
    });
  }

  public update(time: number): void {
    if (this.shadowVisible) {
      this.shadowFigure.rotation.z = Math.sin(time * 0.9) * 0.06;
    }
  }

  public dispose(): void {
    this.plaqueMats.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
    this.disposables.forEach((d) => d.dispose());
  }
}
