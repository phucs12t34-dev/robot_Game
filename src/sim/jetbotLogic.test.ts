import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  JETBOT_PARTS,
  stepDifferentialDrive,
  computeTeleopPwm,
  computeLidarScanRays,
  computeLidarHazardLocks,
  LIDAR_HAZARD_LIFETIME,
  createInitialHorrorState,
  stepHorrorGame,
  submitTerminalAnswer,
  triggerLidarBurstPing,
  HORROR_ARENA_HALF_EXTENT,
  TERMINAL_SAFE_RADIUS,
  LAB_DRIVING_OBSTACLES,
  LAB_CITY_LEVELS,
  LAB_SHOP_ITEMS,
  LAB_CITY_SHOP_ZONE,
  LAB_CITY_PORTAL_ZONE,
  createInitialLabCoinArena,
  selectLabCityLevel,
  isLabLevelUnlocked,
  buyLabShopItem,
  computeShopMultipliers,
  stepLabCoinArena,
  DiffDriveState,
  computeScreenShakeOffsets,
  triggerDamageTrauma,
  AMBIENT_SOUND_PROFILES,
  selectAmbientSoundProfile,
  resolveWheelDustTheme,
  stepWheelDustParticles,
  LIDAR_RAY_LIFETIME,
  HORROR_FOOTPRINT_LIFETIME,
  HorrorFootprintStamp,
  stepHorrorFootprints,
  getAllScannableLabObjects,
  getAllScannableHorrorObjects,
  castSingleLidarRay
} from './jetbotLogic.ts';
import {
  BGM_PRESET_TRACKS,
  selectAutoBgmPresetId,
  synthesizePromptTrackWavBytes
} from '../audio/musicGenerator.ts';

describe('NVIDIA JetBot Nano — Pure Kinematics, Radar, Maze, Shards & World Restoration', () => {
  it('defines all 8 CS2N hardware components with real uploaded hardware photos', () => {
    assert.equal(JETBOT_PARTS.length, 8);
    const ids = new Set(JETBOT_PARTS.map((p) => p.id));
    assert.ok(ids.has('jetson_nano'));
    assert.ok(ids.has('rplidar'));
    for (const part of JETBOT_PARTS) {
      assert.ok(Array.isArray(part.realPhotos) && part.realPhotos.length >= 1, `${part.id} must have realPhotos`);
      for (const photo of part.realPhotos) {
        assert.ok(photo.url.startsWith('/assets/aistudio/'), `Photo URL ${photo.url} must point to uploaded assets`);
        assert.ok(photo.captionVi.length > 10);
      }
    }
  });

  it('spawns 36 Gold Coins across the 76x76m Miniature City outside of the 24 City Obstacles and awards combo points', () => {
    assert.equal(LAB_DRIVING_OBSTACLES.length, 24);
    assert.equal(LAB_CITY_LEVELS.length, 6);
    assert.equal(LAB_SHOP_ITEMS.length, 5);

    let arena = createInitialLabCoinArena(1);
    assert.equal(arena.coins.length, 36);
    assert.equal(arena.levelId, 1);
    assert.equal(arena.unlockedMaxLevelId, 1);

    // Ensure no coin spawns overlapping an obstacle
    for (const coin of arena.coins) {
      for (const obs of LAB_DRIVING_OBSTACLES) {
        const d = Math.hypot(coin.x - obs.x, coin.z - obs.z);
        assert.ok(d >= obs.radius + 0.35, `Coin ${coin.id} overlaps obstacle ${obs.id}`);
      }
    }

    // Collect first coin
    const firstCoin = arena.coins[0];
    const step1 = stepLabCoinArena(arena, firstCoin.x, firstCoin.z, 0.1);
    assert.equal(step1.collectedThisTick, 1);
    assert.equal(step1.waveCompletedThisTick, false);
    assert.equal(step1.nextState.collectedCount, 1);
    assert.equal(step1.nextState.combo, 1);
    assert.ok(step1.nextState.score >= 350);
    assert.ok(step1.nextState.goldWallet >= 350);
    assert.equal(step1.nextState.bursts.length, 1);
  });

  it('enforces sequential level unlocking (LV.1 -> LV.5), physical Shop & Portal zones, and VIP Gold Mine Ticket', () => {
    let arena = createInitialLabCoinArena(1);
    const mainLevels = LAB_CITY_LEVELS.filter((l) => !l.requiresVipTicket);
    assert.equal(mainLevels.length, 5);
    assert.deepEqual(
      mainLevels.map((l) => l.targetGold),
      [15000, 45000, 120000, 300000, 800000]
    );

    // Initially only LV.1 is unlocked; LV.2..LV.5 are locked
    assert.equal(isLabLevelUnlocked(arena, 1), true);
    assert.equal(isLabLevelUnlocked(arena, 2), false);
    assert.equal(isLabLevelUnlocked(arena, 5), false);

    // Attempting to select LV.2 before completing LV.1 target must remain on LV.1
    arena = selectLabCityLevel(arena, 2);
    assert.equal(arena.levelId, 1, 'Must not switch to LV.2 before unlocking it');

    // Simulate reaching LV.1 target (15,000$) when collecting a coin
    arena = { ...arena, levelGold: 14800 };
    const coin0 = arena.coins[0];
    const stepUnlock = stepLabCoinArena(arena, coin0.x, coin0.z, 0.1);
    arena = stepUnlock.nextState;
    assert.equal(stepUnlock.targetJustReachedThisTick, true);
    assert.equal(arena.unlockedMaxLevelId, 2, 'Completing LV.1 target must unlock LV.2');
    assert.equal(isLabLevelUnlocked(arena, 2), true);
    assert.equal(isLabLevelUnlocked(arena, 3), false);

    // Now selecting LV.2 succeeds
    arena = selectLabCityLevel(arena, 2);
    assert.equal(arena.levelId, 2);
    assert.equal(arena.levelGold, 0);

    // Verify physical Shop Zone (0, 13.5) and Teleport Portal Zone (0, -13.5) proximity flags
    const atShop = stepLabCoinArena(arena, LAB_CITY_SHOP_ZONE.x, LAB_CITY_SHOP_ZONE.z, 0.1).nextState;
    assert.equal(atShop.inShopZone, true);
    assert.equal(atShop.inPortalZone, false);

    const atPortal = stepLabCoinArena(arena, LAB_CITY_PORTAL_ZONE.x, LAB_CITY_PORTAL_ZONE.z, 0.1).nextState;
    assert.equal(atPortal.inShopZone, false);
    assert.equal(atPortal.inPortalZone, true);

    // Cannot enter Level 6 (VIP Mine) before buying VIP ticket
    arena = selectLabCityLevel(arena, 6);
    assert.equal(arena.levelId, 2, 'Must not enter VIP Mine without VIP Ticket');

    // Grant gold and purchase Turbo Boots, Double Gold (x2), Quad Gold (x3 -> x6 total), and VIP Mine Ticket
    arena = { ...arena, goldWallet: 200000 };

    const buyBoots = buyLabShopItem(arena, 'turbo_boots');
    assert.equal(buyBoots.purchased, true);
    arena = buyBoots.nextState;

    const buyX2 = buyLabShopItem(arena, 'double_gold');
    assert.equal(buyX2.purchased, true);
    arena = buyX2.nextState;

    const buyX3 = buyLabShopItem(arena, 'quad_gold');
    assert.equal(buyX3.purchased, true);
    arena = buyX3.nextState;

    const mults = computeShopMultipliers(arena.ownedItems);
    assert.equal(mults.speedMultiplier, 1.6, 'Turbo Boots must boost speed by +60%');
    assert.equal(mults.goldMultiplier, 6, 'x2 and x3 gold chips must stack to x6 gold');

    // Buy VIP Mine Ticket (95,000 Gold) -> automatically unlocks and enters Level 6 VIP Gold Mine
    const buyVip = buyLabShopItem(arena, 'vip_mine_ticket');
    assert.equal(buyVip.purchased, true);
    arena = buyVip.nextState;
    assert.equal(arena.levelId, 6, 'Buying VIP Mine Ticket must immediately teleport into Level 6 VIP Gold Mine');
    assert.equal(arena.coins.length, 75, 'VIP Gold Mine must spawn 75 dense Jackpot Gold Bullion Bars');

    // Stepping in VIP Gold Mine pulls nearby gold bars via 7.5m auto-magnet and awards massive gold
    const goldBefore = arena.goldWallet;
    const targetBar = arena.coins[0];
    const vipStep = stepLabCoinArena(arena, targetBar.x, targetBar.z, 0.1);
    assert.ok(vipStep.collectedThisTick >= 1);
    assert.ok(vipStep.nextState.goldWallet > goldBefore + 50000);
  });

  it('computes differential drive straight motion and pivot rotation accurately', () => {
    const initial: DiffDriveState = {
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
    };

    const next = stepDifferentialDrive(initial, 0.8, 0.8, 0.1, 24);
    assert.ok(next.z > 0.3);
    assert.equal(Math.abs(next.x) < 1e-6, true);

    const teleopPivot = computeTeleopPwm({
      forward: false,
      backward: false,
      left: true,
      right: false
    });
    assert.equal(teleopPivot.leftPwm, -teleopPivot.rightPwm);
  });

  it('computes 360° RPLIDAR laser ray intersections and deduplicates monster/trap threat locks for the Radar HUD', () => {
    const state = createInitialHorrorState('maze');
    // Place one enemy and one trap in clear line of sight around (0, 0)
    state.enemies[0].x = 0;
    state.enemies[0].z = 5.0;
    state.enemies[0].archetype = 'king';
    state.traps[0].x = 4.0;
    state.traps[0].z = 0;
    state.traps[0].kind = 'explosive_red';
    state.traps[0].triggered = false;

    const rays = computeLidarScanRays(
      0,
      0,
      0,
      144,
      15,
      HORROR_ARENA_HALF_EXTENT,
      [{ id: 'obs-back', x: 0, z: -4.0, radius: 1.0 }],
      [state.traps[0]],
      state.terminals,
      [state.enemies[0]],
      state.items
    );
    assert.equal(rays.length, 144);
    const enemyRay = rays.find((r) => r.hitType === 'enemy');
    assert.ok(enemyRay, 'LIDAR must detect enemy');
    assert.equal(enemyRay.hitSubKind, 'king');
    assert.equal(enemyRay.threatLabelVi, 'VUA KING');

    const trapRay = rays.find((r) => r.hitType === 'trap');
    assert.ok(trapRay, 'LIDAR must detect trap');
    assert.equal(trapRay.hitSubKind, 'explosive_red');

    const summary = computeLidarHazardLocks(0, 0, 0, rays, [state.enemies[0]], [state.traps[0]], 0);
    assert.equal(summary.detectedEnemies.length, 1);
    assert.equal(summary.detectedTraps.length, 1);
    assert.equal(summary.detectedEnemies[0].archetype, 'king');
  });

  it('physically blocks monsters outside terminal safe zones and redirects them after camping', () => {
    let state = createInitialHorrorState('normal');
    const alpha = state.terminals[0];
    state.bot.x = alpha.x;
    state.bot.z = alpha.z;
    state.enemies[0].x = alpha.x + alpha.safeRadius + 0.2;
    state.enemies[0].z = alpha.z;
    state.enemies[0].state = 'chase';

    for (let i = 0; i < 45; i++) {
      state = stepHorrorGame(state, 0, 0, 0.1);
      const d = Math.hypot(state.enemies[0].x - alpha.x, state.enemies[0].z - alpha.z);
      assert.ok(d >= TERMINAL_SAFE_RADIUS + 0.5, `Monster must stay outside safe radius, got ${d}`);
    }
    assert.equal(state.enemies[0].state, 'redirect');
  });

  it('restores the world (vanishes all monsters & blooms Sanctuary) when all 3 terminals are lit', () => {
    let state = createInitialHorrorState('hardcore');
    assert.equal(state.worldRestored, false);
    assert.ok(state.enemies.length > 0);

    for (const term of state.terminals) {
      const res = submitTerminalAnswer(state, term.id, term.correctIndex);
      assert.equal(res.correct, true);
      state = res.nextState;
    }

    assert.equal(state.worldRestored, true);
    assert.equal(state.enemies.length, 0, 'All monsters must disappear when all 3 terminals are lit');
    assert.equal(state.traps.length, 0, 'All traps must disappear when world is restored');
    assert.equal(state.status, 'playing', 'Player remains in playing mode to explore the blooming world or restart');
  });

  it('reveals player position to all monsters when [SPACE] wide-area radar ping is used or [SHIFT] is held', () => {
    let state = createInitialHorrorState('normal');
    state = triggerLidarBurstPing(state);
    for (const en of state.enemies) {
      assert.ok(en.alertTimer > 5.0);
      assert.deepEqual(en.alertedTargetPos, [state.bot.x, state.bot.z]);
    }

    let shiftState = createInitialHorrorState('normal');
    shiftState = stepHorrorGame(shiftState, 0.9, 0.9, 0.1, undefined, true);
    for (const en of shiftState.enemies) {
      assert.ok(en.alertTimer > 1.5);
    }
  });

  it('in Maze mode: collects Heal (+25 HP) and Boost (5s Super Shift) shards and hides in Stealth Alcoves', () => {
    let state = createInitialHorrorState('maze');
    state.hullIntegrity = 60;

    // Move bot onto first Heal shard
    const healShard = state.items.find((it) => it.kind === 'heal')!;
    state.bot.x = healShard.x;
    state.bot.z = healShard.z;
    state = stepHorrorGame(state, 0, 0, 0.05);
    assert.equal(state.hullIntegrity, 85, 'Heal shard must restore +25 HP');

    // Move bot onto first Boost shard
    const boostShard = state.items.find((it) => it.kind === 'boost')!;
    state.bot.x = boostShard.x;
    state.bot.z = boostShard.z;
    state = stepHorrorGame(state, 0, 0, 0.05);
    assert.ok(state.superBoostTimer > 4.8, 'Boost shard must grant ~5s of Super Shift boost');

    // Hide inside a Maze Stealth Alcove
    const alcove = state.alcoves[0];
    state.bot.x = alcove.x;
    state.bot.z = alcove.z;
    state.lidarPulseActiveTimer = 0;
    state = stepHorrorGame(state, 0, 0, 0.05, [], false);
    assert.equal(state.inAlcoveId, alcove.id);
    for (const en of state.enemies) {
      assert.equal(en.state, 'patrol', 'Monsters must lose chase lock when player hides in an Alcove');
    }
  });

  it('handles Speed Demon (15 HP damage + global alert broadcast + chase darkening) and King (50 HP damage)', () => {
    let state = createInitialHorrorState('maze');
    state.bot.x = 0;
    state.bot.z = 0;

    // Test Speed Demon hit: 15 HP damage + alerts all monsters + screen-shake trauma
    const demonIdx = state.enemies.findIndex((e) => e.archetype === 'speed_demon');
    assert.ok(demonIdx >= 0);
    state.enemies[demonIdx].x = 0;
    state.enemies[demonIdx].z = 0.4;
    state.enemies[demonIdx].state = 'chase';

    const afterDemon = stepHorrorGame(state, 0, 0, 0.05, []);
    assert.equal(afterDemon.hullIntegrity, 85, 'Speed Demon must deal exactly 15 HP damage');
    assert.ok(afterDemon.screenShakeTimer >= 0.8, 'Speed Demon hit must trigger screen-shake timer');
    assert.equal(afterDemon.lastDamageSource, 'monster_speed_demon');
    assert.equal(afterDemon.damageHitCount, 1);
    for (const en of afterDemon.enemies) {
      if (en.id !== state.enemies[demonIdx].id) {
        assert.ok(en.alertTimer >= 8.0, 'Speed Demon catch must broadcast player position to all other monsters');
      }
    }

    // Test King hit: 50 HP damage + maximum 1.0 intensity screen-shake trauma
    let kingState = createInitialHorrorState('maze');
    kingState.bot.x = 0;
    kingState.bot.z = 0;
    const kingIdx = kingState.enemies.findIndex((e) => e.archetype === 'king');
    assert.ok(kingIdx >= 0);
    kingState.enemies[kingIdx].x = 0;
    kingState.enemies[kingIdx].z = 0.5;
    kingState.enemies[kingIdx].state = 'chase';

    const afterKing = stepHorrorGame(kingState, 0, 0, 0.05, []);
    assert.equal(afterKing.hullIntegrity, 50, 'King must deal 50 HP damage');
    assert.equal(afterKing.screenShakeIntensity, 1.0, 'King hit must trigger max 1.0 screen-shake intensity');
    assert.equal(afterKing.lastDamageSource, 'monster_king');
  });

  it('handles Maze traps: Yellow Stun Trap immobilizes JetBot for 2s, Red Explosive Trap deals heavy damage & screen-shake', () => {
    let state = createInitialHorrorState('maze');
    const stunTrap = state.traps.find((t) => t.kind === 'stun_yellow')!;
    state.bot.x = stunTrap.x;
    state.bot.z = stunTrap.z;

    state = stepHorrorGame(state, 0.8, 0.8, 0.05, []);
    assert.ok(state.botStunTimer >= 1.9, 'Yellow stun trap must immobilize player for 2s');
    assert.ok(state.screenShakeTimer >= 0.6, 'Yellow stun trap must trigger screen-shake trauma');
    assert.equal(state.lastDamageSource, 'trap_stun');

    // While stunned, attempting to drive should produce 0 linear speed
    const stunnedStep = stepHorrorGame(state, 1.0, 1.0, 0.1, []);
    assert.equal(stunnedStep.bot.linearSpeed, 0);

    // Red explosive trap must trigger heavy 0.95 intensity screen-shake trauma
    let redState = createInitialHorrorState('maze');
    const redTrap = redState.traps.find((t) => t.kind === 'explosive_red')!;
    redState.bot.x = redTrap.x;
    redState.bot.z = redTrap.z;
    redState = stepHorrorGame(redState, 0, 0, 0.05, []);
    assert.equal(redState.hullIntegrity, 72);
    assert.equal(redState.lastDamageSource, 'trap_explosive');
    assert.ok(redState.screenShakeIntensity >= 0.95);
    assert.ok(redState.screenShakeTimer >= 0.9);
  });

  it('computes damped-harmonic 3D camera & 2D HUD screen-shake offsets and decays trauma to zero over time', () => {
    // Inactive when timer is 0
    const idleSample = computeScreenShakeOffsets(0, 0.95, 0.95, 1.2);
    assert.equal(idleSample.active, false);
    assert.equal(idleSample.hudOffsetX, 0);
    assert.equal(idleSample.camOffsetX, 0);
    assert.equal(idleSample.vignetteOpacity, 0);

    // Active peak trauma sample vs half-decayed sample
    const peakSample = computeScreenShakeOffsets(0.95, 0.95, 0.95, 1.23);
    const midSample = computeScreenShakeOffsets(0.45, 0.95, 0.95, 1.23);
    assert.equal(peakSample.active, true);
    assert.ok(peakSample.decayEnvelope > midSample.decayEnvelope);
    assert.ok(peakSample.vignetteOpacity > midSample.vignetteOpacity);
    assert.ok(Math.abs(peakSample.hudOffsetX) > 0 || Math.abs(peakSample.hudOffsetY) > 0);
    assert.ok(Math.abs(peakSample.camOffsetX) > 0 || Math.abs(peakSample.camOffsetY) > 0);

    // Verify triggerDamageTrauma and full decay over stepHorrorGame ticks
    let state = createInitialHorrorState('normal');
    state = triggerDamageTrauma(state, 'trap_explosive', 20);
    assert.equal(state.hullIntegrity, 80);
    assert.equal(state.lastDamageSource, 'trap_explosive');
    assert.ok(state.screenShakeTimer > 0.9);

    for (let i = 0; i < 15; i++) {
      state = stepHorrorGame(state, 0, 0, 0.1, []);
    }
    assert.equal(state.screenShakeTimer, 0, 'Screen-shake timer must decay cleanly to 0');
    assert.equal(state.screenShakeIntensity, 0);
    assert.equal(state.lastDamageSource, 'none');
  });

  it('synthesizes valid 16-bit PCM WAV music tracks from prompts and routes adaptive BGM presets accurately', () => {
    assert.equal(BGM_PRESET_TRACKS.length, 6);
    assert.equal(
      selectAutoBgmPresetId({
        appMode: 'anatomy',
        labLevelId: 1,
        isSpeedDemonChasing: false,
        worldRestored: false
      }),
      'bgm-anatomy-lab'
    );
    assert.equal(
      selectAutoBgmPresetId({
        appMode: 'lab',
        labLevelId: 1,
        isSpeedDemonChasing: false,
        worldRestored: false
      }),
      'bgm-city-racing'
    );
    assert.equal(
      selectAutoBgmPresetId({
        appMode: 'lab',
        labLevelId: 6,
        isSpeedDemonChasing: false,
        worldRestored: false
      }),
      'bgm-vip-gold-mine'
    );
    assert.equal(
      selectAutoBgmPresetId({
        appMode: 'horror',
        labLevelId: 1,
        isSpeedDemonChasing: true,
        worldRestored: false
      }),
      'bgm-speed-demon-chase'
    );
    assert.equal(
      selectAutoBgmPresetId({
        appMode: 'horror',
        labLevelId: 1,
        isSpeedDemonChasing: false,
        worldRestored: true
      }),
      'bgm-sanctuary-bloom'
    );

    const synth = synthesizePromptTrackWavBytes({
      prompt: 'Nhạc Synthwave đua xe ăn vàng sôi động',
      genre: 'synthwave_racing',
      bpm: 128,
      durationSec: 4,
      sampleRate: 11025
    });
    assert.equal(synth.bpm, 128);
    assert.equal(synth.durationSec, 4);
    assert.equal(synth.wavBytes.byteLength, 44 + 11025 * 4 * 2);
    const riff = String.fromCharCode(
      synth.wavBytes[0],
      synth.wavBytes[1],
      synth.wavBytes[2],
      synth.wavBytes[3]
    );
    const wave = String.fromCharCode(
      synth.wavBytes[8],
      synth.wavBytes[9],
      synth.wavBytes[10],
      synth.wavBytes[11]
    );
    assert.equal(riff, 'RIFF');
    assert.equal(wave, 'WAVE');
  });

  it('selects context-accurate ambient soundscape profiles (howling wind in Horror, city traffic in Lab, cavern in VIP Mine)', () => {
    assert.equal(AMBIENT_SOUND_PROFILES.length, 5);
    assert.equal(
      selectAmbientSoundProfile({ appMode: 'horror', worldRestored: false }),
      'horror_wind'
    );
    assert.equal(
      selectAmbientSoundProfile({ appMode: 'horror', worldRestored: true }),
      'sanctuary_nature'
    );
    assert.equal(
      selectAmbientSoundProfile({ appMode: 'lab', labLevelId: 1 }),
      'city_traffic'
    );
    assert.equal(
      selectAmbientSoundProfile({ appMode: 'lab', labLevelId: 6 }),
      'gold_cavern'
    );
    assert.equal(
      selectAmbientSoundProfile({ appMode: 'anatomy' }),
      'lab_cleanroom'
    );
  });

  it('spawns dual-wheel 3D dust particles at left & right tire contact points when moving and decays them to zero when stopped', () => {
    // Stationary robot produces 0 wheel dust particles
    const idleStep = stepWheelDustParticles(
      [],
      { x: 0, z: 0, heading: 0, linearSpeed: 0, angularSpeed: 0 },
      0.08,
      { appMode: 'lab', labLevelId: 1 }
    );
    assert.equal(idleStep.particles.length, 0);
    assert.equal(idleStep.spawnedThisTick, 0);

    // Moving robot in Lab mode spawns left & right wheel dust clouds near x = -0.71 and x = +0.71
    let particles = idleStep.particles;
    let accum = idleStep.nextSpawnAccum;
    let seq = idleStep.nextSeq;
    for (let i = 0; i < 4; i++) {
      const step = stepWheelDustParticles(
        particles,
        { x: 0, z: i * 0.25, heading: 0, linearSpeed: 2.8, angularSpeed: 0 },
        0.06,
        {
          appMode: 'lab',
          labLevelId: 3, // Desert level -> golden sand dust theme
          boostActive: true,
          spawnAccum: accum,
          seq
        }
      );
      particles = step.particles;
      accum = step.nextSpawnAccum;
      seq = step.nextSeq;
    }

    assert.ok(particles.length >= 6, `Expected at least 6 wheel dust particles, got ${particles.length}`);
    const leftPuffs = particles.filter((p) => p.wheelSide === 'left');
    const rightPuffs = particles.filter((p) => p.wheelSide === 'right');
    assert.ok(leftPuffs.length >= 3);
    assert.ok(rightPuffs.length >= 3);
    assert.ok(leftPuffs.every((p) => p.x < -0.35), 'Left wheel dust must spawn on left tire side');
    assert.ok(rightPuffs.every((p) => p.x > 0.35), 'Right wheel dust must spawn on right tire side');
    assert.equal(particles[0].theme, 'desert_sand');
    assert.equal(resolveWheelDustTheme({ appMode: 'horror', worldRestored: false }).theme, 'horror_ash');

    // Stopping robot ages out all existing dust puffs cleanly
    for (let i = 0; i < 15; i++) {
      const decayStep = stepWheelDustParticles(
        particles,
        { x: 0, z: 1.0, heading: 0, linearSpeed: 0, angularSpeed: 0 },
        0.08,
        { appMode: 'lab', labLevelId: 3 }
      );
      particles = decayStep.particles;
    }
    assert.equal(particles.length, 0, 'All wheel dust puffs must fade and expire after stopping');
  });

  it('stamps temporary fading ground footprints behind the robot when moving in Horror mode and fades them out over time', () => {
    let footprints: HorrorFootprintStamp[] = [];
    let seq = 0;
    let lastX: number | null = null;
    let lastZ: number | null = null;
    let lastHeading: number | null = null;

    // Outside Horror mode (e.g., Lab mode), no footprints are spawned
    const labRes = stepHorrorFootprints(
      footprints,
      { x: 0, z: 0, heading: 0, linearSpeed: 2.2, angularSpeed: 0 },
      0.05,
      { appMode: 'lab' }
    );
    assert.equal(labRes.footprints.length, 0);

    // Moving forward in Horror mode stamps alternating left/right footprint pairs along the trail
    for (let i = 0; i < 8; i++) {
      const res = stepHorrorFootprints(
        footprints,
        { x: 0, z: i * 0.3, heading: 0, linearSpeed: 2.2, angularSpeed: 0 },
        0.05,
        {
          appMode: 'horror',
          worldRestored: false,
          boostActive: i >= 5,
          seq,
          lastStampX: lastX,
          lastStampZ: lastZ,
          lastStampHeading: lastHeading
        }
      );
      footprints = res.footprints;
      seq = res.nextSeq;
      lastX = res.lastStampX;
      lastZ = res.lastStampZ;
      lastHeading = res.lastStampHeading;
    }

    assert.ok(footprints.length >= 4, `Expected at least 4 ground footprint stamps, got ${footprints.length}`);
    assert.equal(footprints[0].stepPhase, 'right');
    assert.equal(footprints[1].stepPhase, 'left');
    assert.equal(footprints[0].colorHex, 0x22d3ee, 'Standard horror footprints glow cyan');
    assert.ok(footprints.some((fp) => fp.isBoosted && fp.colorHex === 0xf97316), 'Boosted footprints glow orange');

    // Stopping robot ages footprints and smoothly reduces opacity until they fade out completely
    const initialOpacity = footprints[footprints.length - 1].opacity;
    const midDecay = stepHorrorFootprints(
      footprints,
      { x: 0, z: 2.4, heading: 0, linearSpeed: 0, angularSpeed: 0 },
      0.1,
      { appMode: 'horror' }
    );
    assert.ok(
      midDecay.footprints[midDecay.footprints.length - 1].opacity < initialOpacity,
      'Footprint opacity must decay as time elapses'
    );

    // Fast-forward past HORROR_FOOTPRINT_LIFETIME -> all footprints disappear
    let aged = midDecay.footprints;
    for (let step = 0; step < Math.ceil(HORROR_FOOTPRINT_LIFETIME / 0.1) + 5; step++) {
      aged = stepHorrorFootprints(
        aged,
        { x: 0, z: 2.4, heading: 0, linearSpeed: 0, angularSpeed: 0 },
        0.1,
        { appMode: 'horror' }
      ).footprints;
    }
    assert.equal(aged.length, 0, 'All ground footprints must expire after HORROR_FOOTPRINT_LIFETIME');
  });

  it('reduces LIDAR surface trace lifetime and scans 100% of 3D objects across Lab and Horror scenes', () => {
    assert.ok(LIDAR_RAY_LIFETIME <= 0.65, `Expected short LIDAR surface trace lifetime (<=0.65s), got ${LIDAR_RAY_LIFETIME}`);
    assert.ok(LIDAR_HAZARD_LIFETIME <= 1.25, `Expected shorter LIDAR hazard trace lifetime (<=1.25s), got ${LIDAR_HAZARD_LIFETIME}`);

    const labState = createInitialLabCoinArena(1);
    const scannableLab = getAllScannableLabObjects(1, labState.coins);

    // Must include buildings (24), Shop Pavilion & pillars, Teleport Portal & pillars, parked vehicles (14),
    // street trees (28), suburban houses (12), benches (6), traffic lights (4), streetlamps (12), and uncollected coins (36)
    assert.ok(scannableLab.length >= 135, `Expected >= 135 scannable Lab objects, got ${scannableLab.length}`);
    assert.ok(scannableLab.some((o) => o.id === 'shop_pavilion_kiosk'));
    assert.ok(scannableLab.some((o) => o.id === 'portal_gate_core'));
    assert.ok(scannableLab.some((o) => o.id.startsWith('veh_')));
    assert.ok(scannableLab.some((o) => o.id.startsWith('street_tree_')));
    assert.ok(scannableLab.some((o) => o.id.startsWith('suburban_house_')));
    assert.ok(scannableLab.some((o) => o.id.startsWith('scannable_gold-')));

    // Cast a LIDAR ray directly from (0, 10) north/south toward the Shop Pavilion at (0, 13.5)
    const shopHit = castSingleLidarRay(0, 10.0, 0, 0, 14.5, 38, scannableLab);
    assert.equal(shopHit.hitType, 'obstacle');
    assert.equal(shopHit.entityId, 'shop_pavilion_kiosk');

    // Cast a LIDAR ray from (-3.5, -3.0) south -> hits the uncollected gold coin along the avenue
    const coinHit = castSingleLidarRay(-3.5, -3.0, 0, Math.PI, 14.5, 38, scannableLab);
    assert.equal(coinHit.hitType, 'obstacle');
    assert.equal(coinHit.entityId, 'scannable_gold-lv1-w1-8');

    // Cast a LIDAR ray from (-3.5, -5.0) south -> hits the parked taxi at (-3.5, -6.2)
    const taxiHit = castSingleLidarRay(-3.5, -5.0, 0, Math.PI, 14.5, 38, scannableLab);
    assert.equal(taxiHit.hitType, 'obstacle');
    assert.equal(taxiHit.entityId, 'veh_taxi_1');

    // Verify Horror & Maze mode scannable objects include extraction portal, maze walls, alcoves, and sanctuary nature
    const mazeHorror = createInitialHorrorState('maze');
    const scannableMaze = getAllScannableHorrorObjects(mazeHorror);
    assert.ok(scannableMaze.some((o) => o.id === 'extraction_portal_core'));
    assert.ok(scannableMaze.some((o) => o.id.startsWith('scannable_alc')));

    const restoredHorror = { ...mazeHorror, worldRestored: true };
    const scannableSanctuary = getAllScannableHorrorObjects(restoredHorror);
    assert.ok(scannableSanctuary.some((o) => o.id.startsWith('sanctuary_house_')));
    assert.ok(scannableSanctuary.some((o) => o.id.startsWith('sanctuary_tree_')));
  });
});


