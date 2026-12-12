import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Cpu,
  Compass,
  Skull,
  Layers,
  Eye,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
  ShieldAlert,
  BatteryCharging,
  Flashlight,
  Radio,
  Lock,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Play,
  Pause,
  Sun,
  Heart,
  Flame,
  X,
  Camera,
  Trophy,
  Sparkles,
  Focus,
  Crosshair,
  ShoppingBag,
  Navigation,
  MapPin,
  CheckCircle2,
  Music,
  Disc3,
  Wind,
  Code2,
  Terminal,
  Trash2
} from 'lucide-react';
import {
  PartId,
  JETBOT_PARTS,
  DiffDriveState,
  HorrorDifficulty,
  HorrorGameState,
  LabCoinArenaState,
  createInitialHorrorState,
  createInitialLabCoinArena,
  submitTerminalAnswer,
  triggerLidarBurstPing,
  computeScreenShakeOffsets,
  triggerDamageTrauma,
  DamageSourceKind,
  LAB_CITY_LEVELS,
  LAB_SHOP_ITEMS,
  LAB_CITY_SHOP_ZONE,
  LAB_CITY_PORTAL_ZONE,
  LabCityLevelId,
  LabShopItemId,
  selectLabCityLevel,
  buyLabShopItem,
  getLabLevelSpec,
  isLabLevelUnlocked,
  AMBIENT_SOUND_PROFILES,
  AmbientSoundProfileId,
  selectAmbientSoundProfile,
  stepDifferentialDrive
} from './sim/jetbotLogic';
import {
  JetBotViewport3D,
  AppMode,
  LabSubMode,
  SandboxControlBridge
} from './components/JetBotViewport3D';
import { MusicStudioModal } from './components/MusicStudioModal';
import { CodeSamplesModal } from './components/CodeSamplesModal';
import { JupyterSandboxPane } from './components/JupyterSandboxPane';
import {
  JetBotCodeSample,
  NotebookCellModel,
  createDefaultSandboxNotebookCells
} from './sim/jetbotCodeSamples';
import {
  createInitialSandboxBotState,
  runJetBotPythonCell,
  querySandboxLidarMinDistance,
  stepSandboxDifferentialDrive,
  SandboxHardwareBridge,
  PyValue,
  SANDBOX_OBSTACLES,
  SANDBOX_ARENA_HALF_EXTENT
} from './sim/sandboxPythonEngine';
import { GeneratedMusicTrack, selectAutoBgmPresetId } from './audio/musicGenerator';
import { soundEngine } from './audio/soundEngine';

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const initialModeParam = params.get('mode') as AppMode | null;
  const initialDiffParam = params.get('difficulty') as HorrorDifficulty | null;
  const initialWorldRestoredParam = params.get('restored') === '1';
  const initialShakeParam = params.get('shake') === '1';
  const autoStartParam = params.get('autostart') === '1';

  const [showTitleModal, setShowTitleModal] = useState<boolean>(!autoStartParam);
  const [appMode, setAppMode] = useState<AppMode>(
    initialModeParam && ['anatomy', 'lab', 'horror', 'sandbox'].includes(initialModeParam)
      ? initialModeParam
      : 'anatomy'
  );
  const [labSubMode] = useState<LabSubMode>('teleop');

  // Anatomy Mode State — starts with full unobstructed robot view (no pre-selected part)
  const [selectedPartId, setSelectedPartId] = useState<PartId | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<PartId | null>(null);
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [xrayMode, setXrayMode] = useState<boolean>(false);
  const [isolatePartMode, setIsolatePartMode] = useState<boolean>(false);
  const [autoRotateAnatomy, setAutoRotateAnatomy] = useState<boolean>(true);
  const [cameraFollowBot] = useState<boolean>(true);
  const [showLidarRays3D, setShowLidarRays3D] = useState<boolean>(true);
  const [cameraResetSignal, setCameraResetSignal] = useState<number>(0);

  // Dedicated 80% Single-Component Board & HD Real Photo Viewer State
  const [isComponentModalOpen, setIsComponentModalOpen] = useState<boolean>(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number>(0);
  const [photoZoom, setPhotoZoom] = useState<number>(1);
  const [hdSharpenEnabled, setHdSharpenEnabled] = useState<boolean>(true);

  // Simulation, Sound Effects, Ambient Soundscape & Adaptive Background Music (BGM) State
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(false);
  const [ambientAutoSync, setAmbientAutoSync] = useState<boolean>(true);
  const [activeAmbientProfile, setActiveAmbientProfile] = useState<AmbientSoundProfileId>('lab_cleanroom');
  const [ambientVolume, setAmbientVolume] = useState<number>(0.65);
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(false);
  const [bgmAutoSync, setBgmAutoSync] = useState<boolean>(true);
  const [activeBgmPresetId, setActiveBgmPresetId] = useState<string>('bgm-city-racing');
  const [bgmVolume, setBgmVolume] = useState<number>(0.55);
  const [activeCustomTrackTitle, setActiveCustomTrackTitle] = useState<string | null>(null);
  const [isMusicStudioOpen, setIsMusicStudioOpen] = useState<boolean>(false);
  const [isCodeSamplesOpen, setIsCodeSamplesOpen] = useState<boolean>(false);
  const [bottomDockCollapsed, setBottomDockCollapsed] = useState<boolean>(false);

  // ========================================================================
  // JUPYTER NOTEBOOK CODE SANDBOX STATE & LIVE BRIDGE TO 3D JETBOT
  // ========================================================================
  const [notebookCells, setNotebookCells] = useState<NotebookCellModel[]>(() =>
    createDefaultSandboxNotebookCells()
  );
  const notebookCellsRef = useRef<NotebookCellModel[]>(notebookCells);
  notebookCellsRef.current = notebookCells;

  const [activeCellId, setActiveCellId] = useState<string>('cell-1');
  const [isKernelBusy, setIsKernelBusy] = useState<boolean>(false);
  const [runningCellId, setRunningCellId] = useState<string | null>(null);
  const [executionCounter, setExecutionCounter] = useState<number>(0);
  const [sandboxCameraView, setSandboxCameraView] = useState<'follow' | 'top'>('follow');
  const executionCounterRef = useRef<number>(0);
  const sandboxVarsRef = useRef<Record<string, PyValue>>({});
  const sandboxCancelRef = useRef<boolean>(false);
  const sandboxControlRef = useRef<SandboxControlBridge>({
    leftPwm: 0,
    rightPwm: 0,
    botState: createInitialSandboxBotState(),
    trailPoints: [{ x: 0, z: 0 }],
    isScriptRunning: false,
    resetSeq: 0,
    clearTrailSeq: 0,
    cameraView: 'follow'
  });
  const [sandboxTelemetry, setSandboxTelemetry] = useState<{
    bot: DiffDriveState;
    minLidarDist: number;
  }>({
    bot: createInitialSandboxBotState(),
    minLidarDist: 5.2
  });

  // Lab Teleop, Gold Coin Arena & Physical In-World Shop/Portal Modal State
  const [manualLeftPwm, setManualLeftPwm] = useState<number>(0);
  const [manualRightPwm, setManualRightPwm] = useState<number>(0);
  const [labCoinState, setLabCoinState] = useState<LabCoinArenaState>(() =>
    createInitialLabCoinArena()
  );
  const [isLabShopModalOpen, setIsLabShopModalOpen] = useState<boolean>(false);
  const [isLabMapModalOpen, setIsLabMapModalOpen] = useState<boolean>(false);
  const [botTeleportTarget, setBotTeleportTarget] = useState<{
    x: number;
    z: number;
    heading: number;
    seq: number;
  } | null>(null);

  const [botTelemetry, setBotTelemetry] = useState<{ bot: DiffDriveState; minLidarDist: number }>({
    bot: {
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
    },
    minLidarDist: 9.5
  });

  // Horror & Maze Game State
  const [horrorDifficulty, setHorrorDifficulty] = useState<HorrorDifficulty>(
    initialDiffParam === 'hardcore'
      ? 'hardcore'
      : initialDiffParam === 'maze'
        ? 'maze'
        : 'normal'
  );
  const [horrorState, setHorrorState] = useState<HorrorGameState>(() => {
    const base = createInitialHorrorState(
      initialDiffParam === 'hardcore'
        ? 'hardcore'
        : initialDiffParam === 'maze'
          ? 'maze'
          : 'normal'
    );
    if (initialWorldRestoredParam) {
      return {
        ...base,
        worldRestored: true,
        extractionUnlocked: true,
        enemies: [],
        traps: [],
        terminals: base.terminals.map((t) => ({ ...t, hacked: true, hackProgress: 100 }))
      };
    }
    if (initialShakeParam) {
      return triggerDamageTrauma(base, 'trap_explosive', 15);
    }
    return base;
  });
  const [openTerminalId, setOpenTerminalId] = useState<string | null>(null);
  const [puzzleFeedbackVi, setPuzzleFeedbackVi] = useState<string | null>(null);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setAmbientEnabled(next);
    soundEngine.setEnabled(next);
    soundEngine.setAmbientEnabled(next);
    if (next) soundEngine.playClick();
  };

  const handleToggleAmbient = useCallback((nextEnabled: boolean) => {
    setAmbientEnabled(nextEnabled);
    if (nextEnabled) {
      setSoundEnabled(true);
    }
    soundEngine.setAmbientEnabled(nextEnabled);
  }, []);

  const handleSelectAmbientProfile = useCallback((profileId: AmbientSoundProfileId) => {
    setActiveAmbientProfile(profileId);
    setAmbientAutoSync(false);
    setAmbientEnabled(true);
    setSoundEnabled(true);
    soundEngine.setAmbientProfile(profileId);
    soundEngine.setAmbientEnabled(true);
  }, []);

  const handleChangeAmbientVolume = useCallback((vol: number) => {
    setAmbientVolume(vol);
    soundEngine.setAmbientVolume(vol);
  }, []);

  const handleToggleBgm = useCallback((nextEnabled: boolean) => {
    setBgmEnabled(nextEnabled);
    if (nextEnabled) {
      setSoundEnabled(true);
    }
    soundEngine.setBgmEnabled(nextEnabled);
  }, []);

  const handleSelectBgmPreset = useCallback((presetId: string) => {
    setActiveBgmPresetId(presetId);
    setActiveCustomTrackTitle(null);
    setBgmAutoSync(false);
    setBgmEnabled(true);
    setSoundEnabled(true);
    soundEngine.setBgmPreset(presetId);
    soundEngine.setBgmEnabled(true);
  }, []);

  const handleChangeBgmVolume = useCallback((vol: number) => {
    setBgmVolume(vol);
    soundEngine.setBgmVolume(vol);
  }, []);

  const handleSelectCustomTrackAsBgm = useCallback((track: GeneratedMusicTrack) => {
    setActiveCustomTrackTitle(track.title);
    setBgmAutoSync(false);
    setBgmEnabled(true);
    setSoundEnabled(true);
    soundEngine.playCustomAudioTrackAsBgm(track.audioUrl, track.title);
  }, []);

  // Auto-sync Ambient Soundscape (Gió hú Kinh Dị / Tiếng ồn Thành Phố / Hầm Mỏ / Phòng Lab) to active mode
  useEffect(() => {
    if (!ambientAutoSync) return;
    const nextProfile = selectAmbientSoundProfile({
      appMode,
      labLevelId: labCoinState.levelId,
      worldRestored: horrorState.worldRestored
    });
    if (nextProfile !== activeAmbientProfile) {
      setActiveAmbientProfile(nextProfile);
      soundEngine.setAmbientProfile(nextProfile);
    }
  }, [
    ambientAutoSync,
    appMode,
    labCoinState.levelId,
    horrorState.worldRestored,
    activeAmbientProfile
  ]);

  // Auto-sync Background Music preset to the active mode & map when bgmAutoSync is enabled
  useEffect(() => {
    if (!bgmAutoSync || activeCustomTrackTitle) return;
    const targetPresetId = selectAutoBgmPresetId({
      appMode,
      labLevelId: labCoinState.levelId,
      isSpeedDemonChasing: horrorState.isSpeedDemonChasing,
      worldRestored: horrorState.worldRestored
    });
    if (targetPresetId !== activeBgmPresetId) {
      setActiveBgmPresetId(targetPresetId);
      soundEngine.setBgmPreset(targetPresetId);
    }
  }, [
    bgmAutoSync,
    activeCustomTrackTitle,
    appMode,
    labCoinState.levelId,
    horrorState.isSpeedDemonChasing,
    horrorState.worldRestored,
    activeBgmPresetId
  ]);

  // Clicking a 3D component opens ONLY that component's dedicated 80% board
  const handleSelectComponent = useCallback((pid: PartId | null, openModal = true) => {
    soundEngine.playClick();
    setSelectedPartId(pid);
    setSelectedPhotoIndex(0);
    setPhotoZoom(1);
    if (pid) {
      setAutoRotateAnatomy(false);
      if (openModal) {
        setIsComponentModalOpen(true);
      }
    } else {
      setIsComponentModalOpen(false);
      setIsolatePartMode(false);
      setAutoRotateAnatomy(true);
    }
  }, []);

  // Closing the component's dedicated board returns to the clean, full-robot 3D view
  const handleCloseComponentModal = useCallback(() => {
    soundEngine.playClick();
    setIsComponentModalOpen(false);
    setSelectedPartId(null);
    setIsolatePartMode(false);
    setPhotoZoom(1);
    setAutoRotateAnatomy(true);
  }, []);

  const handleResetCamera = useCallback(() => {
    soundEngine.playClick();
    setSelectedPartId(null);
    setIsComponentModalOpen(false);
    setIsolatePartMode(false);
    setPhotoZoom(1);
    setCameraResetSignal((prev) => prev + 1);
  }, []);

  const handleSwitchMode = (mode: AppMode, diffOverride?: HorrorDifficulty) => {
    soundEngine.playClick();
    if (appMode === 'sandbox' && mode !== 'sandbox') {
      sandboxCancelRef.current = true;
      sandboxControlRef.current.leftPwm = 0;
      sandboxControlRef.current.rightPwm = 0;
    }
    setAppMode(mode);
    setOpenTerminalId(null);
    setIsComponentModalOpen(false);
    setIsCodeSamplesOpen(false);
    setIsLabShopModalOpen(false);
    setIsLabMapModalOpen(false);
    setIsolatePartMode(false);
    setCameraResetSignal((prev) => prev + 1);

    if (mode === 'horror') {
      const targetDiff = diffOverride ?? horrorDifficulty;
      if (diffOverride) setHorrorDifficulty(diffOverride);
      setHorrorState(createInitialHorrorState(targetDiff));
      setShowLidarRays3D(true);
      setIsPlaying(true);
    } else if (mode === 'lab') {
      setIsPlaying(true);
    } else if (mode === 'sandbox') {
      setShowLidarRays3D(true);
      setIsPlaying(true);
    }
  };

  // ========================================================================
  // JUPYTER NOTEBOOK CODE SANDBOX RUNTIME ENGINE
  // ========================================================================
  const handleSandboxBotUpdate = useCallback((bot: DiffDriveState, minLidarDist: number) => {
    setSandboxTelemetry({ bot, minLidarDist });
  }, []);

  const handleStopSandbox = useCallback(() => {
    soundEngine.playClick();
    sandboxCancelRef.current = true;
    sandboxControlRef.current.leftPwm = 0;
    sandboxControlRef.current.rightPwm = 0;
  }, []);

  const handleResetSandboxRobot = useCallback(() => {
    soundEngine.playClick();
    sandboxCancelRef.current = true;
    sandboxControlRef.current.isScriptRunning = false;
    sandboxControlRef.current.leftPwm = 0;
    sandboxControlRef.current.rightPwm = 0;
    sandboxControlRef.current.resetSeq += 1;
    sandboxControlRef.current.botState = createInitialSandboxBotState();
    sandboxControlRef.current.trailPoints = [{ x: 0, z: 0 }];
    sandboxVarsRef.current = {};
    executionCounterRef.current = 0;
    setExecutionCounter(0);
    setSandboxTelemetry({
      bot: createInitialSandboxBotState(),
      minLidarDist: 5.2
    });
    setNotebookCells((prev) =>
      prev.map((c) => ({
        ...c,
        executionCount: null,
        status: 'idle'
      }))
    );
  }, []);

  const handleClearSandboxTrail = useCallback(() => {
    soundEngine.playClick();
    sandboxControlRef.current.clearTrailSeq += 1;
  }, []);

  const handleToggleSandboxCameraView = useCallback(() => {
    soundEngine.playClick();
    setSandboxCameraView((prev) => {
      const next = prev === 'follow' ? 'top' : 'follow';
      sandboxControlRef.current.cameraView = next;
      return next;
    });
  }, []);

  const executeSingleCell = useCallback(async (cellId: string): Promise<boolean> => {
    const targetCell = notebookCellsRef.current.find((c) => c.id === cellId);
    if (!targetCell || targetCell.cellType !== 'code') return true;

    setRunningCellId(cellId);
    setActiveCellId(cellId);
    setIsKernelBusy(true);
    setNotebookCells((prev) =>
      prev.map((c) =>
        c.id === cellId
          ? { ...c, status: 'running', outputs: [], durationMs: undefined }
          : c
      )
    );

    const startedAt = performance.now();
    sandboxControlRef.current.isScriptRunning = true;
    const bridge: SandboxHardwareBridge = {
      setMotors: (left, right) => {
        const clampedL = Math.max(-1, Math.min(1, left));
        const clampedR = Math.max(-1, Math.min(1, right));
        sandboxControlRef.current.leftPwm = clampedL;
        sandboxControlRef.current.rightPwm = clampedR;
        sandboxControlRef.current.botState = {
          ...sandboxControlRef.current.botState,
          leftPwm: clampedL,
          rightPwm: clampedR
        };
      },
      stopMotors: () => {
        sandboxControlRef.current.leftPwm = 0;
        sandboxControlRef.current.rightPwm = 0;
        sandboxControlRef.current.botState = {
          ...sandboxControlRef.current.botState,
          leftPwm: 0,
          rightPwm: 0,
          linearSpeed: 0,
          angularSpeed: 0
        };
      },
      sleep: async (seconds: number) => {
        const clampedSec = Math.max(0, Math.min(seconds, 20));
        if (clampedSec <= 0) return;
        const stepDt = 0.025;
        const steps = Math.max(1, Math.round(clampedSec / stepDt));
        const actualDt = clampedSec / steps;
        const stepMs = actualDt * 1000;
        const startWall = performance.now();

        for (let i = 0; i < steps; i++) {
          if (sandboxCancelRef.current) break;
          const nextBot = stepSandboxDifferentialDrive(
            sandboxControlRef.current.botState,
            sandboxControlRef.current.leftPwm,
            sandboxControlRef.current.rightPwm,
            actualDt,
            SANDBOX_ARENA_HALF_EXTENT,
            SANDBOX_OBSTACLES
          );
          sandboxControlRef.current.botState = nextBot;

          const pts = sandboxControlRef.current.trailPoints;
          const last = pts[pts.length - 1];
          if (!last || Math.hypot(nextBot.x - last.x, nextBot.z - last.z) >= 0.05 || i === steps - 1) {
            if (pts.length < 800) {
              pts.push({ x: nextBot.x, z: nextBot.z });
            }
          }

          if (i % 3 === 0 || i === steps - 1) {
            setSandboxTelemetry({
              bot: nextBot,
              minLidarDist: querySandboxLidarMinDistance(
                nextBot,
                SANDBOX_OBSTACLES,
                SANDBOX_ARENA_HALF_EXTENT
              )
            });
          }

          const targetWall = startWall + (i + 1) * stepMs;
          const waitMs = targetWall - performance.now();
          if (waitMs > 2) {
            await new Promise((resolve) => setTimeout(resolve, waitMs));
          } else {
            await new Promise((resolve) => setTimeout(resolve, 4));
          }
        }
      },
      getBotState: () => ({ ...sandboxControlRef.current.botState }),
      onOutput: (entry) => {
        setNotebookCells((prev) =>
          prev.map((c) =>
            c.id === cellId ? { ...c, outputs: [...c.outputs, entry] } : c
          )
        );
      },
      isCancelled: () => sandboxCancelRef.current,
      obstacles: SANDBOX_OBSTACLES,
      arenaHalfExtent: SANDBOX_ARENA_HALF_EXTENT
    };

    try {
      const res = await runJetBotPythonCell(targetCell.source, bridge);
      sandboxVarsRef.current = res.vars;
      executionCounterRef.current += 1;
      const execNum = executionCounterRef.current;
      const elapsedMs = Math.round(performance.now() - startedAt);
      setExecutionCounter(execNum);

      setNotebookCells((prev) =>
        prev.map((c) =>
          c.id === cellId
            ? {
                ...c,
                executionCount: execNum,
                status: !res.ok ? 'error' : 'done',
                durationMs: elapsedMs
              }
            : c
        )
      );
      return res.ok && !sandboxCancelRef.current;
    } finally {
      sandboxControlRef.current.isScriptRunning = false;
      sandboxControlRef.current.leftPwm = 0;
      sandboxControlRef.current.rightPwm = 0;
      sandboxControlRef.current.botState = {
        ...sandboxControlRef.current.botState,
        leftPwm: 0,
        rightPwm: 0,
        linearSpeed: 0,
        angularSpeed: 0
      };
      setSandboxTelemetry({
        bot: sandboxControlRef.current.botState,
        minLidarDist: querySandboxLidarMinDistance(
          sandboxControlRef.current.botState,
          SANDBOX_OBSTACLES,
          SANDBOX_ARENA_HALF_EXTENT
        )
      });
      setRunningCellId(null);
      setIsKernelBusy(false);
    }
  }, []);

  const handleRunCell = useCallback(
    async (cellId: string) => {
      if (isKernelBusy) return;
      soundEngine.playClick();
      sandboxCancelRef.current = false;
      await executeSingleCell(cellId);
    },
    [isKernelBusy, executeSingleCell]
  );

  const handleRunAllCells = useCallback(async () => {
    if (isKernelBusy) return;
    soundEngine.playClick();
    sandboxCancelRef.current = false;
    const codeCellIds = notebookCellsRef.current
      .filter((c) => c.cellType === 'code')
      .map((c) => c.id);
    for (const cid of codeCellIds) {
      if (sandboxCancelRef.current) break;
      const ok = await executeSingleCell(cid);
      if (!ok) break;
    }
  }, [isKernelBusy, executeSingleCell]);

  const handleAddNotebookCell = useCallback((afterCellId?: string) => {
    soundEngine.playClick();
    const newId = `cell-custom-${Date.now()}`;
    const newCell: NotebookCellModel = {
      id: newId,
      cellType: 'code',
      titleVi: 'Ô lệnh Python tùy chỉnh',
      source: `# Viết code điều khiển JetBot (Code đúng mới chạy, code lỗi sẽ báo lỗi và dừng)\nfrom jetbot import Robot\nimport time\n\nrobot = Robot()\nrobot.forward(0.5)\ntime.sleep(1.0)\nrobot.stop()\nprint("Vị trí mới:", robot.position())`,
      executionCount: null,
      outputs: [],
      status: 'idle'
    };
    setNotebookCells((prev) => {
      if (!afterCellId) return [...prev, newCell];
      const idx = prev.findIndex((c) => c.id === afterCellId);
      if (idx === -1) return [...prev, newCell];
      const next = [...prev];
      next.splice(idx + 1, 0, newCell);
      return next;
    });
    setActiveCellId(newId);
  }, []);

  const handleMoveNotebookCell = useCallback((cellId: string, direction: 'up' | 'down') => {
    soundEngine.playClick();
    setNotebookCells((prev) => {
      const idx = prev.findIndex((c) => c.id === cellId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  }, []);

  const handleDeleteNotebookCell = useCallback((cellId: string) => {
    soundEngine.playClick();
    setNotebookCells((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((c) => c.id !== cellId);
    });
  }, []);

  const handleUpdateCellSource = useCallback((cellId: string, source: string) => {
    setNotebookCells((prev) => prev.map((c) => (c.id === cellId ? { ...c, source } : c)));
  }, []);

  const handleClearAllOutputs = useCallback(() => {
    soundEngine.playClick();
    setNotebookCells((prev) =>
      prev.map((c) => ({
        ...c,
        outputs: [],
        executionCount: null,
        status: 'idle',
        durationMs: undefined
      }))
    );
    executionCounterRef.current = 0;
    setExecutionCounter(0);
  }, []);

  const handleInsertSampleToNotebook = useCallback((sample: JetBotCodeSample) => {
    soundEngine.playClick();
    const newId = `cell-sample-${sample.id}-${Date.now()}`;
    const newCell: NotebookCellModel = {
      id: newId,
      cellType: 'code',
      titleVi: `Code mẫu: ${sample.titleVi}`,
      source: sample.code,
      executionCount: null,
      outputs: [],
      status: 'idle'
    };
    setNotebookCells((prev) => [...prev, newCell]);
    setActiveCellId(newId);
  }, []);

  const handleLoadSampleIntoActiveCell = useCallback(
    (sample: JetBotCodeSample) => {
      soundEngine.playClick();
      // Reset robot to origin (0,0) and clear old trail so the selected shape starts fresh!
      sandboxCancelRef.current = true;
      sandboxControlRef.current.isScriptRunning = false;
      sandboxControlRef.current.leftPwm = 0;
      sandboxControlRef.current.rightPwm = 0;
      sandboxControlRef.current.resetSeq += 1;
      sandboxControlRef.current.botState = createInitialSandboxBotState();
      sandboxControlRef.current.trailPoints = [{ x: 0, z: 0 }];
      setSandboxTelemetry({
        bot: createInitialSandboxBotState(),
        minLidarDist: 5.2
      });

      setNotebookCells((prev) => {
        const target = prev.find((c) => c.id === activeCellId && c.cellType === 'code');
        const targetId = target ? target.id : prev.find((c) => c.cellType === 'code')?.id;
        if (!targetId) return prev;
        setActiveCellId(targetId);
        return prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                titleVi: sample.titleVi,
                source: sample.code,
                outputs: [],
                status: 'idle',
                executionCount: null,
                durationMs: undefined
              }
            : c
        );
      });
    },
    [activeCellId]
  );

  const handleRunSampleInSandbox = useCallback((sample: JetBotCodeSample) => {
    soundEngine.playClick();
    const newId = `cell-sample-${sample.id}-${Date.now()}`;
    const newCell: NotebookCellModel = {
      id: newId,
      cellType: 'code',
      titleVi: `Code mẫu: ${sample.titleVi}`,
      source: sample.code,
      executionCount: null,
      outputs: [],
      status: 'idle'
    };
    setNotebookCells((prev) => [...prev, newCell]);
    setActiveCellId(newId);
    setIsCodeSamplesOpen(false);
    setAppMode('sandbox');
    setShowLidarRays3D(true);
    setIsPlaying(true);
    setCameraResetSignal((prev) => prev + 1);
  }, []);

  const handleSwitchHorrorDifficulty = (diff: HorrorDifficulty) => {
    soundEngine.playClick();
    setHorrorDifficulty(diff);
    setHorrorState(createInitialHorrorState(diff));
    setOpenTerminalId(null);
    setPuzzleFeedbackVi(null);
    setShowLidarRays3D(true);
    setIsPlaying(true);
    setCameraResetSignal((prev) => prev + 1);
  };

  const handleRestartHorror = () => {
    soundEngine.playClick();
    setHorrorState(createInitialHorrorState(horrorDifficulty));
    setOpenTerminalId(null);
    setPuzzleFeedbackVi(null);
    setIsPlaying(true);
    setCameraResetSignal((prev) => prev + 1);
  };

  const handleResetGoldArena = () => {
    soundEngine.playClick();
    setLabCoinState((prev) =>
      createInitialLabCoinArena(
        1,
        prev.score,
        prev.levelId,
        prev.ownedItems,
        prev.goldWallet,
        prev.levelGold,
        prev.completedLevels,
        prev.unlockedMaxLevelId
      )
    );
  };

  const handleSelectCityLevel = (targetLevelId: LabCityLevelId) => {
    const unlocked = isLabLevelUnlocked(labCoinState, targetLevelId);
    if (!unlocked) {
      soundEngine.playDamageOrAlarm(0.6);
      setLabCoinState((prev) => selectLabCityLevel(prev, targetLevelId));
      return;
    }
    soundEngine.playClick();
    setIsLabMapModalOpen(false);
    setIsLabShopModalOpen(false);
    setCameraResetSignal((prev) => prev + 1);
    setLabCoinState((prev) => selectLabCityLevel(prev, targetLevelId));
  };

  const handleBuyShopItem = (itemId: LabShopItemId) => {
    const res = buyLabShopItem(labCoinState, itemId);
    setLabCoinState(res.nextState);
    if (res.purchased) {
      soundEngine.playCoinWaveComplete();
      if (itemId === 'vip_mine_ticket') {
        setIsLabShopModalOpen(false);
        setCameraResetSignal((prev) => prev + 1);
      }
    } else {
      soundEngine.playDamageOrAlarm(0.5);
    }
  };

  const handleGrantTestGold = (amount: number = 50000) => {
    soundEngine.playCoinCollect(3);
    setLabCoinState((prev) => {
      const nextLevelGold = prev.levelGold + amount;
      const reachedNow = nextLevelGold >= prev.targetGold;
      const nextCompleted =
        reachedNow && !prev.completedLevels.includes(prev.levelId)
          ? [...prev.completedLevels, prev.levelId]
          : prev.completedLevels;
      const nextUnlockedMax =
        reachedNow && prev.levelId < 5
          ? (Math.max(prev.unlockedMaxLevelId, prev.levelId + 1) as LabCityLevelId)
          : prev.unlockedMaxLevelId;
      return {
        ...prev,
        goldWallet: prev.goldWallet + amount,
        score: prev.score + amount,
        levelGold: nextLevelGold,
        targetReached: prev.targetReached || reachedNow,
        completedLevels: nextCompleted,
        unlockedMaxLevelId: nextUnlockedMax,
        lastEventVi:
          reachedNow && !prev.targetReached && prev.levelId < 5
            ? `ĐÃ NẠP +${amount.toLocaleString('en-US')}$ & ĐẠT MỤC TIÊU LV.${prev.levelId}! ĐÃ MỞ KHÓA CẢNH QUAN LV.${prev.levelId + 1}!`
            : `ĐÃ NẠP +${amount.toLocaleString('en-US')} VÀNG VÀO VÍ! Hãy tới Shop [F] hoặc Điểm Dịch Chuyển [F]!`
      };
    });
  };

  const handleDriveToShopZone = useCallback(() => {
    soundEngine.playClick();
    setIsLabMapModalOpen(false);
    setBotTeleportTarget((prev) => ({
      x: LAB_CITY_SHOP_ZONE.x,
      z: LAB_CITY_SHOP_ZONE.z - 1.4,
      heading: 0,
      seq: (prev?.seq ?? 0) + 1
    }));
  }, []);

  const handleDriveToPortalZone = useCallback(() => {
    soundEngine.playClick();
    setIsLabShopModalOpen(false);
    setBotTeleportTarget((prev) => ({
      x: LAB_CITY_PORTAL_ZONE.x,
      z: LAB_CITY_PORTAL_ZONE.z + 1.4,
      heading: Math.PI,
      seq: (prev?.seq ?? 0) + 1
    }));
  }, []);

  const handleInteractLabZone = useCallback((zoneId: 'shop' | 'portal') => {
    if (zoneId === 'shop') {
      setIsLabMapModalOpen(false);
      setIsLabShopModalOpen((prev) => !prev);
    } else if (zoneId === 'portal') {
      setIsLabShopModalOpen(false);
      setIsLabMapModalOpen((prev) => !prev);
    }
  }, []);

  // Automatically close Shop or Map modal if the player drives outside the physical zone
  useEffect(() => {
    if (appMode !== 'lab') return;
    if (!labCoinState.inShopZone && isLabShopModalOpen) {
      setIsLabShopModalOpen(false);
    }
    if (!labCoinState.inPortalZone && isLabMapModalOpen) {
      setIsLabMapModalOpen(false);
    }
  }, [appMode, labCoinState.inShopZone, labCoinState.inPortalZone, isLabShopModalOpen, isLabMapModalOpen]);

  const handleSolveTerminalOption = (terminalId: string, optionIdx: number) => {
    const result = submitTerminalAnswer(horrorState, terminalId, optionIdx);
    setHorrorState(result.nextState);
    if (result.correct) {
      soundEngine.playSuccess();
      setPuzzleFeedbackVi(
        result.nextState.worldRestored
          ? 'CẢ 3 TRỤ ĐÃ THẮP SÁNG! Tất cả quái vật đã biến mất — Thế giới ngập tràn ánh nắng, cây cối, hoa nở và nhà cửa!'
          : 'MÃ KHÓA CHÍNH XÁC! Đã thắp sáng trụ bảo mật & nạp bù +18% Pin!'
      );
      setTimeout(() => {
        setOpenTerminalId(null);
        setPuzzleFeedbackVi(null);
      }, 950);
    } else {
      soundEngine.playDamageOrAlarm();
      setPuzzleFeedbackVi('SAI MÃ KHÓA! Còi báo động Buzzer kích hoạt (-12% Khung gầm)!');
    }
  };

  const handleBotTelemetryUpdate = useCallback((bot: DiffDriveState, minLidarDist: number) => {
    setBotTelemetry({ bot, minLidarDist });
  }, []);

  const handleTriggerSimulatedImpact = useCallback(
    (source: DamageSourceKind = 'trap_explosive') => {
      soundEngine.playDamageOrAlarm(0.95);
      setHorrorState((prev) => {
        const safeBase = prev.hullIntegrity <= 20 ? { ...prev, hullIntegrity: 85 } : prev;
        return triggerDamageTrauma(safeBase, source, 12);
      });
    },
    []
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.code === 'Escape' && isMusicStudioOpen) {
          setIsMusicStudioOpen(false);
        }
        return;
      }
      if (e.code === 'Escape') {
        if (isMusicStudioOpen) {
          setIsMusicStudioOpen(false);
        } else if (isCodeSamplesOpen) {
          setIsCodeSamplesOpen(false);
        } else if (isComponentModalOpen) {
          handleCloseComponentModal();
        } else if (isLabShopModalOpen) {
          setIsLabShopModalOpen(false);
        } else if (isLabMapModalOpen) {
          setIsLabMapModalOpen(false);
        } else if (openTerminalId) {
          setOpenTerminalId(null);
        }
      } else if (e.code === 'KeyM') {
        soundEngine.playClick();
        setIsMusicStudioOpen((prev) => !prev);
      } else if (e.code === 'KeyH') {
        setBottomDockCollapsed((prev) => !prev);
      } else if (e.code === 'KeyR') {
        handleResetCamera();
      } else if (e.code === 'KeyK' && appMode === 'horror') {
        handleTriggerSimulatedImpact('trap_explosive');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isMusicStudioOpen,
    isCodeSamplesOpen,
    isComponentModalOpen,
    isLabShopModalOpen,
    isLabMapModalOpen,
    openTerminalId,
    appMode,
    handleCloseComponentModal,
    handleResetCamera,
    handleTriggerSimulatedImpact
  ]);

  const selectedPartSpec = JETBOT_PARTS.find((p) => p.id === selectedPartId) || null;
  const activePhotos = selectedPartSpec?.realPhotos || [];
  const currentPhoto = activePhotos[selectedPhotoIndex] || activePhotos[0] || null;

  // Dedicated visual identity for each of the 8 individual component boards
  const COMPONENT_BOARD_THEMES: Record<
    PartId,
    {
      boardTitleVi: string;
      categoryVi: string;
      borderClass: string;
      badgeBgClass: string;
      accentTextClass: string;
      accentHex: string;
    }
  > = {
    jetson_nano: {
      boardTitleVi: 'BẢNG HỒ SƠ RIÊNG #01 • TRUNG TÂM XỬ LÝ AI & GPU',
      categoryVi: 'AI Compute Core • Maxwell 128-Core',
      borderClass: 'border-[#76B900]',
      badgeBgClass: 'bg-[#76B900] text-slate-950',
      accentTextClass: 'text-[#a3e635]',
      accentHex: '#76B900'
    },
    rplidar: {
      boardTitleVi: 'BẢNG HỒ SƠ RIÊNG #02 • CẢM BIẾN QUÉT LASER 360° SLAM',
      categoryVi: 'Optical Triangulation LIDAR • 8000 Hz',
      borderClass: 'border-cyan-400',
      badgeBgClass: 'bg-cyan-400 text-slate-950',
      accentTextClass: 'text-cyan-300',
      accentHex: '#22D3EE'
    },
    camera_csi: {
      boardTitleVi: 'BẢNG HỒ SƠ RIÊNG #03 • THỊ GIÁC MÁY TÍNH GÓC RỘNG',
      categoryVi: 'Sony IMX219 8MP • 160° Fisheye Lens',
      borderClass: 'border-sky-400',
      badgeBgClass: 'bg-sky-400 text-slate-950',
      accentTextClass: 'text-sky-300',
      accentHex: '#38BDF8'
    },
    expansion_power: {
      boardTitleVi: 'BẢNG HỒ SƠ RIÊNG #04 • BO MẠCH MỞ RỘNG, OLED, CÒI & PIN 18650',
      categoryVi: 'Power Management, I2C Driver & 3S Li-ion',
      borderClass: 'border-amber-400',
      badgeBgClass: 'bg-amber-400 text-slate-950',
      accentTextClass: 'text-amber-300',
      accentHex: '#FBBF24'
    },
    drive_motors: {
      boardTitleVi: 'BẢNG HỒ SƠ RIÊNG #05 • ĐỘNG CƠ DC GIẢM TỐC & BÁNH XE CAO SU',
      categoryVi: 'JGA25-370 Geared Motors & 65mm Tires',
      borderClass: 'border-orange-400',
      badgeBgClass: 'bg-orange-400 text-slate-950',
      accentTextClass: 'text-orange-300',
      accentHex: '#FB923C'
    },
    caster_wheels: {
      boardTitleVi: 'BẢNG HỒ SƠ RIÊNG #06 • CỤM BÁNH ĐỠ ĐA HƯỚNG & GÁ ĐỠ TRƯỚC',
      categoryVi: '360° Steel Ball Caster & Front Support',
      borderClass: 'border-emerald-400',
      badgeBgClass: 'bg-emerald-400 text-slate-950',
      accentTextClass: 'text-emerald-300',
      accentHex: '#34D399'
    },
    chassis: {
      boardTitleVi: 'BẢNG HỒ SƠ RIÊNG #07 • KHUNG GẦM NHÔM CNC ANODIZED & TRỤ ĐỒNG',
      categoryVi: '6061 Aluminum Alloy & M3 Brass Standoffs',
      borderClass: 'border-teal-400',
      badgeBgClass: 'bg-teal-400 text-slate-950',
      accentTextClass: 'text-teal-300',
      accentHex: '#2DD4BF'
    },
    wifi_antennas: {
      boardTitleVi: 'BẢNG HỒ SƠ RIÊNG #08 • HỆ THỐNG 2 ANTEN WIFI BĂNG TẦN KÉP',
      categoryVi: 'Dual-Band 2.4GHz / 5GHz High-Gain SMA',
      borderClass: 'border-indigo-400',
      badgeBgClass: 'bg-indigo-400 text-slate-950',
      accentTextClass: 'text-indigo-300',
      accentHex: '#818CF8'
    }
  };

  const activePartTheme =
    (selectedPartSpec && COMPONENT_BOARD_THEMES[selectedPartSpec.id]) ||
    COMPONENT_BOARD_THEMES.jetson_nano;

  const modalTerminal = horrorState.terminals.find((t) => t.id === openTerminalId) || null;
  const hackedCount = horrorState.terminals.filter((t) => t.hacked).length;
  const hudShakeSample =
    appMode === 'horror' && horrorState.screenShakeTimer > 0 && !horrorState.worldRestored
      ? computeScreenShakeOffsets(
          horrorState.screenShakeTimer,
          horrorState.screenShakeDuration,
          horrorState.screenShakeIntensity,
          horrorState.elapsedSeconds
        )
      : null;

  const damageSourceLabelVi: Record<DamageSourceKind, string> = {
    none: 'ỔN ĐỊNH',
    trap_explosive: 'BẪY NỔ ĐỎ (-28 HP)',
    trap_emp: 'BẪY XUNG TỪ EMP',
    trap_stun: 'BẪY CHOÁNG VÀNG (2S)',
    monster_king: 'VUA HỦY DIỆT KING (-50 HP)',
    monster_speed_demon: 'QUÁI TỐC ĐỘ (-15 HP)',
    monster_other: 'QUÁI VẬT TẤN CÔNG',
    terminal_shock: 'SỐC ĐIỆN TRẠM KHÓA'
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070A0F] text-[#F1F5F9] select-none">
      {/* Hidden SVG Unsharp-Mask Optical Filter for Crisp Real Classroom Hardware Photos */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="hd-photo-sharpen" colorInterpolationFilters="sRGB">
            <feConvolveMatrix
              order="3 3"
              kernelMatrix="0 -0.32 0 -0.32 2.28 -0.32 0 -0.32 0"
              preserveAlpha="true"
            />
          </filter>
        </defs>
      </svg>

      {/* 3D WebGL Viewport Container — switches seamlessly between full-viewport and Right 50% Split Pane in Code Sandbox */}
      <div
        data-testid="jetbot-viewport-pane"
        className={
          appMode === 'sandbox'
            ? 'fixed top-12 right-0 bottom-0 left-0 lg:left-1/2 z-10 border-l border-slate-800 bg-[#070A0F]'
            : 'fixed inset-0 z-0'
        }
      >
        <JetBotViewport3D
          appMode={appMode}
          labSubMode={labSubMode}
          selectedPartId={selectedPartId}
          explodeFactor={explodeFactor}
          xrayMode={xrayMode}
          isolatePartMode={isolatePartMode}
          autoRotateAnatomy={autoRotateAnatomy}
          cameraFollowBot={cameraFollowBot}
          showLidarRays3D={showLidarRays3D}
          cameraResetSignal={cameraResetSignal}
          botTeleportTarget={botTeleportTarget}
          isPlaying={isPlaying}
          manualLeftPwm={manualLeftPwm}
          manualRightPwm={manualRightPwm}
          horrorState={horrorState}
          labCoinState={labCoinState}
          sandboxControlRef={sandboxControlRef}
          onSandboxBotUpdate={handleSandboxBotUpdate}
          onSelectPart={(pid) => {
            handleSelectComponent(pid, true);
          }}
          onHoverPart={setHoveredPartId}
          onBotTelemetryUpdate={handleBotTelemetryUpdate}
          onHorrorStateChange={setHorrorState}
          onLabCoinStateChange={setLabCoinState}
          onInteractLabZone={handleInteractLabZone}
          onOpenTerminalModal={(tid) => {
            setPuzzleFeedbackVi(null);
            setOpenTerminalId(tid);
          }}
        />
      </div>

      {/* ====================================================================
          MODE 4: SPLIT-SCREEN JUPYTER NOTEBOOK CODE SANDBOX (LEFT 50% + RIGHT TELEMETRY HUD)
      ==================================================================== */}
      {appMode === 'sandbox' && (
        <>
          <div
            data-testid="sandbox-left-pane"
            className="fixed top-12 left-0 bottom-0 w-full lg:w-1/2 z-20 flex flex-col bg-[#0D1117]"
          >
            <JupyterSandboxPane
              cells={notebookCells}
              activeCellId={activeCellId}
              isKernelBusy={isKernelBusy}
              runningCellId={runningCellId}
              executionCounter={executionCounter}
              onSelectCell={setActiveCellId}
              onUpdateCellSource={handleUpdateCellSource}
              onRunCell={handleRunCell}
              onRunAllCells={handleRunAllCells}
              onStopExecution={handleStopSandbox}
              onResetKernelAndRobot={handleResetSandboxRobot}
              onAddCell={handleAddNotebookCell}
              onDeleteCell={handleDeleteNotebookCell}
              onMoveCell={handleMoveNotebookCell}
              onClearAllOutputs={handleClearAllOutputs}
              onInsertSample={handleInsertSampleToNotebook}
              onLoadSampleIntoActiveCell={handleLoadSampleIntoActiveCell}
            />
          </div>

          {/* Compact Live Telemetry & Camera Bar inside Right 50% 3D Simulation Pane */}
          <div
            data-testid="sandbox-sim-overlay"
            className="fixed top-14 left-3 lg:left-[calc(50%+12px)] z-20 pointer-events-auto flex flex-col gap-2 max-w-[270px]"
          >
            <div className="bg-[#0B101A]/95 border border-slate-800 rounded-xl px-3 py-2.5 shadow-xl space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
                <span className="text-[10px] font-mono-tech uppercase tracking-wider text-[#a3e635] font-semibold">
                  JETBOT SANDBOX 3D
                </span>
                <span
                  data-testid="sandbox-sim-status-label"
                  className={`text-[10px] font-mono-tech font-semibold ${
                    isKernelBusy ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {isKernelBusy ? 'Đang chạy Python...' : 'Sẵn sàng lệnh'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="bg-slate-950/90 border border-slate-800 rounded px-1.5 py-1">
                  <div className="text-[9px] font-mono-tech text-slate-500">X / Z (m)</div>
                  <div
                    data-testid="sandbox-pos-readout"
                    className="text-[11px] font-mono-tech font-bold text-white"
                  >
                    {sandboxTelemetry.bot.x.toFixed(1)}, {sandboxTelemetry.bot.z.toFixed(1)}
                  </div>
                </div>
                <div className="bg-slate-950/90 border border-slate-800 rounded px-1.5 py-1">
                  <div className="text-[9px] font-mono-tech text-slate-500">GÓC HƯỚNG</div>
                  <div className="text-[11px] font-mono-tech font-bold text-sky-300">
                    {((((sandboxTelemetry.bot.heading * 180) / Math.PI) % 360 + 360) % 360).toFixed(0)}°
                  </div>
                </div>
                <div className="bg-slate-950/90 border border-slate-800 rounded px-1.5 py-1">
                  <div className="text-[9px] font-mono-tech text-slate-500">LIDAR MIN</div>
                  <div className="text-[11px] font-mono-tech font-bold text-[#a3e635]">
                    {sandboxTelemetry.minLidarDist.toFixed(2)}m
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono-tech text-slate-400 px-0.5">
                <span>
                  L PWM:{' '}
                  <strong className="text-[#a3e635]">
                    {sandboxTelemetry.bot.leftPwm.toFixed(2)}
                  </strong>
                </span>
                <span>
                  R PWM:{' '}
                  <strong className="text-sky-300">
                    {sandboxTelemetry.bot.rightPwm.toFixed(2)}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80">
                <button
                  type="button"
                  data-testid="sandbox-camera-toggle-btn"
                  onClick={handleToggleSandboxCameraView}
                  className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono-tech text-slate-200 cursor-pointer"
                  title="Đổi góc nhìn 3D giữa Theo sau xe và Nhìn từ trên xuống"
                >
                  <Eye className="w-3 h-3 text-sky-400" />
                  <span>{sandboxCameraView === 'follow' ? 'Theo xe' : 'Từ trên'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearSandboxTrail}
                  className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono-tech text-slate-300 cursor-pointer"
                  title="Xóa đường quỹ đạo xanh trên sàn"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Xóa vệt</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetSandboxRobot}
                  className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono-tech text-[#a3e635] cursor-pointer"
                  title="Đưa JetBot về gốc (0, 0)"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>(0,0)</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ====================================================================
          TOP NAVIGATION & MODE SWITCHER BAR
      ==================================================================== */}
      <header className="fixed top-0 inset-x-0 h-12 z-30 bg-[#070A0F]/95 border-b border-slate-800/80 px-3 flex items-center justify-between gap-2 whitespace-nowrap">
        <button
          onClick={() => {
            soundEngine.playClick();
            setShowTitleModal(true);
          }}
          title="Xem thông tin dự án & Avatar NVIDIA JetBot Nano 3D"
          className="flex items-center gap-2 group cursor-pointer text-left shrink-0"
        >
          <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-[#76B900]/80 bg-slate-900 shadow-sm group-hover:border-[#a3e635] transition-colors shrink-0">
            <img
              src="/jetbot-avatar.svg"
              alt="NVIDIA JetBot Nano 3D Web Avatar"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-sm tracking-tight text-white group-hover:text-[#a3e635] transition-colors">
              JETBOT NANO 3D
            </span>
            <span className="hidden 2xl:inline-block text-[10px] font-mono-tech uppercase px-1.5 py-0.5 rounded bg-slate-800 text-[#76B900] border border-slate-700">
              CMU 10A • CS2N
            </span>
          </div>
        </button>

        {/* Center 4-Mode Segmented Control */}
        <nav className="flex items-center gap-1 bg-slate-900/95 p-1 rounded-lg border border-slate-800 shrink-0">
          <button
            data-testid="mode-anatomy-btn"
            onClick={() => handleSwitchMode('anatomy')}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              appMode === 'anatomy'
                ? 'bg-[#76B900] text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span>1. Cấu Tạo 3D</span>
          </button>

          <button
            data-testid="mode-lab-btn"
            onClick={() => handleSwitchMode('lab')}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              appMode === 'lab'
                ? 'bg-[#76B900] text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>2. Đua Xe Ăn Vàng</span>
          </button>

          <button
            data-testid="mode-horror-btn"
            onClick={() => handleSwitchMode('horror')}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              appMode === 'horror'
                ? 'bg-red-600 text-white font-semibold shadow-sm'
                : 'text-red-300 hover:text-white hover:bg-red-950/60'
            }`}
          >
            <Skull className="w-3.5 h-3.5 shrink-0" />
            <span>3. Kinh Dị & Mê Cung</span>
          </button>

          <button
            data-testid="mode-sandbox-btn"
            onClick={() => handleSwitchMode('sandbox')}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              appMode === 'sandbox'
                ? 'bg-sky-400 text-slate-950 font-semibold shadow-sm'
                : 'text-sky-300 hover:text-white hover:bg-sky-950/60'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 shrink-0" />
            <span>4. Code Sandbox</span>
          </button>
        </nav>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handleResetCamera}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border bg-slate-900 border-slate-700 text-slate-200 hover:text-white hover:border-[#76B900] transition-colors cursor-pointer whitespace-nowrap"
            title="Đưa góc nhìn Camera về đúng trung tâm xe JetBot [Phím R]"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#76B900] shrink-0" />
            <span className="hidden 2xl:inline">Về Giữa Xe [R]</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              setShowLidarRays3D((prev) => !prev);
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
              showLidarRays3D
                ? 'bg-[#76B900]/20 border-[#76B900] text-[#a3e635]'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Bật/Tắt hiệu ứng chùm tia quét Laser 360° từ RPLIDAR trong không gian 3D"
          >
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span>Tia LIDAR 3D</span>
          </button>

          {/* Quick Toggle Ambient Soundscape (Âm Thanh Môi Trường: Gió hú Kinh Dị / Tiếng ồn Thành Phố) */}
          <button
            type="button"
            data-testid="toggle-ambient-btn"
            data-ambient-profile={activeAmbientProfile}
            onClick={() => {
              soundEngine.playClick();
              setAmbientAutoSync(true);
              const syncedProfile = selectAmbientSoundProfile({
                appMode,
                labLevelId: labCoinState.levelId,
                worldRestored: horrorState.worldRestored
              });
              setActiveAmbientProfile(syncedProfile);
              soundEngine.setAmbientProfile(syncedProfile);
              handleToggleAmbient(!ambientEnabled);
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
              ambientEnabled
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-semibold'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Bật/Tắt Âm Thanh Môi Trường (Gió hú nhẹ ở mode Kinh Dị / Tiếng ồn thành phố ở mode Lab)"
          >
            <Wind className={`w-3.5 h-3.5 shrink-0 ${ambientEnabled ? 'text-cyan-300 animate-pulse' : 'text-slate-400'}`} />
            <span>
              {ambientEnabled
                ? `Môi Trường: ${
                    AMBIENT_SOUND_PROFILES.find((p) => p.id === activeAmbientProfile)?.shortTagVi || 'BẬT'
                  }`
                : 'Âm Môi Trường'}
            </span>
          </button>

          {/* Quick Toggle Background Music (Nhạc Nền BGM) */}
          <button
            type="button"
            data-testid="toggle-bgm-btn"
            onClick={() => {
              soundEngine.playClick();
              handleToggleBgm(!bgmEnabled);
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
              bgmEnabled
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-semibold'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Bật/Tắt Nhạc Nền BGM tự động theo màn chơi"
          >
            <Disc3 className={`w-3.5 h-3.5 shrink-0 ${bgmEnabled ? 'animate-spin text-emerald-300' : 'text-slate-400'}`} />
            <span>{bgmEnabled ? 'Nhạc Nền: BẬT' : 'Nhạc Nền'}</span>
          </button>

          {/* Open AI & Studio Music Composer Modal [M] */}
          <button
            type="button"
            data-testid="open-music-studio-btn"
            onClick={() => {
              soundEngine.playClick();
              setIsMusicStudioOpen(true);
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border bg-fuchsia-950/60 hover:bg-fuchsia-900/70 border-fuchsia-500/70 text-fuchsia-200 font-semibold transition-colors cursor-pointer whitespace-nowrap"
            title="Mở Phòng Thu Tạo Nhạc AI (Lyria 3 / WAV) & Chọn Nhạc Nền [Phím M]"
          >
            <Music className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
            <span>Tạo Nhạc [M]</span>
          </button>

          <button
            onClick={toggleSound}
            className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
              soundEnabled
                ? 'bg-[#76B900]/20 border-[#76B900] text-[#76B900]'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title={soundEnabled ? 'Tắt toàn bộ âm thanh hiệu ứng & môi trường' : 'Bật âm thanh hiệu ứng & môi trường'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Operator Web Avatar Pill */}
          <button
            onClick={() => {
              soundEngine.playClick();
              setShowTitleModal(true);
            }}
            title="Hồ sơ điều khiển JetBot Nano — CMU 10A"
            className="hidden 2xl:flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 transition-colors cursor-pointer"
          >
            <img
              src="/favicon.svg"
              alt="Operator Avatar"
              referrerPolicy="no-referrer"
              className="w-5 h-5 rounded"
            />
            <div className="text-left leading-none">
              <div className="text-[10px] font-mono-tech font-bold text-white">PILOT 10A</div>
              <div className="text-[9px] font-mono-tech text-[#76B900]">ONLINE</div>
            </div>
          </button>
        </div>
      </header>

      {/* ====================================================================
          MODE 1: CLEAN UNOBSTRUCTED 3D ANATOMY VIEWPORT
          - No permanent anatomy sidebar cluttering the screen
          - Subtle top-left instruction badge guiding user to click any 3D part
          - Hover tooltip pill when pointing at a 3D component
      ==================================================================== */}
      {appMode === 'anatomy' && !isComponentModalOpen && (
        <div className="fixed top-14 left-4 z-20 max-w-sm bg-[#0B101A]/92 border border-slate-800/90 rounded-xl px-3.5 py-2.5 shadow-xl backdrop-blur-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-xs uppercase tracking-wider text-[#a3e635]">
              Chế Độ Soi Cấu Tạo 3D Trực Tiếp
            </span>
          </div>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Bấm trực tiếp vào <strong className="text-white">bất kỳ linh kiện nào trên xe 3D</strong> để mở{' '}
            <strong className="text-[#a3e635]">Bảng Hồ Sơ & Ảnh Thực Tế Riêng (80%)</strong> của linh kiện đó.
          </p>
          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="open-code-samples-card-btn"
              onClick={() => {
                soundEngine.playClick();
                setIsCodeSamplesOpen(true);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#76B900]/15 hover:bg-[#76B900]/25 border border-[#76B900]/60 text-[11px] font-mono-tech font-semibold text-[#a3e635] transition-colors cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Thư Viện Code Mẫu Python</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('sandbox')}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-mono-tech text-sky-300 transition-colors cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Code Sandbox</span>
            </button>
          </div>
        </div>
      )}

      {appMode === 'anatomy' && hoveredPartId && !isComponentModalOpen && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-slate-950/95 border border-[#76B900] px-4 py-1.5 rounded-lg shadow-2xl flex items-center gap-2">
          <span className="px-1.5 py-0.5 rounded bg-[#76B900] text-slate-950 text-[10px] font-mono-tech font-bold">
            {JETBOT_PARTS.find((p) => p.id === hoveredPartId)?.code}
          </span>
          <span className="text-xs font-display font-bold text-white">
            {JETBOT_PARTS.find((p) => p.id === hoveredPartId)?.nameVi}
          </span>
          <span className="text-[11px] font-mono-tech text-[#a3e635] ml-1">
            — Bấm để mở bảng thông tin riêng (80%)
          </span>
        </div>
      )}

      {/* ====================================================================
          DEDICATED 80% SINGLE-COMPONENT BOARD & ULTRA-SHARP REAL PHOTO MODAL
          - Appears ONLY when clicking a component on the 3D model
          - Each component has its own dedicated board (NO multi-part list clutter)
          - Displays ONLY the clicked component's real photos & specs
          - Closes via the 'X' button, clicking outside on backdrop, or [ESC]
      ==================================================================== */}
      {appMode === 'anatomy' && isComponentModalOpen && selectedPartSpec && (
        <div
          onClick={handleCloseComponentModal}
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            key={selectedPartSpec.id}
            onClick={(e) => e.stopPropagation()}
            className={`w-[80vw] h-[80vh] max-w-[1440px] bg-[#0B101A] border-2 ${activePartTheme.borderClass} rounded-2xl shadow-2xl flex flex-col overflow-hidden`}
          >
            {/* Dedicated Component Board Header */}
            <div className="px-5 py-3.5 bg-slate-950/95 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`px-3 py-1.5 rounded-lg font-mono-tech font-bold text-xs shrink-0 shadow-sm ${activePartTheme.badgeBgClass}`}
                >
                  {selectedPartSpec.code}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-mono-tech font-bold uppercase tracking-wider ${activePartTheme.accentTextClass}`}
                    >
                      {activePartTheme.boardTitleVi}
                    </span>
                    <span className="hidden md:inline-block text-[10px] font-mono-tech px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                      {activePartTheme.categoryVi}
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-lg sm:text-xl text-white truncate mt-0.5">
                    {selectedPartSpec.nameVi}
                  </h2>
                </div>
              </div>

              {/* Isolate 3D + Close (X) Button */}
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setIsolatePartMode((prev) => !prev);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono-tech flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isolatePartMode
                      ? 'bg-[#76B900]/25 border-[#76B900] text-[#a3e635]'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                  title="Tách riêng linh kiện này trên nền 3D phía sau"
                >
                  <Focus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {isolatePartMode ? 'Đang Soi Độc Lập 3D' : 'Soi Độc Lập 3D'}
                  </span>
                </button>

                <button
                  onClick={handleCloseComponentModal}
                  aria-label="Đóng bảng thông tin linh kiện"
                  title="Đóng bảng thông tin riêng (Hoặc click ra ngoài / nhấn ESC)"
                  className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white border border-slate-700 hover:border-red-400 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Dedicated 2-Column Content Area for THIS Component Only */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              {/* Left Column (7 cols): Ultra-Sharp Real Classroom Photo & Zoom Studio */}
              <div className="lg:col-span-7 bg-[#05080D] border-b lg:border-b-0 lg:border-r border-slate-800/90 p-5 flex flex-col min-h-0">
                <div className="flex items-center justify-between gap-2 mb-3 shrink-0 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-[11px] font-mono-tech uppercase flex items-center gap-1.5 shrink-0 ${activePartTheme.accentTextClass}`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Ảnh Thực Tế Của Linh Kiện ({activePhotos.length} Góc Chụp)
                    </span>
                  </div>

                  {/* Optical HD Sharpen & Zoom Toolbar */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setHdSharpenEnabled((prev) => !prev);
                      }}
                      className={`px-2 py-1 rounded text-[10px] font-mono-tech border transition-colors cursor-pointer ${
                        hdSharpenEnabled
                          ? 'bg-emerald-950/90 border-[#76B900] text-[#a3e635] font-semibold'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                      title="Bộ lọc làm nét quang học Unsharp Mask HD cho ảnh chụp linh kiện"
                    >
                      {hdSharpenEnabled ? 'SIÊU NÉT HD: BẬT' : 'SIÊU NÉT HD: TẮT'}
                    </button>

                    {[1, 1.75, 2.5].map((z) => (
                      <button
                        key={z}
                        onClick={() => {
                          soundEngine.playClick();
                          setPhotoZoom(z);
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-mono-tech border transition-colors cursor-pointer ${
                          photoZoom === z
                            ? 'bg-[#76B900] border-[#76B900] text-slate-950 font-bold'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                        title={`Phóng đại ảnh thực tế ${z}x`}
                      >
                        {z}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* High-Clarity Real Photo Viewport */}
                <div className="flex-1 min-h-0 rounded-xl bg-[#030508] border border-slate-800/90 flex items-center justify-center p-3 overflow-auto relative shadow-inner">
                  {currentPhoto ? (
                    <img
                      src={currentPhoto.url}
                      alt={currentPhoto.captionVi}
                      referrerPolicy="no-referrer"
                      style={{
                        transform: `scale(${photoZoom})`,
                        transformOrigin: 'center center'
                      }}
                      className={`max-w-full max-h-full object-contain rounded-lg shadow-2xl transition-transform duration-200 ${
                        hdSharpenEnabled ? 'hd-hardware-photo' : ''
                      }`}
                    />
                  ) : (
                    <div className="text-xs text-slate-500">Không có ảnh thực tế</div>
                  )}

                  {/* Corner Resolution Badge */}
                  <div className="absolute top-3 left-3 pointer-events-none px-2 py-0.5 rounded bg-slate-950/85 border border-slate-800 text-[10px] font-mono-tech text-slate-300">
                    {selectedPartSpec.code} • ẢNH THỰC TẾ PHÒNG LAB CMU 10A
                  </div>

                  {activePhotos.length > 1 && (
                    <div className="absolute top-3 right-3 pointer-events-none px-2.5 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[10px] font-mono-tech text-[#a3e635]">
                      Góc chụp {selectedPhotoIndex + 1} / {activePhotos.length}
                    </div>
                  )}
                </div>

                {/* Photo Caption */}
                {currentPhoto && (
                  <div className="mt-3 bg-slate-900/95 border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 shrink-0">
                    <p className="text-xs text-slate-200 leading-relaxed">
                      <strong className={activePartTheme.accentTextClass}>Chú thích ảnh: </strong>
                      {currentPhoto.captionVi}
                    </p>
                    {photoZoom > 1 && (
                      <button
                        onClick={() => setPhotoZoom(1)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono-tech text-slate-200 shrink-0 cursor-pointer"
                      >
                        Thu về 1x
                      </button>
                    )}
                  </div>
                )}

                {/* Multi-Angle Thumbnail Strip (Only for THIS Component's Photos) */}
                {activePhotos.length > 1 && (
                  <div className="mt-3 flex items-center gap-2.5 overflow-x-auto shrink-0">
                    {activePhotos.map((photo, idx) => {
                      const active = idx === selectedPhotoIndex;
                      return (
                        <button
                          key={idx}
                          onClick={() => {
                            soundEngine.playClick();
                            setSelectedPhotoIndex(idx);
                            setPhotoZoom(1);
                          }}
                          className={`flex items-center gap-2.5 p-1.5 pr-3 rounded-xl border text-left transition-all cursor-pointer shrink-0 ${
                            active
                              ? 'bg-[#76B900]/20 border-[#76B900] text-white shadow-sm'
                              : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt={photo.captionVi}
                            referrerPolicy="no-referrer"
                            className="w-14 h-10 object-cover rounded-lg bg-slate-950 border border-slate-800 hd-hardware-photo"
                          />
                          <div>
                            <div className="text-[10px] font-mono-tech text-[#a3e635] font-semibold">
                              Góc chụp thực tế #{idx + 1}
                            </div>
                            <div className="text-xs font-medium truncate max-w-48">
                              {photo.captionVi}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Column (5 cols): Dedicated Specifications & Operating Principles of THIS Component */}
              <div className="lg:col-span-5 p-5 overflow-y-auto space-y-4 bg-[#0B101A]">
                <div className="p-3.5 rounded-xl bg-slate-900/95 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono-tech uppercase text-slate-400">
                      Học Phần Liên Kết CS2N.ORG
                    </span>
                    <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-slate-950 text-[#a3e635] border border-slate-800">
                      {selectedPartSpec.code}
                    </span>
                  </div>
                  <div className="text-xs font-display font-semibold text-sky-300">
                    {selectedPartSpec.cs2nModule}
                  </div>
                  <div className="text-[11px] font-mono-tech text-slate-400">
                    Tên quốc tế: <span className="text-slate-200">{selectedPartSpec.nameEn}</span>
                  </div>
                </div>

                <div>
                  <div
                    className={`text-xs font-mono-tech uppercase font-semibold mb-1.5 ${activePartTheme.accentTextClass}`}
                  >
                    1. Chức Năng Cốt Lõi Của Linh Kiện Này
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed bg-slate-900/90 p-3.5 rounded-xl border border-slate-800">
                    {selectedPartSpec.summaryVi}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-mono-tech uppercase font-semibold text-sky-400 mb-2">
                    2. Nguyên Lý Hoạt Động Chi Tiết
                  </div>
                  <ul className="space-y-2">
                    {selectedPartSpec.functionBulletsVi.map((bullet, i) => (
                      <li
                        key={i}
                        className="text-xs text-slate-200 leading-relaxed bg-slate-900/70 border border-slate-800/90 rounded-xl p-3 flex items-start gap-2"
                      >
                        <ChevronRight className="w-4 h-4 text-[#76B900] shrink-0 mt-0.5" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="text-xs font-mono-tech uppercase font-semibold text-amber-400 mb-2">
                    3. Bảng Thông Số Kỹ Thuật Riêng ({selectedPartSpec.code})
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {selectedPartSpec.specs.map((spec, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-900/95 px-3.5 py-2.5 rounded-xl border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-400 font-medium">{spec.label}</span>
                        <span className="font-mono-tech text-white font-semibold text-right ml-3">
                          {spec.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-between text-[11px] font-mono-tech text-slate-400 border-t border-slate-800">
                  <span>Click ra ngoài vùng tối hoặc bấm [X] để đóng bảng này</span>
                  <button
                    onClick={handleCloseComponentModal}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-600 text-white font-sans font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Đóng Bảng Riêng [ESC]
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODE 2: MINIATURE CITY (76×76M) — COMPACT HUD, IN-WORLD [F] PROMPTS & POPUP MODALS
          - No CS2N_MODULES ("func") section
          - Map Selection & Shop boards are NOT permanently shown on the lobby HUD
          - Driving to the Shop (0, 13.5) and pressing [F] opens the Shop Modal
          - Driving to the Teleport Portal (0, -13.5) and pressing [F] opens the Map Modal
      ==================================================================== */}
      {appMode === 'lab' && (
        <>
          {/* 1. Compact Top-Left Driving Telemetry, Target Progress & Station GPS Card */}
          <aside
            data-testid="lab-city-hud"
            className="fixed top-14 left-4 w-92 z-20 bg-[#0B101A]/95 border border-slate-800 rounded-xl shadow-2xl p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div>
                <div className="text-[10px] font-mono-tech uppercase text-[#76B900]">
                  THÀNH PHỐ THU NHỎ 76×76M • Mở khóa: {labCoinState.unlockedMaxLevelId}/5 LV
                </div>
                <h2
                  data-testid="active-city-level-title"
                  className="font-display font-bold text-sm text-white mt-0.5"
                >
                  {getLabLevelSpec(labCoinState.levelId).code}:{' '}
                  {getLabLevelSpec(labCoinState.levelId).nameVi}
                </h2>
              </div>
              <div className="text-right">
                <div className="text-[9px] font-mono-tech uppercase text-amber-300">Ví Vàng</div>
                <div
                  data-testid="gold-wallet-balance"
                  className="text-sm font-mono-tech font-bold text-amber-400"
                >
                  {labCoinState.goldWallet.toLocaleString('en-US')} $
                </div>
              </div>
            </div>

            {/* Current Level Target Progress Bar */}
            {(() => {
              const currentLevelSpec = getLabLevelSpec(labCoinState.levelId);
              const pct = Math.min(
                100,
                Math.round((labCoinState.levelGold / Math.max(1, labCoinState.targetGold)) * 100)
              );
              return (
                <div className="bg-slate-950/90 border border-amber-500/40 rounded-lg p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono-tech">
                    <span className="text-slate-300 uppercase flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Mục Tiêu {currentLevelSpec.code}:</span>
                    </span>
                    <span
                      data-testid="level-target-progress-text"
                      className="text-amber-300 font-bold"
                    >
                      {labCoinState.levelGold.toLocaleString('en-US')} /{' '}
                      {labCoinState.targetGold.toLocaleString('en-US')} $ ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${
                        labCoinState.targetReached
                          ? 'bg-emerald-400'
                          : 'bg-gradient-to-r from-amber-500 to-yellow-300'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-0.5 text-[10px] font-mono-tech">
                    {labCoinState.targetReached ? (
                      <span className="text-emerald-400 font-bold">
                        ✓ ĐÃ ĐẠT TARGET! Hãy tới Cổng Dịch Chuyển [F] qua LV mới!
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Đạt 100% Target để tự động mở khóa Map tiếp theo
                      </span>
                    )}
                    <button
                      onClick={handleResetGoldArena}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer shrink-0 ml-2"
                    >
                      Rải Lại Vàng
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Active Multipliers & Test Gold Grant */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="bg-slate-950/90 border border-slate-800 rounded p-1.5">
                <div className="text-[9px] font-mono-tech text-slate-400 uppercase">Hệ Số Tiền</div>
                <div
                  data-testid="active-gold-multiplier"
                  className="text-xs font-mono-tech font-bold text-amber-400"
                >
                  x{labCoinState.goldMultiplier} Vàng
                </div>
              </div>
              <div className="bg-slate-950/90 border border-slate-800 rounded p-1.5">
                <div className="text-[9px] font-mono-tech text-slate-400 uppercase">Tốc Độ Xe</div>
                <div
                  data-testid="active-speed-multiplier"
                  className="text-xs font-mono-tech font-bold text-sky-400"
                >
                  {(labCoinState.speedMultiplier * 100).toFixed(0)}%
                </div>
              </div>
              <button
                data-testid="grant-test-gold-btn"
                onClick={() => handleGrantTestGold(50000)}
                title="Nạp nhanh +50,000 Vàng để thử nghiệm mở khóa LV & mua Vé Hầm Mỏ VIP"
                className="bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/60 rounded p-1.5 flex flex-col items-center justify-center cursor-pointer transition-colors"
              >
                <span className="text-[9px] font-mono-tech text-emerald-300 uppercase">Thử Nghiệm</span>
                <span className="text-[11px] font-mono-tech font-bold text-emerald-400">+50,000$</span>
              </button>
            </div>

            {/* In-World Physical Station GPS Locator (Shop & Teleport Portal) */}
            <div className="bg-slate-900/95 border border-slate-700/80 rounded-lg p-2.5 space-y-2">
              <div className="text-[10px] font-mono-tech uppercase text-slate-300 font-semibold flex items-center justify-between">
                <span>Vị Trí Trạm Tương Tác Trong Map 3D:</span>
                <span className="text-[#a3e635]">Lái tới & Bấm [F]</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* Physical Shop Station Locator */}
                <div
                  className={`p-2 rounded-lg border transition-colors ${
                    labCoinState.inShopZone
                      ? 'bg-amber-950/80 border-amber-400'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-tech">
                    <span className="text-amber-300 font-bold flex items-center gap-1">
                      <ShoppingBag className="w-3 h-3" /> SHOP [F]
                    </span>
                    <span className="text-slate-400">{labCoinState.distanceToShop.toFixed(1)}m</span>
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5">Đại lộ Nam (0, +13.5)</div>
                  <button
                    data-testid="drive-to-shop-btn"
                    onClick={handleDriveToShopZone}
                    className="mt-1.5 w-full py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-[10px] font-mono-tech font-semibold cursor-pointer"
                  >
                    {labCoinState.inShopZone ? 'Đang ở Shop [Nhấn F]' : 'Lái Tới Shop →'}
                  </button>
                </div>

                {/* Physical Teleport Portal Station Locator */}
                <div
                  className={`p-2 rounded-lg border transition-colors ${
                    labCoinState.inPortalZone
                      ? 'bg-sky-950/80 border-sky-400'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-tech">
                    <span className="text-sky-300 font-bold flex items-center gap-1">
                      <Navigation className="w-3 h-3" /> CỔNG MAP [F]
                    </span>
                    <span className="text-slate-400">{labCoinState.distanceToPortal.toFixed(1)}m</span>
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5">Đại lộ Bắc (0, -13.5)</div>
                  <button
                    data-testid="drive-to-portal-btn"
                    onClick={handleDriveToPortalZone}
                    className="mt-1.5 w-full py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-sky-200 text-[10px] font-mono-tech font-semibold cursor-pointer"
                  >
                    {labCoinState.inPortalZone ? 'Đang ở Cổng [Nhấn F]' : 'Lái Tới Cổng →'}
                  </button>
                </div>
              </div>
            </div>

            {labCoinState.lastEventVi && (
              <div className="px-2.5 py-1.5 rounded bg-slate-950/90 border border-amber-400/40 text-[10px] font-mono-tech text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="leading-snug">{labCoinState.lastEventVi}</span>
              </div>
            )}
          </aside>

          {/* 2. Prominent Floating [F] Interaction Prompt Banner when standing inside Shop or Teleport Portal */}
          {labCoinState.inShopZone && !isLabShopModalOpen && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30">
              <button
                data-testid="lab-shop-f-prompt"
                onClick={() => handleInteractLabZone('shop')}
                className="bg-amber-950/95 hover:bg-amber-900 border-2 border-amber-400 text-amber-100 px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-3 cursor-pointer transition-transform hover:scale-105"
              >
                <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-mono-tech font-bold text-xs">
                  PHÍM [F]
                </span>
                <div className="text-left">
                  <div className="text-[10px] font-mono-tech uppercase text-amber-300">
                    ĐANG Ở TRẠM CỬA HÀNG PHỤ KIỆN & VÉ VIP
                  </div>
                  <div className="text-xs font-display font-bold text-white">
                    Bấm phím [F] (hoặc click vào đây) để mở Bảng Shop Phụ Kiện
                  </div>
                </div>
              </button>
            </div>
          )}

          {labCoinState.inPortalZone && !isLabMapModalOpen && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30">
              <button
                data-testid="lab-portal-f-prompt"
                onClick={() => handleInteractLabZone('portal')}
                className="bg-sky-950/95 hover:bg-sky-900 border-2 border-sky-400 text-sky-100 px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-3 cursor-pointer transition-transform hover:scale-105"
              >
                <span className="px-2.5 py-1 rounded-lg bg-sky-400 text-slate-950 font-mono-tech font-bold text-xs">
                  PHÍM [F]
                </span>
                <div className="text-left">
                  <div className="text-[10px] font-mono-tech uppercase text-sky-300">
                    ĐANG Ở ĐIỂM DỊCH CHUYỂN CẢNH QUAN
                  </div>
                  <div className="text-xs font-display font-bold text-white">
                    Bấm phím [F] (hoặc click vào đây) để mở Bảng Chọn Map (5 LV & Hầm Mỏ VIP)
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* 3. POPUP MODAL A: PHYSICAL IN-WORLD SHOP BOARD (Opens ONLY at Shop via [F]) */}
          {isLabShopModalOpen && (
            <div
              onClick={() => setIsLabShopModalOpen(false)}
              className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <div
                data-testid="lab-shop-modal"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl bg-[#0B101A] border-2 border-amber-400 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
              >
                <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400 flex items-center justify-center text-amber-300">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono-tech uppercase text-amber-300">
                        TRẠM CỬA HÀNG TRONG THÀNH PHỐ (TỌA ĐỘ 0, +13.5) • TƯƠNG TÁC [F]
                      </div>
                      <h3 className="font-display font-bold text-lg text-white">
                        Cửa Hàng Phụ Kiện Nâng Cấp & Vé Hầm Mỏ VIP
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right bg-slate-900 px-3 py-1.5 rounded-lg border border-amber-500/40">
                      <div className="text-[9px] font-mono-tech uppercase text-amber-300">Số Dư Ví Vàng</div>
                      <div className="text-sm font-mono-tech font-bold text-amber-400">
                        {labCoinState.goldWallet.toLocaleString('en-US')} $
                      </div>
                    </div>
                    <button
                      data-testid="close-lab-shop-modal"
                      onClick={() => setIsLabShopModalOpen(false)}
                      className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white border border-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
                  <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2">
                    <span className="text-xs text-slate-300">
                      Mua phụ kiện để tăng tốc độ chạy, nhân đôi tiền vàng hoặc mở khóa Map Hầm Mỏ Hoàng Kim VIP!
                    </span>
                    <button
                      onClick={() => handleGrantTestGold(50000)}
                      className="px-2.5 py-1 rounded bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/60 text-[10px] font-mono-tech text-emerald-300 shrink-0 cursor-pointer"
                    >
                      +50,000$ Vàng Thử
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {LAB_SHOP_ITEMS.map((item) => {
                      const owned = labCoinState.ownedItems.includes(item.id);
                      const canAfford = labCoinState.goldWallet >= item.cost;

                      return (
                        <div
                          key={item.id}
                          data-testid={`shop-item-card-${item.id}`}
                          className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 ${
                            item.isVip
                              ? 'bg-gradient-to-r from-amber-950/90 via-yellow-950/80 to-amber-950/90 border-yellow-400 shadow-lg'
                              : owned
                                ? 'bg-emerald-950/35 border-emerald-500/50'
                                : 'bg-slate-900/95 border-slate-800'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-sm font-display font-bold ${
                                  item.isVip ? 'text-yellow-300' : 'text-white'
                                }`}
                              >
                                {item.nameVi}
                              </span>
                              <span
                                className={`text-[10px] font-mono-tech px-2 py-0.5 rounded ${
                                  item.isVip
                                    ? 'bg-yellow-400 text-slate-950 font-bold'
                                    : 'bg-slate-800 text-sky-300'
                                }`}
                              >
                                {item.badgeVi}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                              {item.descriptionVi}
                            </p>
                          </div>

                          <button
                            data-testid={`buy-shop-item-${item.id}`}
                            onClick={() => handleBuyShopItem(item.id)}
                            disabled={owned && item.id !== 'vip_mine_ticket'}
                            className={`px-4 py-2 rounded-xl font-mono-tech text-xs font-bold shrink-0 transition-all cursor-pointer ${
                              owned
                                ? item.id === 'vip_mine_ticket'
                                  ? 'bg-yellow-400 hover:bg-yellow-300 text-slate-950'
                                  : 'bg-emerald-900/60 border border-emerald-500/50 text-emerald-300 cursor-default'
                                : canAfford
                                  ? item.isVip
                                    ? 'bg-yellow-400 hover:bg-yellow-300 text-slate-950 shadow-md'
                                    : 'bg-[#76B900] hover:bg-[#8ad600] text-slate-950'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                          >
                            {owned
                              ? item.id === 'vip_mine_ticket'
                                ? 'DỊCH CHUYỂN VÀO MỎ VIP →'
                                : 'ĐÃ TRANG BỊ'
                              : `MUA: ${item.cost.toLocaleString('en-US')} $`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs font-mono-tech text-slate-400">
                  <span>Nhấn [F], [ESC] hoặc click ra ngoài để đóng bảng Shop</span>
                  <button
                    onClick={() => setIsLabShopModalOpen(false)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                  >
                    Đóng Bảng Shop [F]
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. POPUP MODAL B: PHYSICAL IN-WORLD MAP SELECTION BOARD (Opens ONLY at Teleport Portal via [F]) */}
          {isLabMapModalOpen && (
            <div
              onClick={() => setIsLabMapModalOpen(false)}
              className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <div
                data-testid="lab-map-modal"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl bg-[#0B101A] border-2 border-sky-400 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
              >
                <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-400/20 border border-sky-400 flex items-center justify-center text-sky-300">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono-tech uppercase text-sky-300">
                        ĐIỂM DỊCH CHUYỂN CẢNH QUAN (TỌA ĐỘ 0, -13.5) • MỞ KHÓA TUẦN TỰ TỪNG LV
                      </div>
                      <h3 className="font-display font-bold text-lg text-white">
                        Bảng Chọn Map Cảnh Quan (5 Level Thành Phố & Hầm Mỏ VIP)
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right bg-slate-900 px-3 py-1.5 rounded-lg border border-sky-500/40">
                      <div className="text-[9px] font-mono-tech uppercase text-sky-300">Tiến Độ Mở Khóa</div>
                      <div className="text-xs font-mono-tech font-bold text-white">
                        LV.{labCoinState.unlockedMaxLevelId} / 5 Cảnh Quan
                      </div>
                    </div>
                    <button
                      data-testid="close-lab-map-modal"
                      onClick={() => setIsLabMapModalOpen(false)}
                      className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white border border-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-3 max-h-[72vh] overflow-y-auto">
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 flex items-center justify-between gap-3">
                    <span>
                      Hoàn thành <strong className="text-amber-300">Mục Tiêu (Target)</strong> của map hiện tại để mở khóa map tiếp theo! Riêng <strong className="text-yellow-300">Hầm Mỏ Hoàng Kim VIP</strong> mở khóa bằng Vé VIP tại Shop.
                    </span>
                    <span className="text-[11px] font-mono-tech text-emerald-400 shrink-0">
                      Đã hoàn thành: {labCoinState.completedLevels.length}/5
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {LAB_CITY_LEVELS.map((lvl) => {
                      const isCurrent = labCoinState.levelId === lvl.id;
                      const isDone = labCoinState.completedLevels.includes(lvl.id);
                      const isUnlocked = isLabLevelUnlocked(labCoinState, lvl.id);
                      const prevLevelSpec =
                        lvl.id > 1 && lvl.id <= 5
                          ? getLabLevelSpec((lvl.id - 1) as LabCityLevelId)
                          : null;

                      return (
                        <div
                          key={lvl.id}
                          data-testid={`map-card-level-${lvl.id}`}
                          data-unlocked={isUnlocked ? 'true' : 'false'}
                          className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                            !isUnlocked
                              ? 'bg-slate-950/70 border-slate-800/80 opacity-80'
                              : lvl.id === 6
                                ? 'bg-gradient-to-br from-amber-950/85 to-yellow-950/75 border-yellow-400 shadow-lg'
                                : isCurrent
                                  ? 'bg-sky-950/60 border-sky-400 ring-1 ring-sky-400'
                                  : 'bg-slate-900/95 border-slate-700 hover:border-sky-400/70'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-xs font-mono-tech font-bold px-2 py-0.5 rounded ${
                                  lvl.id === 6
                                    ? 'bg-yellow-400 text-slate-950'
                                    : isUnlocked
                                      ? 'bg-[#76B900] text-slate-950'
                                      : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {lvl.code} • {lvl.locationVi}
                              </span>
                              {!isUnlocked ? (
                                <span className="flex items-center gap-1 text-[10px] font-mono-tech text-rose-400 font-semibold">
                                  <Lock className="w-3.5 h-3.5" /> ĐANG KHÓA
                                </span>
                              ) : isDone ? (
                                <span className="flex items-center gap-1 text-[10px] font-mono-tech text-emerald-400 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> ĐÃ ĐẠT TARGET
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono-tech text-sky-300 font-semibold">
                                  ĐÃ MỞ KHÓA
                                </span>
                              )}
                            </div>

                            <h4 className="font-display font-bold text-sm text-white mt-2">
                              {lvl.nameVi}
                            </h4>
                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                              {lvl.descriptionVi}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                            <div className="text-[11px] font-mono-tech">
                              <div className="text-amber-300 font-bold">
                                Target: {lvl.targetGold.toLocaleString('en-US')} $
                              </div>
                              <div className="text-slate-400 text-[10px]">
                                {lvl.coinCount} đồng • Mệnh giá {lvl.baseCoinValue.toLocaleString('en-US')}$
                              </div>
                            </div>

                            <button
                              data-testid={`select-city-level-${lvl.id}`}
                              onClick={() => handleSelectCityLevel(lvl.id)}
                              disabled={!isUnlocked}
                              className={`px-3 py-1.5 rounded-lg font-mono-tech text-xs font-bold transition-all ${
                                !isUnlocked
                                  ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                                  : isCurrent
                                    ? 'bg-sky-400 text-slate-950 cursor-pointer'
                                    : lvl.id === 6
                                      ? 'bg-yellow-400 hover:bg-yellow-300 text-slate-950 cursor-pointer'
                                      : 'bg-[#76B900] hover:bg-[#8ad600] text-slate-950 cursor-pointer'
                              }`}
                            >
                              {!isUnlocked
                                ? lvl.requiresVipTicket
                                  ? 'Cần Mua Vé VIP Ở Shop'
                                  : `Cần Qua LV.${lvl.id - 1} (${((prevLevelSpec?.targetGold || 15000) / 1000).toFixed(0)}K$)`
                                : isCurrent
                                  ? 'ĐANG Ở MAP NÀY'
                                  : 'DỊCH CHUYỂN TỚI →'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs font-mono-tech text-slate-400">
                  <span>Nhấn [F], [ESC] hoặc click ra ngoài để đóng bảng Chọn Map</span>
                  <button
                    onClick={() => setIsLabMapModalOpen(false)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                  >
                    Đóng Bảng Map [F]
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ====================================================================
          MODE 3: HORROR & MAZE SURVIVAL HUD (TOP-LEFT COMPACT TELEMETRY)
      ==================================================================== */}
      {appMode === 'horror' && (
        <aside
          data-testid="horror-survival-hud"
          data-shake-active={hudShakeSample?.active ? 'true' : 'false'}
          style={
            hudShakeSample?.active
              ? {
                  transform: `translate3d(${(hudShakeSample.hudOffsetX * 0.85).toFixed(2)}px, ${(hudShakeSample.hudOffsetY * 0.85).toFixed(2)}px, 0) rotate(${(hudShakeSample.hudRotateDeg * 0.75).toFixed(3)}deg)`
                }
              : undefined
          }
          className={`fixed top-14 left-4 w-88 z-20 bg-[#0B101A]/95 rounded-lg shadow-2xl p-3.5 space-y-2.5 transition-colors ${
            hudShakeSample?.active
              ? 'border-2 border-red-500 ring-2 ring-red-500/50 bg-red-950/90'
              : 'border border-red-900/60'
          }`}
        >
          {/* Active Screen-Shake Trauma Impact Telemetry Banner */}
          {hudShakeSample?.active && (
            <div
              data-testid="hud-trauma-alert-banner"
              className="bg-red-600/95 border border-red-300 rounded px-2.5 py-1.5 text-[11px] font-mono-tech text-white font-bold flex items-center justify-between shadow-lg animate-pulse"
            >
              <span className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                <span>RUNG CHẤN: {damageSourceLabelVi[horrorState.lastDamageSource]}</span>
              </span>
              <span className="px-1.5 py-0.5 rounded bg-black/50 text-yellow-300 text-[10px]">
                {(horrorState.screenShakeIntensity * 100).toFixed(0)}%
              </span>
            </div>
          )}

          {/* Header + 3-Way Mode Selector (Thường / Hardcore / Mê Cung) */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 gap-1">
            <div className="flex items-center gap-1.5">
              {horrorState.worldRestored ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-red-500" />
              )}
              <span className="font-display font-bold text-xs uppercase tracking-wider text-red-400">
                {horrorState.worldRestored
                  ? 'THẾ GIỚI HỒI SINH'
                  : horrorDifficulty === 'maze'
                    ? 'MÊ CUNG TỬ THẦN'
                    : 'NIGHTFALL LAB'}
              </span>
            </div>

            <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded border border-slate-800">
              <button
                onClick={() => handleSwitchHorrorDifficulty('normal')}
                className={`px-2 py-0.5 rounded text-[10px] font-mono-tech uppercase transition-colors cursor-pointer ${
                  horrorDifficulty === 'normal'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Thường
              </button>
              <button
                onClick={() => handleSwitchHorrorDifficulty('hardcore')}
                className={`px-2 py-0.5 rounded text-[10px] font-mono-tech uppercase flex items-center gap-1 transition-colors cursor-pointer ${
                  horrorDifficulty === 'hardcore'
                    ? 'bg-fuchsia-600 text-white font-bold'
                    : 'text-fuchsia-300 hover:text-white'
                }`}
              >
                <Flame className="w-2.5 h-2.5" />
                <span>Hardcore</span>
              </button>
              <button
                onClick={() => handleSwitchHorrorDifficulty('maze')}
                className={`px-2 py-0.5 rounded text-[10px] font-mono-tech uppercase transition-colors cursor-pointer ${
                  horrorDifficulty === 'maze'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'text-cyan-300 hover:text-white'
                }`}
              >
                Mê Cung
              </button>
            </div>
          </div>

          {/* World Restored Celebration Banner */}
          {horrorState.worldRestored ? (
            <div className="bg-emerald-950/90 border border-emerald-500/70 rounded p-2.5 space-y-2">
              <div className="text-[11px] font-semibold text-emerald-200 leading-snug">
                Cả 3 trụ đã thắp sáng! Toàn bộ quái vật đã biến mất, bầu trời nắng ấm, cây cối, hoa và ngôi làng đã mọc lên!
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRestartHorror}
                  className="w-full py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Chơi Lại Từ Đầu (Restart)
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Mode Explanation Banner */}
              {horrorDifficulty === 'hardcore' && (
                <div className="bg-fuchsia-950/80 border border-fuchsia-500/60 rounded px-2.5 py-1.5 text-[11px] text-fuchsia-200 leading-snug">
                  <strong className="text-fuchsia-300">HARDCORE (TẦM NHÌN CỰC THẤP):</strong> Chỉ nhìn thấy vật thể khi lại sát gần (&lt;4m) & đèn pha hỏng! Hãy tập trung nhìn <strong>Radar LIDAR</strong>!
                </div>
              )}
              {horrorDifficulty === 'maze' && (
                <div className="bg-cyan-950/80 border border-cyan-500/60 rounded px-2.5 py-1.5 text-[11px] text-cyan-100 leading-snug">
                  <strong className="text-cyan-300">MÊ CUNG:</strong> Nhặt <strong>Mảnh Heal (+25HP)</strong> & <strong>Boost (5s)</strong>. Nấp vào <strong>Hốc Trốn</strong> khi gặp <strong>Quái Tốc Độ (15HP)</strong>, né <strong>Vua King (50HP)</strong>, Bẫy Nổ Đỏ & Bẫy Choáng Vàng (2s)!
                </div>
              )}
            </>
          )}

          {/* Active Safe Zone / Alcove / Super Boost Status */}
          {horrorState.inAlcoveId && (
            <div className="bg-cyan-950/90 border border-cyan-400 rounded px-2.5 py-1.5 text-[11px] font-mono-tech text-cyan-200">
              ĐANG TRỐN TRONG HỐC AN TOÀN: Quái vật trên hành lang thẳng không thể thấy bạn!
            </div>
          )}
          {horrorState.inSafeZoneTerminalId && (
            <div className="bg-sky-950/85 border border-sky-400/70 rounded px-2.5 py-1.5 text-[11px] text-sky-200 font-mono-tech">
              TRONG VÒNG BẢO VỆ TRẠM: Quái bị cản bên ngoài & sẽ tự bỏ đi sau 3.5 giây!
            </div>
          )}
          {horrorState.superBoostTimer > 0 && (
            <div className="bg-amber-950/90 border border-amber-400 rounded px-2.5 py-1 text-[11px] font-mono-tech text-amber-200 flex items-center justify-between">
              <span>MẢNH SIÊU TỐC [SHIFT] ĐANG KÍCH HOẠT:</span>
              <span className="font-bold">{horrorState.superBoostTimer.toFixed(1)}s</span>
            </div>
          )}

          {/* Battery & Hull Bars */}
          <div className="space-y-2">
            <div>
              <div className="flex justify-between text-[11px] font-mono-tech mb-0.5">
                <span className="flex items-center gap-1 text-slate-300">
                  <BatteryCharging className="w-3.5 h-3.5 text-amber-400" /> Pin Lithium 18650
                </span>
                <span className="text-amber-400">{horrorState.bot.batteryPct.toFixed(0)}%</span>
              </div>
              <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${horrorState.bot.batteryPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono-tech mb-0.5">
                <span className="flex items-center gap-1 text-slate-300">
                  <Heart className="w-3.5 h-3.5 text-emerald-400" /> Độ bền Khung Gầm (HP)
                </span>
                <span className="text-emerald-400">{horrorState.hullIntegrity.toFixed(0)} / 100 HP</span>
              </div>
              <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${horrorState.hullIntegrity}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-tech text-slate-400 pt-0.5">
            <span>
              Tọa độ: ({horrorState.bot.x.toFixed(1)}, {horrorState.bot.z.toFixed(1)})
            </span>
            <span className="text-amber-400 font-semibold">Trụ thắp sáng: {hackedCount} / 3</span>
          </div>

          {/* 3 Security Terminals Progress */}
          <div className="pt-1 border-t border-slate-800">
            <div className="grid grid-cols-3 gap-1.5">
              {horrorState.terminals.map((t) => {
                const dist = Math.hypot(horrorState.bot.x - t.x, horrorState.bot.z - t.z);
                return (
                  <div
                    key={t.id}
                    className={`px-2 py-1.5 rounded border text-center font-mono-tech ${
                      t.hacked
                        ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                        : 'bg-slate-900 border-amber-500/40 text-amber-300'
                    }`}
                  >
                    <div className="text-[10px] font-bold">{t.code}</div>
                    <div className="text-[9px] text-slate-400 mt-0.5">
                      {t.hacked ? 'ĐÃ SÁNG' : `Cách ${dist.toFixed(0)}m`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {horrorState.warningMessageVi && (
            <div className="bg-red-950/90 border border-red-500/60 rounded px-2.5 py-1.5 text-xs text-red-200 font-medium">
              {horrorState.warningMessageVi}
            </div>
          )}

          {horrorState.activeTerminalId && !openTerminalId && (
            <button
              onClick={() => setOpenTerminalId(horrorState.activeTerminalId)}
              className="w-full py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs uppercase tracking-wider shadow-lg cursor-pointer"
            >
              Nhấn [E] hoặc Bấm để Thắp Sáng Trụ Bảo Mật
            </button>
          )}
        </aside>
      )}

      {/* ====================================================================
          BOTTOM TELEOPERATION & CONTROL DOCK (COLLAPSIBLE WITH [H], HIDDEN IN SANDBOX)
      ==================================================================== */}
      {appMode !== 'sandbox' && (
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
        <button
          onClick={() => setBottomDockCollapsed((prev) => !prev)}
          className="mb-1 px-3 py-0.5 rounded-t bg-slate-900/95 border border-b-0 border-slate-700 text-[10px] font-mono-tech text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
        >
          {bottomDockCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3" /> Mở bảng điều khiển [H]
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" /> Thu gọn bảng [H]
            </>
          )}
        </button>

        {!bottomDockCollapsed && (
          <div className="bg-[#0B101A]/95 border border-slate-800 rounded-xl shadow-2xl px-4 py-2.5 flex items-center gap-3">
            {appMode === 'anatomy' && (
              <>
                <div className="flex items-center gap-3">
                  <Layers className="w-4 h-4 text-[#76B900]" />
                  <div>
                    <div className="flex justify-between text-[11px] font-mono-tech">
                      <span className="text-slate-300">Tách Lớp 3D (Exploded View)</span>
                      <span className="text-[#76B900] ml-3">{(explodeFactor * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={explodeFactor}
                      onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                      className="w-36 accent-[#76B900] cursor-pointer mt-1"
                    />
                  </div>
                </div>

                <div className="h-7 w-px bg-slate-800" />

                <button
                  onClick={() => setIsolatePartMode((prev) => !prev)}
                  disabled={!selectedPartId}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                    isolatePartMode && selectedPartId
                      ? 'bg-[#76B900]/20 border-[#76B900] text-[#a3e635]'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white disabled:opacity-40'
                  }`}
                >
                  <Focus className="w-3.5 h-3.5" />
                  <span>Soi Độc Lập</span>
                </button>

                <button
                  onClick={() => setXrayMode((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                    xrayMode
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>X-Ray</span>
                </button>

                <button
                  onClick={() => setAutoRotateAnatomy((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                    autoRotateAnatomy
                      ? 'bg-[#76B900]/20 border-[#76B900] text-[#76B900]'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tự Xoay 360°</span>
                </button>

                <div className="h-7 w-px bg-slate-800" />

                <button
                  type="button"
                  data-testid="open-code-samples-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    setIsCodeSamplesOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#76B900] bg-[#76B900]/20 hover:bg-[#76B900]/30 text-[#a3e635] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Code Mẫu Python</span>
                </button>
              </>
            )}

            {appMode === 'lab' && (
              <>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsPlaying((prev) => !prev)}
                    className="px-3 py-1.5 rounded-lg bg-[#76B900] text-slate-950 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Tạm dừng' : 'Chạy'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setManualLeftPwm(0);
                      setManualRightPwm(0);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
                  >
                    Phanh (0 PWM)
                  </button>
                </div>

                <div className="h-7 w-px bg-slate-800" />

                <div className="flex items-center gap-4">
                  <div>
                    <div className="flex justify-between text-[10px] font-mono-tech text-slate-300">
                      <span>Bánh Trái (vL PWM)</span>
                      <span className="text-[#76B900] ml-2">{manualLeftPwm.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={manualLeftPwm}
                      onChange={(e) => setManualLeftPwm(parseFloat(e.target.value))}
                      className="w-28 accent-[#76B900] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono-tech text-slate-300">
                      <span>Bánh Phải (vR PWM)</span>
                      <span className="text-sky-400 ml-2">{manualRightPwm.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={manualRightPwm}
                      onChange={(e) => setManualRightPwm(parseFloat(e.target.value))}
                      className="w-28 accent-sky-400 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="h-7 w-px bg-slate-800" />

                <div className="text-[11px] font-mono-tech text-slate-400">
                  Phím tắt: <span className="text-white">[W/A/S/D]</span> Lái ăn vàng né vật cản •{' '}
                  <span className="text-white">[SHIFT]</span> Tăng tốc
                </div>
              </>
            )}

            {appMode === 'horror' && (
              <>
                <div className="flex items-center gap-3 text-xs font-mono-tech">
                  <span className="text-slate-300">
                    <strong className="text-white">[W/A/S/D]</strong> Lái
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-amber-300">
                    <strong className="text-amber-400">[SHIFT]</strong> Chạy nhanh (Lộ vị trí!)
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-300">
                    <strong className="text-sky-400">[C]</strong> Chạy êm
                  </span>
                </div>

                <div className="h-7 w-px bg-slate-800" />

                <button
                  onClick={() => {
                    if (horrorState.flashlightBroken) {
                      soundEngine.playDamageOrAlarm();
                      setHorrorState((prev) => ({
                        ...prev,
                        warningMessageVi:
                          'ĐÈN PHA ĐÃ HỎNG HOÀN TOÀN Ở CHẾ ĐỘ HARDCORE! Hãy quan sát tia quét LIDAR!'
                      }));
                    } else {
                      soundEngine.playClick();
                      setHorrorState((prev) => ({ ...prev, flashlightOn: !prev.flashlightOn }));
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono-tech cursor-pointer ${
                    horrorState.flashlightBroken
                      ? 'bg-red-950/60 border-red-700/70 text-red-400 line-through'
                      : horrorState.flashlightOn
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  <Flashlight className="w-3.5 h-3.5" />
                  <span>
                    {horrorState.flashlightBroken
                      ? 'Đèn Pha [F]: HỎNG'
                      : `Đèn Pha [F]: ${horrorState.flashlightOn ? 'BẬT' : 'TẮT'}`}
                  </span>
                </button>

                <button
                  onClick={() => {
                    if (horrorState.lidarPingCooldown <= 0 && !horrorState.worldRestored) {
                      soundEngine.playLidarPing();
                      setHorrorState((prev) => triggerLidarBurstPing(prev));
                    }
                  }}
                  disabled={horrorState.lidarPingCooldown > 0 || horrorState.worldRestored}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono-tech cursor-pointer ${
                    horrorState.lidarPingCooldown > 0
                      ? 'bg-slate-900 border-slate-800 text-slate-500'
                      : 'bg-red-600/25 border-red-500 text-red-200 hover:bg-red-600/40'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>
                    {horrorState.lidarPingCooldown > 0
                      ? `Nạp Xung (${horrorState.lidarPingCooldown.toFixed(1)}s)`
                      : 'Xung Radar 360° [SPACE] (Lộ vị trí!)'}
                  </span>
                </button>

                {!horrorState.worldRestored && (
                  <button
                    data-testid="simulate-damage-shake-btn"
                    onClick={() => handleTriggerSimulatedImpact('trap_explosive')}
                    title="Mô phỏng chấn động va chạm Bẫy Nổ / Quái Vật [Phím K]"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-orange-500/80 bg-orange-950/60 hover:bg-orange-800/70 text-orange-200 text-xs font-mono-tech cursor-pointer transition-colors"
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    <span>Thử Rung Chấn [K]</span>
                  </button>
                )}

                {horrorState.worldRestored && (
                  <button
                    onClick={handleRestartHorror}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Chơi Lại
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      )}

      {/* ====================================================================
          MODAL 1: SECURITY TERMINAL PUZZLE (HORROR & MAZE MODES)
      ==================================================================== */}
      {appMode === 'horror' && modalTerminal && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#0B101A] border-2 border-amber-500/80 rounded-xl max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-400" />
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-amber-400">
                    {modalTerminal.code} • ĐANG TRONG VÒNG BẢO VỆ AN TOÀN
                  </div>
                  <h3 className="font-display font-bold text-base text-white">
                    {modalTerminal.nameVi}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setOpenTerminalId(null)}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
              >
                Đóng [ESC]
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed bg-slate-900 p-3.5 rounded-lg border border-slate-800">
              {modalTerminal.puzzleQuestionVi}
            </p>

            <div className="text-xs font-mono-tech text-sky-400">{modalTerminal.puzzleHintVi}</div>

            <div className="space-y-2">
              {modalTerminal.options.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSolveTerminalOption(modalTerminal.id, idx)}
                  className="w-full text-left p-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400 text-xs text-slate-100 flex items-center justify-between transition-all cursor-pointer"
                >
                  <span>{opt}</span>
                  <ChevronRight className="w-4 h-4 text-amber-400 shrink-0" />
                </button>
              ))}
            </div>

            {puzzleFeedbackVi && (
              <div className="p-2.5 rounded bg-slate-900 border border-amber-500/50 text-xs font-mono-tech text-amber-300 text-center">
                {puzzleFeedbackVi}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: HORROR GAME OVER SCREEN
      ==================================================================== */}
      {appMode === 'horror' && horrorState.status === 'lost' && (
        <div className="fixed inset-0 z-40 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#0B101A] border-2 border-red-500 rounded-xl max-w-md w-full p-6 text-center shadow-2xl space-y-4">
            <Skull className="w-12 h-12 text-red-500 mx-auto" />
            <h2 className="font-display font-bold text-2xl text-white">
              MẤT TÍN HIỆU JETBOT NANO!
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">{horrorState.failReasonVi}</p>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={handleRestartHorror}
                className="px-4 py-2 rounded-lg bg-[#76B900] hover:bg-[#8ad600] text-slate-950 font-display font-bold text-xs uppercase cursor-pointer"
              >
                Chơi Lại ({horrorDifficulty.toUpperCase()})
              </button>
              <button
                onClick={() => handleSwitchMode('anatomy')}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-display font-semibold text-xs uppercase cursor-pointer"
              >
                Về Phòng Mô Phỏng 3D
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 3: INITIAL WELCOME & MISSION BRIEFING OVERLAY
      ==================================================================== */}
      {showTitleModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#0B101A] border border-[#76B900]/60 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 gap-4">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#76B900] bg-slate-950 shadow-lg shrink-0">
                  <img
                    src="/jetbot-avatar.svg"
                    alt="JetBot Nano 3D Emblem Avatar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="text-xs font-mono-tech text-[#76B900] uppercase tracking-wider">
                    NHIỆM VỤ MÔN CMU LỚP 10A • HỌC LIỆU CS2N.ORG
                  </div>
                  <h1 className="font-display font-bold text-2xl text-white mt-1">
                    Mô Phỏng 3D NVIDIA JetBot Nano & Chiến Dịch Nightfall
                  </h1>
                </div>
              </div>
              <Zap className="w-8 h-8 text-[#76B900] shrink-0 hidden sm:block" />
            </div>

            <div className="grid grid-cols-3 gap-3 text-left">
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                <div className="text-xs font-mono-tech text-[#76B900] font-bold">
                  1. CẤU TẠO 3D & ẢNH THỰC TẾ
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Click vào bất kỳ linh kiện nào để mở rộng màn hình 80% hiển thị ảnh thực tế sắc nét và thông số kỹ thuật CS2N.
                </p>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                <div className="text-xs font-mono-tech text-sky-400 font-bold">
                  2. BẢN ĐỒ LÁI ĂN VÀNG
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Thực hành lái vi sai 2 bánh, AI tránh vật cản, thu thập đồng vàng 3D phát sáng kèm hiệu ứng âm thanh & minimap.
                </p>
              </div>
              <div className="bg-red-950/30 border border-red-900/60 rounded-xl p-3.5 space-y-1.5">
                <div className="text-xs font-mono-tech text-red-400 font-bold">
                  3. GAME KINH DỊ & MÊ CUNG
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Thắp sáng 3 trụ để <strong>xóa sổ quái vật & hồi sinh thế giới cây hoa, nhà cửa</strong>! Có chế độ <strong>Hardcore</strong> & <strong>Mê Cung Hốc Trốn</strong>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => {
                  setShowTitleModal(false);
                  handleSwitchMode('horror', 'maze');
                }}
                className="px-3.5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-display font-bold text-xs cursor-pointer"
              >
                Chơi Chế Độ Mê Cung Mới (Hốc Trốn & Vua King)
              </button>
              <button
                onClick={() => {
                  setShowTitleModal(false);
                  handleSwitchMode('horror', 'hardcore');
                }}
                className="px-3.5 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-display font-bold text-xs cursor-pointer"
              >
                Thử Thách Hardcore (Mù Tầm Nhìn)
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setShowTitleModal(false);
                  setAppMode('anatomy');
                }}
                className="px-4 py-2.5 rounded-xl bg-[#76B900] hover:bg-[#8ad600] text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Vào Phòng Mô Phỏng 3D
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          JETBOT PYTHON CODE SAMPLES MODAL (CẤU TẠO 3D)
      ==================================================================== */}
      <CodeSamplesModal
        isOpen={isCodeSamplesOpen}
        onClose={() => setIsCodeSamplesOpen(false)}
        onRunInSandbox={handleRunSampleInSandbox}
      />

      {/* ====================================================================
          AI & STUDIO MUSIC COMPOSER + ADAPTIVE BGM & AMBIENT SOUND MODAL ([M])
      ==================================================================== */}
      <MusicStudioModal
        isOpen={isMusicStudioOpen}
        onClose={() => setIsMusicStudioOpen(false)}
        bgmEnabled={bgmEnabled}
        onToggleBgm={handleToggleBgm}
        bgmAutoSync={bgmAutoSync}
        onToggleBgmAutoSync={setBgmAutoSync}
        activePresetId={activeBgmPresetId}
        onSelectPreset={handleSelectBgmPreset}
        bgmVolume={bgmVolume}
        onChangeBgmVolume={handleChangeBgmVolume}
        activeCustomTrackTitle={activeCustomTrackTitle}
        onSelectCustomTrackAsBgm={handleSelectCustomTrackAsBgm}
        ambientEnabled={ambientEnabled}
        onToggleAmbient={handleToggleAmbient}
        activeAmbientProfile={activeAmbientProfile}
        onSelectAmbientProfile={handleSelectAmbientProfile}
        ambientVolume={ambientVolume}
        onChangeAmbientVolume={handleChangeAmbientVolume}
      />
    </div>
  );
}
