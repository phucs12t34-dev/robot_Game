import * as THREE from 'three';
import { JETBOT_PARTS, type PartId, type EnemyArchetype } from '../sim/jetbotLogic';

export interface JetBotRig {
  root: THREE.Group;
  partGroups: Record<PartId, THREE.Group>;
  basePositions: Record<PartId, THREE.Vector3>;
  leftWheelMesh: THREE.Object3D;
  rightWheelMesh: THREE.Object3D;
  lidarTurretMesh: THREE.Object3D;
  lidarBeltPulleyMesh: THREE.Object3D;
  coolingFanBlades: THREE.Object3D;
  cameraSpotlight: THREE.SpotLight;
  cameraSpotlightTarget: THREE.Object3D;
  headlightConeMesh: THREE.Mesh;
  lidarLaserDiscMesh: THREE.Mesh;
}

/**
 * Generates high-resolution procedural CanvasTextures for authentic PCB silkscreen,
 * CSI ribbon cable markings, high-contrast rubber tire tread patterns, camera PCB,
 * 18650 Li-ion battery wraps, RPLIDAR top cap, and OLED telemetry display.
 */
function configureCrispTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  isColor: boolean = true
): THREE.CanvasTexture {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createRibbonCableTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // Crisp white FFC insulation base
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 512, 1024);

  // 15 parallel silver-tin laminated conductor traces with specular center highlight
  for (let i = 0; i < 15; i++) {
    const x = 24 + i * 31;
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(x - 1, 0, 16, 1024);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(x, 0, 14, 1024);
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(x + 4, 0, 5, 1024);
  }

  // Blue PET stiffener tape at both ends + gold contact fingers
  ctx.fillStyle = '#0284C7';
  ctx.fillRect(0, 0, 512, 76);
  ctx.fillRect(0, 948, 512, 76);

  ctx.fillStyle = '#EAB308';
  for (let i = 0; i < 15; i++) {
    const x = 24 + i * 31;
    ctx.fillRect(x, 0, 14, 24);
    ctx.fillRect(x, 1000, 14, 24);
  }

  // Authentic AWM 20706 105C 60V VW-1 vertical blue/slate markings
  ctx.save();
  ctx.translate(92, 900);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#0369A1';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  for (let row = 0; row < 4; row++) {
    ctx.fillText('AWM 20706 105C 60V VW-1  E349665  15-PIN CSI-2', 0, row * 108);
  }
  ctx.restore();

  return configureCrispTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

function createPcbSilkscreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // Matte dark solder-mask base with rich contrast
  ctx.fillStyle = '#0B0F17';
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine copper trace routing grid under dark solder mask
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.5;
  for (let i = 32; i < 992; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 36);
    ctx.lineTo(i, 988);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(36, i);
    ctx.lineTo(988, i);
    ctx.stroke();
  }

  // Diagonal differential-pair high-speed MIPI / USB 3.0 trace routing
  ctx.strokeStyle = '#2B3B55';
  ctx.lineWidth = 2.5;
  for (let d = 0; d < 22; d++) {
    ctx.beginPath();
    ctx.moveTo(100 + d * 16, 110);
    ctx.lineTo(250 + d * 16, 260);
    ctx.lineTo(250 + d * 16, 640);
    ctx.stroke();
  }

  // Outer Gold ENIG Perimeter Grounding Trace Border
  ctx.strokeStyle = '#CA8A04';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 984, 984);

  // Gold ENIG corner mounting rings with grounding via arrays
  for (const [cx, cy] of [
    [68, 68],
    [956, 68],
    [68, 956],
    [956, 956]
  ]) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#05070B';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dense Gold ENIG via stitch matrix across the board
  for (let x = 64; x < 960; x += 40) {
    for (let y = 64; y < 960; y += 44) {
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.arc(x, y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#06080E';
      ctx.beginPath();
      ctx.arc(x, y, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crisp White Silkscreen Component Footprints & Labels
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 27px "JetBrains Mono", monospace';
  ctx.fillText('NVIDIA JETSON NANO DEV KIT B01', 235, 476);
  ctx.fillStyle = '#A3E635';
  ctx.fillText('WAVESHARE JETBOT AI KIT REV 2.1', 210, 528);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.fillText('ON    OFF', 108, 880);
  ctx.fillText('BOOT', 44, 690);
  ctx.fillText('RESET', 44, 765);
  ctx.fillText('DC 12.6V', 638, 910);
  ctx.fillText('BAT LEVEL', 808, 915);
  ctx.fillText('BZ1 BUZZER', 768, 745);
  ctx.fillText('J41 40-PIN GPIO HEADER', 336, 790);
  ctx.fillText('J15 PWM FAN', 756, 235);
  ctx.fillText('J13 CAM0 CSI-2', 416, 175);
  ctx.fillText('J49 CAM1 CSI-2', 416, 115);
  ctx.fillText('U1 TB6612FNG', 208, 665);
  ctx.fillText('U2 PCA9685 PWM', 518, 665);
  ctx.fillText('U3 INA219 I2C', 408, 340);

  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText('3V3  5V  SDA  SCL  GND  TXD  RXD  PWM0  PWM1', 246, 735);

  // Silkscreen IC & Connector Outlines
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 3;
  ctx.strokeRect(96, 888, 144, 68);
  ctx.strokeRect(350, 855, 260, 92);
  ctx.strokeRect(675, 850, 120, 102);
  ctx.strokeRect(210, 580, 160, 110);
  ctx.strokeRect(520, 580, 160, 110);

  return configureCrispTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

function createAnodizedChassisTexture(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 1024;
  colorCanvas.height = 1024;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 1024;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Rich NVIDIA Anodized Emerald-Lime Aluminum Base
  const radGrad = cCtx.createRadialGradient(512, 512, 40, 512, 512, 512);
  radGrad.addColorStop(0, '#58C418');
  radGrad.addColorStop(0.65, '#46A712');
  radGrad.addColorStop(1, '#36860B');
  cCtx.fillStyle = radGrad;
  cCtx.fillRect(0, 0, 1024, 1024);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 1024, 1024);

  // Subtle concentric CNC machined toolpath micro-rings
  for (let r = 48; r < 504; r += 8) {
    cCtx.strokeStyle = r % 24 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)';
    cCtx.lineWidth = 1.4;
    cCtx.beginPath();
    cCtx.arc(512, 512, r, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.strokeStyle = r % 16 === 0 ? '#969696' : '#6E6E6E';
    bCtx.lineWidth = 1.5;
    bCtx.beginPath();
    bCtx.arc(512, 512, r, 0, Math.PI * 2);
    bCtx.stroke();
  }

  // Crisp laser-etched alignment crosshair & rim ticks on anodized plate
  cCtx.strokeStyle = 'rgba(240, 253, 244, 0.28)';
  cCtx.lineWidth = 2;
  cCtx.beginPath();
  cCtx.arc(512, 512, 468, 0, Math.PI * 2);
  cCtx.stroke();

  return {
    colorMap: configureCrispTexture(new THREE.CanvasTexture(colorCanvas), maxAnisotropy, true),
    bumpMap: configureCrispTexture(new THREE.CanvasTexture(bumpCanvas), maxAnisotropy, false)
  };
}

function createCameraPcbTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = '#0D131E';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle copper ground plane grid
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  for (let i = 28; i < 484; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 28);
    ctx.lineTo(i, 484);
    ctx.stroke();
  }

  // Gold corner mounting rings on IMX219 board
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 11;
  for (const [cx, cy] of [
    [52, 52],
    [460, 52],
    [52, 460],
    [460, 460]
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Silkscreen labels
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.fillText('IMX219-160 8MP', 132, 48);
  ctx.fillText('SONY CMOS CSI-2', 126, 488);
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#BAE6FD';
  ctx.fillText('C1 C2 R1 R2 U1', 42, 110);
  ctx.fillText('24.000MHz Y1', 324, 110);

  return configureCrispTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

function createBatteryCellTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // Industrial Teal/Blue 18650 Li-ion shrink wrap
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0284C7');
  grad.addColorStop(0.5, '#0369A1');
  grad.addColorStop(1, '#075985');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Metallic negative/positive bands
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 242, 512, 14);

  // Printed white battery specs
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.fillText('INR18650-26E  3.7V  2600mAh', 34, 95);
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#E0F2FE';
  ctx.fillText('9.62Wh  HIGH-DRAIN LI-ION  (+)   (-)', 34, 138);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 56, 460, 110);

  return configureCrispTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

/**
 * Generates both a high-contrast Albedo Texture and a Bump Map Texture for the rubber wheels,
 * reproducing the interlocking S-block and chevron off-road tread pattern from the real JetBot tires.
 */
function createTireTreadTextures(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 1024;
  colorCanvas.height = 256;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Deep recessed tread groove background
  cCtx.fillStyle = '#0D0F14';
  cCtx.fillRect(0, 0, 1024, 256);

  bCtx.fillStyle = '#0A0A0C';
  bCtx.fillRect(0, 0, 1024, 256);

  // Circumferential drainage channels
  cCtx.fillStyle = '#07080B';
  cCtx.fillRect(0, 68, 1024, 14);
  cCtx.fillRect(0, 174, 1024, 14);

  // Draw 16 repeating columns of interlocking S-lugs and shoulder blocks
  const stepX = 64;
  for (let x = 0; x < 1024; x += stepX) {
    // 1. Left Shoulder Notched Tread Block
    cCtx.fillStyle = '#2A2F3A';
    bCtx.fillStyle = '#F4F4F6';
    cCtx.fillRect(x + 6, 8, 46, 56);
    bCtx.fillRect(x + 6, 8, 46, 56);

    // Inner sipes (grooves) inside left shoulder block
    cCtx.fillStyle = '#111318';
    bCtx.fillStyle = '#18181B';
    cCtx.fillRect(x + 22, 8, 10, 34);
    bCtx.fillRect(x + 22, 8, 10, 34);

    cCtx.strokeStyle = '#475569';
    cCtx.lineWidth = 2;
    cCtx.strokeRect(x + 6, 8, 46, 56);

    // 2. Center Interlocking S-Block Pattern
    cCtx.fillStyle = '#303642';
    bCtx.fillStyle = '#FFFFFF';
    cCtx.fillRect(x + 10, 84, 44, 36);
    bCtx.fillRect(x + 10, 84, 44, 36);
    cCtx.fillRect(x + 24, 114, 22, 28);
    bCtx.fillRect(x + 24, 114, 22, 28);
    cCtx.fillRect(x + 14, 136, 44, 34);
    bCtx.fillRect(x + 14, 136, 44, 34);

    // S-block internal sipe notch
    cCtx.fillStyle = '#0E1014';
    bCtx.fillStyle = '#141418';
    cCtx.fillRect(x + 10, 122, 14, 12);
    bCtx.fillRect(x + 10, 122, 14, 12);
    cCtx.fillRect(x + 44, 122, 14, 12);
    bCtx.fillRect(x + 44, 122, 14, 12);

    cCtx.strokeStyle = '#475569';
    cCtx.strokeRect(x + 10, 84, 44, 36);
    cCtx.strokeRect(x + 14, 136, 44, 34);

    // 3. Right Shoulder Notched Tread Block (staggered)
    cCtx.fillStyle = '#2A2F3A';
    bCtx.fillStyle = '#F4F4F6';
    cCtx.fillRect(x + 14, 192, 46, 56);
    bCtx.fillRect(x + 14, 192, 46, 56);

    cCtx.fillStyle = '#111318';
    bCtx.fillStyle = '#18181B';
    cCtx.fillRect(x + 34, 214, 10, 34);
    bCtx.fillRect(x + 34, 214, 10, 34);

    cCtx.strokeStyle = '#475569';
    cCtx.strokeRect(x + 14, 192, 46, 56);
  }

  const colorMap = configureCrispTexture(new THREE.CanvasTexture(colorCanvas), maxAnisotropy, true);
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(3, 1);

  const bumpMap = configureCrispTexture(new THREE.CanvasTexture(bumpCanvas), maxAnisotropy, false);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);

  return { colorMap, bumpMap };
}

function createOledScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText('IP: 192.168.1.104   ETH0: UP', 18, 46);
  ctx.fillStyle = '#A3E635';
  ctx.fillText('BAT: 12.6V 99% | ROS2: ACTIVE', 18, 96);

  return configureCrispTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

function createRplidarTopTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = '#10141D';
  ctx.fillRect(0, 0, 512, 512);

  // Fine concentric CNC lathe grooves
  ctx.strokeStyle = '#252D3D';
  ctx.lineWidth = 2.2;
  for (const r of [42, 74, 108, 142, 174, 206, 238]) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Signature neon-green outer ring
  ctx.strokeStyle = '#76B900';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 220, 0, Math.PI * 2);
  ctx.stroke();

  // Optical 360-degree azimuth tick marks (36 ticks)
  for (let a = 0; a < 36; a++) {
    const rad = (a / 36) * Math.PI * 2;
    const isMajor = a % 3 === 0;
    ctx.strokeStyle = isMajor ? '#E2E8F0' : '#64748B';
    ctx.lineWidth = isMajor ? 3.2 : 1.6;
    const innerR = isMajor ? 188 : 196;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(rad) * innerR, 256 + Math.sin(rad) * innerR);
    ctx.lineTo(256 + Math.cos(rad) * 209, 256 + Math.sin(rad) * 209);
    ctx.stroke();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 46px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RPLIDAR', 256, 234);
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 24px "JetBrains Mono", monospace';
  ctx.fillText('SLAMTEC A1M8 • 360° 12M', 256, 276);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 19px "JetBrains Mono", monospace';
  ctx.fillText('▲ CLASS 1 LASER PRODUCT', 256, 324);

  return configureCrispTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

/**
 * Helper to create a detailed Phillips Pan-Head M3 Screw with washer & '+' cross slot.
 */
function createPhillipsScrew(
  headMat: THREE.Material,
  slotMat: THREE.Material,
  radius: number = 0.024
): THREE.Group {
  const g = new THREE.Group();
  const washer = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.22, radius * 1.22, radius * 0.16, 16),
    headMat
  );
  washer.position.y = -radius * 0.18;
  g.add(washer);

  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius, radius * 0.55, 16),
    headMat
  );
  g.add(head);

  const slot1 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.25, radius * 0.18, radius * 0.22),
    slotMat
  );
  slot1.position.y = radius * 0.26;
  const slot2 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 0.22, radius * 0.18, radius * 1.25),
    slotMat
  );
  slot2.position.y = radius * 0.26;
  g.add(slot1, slot2);
  return g;
}

/**
 * Helper to create a realistic Surface-Mount (SMD 0603/0805) Ceramic Capacitor or Resistor
 * with silver solder end-caps.
 */
function createSmdPassiveComponent(
  bodyMat: THREE.Material,
  solderMat: THREE.Material,
  length: number = 0.028,
  width: number = 0.014,
  height: number = 0.012
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(length * 0.64, height, width), bodyMat);
  const capL = new THREE.Mesh(
    new THREE.BoxGeometry(length * 0.2, height * 1.04, width * 1.04),
    solderMat
  );
  capL.position.x = -length * 0.38;
  const capR = new THREE.Mesh(
    new THREE.BoxGeometry(length * 0.2, height * 1.04, width * 1.04),
    solderMat
  );
  capR.position.x = length * 0.38;
  g.add(body, capL, capR);
  return g;
}

/**
 * Helper to create a detailed Gull-Wing SMD Integrated Circuit (SOIC / QFN / Motor Driver IC)
 * with visible silver metal pins along its sides and a laser-etched orientation dot.
 */
function createDetailedIcChip(
  width: number,
  depth: number,
  pinsPerSide: number,
  packageMat: THREE.Material,
  pinMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, 0.024, depth), packageMat);
  body.position.y = 0.012;
  g.add(body);

  // Pin-1 orientation dimple
  const dot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.004, 10),
    pinMat
  );
  dot.position.set(-width * 0.32, 0.025, -depth * 0.32);
  g.add(dot);

  // Gull-wing pins along left & right edges
  for (let i = 0; i < pinsPerSide; i++) {
    const pz = -((pinsPerSide - 1) / 2) * (depth / (pinsPerSide + 1)) + i * (depth / (pinsPerSide + 1));
    for (const side of [-1, 1]) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.007), pinMat);
      pin.position.set(side * (width * 0.5 + 0.008), 0.006, pz);
      g.add(pin);
    }
  }
  return g;
}

/**
 * Helper to create a detailed multi-pin JST / Dupont wiring connector housing with crimp pins & latch ribs.
 */
function createWiringConnectorPlug(
  pins: number,
  housingMat: THREE.Material,
  pinMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const width = pins * 0.022 + 0.016;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, 0.044, 0.06), housingMat);
  g.add(body);

  // Top locking latch ridge & side guide ribs
  const latch = new THREE.Mesh(new THREE.BoxGeometry(width * 0.65, 0.014, 0.042), housingMat);
  latch.position.set(0, 0.026, 0);
  g.add(latch);

  // Visible metallic crimp terminal windows & internal pins
  for (let i = 0; i < pins; i++) {
    const px = -((pins - 1) * 0.022) / 2 + i * 0.022;
    const crimp = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.015, 0.03), pinMat);
    crimp.position.set(px, 0.018, 0.006);
    g.add(crimp);
  }
  return g;
}

/**
 * Builds the circular green anodized aluminum base plate with left/right rectangular cutouts
 * for the two drive wheels.
 */
function createSlottedCircularChassisGeometry(radius: number, thickness: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const segments = 96;

  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    let x = Math.cos(theta) * radius;
    const y = Math.sin(theta) * radius;

    if (Math.abs(y) < 0.345) {
      if (x > 0.54) x = 0.54;
      if (x < -0.54) x = -0.54;
    }

    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012
  };

  const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geom.rotateX(Math.PI / 2);
  geom.center();
  return geom;
}

/**
 * Builds the ultra-detailed, CAD-grade multi-part 3D NVIDIA JetBot Nano model.
 */
export function createJetBotModel(maxAnisotropy: number = 4): JetBotRig {
  const root = new THREE.Group();
  root.name = 'JetBotRoot';

  const partGroups = {} as Record<PartId, THREE.Group>;
  const basePositions = {} as Record<PartId, THREE.Vector3>;

  for (const part of JETBOT_PARTS) {
    const g = new THREE.Group();
    g.name = part.id;
    g.userData.partId = part.id;
    partGroups[part.id] = g;
    basePositions[part.id] = new THREE.Vector3(0, 0, 0);
    root.add(g);
  }

  // Shared Studio PBR Materials with High-Clarity Specular & Anisotropic Texture Detail
  const { colorMap: anodizedColorTex, bumpMap: anodizedBumpTex } =
    createAnodizedChassisTexture(maxAnisotropy);
  const greenAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: anodizedColorTex,
    bumpMap: anodizedBumpTex,
    bumpScale: 0.008,
    metalness: 0.78,
    roughness: 0.2,
    envMapIntensity: 1.45
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.94,
    roughness: 0.14,
    envMapIntensity: 1.5
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.92,
    roughness: 0.18,
    envMapIntensity: 1.4
  });

  const smdCapacitorTanMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.15,
    roughness: 0.45
  });

  const chromeSteelMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.95,
    roughness: 0.12,
    envMapIntensity: 1.55
  });

  const brushedMotorSteelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.24,
    envMapIntensity: 1.35
  });

  const pcbSilkscreenTex = createPcbSilkscreenTexture(maxAnisotropy);
  const darkPcbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pcbSilkscreenTex,
    metalness: 0.28,
    roughness: 0.48,
    envMapIntensity: 1.2
  });

  const camPcbTex = createCameraPcbTexture(maxAnisotropy);
  const camPcbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: camPcbTex,
    metalness: 0.3,
    roughness: 0.44,
    envMapIntensity: 1.2
  });

  const plainDarkPcbMat = new THREE.MeshStandardMaterial({
    color: 0x151922,
    metalness: 0.28,
    roughness: 0.52
  });

  const greenSomPcbMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    metalness: 0.34,
    roughness: 0.42
  });

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    metalness: 0.2,
    roughness: 0.68
  });

  const icPackageMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    metalness: 0.25,
    roughness: 0.4
  });

  const whitePlasticMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.08,
    roughness: 0.36
  });

  const blackConnectorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.24,
    roughness: 0.42
  });

  const heatsinkBlackMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    metalness: 0.82,
    roughness: 0.24,
    envMapIntensity: 1.35
  });

  const blueRimMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.9,
    roughness: 0.14,
    envMapIntensity: 1.5
  });

  // High-definition textured & bump-mapped rubber tire material
  const { colorMap: tireColorTex, bumpMap: tireBumpTex } = createTireTreadTextures(maxAnisotropy);
  const rubberTireMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tireColorTex,
    metalness: 0.08,
    roughness: 0.78,
    bumpMap: tireBumpTex,
    bumpScale: 0.065
  });

  const lugRubberMat = new THREE.MeshStandardMaterial({
    color: 0x242830,
    metalness: 0.06,
    roughness: 0.82
  });

  // ==========================================================================
  // 1. CHASSIS GROUP (Green Circular Anodized Base + Grommet Slots + 18 Screws + Standoffs)
  // ==========================================================================
  const chassisGroup = partGroups.chassis;
  const discGeom = createSlottedCircularChassisGeometry(0.92, 0.038);
  const discMesh = new THREE.Mesh(discGeom, greenAnodizedMat);
  discMesh.position.y = 0.24;
  discMesh.castShadow = true;
  discMesh.receiveShadow = true;
  chassisGroup.add(discMesh);

  // Chamfered Black Rubber Grommet Collars around Central Cable Routing Slots
  for (const zSlot of [0.32, -0.32]) {
    const slotHole = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.044, 0.18),
      matteBlackMat
    );
    slotHole.position.set(0, 0.24, zSlot);
    chassisGroup.add(slotHole);

    const grommetRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.132, 0.048, 0.202),
      blackConnectorMat
    );
    grommetRim.position.set(0, 0.24, zSlot);
    chassisGroup.add(grommetRim);
  }

  // Under-chassis Front Neon Accent Diffuser Bar
  const underLedBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.016, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x76b900 })
  );
  underLedBar.position.set(0, 0.215, 0.78);
  chassisGroup.add(underLedBar);

  const lowerStandoffCoords: [number, number][] = [
    [-0.38, 0.42],
    [0.38, 0.42],
    [-0.38, -0.42],
    [0.38, -0.42]
  ];
  const standoffHexGeom = new THREE.CylinderGeometry(0.026, 0.026, 0.2, 6);
  for (const [sx, sz] of lowerStandoffCoords) {
    const pillar = new THREE.Mesh(standoffHexGeom, brassMat);
    pillar.position.set(sx, 0.35, sz);
    chassisGroup.add(pillar);

    const topScrew = createPhillipsScrew(chromeSteelMat, matteBlackMat, 0.026);
    topScrew.position.set(sx, 0.264, sz);
    chassisGroup.add(topScrew);

    const bottomNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.022, 6),
      brassMat
    );
    bottomNut.position.set(sx, 0.212, sz);
    chassisGroup.add(bottomNut);
  }

  const extraChassisScrews: [number, number][] = [
    [-0.1, 0.68],
    [0.1, 0.68],
    [-0.1, -0.68],
    [0.1, -0.68],
    [-0.16, 0.16],
    [0.16, 0.16],
    [-0.16, -0.16],
    [0.16, -0.16],
    [-0.44, 0.24],
    [0.44, 0.24],
    [-0.44, -0.24],
    [0.44, -0.24]
  ];
  for (const [scx, scz] of extraChassisScrews) {
    const sc = createPhillipsScrew(chromeSteelMat, matteBlackMat, 0.022);
    sc.position.set(scx, 0.263, scz);
    chassisGroup.add(sc);
  }

  // ==========================================================================
  // 2. DRIVE MOTORS, HALL ENCODERS & TEXTURED TREAD OFF-ROAD WHEELS (`MOD-04`)
  // ==========================================================================
  const motorsGroup = partGroups.drive_motors;
  const leftWheelHolder = new THREE.Group();
  leftWheelHolder.position.set(-0.71, 0.24, 0);
  const rightWheelHolder = new THREE.Group();
  rightWheelHolder.position.set(0.71, 0.24, 0);
  motorsGroup.add(leftWheelHolder, rightWheelHolder);

  function buildUltraDetailedOffRoadWheel(isLeft: boolean): THREE.Group {
    const wg = new THREE.Group();

    // Base rubber tire cylinder with high-contrast S-lug tread texture + bump map
    const tireGeom = new THREE.CylinderGeometry(0.24, 0.24, 0.205, 48);
    tireGeom.rotateZ(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeom, rubberTireMat);
    tire.castShadow = true;
    wg.add(tire);

    // Molded Sidewall Shoulder Rings & Bead Ribs
    for (const sideX of [-0.095, 0.095]) {
      const sidewall = new THREE.Mesh(
        new THREE.TorusGeometry(0.212, 0.03, 14, 36),
        lugRubberMat
      );
      sidewall.rotation.y = Math.PI / 2;
      sidewall.position.x = sideX;
      wg.add(sidewall);

      const beadRib = new THREE.Mesh(
        new THREE.TorusGeometry(0.184, 0.008, 10, 36),
        matteBlackMat
      );
      beadRib.rotation.y = Math.PI / 2;
      beadRib.position.x = sideX * 1.05;
      wg.add(beadRib);
    }

    // 3D Sculpted Interlocking S-Lugs & Shoulder Tread Blocks around the tire circumference (28 rows)
    const numLugRows = 28;
    for (let i = 0; i < numLugRows; i++) {
      const ang = (i / numLugRows) * Math.PI * 2;
      const r = 0.242;
      const ly = Math.cos(ang) * r;
      const lz = Math.sin(ang) * r;

      const leftShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.018, 0.032), lugRubberMat);
      leftShoulder.position.set(-0.068, ly, lz);
      leftShoulder.rotation.x = -ang;
      leftShoulder.rotation.y = i % 2 === 0 ? 0.18 : -0.18;
      wg.add(leftShoulder);

      const centerSLug = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.019, 0.028), lugRubberMat);
      centerSLug.position.set(i % 2 === 0 ? -0.01 : 0.01, ly, lz);
      centerSLug.rotation.x = -ang;
      centerSLug.rotation.y = i % 2 === 0 ? -0.38 : 0.38;
      wg.add(centerSLug);

      const rightShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.018, 0.032), lugRubberMat);
      rightShoulder.position.set(0.068, ly, lz);
      rightShoulder.rotation.x = -ang;
      rightShoulder.rotation.y = i % 2 === 0 ? -0.18 : 0.18;
      wg.add(rightShoulder);
    }

    // Metallic Anodized Blue Outer Rim Barrel & Lip Ring
    const rimBarrelGeom = new THREE.CylinderGeometry(0.175, 0.175, 0.208, 36, 1, true);
    rimBarrelGeom.rotateZ(Math.PI / 2);
    const rimBarrel = new THREE.Mesh(rimBarrelGeom, blueRimMat);
    wg.add(rimBarrel);

    const outerFaceX = isLeft ? -0.098 : 0.098;
    const rimLip = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.014, 14, 36), blueRimMat);
    rimLip.rotation.y = Math.PI / 2;
    rimLip.position.x = outerFaceX;
    wg.add(rimLip);

    // Deep dark inner wheel cavity disc + ventilated brake-disc style rotor detail
    const innerCavityGeom = new THREE.CylinderGeometry(0.168, 0.168, 0.16, 24);
    innerCavityGeom.rotateZ(Math.PI / 2);
    const innerCavity = new THREE.Mesh(innerCavityGeom, matteBlackMat);
    wg.add(innerCavity);

    // 10-Spoke Split-V Anodized Blue Spokes
    for (let s = 0; s < 10; s++) {
      const angle = (s / 10) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.155), blueRimMat);
      spoke.position.set(
        outerFaceX * 0.88,
        Math.cos(angle) * 0.095,
        Math.sin(angle) * 0.095
      );
      spoke.rotation.x = -angle;
      spoke.rotation.z = (s % 2 === 0 ? 1 : -1) * 0.12;
      wg.add(spoke);
    }

    // Center Blue Hub Boss + Silver M3 Retaining Screw & Washer
    const centerBossGeom = new THREE.CylinderGeometry(0.048, 0.054, 0.04, 20);
    centerBossGeom.rotateZ(Math.PI / 2);
    const centerBoss = new THREE.Mesh(centerBossGeom, blueRimMat);
    centerBoss.position.x = outerFaceX * 0.85;
    wg.add(centerBoss);

    const hubBoltGeom = new THREE.CylinderGeometry(0.022, 0.022, 0.048, 6);
    hubBoltGeom.rotateZ(Math.PI / 2);
    const hubBolt = new THREE.Mesh(hubBoltGeom, chromeSteelMat);
    hubBolt.position.x = outerFaceX * 0.92;
    wg.add(hubBolt);

    // Long Brass Hex Coupling Shaft + Black Set-Screw + D-Shaft Collar
    const couplerGeom = new THREE.CylinderGeometry(0.044, 0.044, 0.18, 6);
    couplerGeom.rotateZ(Math.PI / 2);
    const coupler = new THREE.Mesh(couplerGeom, brassMat);
    coupler.position.x = isLeft ? 0.135 : -0.135;
    wg.add(coupler);

    const setScrew = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.058, 10),
      matteBlackMat
    );
    setScrew.position.set(isLeft ? 0.14 : -0.14, 0.028, 0);
    wg.add(setScrew);

    return wg;
  }

  const leftWheelMesh = buildUltraDetailedOffRoadWheel(true);
  const rightWheelMesh = buildUltraDetailedOffRoadWheel(false);
  leftWheelHolder.add(leftWheelMesh);
  rightWheelHolder.add(rightWheelMesh);

  // JGA25-370 Stepped Dual DC Geared Motors, Green L-Bracket Mounts, Copper Windings & Hall Encoders
  for (const sign of [-1, 1]) {
    const motorAssembly = new THREE.Group();

    // CNC Green Anodized Motor Mounting Bracket (Vertical Faceplate + Upper Chassis Tab)
    const verticalMountPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.21, 0.23),
      greenAnodizedMat
    );
    verticalMountPlate.position.set(sign * 0.525, 0.135, 0);
    motorAssembly.add(verticalMountPlate);

    const topMountFlange = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.018, 0.23),
      greenAnodizedMat
    );
    topMountFlange.position.set(sign * 0.475, 0.215, 0);
    motorAssembly.add(topMountFlange);

    // 4 M3 Mounting Screws on the green faceplate
    for (const [my, mz] of [
      [0.19, 0.08],
      [0.19, -0.08],
      [0.07, 0.08],
      [0.07, -0.08]
    ]) {
      const mBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.032, 6),
        chromeSteelMat
      );
      mBolt.rotation.z = Math.PI / 2;
      mBolt.position.set(sign * 0.535, my, mz);
      motorAssembly.add(mBolt);
    }

    // Brass Output Shaft Bearing Boss
    const shaftBushingGeom = new THREE.CylinderGeometry(0.038, 0.038, 0.035, 18);
    shaftBushingGeom.rotateZ(Math.PI / 2);
    const shaftBushing = new THREE.Mesh(shaftBushingGeom, brassMat);
    shaftBushing.position.set(sign * 0.54, 0.13, 0);
    motorAssembly.add(shaftBushing);

    // 25mm Stepped Metal Spur-Gearbox Barrel + Machined Seam Rings
    const gearboxGeom = new THREE.CylinderGeometry(0.112, 0.112, 0.17, 32);
    gearboxGeom.rotateZ(Math.PI / 2);
    const gearbox = new THREE.Mesh(gearboxGeom, brushedMotorSteelMat);
    gearbox.position.set(sign * 0.43, 0.13, 0);
    motorAssembly.add(gearbox);

    for (const gx of [0.36, 0.43, 0.49]) {
      const seamRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.1125, 0.003, 8, 32),
        matteBlackMat
      );
      seamRing.rotation.y = Math.PI / 2;
      seamRing.position.set(sign * gx, 0.13, 0);
      motorAssembly.add(seamRing);
    }

    // 370 Brushed DC Motor Can + Visible Internal Copper Armature Coils through Cooling Slots!
    const dcBodyGeom = new THREE.CylinderGeometry(0.098, 0.098, 0.19, 32);
    dcBodyGeom.rotateZ(Math.PI / 2);
    const dcBody = new THREE.Mesh(dcBodyGeom, chromeSteelMat);
    dcBody.position.set(sign * 0.25, 0.13, 0);
    motorAssembly.add(dcBody);

    const internalCopperCoil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.06, 20),
      copperMat
    );
    internalCopperCoil.rotation.z = Math.PI / 2;
    internalCopperCoil.position.set(sign * 0.21, 0.13, 0);
    motorAssembly.add(internalCopperCoil);

    // Rear Quadrature Hall-Effect Magnetic Encoder PCB + Neodymium Magnetic Ring + Hall Sensors
    const encoderPcbGeom = new THREE.CylinderGeometry(0.102, 0.102, 0.024, 28);
    encoderPcbGeom.rotateZ(Math.PI / 2);
    const encoderPcb = new THREE.Mesh(encoderPcbGeom, greenSomPcbMat);
    encoderPcb.position.set(sign * 0.145, 0.13, 0);
    motorAssembly.add(encoderPcb);

    // 2 Brass Solder Terminals for Motor +/- Power
    for (const tz of [-0.055, 0.055]) {
      const solderLug = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.018, 0.012),
        copperMat
      );
      solderLug.position.set(sign * 0.13, 0.19, tz);
      motorAssembly.add(solderLug);
    }

    // Dual Hall-Effect Sensor ICs (`U1`, `U2`) on Encoder Disc
    for (const hz of [-0.04, 0.04]) {
      const hallIc = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.024, 0.018),
        icPackageMat
      );
      hallIc.position.set(sign * 0.128, 0.16, hz);
      motorAssembly.add(hallIc);
    }

    const magDiskGeom = new THREE.CylinderGeometry(0.054, 0.054, 0.034, 20);
    magDiskGeom.rotateZ(Math.PI / 2);
    const magDisk = new THREE.Mesh(magDiskGeom, matteBlackMat);
    magDisk.position.set(sign * 0.118, 0.13, 0);
    motorAssembly.add(magDisk);

    // 6-Pin White JST PH2.0 Connector on the Motor Encoder + 6 Individual Colored Wires
    const jstPlug = createWiringConnectorPlug(6, whitePlasticMat, chromeSteelMat);
    jstPlug.rotation.y = Math.PI / 2;
    jstPlug.position.set(sign * 0.14, 0.082, sign * 0.045);
    motorAssembly.add(jstPlug);

    const targetSlotZ = sign < 0 ? 0.32 : -0.32;
    const encoderWireColors = [0xef4444, 0x18181b, 0xfacc15, 0x22c55e, 0x3b82f6, 0xf8fafc];
    encoderWireColors.forEach((wHex, wIdx) => {
      const offset = (wIdx - 2.5) * 0.008;
      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.14, 0.082, sign * 0.045 + offset),
        new THREE.Vector3(sign * 0.08, 0.068 + offset * 0.3, targetSlotZ * 0.65),
        new THREE.Vector3(offset, 0.15, targetSlotZ),
        new THREE.Vector3(offset, 0.45, targetSlotZ)
      ]);
      const cableTube = new THREE.Mesh(
        new THREE.TubeGeometry(cableCurve, 20, 0.0048, 6, false),
        new THREE.MeshStandardMaterial({ color: wHex, roughness: 0.4 })
      );
      motorAssembly.add(cableTube);
    });

    motorsGroup.add(motorAssembly);
  }

  // ==========================================================================
  // 3. FRONT & REAR 360° SWIVEL STEEL CASTER WHEELS (`MOD-06`)
  // ==========================================================================
  const castersGroup = partGroups.caster_wheels;
  for (const zPos of [0.68, -0.68]) {
    const casterUnit = new THREE.Group();
    casterUnit.position.set(0, 0.12, zPos);

    // Stamped Chrome Steel Top Mounting Plate with Beveled Corners
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.22), chromeSteelMat);
    plate.position.y = 0.095;
    casterUnit.add(plate);

    // 4 Corner M3 Hex Bolts, Washers & Lock Nuts
    for (const [bx, bz] of [
      [-0.075, -0.075],
      [0.075, -0.075],
      [-0.075, 0.075],
      [0.075, 0.075]
    ]) {
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.036, 6), chromeSteelMat);
      nut.position.set(bx, 0.095, bz);
      casterUnit.add(nut);
    }

    // Swivel Ball-Bearing Cup Housing + 16 Visible Chrome Steel Ball Bearings in Raceway!
    const bearingCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.084, 0.074, 0.032, 24),
      chromeSteelMat
    );
    bearingCup.position.y = 0.072;
    casterUnit.add(bearingCup);

    for (let b = 0; b < 16; b++) {
      const ba = (b / 16) * Math.PI * 2;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), chromeSteelMat);
      ball.position.set(Math.cos(ba) * 0.074, 0.062, Math.sin(ba) * 0.074);
      casterUnit.add(ball);
    }

    // Twin Stamped Steel Fork Yoke Arms + Stiffening Ribs
    for (const sideX of [-0.048, 0.048]) {
      const forkArm = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.122, 0.078), chromeSteelMat);
      forkArm.position.set(sideX, 0.01, -0.025);
      forkArm.rotation.x = 0.28;
      casterUnit.add(forkArm);
    }

    // Polyurethane Twin-Groove Roller Wheel + White Nylon Hub + Stainless Axle Bolt & Lock Nut
    const rollerGeom = new THREE.CylinderGeometry(0.08, 0.08, 0.064, 28);
    rollerGeom.rotateZ(Math.PI / 2);
    const roller = new THREE.Mesh(
      rollerGeom,
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.15 })
    );
    roller.position.set(0, -0.04, -0.04);
    casterUnit.add(roller);

    for (const gx of [-0.016, 0.016]) {
      const groove = new THREE.Mesh(
        new THREE.TorusGeometry(0.079, 0.003, 8, 24),
        matteBlackMat
      );
      groove.rotation.y = Math.PI / 2;
      groove.position.set(gx, -0.04, -0.04);
      casterUnit.add(groove);
    }

    const innerHubGeom = new THREE.CylinderGeometry(0.046, 0.046, 0.068, 20);
    innerHubGeom.rotateZ(Math.PI / 2);
    const innerHub = new THREE.Mesh(innerHubGeom, whitePlasticMat);
    innerHub.position.set(0, -0.04, -0.04);
    casterUnit.add(innerHub);

    const axleBoltGeom = new THREE.CylinderGeometry(0.016, 0.016, 0.125, 12);
    axleBoltGeom.rotateZ(Math.PI / 2);
    const axleBolt = new THREE.Mesh(axleBoltGeom, chromeSteelMat);
    axleBolt.position.set(0, -0.04, -0.04);
    casterUnit.add(axleBolt);

    for (const nx of [-0.062, 0.062]) {
      const axleNut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.016, 6),
        chromeSteelMat
      );
      axleNut.rotation.z = Math.PI / 2;
      axleNut.position.set(nx, -0.04, -0.04);
      casterUnit.add(axleNut);
    }

    castersGroup.add(casterUnit);
  }

  // ==========================================================================
  // 4. WAVESHARE EXPANSION BOARD, SMD COMPONENTS & 3-CELL 18650 BATTERY HOLDER (`MOD-07`)
  // ==========================================================================
  const expGroup = partGroups.expansion_power;

  const expPcb = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.028, 1.04), darkPcbMat);
  expPcb.position.set(0, 0.45, 0);
  expPcb.castShadow = true;
  expGroup.add(expPcb);

  // Under-deck 3-Slot 18650 Battery Holder with Contacts, Springs & Printed Li-Ion Cells
  const batHolderGroup = new THREE.Group();
  batHolderGroup.position.set(0, 0.34, 0.02);

  const batBaseTray = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.7), matteBlackMat);
  batBaseTray.position.y = 0.065;
  batHolderGroup.add(batBaseTray);

  for (const endZ of [-0.34, 0.34]) {
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.024), matteBlackMat);
    endWall.position.set(0, 0, endZ);
    batHolderGroup.add(endWall);
  }

  const batteryCellTex = createBatteryCellTexture(maxAnisotropy);
  const cellMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: batteryCellTex,
    roughness: 0.3,
    metalness: 0.25
  });

  for (const cx of [-0.18, 0, 0.18]) {
    const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.64, 24), cellMat);
    cell.rotation.x = Math.PI / 2;
    cell.position.set(cx, -0.005, 0);
    batHolderGroup.add(cell);

    // Positive Cap Button & White Insulation Ring at +Z end
    const posRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.008, 20),
      whitePlasticMat
    );
    posRing.rotation.x = Math.PI / 2;
    posRing.position.set(cx, -0.005, 0.322);
    const posButton = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.016, 16),
      chromeSteelMat
    );
    posButton.rotation.x = Math.PI / 2;
    posButton.position.set(cx, -0.005, 0.328);
    batHolderGroup.add(posRing, posButton);

    // Negative Helical Steel Contact Spring at -Z end
    for (let sp = 0; sp < 3; sp++) {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.028 - sp * 0.005, 0.004, 8, 16),
        chromeSteelMat
      );
      coil.position.set(cx, -0.005, -0.325 - sp * 0.005);
      batHolderGroup.add(coil);
    }
  }
  expGroup.add(batHolderGroup);

  // Metal Slide Power Switch (ON/OFF)
  const switchBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.042, 0.055), chromeSteelMat);
  switchBody.position.set(-0.34, 0.48, -0.45);
  const switchKnob = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.058, 0.032), matteBlackMat);
  switchKnob.position.set(-0.32, 0.495, -0.45);
  expGroup.add(switchBody, switchKnob);

  // 12.6V DC Barrel Jack with Center Silver Pin
  const dcBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.14), matteBlackMat);
  dcBarrel.position.set(0.28, 0.505, -0.44);
  const dcPin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 12), chromeSteelMat);
  dcPin.rotation.x = Math.PI / 2;
  dcPin.position.set(0.28, 0.505, -0.48);
  expGroup.add(dcBarrel, dcPin);

  // 5V/5A Buck Converter Stage: Shielded 4R7 Power Inductor + 3 Electrolytic Filter Capacitors
  const powerInductor = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.055, 0.11),
    heatsinkBlackMat
  );
  powerInductor.position.set(0.22, 0.49, 0.22);
  expGroup.add(powerInductor);

  for (const [capX, capZ] of [
    [0.36, 0.22],
    [0.36, 0.08],
    [0.22, 0.08]
  ]) {
    const capBase = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.012, 0.072), matteBlackMat);
    capBase.position.set(capX, 0.47, capZ);
    const capCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.068, 20),
      chromeSteelMat
    );
    capCan.position.set(capX, 0.508, capZ);
    const polarityMark = new THREE.Mesh(
      new THREE.CylinderGeometry(0.031, 0.031, 0.004, 16, 1, false, 0, Math.PI),
      matteBlackMat
    );
    polarityMark.position.set(capX, 0.543, capZ);
    expGroup.add(capBase, capCan, polarityMark);
  }

  // 3-LED Green Battery Level Indicator Bar + Red Power Status LED
  for (let l = 0; l < 4; l++) {
    const isPwr = l === 3;
    const ledSmd = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.014, 0.014),
      new THREE.MeshBasicMaterial({ color: isPwr ? 0xef4444 : 0x22c55e })
    );
    ledSmd.position.set(0.41, 0.47, -0.42 + l * 0.035);
    expGroup.add(ledSmd);
  }

  // Detailed White JST PH2.0 Motor & I2C Wiring Connectors on Expansion Board
  for (const [jx, jz, pins] of [
    [-0.42, 0.18, 6],
    [0.42, 0.18, 6],
    [-0.42, -0.18, 4],
    [0.34, -0.22, 4]
  ] as [number, number, number][]) {
    const jstHeader = createWiringConnectorPlug(pins, whitePlasticMat, chromeSteelMat);
    jstHeader.rotation.y = Math.PI / 2;
    jstHeader.position.set(jx, 0.48, jz);
    expGroup.add(jstHeader);
  }

  // BOOT & RESET Tactile Push-Buttons
  for (const bz of [-0.22, -0.33]) {
    const btnBase = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.052), chromeSteelMat);
    btnBase.position.set(-0.44, 0.475, bz);
    const btnCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.04, 12),
      whitePlasticMat
    );
    btnCap.position.set(-0.44, 0.484, bz);
    expGroup.add(btnBase, btnCap);
  }

  // Piezoelectric Active Buzzer with Center Acoustic Hole
  const buzzer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.058, 24),
    matteBlackMat
  );
  buzzer.position.set(0.38, 0.485, -0.32);
  const buzzerHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.062, 16),
    plainDarkPcbMat
  );
  buzzerHole.position.set(0.38, 0.486, -0.32);
  expGroup.add(buzzer, buzzerHole);

  // Detailed Gull-Wing SMD Integrated Circuits (TB6612FNG, PCA9685, INA219)
  for (const [ix, iz, w, d, pins] of [
    [-0.16, -0.32, 0.11, 0.09, 8],
    [0.1, -0.32, 0.12, 0.09, 10],
    [-0.02, 0.32, 0.08, 0.08, 6],
    [-0.24, 0.12, 0.07, 0.07, 5]
  ] as [number, number, number, number, number][]) {
    const chip = createDetailedIcChip(w, d, pins, icPackageMat, chromeSteelMat);
    chip.position.set(ix, 0.464, iz);
    expGroup.add(chip);
  }

  // Array of 16 SMD 0603 Capacitors & Resistors on the Expansion PCB
  for (let s = 0; s < 16; s++) {
    const smd = createSmdPassiveComponent(
      s % 2 === 0 ? smdCapacitorTanMat : matteBlackMat,
      chromeSteelMat
    );
    const row = Math.floor(s / 4);
    const col = s % 4;
    smd.position.set(-0.26 + col * 0.065, 0.468, -0.14 + row * 0.075);
    expGroup.add(smd);
  }

  // 0.91" I2C OLED Display Module with Ribbon Flex & Glass Bezel
  const oledTex = createOledScreenTexture(maxAnisotropy);
  const oledFrame = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.02, 0.105), plainDarkPcbMat);
  oledFrame.position.set(-0.02, 0.468, -0.43);
  expGroup.add(oledFrame);

  const oledMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.082),
    new THREE.MeshBasicMaterial({ map: oledTex })
  );
  oledMesh.rotation.x = -Math.PI / 2;
  oledMesh.position.set(-0.02, 0.479, -0.43);
  expGroup.add(oledMesh);

  // ==========================================================================
  // 5. NVIDIA JETSON NANO DEVELOPER KIT + VISIBLE WIRING CONNECTORS + HEATSINK + FAN (`MOD-01`)
  // ==========================================================================
  const jetsonGroup = partGroups.jetson_nano;

  const nanoPcb = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.026, 0.88), darkPcbMat);
  nanoPcb.position.set(0, 0.56, -0.01);
  jetsonGroup.add(nanoPcb);

  for (const [sx, sz] of [
    [-0.38, 0.42],
    [0.38, 0.42],
    [-0.38, -0.42],
    [0.38, -0.42]
  ]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.095, 6), brassMat);
    s.position.set(sx, 0.51, sz);
    jetsonGroup.add(s);
  }

  // 260-Pin SO-DIMM Slot + Silver Spring Retaining Latches + Green Jetson Nano SOM PCB
  const sodimmSlot = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.056, 0.58), matteBlackMat);
  sodimmSlot.position.set(-0.18, 0.595, 0.04);
  jetsonGroup.add(sodimmSlot);

  // Dual Silver Metal SO-DIMM Ejector Clips flanking the SOM module
  for (const clipZ of [-0.24, 0.32]) {
    const clipArm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.014, 0.018), chromeSteelMat);
    clipArm.position.set(0.08, 0.615, clipZ);
    const clipLatch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.028, 0.028), chromeSteelMat);
    clipLatch.position.set(0.34, 0.618, clipZ);
    jetsonGroup.add(clipArm, clipLatch);
  }

  const somPcb = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.022, 0.48), greenSomPcbMat);
  somPcb.position.set(0.08, 0.615, 0.04);
  jetsonGroup.add(somPcb);

  const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.025, 0.46), brassMat);
  goldEdge.position.set(-0.16, 0.61, 0.04);
  jetsonGroup.add(goldEdge);

  // Tegra X1 SoC Heat-Spreader & 4 LPDDR4 BGA Memory Packages on SOM PCB
  const tegraDie = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.18), chromeSteelMat);
  tegraDie.position.set(0.08, 0.632, 0.04);
  jetsonGroup.add(tegraDie);

  for (const [mx, mz] of [
    [-0.06, -0.12],
    [0.22, -0.12],
    [-0.06, 0.2],
    [0.22, 0.2]
  ]) {
    const ramBga = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.06), icPackageMat);
    ramBga.position.set(mx, 0.63, mz);
    jetsonGroup.add(ramBga);
  }

  // SMD Capacitors & Inductors on Jetson Nano Carrier Board
  for (let c = 0; c < 12; c++) {
    const smd = createSmdPassiveComponent(smdCapacitorTanMat, chromeSteelMat);
    smd.position.set(-0.22 + (c % 3) * 0.045, 0.578, -0.22 + Math.floor(c / 3) * 0.055);
    jetsonGroup.add(smd);
  }

  // Large Black Anodized Aluminum Finned Heatsink with 4 Mounting Ears & Screws
  const heatsinkGroup = new THREE.Group();
  heatsinkGroup.position.set(0.09, 0.642, 0.04);

  const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.036, 0.52), heatsinkBlackMat);
  heatsinkGroup.add(hsBase);

  for (let f = -0.24; f <= 0.24; f += 0.034) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.135, 0.015), heatsinkBlackMat);
    fin.position.set(0, 0.075, f);
    heatsinkGroup.add(fin);
  }
  jetsonGroup.add(heatsinkGroup);

  // 40mm Square PWM Cooling Fan with 4 Corner Phillips Screws & 9 Curved Blades
  const fanFrameGroup = new THREE.Group();
  fanFrameGroup.position.set(0.11, 0.788, 0.04);

  const fanOuterBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.42), matteBlackMat);
  fanFrameGroup.add(fanOuterBox);

  const fanWellRing = new THREE.Mesh(
    new THREE.RingGeometry(0.175, 0.205, 36),
    new THREE.MeshBasicMaterial({ color: 0x090b10, side: THREE.DoubleSide })
  );
  fanWellRing.rotation.x = -Math.PI / 2;
  fanWellRing.position.y = 0.039;
  fanFrameGroup.add(fanWellRing);

  for (const [fx, fz] of [
    [-0.165, -0.165],
    [0.165, -0.165],
    [-0.165, 0.165],
    [0.165, 0.165]
  ]) {
    const fScrew = createPhillipsScrew(chromeSteelMat, matteBlackMat, 0.024);
    fScrew.position.set(fx, 0.04, fz);
    fanFrameGroup.add(fScrew);
  }
  jetsonGroup.add(fanFrameGroup);

  const fanBladesGroup = new THREE.Group();
  fanBladesGroup.position.set(0.11, 0.798, 0.04);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.058, 24), matteBlackMat);
  const fanHubSticker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, 0.06, 20),
    new THREE.MeshStandardMaterial({ color: 0x76b900, roughness: 0.35 })
  );
  fanBladesGroup.add(fanHub, fanHubSticker);

  for (let b = 0; b < 9; b++) {
    const ang = (b / 9) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.01, 0.044), matteBlackMat);
    blade.rotation.y = ang;
    blade.rotation.x = 0.42;
    blade.position.set(Math.cos(ang) * 0.1, 0, Math.sin(ang) * 0.1);
    fanBladesGroup.add(blade);
  }
  jetsonGroup.add(fanBladesGroup);

  // ==========================================================================
  // GRANULAR WIRING CONNECTORS ON THE JETSON NANO (`J15`, `J13`, `J49`, `J41`, `J48`, USB)
  // ==========================================================================
  // 1. J15 4-Pin PWM Fan Wafer Header & Plug on front-right of Jetson Nano
  const j15FanConnector = createWiringConnectorPlug(4, whitePlasticMat, chromeSteelMat);
  j15FanConnector.position.set(0.32, 0.595, 0.33);
  jetsonGroup.add(j15FanConnector);

  // 4-Wire PWM Fan Harness (Black/Red/Yellow/Blue) from Fan Shroud into J15 Connector
  const fanWireColors = [0x18181b, 0xef4444, 0xfacc15, 0x3b82f6];
  fanWireColors.forEach((colHex, wIdx) => {
    const xOff = (wIdx - 1.5) * 0.014;
    const fanLeadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28, 0.78, 0.18 + xOff),
      new THREE.Vector3(0.39, 0.74, 0.26 + xOff),
      new THREE.Vector3(0.37, 0.65, 0.34),
      new THREE.Vector3(0.32 + xOff, 0.61, 0.33)
    ]);
    const fanLead = new THREE.Mesh(
      new THREE.TubeGeometry(fanLeadCurve, 18, 0.006, 6, false),
      new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.4 })
    );
    jetsonGroup.add(fanLead);
  });

  // 2. Dual MIPI CSI-2 Camera ZIF Sockets (`J13 CAM0` & `J49 CAM1`) on Jetson Nano B01
  const j13CsiSocket = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.058, 0.048), whitePlasticMat);
  j13CsiSocket.position.set(0, 0.595, 0.3);
  const j13LatchClip = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.022, 0.054), matteBlackMat);
  j13LatchClip.position.set(0, 0.618, 0.3);
  jetsonGroup.add(j13CsiSocket, j13LatchClip);

  const j49CsiSocket = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.052, 0.044), whitePlasticMat);
  j49CsiSocket.position.set(0, 0.592, 0.375);
  const j49LatchClip = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.02, 0.05), matteBlackMat);
  j49LatchClip.position.set(0, 0.612, 0.375);
  jetsonGroup.add(j49CsiSocket, j49LatchClip);

  // 3. J48 Power Select Jumper Cap (bright yellow shunt jumper) + J28 Micro-USB Port
  const j48Jumper = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.055, 0.048),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 })
  );
  j48Jumper.position.set(-0.22, 0.6, 0.36);
  jetsonGroup.add(j48Jumper);

  const microUsbCage = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.042, 0.095), chromeSteelMat);
  microUsbCage.position.set(-0.37, 0.59, 0.36);
  jetsonGroup.add(microUsbCage);

  // 4. Shielded Metal I/O Ports on Left Side of Jetson Nano + Inserted USB Plug for RPLIDAR
  const hdmiDpCage = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.16), chromeSteelMat);
  hdmiDpCage.position.set(-0.31, 0.635, 0.23);
  const usbStack1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.15), chromeSteelMat);
  usbStack1.position.set(-0.31, 0.655, 0.05);
  const usbStack2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.15), chromeSteelMat);
  usbStack2.position.set(-0.31, 0.655, -0.12);
  const rj45Port = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.17), chromeSteelMat);
  rj45Port.position.set(-0.31, 0.65, -0.3);

  // RJ45 Green & Amber Link/Activity LEDs
  const rjLedGreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.02, 0.024),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  rjLedGreen.position.set(-0.402, 0.71, -0.24);
  const rjLedAmber = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.02, 0.024),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  rjLedAmber.position.set(-0.402, 0.71, -0.36);
  jetsonGroup.add(rjLedGreen, rjLedAmber);

  // Molded Black USB Type-A Connector Plug inserted into USB Stack #1 for the RPLIDAR!
  const usbPlugBoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.048, 0.095), blackConnectorMat);
  usbPlugBoot.position.set(-0.44, 0.68, 0.05);
  const usbPlugMetal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.036, 0.078), chromeSteelMat);
  usbPlugMetal.position.set(-0.38, 0.68, 0.05);
  jetsonGroup.add(usbPlugBoot, usbPlugMetal);

  // Signature Waveshare "WS" Vertical USB Bridge U-Adapter PCB (connecting Jetson Nano lower USB 3.0 port down to Expansion Board!)
  const wsUsbBridgePcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.165, 0.145),
    darkPcbMat
  );
  wsUsbBridgePcb.position.set(-0.435, 0.555, -0.12);
  const wsTopUsbMale = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.036, 0.082), chromeSteelMat);
  wsTopUsbMale.position.set(-0.395, 0.615, -0.12);
  const wsBottomUsbMale = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.036, 0.082), chromeSteelMat);
  wsBottomUsbMale.position.set(-0.395, 0.495, -0.12);
  const wsGoldLogo = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.058, 0.068), brassMat);
  wsGoldLogo.position.set(-0.452, 0.555, -0.12);
  jetsonGroup.add(wsUsbBridgePcb, wsTopUsbMale, wsBottomUsbMale, wsGoldLogo);

  // USB Data Cable from the USB Type-A Plug up to the RPLIDAR UART converter
  const lidarUsbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.5, 0.68, 0.05),
    new THREE.Vector3(-0.54, 0.82, 0.02),
    new THREE.Vector3(-0.34, 0.96, -0.18),
    new THREE.Vector3(-0.18, 1.02, -0.24)
  ]);
  const lidarUsbCable = new THREE.Mesh(
    new THREE.TubeGeometry(lidarUsbCurve, 22, 0.013, 8, false),
    matteBlackMat
  );
  jetsonGroup.add(lidarUsbCable);

  const usbBlueMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
  for (const uz of [0.05, -0.12]) {
    for (const uy of [0.62, 0.68]) {
      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.015, 0.09), usbBlueMat);
      tongue.position.set(-0.315, uy, uz);
      jetsonGroup.add(tongue);
    }
  }
  jetsonGroup.add(hdmiDpCage, usbStack1, usbStack2, rj45Port);

  // 5. 40-Pin Color-Coded GPIO Header (`J41`) + Plugged-In Black Dupont Housing & White JST Connector
  const gpioStrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.06), matteBlackMat);
  gpioStrip.position.set(0.04, 0.585, -0.34);
  jetsonGroup.add(gpioStrip);

  const pinBaseColors = [0xef4444, 0xeab308, 0x22c55e, 0x3b82f6, 0x1e293b];
  for (let i = 0; i < 20; i++) {
    const px = -0.22 + i * 0.024;
    const baseCol = pinBaseColors[Math.floor(i / 4) % pinBaseColors.length];
    const colBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.024, 0.052),
      new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.5 })
    );
    colBlock.position.set(px, 0.59, -0.34);
    jetsonGroup.add(colBlock);

    for (const rowZ of [-0.352, -0.328]) {
      const goldPin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.068, 0.008), brassMat);
      goldPin.position.set(px, 0.622, rowZ);
      jetsonGroup.add(goldPin);
    }
  }

  // Visible Black 6-Pin Dupont Female Connector Block plugged onto GPIO pins 1-6 + White 4-Pin I2C Connector
  const dupontBlock = createWiringConnectorPlug(5, blackConnectorMat, brassMat);
  dupontBlock.position.set(-0.16, 0.645, -0.34);
  jetsonGroup.add(dupontBlock);

  const jstOnJetson = createWiringConnectorPlug(4, whitePlasticMat, chromeSteelMat);
  jstOnJetson.position.set(-0.18, 0.61, -0.12);
  jetsonGroup.add(jstOnJetson);

  // Authentic Red / Yellow / Black / Green I2C & Power Wire Harness looping from GPIO Dupont & JST connectors
  const wirePalette = [0xef4444, 0xfacc15, 0x18181b, 0x22c55e];
  wirePalette.forEach((hex, idx) => {
    const o = idx * 0.016;
    const wireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2 + o, 0.67, -0.34),
      new THREE.Vector3(-0.26 + o, 0.74, -0.26),
      new THREE.Vector3(-0.34, 0.77, -0.05 + o),
      new THREE.Vector3(-0.22, 0.78, 0.14 + o),
      new THREE.Vector3(-0.18 + o, 0.63, -0.12)
    ]);
    const wireMesh = new THREE.Mesh(
      new THREE.TubeGeometry(wireCurve, 28, 0.008, 8, false),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.38 })
    );
    jetsonGroup.add(wireMesh);
  });

  // ==========================================================================
  // 6. FRONT SONY IMX219 8MP WIDE-ANGLE CSI CAMERA (`MOD-03`)
  // ==========================================================================
  const camGroup = partGroups.camera_csi;

  // Green Anodized Aluminum Camera Neck Bracket with side ears & base mounting flange
  const neckShape = new THREE.Shape();
  neckShape.moveTo(-0.145, 0);
  neckShape.lineTo(0.145, 0);
  neckShape.lineTo(0.105, 0.35);
  neckShape.lineTo(-0.105, 0.35);
  neckShape.closePath();

  const neckGeom = new THREE.ExtrudeGeometry(neckShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006
  });
  const neckMesh = new THREE.Mesh(neckGeom, greenAnodizedMat);
  neckMesh.position.set(0, 0.25, 0.68);
  neckMesh.rotation.x = -0.16;
  camGroup.add(neckMesh);

  // Side green bracket ears + Knurled Brass/Silver Thumb Screws + Nylon Lock Washers
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.068), greenAnodizedMat);
    ear.position.set(side * 0.12, 0.56, 0.63);
    camGroup.add(ear);

    const knurledKnob = new THREE.Group();
    knurledKnob.position.set(side * 0.155, 0.56, 0.63);
    const knobCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.065, 20),
      brassMat
    );
    knobCore.rotation.z = Math.PI / 2;
    knurledKnob.add(knobCore);

    for (let k = 0; k < 12; k++) {
      const ka = (k / 12) * Math.PI * 2;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.006, 0.006), chromeSteelMat);
      ridge.position.set(0, Math.cos(ka) * 0.032, Math.sin(ka) * 0.032);
      ridge.rotation.x = -ka;
      knurledKnob.add(ridge);
    }
    camGroup.add(knurledKnob);
  }

  // Silkscreened Camera Square Black PCB (25x24mm) + 3D SMD Passives + Crystal Oscillator + ZIF Connector
  const camPcb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.028), camPcbMat);
  camPcb.position.set(0, 0.56, 0.63);
  camGroup.add(camPcb);

  // 24MHz Silver SMD Crystal Oscillator & LDO Voltage Regulator ICs on Camera PCB
  const camCrystal = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.024, 0.012),
    chromeSteelMat
  );
  camCrystal.position.set(0.088, 0.635, 0.648);
  camGroup.add(camCrystal);

  for (let sc = 0; sc < 8; sc++) {
    const smd = createSmdPassiveComponent(smdCapacitorTanMat, chromeSteelMat, 0.02, 0.01, 0.008);
    smd.rotation.x = Math.PI / 2;
    smd.position.set(sc < 4 ? -0.095 : 0.095, 0.48 + (sc % 4) * 0.042, 0.648);
    camGroup.add(smd);
  }

  const zifHousing = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.04, 0.048), whitePlasticMat);
  zifHousing.position.set(0, 0.662, 0.635);
  const zifLatch = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.018, 0.052), matteBlackMat);
  zifLatch.position.set(0, 0.644, 0.642);
  camGroup.add(zifHousing, zifLatch);

  // ==========================================================================
  // DEFINED MULTI-STAGE WIDE-ANGLE FISHEYE LENS ASSEMBLY (`IMX219-160`)
  // ==========================================================================
  const lensAssembly = new THREE.Group();
  lensAssembly.position.set(0, 0.55, 0.645);

  // Stage 1: Square M12 Lens Holder Base Block + 4 Corner Phillips M2 Screws
  const lensHolderBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.165, 0.165, 0.062),
    matteBlackMat
  );
  lensHolderBase.position.z = 0.022;
  lensAssembly.add(lensHolderBase);

  for (const [lx, ly] of [
    [-0.062, 0.062],
    [0.062, 0.062],
    [-0.062, -0.062],
    [0.062, -0.062]
  ]) {
    const m2 = createPhillipsScrew(chromeSteelMat, matteBlackMat, 0.016);
    m2.rotation.x = Math.PI / 2;
    m2.position.set(lx, ly, 0.055);
    lensAssembly.add(m2);
  }

  // Stage 2: Threaded M12 Cylindrical Inner Barrel with fine metallic thread rings
  const m12Barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.085, 32),
    heatsinkBlackMat
  );
  m12Barrel.rotation.x = Math.PI / 2;
  m12Barrel.position.z = 0.075;
  lensAssembly.add(m12Barrel);

  for (const tz of [0.058, 0.07, 0.082]) {
    const threadRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.0035, 8, 32),
      chromeSteelMat
    );
    threadRing.position.z = tz;
    lensAssembly.add(threadRing);
  }

  // Stage 3: Fluted Focus Lock Ring (24 radial grip ridges)
  const focusRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.084, 0.084, 0.028, 32),
    matteBlackMat
  );
  focusRing.rotation.x = Math.PI / 2;
  focusRing.position.z = 0.098;
  lensAssembly.add(focusRing);

  for (let r = 0; r < 24; r++) {
    const ra = (r / 24) * Math.PI * 2;
    const flute = new THREE.Mesh(
      new THREE.BoxGeometry(0.006, 0.006, 0.026),
      heatsinkBlackMat
    );
    flute.position.set(Math.cos(ra) * 0.084, Math.sin(ra) * 0.084, 0.098);
    flute.rotation.z = ra;
    lensAssembly.add(flute);
  }

  // Stage 4: Conical Flared 160° Wide-Angle Front Bell Housing
  const frontBell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.082, 0.068, 36),
    heatsinkBlackMat
  );
  frontBell.rotation.x = Math.PI / 2;
  frontBell.position.z = 0.142;
  lensAssembly.add(frontBell);

  // Anodized green/silver trim ring around the wide-angle lens barrel
  const accentRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.0045, 12, 36),
    greenAnodizedMat
  );
  accentRing.position.z = 0.145;
  lensAssembly.add(accentRing);

  // Outer Protective Lens Bezel Lip & Stepped Internal Anti-Reflective Baffle Rings
  const outerBezelLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.106, 0.012, 16, 36),
    matteBlackMat
  );
  outerBezelLip.position.z = 0.176;
  lensAssembly.add(outerBezelLip);

  const innerBaffleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.072, 0.104, 36),
    new THREE.MeshStandardMaterial({
      color: 0x090b10,
      roughness: 0.9,
      side: THREE.DoubleSide
    })
  );
  innerBaffleRing.position.z = 0.172;
  lensAssembly.add(innerBaffleRing);

  // Stage 5: Multi-Element Optical Glass Stack (Outer Meniscus Dome + Inner Aperture Stop + IR-Cut Glint)
  const innerApertureRing = new THREE.Mesh(
    new THREE.RingGeometry(0.036, 0.074, 32),
    new THREE.MeshBasicMaterial({ color: 0x020408, side: THREE.DoubleSide })
  );
  innerApertureRing.position.z = 0.158;
  lensAssembly.add(innerApertureRing);

  const irCutGlint = new THREE.Mesh(
    new THREE.CircleGeometry(0.038, 24),
    new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.55,
      metalness: 0.95,
      roughness: 0.05
    })
  );
  irCutGlint.position.z = 0.156;
  lensAssembly.add(irCutGlint);

  // Primary Convex 160° Fisheye Meniscus Glass Dome with Cyan/Sapphire AR Coating
  const outerFisheyeGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.078, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({
      color: 0x082f49,
      metalness: 0.95,
      roughness: 0.03,
      emissive: 0x0284c7,
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.9
    })
  );
  outerFisheyeGlass.rotation.x = Math.PI / 2;
  outerFisheyeGlass.position.z = 0.138;
  lensAssembly.add(outerFisheyeGlass);

  // Specular optical reflection highlight arc on the fisheye dome
  const specularArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.0035, 8, 24, Math.PI * 0.65),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.8 })
  );
  specularArc.rotation.z = 0.6;
  specularArc.position.set(-0.012, 0.014, 0.195);
  lensAssembly.add(specularArc);

  camGroup.add(lensAssembly);

  // White/Blue CSI Ribbon Cable (AWM 20706 105C 60V VW-1) arching from ZIF latch into Jetson J13 CSI slot
  const ribbonTex = createRibbonCableTexture(maxAnisotropy);
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.67, 0.635),
    new THREE.Vector3(0, 0.89, 0.55),
    new THREE.Vector3(0, 0.84, 0.36),
    new THREE.Vector3(0, 0.6, 0.3)
  ]);
  const ribbonPts = ribbonCurve.getPoints(32);
  const ribbonGeom = new THREE.BufferGeometry();
  const ribbonVerts: number[] = [];
  const ribbonUvs: number[] = [];
  const ribbonIndices: number[] = [];
  const halfW = 0.088;

  for (let i = 0; i < ribbonPts.length; i++) {
    const p = ribbonPts[i];
    const v = i / (ribbonPts.length - 1);
    ribbonVerts.push(-halfW, p.y, p.z, halfW, p.y, p.z);
    ribbonUvs.push(0, v, 1, v);
    if (i < ribbonPts.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      ribbonIndices.push(a, b, c, b, d, c);
    }
  }
  ribbonGeom.setAttribute('position', new THREE.Float32BufferAttribute(ribbonVerts, 3));
  ribbonGeom.setAttribute('uv', new THREE.Float32BufferAttribute(ribbonUvs, 2));
  ribbonGeom.setIndex(ribbonIndices);
  ribbonGeom.computeVertexNormals();

  const ribbonMesh = new THREE.Mesh(
    ribbonGeom,
    new THREE.MeshStandardMaterial({
      map: ribbonTex,
      side: THREE.DoubleSide,
      roughness: 0.38,
      metalness: 0.1
    })
  );
  camGroup.add(ribbonMesh);

  // Camera Front Spotlight & Volumetric Cone
  const cameraSpotlight = new THREE.SpotLight(0xe0f2fe, 0, 11, 0.54, 0.45, 1.2);
  cameraSpotlight.position.set(0, 0.55, 0.84);
  cameraSpotlight.castShadow = false;
  const cameraSpotlightTarget = new THREE.Object3D();
  cameraSpotlightTarget.position.set(0, 0.25, 4.5);
  camGroup.add(cameraSpotlight);
  camGroup.add(cameraSpotlightTarget);
  cameraSpotlight.target = cameraSpotlightTarget;

  const coneGeom = new THREE.ConeGeometry(1.65, 4.2, 24, 1, true);
  coneGeom.translate(0, -2.1, 0);
  coneGeom.rotateX(-Math.PI / 2);
  const headlightConeMesh = new THREE.Mesh(
    coneGeom,
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  headlightConeMesh.position.set(0, 0.55, 0.82);
  camGroup.add(headlightConeMesh);

  // ==========================================================================
  // 7. TOP DECK & SLAMTEC RPLIDAR A1M8 360° LASER SCANNER (`MOD-02`)
  // ==========================================================================
  const lidarGroup = partGroups.rplidar;

  for (const [sx, sz] of lowerStandoffCoords) {
    const tallStandoff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6),
      brassMat
    );
    tallStandoff.position.set(sx, 0.76, sz);
    lidarGroup.add(tallStandoff);

    const topDeckScrew = createPhillipsScrew(chromeSteelMat, matteBlackMat, 0.026);
    topDeckScrew.position.set(sx, 0.992, sz);
    lidarGroup.add(topDeckScrew);
  }

  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.032, 0.96), darkPcbMat);
  topDeck.position.set(0, 0.97, 0);
  topDeck.castShadow = true;
  lidarGroup.add(topDeck);

  // Vibration-Damping Rubber Grommet Spacers + M2.5 Brass Inserts under RPLIDAR
  for (const [lx, lz] of [
    [-0.22, 0.24],
    [0.22, 0.24],
    [-0.22, -0.24],
    [0.22, -0.24]
  ]) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.1, 16),
      matteBlackMat
    );
    pillar.position.set(lx, 1.03, lz);
    const brassRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.016, 6),
      brassMat
    );
    brassRing.position.set(lx, 1.0, lz);
    const lidarBolt = createPhillipsScrew(chromeSteelMat, matteBlackMat, 0.022);
    lidarBolt.position.set(lx, 1.106, lz);
    lidarGroup.add(pillar, brassRing, lidarBolt);
  }

  const lidarBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.042, 0.62), matteBlackMat);
  lidarBase.position.set(0, 1.08, 0.02);
  lidarGroup.add(lidarBase);

  // Authentic Green RPLIDAR A1M8 Underside Control PCB + White QR Code Serial Sticker + SMD Electrolytic Cap (visible in Photo 19!)
  const lidarGreenControlPcb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 0.016, 32),
    greenSomPcbMat
  );
  lidarGreenControlPcb.position.set(0, 1.055, 0.06);
  const qrSticker = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.006, 0.095),
    whitePlasticMat
  );
  qrSticker.position.set(0.03, 1.045, 0.08);
  const lidarUnderCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.038, 16),
    chromeSteelMat
  );
  lidarUnderCap.position.set(-0.11, 1.035, -0.02);
  const lidar7PinBottomPlug = createWiringConnectorPlug(7, whitePlasticMat, chromeSteelMat);
  lidar7PinBottomPlug.position.set(-0.04, 1.038, -0.14);
  lidarGroup.add(lidarGreenControlPcb, qrSticker, lidarUnderCap, lidar7PinBottomPlug);

  // CP2102 USB-to-UART Serial Adapter Daughterboard + 7-Pin Wafer Connector on RPLIDAR Base
  const uartAdapterPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.018, 0.16),
    greenSomPcbMat
  );
  uartAdapterPcb.position.set(-0.18, 0.992, -0.26);
  const cp2102Chip = createDetailedIcChip(0.055, 0.055, 5, icPackageMat, chromeSteelMat);
  cp2102Chip.position.set(-0.18, 1.0, -0.26);
  lidarGroup.add(uartAdapterPcb, cp2102Chip);

  const lidarConnector = createWiringConnectorPlug(5, whitePlasticMat, chromeSteelMat);
  lidarConnector.position.set(-0.18, 1.04, -0.24);
  lidarGroup.add(lidarConnector);

  const lidarTurretMesh = new THREE.Group();
  lidarTurretMesh.position.set(0, 1.17, 0.06);

  const puckCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.255, 0.14, 48),
    new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.36, metalness: 0.42 })
  );
  puckCylinder.castShadow = true;
  lidarTurretMesh.add(puckCylinder);

  // Belt groove ring around bottom of spinning turret
  const turretPulleyRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.036, 36),
    heatsinkBlackMat
  );
  turretPulleyRing.position.y = -0.068;
  lidarTurretMesh.add(turretPulleyRing);

  const rplidarTopTex = createRplidarTopTexture(maxAnisotropy);
  const puckTopDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.242, 48),
    new THREE.MeshStandardMaterial({ map: rplidarTopTex, roughness: 0.35, metalness: 0.25 })
  );
  puckTopDisc.rotation.x = -Math.PI / 2;
  puckTopDisc.position.y = 0.071;
  lidarTurretMesh.add(puckTopDisc);

  // Recessed Optical Triangulation Cavity with Dual Angled Barrels (Laser Emitter + CMOS Receiver)
  const eyeSocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.078, 0.055),
    matteBlackMat
  );
  eyeSocket.position.set(0, 0.005, 0.226);
  lidarTurretMesh.add(eyeSocket);

  // Emitter Collimator Brass Ring & Glowing 785nm Infrared Laser Lens
  const emitterCollimator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.048, 20),
    brassMat
  );
  emitterCollimator.rotation.x = Math.PI / 2;
  emitterCollimator.position.set(-0.032, 0.005, 0.232);
  lidarTurretMesh.add(emitterCollimator);

  const laserEmitterLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 18, 18),
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
      roughness: 0.05,
      metalness: 0.92
    })
  );
  laserEmitterLens.position.set(-0.032, 0.005, 0.248);
  lidarTurretMesh.add(laserEmitterLens);

  // Angled CMOS Triangulation Receiver Barrel & Cyan AR Lens
  const receiverBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.048, 20),
    heatsinkBlackMat
  );
  receiverBarrel.rotation.x = Math.PI / 2;
  receiverBarrel.rotation.z = -0.18;
  receiverBarrel.position.set(0.032, 0.005, 0.232);
  lidarTurretMesh.add(receiverBarrel);

  const receiverLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 18, 18),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.0,
      roughness: 0.06,
      metalness: 0.92
    })
  );
  receiverLens.position.set(0.032, 0.005, 0.248);
  lidarTurretMesh.add(receiverLens);

  lidarGroup.add(lidarTurretMesh);

  // Brushless Spindle Motor + Stepped Brass Drive Pulley + Belt
  const lidarBeltPulleyMesh = new THREE.Group();
  lidarBeltPulleyMesh.position.set(0, 1.04, -0.19);
  const silverCan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.11, 28),
    brushedMotorSteelMat
  );
  const brassPulley = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.082, 20), brassMat);
  brassPulley.position.y = 0.095;
  const pulleyFlangeTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.054, 0.008, 20),
    brassMat
  );
  pulleyFlangeTop.position.y = 0.132;
  lidarBeltPulleyMesh.add(silverCan, brassPulley, pulleyFlangeTop);
  lidarGroup.add(lidarBeltPulleyMesh);

  const driveBelt = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.012, 10, 36),
    matteBlackMat
  );
  driveBelt.rotation.x = Math.PI / 2;
  driveBelt.scale.set(0.95, 1.35, 1);
  driveBelt.position.set(0, 1.11, -0.04);
  lidarGroup.add(driveBelt);

  const lidarLaserDiscMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 3.8, 48),
    new THREE.MeshBasicMaterial({
      color: 0x76b900,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  lidarLaserDiscMesh.rotation.x = -Math.PI / 2;
  lidarLaserDiscMesh.position.set(0, 1.17, 0.06);
  lidarGroup.add(lidarLaserDiscMesh);

  // ==========================================================================
  // 8. DUAL REAR WIFI ANTENNAS (RP-SMA + KNURLED COLLAR + COAXIAL U.FL PIGTAILS) (`MOD-08`)
  // ==========================================================================
  const antGroup = partGroups.wifi_antennas;
  for (const side of [-1, 1]) {
    const ax = side * 0.56;
    const az = -0.58;

    // Threaded Brass RP-SMA Bulkhead Post + Hex Nut + Toothed Lock Washer
    const smaThreads = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.09, 16),
      brassMat
    );
    smaThreads.position.set(ax, 0.25, az);
    antGroup.add(smaThreads);

    const smaNut = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.035, 6), brassMat);
    smaNut.position.set(ax, 0.275, az);
    antGroup.add(smaNut);

    const smaWasher = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.01, 18),
      chromeSteelMat
    );
    smaWasher.position.set(ax, 0.26, az);
    antGroup.add(smaWasher);

    // Knurled Gold Coupling Collar with grip ridges
    const knurledCoupler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.042, 16),
      brassMat
    );
    knurledCoupler.position.set(ax, 0.308, az);
    antGroup.add(knurledCoupler);

    // Tapered Black Strain-Relief Base Collar & 90° Swivel Hinge Joint with Metallic Pin
    const baseCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.036, 0.09, 18),
      matteBlackMat
    );
    baseCollar.position.set(ax, 0.355, az);
    antGroup.add(baseCollar);

    const hingeJoint = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.064, 16),
      matteBlackMat
    );
    hingeJoint.rotation.z = Math.PI / 2;
    hingeJoint.position.set(ax, 0.405, az);
    const hingePin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.068, 12),
      chromeSteelMat
    );
    hingePin.rotation.z = Math.PI / 2;
    hingePin.position.set(ax, 0.405, az);
    antGroup.add(hingeJoint, hingePin);

    // High-Gain Omni-Directional Paddle/Whip Mast with Green 2.4G/5G Accent Band
    const whip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.029, 0.94, 20),
      matteBlackMat
    );
    whip.position.set(ax * 1.02, 0.87, az);
    whip.rotation.z = -side * 0.035;
    whip.castShadow = true;
    antGroup.add(whip);

    const freqBandRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.027, 0.035, 18),
      greenAnodizedMat
    );
    freqBandRing.position.set(ax * 1.01, 0.56, az);
    freqBandRing.rotation.z = -side * 0.035;
    antGroup.add(freqBandRing);

    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 14), matteBlackMat);
    tipCap.position.set(ax * 1.05, 1.34, az);
    antGroup.add(tipCap);

    // RG178 Coaxial Pigtail Cable + Gold IPEX / U.FL Snap Connector on Jetson Wireless NIC
    const coaxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax, 0.21, az),
      new THREE.Vector3(ax * 0.88, 0.16, az - 0.12),
      new THREE.Vector3(side * 0.18, 0.38, -0.56),
      new THREE.Vector3(side * 0.08, 0.58, -0.25)
    ]);
    const coaxMesh = new THREE.Mesh(
      new THREE.TubeGeometry(coaxCurve, 24, 0.007, 8, false),
      matteBlackMat
    );
    antGroup.add(coaxMesh);

    const uflGoldPlug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.018, 12),
      brassMat
    );
    uflGoldPlug.position.set(side * 0.08, 0.58, -0.25);
    antGroup.add(uflGoldPlug);
  }

  for (const part of JETBOT_PARTS) {
    const grp = partGroups[part.id];
    grp.traverse((child) => {
      child.userData.partId = part.id;
    });
  }

  return {
    root,
    partGroups,
    basePositions,
    leftWheelMesh,
    rightWheelMesh,
    lidarTurretMesh,
    lidarBeltPulleyMesh,
    coolingFanBlades: fanBladesGroup,
    cameraSpotlight,
    cameraSpotlightTarget,
    headlightConeMesh,
    lidarLaserDiscMesh
  };
}

/**
 * Builds composite procedural 3D models for the Horror Puzzle enemy archetypes.
 */
export function createHorrorEnemyMesh(archetype: EnemyArchetype): THREE.Group {
  const g = new THREE.Group();

  const darkChitinMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.65,
    roughness: 0.32
  });

  const crimsonCoreMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.8,
    roughness: 0.2
  });

  const amberEyeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.6,
    roughness: 0.2
  });

  if (archetype === 'stalker') {
    const torso = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), darkChitinMat);
    torso.position.y = 0.95;
    g.add(torso);

    const acousticDish = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 12, 24), crimsonCoreMat);
    acousticDish.position.set(0, 1.05, 0.26);
    g.add(acousticDish);

    const coreEye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), crimsonCoreMat);
    coreEye.position.set(0, 1.05, 0.28);
    g.add(coreEye);

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.018, 1.05, 8), darkChitinMat);
      leg.position.set(Math.cos(angle) * 0.28, 0.48, Math.sin(angle) * 0.28);
      leg.rotation.z = -Math.cos(angle) * 0.28;
      leg.rotation.x = Math.sin(angle) * 0.28;
      g.add(leg);
    }
  } else if (archetype === 'crawler') {
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), darkChitinMat);
    abdomen.scale.set(1, 0.65, 1.35);
    abdomen.position.set(0, 0.32, -0.1);
    g.add(abdomen);

    for (const sx of [-0.12, 0, 0.12]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), amberEyeMat);
      eye.position.set(sx, 0.36, 0.32);
      g.add(eye);
    }

    for (let l = 0; l < 6; l++) {
      const side = l % 2 === 0 ? -1 : 1;
      const zOff = (Math.floor(l / 2) - 1) * 0.22;
      const limb = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.05), darkChitinMat);
      limb.position.set(side * 0.36, 0.22, zOff);
      limb.rotation.z = side * -0.45;
      g.add(limb);
    }
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 12, 24), darkChitinMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.85;
    g.add(ring);

    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), darkChitinMat);
    sphere.position.y = 0.85;
    g.add(sphere);

    const empCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 2.0
      })
    );
    empCore.position.set(0, 0.85, 0.18);
    g.add(empCore);
  }

  return g;
}
