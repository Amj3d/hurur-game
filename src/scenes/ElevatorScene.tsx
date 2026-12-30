import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AudioManager } from '../game/AudioManager';
import { HotelCorridor } from '../game/Corridor';
import { ElevatorCab } from '../game/Elevator';
import { ElevatorDoors } from '../game/ElevatorDoors';
import { GameManager } from '../game/GameManager';
import { PassengerSystem } from '../game/PassengerSystem';
import { buildTextureBundle } from '../game/TextureFactory';
import { ActiveHorrorEvent, GameSettings, QualityPreset } from '../types/game';

interface ElevatorSceneProps {
  manager: GameManager;
  audio: AudioManager;
  settings: GameSettings;
  moveInputRef: React.MutableRefObject<{ x: number; y: number }>;
}

const MOOD_COLORS = {
  warm: { cab: 0xffe0b2, hall: 0xffd194, fog: 0x0b0a09 },
  stale: { cab: 0xdce3cd, hall: 0xd8c798, fog: 0x0a0b09 },
  cold: { cab: 0xc8d8e6, hall: 0x9eb2c4, fog: 0x080a0d },
  emergency: { cab: 0xffb3a6, hall: 0xd46a62, fog: 0x0b0708 },
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function resolveQuality(preset: QualityPreset, isSoftwareGl: boolean) {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
  const effective = preset === 'auto' ? (isSoftwareGl ? 'low' : isMobile ? 'medium' : 'high') : preset;
  if (effective === 'low') {
    return { pixelRatio: 1, shadows: false, antialias: false };
  }
  if (effective === 'medium') {
    return { pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5), shadows: false, antialias: true };
  }
  return { pixelRatio: Math.min(window.devicePixelRatio || 1, 2), shadows: !isSoftwareGl, antialias: !isSoftwareGl };
}

export function ElevatorScene({ manager, audio, settings, moveInputRef }: ElevatorSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    window.dispatchEvent(new Event('resize'));
  }, [settings.quality]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const q = resolveQuality(settingsRef.current.quality, isSoftwareGl);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080a);
    scene.fog = new THREE.FogExp2(0x090807, 0.088);

    const camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      40
    );
    camera.rotation.order = 'YXZ';
    camera.position.set(0, 1.62, 0.62);

    const renderer = new THREE.WebGLRenderer({
      antialias: q.antialias,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(q.pixelRatio);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Mandatory studio environment map for metallic brass & steel highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Soft cool hemisphere fill paired against warm tungsten interior lights
    const hemiLight = new THREE.HemisphereLight(0x889ab0, 0x2a1f16, 0.58);
    scene.add(hemiLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = buildTextureBundle(maxAniso);

    const elevator = new ElevatorCab(textures, maxAniso);
    const doors = new ElevatorDoors(textures);
    const corridor = new HotelCorridor(textures, maxAniso, q.shadows);
    const passengerSystem = new PassengerSystem(
      elevator.mirrorChamber,
      textures,
      maxAniso,
      q.shadows
    );

    scene.add(elevator.group);
    scene.add(doors.group);
    scene.add(corridor.group);
    scene.add(passengerSystem.corridorContainer);

    // Pre-compile shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track active scene/event state in mutable closure (zero React re-renders per frame)
    let isMoving = false;
    let activeEvent: ActiveHorrorEvent | null = null;
    let flickerTimer = 0;
    let flickerMult = 1.0;

    // First-person camera state
    let yaw = 0;
    let pitch = -0.02;
    let targetYaw = 0;
    let targetPitch = -0.02;
    let posX = 0;
    let posZ = 0.62;
    let currentFov = 62;

    // Input state
    const keys = new Set<string>();
    let dragging = false;
    let dragMoved = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    const pointerNdc = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const _lookVec = new THREE.Vector3();

    // Attach GameManager scene hooks
    manager.attachHooks({
      onFloorChanged: (floor, display, direction, glitch) => {
        elevator.displayTexture.update(display, direction, glitch);
        elevator.highlightFloorButton(floor);
        corridor.setFloorNumber(floor);
      },
      onDoorsChange: (open) => {
        doors.setTargetOpen(open);
      },
      onSpawnPassengers: (list) => {
        passengerSystem.spawn(list);
      },
      onClearPassengers: () => {
        passengerSystem.clear();
        corridor.setPaintingShifted(false);
        corridor.setShadowFigureVisible(false);
      },
      onPassengerReaction: (reaction) => {
        passengerSystem.setAllReactions(reaction);
      },
      onHorrorEvent: (evt) => {
        activeEvent = evt;
        if (!evt) {
          corridor.setPaintingShifted(false);
          corridor.setShadowFigureVisible(false);
          return;
        }
        if (evt.type === 'painting_shift') {
          corridor.setPaintingShifted(true);
        } else if (evt.type === 'corridor_silhouette') {
          corridor.setShadowFigureVisible(true, Math.random() > 0.5 ? 0.58 : -0.58, -8.5);
        } else if (evt.type === 'door_bang') {
          doors.triggerBang(0.045);
        }
      },
      onSound: (sound) => {
        audio.unlock();
        if (sound === 'bell') audio.playBell();
        else if (sound === 'doorOpen') audio.playDoorSlide(true);
        else if (sound === 'doorClose') audio.playDoorSlide(false);
        else if (sound === 'click') audio.playButtonClick();
        else if (sound === 'correct') audio.playCorrectChime();
        else if (sound === 'footsteps') audio.playFootsteps(3);
        else if (sound === 'whisper') audio.playWhisper();
        else if (sound === 'scare') audio.playJumpScare();
        else if (sound === 'wrongHuman') audio.playWrongHumanBuzz();
        else if (sound === 'anomalyReveal') audio.playAnomalyReveal();
        else if (sound === 'doorBang') audio.playDoorBang();
        else if (sound === 'flicker') audio.playFlickerTick();
      },
      onSetMoving: (moving) => {
        isMoving = moving;
        audio.setMoving(moving);
      },
      onTriggerExpressionShift: () => {
        passengerSystem.triggerExpressionShiftAll();
      },
      onTriggerMirrorGlitch: () => {
        passengerSystem.triggerMirrorGlitch();
      },
    });

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const quality = resolveQuality(settingsRef.current.quality, isSoftwareGl);
      renderer.setPixelRatio(quality.pixelRatio);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // WebGL context safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Pointer / Touch look + raycast interactions
    const canvas = renderer.domElement;

    const performRaycastClick = (clientX: number, clientY: number) => {
      const snap = manager.getSnapshot();
      if (snap.screen !== 'playing') return;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const targets = [
        ...elevator.interactables,
        ...passengerSystem.getInteractableMeshes(),
      ];
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length === 0) return;

      const tag = hits[0].object.userData.interactable as string | undefined;
      if (tag === 'allow' && snap.phase === 'inspecting') {
        manager.submitDecision('allow');
      } else if (tag === 'deny' && snap.phase === 'inspecting') {
        manager.submitDecision('deny');
      } else if (tag === 'mirror') {
        manager.toggleMirrorGlance();
      } else if (tag === 'passenger' && snap.phase === 'inspecting') {
        manager.setInspecting(!snap.inspecting);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      audio.unlock();
      if (e.button === 2) {
        const snap = manager.getSnapshot();
        if (snap.screen === 'playing' && snap.phase === 'inspecting') {
          manager.setInspecting(true);
        }
        return;
      }
      dragging = true;
      dragMoved = false;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const snap = manager.getSnapshot();
      if (snap.screen !== 'playing') return;
      if (!dragging) return;

      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;

      const sens = 0.0042 * settingsRef.current.lookSensitivity;
      const invert = settingsRef.current.invertY ? -1 : 1;

      if (snap.mirrorGlance) {
        manager.setMirrorGlance(false);
      }
      targetYaw = THREE.MathUtils.clamp(targetYaw - dx * sens, -1.65, 1.05);
      targetPitch = THREE.MathUtils.clamp(targetPitch - dy * sens * invert, -0.58, 0.58);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) {
        manager.setInspecting(false);
        return;
      }
      if (dragging && !dragMoved) {
        performRaycastClick(e.clientX, e.clientY);
      }
      dragging = false;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);

    // Keyboard controls (WASD subtle cab movement, E inspect, M mirror, F allow, Q deny, ESC pause)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && ['KeyF', 'KeyQ', 'KeyM', 'Escape', 'KeyE'].includes(e.code)) return;
      audio.unlock();
      keys.add(e.code);
      const snap = manager.getSnapshot();

      if (e.code === 'Escape') {
        if (snap.screen === 'playing' || snap.screen === 'paused') {
          manager.togglePause();
        }
        return;
      }
      if (snap.screen !== 'playing') return;

      if (e.code === 'KeyF' && snap.phase === 'inspecting') {
        manager.submitDecision('allow');
      } else if (e.code === 'KeyQ' && snap.phase === 'inspecting') {
        manager.submitDecision('deny');
      } else if (e.code === 'KeyE') {
        manager.setInspecting(!snap.inspecting);
      } else if (e.code === 'KeyM') {
        manager.toggleMirrorGlance();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Continuous render loop with software-WebGL afterDraw pacing
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Advance gameplay state machine
      manager.update(dt, now);
      const snap = manager.getSnapshot();

      // Mood & flicker lighting
      const mood = MOOD_COLORS[snap.ambientMood];
      const isOutage = activeEvent?.type === 'red_outage';
      const isFlicker = activeEvent?.type === 'flicker' || activeEvent?.type === 'expression_shift';

      if (isFlicker) {
        flickerTimer -= dt;
        if (flickerTimer <= 0) {
          flickerTimer = 0.05 + Math.random() * 0.11;
          flickerMult = Math.random() > 0.42 ? 0.18 + Math.random() * 0.32 : 1.05;
        }
      } else {
        // Rare ambient subtle lamp instability on higher days
        const randomDip = snap.day >= 2 && Math.sin(elapsed * 19.3) * Math.sin(elapsed * 7.1) > 0.96;
        flickerMult = randomDip ? 0.62 : 1.0;
      }

      if (isOutage) {
        elevator.setLighting(0.35, 0xc92a35, 4.8);
        corridor.setLighting(0.65, 0.35, 0xa11f27);
        (scene.fog as THREE.FogExp2).color.setHex(0x140608);
      } else {
        const cabBase = snap.screen === 'menu' ? 6.8 : 8.4;
        const hallBase = snap.screen === 'menu' ? 7.5 : 14.2;
        elevator.setLighting(
          cabBase * flickerMult,
          mood.cab,
          0.32 + (snap.danger / 100) * 1.45
        );
        corridor.setLighting(
          hallBase * (isFlicker ? flickerMult : 1),
          6.0 * (isFlicker ? flickerMult : 1),
          mood.hall
        );
        (scene.fog as THREE.FogExp2).color.setHex(mood.fog);
      }

      elevator.setActionLeds(snap.screen === 'playing' && snap.phase === 'inspecting');

      // Audio tension & heartbeat
      audio.setTension(snap.danger / 100, isFlicker || isOutage);
      if (snap.screen === 'playing') {
        audio.tickHeartbeat(dt, snap.danger / 100, snap.lives);
      }

      // Camera behavior: atmospheric framing in menu vs interactive first-person in gameplay
      if (snap.screen === 'menu') {
        const menuYaw = Math.sin(elapsed * 0.24) * 0.08;
        const menuPitch = -0.015 + Math.cos(elapsed * 0.19) * 0.02;
        posX = THREE.MathUtils.damp(posX, Math.sin(elapsed * 0.18) * 0.06, 2.5, dt);
        posZ = THREE.MathUtils.damp(posZ, 0.72, 2.5, dt);
        yaw = THREE.MathUtils.damp(yaw, menuYaw, 2.5, dt);
        pitch = THREE.MathUtils.damp(pitch, menuPitch, 2.5, dt);
        currentFov = THREE.MathUtils.damp(currentFov, 60, 4, dt);
      } else {
        // Quick-look mirror angle vs player free look
        if (snap.mirrorGlance) {
          targetYaw = -1.28;
          targetPitch = -0.03;
        } else {
          // Subtle arrow key turning fallback
          if (keys.has('ArrowLeft')) targetYaw = THREE.MathUtils.clamp(targetYaw + 1.5 * dt, -1.65, 1.05);
          if (keys.has('ArrowRight')) targetYaw = THREE.MathUtils.clamp(targetYaw - 1.5 * dt, -1.65, 1.05);
          if (keys.has('ArrowUp')) targetPitch = THREE.MathUtils.clamp(targetPitch + 1.2 * dt, -0.58, 0.58);
          if (keys.has('ArrowDown')) targetPitch = THREE.MathUtils.clamp(targetPitch - 1.2 * dt, -0.58, 0.58);
        }

        // Physical movement inside elevator cab (WASD or mobile touch thumbpad)
        let moveX = moveInputRef.current.x;
        let moveZ = moveInputRef.current.y;
        if (keys.has('KeyA')) moveX -= 1;
        if (keys.has('KeyD')) moveX += 1;
        if (keys.has('KeyW')) moveZ -= 1;
        if (keys.has('KeyS')) moveZ += 1;

        if (Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05) {
          const speed = 1.15;
          posX = THREE.MathUtils.clamp(posX + moveX * speed * dt, -0.78, 0.78);
          posZ = THREE.MathUtils.clamp(posZ + moveZ * speed * dt, -0.35, 0.85);
        }

        // Step closer automatically when inspecting!
        const desiredZ = snap.inspecting && !snap.mirrorGlance ? Math.min(posZ, -0.18) : posZ;
        const desiredX = snap.mirrorGlance ? 0.35 : posX;

        const targetFov = snap.inspecting ? 41 : 62;
        currentFov = THREE.MathUtils.damp(currentFov, targetFov, 7, dt);

        yaw = THREE.MathUtils.damp(yaw, targetYaw, 9.5, dt);
        pitch = THREE.MathUtils.damp(pitch, targetPitch, 9.5, dt);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredX, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredZ, 6, dt);
      }

      // Subtle living breathing bob on camera
      const breathY = 1.62 + Math.sin(elapsed * 1.15) * (snap.inspecting ? 0.005 : 0.011);
      if (snap.screen === 'menu') {
        camera.position.x = posX;
        camera.position.z = posZ;
      }
      camera.position.y = THREE.MathUtils.damp(camera.position.y, breathY, 6, dt);

      if (Math.abs(camera.fov - currentFov) > 0.05) {
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }

      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      // Avoid unused allocation warning
      _lookVec.set(0, 0, -1).applyQuaternion(camera.quaternion);

      // Update world systems
      doors.update(dt);
      elevator.update(dt, isMoving, elapsed);
      corridor.update(elapsed);

      const shifted = passengerSystem.update(dt, elapsed, snap.phase === 'inspecting');
      if (shifted) {
        manager.notifyExpressionShifted();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    // Start animation loop
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      manager.detachHooks();
      passengerSystem.dispose();
      elevator.dispose();
      doors.dispose();
      corridor.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [manager, audio, moveInputRef]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#07080a]">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      {contextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#07080a]/95 p-6 text-center">
          <h2 className="font-display text-2xl tracking-wider text-[#e6dfd3]">
            Display Context Interrupted
          </h2>
          <p className="mt-2 max-w-sm text-sm text-[#9e9688]">
            The 3D view paused while your device reclaimed graphics memory. Restoring automatically.
          </p>
        </div>
      )}
    </div>
  );
}
