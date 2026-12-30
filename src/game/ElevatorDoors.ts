import * as THREE from 'three';
import { TextureBundle } from './TextureFactory';

/**
 * Animated bi-parting Art Deco elevator doors mounted at z = -1.30.
 * Doors slide cleanly apart to reveal the hotel corridor beyond.
 */
export class ElevatorDoors {
  public readonly group = new THREE.Group();
  private readonly leftDoor = new THREE.Group();
  private readonly rightDoor = new THREE.Group();
  private openness = 0; // 0 = closed, 1 = fully open
  private targetOpenness = 0;
  private shakeTimer = 0;
  private shakeAmount = 0;

  private readonly doorWidth = 0.84;
  private readonly doorHeight = 2.26;
  private readonly closedOffset = 0.422;
  private readonly openOffset = 1.18;

  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(textures: TextureBundle) {
    this.group.position.set(0, 0, -1.30);

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0xb6b9be,
      map: textures.steelColor,
      roughnessMap: textures.steelRough,
      roughness: 0.48,
      metalness: 0.82,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc29a5b,
      map: textures.brassColor,
      roughness: 0.34,
      metalness: 0.88,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x101114,
      roughness: 0.9,
      metalness: 0.05,
    });
    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x3b3d42,
      roughness: 0.42,
      metalness: 0.85,
    });

    this.disposables.push(doorMat, brassMat, rubberMat, trackMat);

    const panelGeo = new THREE.BoxGeometry(this.doorWidth, this.doorHeight, 0.055);
    const gasketGeo = new THREE.BoxGeometry(0.022, this.doorHeight, 0.062);
    const outerTrimGeo = new THREE.BoxGeometry(this.doorWidth - 0.14, this.doorHeight - 0.24, 0.012);
    const insetBarGeo = new THREE.BoxGeometry(0.026, this.doorHeight - 0.42, 0.018);
    const chevronGeo = new THREE.BoxGeometry(0.28, 0.02, 0.018);
    const trackGeo = new THREE.BoxGeometry(2.5, 0.026, 0.12);
    this.disposables.push(panelGeo, gasketGeo, outerTrimGeo, insetBarGeo, chevronGeo, trackGeo);

    const buildLeaf = (target: THREE.Group, isLeft: boolean) => {
      const panel = new THREE.Mesh(panelGeo, doorMat);
      panel.position.set(0, this.doorHeight / 2, 0);
      panel.castShadow = true;
      panel.receiveShadow = true;
      target.add(panel);

      // Center rubber meeting gasket
      const gasket = new THREE.Mesh(gasketGeo, rubberMat);
      gasket.position.set(isLeft ? this.doorWidth / 2 : -this.doorWidth / 2, this.doorHeight / 2, 0);
      target.add(gasket);

      // Art Deco brass vertical stripes & geometric center motif (both sides visible)
      const faceZ = 0.032;
      const centerBar = new THREE.Mesh(insetBarGeo, brassMat);
      centerBar.position.set(0, this.doorHeight / 2, faceZ);
      target.add(centerBar);

      const leftBorder = new THREE.Mesh(insetBarGeo, brassMat);
      leftBorder.scale.set(0.65, 1.04, 1);
      leftBorder.position.set(-0.29, this.doorHeight / 2, faceZ);
      target.add(leftBorder);

      const rightBorder = new THREE.Mesh(insetBarGeo, brassMat);
      rightBorder.scale.set(0.65, 1.04, 1);
      rightBorder.position.set(0.29, this.doorHeight / 2, faceZ);
      target.add(rightBorder);

      // Brass diamond / chevron medallions
      for (const cy of [0.72, 1.18, 1.64]) {
        const c1 = new THREE.Mesh(chevronGeo, brassMat);
        c1.position.set(0, cy, faceZ + 0.004);
        c1.rotation.z = Math.PI / 6;
        target.add(c1);

        const c2 = new THREE.Mesh(chevronGeo, brassMat);
        c2.position.set(0, cy, faceZ + 0.004);
        c2.rotation.z = -Math.PI / 6;
        target.add(c2);
      }

      // Subtle framed relief
      const backBar = new THREE.Mesh(outerTrimGeo, brassMat);
      backBar.scale.set(1, 0.012, 1);
      backBar.position.set(0, 0.14, faceZ);
      target.add(backBar);

      const topBar = new THREE.Mesh(outerTrimGeo, brassMat);
      topBar.scale.set(1, 0.012, 1);
      topBar.position.set(0, this.doorHeight - 0.14, faceZ);
      target.add(topBar);
    };

    buildLeaf(this.leftDoor, true);
    buildLeaf(this.rightDoor, false);

    // Metallic floor sill & groove track
    const sill = new THREE.Mesh(trackGeo, trackMat);
    sill.position.set(0, 0.012, 0.02);
    sill.receiveShadow = true;
    this.group.add(sill);

    this.group.add(this.leftDoor);
    this.group.add(this.rightDoor);
    this.applyPositions(0);
  }

  public setTargetOpen(open: boolean): void {
    this.targetOpenness = open ? 1 : 0;
  }

  public setOpenImmediate(amount: number): void {
    this.openness = THREE.MathUtils.clamp(amount, 0, 1);
    this.targetOpenness = this.openness;
    this.applyPositions(0);
  }

  public triggerBang(intensity = 0.03): void {
    this.shakeTimer = 0.28;
    this.shakeAmount = intensity;
  }

  public getOpenness(): number {
    return this.openness;
  }

  public update(dt: number): void {
    const speed = this.targetOpenness > this.openness ? 2.2 : 2.9;
    this.openness = THREE.MathUtils.damp(this.openness, this.targetOpenness, speed, dt);
    if (Math.abs(this.openness - this.targetOpenness) < 0.002) {
      this.openness = this.targetOpenness;
    }

    let jolt = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      jolt = (Math.random() - 0.5) * this.shakeAmount * (this.shakeTimer / 0.28);
    }

    this.applyPositions(jolt);
  }

  private applyPositions(jolt: number): void {
    const offset = THREE.MathUtils.lerp(this.closedOffset, this.openOffset, this.openness);
    this.leftDoor.position.set(-offset + jolt * 0.4, 0, jolt);
    this.rightDoor.position.set(offset - jolt * 0.4, 0, jolt);
  }

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
