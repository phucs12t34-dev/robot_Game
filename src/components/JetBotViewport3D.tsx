import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PartId,
  JETBOT_PARTS,
  DiffDriveState,
  stepDifferentialDrive,
  computeTeleopPwm,
  castSingleLidarRay,
  computeLidarHazardLocks,
  LidarRaySample,
  LIDAR_RAY_LIFETIME,
  LIDAR_HAZARD_LIFETIME,
  LIDAR_SWEEP_OMEGA,
  HorrorGameState,
  stepHorrorGame,
  triggerLidarBurstPing,
  HORROR_OBSTACLES,
  MAZE_OBSTACLES,
  MAZE_ALCOVES,
  HORROR_ARENA_HALF_EXTENT,
  HARDCORE_VISUAL_RADIUS,
  ObstacleBox,
  EnemyArchetype,
  LAB_DRIVING_OBSTACLES,
  LabObstacleSpec,
  LabCoinArenaState,
  stepLabCoinArena,
  computeScreenShakeOffsets,
  ScreenShakeSample,
  LAB_CITY_HALF_EXTENT,
  LAB_CITY_SHOP_ZONE,
  LAB_CITY_PORTAL_ZONE,
  LabCityLevelId,
  getLabLevelSpec,
  getObstaclesForLabLevel,
  WheelDustParticle,
  stepWheelDustParticles,
  HorrorFootprintStamp,
  stepHorrorFootprints,
  getAllScannableLabObjects,
  getAllScannableHorrorObjects
} from '../sim/jetbotLogic';
import {
  SANDBOX_ARENA_HALF_EXTENT,
  SANDBOX_OBSTACLES,
  createInitialSandboxBotState,
  stepSandboxDifferentialDrive
} from '../sim/sandboxPythonEngine';
import { createJetBotModel, JetBotRig } from '../three/createJetBotModel';
import { soundEngine } from '../audio/soundEngine';

export type AppMode = 'anatomy' | 'lab' | 'horror' | 'sandbox';
export type LabSubMode = 'teleop' | 'avoidance' | 'path_follow' | 'slam_lidar';

export interface SandboxControlBridge {
  leftPwm: number;
  rightPwm: number;
  botState: DiffDriveState;
  trailPoints: { x: number; z: number }[];
  isScriptRunning: boolean;
  resetSeq: number;
  clearTrailSeq: number;
  cameraView: 'follow' | 'top';
}

interface JetBotViewport3DProps {
  appMode: AppMode;
  labSubMode: LabSubMode;
  selectedPartId: PartId | null;
  isolatePartMode?: boolean;
  cameraResetSignal?: number;
  botTeleportTarget?: { x: number; z: number; heading: number; seq: number } | null;
  explodeFactor: number;
  xrayMode: boolean;
  autoRotateAnatomy: boolean;
  cameraFollowBot: boolean;
  showLidarRays3D: boolean;
  isPlaying: boolean;
  manualLeftPwm: number;
  manualRightPwm: number;
  labCoinState: LabCoinArenaState;
  horrorState: HorrorGameState;
  sandboxControlRef?: React.MutableRefObject<SandboxControlBridge>;
  onSandboxBotUpdate?: (bot: DiffDriveState, minLidarDist: number) => void;
  onSelectPart: (partId: PartId | null) => void;
  onHoverPart: (partId: PartId | null) => void;
  onBotTelemetryUpdate: (bot: DiffDriveState, minLidarDist: number) => void;
  onLabCoinStateChange: (next: LabCoinArenaState) => void;
  onHorrorStateChange: (next: HorrorGameState) => void;
  onOpenTerminalModal: (terminalId: string) => void;
  onInteractLabZone?: (zoneId: 'shop' | 'portal') => void;
}

function createLabObstacleMesh(obs: LabObstacleSpec, levelId: LabCityLevelId = 1): THREE.Group {
  const g = new THREE.Group();
  g.position.set(obs.x, 0, obs.z);

  if (levelId === 6) {
    // VIP GOLD MINE: Giant glittering solid-gold ore crystal pillars around the outer cavern perimeter
    const h = obs.height || 6.5;
    const goldOreMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      metalness: 0.94,
      roughness: 0.16
    });
    const mainSpire = new THREE.Mesh(
      new THREE.ConeGeometry(obs.radius * 0.95, h, 6),
      goldOreMat
    );
    mainSpire.position.y = h * 0.5;
    g.add(mainSpire);

    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const sub = new THREE.Mesh(
        new THREE.ConeGeometry(obs.radius * 0.55, h * 0.6, 5),
        goldOreMat
      );
      sub.position.set(Math.cos(ang) * obs.radius * 0.5, h * 0.3, Math.sin(ang) * obs.radius * 0.5);
      sub.rotation.z = (i - 1) * 0.22;
      g.add(sub);
    }
    return g;
  }

  if (obs.kind === 'building') {
    const h = obs.height || 6.5;
    const w = obs.radius * 1.48;
    const bColor =
      levelId === 3
        ? 0xd97706
        : levelId === 4
          ? 0x0284c7
          : levelId === 5
            ? 0x7f1d1d
            : obs.colorHex || 0x1e293b;

    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, w),
      new THREE.MeshStandardMaterial({
        color: bColor,
        roughness: 0.35,
        metalness: 0.65
      })
    );
    tower.position.y = h * 0.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    g.add(tower);

    // Ground-floor glass lobby entrance & canopy
    const lobbyCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(w * 1.12, 0.14, w * 1.12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
    );
    lobbyCanopy.position.y = 1.05;
    g.add(lobbyCanopy);

    // Illuminated miniature skyscraper window bands
    const winColor =
      levelId === 1
        ? 0x38bdf8
        : levelId === 2
          ? 0xfef08a
          : levelId === 3
            ? 0xfde047
            : levelId === 4
              ? 0xa5f3fc
              : 0xfb7185;
    const winMat = new THREE.MeshBasicMaterial({ color: winColor });
    const floors = Math.max(2, Math.floor(h / 1.4));
    for (let f = 1; f <= floors; f++) {
      const wy = f * 1.25;
      if (wy < h - 0.5) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.22, w * 0.82), winMat);
        band.position.y = wy;
        g.add(band);
        const bandCross = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.22, w + 0.05), winMat);
        bandCross.position.y = wy;
        g.add(bandCross);
      }
    }

    // Rooftop crown, HVAC units & aviation beacon
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 0.35, w * 0.72),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.2 })
    );
    crown.position.y = h + 0.175;
    g.add(crown);

    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.08, 1.4, 8),
      new THREE.MeshBasicMaterial({ color: winColor })
    );
    spire.position.y = h + 0.9;
    g.add(spire);
  } else if (obs.kind === 'landmark') {
    const h = obs.height || 5.0;
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(obs.radius * 0.85, obs.radius, 0.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
    );
    base.position.y = 0.3;
    g.add(base);

    const column = new THREE.Mesh(
      new THREE.ConeGeometry(obs.radius * 0.7, h, 6),
      new THREE.MeshStandardMaterial({
        color: obs.colorHex || 0x0284c7,
        emissive: obs.colorHex || 0x0284c7,
        emissiveIntensity: 0.28,
        metalness: 0.75,
        roughness: 0.25
      })
    );
    column.position.y = h * 0.5 + 0.3;
    g.add(column);

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    orb.position.y = h + 0.65;
    g.add(orb);
  } else if (obs.kind === 'barrier') {
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(obs.radius * 0.88, obs.radius * 0.92, 1.35, 24),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.35 })
    );
    drum.position.y = 0.675;
    drum.castShadow = true;
    g.add(drum);

    for (const ry of [0.38, 0.95]) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(obs.radius * 0.91, obs.radius * 0.91, 0.16, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      band.position.y = ry;
      g.add(band);
    }
  } else {
    const side = obs.radius * 1.45;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(side, 1.2, side),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 })
    );
    box.position.y = 0.6;
    box.castShadow = true;
    g.add(box);
  }

  // Floor hazard/plaza border around each city structure
  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(obs.radius - 0.08, obs.radius + 0.08, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6
    })
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.02;
  g.add(floorRing);

  return g;
}

/**
 * Helper to create a detailed 3D miniature vehicle (sedan, taxi, bus, or delivery truck)
 * parked along the city boulevards for realistic street life.
 */
function createMiniatureVehicleMesh(
  kind: 'sedan' | 'taxi' | 'bus' | 'truck',
  bodyColorHex: number
): THREE.Group {
  const vg = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColorHex,
    roughness: 0.28,
    metalness: 0.65
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const isLong = kind === 'bus' || kind === 'truck';
  const length = kind === 'bus' ? 2.5 : kind === 'truck' ? 2.2 : 1.55;
  const width = isLong ? 0.88 : 0.76;
  const chassisH = isLong ? 0.82 : 0.36;

  // Lower body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, chassisH, length), bodyMat);
  chassis.position.y = 0.16 + chassisH * 0.5;
  vg.add(chassis);

  if (kind === 'sedan' || kind === 'taxi') {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.32, length * 0.56), bodyMat);
    cabin.position.set(0, 0.16 + chassisH + 0.15, -0.05);
    vg.add(cabin);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.88, 0.24, length * 0.58),
      glassMat
    );
    windshield.position.set(0, 0.16 + chassisH + 0.14, -0.05);
    vg.add(windshield);

    if (kind === 'taxi') {
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.1, 0.14),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      taxiSign.position.set(0, 0.16 + chassisH + 0.36, -0.05);
      vg.add(taxiSign);
    }
  } else if (kind === 'bus') {
    const winStrip = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.02, 0.32, length * 0.86),
      glassMat
    );
    winStrip.position.set(0, 0.65, 0);
    vg.add(winStrip);
  } else if (kind === 'truck') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.58, 0.65), glassMat);
    cab.position.set(0, 0.48, length * 0.35);
    vg.add(cab);
  }

  // 4 Wheels
  const wheelZ = length * 0.32;
  const wheelX = width * 0.52;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), wheelMat);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(sx * wheelX, 0.16, sz * wheelZ);
      vg.add(wh);
    }
  }

  // Headlights & Taillights
  for (const sx of [-0.26, 0.26]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), headlightMat);
    hl.position.set(sx, 0.32, length * 0.5 + 0.01);
    vg.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), taillightMat);
    tl.position.set(sx, 0.32, -length * 0.5 - 0.01);
    vg.add(tl);
  }

  return vg;
}

/**
 * Builds the 3D Physical In-World Shop Pavilion at `LAB_CITY_SHOP_ZONE` (0, 13.5)
 * and the 3D Teleportation Portal Gate at `LAB_CITY_PORTAL_ZONE` (0, -13.5).
 */
function createInteractiveShopAndPortalGroup(): THREE.Group {
  const g = new THREE.Group();

  // ==========================================================================
  // 1. PHYSICAL IN-WORLD SHOP PAVILION AT (0, 0, 13.5) — Press [F] to open Shop
  // ==========================================================================
  const shopGroup = new THREE.Group();
  shopGroup.position.set(LAB_CITY_SHOP_ZONE.x, 0, LAB_CITY_SHOP_ZONE.z);

  // Glowing drive-in floor pad rings
  const shopOuterRing = new THREE.Mesh(
    new THREE.RingGeometry(LAB_CITY_SHOP_ZONE.radius - 0.22, LAB_CITY_SHOP_ZONE.radius, 48),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88
    })
  );
  shopOuterRing.rotation.x = -Math.PI / 2;
  shopOuterRing.position.y = 0.024;
  shopGroup.add(shopOuterRing);

  const shopInnerRing = new THREE.Mesh(
    new THREE.RingGeometry(LAB_CITY_SHOP_ZONE.radius - 1.1, LAB_CITY_SHOP_ZONE.radius - 0.92, 48),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78
    })
  );
  shopInnerRing.rotation.x = -Math.PI / 2;
  shopInnerRing.position.y = 0.025;
  shopGroup.add(shopInnerRing);

  const shopFloorDisc = new THREE.Mesh(
    new THREE.CircleGeometry(LAB_CITY_SHOP_ZONE.radius - 0.22, 48),
    new THREE.MeshBasicMaterial({
      color: 0x059669,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    })
  );
  shopFloorDisc.rotation.x = -Math.PI / 2;
  shopFloorDisc.position.y = 0.018;
  shopGroup.add(shopFloorDisc);

  // Storefront Kiosk Building & Overhead Drive-Thru Canopy Arch
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.2
  });
  for (const px of [-3.2, 3.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.6, 16), pillarMat);
    col.position.set(px, 1.8, 0);
    shopGroup.add(col);
  }

  // Overhead Shop Canopy Roof & Neon Signboard
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.42, 3.2),
    new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      emissive: 0x047857,
      emissiveIntensity: 0.4,
      metalness: 0.6,
      roughness: 0.3
    })
  );
  canopy.position.set(0, 3.65, 0);
  shopGroup.add(canopy);

  const neonTrim = new THREE.Mesh(
    new THREE.BoxGeometry(7.35, 0.14, 3.35),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  neonTrim.position.set(0, 3.9, 0);
  shopGroup.add(neonTrim);

  // Side Storefront Counter & Showcase Pedestals (outside center driving lane)
  for (const sx of [-3.2, 3.2]) {
    const kiosk = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.3, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
    );
    kiosk.position.set(sx, 0.65, 0);
    shopGroup.add(kiosk);

    const glassCase = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.75, 1.8),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45 })
    );
    glassCase.position.set(sx, 1.65, 0);
    shopGroup.add(glassCase);
  }

  // Giant Spinning Golden Crown & Coin Hologram on top of the Shop Roof
  const shopHolo = new THREE.Group();
  shopHolo.name = 'shopRoofHologram';
  shopHolo.position.set(0, 4.85, 0);

  const holoRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.1, 12, 32),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  shopHolo.add(holoRing);

  const holoGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshBasicMaterial({ color: 0x34d399 })
  );
  shopHolo.add(holoGem);
  shopGroup.add(shopHolo);

  g.add(shopGroup);

  // ==========================================================================
  // 2. PHYSICAL TELEPORT PORTAL GATE AT (0, 0, -13.5) — Press [F] to Select Map
  // ==========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.position.set(LAB_CITY_PORTAL_ZONE.x, 0, LAB_CITY_PORTAL_ZONE.z);

  // Glowing drive-in floor pad rings
  const portalOuterRing = new THREE.Mesh(
    new THREE.RingGeometry(LAB_CITY_PORTAL_ZONE.radius - 0.22, LAB_CITY_PORTAL_ZONE.radius, 48),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    })
  );
  portalOuterRing.rotation.x = -Math.PI / 2;
  portalOuterRing.position.y = 0.024;
  portalGroup.add(portalOuterRing);

  const portalInnerRing = new THREE.Mesh(
    new THREE.RingGeometry(LAB_CITY_PORTAL_ZONE.radius - 1.15, LAB_CITY_PORTAL_ZONE.radius - 0.95, 48),
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82
    })
  );
  portalInnerRing.rotation.x = -Math.PI / 2;
  portalInnerRing.position.y = 0.025;
  portalGroup.add(portalInnerRing);

  const portalFloorDisc = new THREE.Mesh(
    new THREE.CircleGeometry(LAB_CITY_PORTAL_ZONE.radius - 0.22, 48),
    new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    })
  );
  portalFloorDisc.rotation.x = -Math.PI / 2;
  portalFloorDisc.position.y = 0.018;
  portalGroup.add(portalFloorDisc);

  // Futuristic Stargate Archway straddling the North Boulevard
  const stargateArch = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, 0.26, 16, 48, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      metalness: 0.9,
      roughness: 0.15
    })
  );
  stargateArch.position.y = 0.2;
  portalGroup.add(stargateArch);

  const stargateNeon = new THREE.Mesh(
    new THREE.TorusGeometry(3.05, 0.09, 12, 48, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
  );
  stargateNeon.position.y = 0.2;
  portalGroup.add(stargateNeon);

  for (const px of [-3.35, 3.35]) {
    const basePedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.58, 1.2, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.25 })
    );
    basePedestal.position.set(px, 0.6, 0);
    portalGroup.add(basePedestal);
  }

  // Spinning Holographic Globe on top of the Teleport Arch
  const portalHolo = new THREE.Group();
  portalHolo.name = 'portalHologramRing';
  portalHolo.position.set(0, 4.45, 0);

  const globeWire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.68, 1),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
  );
  portalHolo.add(globeWire);

  const innerCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshBasicMaterial({ color: 0xe879f9 })
  );
  portalHolo.add(innerCore);
  portalGroup.add(portalHolo);

  g.add(portalGroup);

  return g;
}

/**
 * Builds the 76m x 76m Miniature City Road Network, Real-World Urban Furniture, Vehicles,
 * Physical Shop Pavilion, Teleport Portal Gate, and Level-Specific 3D Scenery.
 */
function createMiniatureCityThemeDecorGroup(levelId: LabCityLevelId): THREE.Group {
  const spec = getLabLevelSpec(levelId);
  const group = new THREE.Group();

  // Always include the Physical 3D Shop Pavilion (0, 13.5) and 3D Teleport Portal Gate (0, -13.5)!
  group.add(createInteractiveShopAndPortalGroup());

  // 1. Miniature City Boulevard Network (North-South & East-West 4-lane avenues + Sidewalks + Ring Roads)
  const roadMat = new THREE.MeshStandardMaterial({
    color: spec.roadColorHex,
    roughness: 0.78,
    metalness: levelId === 6 ? 0.65 : 0.15
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: levelId === 6 ? 0x78350f : 0x334155,
    roughness: 0.85,
    metalness: 0.1
  });

  const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(4.6, LAB_CITY_HALF_EXTENT * 2 - 2), roadMat);
  nsRoad.rotation.x = -Math.PI / 2;
  nsRoad.position.y = 0.008;
  group.add(nsRoad);

  const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(LAB_CITY_HALF_EXTENT * 2 - 2, 4.6), roadMat);
  ewRoad.rotation.x = -Math.PI / 2;
  ewRoad.position.y = 0.009;
  group.add(ewRoad);

  // Raised Sidewalks flanking both main avenues
  for (const offset of [-2.65, 2.65]) {
    const swNS = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, LAB_CITY_HALF_EXTENT * 2 - 4),
      sidewalkMat
    );
    swNS.rotation.x = -Math.PI / 2;
    swNS.position.set(offset, 0.006, 0);
    group.add(swNS);

    const swEW = new THREE.Mesh(
      new THREE.PlaneGeometry(LAB_CITY_HALF_EXTENT * 2 - 4, 0.65),
      sidewalkMat
    );
    swEW.rotation.x = -Math.PI / 2;
    swEW.position.set(0, 0.006, offset);
    group.add(swEW);
  }

  // Outer City Ring Boulevards (Radius 19.5m & 31m)
  for (const r of [19.5, 31.0]) {
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(r - 1.6, r + 1.6, 64), roadMat);
    ringRoad.rotation.x = -Math.PI / 2;
    ringRoad.position.y = 0.007;
    group.add(ringRoad);
  }

  // Yellow dashed boulevard lane markings
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let d = -34; d <= 34; d += 4) {
    if (Math.abs(d) < 3) continue;
    const dashNS = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.8), dashMat);
    dashNS.rotation.x = -Math.PI / 2;
    dashNS.position.set(0, 0.014, d);
    group.add(dashNS);

    const dashEW = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.18), dashMat);
    dashEW.rotation.x = -Math.PI / 2;
    dashEW.position.set(d, 0.014, 0);
    group.add(dashEW);
  }

  // Zebra Pedestrian Crosswalks at Main Intersections
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const crossDist of [-3.6, 3.6, -17.5, 17.5]) {
    for (let s = -1.8; s <= 1.8; s += 0.45) {
      const stripeNS = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 1.1), zebraMat);
      stripeNS.rotation.x = -Math.PI / 2;
      stripeNS.position.set(s, 0.015, crossDist);
      group.add(stripeNS);

      const stripeEW = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.24), zebraMat);
      stripeEW.rotation.x = -Math.PI / 2;
      stripeEW.position.set(crossDist, 0.015, s);
      group.add(stripeEW);
    }
  }

  // 2. 3-Color Traffic Lights at Central Intersection Corners
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
  const redLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const yellowLightMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const greenLightMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  for (const [tx, tz, rotY] of [
    [-3.1, -3.1, 0],
    [3.1, -3.1, -Math.PI / 2],
    [-3.1, 3.1, Math.PI / 2],
    [3.1, 3.1, Math.PI]
  ] as [number, number, number][]) {
    const tlGroup = new THREE.Group();
    tlGroup.position.set(tx, 0, tz);
    tlGroup.rotation.y = rotY;

    const vPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 10), poleMat);
    vPole.position.y = 1.7;
    tlGroup.add(vPole);

    const hArm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), poleMat);
    hArm.position.set(0.65, 3.25, 0);
    tlGroup.add(hArm);

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.68, 0.22), boxMat);
    housing.position.set(1.15, 3.05, 0);
    tlGroup.add(housing);

    const lRed = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), redLightMat);
    lRed.position.set(1.15, 3.24, 0.11);
    const lYel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), yellowLightMat);
    lYel.position.set(1.15, 3.05, 0.11);
    const lGrn = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), greenLightMat);
    lGrn.position.set(1.15, 2.86, 0.11);
    tlGroup.add(lRed, lYel, lGrn);

    group.add(tlGroup);
  }

  // 3. City Streetlamps along the main avenues
  const bulbMat = new THREE.MeshBasicMaterial({
    color: levelId === 6 ? 0xfde047 : levelId === 4 ? 0x67e8f9 : 0xfef08a
  });
  for (const pos of [-28, -21, -8, 8, 21, 28]) {
    for (const axis of ['ns', 'ew'] as const) {
      const lamp = new THREE.Group();
      const lx = axis === 'ns' ? 2.85 : pos;
      const lz = axis === 'ns' ? pos : 2.85;
      lamp.position.set(lx, 0, lz);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 8), poleMat);
      pole.position.y = 1.6;
      lamp.add(pole);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), bulbMat);
      bulb.position.y = 3.25;
      lamp.add(bulb);
      group.add(lamp);
    }
  }

  // 4. Parked 3D Miniature Cars, Taxis, Buses & Trucks along Roadside Bays (for realistic urban life!)
  if (levelId !== 6) {
    const vehiclePlacements: {
      x: number;
      z: number;
      rotY: number;
      kind: 'sedan' | 'taxi' | 'bus' | 'truck';
      color: number;
    }[] = [
      { x: -3.5, z: -6.2, rotY: 0, kind: 'taxi', color: 0xfacc15 },
      { x: 3.5, z: 6.2, rotY: Math.PI, kind: 'sedan', color: 0xef4444 },
      { x: -3.6, z: 22.0, rotY: 0, kind: 'bus', color: 0x0284c7 },
      { x: 3.6, z: -22.0, rotY: Math.PI, kind: 'truck', color: 0x22c55e },
      { x: -6.5, z: -3.5, rotY: Math.PI / 2, kind: 'sedan', color: 0x38bdf8 },
      { x: 6.5, z: 3.5, rotY: -Math.PI / 2, kind: 'taxi', color: 0xfacc15 },
      { x: -22.0, z: -3.6, rotY: Math.PI / 2, kind: 'truck', color: 0xf97316 },
      { x: 22.0, z: 3.6, rotY: -Math.PI / 2, kind: 'bus', color: 0x8b5cf6 },
      { x: -18.5, z: 10.5, rotY: 0.5, kind: 'sedan', color: 0xe11d48 },
      { x: 18.5, z: -10.5, rotY: -2.6, kind: 'sedan', color: 0x10b981 },
      { x: -10.5, z: -18.5, rotY: 1.1, kind: 'taxi', color: 0xfacc15 },
      { x: 10.5, z: 18.5, rotY: -2.0, kind: 'sedan', color: 0x6366f1 },
      { x: -29.0, z: -14.0, rotY: 0.2, kind: 'bus', color: 0x0ea5e9 },
      { x: 29.0, z: 14.0, rotY: -2.9, kind: 'truck', color: 0xeab308 }
    ];

    for (const vp of vehiclePlacements) {
      const vm = createMiniatureVehicleMesh(vp.kind, vp.color);
      vm.position.set(vp.x, 0, vp.z);
      vm.rotation.y = vp.rotY;
      group.add(vm);
    }
  }

  // 5. Real-World Bus Shelters, Park Benches, Flower Planters & Billboards
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
  for (const [bx, bz, brot] of [
    [-4.2, -9.2, Math.PI / 2],
    [4.2, -9.2, -Math.PI / 2],
    [-4.2, 9.2, Math.PI / 2],
    [4.2, 9.2, -Math.PI / 2],
    [-9.2, -4.2, 0],
    [9.2, 4.2, Math.PI]
  ] as [number, number, number][]) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = brot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.38), benchWoodMat);
    seat.position.y = 0.28;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.08), benchWoodMat);
    back.position.set(0, 0.46, -0.16);
    bench.add(seat, back);
    group.add(bench);
  }

  // 6. Lush Multi-Layered Street Trees & Residential Houses Around City Blocks
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.85 });
  const leafMat1 = new THREE.MeshStandardMaterial({
    color: levelId === 4 ? 0x38bdf8 : levelId === 3 ? 0x65a30d : 0x16a34a,
    roughness: 0.55
  });
  const leafMat2 = new THREE.MeshStandardMaterial({
    color: levelId === 4 ? 0xbae6fd : levelId === 5 ? 0xf97316 : 0x22c55e,
    roughness: 0.5
  });

  if (levelId !== 6) {
    const treeLocations: [number, number][] = [
      [-5.5, -5.0], [5.5, -5.0], [-5.5, 5.0], [5.5, 5.0],
      [-11.5, -9.5], [11.5, -9.5], [-11.5, 9.5], [11.5, 9.5],
      [-19.5, -19.5], [19.5, -19.5], [-19.5, 19.5], [19.5, 19.5],
      [-28.5, -5.5], [28.5, -5.5], [-28.5, 5.5], [28.5, 5.5],
      [-5.5, -28.5], [5.5, -28.5], [-5.5, 28.5], [5.5, 28.5],
      [-21.5, -28.5], [21.5, -28.5], [-21.5, 28.5], [21.5, 28.5],
      [-32.5, -19.5], [32.5, -19.5], [-32.5, 19.5], [32.5, 19.5]
    ];

    treeLocations.forEach(([tx, tz], idx) => {
      const tg = new THREE.Group();
      const sc = 0.85 + (idx % 3) * 0.2;
      tg.position.set(tx, 0, tz);
      tg.scale.set(sc, sc, sc);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.15, 8), trunkMat);
      trunk.position.y = 0.575;
      tg.add(trunk);

      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.65, 8), idx % 2 === 0 ? leafMat1 : leafMat2);
      c1.position.y = 1.65;
      tg.add(c1);

      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.35, 8), idx % 2 === 0 ? leafMat2 : leafMat1);
      c2.position.y = 2.45;
      tg.add(c2);

      group.add(tg);
    });

    // Cozy Suburban Houses & Storefronts along outer residential blocks
    const housePlacements: { x: number; z: number; rotY: number; wall: number; roof: number }[] = [
      { x: -13.5, z: -21.5, rotY: 0, wall: 0xfef3c7, roof: 0xdc2626 },
      { x: 13.5, z: -21.5, rotY: 0, wall: 0xe0f2fe, roof: 0x0284c7 },
      { x: -13.5, z: 21.5, rotY: Math.PI, wall: 0xffedd5, roof: 0xea580c },
      { x: 13.5, z: 21.5, rotY: Math.PI, wall: 0xf0fdf4, roof: 0x16a34a },
      { x: -21.5, z: -13.5, rotY: Math.PI / 2, wall: 0xfae8ff, roof: 0x9333ea },
      { x: 21.5, z: -13.5, rotY: -Math.PI / 2, wall: 0xfef9c3, roof: 0xb91c1c },
      { x: -21.5, z: 13.5, rotY: Math.PI / 2, wall: 0xe0e7ff, roof: 0x1d4ed8 },
      { x: 21.5, z: 13.5, rotY: -Math.PI / 2, wall: 0xffe4e6, roof: 0xe11d48 },
      { x: -32.0, z: -11.5, rotY: Math.PI / 2, wall: 0xfef3c7, roof: 0xd97706 },
      { x: 32.0, z: -11.5, rotY: -Math.PI / 2, wall: 0xf0fdf4, roof: 0x15803d },
      { x: -32.0, z: 11.5, rotY: Math.PI / 2, wall: 0xe0f2fe, roof: 0x0369a1 },
      { x: 32.0, z: 11.5, rotY: -Math.PI / 2, wall: 0xffe4e6, roof: 0xbe123c }
    ];

    const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const hp of housePlacements) {
      const hg = new THREE.Group();
      hg.position.set(hp.x, 0, hp.z);
      hg.rotation.y = hp.rotY;

      const walls = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.85, 2.2),
        new THREE.MeshStandardMaterial({ color: hp.wall, roughness: 0.65 })
      );
      walls.position.y = 0.925;
      hg.add(walls);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 1.25, 4),
        new THREE.MeshStandardMaterial({ color: hp.roof, roughness: 0.5 })
      );
      roof.position.y = 2.45;
      roof.rotation.y = Math.PI / 4;
      hg.add(roof);

      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.06), winGlowMat);
      wL.position.set(-0.65, 1.05, 1.11);
      const wR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.06), winGlowMat);
      wR.position.set(0.65, 1.05, 1.11);
      hg.add(wL, wR);

      group.add(hg);
    }
  }

  // 7. Level-Specific Signature Mega-Landmarks
  if (levelId === 2) {
    // LV 2: Cargo Harbor — Stacked shipping containers around the outer port perimeter
    const containerColors = [0xea580c, 0x0284c7, 0x16a34a, 0xdc2626, 0xeab308];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + 0.18;
      const rad = 33.5;
      const cg = new THREE.Group();
      cg.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      cg.rotation.y = ang + Math.PI / 2;

      const c1 = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.4, 1.5),
        new THREE.MeshStandardMaterial({
          color: containerColors[i % containerColors.length],
          roughness: 0.5,
          metalness: 0.4
        })
      );
      c1.position.y = 0.7;
      cg.add(c1);

      const c2 = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.4, 1.5),
        new THREE.MeshStandardMaterial({
          color: containerColors[(i + 2) % containerColors.length],
          roughness: 0.5,
          metalness: 0.4
        })
      );
      c2.position.y = 2.1;
      cg.add(c2);
      group.add(cg);
    }
  } else if (levelId === 3) {
    // LV 3: Ancient Desert Pyramids
    const pyramidMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.55,
      metalness: 0.25
    });
    const pyramidCoords: [number, number, number][] = [
      [-31, -31, 9.5],
      [31, -31, 9.5],
      [-31, 31, 9.5],
      [31, 31, 9.5]
    ];
    for (const [px, pz, pSize] of pyramidCoords) {
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(pSize * 0.7, pSize, 4), pyramidMat);
      pyr.position.set(px, pSize * 0.5, pz);
      pyr.rotation.y = Math.PI / 4;
      group.add(pyr);
    }
  } else if (levelId === 4) {
    // LV 4: Arctic Glacier City — Glowing Ice Crystal Spires
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x0891b2,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.8
    });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + 0.15;
      const rad = 33.0;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5.5 + (i % 3) * 1.5, 6), iceMat);
      spire.position.set(Math.cos(ang) * rad, 2.75, Math.sin(ang) * rad);
      group.add(spire);
    }
  } else if (levelId === 5) {
    // LV 5: Mars Colony — Fusion Bio-Domes
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0x9f1239,
      emissiveIntensity: 0.4,
      roughness: 0.25,
      metalness: 0.7
    });
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.25;
      const rad = 33.0;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        domeMat
      );
      dome.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      group.add(dome);
    }
  } else if (levelId === 6) {
    // LV 6: VIP GOLD MINE CAVERN — Shimmering Gold Crystal Clusters & Gold-Filled Minecarts
    const goldCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      metalness: 0.96,
      roughness: 0.1
    });
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const rad = 30.5;
      const cluster = new THREE.Group();
      cluster.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      const cMain = new THREE.Mesh(new THREE.ConeGeometry(1.6, 7.5, 6), goldCrystalMat);
      cMain.position.y = 3.75;
      cluster.add(cMain);
      group.add(cluster);
    }
  }

  return group;
}

function createGoldCoinMesh(isJackpotBar: boolean = false): THREE.Group {
  const g = new THREE.Group();

  const spinner = new THREE.Group();
  spinner.name = 'coinSpinner';
  spinner.position.y = isJackpotBar ? 0.56 : 0.46;

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: isJackpotBar ? 0.62 : 0.45,
    metalness: 0.94,
    roughness: 0.12
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    metalness: 0.96,
    roughness: 0.08
  });

  if (isJackpotBar) {
    // 3D Gold Bullion Bar + Floating Diamond Crown (for high-value bars & VIP Gold Mine!)
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.44), goldMat);
    spinner.add(bar);

    const topBevel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.32), rimMat);
    topBevel.position.y = 0.16;
    spinner.add(topBevel);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    diamond.position.y = 0.42;
    spinner.add(diamond);
  } else {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.075, 28), goldMat);
    disc.rotation.x = Math.PI / 2;
    spinner.add(disc);

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 12, 28), rimMat);
    spinner.add(outerRim);

    const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), rimMat);
    starCore.scale.set(1, 1, 0.55);
    spinner.add(starCore);
  }

  g.add(spinner);

  // Glowing golden halo ring on the floor
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(isJackpotBar ? 0.48 : 0.34, isJackpotBar ? 0.68 : 0.48, 28),
    new THREE.MeshBasicMaterial({
      color: isJackpotBar ? 0xfde047 : 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isJackpotBar ? 0.85 : 0.72
    })
  );
  halo.name = 'coinHalo';
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.022;
  g.add(halo);

  return g;
}

function createHorrorEnemyMesh(archetype: EnemyArchetype): THREE.Group {
  const g = new THREE.Group();

  if (archetype === 'king') {
    // THE KING: Massive slow-moving colossus that deals 50 HP damage!
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.85, 2.3, 12),
      new THREE.MeshStandardMaterial({
        color: 0x27121b,
        roughness: 0.3,
        metalness: 0.8,
        emissive: 0x4c0519,
        emissiveIntensity: 0.5
      })
    );
    body.position.y = 1.15;
    g.add(body);

    // Golden-Crimson Crown
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.45, 0.42, 8, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.8,
        metalness: 0.9,
        roughness: 0.2,
        side: THREE.DoubleSide
      })
    );
    crown.position.y = 2.45;
    g.add(crown);

    // Glowing Volcanic Core & Eyes
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff1e42 })
    );
    core.position.set(0, 1.45, 0.55);
    g.add(core);

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 32),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;
    g.add(aura);
  } else if (archetype === 'speed_demon') {
    // SPEED DEMON: Ultra-fast razor predator (faster than normal Shift, 15 HP + global alert)
    const core = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.75, 6),
      new THREE.MeshStandardMaterial({
        color: 0x3b0764,
        roughness: 0.2,
        metalness: 0.85,
        emissive: 0xc026d3,
        emissiveIntensity: 0.7
      })
    );
    core.position.y = 0.95;
    core.rotation.x = Math.PI * 0.12;
    g.add(core);

    // Swept Razor Wings
    const wingGeom = new THREE.BoxGeometry(1.45, 0.08, 0.45);
    const wingMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const wings = new THREE.Mesh(wingGeom, wingMat);
    wings.position.set(0, 1.05, -0.1);
    g.add(wings);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x00ffff })
    );
    eye.position.set(0, 1.25, 0.35);
    g.add(eye);
  } else if (archetype === 'stalker') {
    const body = new THREE.Mesh(
      new THREE.ConeGeometry(0.44, 1.65, 8),
      new THREE.MeshStandardMaterial({
        color: 0x1f1224,
        roughness: 0.4,
        metalness: 0.6,
        emissive: 0x450a0a,
        emissiveIntensity: 0.45
      })
    );
    body.position.y = 0.85;
    g.add(body);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff1e1e })
    );
    eye.position.set(0, 1.25, 0.28);
    g.add(eye);
  } else if (archetype === 'crawler') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 1),
      new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.3,
        metalness: 0.8,
        emissive: 0x7c2d12,
        emissiveIntensity: 0.55
      })
    );
    core.position.y = 0.45;
    g.add(core);

    for (let i = 0; i < 2; i++) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      eye.position.set(i === 0 ? -0.14 : 0.14, 0.52, 0.35);
      g.add(eye);
    }
  } else {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.08, 12, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.9,
        roughness: 0.2,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.6
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.95;
    g.add(ring);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    core.position.y = 0.95;
    g.add(core);
  }

  return g;
}

/**
 * Builds the Sanctuary Nature Group (Lush Trees, Blooming Flowers, and Cozy Houses)
 * that sprouts up when all 3 terminals are lit (`worldRestored === true`)!
 */
function createSanctuaryWorldGroup(): THREE.Group {
  const group = new THREE.Group();

  // 1. Cozy Houses / Cottages around the meadow
  const houseLocations: { x: number; z: number; rotY: number; wallColor: number; roofColor: number }[] = [
    { x: -12.5, z: 14.0, rotY: 0.4, wallColor: 0xfef3c7, roofColor: 0xdc2626 },
    { x: 13.5, z: 13.5, rotY: -0.5, wallColor: 0xffedd5, roofColor: 0xea580c },
    { x: -14.0, z: -6.0, rotY: 1.1, wallColor: 0xf0fdf4, roofColor: 0x0284c7 },
    { x: 14.5, z: -7.5, rotY: -1.2, wallColor: 0xfef9c3, roofColor: 0xb91c1c },
    { x: 0.0, z: -14.5, rotY: 0.0, wallColor: 0xffe4e6, roofColor: 0x9333ea },
    { x: -7.5, z: 3.5, rotY: 0.75, wallColor: 0xe0f2fe, roofColor: 0xd97706 }
  ];

  for (const h of houseLocations) {
    const hg = new THREE.Group();
    hg.position.set(h.x, 0, h.z);
    hg.rotation.y = h.rotY;

    // House walls
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.9, 2.4),
      new THREE.MeshStandardMaterial({ color: h.wallColor, roughness: 0.65 })
    );
    walls.position.y = 0.95;
    hg.add(walls);

    // Pitched Roof
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.35, 1.35, 4),
      new THREE.MeshStandardMaterial({ color: h.roofColor, roughness: 0.5 })
    );
    roof.position.y = 2.55;
    roof.rotation.y = Math.PI / 4;
    hg.add(roof);

    // Wooden Door
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.05, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
    );
    door.position.set(0, 0.52, 1.21);
    hg.add(door);

    // Warm Glowing Windows
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.08), winMat);
    winL.position.set(-0.75, 1.1, 1.21);
    const winR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.08), winMat);
    winR.position.set(0.75, 1.1, 1.21);
    hg.add(winL, winR);

    group.add(hg);
  }

  // 2. Lush 3D Trees (Trunks + Layered Green Canopies)
  const treeCoords: [number, number][] = [
    [-8.5, 16.5], [8.5, 16.5], [-19.5, 16.5], [19.5, 16.5],
    [-19.5, 2.0], [19.5, 1.0], [-5.5, 10.5], [6.5, 10.0],
    [-10.5, -1.5], [10.5, -1.5], [-4.5, -7.5], [5.5, -7.5],
    [-19.5, -12.5], [19.5, -13.5], [-9.5, -19.5], [8.5, -19.5],
    [-2.5, 16.0], [3.5, 15.5], [-15.0, 6.0], [15.0, 2.5],
    [-12.0, -13.0], [12.0, -14.0], [0.0, 7.0], [0.0, -4.0]
  ];

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.85 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });

  treeCoords.forEach(([tx, tz], idx) => {
    const tg = new THREE.Group();
    const scale = 0.85 + (idx % 4) * 0.18;
    tg.position.set(tx, 0, tz);
    tg.scale.set(scale, scale, scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.1, 8), trunkMat);
    trunk.position.y = 0.55;
    tg.add(trunk);

    const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.6, 9), idx % 2 === 0 ? leafMat1 : leafMat2);
    crown1.position.y = 1.65;
    tg.add(crown1);

    const crown2 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.35, 9), idx % 2 === 0 ? leafMat2 : leafMat1);
    crown2.position.y = 2.45;
    tg.add(crown2);

    group.add(tg);
  });

  // 3. Colorful Blooming Flowers across the meadow
  const flowerColors = [0xf43f5e, 0xfacc15, 0xc084fc, 0x38bdf8, 0xfb7185, 0xf97316];
  const stemMat = new THREE.MeshBasicMaterial({ color: 0x15803d });

  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2 * 5;
    const radius = 2.8 + ((i * 17) % 19);
    const fx = Math.cos(angle) * radius;
    const fz = Math.sin(angle) * radius;

    const fg = new THREE.Group();
    fg.position.set(fx, 0, fz);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 6), stemMat);
    stem.position.y = 0.16;
    fg.add(stem);

    const blossom = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: flowerColors[i % flowerColors.length] })
    );
    blossom.position.y = 0.35;
    blossom.scale.set(1.2, 0.65, 1.2);
    fg.add(blossom);

    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    center.position.y = 0.4;
    fg.add(center);

    group.add(fg);
  }

  return group;
}

export const JetBotViewport3D: React.FC<JetBotViewport3DProps> = (props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement>(null);

  const propsRef = useRef(props);
  propsRef.current = props;

  const labBotRef = useRef<DiffDriveState>({
    x: 0,
    z: 0,
    heading: 0,
    leftPwm: 0,
    rightPwm: 0,
    linearSpeed: 0,
    angularSpeed: 0,
    leftWheelAngle: 0,
    rightWheelAngle: 0,
    distanceTraveled: 0,
    batteryPct: 100
  });

  const sandboxBotRef = useRef<DiffDriveState>(createInitialSandboxBotState());
  const prevSandboxResetSeqRef = useRef<number>(0);
  const prevSandboxClearTrailSeqRef = useRef<number>(0);
  const prevSandboxCamViewRef = useRef<'follow' | 'top'>('follow');

  const prevSelectedPartRef = useRef<PartId | null>(props.selectedPartId);
  const prevAppModeRef = useRef<AppMode | null>(null);
  const prevIsolateRef = useRef<boolean>(Boolean(props.isolatePartMode));
  const prevCameraResetRef = useRef<number>(props.cameraResetSignal ?? 0);
  const prevTeleportSeqRef = useRef<number>(props.botTeleportTarget?.seq ?? 0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. WebGLRenderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);

    const glCtx = renderer.getContext();
    const debugInfo = glCtx.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo
      ? String(glCtx.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 2. Scene, Studio Environment Reflections & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a0f);
    scene.fog = new THREE.FogExp2(0x070a0f, 0.025);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const studioEnvTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = studioEnvTex;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.08, 140);
    camera.position.set(1.9, 1.45, 2.25);

    // 3. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.minDistance = 0.55;
    controls.maxDistance = 24.0;
    controls.target.set(0, 0.35, 0);

    // Helper that snaps camera & OrbitControls target immediately and flushes any residual spherical damping
    const snapCameraAndTarget = (
      posX: number,
      posY: number,
      posZ: number,
      tarX: number,
      tarY: number,
      tarZ: number
    ) => {
      const wasDamping = controls.enableDamping;
      controls.enableDamping = false;
      camera.position.set(posX, posY, posZ);
      controls.target.set(tarX, tarY, tarZ);
      camera.lookAt(tarX, tarY, tarZ);
      controls.update();
      controls.enableDamping = wasDamping;
    };

    // 4. Studio & Ambient Lighting (Warm Key + Cool Fill + Emerald Rim + Front Specular Fill)
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.55);
    keyLight.position.set(5, 9, 6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x76b900, 1.35);
    rimLight.position.set(-6, 5, -6);
    scene.add(rimLight);

    const frontFillLight = new THREE.DirectionalLight(0xbae6fd, 1.15);
    frontFillLight.position.set(0, 3.5, 7.5);
    scene.add(frontFillLight);

    // Ultra-short proximity light on the JetBot for Hardcore mode so you can ONLY see objects right next to you!
    const hardcoreProximityLight = new THREE.PointLight(0x94a3b8, 0, HARDCORE_VISUAL_RADIUS);
    hardcoreProximityLight.position.set(0, 1.2, 0);
    scene.add(hardcoreProximityLight);

    // 5. Expanded Miniature City Floor & Grid (110m x 110m)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b101b,
      roughness: 0.72,
      metalness: 0.18
    });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(80, 80, 0x334155, 0x162032);
    gridHelper.position.y = 0.004;
    scene.add(gridHelper);

    // High-resolution Studio Turntable Inspection Pedestal Ring for Anatomy Mode
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const pedestalCanvas = document.createElement('canvas');
    pedestalCanvas.width = 1024;
    pedestalCanvas.height = 1024;
    const pCtx = pedestalCanvas.getContext('2d')!;
    const pGrad = pCtx.createRadialGradient(512, 512, 40, 512, 512, 500);
    pGrad.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
    pGrad.addColorStop(0.75, 'rgba(11, 17, 30, 0.72)');
    pGrad.addColorStop(0.96, 'rgba(118, 185, 0, 0.18)');
    pGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pCtx.fillStyle = pGrad;
    pCtx.fillRect(0, 0, 1024, 1024);

    // Concentric precision calibration rings & 72 azimuth ticks
    for (const r of [160, 280, 390, 472]) {
      pCtx.strokeStyle = r === 472 ? 'rgba(118, 185, 0, 0.65)' : 'rgba(56, 189, 248, 0.22)';
      pCtx.lineWidth = r === 472 ? 4 : 2;
      pCtx.beginPath();
      pCtx.arc(512, 512, r, 0, Math.PI * 2);
      pCtx.stroke();
    }
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      pCtx.strokeStyle = isMajor ? 'rgba(163, 230, 53, 0.75)' : 'rgba(148, 163, 184, 0.28)';
      pCtx.lineWidth = isMajor ? 3 : 1.5;
      const rIn = isMajor ? 442 : 456;
      pCtx.beginPath();
      pCtx.moveTo(512 + Math.cos(rad) * rIn, 512 + Math.sin(rad) * rIn);
      pCtx.lineTo(512 + Math.cos(rad) * 470, 512 + Math.sin(rad) * 470);
      pCtx.stroke();
    }
    const pedestalTex = new THREE.CanvasTexture(pedestalCanvas);
    pedestalTex.colorSpace = THREE.SRGBColorSpace;
    pedestalTex.anisotropy = Math.max(8, maxAniso);
    const anatomyPedestalMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({
        map: pedestalTex,
        transparent: true,
        depthWrite: false
      })
    );
    anatomyPedestalMesh.rotation.x = -Math.PI / 2;
    anatomyPedestalMesh.position.y = 0.006;
    scene.add(anatomyPedestalMesh);

    // High-resolution 512x512 soft radial contact shadow under the JetBot
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 512;
    shadowCanvas.height = 512;
    const sCtx = shadowCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(256, 256, 28, 256, 256, 240);
    grad.addColorStop(0, 'rgba(0,0,0,0.82)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.38)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 512, 512);
    const contactShadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false
      })
    );
    contactShadowMesh.rotation.x = -Math.PI / 2;
    contactShadowMesh.position.y = 0.009;

    // 6. Build the JetBot Nano 3D Rig
    const jetbotRig: JetBotRig = createJetBotModel(maxAniso);
    jetbotRig.root.add(contactShadowMesh);
    scene.add(jetbotRig.root);

    // Subtle glowing selection halo ring under/around the selected component in Anatomy mode
    const partFocusRingMat = new THREE.MeshBasicMaterial({
      color: 0x76b900,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const partFocusRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.58, 48),
      partFocusRingMat
    );
    partFocusRingMesh.rotation.x = -Math.PI / 2;
    scene.add(partFocusRingMesh);

    // ========================================================================
    // 6B. ROTATING RADAR-STYLE 3D RPLIDAR LASER RAYS (144 HD Rays, fog: false!)
    // ========================================================================
    const NUM_LIDAR_RAYS = 144;
    const lidarRayPositions = new Float32Array(NUM_LIDAR_RAYS * 4 * 3);
    const lidarRayColors = new Float32Array(NUM_LIDAR_RAYS * 4 * 3);
    const lidarRayGeom = new THREE.BufferGeometry();
    lidarRayGeom.setAttribute('position', new THREE.BufferAttribute(lidarRayPositions, 3));
    lidarRayGeom.setAttribute('color', new THREE.BufferAttribute(lidarRayColors, 3));

    const lidarRayMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const lidarRayLines = new THREE.LineSegments(lidarRayGeom, lidarRayMat);
    lidarRayLines.frustumCulled = false;
    scene.add(lidarRayLines);

    const lidarHitPositions = new Float32Array(NUM_LIDAR_RAYS * 3);
    const lidarHitColors = new Float32Array(NUM_LIDAR_RAYS * 3);
    const lidarHitGeom = new THREE.BufferGeometry();
    lidarHitGeom.setAttribute('position', new THREE.BufferAttribute(lidarHitPositions, 3));
    lidarHitGeom.setAttribute('color', new THREE.BufferAttribute(lidarHitColors, 3));

    const lidarHitMat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const lidarHitPoints = new THREE.Points(lidarHitGeom, lidarHitMat);
    lidarHitPoints.frustumCulled = false;
    scene.add(lidarHitPoints);

    const persistedRays: LidarRaySample[] = Array.from({ length: NUM_LIDAR_RAYS }, (_, i) => ({
      angleLocal: (i / NUM_LIDAR_RAYS) * Math.PI * 2,
      angleWorld: (i / NUM_LIDAR_RAYS) * Math.PI * 2,
      distance: 10,
      hitX: 0,
      hitZ: 0,
      hitType: 'none',
      age: 99
    }));
    let currentSweepAngleLocal = 0;

    const scannedEnemyPings: Record<
      string,
      { x: number; z: number; age: number; state: string; archetype: EnemyArchetype; everScanned?: boolean }
    > = {};
    const scannedTrapPings: Record<
      string,
      { x: number; z: number; age: number; kind: string; everScanned?: boolean }
    > = {};
    const scannedItemPings: Record<string, { x: number; z: number; age: number; kind: string }> = {};
    const scannedObstaclePings: Record<string, number> = {};

    // ========================================================================
    // 7. LAB DRIVING MODE ENVIRONMENT: 76x76m MINIATURE CITY, 5 LEVELS & VIP GOLD MINE
    // ========================================================================
    const labEnvGroup = new THREE.Group();
    scene.add(labEnvGroup);

    // City Boundary Perimeter Frame (38m half-extent -> ~53.7m diagonal radius)
    const arenaBorderGeom = new THREE.RingGeometry(53.4, 53.9, 4);
    arenaBorderGeom.rotateZ(Math.PI / 4);
    const arenaBorderMesh = new THREE.Mesh(
      arenaBorderGeom,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45
      })
    );
    arenaBorderMesh.rotation.x = -Math.PI / 2;
    arenaBorderMesh.position.y = 0.015;
    labEnvGroup.add(arenaBorderMesh);

    const trackPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      trackPoints.push(new THREE.Vector3(Math.cos(t) * 18.5, 0.02, Math.sin(t) * 14.5));
    }
    const trackCurve = new THREE.CatmullRomCurve3(trackPoints, true);
    const trackGeom = new THREE.TubeGeometry(trackCurve, 120, 0.16, 8, true);
    const trackMesh = new THREE.Mesh(
      trackGeom,
      new THREE.MeshBasicMaterial({ color: 0x76b900 })
    );
    trackMesh.scale.set(1, 0.15, 1);
    labEnvGroup.add(trackMesh);

    // Dynamic Miniature City Level Scenery & Obstacles Group
    const labObstaclesGroup = new THREE.Group();
    labEnvGroup.add(labObstaclesGroup);
    let builtLabLevelId: LabCityLevelId = 0 as unknown as LabCityLevelId;

    const rebuildLabCityLevelScenery = (levelId: LabCityLevelId) => {
      builtLabLevelId = levelId;
      while (labObstaclesGroup.children.length > 0) {
        labObstaclesGroup.remove(labObstaclesGroup.children[0]);
      }
      labObstaclesGroup.add(createMiniatureCityThemeDecorGroup(levelId));
      const levelObstacles = getObstaclesForLabLevel(levelId);
      for (const obs of levelObstacles) {
        labObstaclesGroup.add(createLabObstacleMesh(obs, levelId));
      }
    };
    rebuildLabCityLevelScenery(propsRef.current.labCoinState.levelId || 1);

    // Spinning 3D Gold Coins & Bullion Bars Group
    const labCoinsGroup = new THREE.Group();
    labEnvGroup.add(labCoinsGroup);
    const labCoinMeshesMap: Record<string, THREE.Group> = {};

    // Golden Pickup Burst VFX Group (Expanding golden shockwaves + floating star particles)
    const labCoinBurstsGroup = new THREE.Group();
    labEnvGroup.add(labCoinBurstsGroup);
    const labCoinBurstMeshesMap: Record<
      string,
      { group: THREE.Group; ringMat: THREE.MeshBasicMaterial; sparks: THREE.Mesh[] }
    > = {};

    const syncLabCoinsAndBursts = (coinState: LabCoinArenaState, dt: number, elapsedSec: number) => {
      // Sync spinning Gold Coins & Bullion Bars
      const activeIds = new Set<string>();
      coinState.coins.forEach((coin, idx) => {
        activeIds.add(coin.id);
        if (!labCoinMeshesMap[coin.id]) {
          const cm = createGoldCoinMesh(Boolean(coin.isJackpotBar));
          labCoinsGroup.add(cm);
          labCoinMeshesMap[coin.id] = cm;
        }
        const cm = labCoinMeshesMap[coin.id];
        cm.visible = !coin.collected;
        if (!coin.collected) {
          cm.position.set(coin.x, 0, coin.z);
          const spinner = cm.getObjectByName('coinSpinner');
          if (spinner) {
            spinner.rotation.y += dt * 3.2;
            spinner.position.y = 0.46 + Math.sin(elapsedSec * 4.0 + idx * 0.7) * 0.08;
          }
          const halo = cm.getObjectByName('coinHalo') as THREE.Mesh | undefined;
          if (halo) {
            const s = 1 + Math.sin(elapsedSec * 5.0 + idx) * 0.12;
            halo.scale.set(s, s, 1);
          }
        }
      });

      Object.keys(labCoinMeshesMap).forEach((id) => {
        if (!activeIds.has(id)) {
          labCoinMeshesMap[id].visible = false;
        }
      });

      // Sync Golden Pickup Burst Effects
      const activeBurstIds = new Set<string>();
      for (const b of coinState.bursts) {
        activeBurstIds.add(b.id);
        if (!labCoinBurstMeshesMap[b.id]) {
          const bg = new THREE.Group();
          bg.position.set(b.x, 0, b.z);

          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xfef08a,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.95,
            depthWrite: false
          });
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.52, 32), ringMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.05;
          bg.add(ring);

          const sparks: THREE.Mesh[] = [];
          for (let s = 0; s < 8; s++) {
            const sp = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.09, 0),
              new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? 0xfacc15 : 0xffffff })
            );
            bg.add(sp);
            sparks.push(sp);
          }

          labCoinBurstsGroup.add(bg);
          labCoinBurstMeshesMap[b.id] = { group: bg, ringMat, sparks };
        }

        const bm = labCoinBurstMeshesMap[b.id];
        bm.group.visible = true;
        const progress = Math.min(1, b.age / b.maxAge);
        const ringScale = 1 + progress * 3.8;
        bm.group.children[0].scale.set(ringScale, ringScale, 1);
        bm.ringMat.opacity = Math.max(0, (1 - progress) * 0.95);

        bm.sparks.forEach((sp, sIdx) => {
          const ang = (sIdx / bm.sparks.length) * Math.PI * 2 + progress * 2.0;
          const rad = 0.25 + progress * 1.35;
          sp.position.set(
            Math.cos(ang) * rad,
            0.35 + progress * 1.45,
            Math.sin(ang) * rad
          );
          const sc = Math.max(0.01, 1 - progress);
          sp.scale.set(sc, sc, sc);
          sp.rotation.y += dt * 8;
        });
      }

      Object.keys(labCoinBurstMeshesMap).forEach((id) => {
        if (!activeBurstIds.has(id)) {
          labCoinBurstMeshesMap[id].group.visible = false;
        }
      });
    };

    labEnvGroup.visible = false;

    // 7B. 3D Wheel Dust & Tire Skid Puff Particle Pool (Active in Lab & Horror modes when moving)
    const wheelDustGroup = new THREE.Group();
    scene.add(wheelDustGroup);

    const MAX_WHEEL_DUST_POOL = 64;
    const sharedDustCloudGeom = new THREE.DodecahedronGeometry(1.0, 1);
    const sharedDustSubGeom = new THREE.IcosahedronGeometry(0.68, 0);
    const wheelDustPool: {
      group: THREE.Group;
      mat: THREE.MeshLambertMaterial;
    }[] = [];

    for (let i = 0; i < MAX_WHEEL_DUST_POOL; i++) {
      const puffGroup = new THREE.Group();
      puffGroup.visible = false;
      const mat = new THREE.MeshLambertMaterial({
        color: 0xcbd5e1,
        emissive: 0x334155,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });

      const coreCloud = new THREE.Mesh(sharedDustCloudGeom, mat);
      coreCloud.scale.set(1.15, 0.72, 1.15);
      puffGroup.add(coreCloud);

      const leftLobe = new THREE.Mesh(sharedDustSubGeom, mat);
      leftLobe.position.set(-0.55, -0.1, 0.25);
      puffGroup.add(leftLobe);

      const rightLobe = new THREE.Mesh(sharedDustSubGeom, mat);
      rightLobe.position.set(0.55, 0.12, -0.25);
      puffGroup.add(rightLobe);

      wheelDustGroup.add(puffGroup);
      wheelDustPool.push({ group: puffGroup, mat });
    }

    // Continuous Ground Contact Dust Rings under Left & Right Drive Tires
    const tireContactDustRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; side: number }[] = [];
    for (const side of [-1, 1]) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.34, 20), rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set(side * 0.71, 0.025, -0.14);
      jetbotRig.root.add(rMesh);
      tireContactDustRings.push({ mesh: rMesh, mat: rMat, side });
    }

    let wheelDustParticles: WheelDustParticle[] = [];
    let wheelDustSpawnAccum = 0;
    let wheelDustSeq = 0;

    const updateAndSyncWheelDust = (
      bot: DiffDriveState,
      dt: number,
      mode: AppMode,
      levelId: LabCityLevelId,
      worldRestored: boolean,
      boostActive: boolean
    ) => {
      const stepRes = stepWheelDustParticles(wheelDustParticles, bot, dt, {
        appMode: mode,
        labLevelId: levelId,
        worldRestored,
        boostActive,
        spawnAccum: wheelDustSpawnAccum,
        seq: wheelDustSeq,
        maxParticles: MAX_WHEEL_DUST_POOL
      });
      wheelDustParticles = stepRes.particles;
      wheelDustSpawnAccum = stepRes.nextSpawnAccum;
      wheelDustSeq = stepRes.nextSeq;

      container.setAttribute('data-wheel-dust-count', String(wheelDustParticles.length));

      const motionMag = Math.abs(bot.linearSpeed) + Math.abs(bot.angularSpeed) * 0.42;
      const ringAlpha = mode === 'anatomy' ? 0 : Math.min(0.55, Math.max(0, (motionMag - 0.12) * 0.28));
      const moveSign = bot.linearSpeed >= -0.05 ? 1 : -1;

      for (const tr of tireContactDustRings) {
        tr.mesh.visible = ringAlpha > 0.01;
        tr.mat.opacity = ringAlpha;
        tr.mesh.position.z = -moveSign * 0.16;
        tr.mesh.rotation.z += dt * (tr.side * 5.5);
        const s = 0.85 + Math.min(0.65, motionMag * 0.22);
        tr.mesh.scale.set(s, s, 1);
      }

      for (let i = 0; i < MAX_WHEEL_DUST_POOL; i++) {
        const slot = wheelDustPool[i];
        const pt = wheelDustParticles[i];
        if (!pt || mode === 'anatomy') {
          slot.group.visible = false;
          continue;
        }
        slot.group.visible = true;
        slot.group.position.set(pt.x, pt.y, pt.z);
        slot.group.scale.set(pt.scale, pt.scale * 0.78, pt.scale);
        slot.group.rotation.y += pt.rotationSpeed * dt;
        slot.group.rotation.z += pt.rotationSpeed * 0.5 * dt;
        slot.mat.color.setHex(pt.colorHex);
        slot.mat.emissive.setHex(pt.colorHex);
        slot.mat.opacity = pt.opacity;
      }

      if (mode !== 'anatomy' && motionMag >= 0.22) {
        soundEngine.playWheelMovementPulse(bot.linearSpeed, bot.angularSpeed);
      }
    };

    // ========================================================================
    // 7F. TEMPORARY FADING GROUND FOOTPRINTS / TREAD-PRINTS IN HORROR MODE
    // ========================================================================
    const MAX_HORROR_FOOTPRINTS_POOL = 96;
    const horrorFootprintsGroup = new THREE.Group();
    horrorFootprintsGroup.name = 'horrorFootprintsGroup';
    scene.add(horrorFootprintsGroup);

    // Build a procedural crisp tread-footprint canvas texture (sole bars + heel lug)
    const fpCanvas = document.createElement('canvas');
    fpCanvas.width = 128;
    fpCanvas.height = 256;
    const fpCtx = fpCanvas.getContext('2d')!;
    fpCtx.clearRect(0, 0, 128, 256);

    // Outer soft glow border
    const fpGrad = fpCtx.createRadialGradient(64, 128, 12, 64, 128, 115);
    fpGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    fpGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.65)');
    fpGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    fpCtx.fillStyle = fpGrad;
    fpCtx.beginPath();
    fpCtx.roundRect(18, 16, 92, 224, 28);
    fpCtx.fill();

    // Carve dark tread grooves so it looks like a distinct robotic tire/boot footprint
    fpCtx.globalCompositeOperation = 'destination-out';
    fpCtx.fillStyle = 'rgba(0, 0, 0, 0.82)';
    for (let y = 44; y <= 204; y += 32) {
      fpCtx.fillRect(14, y, 100, 10);
    }
    fpCtx.fillRect(58, 24, 12, 208);
    fpCtx.globalCompositeOperation = 'source-over';

    const footprintDecalTex = new THREE.CanvasTexture(fpCanvas);
    footprintDecalTex.colorSpace = THREE.SRGBColorSpace;
    footprintDecalTex.anisotropy = Math.max(4, maxAniso);

    const fpPadGeom = new THREE.PlaneGeometry(0.34, 0.54);
    const fpChevronGeom = new THREE.RingGeometry(0.13, 0.2, 3);

    const horrorFootprintPool: {
      group: THREE.Group;
      leftMesh: THREE.Mesh;
      rightMesh: THREE.Mesh;
      chevronMesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
    }[] = [];

    for (let i = 0; i < MAX_HORROR_FOOTPRINTS_POOL; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: footprintDecalTex,
        color: 0x22d3ee,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false
      });

      const grp = new THREE.Group();
      grp.visible = false;

      const leftMesh = new THREE.Mesh(fpPadGeom, mat);
      leftMesh.rotation.x = -Math.PI / 2;
      leftMesh.position.set(-0.52, 0.018, 0);

      const rightMesh = new THREE.Mesh(fpPadGeom, mat);
      rightMesh.rotation.x = -Math.PI / 2;
      rightMesh.position.set(0.52, 0.018, 0);

      const chevronMesh = new THREE.Mesh(fpChevronGeom, mat);
      chevronMesh.rotation.x = -Math.PI / 2;
      chevronMesh.rotation.z = -Math.PI / 6;
      chevronMesh.position.set(0, 0.019, 0);

      grp.add(leftMesh, rightMesh, chevronMesh);
      horrorFootprintsGroup.add(grp);
      horrorFootprintPool.push({ group: grp, leftMesh, rightMesh, chevronMesh, mat });
    }

    let horrorFootprints: HorrorFootprintStamp[] = [];
    let horrorFootprintSeq = 0;
    let lastFootprintX: number | null = null;
    let lastFootprintZ: number | null = null;
    let lastFootprintHeading: number | null = null;

    const updateAndSyncHorrorFootprints = (
      bot: DiffDriveState,
      dt: number,
      mode: AppMode,
      worldRestored: boolean,
      boostActive: boolean
    ) => {
      const fpRes = stepHorrorFootprints(horrorFootprints, bot, dt, {
        appMode: mode,
        worldRestored,
        boostActive,
        seq: horrorFootprintSeq,
        lastStampX: lastFootprintX,
        lastStampZ: lastFootprintZ,
        lastStampHeading: lastFootprintHeading,
        maxFootprints: MAX_HORROR_FOOTPRINTS_POOL
      });

      horrorFootprints = fpRes.footprints;
      horrorFootprintSeq = fpRes.nextSeq;
      lastFootprintX = fpRes.lastStampX;
      lastFootprintZ = fpRes.lastStampZ;
      lastFootprintHeading = fpRes.lastStampHeading;

      container.setAttribute('data-horror-footprint-count', String(horrorFootprints.length));

      for (let i = 0; i < MAX_HORROR_FOOTPRINTS_POOL; i++) {
        const slot = horrorFootprintPool[i];
        const fp = horrorFootprints[i];
        if (!fp || mode !== 'horror') {
          slot.group.visible = false;
          continue;
        }
        slot.group.visible = true;
        slot.group.position.set(fp.x, 0, fp.z);
        slot.group.rotation.y = fp.heading;
        slot.group.scale.set(fp.scale, 1, fp.scale);

        // Alternate left/right stride lead offset for natural stepping rhythm
        const leadZ = fp.stepPhase === 'left' ? 0.08 : -0.08;
        slot.leftMesh.position.set(-0.54, 0.018, leadZ);
        slot.rightMesh.position.set(0.54, 0.018, -leadZ);

        slot.mat.color.setHex(fp.colorHex);
        slot.mat.opacity = fp.opacity;
      }
    };

    // 8. Horror & Maze Mode Environment Group
    const horrorEnvGroup = new THREE.Group();
    scene.add(horrorEnvGroup);

    // 8A. Standard Horror Pillars Subgroup
    const normalPillarsGroup = new THREE.Group();
    horrorEnvGroup.add(normalPillarsGroup);
    const pillarMeshes: { mesh: THREE.Object3D; x: number; z: number }[] = [];

    const horrorPillarMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.4
    });
    const pillarStripeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    for (const pil of HORROR_OBSTACLES) {
      const pg = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(pil.radius, pil.radius, 3.6, 20),
        horrorPillarMat
      );
      cyl.position.y = 1.8;
      pg.add(cyl);

      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(pil.radius + 0.02, pil.radius + 0.02, 0.14, 20),
        pillarStripeMat
      );
      stripe.position.y = 1.05;
      pg.add(stripe);

      pg.position.set(pil.x, 0, pil.z);
      normalPillarsGroup.add(pg);
      pillarMeshes.push({ mesh: pg, x: pil.x, z: pil.z });
    }

    // 8B. Maze Corridor Walls & Stealth Alcoves Subgroup
    const mazeWallsGroup = new THREE.Group();
    horrorEnvGroup.add(mazeWallsGroup);
    const mazeWallMeshes: { mesh: THREE.Object3D; x: number; z: number }[] = [];

    const mazeWallMat = new THREE.MeshStandardMaterial({
      color: 0x172033,
      roughness: 0.65,
      metalness: 0.45
    });
    const mazeNeonTrimMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 });

    for (const mw of MAZE_OBSTACLES) {
      const wg = new THREE.Group();
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(mw.radius, mw.radius, 3.4, 16),
        mazeWallMat
      );
      col.position.y = 1.7;
      wg.add(col);

      const trim = new THREE.Mesh(
        new THREE.CylinderGeometry(mw.radius + 0.015, mw.radius + 0.015, 0.1, 16),
        mazeNeonTrimMat
      );
      trim.position.y = 0.85;
      wg.add(trim);

      wg.position.set(mw.x, 0, mw.z);
      mazeWallsGroup.add(wg);
      mazeWallMeshes.push({ mesh: wg, x: mw.x, z: mw.z });
    }

    // Stealth Hiding Alcoves (`Hốc Trốn An Toàn`) along straight corridors in Maze Mode
    const alcovesGroup = new THREE.Group();
    horrorEnvGroup.add(alcovesGroup);
    for (const alc of MAZE_ALCOVES) {
      const ag = new THREE.Group();
      ag.position.set(alc.x, 0, alc.z);

      const padRing = new THREE.Mesh(
        new THREE.RingGeometry(alc.radius - 0.14, alc.radius, 32),
        new THREE.MeshBasicMaterial({
          color: 0x06b6d4,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75
        })
      );
      padRing.rotation.x = -Math.PI / 2;
      padRing.position.y = 0.025;
      ag.add(padRing);

      const shelterDome = new THREE.Mesh(
        new THREE.CylinderGeometry(alc.radius, alc.radius, 1.35, 24, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x06b6d4,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.14,
          depthWrite: false
        })
      );
      shelterDome.position.y = 0.675;
      ag.add(shelterDome);

      alcovesGroup.add(ag);
    }

    // 8C. Security Terminals + Safe-Zone Barrier Rings
    const terminalMeshes: Record<
      string,
      {
        group: THREE.Group;
        beacon: THREE.PointLight;
        screenMat: THREE.MeshStandardMaterial;
        ringMat: THREE.MeshBasicMaterial;
        domeMat: THREE.MeshBasicMaterial;
      }
    > = {};

    const initialTerminals = propsRef.current.horrorState.terminals;
    for (const term of initialTerminals) {
      const tg = new THREE.Group();
      tg.position.set(term.x, 0, term.z);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.55, 0.75),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 })
      );
      base.position.y = 0.775;
      tg.add(base);

      const screenMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.9
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.48), screenMat);
      screen.position.set(0, 1.18, 0.39);
      tg.add(screen);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
      });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(term.safeRadius - 0.12, term.safeRadius, 48),
        ringMat
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      tg.add(ring);

      const domeMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.09,
        depthWrite: false
      });
      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(term.safeRadius, term.safeRadius, 1.6, 36, 1, true),
        domeMat
      );
      dome.position.y = 0.8;
      tg.add(dome);

      const beacon = new THREE.PointLight(0xf59e0b, 2.2, 6.5);
      beacon.position.set(0, 2.1, 0);
      tg.add(beacon);

      horrorEnvGroup.add(tg);
      terminalMeshes[term.id] = { group: tg, beacon, screenMat, ringMat, domeMat };
    }

    // Extraction Portal
    const extractionGroup = new THREE.Group();
    const extPt = propsRef.current.horrorState.extractionPoint;
    extractionGroup.position.set(extPt.x, 0, extPt.z);

    const archFrame = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.14, 12, 36, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 })
    );
    archFrame.position.y = 1.7;
    extractionGroup.add(archFrame);

    const exitPortalMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    });
    const exitPadRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.2, 36), exitPortalMat);
    exitPadRing.rotation.x = -Math.PI / 2;
    exitPadRing.position.y = 0.03;
    extractionGroup.add(exitPadRing);
    horrorEnvGroup.add(extractionGroup);

    // Dynamic Traps, Power-up Shards, and Enemies Groups
    const trapMeshesGroup = new THREE.Group();
    horrorEnvGroup.add(trapMeshesGroup);
    const trapMeshesMap: Record<string, THREE.Group> = {};

    const itemMeshesGroup = new THREE.Group();
    horrorEnvGroup.add(itemMeshesGroup);
    const itemMeshesMap: Record<string, THREE.Group> = {};

    const enemyMeshesGroup = new THREE.Group();
    horrorEnvGroup.add(enemyMeshesGroup);
    const enemyMeshesMap: Record<string, THREE.Group> = {};

    // 8D. Sanctuary Blooming Nature Group (Trees, Flowers & Cozy Houses when all 3 terminals are lit!)
    const sanctuaryGroup = createSanctuaryWorldGroup();
    sanctuaryGroup.visible = false;
    sanctuaryGroup.scale.set(0.01, 0.01, 0.01);
    scene.add(sanctuaryGroup);

    // 8E. PYTHON CODE SANDBOX CALIBRATION ARENA (24x24m + 8 Scannable Calibration Objects + Live 3D Trail)
    const sandboxEnvGroup = new THREE.Group();
    sandboxEnvGroup.visible = false;
    scene.add(sandboxEnvGroup);

    // Arena Perimeter Walls (subtle translucent tech border)
    const sbExtent = SANDBOX_ARENA_HALF_EXTENT;
    const sbBorderPts = [
      new THREE.Vector3(-sbExtent, 0.04, -sbExtent),
      new THREE.Vector3(sbExtent, 0.04, -sbExtent),
      new THREE.Vector3(sbExtent, 0.04, sbExtent),
      new THREE.Vector3(-sbExtent, 0.04, sbExtent),
      new THREE.Vector3(-sbExtent, 0.04, -sbExtent)
    ];
    const sbBorderLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(sbBorderPts),
      new THREE.LineBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.7 })
    );
    sandboxEnvGroup.add(sbBorderLine);

    // Origin Calibration Launchpad at (0, 0) + North (+Z) Axis Pointer
    const sbOriginRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 36),
      new THREE.MeshBasicMaterial({
        color: 0x76b900,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75
      })
    );
    sbOriginRing.rotation.x = -Math.PI / 2;
    sbOriginRing.position.y = 0.02;
    sandboxEnvGroup.add(sbOriginRing);

    const sbNorthArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.52, 4),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    sbNorthArrow.rotation.x = Math.PI / 2;
    sbNorthArrow.position.set(0, 0.04, 1.15);
    sandboxEnvGroup.add(sbNorthArrow);

    // Calibration Grid Crosshair Lines (X & Z axes)
    const sbAxisZ = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.022, -sbExtent),
        new THREE.Vector3(0, 0.022, sbExtent)
      ]),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3 })
    );
    const sbAxisX = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-sbExtent, 0.022, 0),
        new THREE.Vector3(sbExtent, 0.022, 0)
      ]),
      new THREE.LineBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.25 })
    );
    sandboxEnvGroup.add(sbAxisZ, sbAxisX);

    // Build the 8 Physical Calibration Obstacles matching SANDBOX_OBSTACLES
    for (const obs of SANDBOX_OBSTACLES) {
      const og = new THREE.Group();
      og.position.set(obs.x, 0, obs.z);

      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(obs.radius - 0.06, obs.radius + 0.04, 28),
        new THREE.MeshBasicMaterial({
          color: obs.colorHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65
        })
      );
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 0.025;
      og.add(baseRing);

      if (obs.kind === 'pillar') {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(obs.radius * 0.78, obs.radius * 0.88, 1.85, 24),
          new THREE.MeshStandardMaterial({
            color: obs.colorHex,
            roughness: 0.3,
            metalness: 0.55
          })
        );
        cyl.position.y = 0.925;
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(obs.radius * 0.82, obs.radius * 0.82, 0.12, 24),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        cap.position.y = 1.9;
        og.add(cyl, cap);
      } else if (obs.kind === 'box') {
        const side = obs.radius * 1.42;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(side, 1.35, side),
          new THREE.MeshStandardMaterial({
            color: obs.colorHex,
            roughness: 0.35,
            metalness: 0.45
          })
        );
        box.position.y = 0.675;
        box.castShadow = true;
        box.receiveShadow = true;
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(side + 0.04, 0.14, side + 0.04),
          new THREE.MeshBasicMaterial({ color: 0x0f172a })
        );
        strip.position.y = 0.9;
        og.add(box, strip);
      } else if (obs.kind === 'cone') {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(obs.radius * 0.86, 1.45, 18),
          new THREE.MeshStandardMaterial({
            color: obs.colorHex,
            roughness: 0.35,
            metalness: 0.25
          })
        );
        cone.position.y = 0.725;
        cone.castShadow = true;
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(obs.radius * 0.36, obs.radius * 0.48, 0.22, 18),
          new THREE.MeshBasicMaterial({ color: 0xf8fafc })
        );
        collar.position.y = 0.85;
        og.add(cone, collar);
      } else {
        // target_gate
        const gateCol = new THREE.Mesh(
          new THREE.CylinderGeometry(obs.radius * 0.55, obs.radius * 0.68, 2.2, 8),
          new THREE.MeshStandardMaterial({
            color: obs.colorHex,
            emissive: obs.colorHex,
            emissiveIntensity: 0.35,
            metalness: 0.6,
            roughness: 0.25
          })
        );
        gateCol.position.y = 1.1;
        const beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshBasicMaterial({ color: 0xa3e635 })
        );
        beacon.position.y = 2.55;
        og.add(gateCol, beacon);
      }

      sandboxEnvGroup.add(og);
    }

    // Live 3D Luminous Trajectory Path (InstancedMesh discs + crisp centerline) for Python Code Sandbox
    const MAX_SANDBOX_TRAIL_PTS = 800;
    const sandboxTrailPositions = new Float32Array(MAX_SANDBOX_TRAIL_PTS * 3);
    const sandboxTrailGeom = new THREE.BufferGeometry();
    sandboxTrailGeom.setAttribute('position', new THREE.BufferAttribute(sandboxTrailPositions, 3));
    sandboxTrailGeom.setDrawRange(0, 0);
    const sandboxTrailLine = new THREE.Line(
      sandboxTrailGeom,
      new THREE.LineBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.95 })
    );
    sandboxTrailLine.frustumCulled = false;
    sandboxEnvGroup.add(sandboxTrailLine);

    const trailDotGeom = new THREE.CircleGeometry(0.11, 12);
    trailDotGeom.rotateX(-Math.PI / 2);
    const trailDotMat = new THREE.MeshBasicMaterial({
      color: 0x76b900,
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    });
    const sandboxTrailDots = new THREE.InstancedMesh(
      trailDotGeom,
      trailDotMat,
      MAX_SANDBOX_TRAIL_PTS
    );
    sandboxTrailDots.count = 0;
    sandboxTrailDots.frustumCulled = false;
    sandboxEnvGroup.add(sandboxTrailDots);

    const trailDummy = new THREE.Object3D();
    let syncedTrailLen = 0;

    const syncSandboxTrailFromPoints = (pts: { x: number; z: number }[], force = false) => {
      const count = Math.min(pts.length, MAX_SANDBOX_TRAIL_PTS);
      if (!force && count === syncedTrailLen) return;
      for (let i = 0; i < count; i++) {
        const pt = pts[i];
        const idx3 = i * 3;
        sandboxTrailPositions[idx3] = pt.x;
        sandboxTrailPositions[idx3 + 1] = 0.065;
        sandboxTrailPositions[idx3 + 2] = pt.z;

        trailDummy.position.set(pt.x, 0.048, pt.z);
        const s = i === count - 1 ? 1.25 : 0.85;
        trailDummy.scale.set(s, 1, s);
        trailDummy.updateMatrix();
        sandboxTrailDots.setMatrixAt(i, trailDummy.matrix);
      }
      syncedTrailLen = count;
      sandboxTrailGeom.setDrawRange(0, count);
      (sandboxTrailGeom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      sandboxTrailDots.count = count;
      sandboxTrailDots.instanceMatrix.needsUpdate = true;
    };

    const syncDynamicHorrorEntities = (hState: HorrorGameState, cullHardcoreVisibility: boolean) => {
      const botX = hState.bot.x;
      const botZ = hState.bot.z;

      // 1. Traps (Red Explosive Mine, Yellow 2s Stun Trap, or EMP Mine) + 3D LIDAR Hologram Lock Beacon
      for (const trap of hState.traps) {
        if (!trapMeshesMap[trap.id]) {
          const tg = new THREE.Group();
          const colorHex =
            trap.kind === 'explosive_red'
              ? 0xef4444
              : trap.kind === 'stun_yellow'
                ? 0xfacc15
                : 0xd946ef;

          const base = new THREE.Mesh(
            new THREE.CylinderGeometry(0.34, 0.42, 0.14, 16),
            new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.8, roughness: 0.3 })
          );
          base.position.y = 0.07;
          const core = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 14, 14),
            new THREE.MeshBasicMaterial({ color: colorHex, fog: false })
          );
          core.position.y = 0.2;
          const laserRing = new THREE.Mesh(
            new THREE.RingGeometry(trap.radius - 0.1, trap.radius, 32),
            new THREE.MeshBasicMaterial({
              color: colorHex,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.72,
              fog: false
            })
          );
          laserRing.rotation.x = -Math.PI / 2;
          laserRing.position.y = 0.03;

          // Tall 3D LIDAR Hazard Lock Beacon (visible when swept by LIDAR in darkness!)
          const lidarBeaconCone = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, trap.radius * 0.72, 1.35, 16, 1, true),
            new THREE.MeshBasicMaterial({
              color: colorHex,
              transparent: true,
              opacity: 0.0,
              side: THREE.DoubleSide,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              fog: false
            })
          );
          lidarBeaconCone.position.y = 0.7;
          lidarBeaconCone.name = 'lidarBeaconCone';

          tg.add(base, core, laserRing, lidarBeaconCone);
          trapMeshesGroup.add(tg);
          trapMeshesMap[trap.id] = tg;
        }
        const mesh = trapMeshesMap[trap.id];
        mesh.position.set(trap.x, 0, trap.z);
        const dist = Math.hypot(trap.x - botX, trap.z - botZ);
        const trapPing = scannedTrapPings[trap.id];
        const isLidarLocked = Boolean(trapPing && trapPing.age < LIDAR_HAZARD_LIFETIME);
        mesh.visible =
          !hState.worldRestored &&
          !trap.triggered &&
          (!cullHardcoreVisibility || dist <= HARDCORE_VISUAL_RADIUS || isLidarLocked);

        const beacon = mesh.getObjectByName('lidarBeaconCone') as THREE.Mesh | undefined;
        if (beacon && beacon.material instanceof THREE.MeshBasicMaterial) {
          if (isLidarLocked && trapPing) {
            const lockAlpha = Math.max(0, 1 - trapPing.age / LIDAR_HAZARD_LIFETIME);
            beacon.material.opacity = 0.22 + lockAlpha * 0.38;
            beacon.rotation.y += 0.05;
          } else {
            beacon.material.opacity = 0.08;
          }
        }
      }
      Object.keys(trapMeshesMap).forEach((id) => {
        if (!hState.traps.some((t) => t.id === id)) {
          trapMeshesMap[id].visible = false;
        }
      });

      // 2. Power-up Shards in Maze Mode (Heal Shard +25HP & Boost Shard +5s Super Shift)
      for (const item of hState.items) {
        if (!itemMeshesMap[item.id]) {
          const ig = new THREE.Group();
          const colorHex = item.kind === 'heal' ? 0x22c55e : 0x38bdf8;
          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.32, 0),
            new THREE.MeshBasicMaterial({ color: colorHex, fog: false })
          );
          crystal.position.y = 0.55;
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.45, 0.58, 24),
            new THREE.MeshBasicMaterial({
              color: colorHex,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.7,
              fog: false
            })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.03;
          ig.add(crystal, ring);
          itemMeshesGroup.add(ig);
          itemMeshesMap[item.id] = ig;
        }
        const im = itemMeshesMap[item.id];
        im.position.set(item.x, 0, item.z);
        im.rotation.y += 0.04;
        const dist = Math.hypot(item.x - botX, item.z - botZ);
        const itemPing = scannedItemPings[item.id];
        const isItemLocked = Boolean(itemPing && itemPing.age < LIDAR_RAY_LIFETIME);
        im.visible =
          !hState.worldRestored &&
          !item.collected &&
          (!cullHardcoreVisibility || dist <= HARDCORE_VISUAL_RADIUS || isItemLocked);
      }
      Object.keys(itemMeshesMap).forEach((id) => {
        if (!hState.items.some((it) => it.id === id)) {
          itemMeshesMap[id].visible = false;
        }
      });

      // 3. Horror Enemies (Stalker, Crawler, EMP Drone, Speed Demon, and KING!) + 3D LIDAR Target Lock Ring
      for (const en of hState.enemies) {
        if (!enemyMeshesMap[en.id]) {
          const em = createHorrorEnemyMesh(en.archetype);
          const lockColor =
            en.archetype === 'king'
              ? 0xfbbf24
              : en.archetype === 'speed_demon'
                ? 0xf43f5e
                : 0xef4444;
          const lidarLockRing = new THREE.Mesh(
            new THREE.RingGeometry(0.72, 0.92, 24),
            new THREE.MeshBasicMaterial({
              color: lockColor,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.0,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              fog: false
            })
          );
          lidarLockRing.rotation.x = -Math.PI / 2;
          lidarLockRing.position.y = 0.05;
          lidarLockRing.name = 'lidarLockRing';

          const lidarLockCylinder = new THREE.Mesh(
            new THREE.CylinderGeometry(0.58, 0.78, 1.9, 16, 1, true),
            new THREE.MeshBasicMaterial({
              color: lockColor,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.0,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              fog: false
            })
          );
          lidarLockCylinder.position.y = 0.95;
          lidarLockCylinder.name = 'lidarLockCylinder';

          em.add(lidarLockRing, lidarLockCylinder);
          enemyMeshesGroup.add(em);
          enemyMeshesMap[en.id] = em;
        }
        const em = enemyMeshesMap[en.id];
        const dist = Math.hypot(en.x - botX, en.z - botZ);
        const enPing = scannedEnemyPings[en.id];
        const isLidarLocked = Boolean((enPing && enPing.age < LIDAR_HAZARD_LIFETIME) || en.alertTimer > 0);
        em.visible =
          !hState.worldRestored &&
          (!cullHardcoreVisibility || dist <= HARDCORE_VISUAL_RADIUS || isLidarLocked);
        em.position.set(en.x, 0, en.z);
        em.rotation.y = en.heading;
        const baseScale = en.archetype === 'king' ? 1.35 : 1.0;
        const s = en.state === 'telegraph' ? baseScale * 1.2 : baseScale;
        em.scale.set(s, s, s);

        const lockRing = em.getObjectByName('lidarLockRing') as THREE.Mesh | undefined;
        const lockCyl = em.getObjectByName('lidarLockCylinder') as THREE.Mesh | undefined;
        if (lockRing && lockRing.material instanceof THREE.MeshBasicMaterial) {
          if (isLidarLocked) {
            const alpha =
              enPing && enPing.age < LIDAR_HAZARD_LIFETIME
                ? Math.max(0.25, 1 - enPing.age / LIDAR_HAZARD_LIFETIME)
                : 0.75;
            lockRing.material.opacity = 0.45 + alpha * 0.5;
            lockRing.rotation.z -= 0.06;
            if (lockCyl && lockCyl.material instanceof THREE.MeshBasicMaterial) {
              lockCyl.material.opacity = 0.14 + alpha * 0.25;
            }
          } else {
            lockRing.material.opacity = 0.0;
            if (lockCyl && lockCyl.material instanceof THREE.MeshBasicMaterial) {
              lockCyl.material.opacity = 0.0;
            }
          }
        }
      }
      Object.keys(enemyMeshesMap).forEach((id) => {
        if (!hState.enemies.some((e) => e.id === id)) {
          enemyMeshesMap[id].visible = false;
        }
      });
    };

    syncDynamicHorrorEntities(propsRef.current.horrorState, false);

    // Expanding LIDAR Sonar Pulse Ring on the floor
    const sonarPulseMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false
    });
    const sonarPulseRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 48), sonarPulseMat);
    sonarPulseRing.rotation.x = -Math.PI / 2;
    sonarPulseRing.position.y = 0.05;
    scene.add(sonarPulseRing);

    let forceFull360Burst = false;

    // 9. Keyboard Input Listeners
    const heldKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;
      heldKeys.add(code);

      const p = propsRef.current;
      if (p.appMode === 'lab') {
        if (code === 'KeyF') {
          const bot = labBotRef.current;
          const distShop = Math.hypot(bot.x - LAB_CITY_SHOP_ZONE.x, bot.z - LAB_CITY_SHOP_ZONE.z);
          const distPortal = Math.hypot(bot.x - LAB_CITY_PORTAL_ZONE.x, bot.z - LAB_CITY_PORTAL_ZONE.z);
          if (distShop <= LAB_CITY_SHOP_ZONE.radius || p.labCoinState.inShopZone) {
            e.preventDefault();
            soundEngine.playClick();
            p.onInteractLabZone?.('shop');
          } else if (distPortal <= LAB_CITY_PORTAL_ZONE.radius || p.labCoinState.inPortalZone) {
            e.preventDefault();
            soundEngine.playClick();
            p.onInteractLabZone?.('portal');
          }
        }
      } else if (p.appMode === 'horror' && p.isPlaying) {
        if (code === 'KeyF') {
          if (p.horrorState.flashlightBroken) {
            soundEngine.playDamageOrAlarm();
            p.onHorrorStateChange({
              ...p.horrorState,
              warningMessageVi: 'ĐÈN PHA ĐÃ HỎNG HOÀN TOÀN Ở CHẾ ĐỘ HARDCORE! Hãy quan sát tia quét LIDAR!'
            });
          } else {
            soundEngine.playClick();
            p.onHorrorStateChange({
              ...p.horrorState,
              flashlightOn: !p.horrorState.flashlightOn
            });
          }
        } else if (code === 'Space') {
          e.preventDefault();
          if (p.horrorState.lidarPingCooldown <= 0) {
            soundEngine.playLidarPing();
            forceFull360Burst = true;
            p.onHorrorStateChange(triggerLidarBurstPing(p.horrorState));
          }
        } else if (code === 'KeyE' && p.horrorState.activeTerminalId) {
          soundEngine.playClick();
          p.onOpenTerminalModal(p.horrorState.activeTerminalId);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeys.delete(e.code);
    };

    const onWindowBlur = () => {
      heldKeys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // 10. Pointer Raycasting for Anatomy Mode
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getHitPartId = (clientX: number, clientY: number): PartId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(jetbotRig.root.children, true);
      for (const hit of intersects) {
        if (
          !hit.object.visible ||
          hit.object === contactShadowMesh ||
          hit.object === jetbotRig.headlightConeMesh ||
          hit.object === jetbotRig.lidarLaserDiscMesh
        ) {
          continue;
        }
        const pid = hit.object.userData.partId as PartId | undefined;
        if (pid && jetbotRig.partGroups[pid]?.visible) return pid;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.appMode !== 'anatomy') {
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      const pid = getHitPartId(e.clientX, e.clientY);
      renderer.domElement.style.cursor = pid ? 'pointer' : 'grab';
      propsRef.current.onHoverPart(pid);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (propsRef.current.appMode !== 'anatomy') return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const pid = getHitPartId(e.clientX, e.clientY);
      if (pid) {
        soundEngine.playClick();
        propsRef.current.onSelectPart(pid);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // 11. ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    // 12. Software-WebGL Safe Frame Pacing (`afterDraw` with `gl.fenceSync`)
    const gl = renderer.getContext() as WebGL2RenderingContext;
    let disposed = false;
    let rafId = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      if (!isSoftwareGl || typeof gl.fenceSync !== 'function') {
        rafId = requestAnimationFrame(cb);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        if (!sync) {
          cb();
          return;
        }
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.CONDITION_SATISFIED || status === gl.ALREADY_SIGNALED) {
          gl.deleteSync(sync);
          setTimeout(cb, 80);
        } else {
          setTimeout(poll, 16);
        }
      };
      setTimeout(poll, 16);
    }

    const isAngleInSweepArc = (angle: number, prev: number, curr: number): boolean => {
      const twoPi = Math.PI * 2;
      const normA = ((angle % twoPi) + twoPi) % twoPi;
      const normP = ((prev % twoPi) + twoPi) % twoPi;
      const normC = ((curr % twoPi) + twoPi) % twoPi;
      const leadDiff = ((normC - normA) % twoPi + twoPi) % twoPi;
      if (leadDiff <= 0.16) return true;
      if (normP <= normC) {
        return normA >= normP && normA <= normC;
      } else {
        return normA >= normP || normA <= normC;
      }
    };

    // ========================================================================
    // STEP ROTATING RADAR SWEEP & UPDATE 3D LASER RAYS
    // ========================================================================
    const stepRadarSweepAnd3DRays = (
      dt: number,
      botX: number,
      botZ: number,
      botHeading: number,
      maxRange: number,
      arenaHalfExtent: number,
      obstacles: ObstacleBox[],
      traps: HorrorGameState['traps'],
      terminals: HorrorGameState['terminals'],
      enemies: HorrorGameState['enemies'],
      items: HorrorGameState['items'],
      isHorror: boolean,
      show3D: boolean
    ) => {
      const prevAngle = currentSweepAngleLocal;
      currentSweepAngleLocal = (currentSweepAngleLocal + LIDAR_SWEEP_OMEGA * dt) % (Math.PI * 2);

      jetbotRig.lidarTurretMesh.rotation.y = currentSweepAngleLocal;
      jetbotRig.lidarBeltPulleyMesh.rotation.y = currentSweepAngleLocal * 2.2;

      const doBurst = forceFull360Burst;
      forceFull360Burst = false;

      // Age obstacle pings
      for (const obsKey of Object.keys(scannedObstaclePings)) {
        scannedObstaclePings[obsKey] += dt;
      }

      for (let i = 0; i < NUM_LIDAR_RAYS; i++) {
        const slotAngleLocal = (i / NUM_LIDAR_RAYS) * Math.PI * 2;
        if (doBurst || isAngleInSweepArc(slotAngleLocal, prevAngle, currentSweepAngleLocal)) {
          const worldAngle = botHeading + slotAngleLocal;
          const sample = castSingleLidarRay(
            botX,
            botZ,
            slotAngleLocal,
            worldAngle,
            maxRange,
            arenaHalfExtent,
            obstacles,
            traps,
            terminals,
            enemies,
            items
          );
          persistedRays[i] = sample;
          if (sample.hitType === 'obstacle' && sample.entityId) {
            scannedObstaclePings[sample.entityId] = 0;
          }
        } else {
          persistedRays[i].age += dt;
        }
      }

      for (const en of enemies) {
        if (!scannedEnemyPings[en.id]) {
          scannedEnemyPings[en.id] = {
            x: en.x,
            z: en.z,
            age: 99,
            state: en.state,
            archetype: en.archetype
          };
        }
        const dx = en.x - botX;
        const dz = en.z - botZ;
        const dist = Math.hypot(dx, dz);
        const worldAng = Math.atan2(dx, dz);
        const localAng = worldAng - botHeading;

        if (
          dist <= maxRange &&
          (doBurst || isAngleInSweepArc(localAng, prevAngle, currentSweepAngleLocal))
        ) {
          scannedEnemyPings[en.id] = {
            x: en.x,
            z: en.z,
            age: 0,
            state: en.state,
            archetype: en.archetype
          };
        } else {
          scannedEnemyPings[en.id].age += dt;
        }
      }

      for (const trap of traps) {
        if (!scannedTrapPings[trap.id]) {
          scannedTrapPings[trap.id] = { x: trap.x, z: trap.z, age: 99, kind: trap.kind };
        }
        const dx = trap.x - botX;
        const dz = trap.z - botZ;
        const dist = Math.hypot(dx, dz);
        const worldAng = Math.atan2(dx, dz);
        const localAng = worldAng - botHeading;

        if (
          !trap.triggered &&
          dist <= maxRange &&
          (doBurst || isAngleInSweepArc(localAng, prevAngle, currentSweepAngleLocal))
        ) {
          scannedTrapPings[trap.id] = { x: trap.x, z: trap.z, age: 0, kind: trap.kind };
        } else {
          scannedTrapPings[trap.id].age += dt;
        }
      }

      for (const item of items) {
        if (!scannedItemPings[item.id]) {
          scannedItemPings[item.id] = { x: item.x, z: item.z, age: 99, kind: item.kind };
        }
        const dx = item.x - botX;
        const dz = item.z - botZ;
        const dist = Math.hypot(dx, dz);
        const worldAng = Math.atan2(dx, dz);
        const localAng = worldAng - botHeading;

        if (
          !item.collected &&
          dist <= maxRange &&
          (doBurst || isAngleInSweepArc(localAng, prevAngle, currentSweepAngleLocal))
        ) {
          scannedItemPings[item.id] = { x: item.x, z: item.z, age: 0, kind: item.kind };
        } else {
          scannedItemPings[item.id].age += dt;
        }
      }

      if (!show3D) return;

      const originY = 1.1;
      const RAY_BEAM_FLASH_TIME = 0.15;

      for (let i = 0; i < NUM_LIDAR_RAYS; i++) {
        const r = persistedRays[i];
        const baseV = i * 4 * 3;
        const hitV = i * 3;

        const isHazardRay = r.hitType === 'enemy' || r.hitType === 'trap';
        const effectiveLifetime = isHazardRay ? LIDAR_HAZARD_LIFETIME : LIDAR_RAY_LIFETIME;

        if (r.age >= effectiveLifetime) {
          for (let k = 0; k < 4; k++) {
            const vIdx = baseV + k * 3;
            lidarRayPositions[vIdx + 0] = botX;
            lidarRayPositions[vIdx + 1] = originY;
            lidarRayPositions[vIdx + 2] = botZ;
            lidarRayColors[vIdx + 0] = 0;
            lidarRayColors[vIdx + 1] = 0;
            lidarRayColors[vIdx + 2] = 0;
          }
          lidarHitPositions[hitV + 0] = botX;
          lidarHitPositions[hitV + 1] = -10;
          lidarHitPositions[hitV + 2] = botZ;
          lidarHitColors[hitV + 0] = 0;
          lidarHitColors[hitV + 1] = 0;
          lidarHitColors[hitV + 2] = 0;
          continue;
        }

        const beamFlashWindow = isHazardRay ? 0.26 : RAY_BEAM_FLASH_TIME;
        const showRadialBeam = r.age < beamFlashWindow;
        const beamGlow = showRadialBeam ? Math.pow(1 - r.age / beamFlashWindow, 1.2) : 0;

        const hasTargetHit = r.hitType !== 'none';
        const lifeFrac = Math.max(0, 1 - r.age / effectiveLifetime);
        const hitGlow = hasTargetHit ? Math.pow(lifeFrac, 0.9) : beamGlow * 0.6;

        const endY =
          r.hitType === 'enemy'
            ? 0.95
            : r.hitType === 'trap'
              ? 0.25
              : hasTargetHit
                ? 0.42
                : 0.85;
        const pillarTopY =
          r.hitType === 'enemy'
            ? 2.35
            : r.hitType === 'trap'
              ? 1.55
              : 1.55;

        if (showRadialBeam) {
          lidarRayPositions[baseV + 0] = botX;
          lidarRayPositions[baseV + 1] = originY;
          lidarRayPositions[baseV + 2] = botZ;

          lidarRayPositions[baseV + 3] = r.hitX;
          lidarRayPositions[baseV + 4] = endY;
          lidarRayPositions[baseV + 5] = r.hitZ;
        } else {
          lidarRayPositions[baseV + 0] = botX;
          lidarRayPositions[baseV + 1] = originY;
          lidarRayPositions[baseV + 2] = botZ;
          lidarRayPositions[baseV + 3] = botX;
          lidarRayPositions[baseV + 4] = originY;
          lidarRayPositions[baseV + 5] = botZ;
        }

        if (hasTargetHit) {
          lidarRayPositions[baseV + 6] = r.hitX;
          lidarRayPositions[baseV + 7] = 0.03;
          lidarRayPositions[baseV + 8] = r.hitZ;

          lidarRayPositions[baseV + 9] = r.hitX;
          lidarRayPositions[baseV + 10] = pillarTopY;
          lidarRayPositions[baseV + 11] = r.hitZ;

          lidarHitPositions[hitV + 0] = r.hitX;
          lidarHitPositions[hitV + 1] = endY;
          lidarHitPositions[hitV + 2] = r.hitZ;
        } else {
          lidarRayPositions[baseV + 6] = botX;
          lidarRayPositions[baseV + 7] = originY;
          lidarRayPositions[baseV + 8] = botZ;
          lidarRayPositions[baseV + 9] = botX;
          lidarRayPositions[baseV + 10] = originY;
          lidarRayPositions[baseV + 11] = botZ;

          lidarHitPositions[hitV + 0] = showRadialBeam ? r.hitX : botX;
          lidarHitPositions[hitV + 1] = showRadialBeam ? endY : -10;
          lidarHitPositions[hitV + 2] = showRadialBeam ? r.hitZ : botZ;
        }

        let cr = 0.46;
        let cg = 0.72;
        let cb = 0.0;

        if (r.hitType === 'enemy') {
          if (r.hitSubKind === 'king') {
            cr = 1.0;
            cg = 0.78;
            cb = 0.1;
          } else if (r.hitSubKind === 'speed_demon') {
            cr = 1.0;
            cg = 0.12;
            cb = 0.42;
          } else {
            cr = 1.0;
            cg = 0.15;
            cb = 0.15;
          }
        } else if (r.hitType === 'trap') {
          if (r.hitSubKind === 'stun_yellow') {
            cr = 1.0;
            cg = 0.88;
            cb = 0.12;
          } else if (r.hitSubKind === 'emp') {
            cr = 0.92;
            cg = 0.28;
            cb = 1.0;
          } else {
            cr = 1.0;
            cg = 0.38;
            cb = 0.08;
          }
        } else if (r.hitType === 'item') {
          cr = 0.15;
          cg = 0.98;
          cb = 0.48;
        } else if (r.hitType === 'terminal') {
          cr = 0.98;
          cg = 0.82;
          cb = 0.15;
        } else if (r.hitType === 'obstacle') {
          cr = 0.22;
          cg = 0.88;
          cb = 1.0;
        } else if (isHorror) {
          cr = 0.92;
          cg = 0.18;
          cb = 0.18;
        } else {
          cr = 0.46;
          cg = 0.78;
          cb = 0.05;
        }

        lidarRayColors[baseV + 0] = cr * beamGlow * 0.65;
        lidarRayColors[baseV + 1] = cg * beamGlow * 0.65;
        lidarRayColors[baseV + 2] = cb * beamGlow * 0.65;

        lidarRayColors[baseV + 3] = cr * beamGlow;
        lidarRayColors[baseV + 4] = cg * beamGlow;
        lidarRayColors[baseV + 5] = cb * beamGlow;

        lidarRayColors[baseV + 6] = cr * hitGlow;
        lidarRayColors[baseV + 7] = cg * hitGlow;
        lidarRayColors[baseV + 8] = cb * hitGlow;

        lidarRayColors[baseV + 9] = cr * hitGlow;
        lidarRayColors[baseV + 10] = cg * hitGlow;
        lidarRayColors[baseV + 11] = cb * hitGlow;

        lidarHitColors[hitV + 0] = cr * hitGlow;
        lidarHitColors[hitV + 1] = cg * hitGlow;
        lidarHitColors[hitV + 2] = cb * hitGlow;
      }

      lidarRayGeom.attributes.position.needsUpdate = true;
      lidarRayGeom.attributes.color.needsUpdate = true;
      lidarHitGeom.attributes.position.needsUpdate = true;
      lidarHitGeom.attributes.color.needsUpdate = true;
    };

    // ========================================================================
    // DRAW 2D RPLIDAR 360° RADAR HUD (2x Retina High-DPI — Sharp Threat Icons)
    // ========================================================================
    const drawRadarHud = (bot: DiffDriveState, isHorror: boolean) => {
      const cvs = radarCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      const dpr = cvs.width / 156;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = 156;
      const h = 156;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = w * 0.44;
      const maxScanWorldRange = isHorror ? 14.0 : 10.0;

      ctx.fillStyle = isHorror ? '#070306' : '#060c16';
      ctx.fillRect(0, 0, w, h);

      // Range rings + Crosshairs
      ctx.strokeStyle = isHorror ? 'rgba(239, 68, 68, 0.22)' : 'rgba(118, 185, 0, 0.22)';
      ctx.lineWidth = 1;
      for (const frac of [0.33, 0.66, 1.0]) {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.stroke();

      // Rotating Radar Sweep Sector Cone
      const headScreenAng = -Math.PI / 2 - currentSweepAngleLocal;
      ctx.fillStyle = isHorror ? 'rgba(239, 68, 68, 0.14)' : 'rgba(118, 185, 0, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, headScreenAng - 0.38, headScreenAng, false);
      ctx.closePath();
      ctx.fill();

      const RAY_BEAM_FLASH_TIME = 0.15;
      let prevObsPt: { x: number; y: number; dist: number } | null = null;

      for (let i = 0; i < persistedRays.length; i++) {
        const r = persistedRays[i];
        const isHazard = r.hitType === 'enemy' || r.hitType === 'trap';
        const lifeLimit = isHazard ? LIDAR_HAZARD_LIFETIME : LIDAR_RAY_LIFETIME;
        if (r.age >= lifeLimit) {
          prevObsPt = null;
          continue;
        }

        const normDist = Math.min(1, r.distance / maxScanWorldRange);
        const rad = normDist * maxR;
        const screenAngle = -Math.PI / 2 - r.angleLocal;
        const ex = cx + Math.cos(screenAngle) * rad;
        const ey = cy + Math.sin(screenAngle) * rad;

        if (r.age < RAY_BEAM_FLASH_TIME) {
          const beamAlpha = Math.pow(1 - r.age / RAY_BEAM_FLASH_TIME, 1.2);
          ctx.strokeStyle =
            r.hitType === 'enemy'
              ? `rgba(255, 59, 59, ${(0.95 * beamAlpha).toFixed(2)})`
              : r.hitType === 'trap'
                ? `rgba(250, 204, 21, ${(0.9 * beamAlpha).toFixed(2)})`
                : r.hitType === 'item'
                  ? `rgba(34, 197, 94, ${(0.85 * beamAlpha).toFixed(2)})`
                  : r.hitType === 'obstacle'
                    ? `rgba(56, 189, 248, ${(0.8 * beamAlpha).toFixed(2)})`
                    : isHorror
                      ? `rgba(239, 68, 68, ${(0.42 * beamAlpha).toFixed(2)})`
                      : `rgba(118, 185, 0, ${(0.55 * beamAlpha).toFixed(2)})`;
          ctx.lineWidth = isHazard ? 1.9 : r.age < 0.08 ? 1.5 : 1.0;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }

        if (r.hitType === 'obstacle' || r.hitType === 'wall') {
          const hitAlpha = Math.pow(1 - r.age / LIDAR_RAY_LIFETIME, 1.05);
          // Connect adjacent wall/obstacle LIDAR points into a crisp contour line
          if (prevObsPt && Math.hypot(ex - prevObsPt.x, ey - prevObsPt.y) < 12) {
            ctx.strokeStyle =
              r.hitType === 'obstacle'
                ? `rgba(56, 189, 248, ${(0.92 * hitAlpha).toFixed(2)})`
                : `rgba(148, 163, 184, ${(0.7 * hitAlpha).toFixed(2)})`;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(prevObsPt.x, prevObsPt.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
          ctx.fillStyle =
            r.hitType === 'obstacle'
              ? `rgba(125, 211, 252, ${hitAlpha.toFixed(2)})`
              : `rgba(148, 163, 184, ${(0.75 * hitAlpha).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(ex, ey, 2.1, 0, Math.PI * 2);
          ctx.fill();
          prevObsPt = { x: ex, y: ey, dist: r.distance };
        } else {
          prevObsPt = null;
          if (r.hitType === 'item' || r.hitType === 'terminal') {
            const hitAlpha = Math.pow(1 - r.age / LIDAR_RAY_LIFETIME, 1.1);
            ctx.fillStyle =
              r.hitType === 'item'
                ? `rgba(34, 197, 94, ${hitAlpha.toFixed(2)})`
                : `rgba(245, 158, 11, ${hitAlpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Deduplicated High-Clarity Threat Locks (Traps = ▲ Warning Triangle, Monsters = ◆ Target Diamond + Label)
      if (isHorror) {
        const threatSummary = computeLidarHazardLocks(
          bot.x,
          bot.z,
          bot.heading,
          persistedRays,
          propsRef.current.horrorState.enemies,
          propsRef.current.horrorState.traps,
          propsRef.current.horrorState.lidarPulseActiveTimer
        );

        for (const trapLock of threatSummary.detectedTraps) {
          const normDist = Math.min(1, trapLock.distance / maxScanWorldRange);
          const rad = normDist * maxR;
          const screenAngle = -Math.PI / 2 - trapLock.localAngle;
          const tx = cx + Math.cos(screenAngle) * rad;
          const ty = cy + Math.sin(screenAngle) * rad;
          const alpha = Math.max(0.35, trapLock.alpha);

          const trapColor =
            trapLock.kind === 'stun_yellow'
              ? `rgba(250, 204, 21, ${alpha.toFixed(2)})`
              : trapLock.kind === 'emp'
                ? `rgba(232, 121, 249, ${alpha.toFixed(2)})`
                : `rgba(251, 146, 60, ${alpha.toFixed(2)})`;

          // Danger radius ring
          ctx.strokeStyle = trapColor;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(tx, ty, 6.2, 0, Math.PI * 2);
          ctx.stroke();

          // Sharp Warning Triangle ▲
          ctx.fillStyle = trapColor;
          ctx.beginPath();
          ctx.moveTo(tx, ty - 4.5);
          ctx.lineTo(tx + 4.3, ty + 3.4);
          ctx.lineTo(tx - 4.3, ty + 3.4);
          ctx.closePath();
          ctx.fill();
        }

        const drawnLabelPts: { x: number; y: number }[] = [];
        for (const enemyLock of threatSummary.detectedEnemies) {
          const normDist = Math.min(1, enemyLock.distance / maxScanWorldRange);
          const rad = normDist * maxR;
          const screenAngle = -Math.PI / 2 - enemyLock.localAngle;
          const tx = cx + Math.cos(screenAngle) * rad;
          const ty = cy + Math.sin(screenAngle) * rad;
          const alpha = Math.max(0.35, enemyLock.alpha);

          const isKing = enemyLock.archetype === 'king';
          const isSpeed = enemyLock.archetype === 'speed_demon';
          const enColor = isKing
            ? `rgba(251, 191, 36, ${alpha.toFixed(2)})`
            : isSpeed
              ? `rgba(244, 63, 94, ${alpha.toFixed(2)})`
              : `rgba(239, 68, 68, ${alpha.toFixed(2)})`;

          // Pulsing Outer Target Lock Ring
          const pulseR = (isKing ? 8.2 : 6.8) + Math.sin(performance.now() * 0.012) * 1.4;
          ctx.strokeStyle = enColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(tx, ty, pulseR, 0, Math.PI * 2);
          ctx.stroke();

          // Sharp Target Diamond ◆
          const dSize = isKing ? 5.2 : 4.2;
          ctx.fillStyle = enColor;
          ctx.beginPath();
          ctx.moveTo(tx, ty - dSize);
          ctx.lineTo(tx + dSize, ty);
          ctx.lineTo(tx, ty + dSize);
          ctx.lineTo(tx - dSize, ty);
          ctx.closePath();
          ctx.fill();

          // Crisp Threat Tag on Radar (collision-checked so labels never overlap)
          const lx = Math.max(4, Math.min(w - 38, tx - 14));
          const ly = Math.max(10, ty - 7);
          const overlaps = drawnLabelPts.some((p) => Math.abs(p.x - lx) < 34 && Math.abs(p.y - ly) < 10);
          if (!overlaps) {
            drawnLabelPts.push({ x: lx, y: ly });
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 7.5px monospace';
            const shortTag = isKing ? 'VUA QUÁI' : isSpeed ? 'TỐC ĐỘ' : 'QUÁI';
            ctx.fillText(shortTag, lx, ly);
          }
        }
      }

      // Leading Laser Sweep Line
      ctx.strokeStyle = isHorror ? '#ff4d4d' : '#9be600';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(headScreenAng) * maxR, cy + Math.sin(headScreenAng) * maxR);
      ctx.stroke();

      // JetBot Center Dot
      ctx.fillStyle = '#76b900';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    };

    // ========================================================================
    // DRAW 2D GOLD COIN, SHOP & TELEPORT PORTAL MAP OVERLAY (2x Retina High-DPI)
    // ========================================================================
    const drawLabCoinMinimap = (bot: DiffDriveState, coinState: LabCoinArenaState) => {
      const cvs = minimapCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      const dpr = cvs.width / 156;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = 156;
      const h = 156;
      const pad = 10;
      const mapSize = w - pad * 2;
      const halfExt = LAB_CITY_HALF_EXTENT;
      const levelSpec = getLabLevelSpec(coinState.levelId);
      const activeObstacles = getObstaclesForLabLevel(coinState.levelId);

      ctx.fillStyle = coinState.levelId === 6 ? '#1c1303' : '#060c16';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g++) {
        const pos = pad + (g / 4) * mapSize;
        ctx.beginPath();
        ctx.moveTo(pos, pad);
        ctx.lineTo(pos, pad + mapSize);
        ctx.moveTo(pad, pos);
        ctx.lineTo(pad + mapSize, pos);
        ctx.stroke();
      }

      ctx.strokeStyle = levelSpec.accentHex || 'rgba(56, 189, 248, 0.55)';
      ctx.strokeRect(pad, pad, mapSize, mapSize);

      const toMapXY = (wx: number, wz: number): [number, number] => {
        const nx = (wx + halfExt) / (halfExt * 2);
        const nz = (wz + halfExt) / (halfExt * 2);
        return [pad + nx * mapSize, pad + nz * mapSize];
      };
      const scaleLen = (worldR: number) => (worldR / (halfExt * 2)) * mapSize;

      // Miniature City Cross Boulevards & Ring Roads on Minimap
      const [c0x, c0y] = toMapXY(0, 0);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(c0x, pad);
      ctx.lineTo(c0x, pad + mapSize);
      ctx.moveTo(pad, c0y);
      ctx.lineTo(pad + mapSize, c0y);
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c0x, c0y, scaleLen(19.5), 0, Math.PI * 2);
      ctx.stroke();

      // 1. City Buildings & Landmarks (Orange/Sky Blocks)
      for (const obs of activeObstacles) {
        const [ox, oy] = toMapXY(obs.x, obs.z);
        ctx.fillStyle = coinState.levelId === 6 ? 'rgba(234, 179, 8, 0.7)' : 'rgba(249, 115, 22, 0.78)';
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(2.4, scaleLen(obs.radius)), 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Remaining Gold Coins & Bullion Bars (Bright Gold Dots)
      for (const coin of coinState.coins) {
        if (coin.collected) continue;
        const [cx, cy] = toMapXY(coin.x, coin.z);
        ctx.fillStyle = coin.isJackpotBar ? '#fde047' : '#facc15';
        ctx.beginPath();
        ctx.arc(cx, cy, coin.isJackpotBar ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3A. Physical In-World Shop Zone (South Boulevard x=0, z=13.5)
      const [sx, sy] = toMapXY(LAB_CITY_SHOP_ZONE.x, LAB_CITY_SHOP_ZONE.z);
      ctx.strokeStyle = coinState.inShopZone ? '#fde047' : '#f59e0b';
      ctx.lineWidth = coinState.inShopZone ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(6.5, scaleLen(LAB_CITY_SHOP_ZONE.radius)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(sx - 3.5, sy - 3.5, 7, 7);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 7.5px monospace';
      ctx.fillText('SHOP [F]', sx - 16, sy + 13);

      // 3B. Physical In-World Teleport Portal Zone (North Boulevard x=0, z=-13.5)
      const [px, py] = toMapXY(LAB_CITY_PORTAL_ZONE.x, LAB_CITY_PORTAL_ZONE.z);
      ctx.strokeStyle = coinState.inPortalZone ? '#67e8f9' : '#38bdf8';
      ctx.lineWidth = coinState.inPortalZone ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(6.5, scaleLen(LAB_CITY_PORTAL_ZONE.radius)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(px, py, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 7.5px monospace';
      ctx.fillText('CỔNG [F]', px - 17, py - 8);

      // 4. JetBot Position & Heading Arrow
      const [bx, by] = toMapXY(bot.x, bot.z);
      const dirX = Math.sin(bot.heading);
      const dirZ = Math.cos(bot.heading);

      ctx.strokeStyle = '#76b900';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + dirX * 9, by + dirZ * 9);
      ctx.stroke();

      ctx.fillStyle = '#76b900';
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
    };

    // ========================================================================
    // DRAW 2D TACTICAL MINIMAP OVERLAY (2x Retina High-DPI — Sharp LIDAR Locks)
    // ========================================================================
    const drawHorrorMinimap = (hState: HorrorGameState) => {
      const cvs = minimapCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      const dpr = cvs.width / 156;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = 156;
      const h = 156;
      const pad = 10;
      const mapSize = w - pad * 2;

      ctx.fillStyle = hState.worldRestored ? '#062415' : '#07090e';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g++) {
        const pos = pad + (g / 4) * mapSize;
        ctx.beginPath();
        ctx.moveTo(pos, pad);
        ctx.lineTo(pos, pad + mapSize);
        ctx.moveTo(pad, pos);
        ctx.lineTo(pad + mapSize, pos);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.strokeRect(pad, pad, mapSize, mapSize);

      const toMapXY = (wx: number, wz: number): [number, number] => {
        const nx = (wx + HORROR_ARENA_HALF_EXTENT) / (HORROR_ARENA_HALF_EXTENT * 2);
        const nz = (wz + HORROR_ARENA_HALF_EXTENT) / (HORROR_ARENA_HALF_EXTENT * 2);
        return [pad + nx * mapSize, pad + nz * mapSize];
      };
      const scaleLen = (worldR: number) => (worldR / (HORROR_ARENA_HALF_EXTENT * 2)) * mapSize;

      // 1. Obstacles / Maze Corridor Walls (with bright Cyan LIDAR Rim when swept!)
      if (!hState.worldRestored) {
        const activeObs = hState.difficulty === 'maze' ? MAZE_OBSTACLES : HORROR_OBSTACLES;
        for (const pil of activeObs) {
          const [px, py] = toMapXY(pil.x, pil.z);
          const rPx = Math.max(2.2, scaleLen(pil.radius));
          const obsAge = scannedObstaclePings[pil.id];
          const isLitByLidar = obsAge !== undefined && obsAge < LIDAR_RAY_LIFETIME;
          ctx.fillStyle = isLitByLidar
            ? '#0ea5e9'
            : hState.difficulty === 'maze'
              ? '#1e3a5f'
              : '#334155';
          ctx.beginPath();
          ctx.arc(px, py, rPx, 0, Math.PI * 2);
          ctx.fill();
          if (isLitByLidar) {
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }

      // 2. Stealth Hiding Alcoves in Maze Mode (`Hốc Trốn` in Cyan)
      for (const alc of hState.alcoves) {
        const [ax, ay] = toMapXY(alc.x, alc.z);
        ctx.strokeStyle = hState.inAlcoveId === alc.id ? '#22d3ee' : 'rgba(6, 182, 212, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ax, ay, Math.max(3.5, scaleLen(alc.radius)), 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Power-up Shards (Heal +25HP in Green, Boost 5s in Cyan/Gold)
      for (const item of hState.items) {
        if (item.collected) continue;
        const [ix, iy] = toMapXY(item.x, item.z);
        ctx.fillStyle = item.kind === 'heal' ? '#22c55e' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(ix, iy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Traps (Sharp Warning Triangle ▲ + Blast Radius Ring when swept by LIDAR!)
      for (const trap of hState.traps) {
        if (trap.triggered) continue;
        const ping = scannedTrapPings[trap.id];
        if (ping && ping.age < LIDAR_HAZARD_LIFETIME) {
          const alpha = Math.max(0.35, 1 - ping.age / LIDAR_HAZARD_LIFETIME);
          const [tx, ty] = toMapXY(ping.x, ping.z);
          const trapColor =
            trap.kind === 'stun_yellow'
              ? `rgba(250, 204, 21, ${alpha.toFixed(2)})`
              : trap.kind === 'explosive_red'
                ? `rgba(251, 146, 60, ${alpha.toFixed(2)})`
                : `rgba(232, 121, 249, ${alpha.toFixed(2)})`;

          ctx.strokeStyle = trapColor;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(tx, ty, Math.max(5.2, scaleLen(trap.radius)), 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = trapColor;
          ctx.beginPath();
          ctx.moveTo(tx, ty - 4.2);
          ctx.lineTo(tx + 4.0, ty + 3.2);
          ctx.lineTo(tx - 4.0, ty + 3.2);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 5. Security Terminals + Safe-Zone Barrier Rings
      for (const term of hState.terminals) {
        const [tx, ty] = toMapXY(term.x, term.z);
        const sr = scaleLen(term.safeRadius);

        ctx.strokeStyle = term.hacked ? 'rgba(34, 197, 94, 0.6)' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(tx, ty, sr, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = term.hacked ? '#22c55e' : '#f59e0b';
        ctx.fillRect(tx - 4, ty - 4, 8, 8);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(term.code.replace('TRẠM ', ''), tx - 14, ty - sr - 3);
      }

      // 6. Enemies (Locked when swept by LIDAR or alerted — Sharp Diamond ◆ + Pulsing Target Ring + Heading Vector!)
      for (const en of hState.enemies) {
        const ping = scannedEnemyPings[en.id];
        const isVisibleOnMap = (ping && ping.age < LIDAR_HAZARD_LIFETIME) || en.alertTimer > 0;
        if (isVisibleOnMap) {
          const alpha =
            ping && ping.age < LIDAR_HAZARD_LIFETIME
              ? Math.max(0.35, Math.pow(1 - ping.age / LIDAR_HAZARD_LIFETIME, 0.9))
              : 0.85;
          const [mx, my] = toMapXY(en.x, en.z);
          const isKing = en.archetype === 'king';
          const isSpeed = en.archetype === 'speed_demon';
          const enColor = isKing
            ? `rgba(251, 191, 36, ${alpha.toFixed(2)})`
            : isSpeed
              ? `rgba(244, 63, 94, ${alpha.toFixed(2)})`
              : `rgba(239, 68, 68, ${alpha.toFixed(2)})`;

          // Outer Lock Ring
          ctx.strokeStyle = enColor;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(mx, my, isKing ? 7.5 : 6.0, 0, Math.PI * 2);
          ctx.stroke();

          // Heading Vector Arrow
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + Math.sin(en.heading) * 7.5, my + Math.cos(en.heading) * 7.5);
          ctx.stroke();

          // Target Diamond ◆
          const dSz = isKing ? 5.0 : 4.0;
          ctx.fillStyle = enColor;
          ctx.beginPath();
          ctx.moveTo(mx, my - dSz);
          ctx.lineTo(mx + dSz, my);
          ctx.lineTo(mx, my + dSz);
          ctx.lineTo(mx - dSz, my);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 6B. Temporary Fading Ground Footprints Trail on Minimap (Sense of Progression through Maze!)
      if (horrorFootprints.length > 0) {
        for (const fp of horrorFootprints) {
          const [fx, fy] = toMapXY(fp.x, fp.z);
          const alpha = Math.max(0.15, fp.opacity * 0.85);
          ctx.fillStyle = hState.worldRestored
            ? `rgba(74, 222, 128, ${alpha.toFixed(2)})`
            : fp.isBoosted
              ? `rgba(249, 115, 22, ${alpha.toFixed(2)})`
              : `rgba(34, 211, 238, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. JetBot Position, Rotating LIDAR Sweep Sector & Heading Arrow
      const [bx, by] = toMapXY(hState.bot.x, hState.bot.z);
      const dirX = Math.sin(hState.bot.heading);
      const dirZ = Math.cos(hState.bot.heading);

      const sweepWorldAng = hState.bot.heading + currentSweepAngleLocal;
      const sweepLen = scaleLen(14.0);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.sin(sweepWorldAng) * sweepLen, by + Math.cos(sweepWorldAng) * sweepLen);
      ctx.stroke();

      ctx.strokeStyle = '#76b900';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + dirX * 9, by + dirZ * 9);
      ctx.stroke();

      ctx.fillStyle = '#76b900';
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
    };

    let heartbeatAccum = 0;
    let telemetryAccum = 0;
    let obstacleBumpCooldown = 0;
    let elapsedTotalSec = 0;
    let lastTime = performance.now();

    // 13. Main Animation & Simulation Loop
    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      elapsedTotalSec += dt;
      obstacleBumpCooldown = Math.max(0, obstacleBumpCooldown - dt);

      const p = propsRef.current;

      jetbotRig.coolingFanBlades.rotation.y += dt * 22;

      // Exploded-View Damping & Crisp Non-Washing Part Visibility (with Isolate 3D Mode!)
      const targetExplode = p.appMode === 'anatomy' ? p.explodeFactor : 0;
      const isolateActive = p.appMode === 'anatomy' && Boolean(p.isolatePartMode) && Boolean(p.selectedPartId);

      for (const spec of JETBOT_PARTS) {
        const grp = jetbotRig.partGroups[spec.id];
        const tx = spec.explodeOffset[0] * targetExplode;
        const ty = spec.explodeOffset[1] * targetExplode;
        const tz = spec.explodeOffset[2] * targetExplode;
        grp.position.x = THREE.MathUtils.lerp(grp.position.x, tx, 1 - Math.exp(-10 * dt));
        grp.position.y = THREE.MathUtils.lerp(grp.position.y, ty, 1 - Math.exp(-10 * dt));
        grp.position.z = THREE.MathUtils.lerp(grp.position.z, tz, 1 - Math.exp(-10 * dt));

        const isSelected = p.selectedPartId === spec.id;
        grp.visible = !isolateActive || isSelected;

        grp.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
            child.material.wireframe = p.xrayMode;
          }
        });
      }

      const kbInput = {
        forward: heldKeys.has('KeyW') || heldKeys.has('ArrowUp'),
        backward: heldKeys.has('KeyS') || heldKeys.has('ArrowDown'),
        left: heldKeys.has('KeyA') || heldKeys.has('ArrowLeft'),
        right: heldKeys.has('KeyD') || heldKeys.has('ArrowRight'),
        boost: heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight'),
        stealth: heldKeys.has('ControlLeft') || heldKeys.has('KeyC')
      };
      const hasKeyboardInput = kbInput.forward || kbInput.backward || kbInput.left || kbInput.right;
      const resetSig = p.cameraResetSignal ?? 0;

      if (p.appMode === 'anatomy') {
        scene.environment = studioEnvTex;
        scene.background = new THREE.Color(0x070a0f);
        scene.fog = new THREE.FogExp2(0x070a0f, 0.025);
        floorMat.color.setHex(0x0b101b);
        gridHelper.visible = true;
        anatomyPedestalMesh.visible = true;
        hemiLight.intensity = 1.25;
        keyLight.intensity = 2.55;
        rimLight.intensity = 1.35;
        frontFillLight.intensity = 1.15;
        hardcoreProximityLight.intensity = 0;
        labEnvGroup.visible = false;
        horrorEnvGroup.visible = false;
        sanctuaryGroup.visible = false;
        sandboxEnvGroup.visible = false;
        sonarPulseRing.visible = false;
        wheelDustGroup.visible = false;
        horrorFootprintsGroup.visible = false;
        updateAndSyncWheelDust(labBotRef.current, dt, 'anatomy', 1, false, false);
        updateAndSyncHorrorFootprints(labBotRef.current, dt, 'anatomy', false, false);
        jetbotRig.cameraSpotlight.intensity = 0;
        (jetbotRig.headlightConeMesh.material as THREE.MeshBasicMaterial).opacity = 0;
        (jetbotRig.lidarLaserDiscMesh.material as THREE.MeshBasicMaterial).opacity = 0.05;

        // Always keep the JetBot anchored at (0,0,0) in Anatomy Mode!
        jetbotRig.root.position.set(0, 0, 0);

        const modeJustChangedToAnatomy = prevAppModeRef.current !== 'anatomy';
        const partChanged = prevSelectedPartRef.current !== p.selectedPartId;
        const isolateChanged = prevIsolateRef.current !== Boolean(p.isolatePartMode);
        const resetTriggered = prevCameraResetRef.current !== resetSig;

        if (p.autoRotateAnatomy && !p.selectedPartId) {
          jetbotRig.root.rotation.y += dt * 0.35;
        } else if (p.selectedPartId) {
          jetbotRig.root.rotation.y = THREE.MathUtils.lerp(
            jetbotRig.root.rotation.y,
            0,
            1 - Math.exp(-10 * dt)
          );
        }

        if (p.selectedPartId === 'drive_motors') {
          jetbotRig.leftWheelMesh.rotation.x += dt * 4;
          jetbotRig.rightWheelMesh.rotation.x += dt * 4;
        }

        const activeSpec = JETBOT_PARTS.find((s) => s.id === p.selectedPartId) || null;
        if (activeSpec) {
          partFocusRingMesh.visible = true;
          partFocusRingMesh.position.set(
            activeSpec.cameraTarget[0] + activeSpec.explodeOffset[0] * targetExplode,
            Math.max(0.015, activeSpec.cameraTarget[1] + activeSpec.explodeOffset[1] * targetExplode - 0.12),
            activeSpec.cameraTarget[2] + activeSpec.explodeOffset[2] * targetExplode
          );
          partFocusRingMat.opacity = 0.45 + Math.sin(elapsedTotalSec * 5) * 0.2;
        } else {
          partFocusRingMesh.visible = false;
        }

        const showRays = p.showLidarRays3D || p.selectedPartId === 'rplidar';
        lidarRayLines.visible = showRays;
        lidarHitPoints.visible = showRays;
        stepRadarSweepAnd3DRays(
          dt,
          0,
          0,
          jetbotRig.root.rotation.y,
          8.5,
          9.0,
          LAB_DRIVING_OBSTACLES,
          [],
          [],
          [],
          [],
          false,
          showRays
        );

        const targetDriftedFar = Math.hypot(controls.target.x, controls.target.z) > 2.8;
        if (
          modeJustChangedToAnatomy ||
          partChanged ||
          isolateChanged ||
          resetTriggered ||
          targetDriftedFar
        ) {
          prevSelectedPartRef.current = p.selectedPartId;
          prevAppModeRef.current = 'anatomy';
          prevIsolateRef.current = Boolean(p.isolatePartMode);
          prevCameraResetRef.current = resetSig;
          jetbotRig.root.rotation.set(0, 0, 0);

          if (activeSpec) {
            const exX = activeSpec.explodeOffset[0] * targetExplode;
            const exY = activeSpec.explodeOffset[1] * targetExplode;
            const exZ = activeSpec.explodeOffset[2] * targetExplode;
            snapCameraAndTarget(
              activeSpec.cameraPosition[0] + exX,
              activeSpec.cameraPosition[1] + exY,
              activeSpec.cameraPosition[2] + exZ,
              activeSpec.cameraTarget[0] + exX,
              activeSpec.cameraTarget[1] + exY,
              activeSpec.cameraTarget[2] + exZ
            );
          } else {
            snapCameraAndTarget(1.9, 1.45, 2.25, 0, 0.35, 0);
          }
        }

        drawRadarHud(labBotRef.current, false);
      } else if (p.appMode === 'lab') {
        const modeJustChangedToLab = prevAppModeRef.current !== 'lab';
        const resetTriggered = prevCameraResetRef.current !== resetSig;
        const currentLevelId = p.labCoinState.levelId || 1;
        const levelJustChanged = builtLabLevelId !== currentLevelId;
        if (levelJustChanged) {
          rebuildLabCityLevelScenery(currentLevelId);
          labBotRef.current = {
            ...labBotRef.current,
            x: 0,
            z: 0,
            heading: 0,
            linearSpeed: 0,
            angularSpeed: 0
          };
        }

        // Handle explicit quick-drive/teleport target to Shop or Teleport Portal
        const teleportSignal = p.botTeleportTarget;
        let teleportedThisFrame = false;
        if (teleportSignal && teleportSignal.seq !== prevTeleportSeqRef.current) {
          prevTeleportSeqRef.current = teleportSignal.seq;
          teleportedThisFrame = true;
          labBotRef.current = {
            ...labBotRef.current,
            x: teleportSignal.x,
            z: teleportSignal.z,
            heading: teleportSignal.heading ?? 0,
            linearSpeed: 0,
            angularSpeed: 0
          };
          const coinStepAfterTeleport = stepLabCoinArena(
            p.labCoinState,
            labBotRef.current.x,
            labBotRef.current.z,
            dt
          );
          p.onLabCoinStateChange(coinStepAfterTeleport.nextState);
        }

        // Rotate Shop roof hologram and Teleport Portal hologram ring
        const shopHolo = labObstaclesGroup.getObjectByName('shopRoofHologram');
        if (shopHolo) {
          shopHolo.rotation.y += dt * 1.8;
          shopHolo.rotation.x += dt * 0.9;
        }
        const portalRing = labObstaclesGroup.getObjectByName('portalHologramRing');
        if (portalRing) {
          portalRing.rotation.z -= dt * 2.2;
        }

        const levelSpec = getLabLevelSpec(currentLevelId);
        const activeLabObstacles = getObstaclesForLabLevel(currentLevelId);

        prevAppModeRef.current = 'lab';
        prevCameraResetRef.current = resetSig;
        partFocusRingMesh.visible = false;
        anatomyPedestalMesh.visible = false;

        scene.environment = studioEnvTex;
        scene.background = new THREE.Color(levelSpec.skyColorHex);
        scene.fog = new THREE.FogExp2(levelSpec.fogColorHex, currentLevelId === 6 ? 0.011 : 0.014);
        floorMat.color.setHex(levelSpec.floorColorHex);
        gridHelper.visible = true;
        hemiLight.intensity = currentLevelId === 6 ? 1.55 : 1.25;
        keyLight.intensity = currentLevelId === 6 ? 2.9 : 2.45;
        rimLight.intensity = 1.2;
        frontFillLight.intensity = 0.9;
        hardcoreProximityLight.intensity = 0;
        labEnvGroup.visible = true;
        horrorEnvGroup.visible = false;
        sanctuaryGroup.visible = false;
        sandboxEnvGroup.visible = false;
        sonarPulseRing.visible = false;
        jetbotRig.cameraSpotlight.intensity = 0;
        (jetbotRig.headlightConeMesh.material as THREE.MeshBasicMaterial).opacity = 0;
        (jetbotRig.lidarLaserDiscMesh.material as THREE.MeshBasicMaterial).color.setHex(0x76b900);
        (jetbotRig.lidarLaserDiscMesh.material as THREE.MeshBasicMaterial).opacity =
          p.labSubMode === 'slam_lidar' ? 0.16 : 0.05;

        let leftPwm = p.manualLeftPwm;
        let rightPwm = p.manualRightPwm;

        if (hasKeyboardInput) {
          const tele = computeTeleopPwm(kbInput);
          leftPwm = tele.leftPwm;
          rightPwm = tele.rightPwm;
        }

        if (p.isPlaying && !teleportedThisFrame) {
          const prevBot = labBotRef.current;
          const shopSpeedMul = p.labCoinState.speedMultiplier || 1.0;
          const totalSpeedMul = shopSpeedMul * (kbInput.boost ? 1.32 : 1.0);
          const nextBot = stepDifferentialDrive(
            prevBot,
            leftPwm,
            rightPwm,
            dt,
            LAB_CITY_HALF_EXTENT,
            activeLabObstacles,
            false,
            totalSpeedMul
          );
          labBotRef.current = nextBot;

          // Check obstacle bump sound feedback
          if (obstacleBumpCooldown <= 0 && Math.abs(nextBot.linearSpeed) > 0.3) {
            for (const obs of activeLabObstacles) {
              const d = Math.hypot(nextBot.x - obs.x, nextBot.z - obs.z);
              if (d <= obs.radius + 0.58) {
                soundEngine.playObstacleBump();
                obstacleBumpCooldown = 0.45;
                break;
              }
            }
          }

          // Step Gold Coin Arena collection, zone proximity & visual burst state
          const coinStep = stepLabCoinArena(p.labCoinState, nextBot.x, nextBot.z, dt);
          if (coinStep.waveCompletedThisTick || coinStep.targetJustReachedThisTick) {
            soundEngine.playCoinWaveComplete();
            p.onLabCoinStateChange(coinStep.nextState);
          } else if (coinStep.collectedThisTick > 0) {
            soundEngine.playCoinCollect(coinStep.nextState.combo);
            p.onLabCoinStateChange(coinStep.nextState);
          } else if (
            coinStep.nextState.inShopZone !== p.labCoinState.inShopZone ||
            coinStep.nextState.inPortalZone !== p.labCoinState.inPortalZone ||
            Math.abs(coinStep.nextState.distanceToShop - p.labCoinState.distanceToShop) > 0.25 ||
            coinStep.nextState.bursts.length !== p.labCoinState.bursts.length ||
            coinStep.nextState.bursts.length > 0 ||
            coinStep.nextState.combo !== p.labCoinState.combo
          ) {
            p.onLabCoinStateChange(coinStep.nextState);
          }
        }

        syncLabCoinsAndBursts(p.labCoinState, dt, elapsedTotalSec);

        const bot = labBotRef.current;
        jetbotRig.root.position.set(bot.x, 0, bot.z);
        jetbotRig.root.rotation.y = bot.heading;
        jetbotRig.leftWheelMesh.rotation.x = bot.leftWheelAngle;
        jetbotRig.rightWheelMesh.rotation.x = bot.rightWheelAngle;

        wheelDustGroup.visible = true;
        horrorFootprintsGroup.visible = false;
        updateAndSyncWheelDust(
          bot,
          dt,
          'lab',
          currentLevelId,
          false,
          kbInput.boost || (p.labCoinState.speedMultiplier || 1) > 1.15
        );
        updateAndSyncHorrorFootprints(bot, dt, 'lab', false, false);

        const allScannableLabObjects = getAllScannableLabObjects(
          currentLevelId,
          p.labCoinState.coins
        );

        lidarRayLines.visible = p.showLidarRays3D;
        lidarHitPoints.visible = p.showLidarRays3D;
        stepRadarSweepAnd3DRays(
          dt,
          bot.x,
          bot.z,
          bot.heading,
          14.5,
          LAB_CITY_HALF_EXTENT,
          allScannableLabObjects,
          [],
          [],
          [],
          [],
          false,
          p.showLidarRays3D
        );

        const desiredCamX = bot.x - Math.sin(bot.heading) * 4.5;
        const desiredCamY = 3.1;
        const desiredCamZ = bot.z - Math.cos(bot.heading) * 4.5;
        const desiredTarX = bot.x + Math.sin(bot.heading) * 1.25;
        const desiredTarY = 0.45;
        const desiredTarZ = bot.z + Math.cos(bot.heading) * 1.25;

        const targetOffsetDist = Math.hypot(controls.target.x - bot.x, controls.target.z - bot.z);
        if (
          modeJustChangedToLab ||
          resetTriggered ||
          levelJustChanged ||
          teleportedThisFrame ||
          targetOffsetDist > 7.5
        ) {
          snapCameraAndTarget(
            desiredCamX,
            desiredCamY,
            desiredCamZ,
            desiredTarX,
            desiredTarY,
            desiredTarZ
          );
        } else if (p.cameraFollowBot) {
          camera.position.lerp(
            new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ),
            1 - Math.exp(-6 * dt)
          );
          controls.target.lerp(
            new THREE.Vector3(desiredTarX, desiredTarY, desiredTarZ),
            1 - Math.exp(-10 * dt)
          );
        }

        let minDist = 9.9;
        for (const r of persistedRays) {
          if (r.age < LIDAR_RAY_LIFETIME && r.distance < minDist) {
            minDist = r.distance;
          }
        }

        telemetryAccum += dt;
        if (telemetryAccum > 0.1) {
          telemetryAccum = 0;
          p.onBotTelemetryUpdate(bot, minDist);
        }

        drawRadarHud(bot, false);
        drawLabCoinMinimap(bot, p.labCoinState);
      } else if (p.appMode === 'sandbox') {
        // ====================================================================
        // MODE 4: PYTHON CODE SANDBOX (JUPYTER NOTEBOOK SPLIT-SCREEN LIVE ARENA)
        // ====================================================================
        const modeJustChangedToSandbox = prevAppModeRef.current !== 'sandbox';
        const resetTriggered = prevCameraResetRef.current !== resetSig;
        prevAppModeRef.current = 'sandbox';
        prevCameraResetRef.current = resetSig;

        partFocusRingMesh.visible = false;
        anatomyPedestalMesh.visible = false;
        scene.environment = studioEnvTex;
        scene.background = new THREE.Color(0x060a12);
        scene.fog = new THREE.FogExp2(0x060a12, 0.014);
        floorMat.color.setHex(0x070d18);
        gridHelper.visible = true;
        hemiLight.intensity = 0.85;
        keyLight.intensity = 1.95;
        rimLight.intensity = 1.05;
        frontFillLight.intensity = 0.5;
        hardcoreProximityLight.intensity = 0;

        labEnvGroup.visible = false;
        horrorEnvGroup.visible = false;
        sanctuaryGroup.visible = false;
        sandboxEnvGroup.visible = true;
        sonarPulseRing.visible = false;
        jetbotRig.cameraSpotlight.intensity = 0;
        (jetbotRig.headlightConeMesh.material as THREE.MeshBasicMaterial).opacity = 0;
        (jetbotRig.lidarLaserDiscMesh.material as THREE.MeshBasicMaterial).color.setHex(0x76b900);
        (jetbotRig.lidarLaserDiscMesh.material as THREE.MeshBasicMaterial).opacity = 0.02;

        const ctrl = p.sandboxControlRef?.current;
        let sbResetThisFrame = false;
        let forceTrailSync = false;
        if (ctrl && ctrl.resetSeq !== prevSandboxResetSeqRef.current) {
          prevSandboxResetSeqRef.current = ctrl.resetSeq;
          sandboxBotRef.current = createInitialSandboxBotState();
          ctrl.botState = sandboxBotRef.current;
          ctrl.trailPoints = [{ x: 0, z: 0 }];
          sbResetThisFrame = true;
          forceTrailSync = true;
        }
        if (ctrl && ctrl.clearTrailSeq !== prevSandboxClearTrailSeqRef.current) {
          prevSandboxClearTrailSeqRef.current = ctrl.clearTrailSeq;
          const cur = ctrl.botState;
          ctrl.trailPoints = [{ x: cur.x, z: cur.z }];
          forceTrailSync = true;
        }

        if (ctrl) {
          // When Python script is executing, bridge.sleep() integrates deterministic fixed-step physics
          // so motion & turns are 100% accurate regardless of GPU/FPS!
          if (ctrl.isScriptRunning) {
            sandboxBotRef.current = ctrl.botState;
          } else if (!sbResetThisFrame && (ctrl.leftPwm !== 0 || ctrl.rightPwm !== 0)) {
            const nextBot = stepSandboxDifferentialDrive(
              ctrl.botState,
              ctrl.leftPwm,
              ctrl.rightPwm,
              dt,
              SANDBOX_ARENA_HALF_EXTENT,
              SANDBOX_OBSTACLES
            );
            ctrl.botState = nextBot;
            sandboxBotRef.current = nextBot;
          } else {
            sandboxBotRef.current = ctrl.botState;
          }
          syncSandboxTrailFromPoints(ctrl.trailPoints, forceTrailSync);
        }

        const bot = sandboxBotRef.current;
        jetbotRig.root.position.set(bot.x, 0, bot.z);
        jetbotRig.root.rotation.y = bot.heading;
        jetbotRig.leftWheelMesh.rotation.x = bot.leftWheelAngle;
        jetbotRig.rightWheelMesh.rotation.x = bot.rightWheelAngle;

        // Expose testable sandbox telemetry attributes on canvas container
        container.setAttribute('data-sandbox-bot-x', bot.x.toFixed(2));
        container.setAttribute('data-sandbox-bot-z', bot.z.toFixed(2));
        container.setAttribute(
          'data-sandbox-bot-heading',
          ((((bot.heading * 180) / Math.PI) % 360 + 360) % 360).toFixed(1)
        );
        container.setAttribute(
          'data-sandbox-trail-count',
          String(ctrl ? ctrl.trailPoints.length : syncedTrailLen)
        );

        // Emit subtle wheel dust when Python code drives the motors
        updateAndSyncWheelDust(bot, dt, 'sandbox', 1, false, false);
        updateAndSyncHorrorFootprints(bot, dt, 'sandbox', false, false);

        // Scan all 8 sandbox calibration obstacles with 360° RPLIDAR
        lidarRayLines.visible = p.showLidarRays3D;
        lidarHitPoints.visible = p.showLidarRays3D;
        stepRadarSweepAnd3DRays(
          dt,
          bot.x,
          bot.z,
          bot.heading,
          SANDBOX_ARENA_HALF_EXTENT,
          10.0,
          SANDBOX_OBSTACLES,
          [],
          [],
          [],
          [],
          false,
          p.showLidarRays3D
        );

        const camView = ctrl?.cameraView ?? 'follow';
        const camViewChanged = prevSandboxCamViewRef.current !== camView;
        prevSandboxCamViewRef.current = camView;

        const desiredCamX =
          camView === 'top' ? bot.x : bot.x - Math.sin(bot.heading) * 4.6;
        const desiredCamY = camView === 'top' ? 14.5 : 3.4;
        const desiredCamZ =
          camView === 'top' ? bot.z - 0.85 : bot.z - Math.cos(bot.heading) * 4.6;
        const desiredTarX = camView === 'top' ? bot.x : bot.x + Math.sin(bot.heading) * 1.1;
        const desiredTarY = 0.35;
        const desiredTarZ = camView === 'top' ? bot.z : bot.z + Math.cos(bot.heading) * 1.1;

        if (modeJustChangedToSandbox || resetTriggered || sbResetThisFrame || camViewChanged) {
          snapCameraAndTarget(
            desiredCamX,
            desiredCamY,
            desiredCamZ,
            desiredTarX,
            desiredTarY,
            desiredTarZ
          );
        } else {
          camera.position.lerp(
            new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ),
            1 - Math.exp(-5.5 * dt)
          );
          controls.target.lerp(
            new THREE.Vector3(desiredTarX, desiredTarY, desiredTarZ),
            1 - Math.exp(-8.5 * dt)
          );
        }

        let minDist = 9.9;
        for (const r of persistedRays) {
          if (r.age < LIDAR_RAY_LIFETIME && r.distance < minDist) {
            minDist = r.distance;
          }
        }

        telemetryAccum += dt;
        if (telemetryAccum > 0.09) {
          telemetryAccum = 0;
          p.onSandboxBotUpdate?.(bot, minDist);
          p.onBotTelemetryUpdate(bot, minDist);
        }

        drawRadarHud(bot, false);
      } else {
        // ====================================================================
        // MODE 3: HORROR & MAZE PUZZLE MODE (+ WORLD RESTORATION SANCTUARY)
        // ====================================================================
        const modeJustChangedToHorror = prevAppModeRef.current !== 'horror';
        const resetTriggered = prevCameraResetRef.current !== resetSig;
        prevAppModeRef.current = 'horror';
        prevCameraResetRef.current = resetSig;
        partFocusRingMesh.visible = false;
        anatomyPedestalMesh.visible = false;
        frontFillLight.intensity = 0;

        const hState = p.horrorState;
        const isHardcore = hState.difficulty === 'hardcore';
        const isMaze = hState.difficulty === 'maze';

        let leftPwm = p.manualLeftPwm;
        let rightPwm = p.manualRightPwm;
        if (hasKeyboardInput) {
          const tele = computeTeleopPwm(kbInput);
          leftPwm = tele.leftPwm;
          rightPwm = tele.rightPwm;
        }

        let currentHorror = hState;
        if (p.isPlaying && hState.status === 'playing') {
          currentHorror = stepHorrorGame(
            hState,
            leftPwm,
            rightPwm,
            dt,
            undefined,
            kbInput.boost
          );
          if (
            currentHorror.hullIntegrity < hState.hullIntegrity ||
            currentHorror.damageHitCount > hState.damageHitCount
          ) {
            soundEngine.playDamageOrAlarm(currentHorror.screenShakeIntensity || 0.85);
          }
          p.onHorrorStateChange(currentHorror);
        }

        const bot = currentHorror.bot;
        const isRestored = currentHorror.worldRestored;
        const effectiveLight = !currentHorror.flashlightBroken && currentHorror.flashlightOn && !isRestored;

        if (isRestored) {
          scene.environment = studioEnvTex;
          scene.background = new THREE.Color(0x38bdf8);
          scene.fog = new THREE.FogExp2(0xbae6fd, 0.007);
          floorMat.color.setHex(0x15803d);
          gridHelper.visible = false;
          hemiLight.intensity = 1.65;
          keyLight.intensity = 2.8;
          rimLight.intensity = 1.2;
          hardcoreProximityLight.intensity = 0;

          sanctuaryGroup.visible = true;
          const nextScale = THREE.MathUtils.lerp(sanctuaryGroup.scale.x, 1.0, 1 - Math.exp(-3.5 * dt));
          sanctuaryGroup.scale.set(nextScale, nextScale, nextScale);

          normalPillarsGroup.visible = false;
          mazeWallsGroup.visible = false;
          alcovesGroup.visible = false;
        } else {
          scene.environment = null;
          sanctuaryGroup.visible = false;
          sanctuaryGroup.scale.set(0.01, 0.01, 0.01);
          floorMat.color.setHex(0x080b12);
          gridHelper.visible = !isHardcore;

          if (isHardcore) {
            scene.background = new THREE.Color(0x020305);
            scene.fog = new THREE.Fog(0x020305, 1.3, HARDCORE_VISUAL_RADIUS);
            hemiLight.intensity = 0.04;
            keyLight.intensity = 0.04;
            rimLight.intensity = 0.12;
            hardcoreProximityLight.position.set(bot.x, 1.2, bot.z);
            hardcoreProximityLight.intensity = 1.6;
          } else {
            scene.background = new THREE.Color(0x030407);
            scene.fog = new THREE.FogExp2(0x030407, effectiveLight ? 0.065 : 0.085);
            hemiLight.intensity = 0.24;
            keyLight.intensity = 0.28;
            rimLight.intensity = 0.35;
            hardcoreProximityLight.intensity = 0;
          }

          normalPillarsGroup.visible = !isMaze;
          mazeWallsGroup.visible = isMaze;
          alcovesGroup.visible = isMaze;

          if (isHardcore) {
            for (const pm of pillarMeshes) {
              pm.mesh.visible = Math.hypot(pm.x - bot.x, pm.z - bot.z) <= HARDCORE_VISUAL_RADIUS;
            }
          } else {
            for (const pm of pillarMeshes) {
              pm.mesh.visible = true;
            }
          }
        }

        labEnvGroup.visible = false;
        horrorEnvGroup.visible = true;
        sandboxEnvGroup.visible = false;

        jetbotRig.cameraSpotlight.intensity = effectiveLight ? 11.5 : 0.0;
        (jetbotRig.headlightConeMesh.material as THREE.MeshBasicMaterial).opacity = effectiveLight
          ? 0.13
          : 0.0;

        (jetbotRig.lidarLaserDiscMesh.material as THREE.MeshBasicMaterial).color.setHex(
          isRestored ? 0x22c55e : 0xef4444
        );
        (jetbotRig.lidarLaserDiscMesh.material as THREE.MeshBasicMaterial).opacity =
          currentHorror.lidarPulseActiveTimer > 0 ? 0.22 : 0.04;

        if (currentHorror.lidarPulseActiveTimer > 0 && !isRestored) {
          sonarPulseRing.visible = true;
          const progress = 1 - currentHorror.lidarPulseActiveTimer / 1.5;
          const scale = 0.8 + progress * 15.0;
          sonarPulseRing.position.set(bot.x, 0.05, bot.z);
          sonarPulseRing.scale.set(scale, scale, 1);
          sonarPulseMat.opacity = Math.max(0, (1 - progress) * 0.8);
        } else {
          sonarPulseRing.visible = false;
        }

        const activeShake: ScreenShakeSample =
          currentHorror.screenShakeTimer > 0 && !isRestored
            ? computeScreenShakeOffsets(
                currentHorror.screenShakeTimer,
                currentHorror.screenShakeDuration,
                currentHorror.screenShakeIntensity,
                currentHorror.elapsedSeconds
              )
            : {
                active: false,
                decayEnvelope: 0,
                hudOffsetX: 0,
                hudOffsetY: 0,
                hudRotateDeg: 0,
                chromaticShiftPx: 0,
                camOffsetX: 0,
                camOffsetY: 0,
                camOffsetZ: 0,
                camRollRad: 0,
                vignetteOpacity: 0
              };

        jetbotRig.root.position.set(
          bot.x,
          activeShake.active ? Math.abs(activeShake.camOffsetY) * 0.22 : 0,
          bot.z
        );
        jetbotRig.root.rotation.set(
          activeShake.active ? activeShake.camRollRad * 0.9 : 0,
          bot.heading,
          activeShake.active ? activeShake.camRollRad * 1.6 : 0
        );
        jetbotRig.leftWheelMesh.rotation.x = bot.leftWheelAngle;
        jetbotRig.rightWheelMesh.rotation.x = bot.rightWheelAngle;

        wheelDustGroup.visible = true;
        horrorFootprintsGroup.visible = true;
        const horrorBoostActive = kbInput.boost || currentHorror.superBoostTimer > 0;
        updateAndSyncWheelDust(
          bot,
          dt,
          'horror',
          1,
          isRestored,
          horrorBoostActive
        );
        updateAndSyncHorrorFootprints(
          bot,
          dt,
          'horror',
          isRestored,
          horrorBoostActive
        );

        for (const term of currentHorror.terminals) {
          const tm = terminalMeshes[term.id];
          if (tm) {
            const botInside = currentHorror.inSafeZoneTerminalId === term.id;
            if (term.hacked) {
              tm.screenMat.color.setHex(0x22c55e);
              tm.screenMat.emissive.setHex(0x16a34a);
              tm.ringMat.color.setHex(0x22c55e);
              tm.domeMat.color.setHex(0x22c55e);
            } else {
              tm.screenMat.color.setHex(0xf59e0b);
              tm.screenMat.emissive.setHex(0xd97706);
              tm.ringMat.color.setHex(botInside ? 0x38bdf8 : 0xf59e0b);
              tm.domeMat.color.setHex(0x38bdf8);
            }
            tm.domeMat.opacity = isRestored ? 0.03 : botInside ? 0.22 : 0.08;
          }
        }

        exitPortalMat.color.setHex(currentHorror.extractionUnlocked ? 0x22c55e : 0xef4444);

        syncDynamicHorrorEntities(currentHorror, isHardcore && !isRestored);

        const allScannableHorrorObjects = getAllScannableHorrorObjects(currentHorror);

        const showRays = p.showLidarRays3D || (!isRestored && (isHardcore || isMaze));
        lidarRayLines.visible = showRays;
        lidarHitPoints.visible = showRays;
        const lidarRange = currentHorror.lidarPulseActiveTimer > 0 ? 18.0 : 14.0;
        stepRadarSweepAnd3DRays(
          dt,
          bot.x,
          bot.z,
          bot.heading,
          lidarRange,
          HORROR_ARENA_HALF_EXTENT,
          allScannableHorrorObjects,
          currentHorror.traps,
          currentHorror.terminals,
          currentHorror.enemies,
          currentHorror.items,
          true,
          showRays
        );

        let minEnemyDist = 99;
        for (const en of currentHorror.enemies) {
          const d = Math.hypot(bot.x - en.x, bot.z - en.z);
          if (d < minEnemyDist) minEnemyDist = d;
        }

        if (
          p.isPlaying &&
          currentHorror.status === 'playing' &&
          !isRestored &&
          (minEnemyDist < 9.0 || currentHorror.isSpeedDemonChasing)
        ) {
          const interval = currentHorror.isSpeedDemonChasing
            ? 0.28
            : Math.max(0.35, (minEnemyDist / 9.0) * 1.1);
          heartbeatAccum += dt;
          if (heartbeatAccum >= interval) {
            heartbeatAccum = 0;
            soundEngine.playHeartbeat(currentHorror.isSpeedDemonChasing ? 0.95 : 1 - minEnemyDist / 9.5);
          }
        }

        const desiredCamX = bot.x - Math.sin(bot.heading) * 4.1;
        const desiredCamY = 2.75;
        const desiredCamZ = bot.z - Math.cos(bot.heading) * 4.1;
        const desiredTarX = bot.x + Math.sin(bot.heading) * 1.35;
        const desiredTarY = 0.5;
        const desiredTarZ = bot.z + Math.cos(bot.heading) * 1.35;

        const targetOffsetDist = Math.hypot(controls.target.x - bot.x, controls.target.z - bot.z);
        if (modeJustChangedToHorror || resetTriggered || targetOffsetDist > 6.5) {
          snapCameraAndTarget(
            desiredCamX,
            desiredCamY,
            desiredCamZ,
            desiredTarX,
            desiredTarY,
            desiredTarZ
          );
        } else {
          camera.position.lerp(
            new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ),
            1 - Math.exp(-7 * dt)
          );
          controls.target.lerp(
            new THREE.Vector3(desiredTarX, desiredTarY, desiredTarZ),
            1 - Math.exp(-10 * dt)
          );
        }

        drawRadarHud(bot, !isRestored);
        drawHorrorMinimap(currentHorror);

        controls.update();
        if (activeShake.active) {
          camera.position.x += activeShake.camOffsetX;
          camera.position.y += activeShake.camOffsetY;
          camera.position.z += activeShake.camOffsetZ;
          camera.rotation.z += activeShake.camRollRad;
          renderer.render(scene, camera);
          camera.position.x -= activeShake.camOffsetX;
          camera.position.y -= activeShake.camOffsetY;
          camera.position.z -= activeShake.camOffsetZ;
        } else {
          renderer.render(scene, camera);
        }
        afterDraw(tick);
        return;
      }

      jetbotRig.root.rotation.x = 0;
      jetbotRig.root.rotation.z = 0;
      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      pmremGenerator.dispose();
      studioEnvTex.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const { horrorState, appMode } = props;
  const uiShake =
    appMode === 'horror' && horrorState.screenShakeTimer > 0 && !horrorState.worldRestored
      ? computeScreenShakeOffsets(
          horrorState.screenShakeTimer,
          horrorState.screenShakeDuration,
          horrorState.screenShakeIntensity,
          horrorState.elapsedSeconds
        )
      : null;

  const isElectricImpact =
    horrorState.lastDamageSource === 'trap_emp' ||
    horrorState.lastDamageSource === 'trap_stun' ||
    horrorState.lastDamageSource === 'terminal_shock';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070A0F]">
      {/* Full-viewport 3D WebGL Canvas Container with synchronized 2D Screen-Shake & Chromatic Jolt */}
      <div
        ref={containerRef}
        data-testid="jetbot-viewport-canvas-wrapper"
        data-shake-active={uiShake?.active ? 'true' : 'false'}
        className="w-full h-full will-change-transform"
        style={
          uiShake?.active
            ? {
                transform: `translate3d(${uiShake.hudOffsetX}px, ${uiShake.hudOffsetY}px, 0) rotate(${uiShake.hudRotateDeg}deg) scale(${(1 + uiShake.decayEnvelope * 0.024).toFixed(4)})`,
                filter: `contrast(${(1 + uiShake.decayEnvelope * 0.35).toFixed(2)}) saturate(${(1 + uiShake.decayEnvelope * 0.45).toFixed(2)})`
              }
            : undefined
        }
      />

      {/* VISCERAL DAMAGE SCREEN-SHAKE SHOCKWAVE, CHROMATIC FLASH & CRACKED CSI OPTICS OVERLAY */}
      {uiShake?.active && (
        <div
          data-testid="damage-screenshake-overlay"
          data-damage-source={horrorState.lastDamageSource}
          className="fixed inset-0 z-15 pointer-events-none overflow-hidden"
          style={{
            opacity: uiShake.vignetteOpacity,
            background: isElectricImpact
              ? 'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.08) 20%, rgba(234,179,8,0.38) 62%, rgba(220,38,38,0.88) 100%)'
              : 'radial-gradient(circle at 50% 50%, rgba(239,68,68,0.12) 15%, rgba(153,27,27,0.58) 58%, rgba(69,10,10,0.95) 100%)',
            boxShadow: isElectricImpact
              ? 'inset 0 0 90px rgba(250,204,21,0.75), inset 0 0 35px rgba(56,189,248,0.85)'
              : 'inset 0 0 110px rgba(239,68,68,0.9), inset 0 0 40px rgba(255,255,255,0.35)'
          }}
        >
          {/* Cracked CSI Camera Lens & Shockwave Vector Fracture Lines */}
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="none"
            className="w-full h-full opacity-75"
            style={{
              transform: `translate3d(${-uiShake.hudOffsetX * 0.6}px, ${-uiShake.hudOffsetY * 0.6}px, 0)`
            }}
          >
            <g
              stroke={isElectricImpact ? '#fef08a' : '#fca5a5'}
              strokeWidth={1.5 + uiShake.decayEnvelope * 2.5}
              fill="none"
              strokeLinecap="round"
            >
              <path d="M 0 120 L 180 210 L 290 175 L 420 285 M 180 210 L 230 360 L 140 460" />
              <path d="M 1600 760 L 1380 650 L 1240 710 L 1090 610 M 1380 650 L 1320 490 L 1450 380" />
              <path d="M 1520 0 L 1360 155 L 1410 265 M 1360 155 L 1210 190" />
              <path d="M 90 900 L 245 730 L 370 785 M 245 730 L 295 595" />
            </g>
          </svg>

          <div
            className="absolute inset-x-0 h-2 bg-red-500/40"
            style={{ top: `${22 + ((horrorState.elapsedSeconds * 190) % 58)}%` }}
          />
          <div
            className="absolute inset-x-0 h-1 bg-cyan-400/45"
            style={{ top: `${68 - ((horrorState.elapsedSeconds * 230) % 52)}%` }}
          />
        </div>
      )}

      {/* SPEED DEMON HORROR CHASE DARKENING VIGNETTE OVERLAY */}
      {appMode === 'horror' && horrorState.isSpeedDemonChasing && !horrorState.worldRestored && (
        <div
          className="fixed inset-0 z-10 pointer-events-none transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(circle at 50% 55%, rgba(0,0,0,0.05) 18%, rgba(10,0,4,0.82) 56%, rgba(85,0,15,0.96) 100%)'
          }}
        >
          <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-red-950/95 border-2 border-red-500 text-red-100 px-5 py-2 rounded-lg shadow-2xl text-xs font-mono-tech uppercase tracking-widest animate-pulse">
            BÁO ĐỘNG ĐỎ: QUÁI TỐC ĐỘ ĐANG TRUY SÁT! TRỐN VÀO HỐC TRỐN HOẶC DÙNG MẢNH BOOST NGAY!
          </div>
        </div>
      )}

      {/* YELLOW STUN TRAP IMMOBILIZE OVERLAY */}
      {appMode === 'horror' && horrorState.botStunTimer > 0 && !horrorState.worldRestored && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-yellow-950/95 border-2 border-yellow-400 text-yellow-200 px-5 py-2 rounded-lg shadow-2xl text-xs font-mono-tech uppercase tracking-wider">
          BỊ BẪY CHOÁNG VÀNG KHÓA BÁNH! BẤT ĐỘNG CÒN {horrorState.botStunTimer.toFixed(1)} GIÂY!
        </div>
      )}

      {/* Top-Right Sensor Stack: 360° RPLIDAR Sweeping Radar + 2D Tactical Minimap */}
      <div
        className={`${
          appMode === 'sandbox' ? 'absolute top-3 right-3' : 'fixed top-14 right-4'
        } z-20 pointer-events-none flex flex-col items-end gap-2.5`}
      >
        {/* 1. 360° RPLIDAR Sweeping Laser Radar */}
        <div
          data-testid="lidar-radar-hud-card"
          className="bg-[#0B101A]/95 border border-slate-700/80 rounded-lg p-2.5 shadow-2xl w-44"
        >
          <div className="flex items-center justify-between gap-1 mb-1 whitespace-nowrap">
            <span className="text-[10px] font-mono-tech uppercase tracking-wider text-slate-200 font-semibold">
              {appMode === 'horror' ? 'RADAR LIDAR HD' : 'RPLIDAR 360°'}
            </span>
            <span className="text-[10px] font-mono-tech text-[#76B900]">
              {appMode === 'horror' ? 'Khóa 1.1s' : 'Lưu 0.55s'}
            </span>
          </div>
          <canvas
            ref={radarCanvasRef}
            data-testid="lidar-radar-canvas"
            width={312}
            height={312}
            className="w-full h-auto rounded border border-slate-800"
          />
          <div className="mt-1 flex items-center justify-between text-[9px] font-mono-tech text-slate-400">
            <span>{appMode === 'horror' ? '◆ Quái • ▲ Bẫy' : 'Quét 360°'}</span>
            <span>144 Tia HD</span>
          </div>
        </div>

        {/* 2A. 2D Miniature City & VIP Gold Mine Map Overlay (Shown in Lab Driving Mode) */}
        {appMode === 'lab' && (
          <div className="bg-[#0B101A]/95 border border-amber-400/50 rounded-lg p-2.5 shadow-2xl w-44">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono-tech uppercase tracking-wider text-amber-300 font-semibold">
                {props.labCoinState.levelId === 6
                  ? 'MAP HẦM MỎ VIP'
                  : `THÀNH PHỐ LV.${props.labCoinState.levelId}`}
              </span>
              <span className="text-[9px] font-mono-tech text-emerald-400">
                76×76m • Đợt #{props.labCoinState.wave}
              </span>
            </div>
            <canvas
              ref={minimapCanvasRef}
              data-testid="lab-city-minimap-canvas"
              width={312}
              height={312}
              className="w-full h-auto rounded border border-slate-800"
            />
            <div className="mt-1.5 grid grid-cols-2 gap-x-1 gap-y-0.5 text-[9px] font-mono-tech text-slate-300">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#76B900] inline-block" /> JetBot
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" /> Vàng ({props.labCoinState.totalCoins})
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-amber-500 inline-block" /> Shop [F]
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" /> Cổng [F]
              </span>
            </div>
          </div>
        )}

        {/* 2B. 2D Tactical Minimap Overlay (Shown in Nightfall Lab & Maze Horror Mode) */}
        {appMode === 'horror' && (
          <div className="bg-[#0B101A]/95 border border-amber-500/40 rounded-lg p-2.5 shadow-2xl w-44">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono-tech uppercase tracking-wider text-amber-300 font-semibold">
                {horrorState.difficulty === 'maze' ? 'BẢN ĐỒ MÊ CUNG 2D' : 'BẢN ĐỒ LAB 2D'}
              </span>
              <span className="text-[9px] font-mono-tech text-sky-400">48×48m</span>
            </div>
            <canvas
              ref={minimapCanvasRef}
              data-testid="horror-minimap-canvas"
              width={312}
              height={312}
              className="w-full h-auto rounded border border-slate-800"
            />
            <div className="mt-1.5 grid grid-cols-2 gap-x-1 gap-y-0.5 text-[9px] font-mono-tech text-slate-300">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#76B900] inline-block" /> JetBot
              </span>
              <span className="flex items-center gap-1 text-red-300">
                <span className="w-2 h-2 rotate-45 bg-red-500 inline-block" /> ◆ Quái Vật
              </span>
              <span className="flex items-center gap-1 text-amber-300">
                <span className="w-2 h-2 bg-amber-400 inline-block" /> ▲ Bẫy/Trạm
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <span className="w-2 h-2 rounded-full border border-cyan-400 inline-block" /> Tường/Hốc
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

