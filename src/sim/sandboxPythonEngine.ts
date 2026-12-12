import {
  DiffDriveState,
  ObstacleBox,
  castSingleLidarRay
} from './jetbotLogic';

// ============================================================================
// SANDBOX ROBOTICS TEST ARENA DEFINITION (24m x 24m CALIBRATION LAB)
// ============================================================================

export const SANDBOX_ARENA_HALF_EXTENT = 11.5;

// Calibrated Differential Drive Kinematics for Exact Geometric Trajectories:
// - At speed PWM = 0.50: linear speed = 2.00 m/s (1.0m in 0.50s, 3.0m in 1.50s, 3.4m in 1.70s)
// - At speed PWM = 0.50: pivot turn rate = 120.0 deg/s
//   -> time.sleep(1.00) turns exactly 120.0 deg (Equilateral Triangle exterior angle)
//   -> time.sleep(0.75) turns exactly 90.0 deg  (Square & Rectangle corner angle)
//   -> time.sleep(0.50) turns exactly 60.0 deg
export const SANDBOX_MAX_LINEAR_SPEED = 4.0; // m/s at PWM = 1.0
export const SANDBOX_MAX_TURN_RATE_DEG = 240.0; // deg/s at PWM = 1.0
export const SANDBOX_MAX_TURN_RATE_RAD = (SANDBOX_MAX_TURN_RATE_DEG * Math.PI) / 180;
export const SANDBOX_WHEEL_RADIUS = 0.34;
export const SANDBOX_BOT_COLLISION_RADIUS = 0.52;

export interface SandboxObstacleSpec extends ObstacleBox {
  kind: 'cone' | 'box' | 'pillar' | 'target_gate';
  height: number;
  colorHex: number;
}

export const SANDBOX_OBSTACLES: SandboxObstacleSpec[] = [
  { id: 'sb-pillar-n', x: 0.0, z: 5.2, radius: 0.78, label: 'Trụ Kiểm Định Bắc #1', labelVi: 'Trụ Kiểm Định Bắc', kind: 'pillar', height: 2.2, colorHex: 0xf97316 },
  { id: 'sb-box-ne', x: 4.8, z: 4.2, radius: 0.92, label: 'Khối Vật Cản Đông Bắc', labelVi: 'Khối Vật Cản Đông Bắc', kind: 'box', height: 1.4, colorHex: 0x0ea5e9 },
  { id: 'sb-box-nw', x: -4.8, z: 4.2, radius: 0.92, label: 'Khối Vật Cản Tây Bắc', labelVi: 'Khối Vật Cản Tây Bắc', kind: 'box', height: 1.4, colorHex: 0x0ea5e9 },
  { id: 'sb-cone-e', x: 5.6, z: -0.6, radius: 0.62, label: 'Cọc Tiêu Đông', labelVi: 'Cọc Tiêu Đông', kind: 'cone', height: 1.15, colorHex: 0xeab308 },
  { id: 'sb-cone-w', x: -5.6, z: -0.6, radius: 0.62, label: 'Cọc Tiêu Tây', labelVi: 'Cọc Tiêu Tây', kind: 'cone', height: 1.15, colorHex: 0xeab308 },
  { id: 'sb-pillar-se', x: 4.6, z: -5.8, radius: 0.85, label: 'Trụ Cảm Biến Đông Nam', labelVi: 'Trụ Cảm Biến Đông Nam', kind: 'pillar', height: 2.0, colorHex: 0x22c55e },
  { id: 'sb-pillar-sw', x: -4.6, z: -5.8, radius: 0.85, label: 'Trụ Cảm Biến Tây Nam', labelVi: 'Trụ Cảm Biến Tây Nam', kind: 'pillar', height: 2.0, colorHex: 0x22c55e },
  { id: 'sb-box-s', x: 0.0, z: -6.8, radius: 0.88, label: 'Trạm Đích Nam', labelVi: 'Trạm Đích Nam', kind: 'target_gate', height: 1.6, colorHex: 0x38bdf8 }
];

export function createInitialSandboxBotState(): DiffDriveState {
  return {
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
}

/**
 * Calibrated differential drive kinematics for the Code Sandbox so user-written
 * Python durations and speeds map with 100% geometric accuracy to the 3D arena.
 */
export function stepSandboxDifferentialDrive(
  state: DiffDriveState,
  leftPwmInput: number,
  rightPwmInput: number,
  dt: number,
  arenaHalfExtent: number = SANDBOX_ARENA_HALF_EXTENT,
  obstacles: ObstacleBox[] = SANDBOX_OBSTACLES
): DiffDriveState {
  const safeDt = Math.max(0, Math.min(dt, 0.1));
  const leftPwm = Math.max(-1, Math.min(1, leftPwmInput));
  const rightPwm = Math.max(-1, Math.min(1, rightPwmInput));

  const vLeft = leftPwm * SANDBOX_MAX_LINEAR_SPEED;
  const vRight = rightPwm * SANDBOX_MAX_LINEAR_SPEED;

  const linearSpeed = (vLeft + vRight) * 0.5;
  const angularSpeed = ((rightPwm - leftPwm) * 0.5) * SANDBOX_MAX_TURN_RATE_RAD;

  const midHeading = state.heading + angularSpeed * safeDt * 0.5;
  const nextHeading = state.heading + angularSpeed * safeDt;
  let nextX = state.x + Math.sin(midHeading) * linearSpeed * safeDt;
  let nextZ = state.z + Math.cos(midHeading) * linearSpeed * safeDt;

  const margin = arenaHalfExtent - SANDBOX_BOT_COLLISION_RADIUS;
  nextX = Math.max(-margin, Math.min(margin, nextX));
  nextZ = Math.max(-margin, Math.min(margin, nextZ));

  for (const obs of obstacles) {
    const dx = nextX - obs.x;
    const dz = nextZ - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = obs.radius + SANDBOX_BOT_COLLISION_RADIUS;
    if (dist < minDist && dist > 1e-5) {
      const push = (minDist - dist) / dist;
      nextX += dx * push;
      nextZ += dz * push;
    }
  }

  const stepDist = Math.hypot(nextX - state.x, nextZ - state.z);
  const leftWheelAngle = state.leftWheelAngle + (vLeft * safeDt) / SANDBOX_WHEEL_RADIUS;
  const rightWheelAngle = state.rightWheelAngle + (vRight * safeDt) / SANDBOX_WHEEL_RADIUS;
  const activeLoad = (Math.abs(leftPwm) + Math.abs(rightPwm)) * 0.5;
  const batteryPct = Math.max(5, state.batteryPct - (0.01 + activeLoad * 0.04) * safeDt);

  return {
    x: nextX,
    z: nextZ,
    heading: nextHeading,
    leftPwm,
    rightPwm,
    linearSpeed,
    angularSpeed,
    leftWheelAngle,
    rightWheelAngle,
    distanceTraveled: state.distanceTraveled + stepDist,
    batteryPct
  };
}

// ============================================================================
// SAFE PYTHON SUBSET INTERPRETER FOR JETBOT NOTEBOOK SANDBOX
// Strict validation rules ("CODE ĐÚNG THÌ MỚI CHẠY, CODE SAI HOẶC THIẾU CODE THÌ BÁO LỖI VÀ KHÔNG CHẠY"):
//   - Pre-flight full AST + completeness check + dry-run validation before moving the 3D robot
//   - Rejects empty cells, missing imports, missing Robot() initialization, missing arguments,
//     missing time.sleep() after motor commands, or cells without any JetBot action.
// ============================================================================

export type PyValue =
  | number
  | string
  | boolean
  | null
  | PyValue[]
  | { [key: string]: PyValue };

export interface SandboxCameraFrame {
  width: number;
  height: number;
  brightness: number;
  detected: string;
  frontDistanceM: number;
}

export interface SandboxCs2nCommand {
  action: 'FORWARD' | 'BACKWARD' | 'TURN_LEFT' | 'TURN_RIGHT' | 'STOP';
  speed: number;
  duration: number;
}

export interface SandboxOutputEvent {
  kind: 'stdout' | 'telemetry' | 'error';
  text: string;
}

export interface SandboxHardwareBridge {
  getBotState: () => DiffDriveState;
  setMotors: (leftPwm: number, rightPwm: number) => void;
  stopMotors: () => void;
  sleep: (seconds: number) => Promise<void>;
  onOutput: (evt: SandboxOutputEvent) => void;
  isCancelled: () => boolean;
  obstacles?: ObstacleBox[];
  arenaHalfExtent?: number;
}

/**
 * Helper to query live RPLIDAR distance from the current JetBot pose along a relative angle in degrees
 * (0° = straight ahead, 90° = left, 180° = behind, 270° = right).
 */
export function querySandboxLidarDistance(
  bot: DiffDriveState,
  relativeAngleDeg: number,
  obstacles: ObstacleBox[] = SANDBOX_OBSTACLES,
  arenaHalfExtent: number = SANDBOX_ARENA_HALF_EXTENT,
  maxRange: number = 12.0
): number {
  const radLocal = (relativeAngleDeg * Math.PI) / 180;
  const worldAngle = bot.heading + radLocal;
  const sample = castSingleLidarRay(
    bot.x,
    bot.z,
    radLocal,
    worldAngle,
    maxRange,
    arenaHalfExtent,
    obstacles
  );
  return Number(sample.distance.toFixed(3));
}

export function querySandboxLidarMinDistance(
  bot: DiffDriveState,
  obstacles: ObstacleBox[] = SANDBOX_OBSTACLES,
  arenaHalfExtent: number = SANDBOX_ARENA_HALF_EXTENT,
  maxRange: number = 12.0
): number {
  let minDist = maxRange;
  for (let deg = 0; deg < 360; deg += 10) {
    const d = querySandboxLidarDistance(bot, deg, obstacles, arenaHalfExtent, maxRange);
    if (d < minDist) minDist = d;
  }
  return Number(minDist.toFixed(3));
}

export function querySandboxCameraFrame(
  bot: DiffDriveState,
  width: number = 224,
  height: number = 224,
  obstacles: ObstacleBox[] = SANDBOX_OBSTACLES,
  arenaHalfExtent: number = SANDBOX_ARENA_HALF_EXTENT
): SandboxCameraFrame {
  const sample = castSingleLidarRay(
    bot.x,
    bot.z,
    0,
    bot.heading,
    12.0,
    arenaHalfExtent,
    obstacles
  );
  const frontDist = Number(sample.distance.toFixed(2));
  let detected = 'Đường trống';
  if (sample.hitType === 'obstacle' && sample.entityId) {
    const obs = obstacles.find((o) => o.id === sample.entityId);
    detected = obs?.labelVi || obs?.label || 'Vật cản';
  } else if (sample.hitType === 'wall' && frontDist < 4.0) {
    detected = 'Tường biên Lab';
  }
  const brightness = Number(Math.max(42, Math.min(235, 168 - frontDist * 5.2)).toFixed(1));
  return {
    width,
    height,
    brightness,
    detected,
    frontDistanceM: frontDist
  };
}

// ============================================================================
// STATEMENT BLOCK PARSER (INDENTATION-AWARE PYTHON PARSER WITH STRICT VALIDATION)
// ============================================================================

export type PyStmt =
  | { type: 'import'; line: number; raw: string; kind: 'import' | 'from'; modules: string[]; fromModule?: string; importedSymbols?: string[] }
  | { type: 'pass'; line: number }
  | { type: 'break'; line: number }
  | { type: 'continue'; line: number }
  | { type: 'return'; line: number; expr: string | null }
  | { type: 'def'; line: number; name: string; params: string[]; body: PyStmt[] }
  | { type: 'assign'; line: number; target: string; op: string; expr: string }
  | { type: 'expr'; line: number; expr: string }
  | { type: 'if'; line: number; branches: { cond: string | null; body: PyStmt[] }[] }
  | { type: 'for'; line: number; varName: string; iterExpr: string; body: PyStmt[] }
  | { type: 'while'; line: number; cond: string; body: PyStmt[] };

interface LogicalLine {
  lineNo: number;
  indent: number;
  text: string;
}

const ALLOWED_MODULES = new Set(['jetbot', 'time', 'math', 'rplidar', 'cs2n', 'random']);

const MODULE_EXPORTED_SYMBOLS: Record<string, Set<string>> = {
  jetbot: new Set(['Robot', 'Camera', 'CSICamera', '*']),
  time: new Set(['sleep', '*']),
  math: new Set(['sin', 'cos', 'sqrt', 'degrees', 'radians', 'pi', '*']),
  rplidar: new Set(['RPLidar', '*']),
  cs2n: new Set(['StationClient', '*']),
  random: new Set(['*'])
};

function stripInlineComment(rawLine: string): string {
  let inSingle = false;
  let inDouble = false;
  let escaped = false;
  for (let i = 0; i < rawLine.length; i++) {
    const ch = rawLine[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (ch === '#' && !inSingle && !inDouble) {
      return rawLine.slice(0, i);
    }
  }
  return rawLine;
}

function tokenizeLogicalLines(source: string): LogicalLine[] {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const out: LogicalLine[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const cleaned = stripInlineComment(rawLines[i]).replace(/\t/g, '    ');
    if (cleaned.trim().length === 0) continue;
    const indent = cleaned.length - cleaned.trimStart().length;
    out.push({
      lineNo: i + 1,
      indent,
      text: cleaned.trim()
    });
  }
  return out;
}

function splitAssignment(text: string): { target: string; op: string; expr: string } | null {
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (inSingle || inDouble) continue;

    if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket--;
    else if (ch === '{') brace++;
    else if (ch === '}') brace--;

    if (paren === 0 && bracket === 0 && brace === 0) {
      const two = text.slice(i, i + 2);
      if (two === '+=' || two === '-=' || two === '*=' || two === '/=') {
        return {
          target: text.slice(0, i).trim(),
          op: two,
          expr: text.slice(i + 2).trim()
        };
      }
      if (
        ch === '=' &&
        text[i - 1] !== '=' &&
        text[i - 1] !== '!' &&
        text[i - 1] !== '<' &&
        text[i - 1] !== '>' &&
        text[i + 1] !== '='
      ) {
        return {
          target: text.slice(0, i).trim(),
          op: '=',
          expr: text.slice(i + 1).trim()
        };
      }
    }
  }
  return null;
}

function parseAndValidateImportStatement(txt: string, lineNo: number): PyStmt {
  const importMatch = txt.match(/^import\s+([A-Za-z_]\w*)(?:\s+as\s+[A-Za-z_]\w*)?(?:\s*,\s*([A-Za-z_]\w*))*$/);
  if (importMatch) {
    const parts = txt
      .replace(/^import\s+/, '')
      .split(',')
      .map((s) => s.trim().split(/\s+as\s+/)[0].trim());
    for (const mod of parts) {
      if (!ALLOWED_MODULES.has(mod)) {
        throw new Error(`ModuleNotFoundError (dòng ${lineNo}): Không tìm thấy module '${mod}' trong JetBot Sandbox`);
      }
    }
    return {
      type: 'import',
      line: lineNo,
      raw: txt,
      kind: 'import',
      modules: parts
    };
  }
  const fromMatch = txt.match(/^from\s+([A-Za-z_]\w*)\s+import\s+(.+)$/);
  if (fromMatch) {
    const mod = fromMatch[1];
    if (!ALLOWED_MODULES.has(mod)) {
      throw new Error(`ModuleNotFoundError (dòng ${lineNo}): Không tìm thấy module '${mod}' trong JetBot Sandbox`);
    }
    const items = fromMatch[2].split(',').map((s) => s.trim());
    const importedSymbols: string[] = [];
    const allowedSet = MODULE_EXPORTED_SYMBOLS[mod];
    for (const item of items) {
      if (!item || (item !== '*' && !/^[A-Za-z_]\w*(\s+as\s+[A-Za-z_]\w*)?$/.test(item))) {
        throw new Error(`SyntaxError (dòng ${lineNo}): Cú pháp import không hợp lệ '${item}'`);
      }
      const symName = item.split(/\s+as\s+/)[0].trim();
      if (allowedSet && !allowedSet.has(symName)) {
        throw new Error(`ImportError (dòng ${lineNo}): Không thể import '${symName}' từ module '${mod}'`);
      }
      importedSymbols.push(symName);
    }
    return {
      type: 'import',
      line: lineNo,
      raw: txt,
      kind: 'from',
      modules: [mod],
      fromModule: mod,
      importedSymbols
    };
  }
  throw new Error(`SyntaxError (dòng ${lineNo}): Câu lệnh import bị thiếu hoặc sai cú pháp: "${txt}"`);
}

function validateAssignmentTarget(target: string, lineNo: number): void {
  if (/^[A-Za-z_]\w*$/.test(target)) {
    if (KEYWORDS.has(target)) {
      throw new Error(`SyntaxError (dòng ${lineNo}): Không thể gán giá trị cho từ khóa '${target}'`);
    }
    return;
  }
  if (/^[A-Za-z_]\w*(\.[A-Za-z_]\w*)+$/.test(target)) {
    return;
  }
  if (/^[A-Za-z_]\w*\[.+\]$/.test(target)) {
    return;
  }
  throw new Error(`SyntaxError (dòng ${lineNo}): Đích gán biến không hợp lệ "${target}"`);
}

function parseBlock(lines: LogicalLine[], startIdx: number, expectedIndent: number): { stmts: PyStmt[]; nextIdx: number } {
  const stmts: PyStmt[] = [];
  let idx = startIdx;

  while (idx < lines.length) {
    const line = lines[idx];
    if (line.indent < expectedIndent) {
      break;
    }
    if (line.indent > expectedIndent) {
      throw new Error(`IndentationError (dòng ${line.lineNo}): Thụt lề không khớp tại "${line.text}"`);
    }

    const txt = line.text;

    if (txt.startsWith('import ') || txt.startsWith('from ') || txt === 'import' || txt === 'from') {
      stmts.push(parseAndValidateImportStatement(txt, line.lineNo));
      idx++;
      continue;
    }
    if (txt === 'pass') {
      stmts.push({ type: 'pass', line: line.lineNo });
      idx++;
      continue;
    }
    if (txt === 'break') {
      stmts.push({ type: 'break', line: line.lineNo });
      idx++;
      continue;
    }
    if (txt === 'continue') {
      stmts.push({ type: 'continue', line: line.lineNo });
      idx++;
      continue;
    }
    if (txt === 'return' || txt.startsWith('return ')) {
      const expr = txt === 'return' ? null : txt.slice(7).trim();
      stmts.push({ type: 'return', line: line.lineNo, expr });
      idx++;
      continue;
    }

    // Catch standalone elif / else without matching if
    if (txt.startsWith('elif ') || txt === 'elif:' || txt === 'else:' || txt.startsWith('else ') || txt === 'elif' || txt === 'else') {
      throw new Error(`SyntaxError (dòng ${line.lineNo}): Câu lệnh '${txt.split(/[\s:]/)[0]}' không có 'if' tương ứng hoặc thiếu dấu ':'`);
    }

    // Catch control flow statements missing trailing ':'
    if (/^(if|for|while|def)\b/.test(txt) && !txt.endsWith(':')) {
      throw new Error(`SyntaxError (dòng ${line.lineNo}): Thiếu dấu hai chấm ':' hoặc viết chưa đủ câu lệnh "${txt}"`);
    }

    // def func_name(params):
    if ((txt.startsWith('def ') || txt === 'def:') && txt.endsWith(':')) {
      const defMatch = txt.match(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:$/);
      if (!defMatch) {
        throw new Error(`SyntaxError (dòng ${line.lineNo}): Cú pháp khai báo hàm 'def' bị thiếu hoặc không hợp lệ tại "${txt}"`);
      }
      const funcName = defMatch[1];
      const rawParams = defMatch[2].trim();
      const params = rawParams.length === 0 ? [] : rawParams.split(',').map((p) => p.trim());
      for (const p of params) {
        if (!/^[A-Za-z_]\w*$/.test(p)) {
          throw new Error(`SyntaxError (dòng ${line.lineNo}): Tên tham số hàm không hợp lệ '${p}'`);
        }
      }
      idx++;
      if (idx >= lines.length || lines[idx].indent <= expectedIndent) {
        throw new Error(`IndentationError (dòng ${line.lineNo}): Thiếu khối lệnh thụt lề bên trong hàm '${funcName}'`);
      }
      const bodyRes = parseBlock(lines, idx, lines[idx].indent);
      stmts.push({
        type: 'def',
        line: line.lineNo,
        name: funcName,
        params,
        body: bodyRes.stmts
      });
      idx = bodyRes.nextIdx;
      continue;
    }

    // if / elif / else
    if ((txt.startsWith('if ') || txt === 'if:') && txt.endsWith(':')) {
      const branches: { cond: string | null; body: PyStmt[] }[] = [];
      const firstCond = txt.slice(2, -1).trim();
      if (!firstCond) {
        throw new Error(`SyntaxError (dòng ${line.lineNo}): Thiếu biểu thức điều kiện sau 'if'`);
      }
      idx++;
      if (idx >= lines.length || lines[idx].indent <= expectedIndent) {
        throw new Error(`IndentationError (dòng ${line.lineNo}): Thiếu khối lệnh thụt lề sau câu lệnh 'if'`);
      }
      const firstBody = parseBlock(lines, idx, lines[idx].indent);
      branches.push({ cond: firstCond, body: firstBody.stmts });
      idx = firstBody.nextIdx;

      while (idx < lines.length && lines[idx].indent === expectedIndent) {
        const nextTxt = lines[idx].text;
        if ((nextTxt.startsWith('elif ') || nextTxt === 'elif:') && nextTxt.endsWith(':')) {
          const cond = nextTxt.slice(4, -1).trim();
          const bLine = lines[idx].lineNo;
          if (!cond) {
            throw new Error(`SyntaxError (dòng ${bLine}): Thiếu biểu thức điều kiện sau 'elif'`);
          }
          idx++;
          if (idx >= lines.length || lines[idx].indent <= expectedIndent) {
            throw new Error(`IndentationError (dòng ${bLine}): Thiếu khối lệnh sau 'elif'`);
          }
          const bRes = parseBlock(lines, idx, lines[idx].indent);
          branches.push({ cond, body: bRes.stmts });
          idx = bRes.nextIdx;
        } else if (nextTxt === 'else:') {
          const bLine = lines[idx].lineNo;
          idx++;
          if (idx >= lines.length || lines[idx].indent <= expectedIndent) {
            throw new Error(`IndentationError (dòng ${bLine}): Thiếu khối lệnh sau 'else:'`);
          }
          const bRes = parseBlock(lines, idx, lines[idx].indent);
          branches.push({ cond: null, body: bRes.stmts });
          idx = bRes.nextIdx;
          break;
        } else {
          break;
        }
      }

      stmts.push({ type: 'if', line: line.lineNo, branches });
      continue;
    }

    // for var in iterable:
    if ((txt.startsWith('for ') || txt === 'for:') && txt.endsWith(':')) {
      const forMatch = txt.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.+):$/);
      if (!forMatch) {
        throw new Error(`SyntaxError (dòng ${line.lineNo}): Cú pháp vòng lặp 'for' bị thiếu hoặc không hợp lệ tại "${txt}"`);
      }
      const varName = forMatch[1];
      const iterExpr = forMatch[2].trim();
      idx++;
      if (idx >= lines.length || lines[idx].indent <= expectedIndent) {
        throw new Error(`IndentationError (dòng ${line.lineNo}): Thiếu khối lệnh thụt lề bên trong vòng lặp 'for'`);
      }
      const bodyRes = parseBlock(lines, idx, lines[idx].indent);
      stmts.push({
        type: 'for',
        line: line.lineNo,
        varName,
        iterExpr,
        body: bodyRes.stmts
      });
      idx = bodyRes.nextIdx;
      continue;
    }

    // while cond:
    if ((txt.startsWith('while ') || txt === 'while:') && txt.endsWith(':')) {
      const cond = txt.slice(5, -1).trim();
      if (!cond) {
        throw new Error(`SyntaxError (dòng ${line.lineNo}): Thiếu điều kiện sau 'while'`);
      }
      idx++;
      if (idx >= lines.length || lines[idx].indent <= expectedIndent) {
        throw new Error(`IndentationError (dòng ${line.lineNo}): Thiếu khối lệnh thụt lề bên trong vòng lặp 'while'`);
      }
      const bodyRes = parseBlock(lines, idx, lines[idx].indent);
      stmts.push({
        type: 'while',
        line: line.lineNo,
        cond,
        body: bodyRes.stmts
      });
      idx = bodyRes.nextIdx;
      continue;
    }

    // Assignment or Expression
    const assign = splitAssignment(txt);
    if (assign) {
      validateAssignmentTarget(assign.target, line.lineNo);
      if (!assign.expr) {
        throw new Error(`SyntaxError (dòng ${line.lineNo}): Thiếu biểu thức vế phải sau dấu '${assign.op}'`);
      }
      stmts.push({
        type: 'assign',
        line: line.lineNo,
        target: assign.target,
        op: assign.op,
        expr: assign.expr
      });
      idx++;
      continue;
    }

    stmts.push({ type: 'expr', line: line.lineNo, expr: txt });
    idx++;
  }

  return { stmts, nextIdx: idx };
}

export function parseJetBotPython(source: string): PyStmt[] {
  const lines = tokenizeLogicalLines(source);
  if (lines.length === 0) {
    throw new Error('SyntaxError (dòng 1): Ô code đang trống hoặc thiếu lệnh điều khiển JetBot');
  }
  if (lines[0].indent !== 0) {
    throw new Error(`IndentationError (dòng ${lines[0].lineNo}): Dòng đầu tiên không được thụt lề`);
  }
  const res = parseBlock(lines, 0, 0);
  if (res.nextIdx < lines.length) {
    const unexpected = lines[res.nextIdx];
    throw new Error(`IndentationError (dòng ${unexpected.lineNo}): Thụt lề không hợp lệ tại "${unexpected.text}"`);
  }
  return res.stmts;
}

// ============================================================================
// SAFE EXPRESSION EVALUATOR WITH STRICT SYNTAX & TYPE CHECKING
// ============================================================================

type ExprToken =
  | { type: 'num'; val: number }
  | { type: 'str'; val: string; isFString?: boolean }
  | { type: 'id'; val: string }
  | { type: 'op'; val: string }
  | { type: 'punc'; val: string };

const KEYWORDS = new Set(['True', 'False', 'None', 'and', 'or', 'not', 'in', 'if', 'elif', 'else', 'for', 'while', 'def', 'return', 'import', 'from', 'pass', 'break', 'continue']);

const KNOWN_ROBOT_METHODS = new Set([
  'forward',
  'backward',
  'left',
  'right',
  'set_motors',
  'stop',
  'turn_left',
  'turn_right',
  'move_forward',
  'move_backward',
  'reset',
  'position',
  'heading_deg',
  'battery'
]);

const KNOWN_LIDAR_METHODS = new Set([
  'front_distance',
  'get_distance',
  'min_distance',
  'scan'
]);

const KNOWN_CAMERA_METHODS = new Set([
  'read',
  'capture',
  'brightness'
]);

const KNOWN_CS2N_METHODS = new Set([
  'receive_batch',
  'receive',
  'send_telemetry',
  'send'
]);

function tokenizeExpr(expr: string): ExprToken[] {
  const tokens: ExprToken[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // f-string or regular string
    if (
      (ch === 'f' || ch === 'F') &&
      (expr[i + 1] === '"' || expr[i + 1] === "'")
    ) {
      const quote = expr[i + 1];
      i += 2;
      let buf = '';
      while (i < expr.length && expr[i] !== quote) {
        if (expr[i] === '\\' && i + 1 < expr.length) {
          const next = expr[i + 1];
          buf += next === 'n' ? '\n' : next === 't' ? '\t' : next;
          i += 2;
        } else {
          buf += expr[i++];
        }
      }
      if (expr[i] !== quote) {
        throw new Error(`SyntaxError: Thiếu dấu đóng chuỗi ${quote}`);
      }
      i++;
      tokens.push({ type: 'str', val: buf, isFString: true });
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let buf = '';
      while (i < expr.length && expr[i] !== quote) {
        if (expr[i] === '\\' && i + 1 < expr.length) {
          const next = expr[i + 1];
          buf += next === 'n' ? '\n' : next === 't' ? '\t' : next;
          i += 2;
        } else {
          buf += expr[i++];
        }
      }
      if (expr[i] !== quote) {
        throw new Error(`SyntaxError: Thiếu dấu đóng chuỗi ${quote}`);
      }
      i++;
      tokens.push({ type: 'str', val: buf });
      continue;
    }

    // Number
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(expr[i + 1] || ''))) {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === '.') dotCount++;
        numStr += expr[i++];
      }
      if (dotCount > 1) {
        throw new Error(`SyntaxError: Số thực không hợp lệ "${numStr}"`);
      }
      if (i < expr.length && /[A-Za-z_]/.test(expr[i])) {
        throw new Error(`SyntaxError: Tên định danh không hợp lệ ngay sau số "${numStr}${expr[i]}"`);
      }
      tokens.push({ type: 'num', val: parseFloat(numStr) });
      continue;
    }

    // Identifier / keyword
    if (/[A-Za-z_]/.test(ch)) {
      let id = '';
      while (i < expr.length && /[A-Za-z0-9_]/.test(expr[i])) {
        id += expr[i++];
      }
      if (id === 'and' || id === 'or' || id === 'not' || id === 'in') {
        tokens.push({ type: 'op', val: id });
      } else {
        tokens.push({ type: 'id', val: id });
      }
      continue;
    }

    // 2-char operators
    const two = expr.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '//', '**'].includes(two)) {
      tokens.push({ type: 'op', val: two });
      i += 2;
      continue;
    }

    // 1-char operators
    if ('+-*/%<>='.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }

    // Punctuation
    if ('()[]{},.:'.includes(ch)) {
      tokens.push({ type: 'punc', val: ch });
      i++;
      continue;
    }

    throw new Error(`SyntaxError: Ký tự không hợp lệ "${ch}" trong biểu thức`);
  }

  return tokens;
}

function isTruthy(v: PyValue): boolean {
  if (v === null || v === false || v === 0 || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return true;
}

function formatPyValue(v: PyValue): string {
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) {
    return `[${v.map((x) => (typeof x === 'string' ? `'${x}'` : formatPyValue(x))).join(', ')}]`;
  }
  const entries = Object.entries(v).map(
    ([k, val]) => `'${k}': ${typeof val === 'string' ? `'${val}'` : formatPyValue(val)}`
  );
  return `{${entries.join(', ')}}`;
}

export interface PyUserFunc {
  name: string;
  params: string[];
  body: PyStmt[];
}

export interface PyRuntimeEnv {
  vars: Record<string, PyValue>;
  funcs: Record<string, PyUserFunc>;
  importedModules: Set<string>;
  importedSymbols: Set<string>;
  actionCount: number;
  motorCommandCount: number;
  sleepAfterMotorCount: number;
  pendingUnsleptMotorLine: number | null;
  leftPwm: number;
  rightPwm: number;
  cameraWidth: number;
  cameraHeight: number;
  cs2nStationId: string;
  bridge: SandboxHardwareBridge;
}

function clampPwm(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(-1, Math.min(1, v));
}

function toNum(v: PyValue, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function requireNumericArg(val: PyValue, funcName: string, paramLabel: string): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new Error(`TypeError: Tham số '${paramLabel}' của ${funcName}() phải là một số (nhận được: ${typeof val === 'string' ? `'${val}'` : formatPyValue(val)})`);
  }
  return val;
}

async function evaluateFString(template: string, env: PyRuntimeEnv): Promise<string> {
  let result = '';
  let i = 0;
  while (i < template.length) {
    if (template[i] === '{') {
      if (template[i + 1] === '{') {
        result += '{';
        i += 2;
        continue;
      }
      let depth = 1;
      let j = i + 1;
      while (j < template.length && depth > 0) {
        if (template[j] === '{') depth++;
        else if (template[j] === '}') depth--;
        j++;
      }
      if (depth !== 0) {
        throw new Error(`SyntaxError: Thiếu dấu đóng '}' trong f-string`);
      }
      const inner = template.slice(i + 1, j - 1).trim();
      if (!inner) {
        throw new Error(`SyntaxError: Biểu thức rỗng '{}' bên trong f-string`);
      }
      let exprPart = inner;
      let fmtPart = '';
      const colonIdx = inner.lastIndexOf(':');
      if (colonIdx !== -1 && !inner.slice(colonIdx).includes(']') && !inner.slice(colonIdx).includes('"') && !inner.slice(colonIdx).includes("'")) {
        exprPart = inner.slice(0, colonIdx).trim();
        fmtPart = inner.slice(colonIdx + 1).trim();
      }
      const val = await evalExpression(exprPart, env);
      const fixMatch = fmtPart.match(/^\.(\d+)f$/);
      if (fixMatch) {
        result += toNum(val).toFixed(parseInt(fixMatch[1], 10));
      } else {
        result += formatPyValue(val);
      }
      i = j;
    } else if (template[i] === '}' && template[i + 1] === '}') {
      result += '}';
      i += 2;
    } else {
      result += template[i++];
    }
  }
  return result;
}

async function callCallable(
  targetName: string,
  posArgs: PyValue[],
  kwArgs: Record<string, PyValue>,
  env: PyRuntimeEnv,
  currentLine: number
): Promise<PyValue> {
  const obstacles = env.bridge.obstacles ?? SANDBOX_OBSTACLES;
  const halfExtent = env.bridge.arenaHalfExtent ?? SANDBOX_ARENA_HALF_EXTENT;

  // User-defined function
  if (targetName in env.funcs) {
    const fn = env.funcs[targetName];
    if (posArgs.length > fn.params.length) {
      throw new Error(`TypeError: Hàm '${fn.name}()' nhận tối đa ${fn.params.length} tham số nhưng được truyền ${posArgs.length}`);
    }
    const savedVars: Record<string, PyValue | undefined> = {};
    for (let idx = 0; idx < fn.params.length; idx++) {
      const pName = fn.params[idx];
      savedVars[pName] = env.vars[pName];
      const val = idx < posArgs.length ? posArgs[idx] : kwArgs[pName];
      if (val === undefined) {
        throw new Error(`TypeError: Hàm '${fn.name}()' thiếu tham số bắt buộc '${pName}'`);
      }
      env.vars[pName] = val;
    }
    const res = await execStatements(fn.body, env);
    for (const pName of fn.params) {
      if (savedVars[pName] === undefined) {
        delete env.vars[pName];
      } else {
        env.vars[pName] = savedVars[pName]!;
      }
    }
    return res.returnValue ?? null;
  }

  // Built-in functions
  if (targetName === 'print') {
    const text = posArgs.map((a) => formatPyValue(a)).join(' ');
    env.actionCount++;
    env.bridge.onOutput({ kind: 'stdout', text });
    return null;
  }
  if (targetName === 'range') {
    if (posArgs.length === 0 || posArgs.length > 3) {
      throw new Error(`TypeError: range() cần từ 1 đến 3 tham số số nguyên (nhận được ${posArgs.length})`);
    }
    for (let idx = 0; idx < posArgs.length; idx++) {
      requireNumericArg(posArgs[idx], 'range', `arg${idx + 1}`);
    }
    let start = 0;
    let stop = 0;
    let step = 1;
    if (posArgs.length === 1) {
      stop = Math.floor(toNum(posArgs[0]));
    } else if (posArgs.length === 2) {
      start = Math.floor(toNum(posArgs[0]));
      stop = Math.floor(toNum(posArgs[1]));
    } else if (posArgs.length === 3) {
      start = Math.floor(toNum(posArgs[0]));
      stop = Math.floor(toNum(posArgs[1]));
      step = Math.floor(toNum(posArgs[2]));
      if (step === 0) throw new Error('ValueError: Tham số step của range() không được bằng 0');
    }
    const arr: number[] = [];
    if (step > 0) {
      for (let k = start; k < stop && arr.length < 500; k += step) arr.push(k);
    } else {
      for (let k = start; k > stop && arr.length < 500; k += step) arr.push(k);
    }
    return arr;
  }
  if (targetName === 'len') {
    if (posArgs.length !== 1) {
      throw new Error(`TypeError: len() nhận đúng 1 tham số (nhận được ${posArgs.length})`);
    }
    const arg = posArgs[0];
    if (Array.isArray(arg) || typeof arg === 'string') return arg.length;
    if (arg && typeof arg === 'object') return Object.keys(arg).length;
    throw new Error(`TypeError: Đối tượng kiểu '${typeof arg}' không hỗ trợ len()`);
  }
  if (targetName === 'abs') {
    if (posArgs.length !== 1) throw new Error(`TypeError: abs() nhận đúng 1 tham số`);
    return Math.abs(requireNumericArg(posArgs[0], 'abs', 'x'));
  }
  if (targetName === 'round') {
    if (posArgs.length < 1 || posArgs.length > 2) throw new Error(`TypeError: round() nhận 1 hoặc 2 tham số`);
    const val = requireNumericArg(posArgs[0], 'round', 'number');
    const digits = posArgs[1] !== undefined ? Math.floor(requireNumericArg(posArgs[1], 'round', 'ndigits')) : 0;
    const factor = Math.pow(10, digits);
    return Math.round(val * factor) / factor;
  }
  if (targetName === 'min') {
    if (posArgs.length === 0) throw new Error(`TypeError: min() cần ít nhất 1 tham số`);
    const list = Array.isArray(posArgs[0]) ? posArgs[0] : posArgs;
    return Math.min(...list.map((x) => requireNumericArg(x, 'min', 'item')));
  }
  if (targetName === 'max') {
    if (posArgs.length === 0) throw new Error(`TypeError: max() cần ít nhất 1 tham số`);
    const list = Array.isArray(posArgs[0]) ? posArgs[0] : posArgs;
    return Math.max(...list.map((x) => requireNumericArg(x, 'max', 'item')));
  }
  if (targetName === 'int') {
    if (posArgs.length !== 1) throw new Error(`TypeError: int() nhận đúng 1 tham số`);
    const v = Number(posArgs[0]);
    if (!Number.isFinite(v)) throw new Error(`ValueError: Không thể ép kiểu '${formatPyValue(posArgs[0])}' sang int`);
    return Math.trunc(v);
  }
  if (targetName === 'float') {
    if (posArgs.length !== 1) throw new Error(`TypeError: float() nhận đúng 1 tham số`);
    const v = Number(posArgs[0]);
    if (!Number.isFinite(v)) throw new Error(`ValueError: Không thể ép kiểu '${formatPyValue(posArgs[0])}' sang float`);
    return v;
  }
  if (targetName === 'str') {
    if (posArgs.length > 1) throw new Error(`TypeError: str() nhận tối đa 1 tham số`);
    return formatPyValue(posArgs[0] ?? '');
  }

  // Math module helpers
  if (targetName.startsWith('math.')) {
    if (!env.importedModules.has('math')) {
      throw new Error(`NameError: Thiếu lệnh 'import math' trước khi gọi '${targetName}()'`);
    }
    if (targetName === 'math.sin') {
      if (posArgs.length !== 1) throw new Error(`TypeError: math.sin() nhận đúng 1 tham số`);
      return Math.sin(requireNumericArg(posArgs[0], 'math.sin', 'x'));
    }
    if (targetName === 'math.cos') {
      if (posArgs.length !== 1) throw new Error(`TypeError: math.cos() nhận đúng 1 tham số`);
      return Math.cos(requireNumericArg(posArgs[0], 'math.cos', 'x'));
    }
    if (targetName === 'math.sqrt') {
      if (posArgs.length !== 1) throw new Error(`TypeError: math.sqrt() nhận đúng 1 tham số`);
      const x = requireNumericArg(posArgs[0], 'math.sqrt', 'x');
      if (x < 0) throw new Error(`ValueError: math.sqrt() không nhận số âm (${x})`);
      return Math.sqrt(x);
    }
    if (targetName === 'math.degrees') {
      if (posArgs.length !== 1) throw new Error(`TypeError: math.degrees() nhận đúng 1 tham số`);
      return (requireNumericArg(posArgs[0], 'math.degrees', 'x') * 180) / Math.PI;
    }
    if (targetName === 'math.radians') {
      if (posArgs.length !== 1) throw new Error(`TypeError: math.radians() nhận đúng 1 tham số`);
      return (requireNumericArg(posArgs[0], 'math.radians', 'x') * Math.PI) / 180;
    }
    throw new Error(`AttributeError: Module 'math' không có hàm '${targetName.slice(5)}'`);
  }

  // Time sleep -> drives the 3D simulation cleanly for the requested duration!
  if (targetName === 'time.sleep' || targetName === 'sleep') {
    if (targetName === 'time.sleep' && !env.importedModules.has('time')) {
      throw new Error(`NameError: Thiếu lệnh 'import time' ở đầu chương trình trước khi gọi time.sleep()`);
    }
    if (targetName === 'sleep' && !env.importedSymbols.has('sleep')) {
      throw new Error(`NameError: Thiếu lệnh 'from time import sleep' trước khi gọi sleep()`);
    }
    if (posArgs.length !== 1) {
      throw new Error(`TypeError: ${targetName}() bị thiếu tham số thời gian (giây) — ví dụ: ${targetName}(1.0)`);
    }
    const rawSec = requireNumericArg(posArgs[0], targetName, 'seconds');
    if (rawSec <= 0) {
      throw new Error(`ValueError: Thời gian ${targetName}(${rawSec}) phải lớn hơn 0 giây`);
    }
    const sec = Math.min(20, rawSec);
    env.actionCount++;
    if (env.leftPwm !== 0 || env.rightPwm !== 0) {
      env.sleepAfterMotorCount++;
      env.pendingUnsleptMotorLine = null;
    }
    await env.bridge.sleep(sec);
    return null;
  }

  // Constructors -> require proper import and return tagged proxy objects
  if (targetName === 'Robot' || targetName === 'jetbot.Robot') {
    if (targetName === 'Robot' && !env.importedSymbols.has('Robot')) {
      throw new Error(`NameError: Thiếu lệnh 'from jetbot import Robot' ở đầu chương trình`);
    }
    if (targetName === 'jetbot.Robot' && !env.importedModules.has('jetbot')) {
      throw new Error(`NameError: Thiếu lệnh 'import jetbot' trước khi gọi jetbot.Robot()`);
    }
    if (posArgs.length > 0) {
      throw new Error(`TypeError: Robot() không nhận tham số vị trí (nhận được ${posArgs.length})`);
    }
    return { __jetbotKind: 'robot' };
  }
  if (targetName === 'Camera.instance' || targetName === 'Camera' || targetName === 'CSICamera' || targetName === 'jetbot.Camera.instance') {
    if (targetName.startsWith('Camera') && !env.importedSymbols.has('Camera')) {
      throw new Error(`NameError: Thiếu lệnh 'from jetbot import Camera' ở đầu chương trình`);
    }
    if (targetName === 'CSICamera' && !env.importedSymbols.has('CSICamera')) {
      throw new Error(`NameError: Thiếu lệnh 'from jetbot import CSICamera' ở đầu chương trình`);
    }
    const wRaw = kwArgs.width ?? posArgs[0] ?? 224;
    const hRaw = kwArgs.height ?? posArgs[1] ?? 224;
    env.cameraWidth = Math.floor(requireNumericArg(wRaw, 'Camera.instance', 'width'));
    env.cameraHeight = Math.floor(requireNumericArg(hRaw, 'Camera.instance', 'height'));
    return { __jetbotKind: 'camera', width: env.cameraWidth, height: env.cameraHeight };
  }
  if (targetName === 'rplidar.RPLidar' || targetName === 'RPLidar') {
    if (targetName === 'rplidar.RPLidar' && !env.importedModules.has('rplidar')) {
      throw new Error(`NameError: Thiếu lệnh 'import rplidar' ở đầu chương trình`);
    }
    if (targetName === 'RPLidar' && !env.importedSymbols.has('RPLidar')) {
      throw new Error(`NameError: Thiếu lệnh 'from rplidar import RPLidar' ở đầu chương trình`);
    }
    return { __jetbotKind: 'lidar', port: String(posArgs[0] ?? '/dev/ttyUSB0') };
  }
  if (targetName === 'cs2n.StationClient' || targetName === 'StationClient') {
    if (targetName === 'cs2n.StationClient' && !env.importedModules.has('cs2n')) {
      throw new Error(`NameError: Thiếu lệnh 'import cs2n' ở đầu chương trình`);
    }
    if (targetName === 'StationClient' && !env.importedSymbols.has('StationClient')) {
      throw new Error(`NameError: Thiếu lệnh 'from cs2n import StationClient' ở đầu chương trình`);
    }
    env.cs2nStationId = String(posArgs[0] ?? 'CS2N-LAB-10A');
    return { __jetbotKind: 'cs2n', stationId: env.cs2nStationId };
  }

  // Resolve dotted method call on an object variable (e.g. robot.forward, lidar.front_distance, camera.read, station.receive_batch)
  const dotIdx = targetName.lastIndexOf('.');
  if (dotIdx !== -1) {
    const objName = targetName.slice(0, dotIdx);
    const method = targetName.slice(dotIdx + 1);
    if (!(objName in env.vars)) {
      throw new Error(`NameError: Biến '${objName}' chưa được khởi tạo (hãy thêm dòng khởi tạo trước, ví dụ: ${objName} = Robot())`);
    }
    const objVal = env.vars[objName];
    const kind =
      objVal && typeof objVal === 'object' && !Array.isArray(objVal)
        ? (objVal.__jetbotKind as string | undefined)
        : undefined;

    if (kind === 'robot') {
      if (!KNOWN_ROBOT_METHODS.has(method)) {
        throw new Error(`AttributeError: Đối tượng 'Robot' không có phương thức '${method}' (Các lệnh hợp lệ: forward, backward, left, right, turn_left, turn_right, move_forward, move_backward, set_motors, stop, position, heading_deg, battery)`);
      }
      if (method === 'forward' || method === 'backward' || method === 'left' || method === 'right') {
        const spdVal = posArgs[0] ?? kwArgs.speed;
        if (spdVal === undefined) {
          throw new Error(`TypeError: Thiếu tham số tốc độ trong lệnh 'robot.${method}()' — ví dụ: robot.${method}(0.5)`);
        }
        if (posArgs.length > 2) {
          throw new Error(`TypeError: robot.${method}() nhận tối đa 2 tham số (speed, duration), nhận được ${posArgs.length}`);
        }
        const rawSpeed = requireNumericArg(spdVal, `robot.${method}`, 'speed');
        if (rawSpeed < -1 || rawSpeed > 1) {
          throw new Error(`ValueError: Tốc độ robot.${method}(${rawSpeed}) vượt ngưỡng cho phép [-1.0, 1.0]`);
        }
        const s = clampPwm(rawSpeed);
        env.actionCount++;
        env.motorCommandCount++;
        if (method === 'forward') {
          env.leftPwm = s;
          env.rightPwm = s;
          env.bridge.setMotors(s, s);
        } else if (method === 'backward') {
          env.leftPwm = -s;
          env.rightPwm = -s;
          env.bridge.setMotors(-s, -s);
        } else if (method === 'left') {
          env.leftPwm = -s;
          env.rightPwm = s;
          env.bridge.setMotors(-s, s);
        } else {
          env.leftPwm = s;
          env.rightPwm = -s;
          env.bridge.setMotors(s, -s);
        }
        // Optional 2nd parameter: duration in seconds
        const durVal = posArgs[1] ?? kwArgs.duration;
        if (durVal !== undefined) {
          const dur = requireNumericArg(durVal, `robot.${method}`, 'duration');
          if (dur <= 0) throw new Error(`ValueError: Thời gian chạy duration phải lớn hơn 0 (${dur})`);
          env.sleepAfterMotorCount++;
          env.pendingUnsleptMotorLine = null;
          await env.bridge.sleep(Math.min(20, dur));
          env.leftPwm = 0;
          env.rightPwm = 0;
          env.bridge.stopMotors();
        } else if (s !== 0) {
          env.pendingUnsleptMotorLine = currentLine;
        }
        return null;
      }
      if (method === 'turn_right' || method === 'turn_left') {
        if (posArgs.length < 1 || posArgs.length > 2) {
          throw new Error(`TypeError: robot.${method}(angle_deg, speed=0.5) cần 1 hoặc 2 tham số`);
        }
        const deg = requireNumericArg(posArgs[0], `robot.${method}`, 'angle_deg');
        const spd = clampPwm(Math.abs(requireNumericArg(posArgs[1] ?? kwArgs.speed ?? 0.5, `robot.${method}`, 'speed')));
        if (spd <= 0) {
          throw new Error(`ValueError: Tốc độ quay của robot.${method}() phải lớn hơn 0`);
        }
        const dir = (method === 'turn_right' ? 1 : -1) * (deg >= 0 ? 1 : -1);
        const turnRateDegPerSec = spd * SANDBOX_MAX_TURN_RATE_DEG;
        const durationSec = Math.abs(deg) / turnRateDegPerSec;
        env.actionCount++;
        env.motorCommandCount++;
        env.sleepAfterMotorCount++;
        env.pendingUnsleptMotorLine = null;
        env.leftPwm = dir * spd;
        env.rightPwm = -dir * spd;
        env.bridge.setMotors(env.leftPwm, env.rightPwm);
        await env.bridge.sleep(Math.min(20, durationSec));
        env.leftPwm = 0;
        env.rightPwm = 0;
        env.bridge.stopMotors();
        return null;
      }
      if (method === 'move_forward' || method === 'move_backward') {
        if (posArgs.length < 1 || posArgs.length > 2) {
          throw new Error(`TypeError: robot.${method}(distance_m, speed=0.5) cần 1 hoặc 2 tham số`);
        }
        const distM = requireNumericArg(posArgs[0], `robot.${method}`, 'distance_m');
        const spd = clampPwm(Math.abs(requireNumericArg(posArgs[1] ?? kwArgs.speed ?? 0.5, `robot.${method}`, 'speed')));
        if (spd <= 0) {
          throw new Error(`ValueError: Tốc độ di chuyển của robot.${method}() phải lớn hơn 0`);
        }
        const dir = (method === 'move_forward' ? 1 : -1) * (distM >= 0 ? 1 : -1);
        const linearSpeedMps = spd * SANDBOX_MAX_LINEAR_SPEED;
        const durationSec = Math.abs(distM) / linearSpeedMps;
        env.actionCount++;
        env.motorCommandCount++;
        env.sleepAfterMotorCount++;
        env.pendingUnsleptMotorLine = null;
        env.leftPwm = dir * spd;
        env.rightPwm = dir * spd;
        env.bridge.setMotors(env.leftPwm, env.rightPwm);
        await env.bridge.sleep(Math.min(20, durationSec));
        env.leftPwm = 0;
        env.rightPwm = 0;
        env.bridge.stopMotors();
        return null;
      }
      if (method === 'set_motors') {
        const lRaw = posArgs[0] ?? kwArgs.left_speed;
        const rRaw = posArgs[1] ?? kwArgs.right_speed;
        if (lRaw === undefined || rRaw === undefined || posArgs.length > 2) {
          throw new Error(`TypeError: robot.set_motors(left_speed, right_speed) cần đúng 2 tham số tốc độ bánh trái và bánh phải`);
        }
        const lNum = requireNumericArg(lRaw, 'robot.set_motors', 'left_speed');
        const rNum = requireNumericArg(rRaw, 'robot.set_motors', 'right_speed');
        if (lNum < -1 || lNum > 1 || rNum < -1 || rNum > 1) {
          throw new Error(`ValueError: Giá trị PWM của robot.set_motors(${lNum}, ${rNum}) phải nằm trong [-1.0, 1.0]`);
        }
        const l = clampPwm(lNum);
        const r = clampPwm(rNum);
        env.actionCount++;
        env.motorCommandCount++;
        if (l !== 0 || r !== 0) {
          env.pendingUnsleptMotorLine = currentLine;
        }
        env.leftPwm = l;
        env.rightPwm = r;
        env.bridge.setMotors(l, r);
        return null;
      }
      if (method === 'stop' || method === 'reset') {
        if (posArgs.length > 0) {
          throw new Error(`TypeError: robot.${method}() không nhận tham số (nhận được ${posArgs.length})`);
        }
        if (env.pendingUnsleptMotorLine !== null) {
          throw new Error(
            `RuntimeError: Lệnh chạy động cơ ở dòng ${env.pendingUnsleptMotorLine} bị thiếu 'time.sleep(...)' trước khi gọi 'robot.${method}()' nên robot chưa kịp di chuyển`
          );
        }
        env.actionCount++;
        env.leftPwm = 0;
        env.rightPwm = 0;
        env.bridge.stopMotors();
        return null;
      }
      if (method === 'position') {
        if (posArgs.length > 0) throw new Error(`TypeError: robot.position() không nhận tham số`);
        env.actionCount++;
        const b = env.bridge.getBotState();
        return {
          x: Number(b.x.toFixed(3)),
          z: Number(b.z.toFixed(3)),
          heading_deg: Number((((b.heading * 180) / Math.PI) % 360).toFixed(1))
        };
      }
      if (method === 'heading_deg') {
        if (posArgs.length > 0) throw new Error(`TypeError: robot.heading_deg() không nhận tham số`);
        env.actionCount++;
        const b = env.bridge.getBotState();
        return Number((((b.heading * 180) / Math.PI) % 360).toFixed(1));
      }
      if (method === 'battery') {
        if (posArgs.length > 0) throw new Error(`TypeError: robot.battery() không nhận tham số`);
        env.actionCount++;
        const b = env.bridge.getBotState();
        return Number(b.batteryPct.toFixed(1));
      }
    }

    if (kind === 'lidar') {
      if (!KNOWN_LIDAR_METHODS.has(method)) {
        throw new Error(`AttributeError: Đối tượng 'RPLidar' không có phương thức '${method}' (Các lệnh hợp lệ: front_distance, get_distance, min_distance, scan)`);
      }
      env.actionCount++;
      const bot = env.bridge.getBotState();
      if (method === 'front_distance') {
        if (posArgs.length > 0) throw new Error(`TypeError: lidar.front_distance() không nhận tham số`);
        return querySandboxLidarDistance(bot, 0, obstacles, halfExtent);
      }
      if (method === 'get_distance') {
        const degVal = posArgs[0] ?? kwArgs.angle;
        if (degVal === undefined) {
          throw new Error(`TypeError: Thiếu tham số góc quét trong lidar.get_distance(angle)`);
        }
        const deg = requireNumericArg(degVal, 'lidar.get_distance', 'angle');
        return querySandboxLidarDistance(bot, deg, obstacles, halfExtent);
      }
      if (method === 'min_distance') {
        if (posArgs.length > 0) throw new Error(`TypeError: lidar.min_distance() không nhận tham số`);
        return querySandboxLidarMinDistance(bot, obstacles, halfExtent);
      }
      if (method === 'scan') {
        if (posArgs.length > 0) throw new Error(`TypeError: lidar.scan() không nhận tham số`);
        return {
          front: querySandboxLidarDistance(bot, 0, obstacles, halfExtent),
          left: querySandboxLidarDistance(bot, 90, obstacles, halfExtent),
          back: querySandboxLidarDistance(bot, 180, obstacles, halfExtent),
          right: querySandboxLidarDistance(bot, 270, obstacles, halfExtent),
          min: querySandboxLidarMinDistance(bot, obstacles, halfExtent)
        };
      }
    }

    if (kind === 'camera') {
      if (!KNOWN_CAMERA_METHODS.has(method)) {
        throw new Error(`AttributeError: Đối tượng 'Camera' không có phương thức '${method}' (Các lệnh hợp lệ: read, capture, brightness)`);
      }
      env.actionCount++;
      const bot = env.bridge.getBotState();
      if (method === 'read' || method === 'capture') {
        if (posArgs.length > 0) throw new Error(`TypeError: camera.${method}() không nhận tham số`);
        const frame = querySandboxCameraFrame(
          bot,
          env.cameraWidth,
          env.cameraHeight,
          obstacles,
          halfExtent
        );
        return {
          width: frame.width,
          height: frame.height,
          brightness: frame.brightness,
          detected: frame.detected,
          distance: frame.frontDistanceM
        };
      }
      if (method === 'brightness') {
        if (posArgs.length > 0) throw new Error(`TypeError: camera.brightness() không nhận tham số`);
        return querySandboxCameraFrame(
          bot,
          env.cameraWidth,
          env.cameraHeight,
          obstacles,
          halfExtent
        ).brightness;
      }
    }

    if (kind === 'cs2n') {
      if (!KNOWN_CS2N_METHODS.has(method)) {
        throw new Error(`AttributeError: Đối tượng 'StationClient' không có phương thức '${method}' (Các lệnh hợp lệ: receive_batch, receive, send_telemetry, send)`);
      }
      env.actionCount++;
      if (method === 'receive_batch') {
        return [
          { action: 'FORWARD', speed: 0.5, duration: 1.0 },
          { action: 'TURN_LEFT', speed: 0.5, duration: 0.75 },
          { action: 'FORWARD', speed: 0.5, duration: 1.0 }
        ];
      }
      if (method === 'receive') {
        return { action: 'FORWARD', speed: 0.5, duration: 1.0 };
      }
      if (method === 'send_telemetry' || method === 'send') {
        if (posArgs.length === 0) {
          throw new Error(`TypeError: ${objName}.${method}() cần ít nhất 1 tham số dữ liệu`);
        }
        const payload = posArgs.map((a) => formatPyValue(a)).join(' | ');
        env.bridge.onOutput({
          kind: 'telemetry',
          text: `[CS2N TX -> ${env.cs2nStationId}] ${payload}`
        });
        return true;
      }
    }

    // Standard Python list/string methods
    if (Array.isArray(objVal)) {
      if (method === 'append') {
        if (posArgs.length !== 1) throw new Error(`TypeError: list.append() nhận đúng 1 tham số`);
        objVal.push(posArgs[0]);
        return null;
      }
      throw new Error(`AttributeError: Đối tượng 'list' không có phương thức '${method}'`);
    }
    if (typeof objVal === 'string') {
      if (method === 'upper') return objVal.toUpperCase();
      if (method === 'lower') return objVal.toLowerCase();
      if (method === 'strip') return objVal.trim();
      throw new Error(`AttributeError: Đối tượng 'str' không có phương thức '${method}'`);
    }

    throw new Error(`AttributeError: Đối tượng '${objName}' không có phương thức '${method}'`);
  }

  throw new Error(`NameError: Hàm hoặc lệnh '${targetName}' không tồn tại hoặc chưa được import`);
}

async function evalExpression(expr: string, env: PyRuntimeEnv, currentLine: number = 1): Promise<PyValue> {
  const tokens = tokenizeExpr(expr);
  if (tokens.length === 0) {
    throw new Error('SyntaxError: Biểu thức bị rỗng hoặc thiếu toán hạng');
  }
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseOr = async (): Promise<PyValue> => {
    let left = await parseAnd();
    while (peek()?.type === 'op' && peek()?.val === 'or') {
      consume();
      const right = await parseAnd();
      left = isTruthy(left) ? left : right;
    }
    return left;
  };

  const parseAnd = async (): Promise<PyValue> => {
    let left = await parseNot();
    while (peek()?.type === 'op' && peek()?.val === 'and') {
      consume();
      const right = await parseNot();
      left = isTruthy(left) ? right : left;
    }
    return left;
  };

  const parseNot = async (): Promise<PyValue> => {
    if (peek()?.type === 'op' && peek()?.val === 'not') {
      consume();
      return !isTruthy(await parseNot());
    }
    return parseComparison();
  };

  const parseComparison = async (): Promise<PyValue> => {
    let left = await parseAddSub();
    while (
      peek()?.type === 'op' &&
      ['==', '!=', '<', '<=', '>', '>=', 'in'].includes(String(peek()?.val))
    ) {
      const op = String(consume().val);
      const right = await parseAddSub();
      if (op === '==') left = left === right;
      else if (op === '!=') left = left !== right;
      else if (op === '<') left = toNum(left) < toNum(right);
      else if (op === '<=') left = toNum(left) <= toNum(right);
      else if (op === '>') left = toNum(left) > toNum(right);
      else if (op === '>=') left = toNum(left) >= toNum(right);
      else if (op === 'in') {
        if (Array.isArray(right)) left = right.includes(left);
        else if (typeof right === 'string') left = right.includes(String(left));
        else if (right && typeof right === 'object') left = String(left) in right;
        else left = false;
      }
    }
    return left;
  };

  const parseAddSub = async (): Promise<PyValue> => {
    let left = await parseMulDiv();
    while (peek()?.type === 'op' && (peek()?.val === '+' || peek()?.val === '-')) {
      const op = String(consume().val);
      const right = await parseMulDiv();
      if (op === '+') {
        if (typeof left === 'string' && typeof right === 'string') {
          left = left + right;
        } else if (Array.isArray(left) && Array.isArray(right)) {
          left = [...left, ...right];
        } else if (typeof left === 'number' && typeof right === 'number') {
          left = left + right;
        } else {
          throw new Error(`TypeError: Không thể cộng hai kiểu dữ liệu không tương thích (${typeof left} + ${typeof right})`);
        }
      } else {
        if (typeof left !== 'number' || typeof right !== 'number') {
          throw new Error(`TypeError: Phép trừ '-' chỉ áp dụng cho số`);
        }
        left = left - right;
      }
    }
    return left;
  };

  const parseMulDiv = async (): Promise<PyValue> => {
    let left = await parseUnary();
    while (
      peek()?.type === 'op' &&
      ['*', '/', '//', '%', '**'].includes(String(peek()?.val))
    ) {
      const op = String(consume().val);
      const right = await parseUnary();
      if (typeof left !== 'number' || typeof right !== 'number') {
        throw new Error(`TypeError: Phép toán '${op}' chỉ áp dụng cho số`);
      }
      if (op === '*') left = left * right;
      else if (op === '/') {
        if (right === 0) throw new Error('ZeroDivisionError: Không thể chia cho 0');
        left = left / right;
      } else if (op === '//') {
        if (right === 0) throw new Error('ZeroDivisionError: Không thể chia cho 0');
        left = Math.floor(left / right);
      } else if (op === '%') {
        if (right === 0) throw new Error('ZeroDivisionError: Không thể chia lấy dư cho 0');
        left = left % right;
      } else if (op === '**') left = Math.pow(left, right);
    }
    return left;
  };

  const parseUnary = async (): Promise<PyValue> => {
    if (peek()?.type === 'op' && (peek()?.val === '-' || peek()?.val === '+')) {
      const op = String(consume().val);
      const val = await parseUnary();
      if (typeof val !== 'number') {
        throw new Error(`TypeError: Toán tử một ngôi '${op}' chỉ áp dụng cho số`);
      }
      return op === '-' ? -val : val;
    }
    return parsePrimaryAndPostfix();
  };

  const parsePrimaryAndPostfix = async (): Promise<PyValue> => {
    const tok = peek();
    if (!tok) throw new Error('SyntaxError: Biểu thức bị thiếu toán hạng hoặc viết dở dang');

    let value: PyValue = null;
    let dottedName: string | null = null;
    let resolvedValue = false;

    if (tok.type === 'num') {
      consume();
      value = tok.val;
      resolvedValue = true;
    } else if (tok.type === 'str') {
      consume();
      value = tok.isFString ? await evaluateFString(tok.val, env) : tok.val;
      resolvedValue = true;
    } else if (tok.type === 'punc' && tok.val === '(') {
      consume();
      value = await parseOr();
      if (peek()?.type !== 'punc' || peek()?.val !== ')') {
        throw new Error('SyntaxError: Thiếu dấu đóng ngoặc ")"');
      }
      consume();
      resolvedValue = true;
    } else if (tok.type === 'punc' && tok.val === '[') {
      consume();
      const arr: PyValue[] = [];
      while (peek() && !(peek()?.type === 'punc' && peek()?.val === ']')) {
        arr.push(await parseOr());
        if (peek()?.type === 'punc' && peek()?.val === ',') {
          consume();
        } else if (peek() && !(peek()?.type === 'punc' && peek()?.val === ']')) {
          throw new Error('SyntaxError: Thiếu dấu phẩy "," hoặc dấu đóng ngoặc vuông "]" trong danh sách');
        }
      }
      if (peek()?.type !== 'punc' || peek()?.val !== ']') {
        throw new Error('SyntaxError: Thiếu dấu đóng ngoặc vuông "]"');
      }
      consume();
      value = arr;
      resolvedValue = true;
    } else if (tok.type === 'punc' && tok.val === '{') {
      consume();
      const dict: Record<string, PyValue> = {};
      while (peek() && !(peek()?.type === 'punc' && peek()?.val === '}')) {
        const kVal = await parseOr();
        if (peek()?.type !== 'punc' || peek()?.val !== ':') {
          throw new Error('SyntaxError: Thiếu dấu ":" trong dict');
        }
        consume();
        const vVal = await parseOr();
        dict[String(kVal)] = vVal;
        if (peek()?.type === 'punc' && peek()?.val === ',') {
          consume();
        } else if (peek() && !(peek()?.type === 'punc' && peek()?.val === '}')) {
          throw new Error('SyntaxError: Thiếu dấu phẩy "," hoặc dấu đóng "}" trong dict');
        }
      }
      if (peek()?.type !== 'punc' || peek()?.val !== '}') {
        throw new Error('SyntaxError: Thiếu dấu đóng ngoặc nhọn "}"');
      }
      consume();
      value = dict;
      resolvedValue = true;
    } else if (tok.type === 'id') {
      consume();
      if (tok.val === 'True') {
        value = true;
        resolvedValue = true;
      } else if (tok.val === 'False') {
        value = false;
        resolvedValue = true;
      } else if (tok.val === 'None') {
        value = null;
        resolvedValue = true;
      } else {
        dottedName = tok.val;
        if (tok.val in env.vars) {
          value = env.vars[tok.val];
          resolvedValue = true;
        } else if (tok.val === 'math' && env.importedModules.has('math')) {
          value = { pi: Math.PI };
          resolvedValue = true;
        }
      }
    } else {
      throw new Error(`SyntaxError: Không thể phân tích cú pháp tại "${'val' in tok ? tok.val : ''}"`);
    }

    // Handle postfix `.attr`, `(args)`, `[index]`
    while (peek()) {
      const next = peek();
      if (next.type === 'punc' && next.val === '.') {
        consume();
        const attrTok = consume();
        if (!attrTok || attrTok.type !== 'id') {
          throw new Error('SyntaxError: Thiếu tên thuộc tính hoặc phương thức sau dấu "."');
        }
        const prevDotted = dottedName;
        dottedName = dottedName ? `${dottedName}.${attrTok.val}` : attrTok.val;

        if (peek()?.type === 'punc' && peek()?.val === '(') {
          // Will be invoked as function/method call on the next loop iteration
          resolvedValue = false;
          continue;
        }
        if (dottedName === 'math.pi') {
          if (!env.importedModules.has('math')) {
            throw new Error(`NameError: Thiếu lệnh 'import math' trước khi dùng 'math.pi'`);
          }
          value = Math.PI;
          resolvedValue = true;
        } else if (dottedName.endsWith('.left_motor.value')) {
          const rootVar = dottedName.split('.')[0];
          if (!(rootVar in env.vars)) {
            throw new Error(`NameError: Biến '${rootVar}' chưa được khởi tạo`);
          }
          value = env.leftPwm;
          resolvedValue = true;
        } else if (dottedName.endsWith('.right_motor.value')) {
          const rootVar = dottedName.split('.')[0];
          if (!(rootVar in env.vars)) {
            throw new Error(`NameError: Biến '${rootVar}' chưa được khởi tạo`);
          }
          value = env.rightPwm;
          resolvedValue = true;
        } else if (
          (dottedName.endsWith('.left_motor') || dottedName.endsWith('.right_motor')) &&
          peek()?.type === 'punc' &&
          peek()?.val === '.'
        ) {
          // Intermediate access to .left_motor.value
          continue;
        } else if (value && typeof value === 'object' && !Array.isArray(value) && attrTok.val in value) {
          value = value[attrTok.val];
          resolvedValue = true;
        } else {
          // Check if the user forgot parentheses () on a known method!
          const rootObj = prevDotted ? env.vars[prevDotted] : null;
          const kind =
            rootObj && typeof rootObj === 'object' && !Array.isArray(rootObj)
              ? (rootObj.__jetbotKind as string | undefined)
              : undefined;
          if (
            (kind === 'robot' && KNOWN_ROBOT_METHODS.has(attrTok.val)) ||
            (kind === 'lidar' && KNOWN_LIDAR_METHODS.has(attrTok.val)) ||
            (kind === 'camera' && KNOWN_CAMERA_METHODS.has(attrTok.val)) ||
            (kind === 'cs2n' && KNOWN_CS2N_METHODS.has(attrTok.val))
          ) {
            throw new Error(`SyntaxError: Thiếu dấu ngoặc tròn '()' khi gọi phương thức '${dottedName}()'`);
          }
          throw new Error(`AttributeError: Thuộc tính hoặc phương thức '${dottedName}' không tồn tại`);
        }
      } else if (next.type === 'punc' && next.val === '(') {
        consume();
        const posArgs: PyValue[] = [];
        const kwArgs: Record<string, PyValue> = {};
        while (peek() && !(peek()?.type === 'punc' && peek()?.val === ')')) {
          if (
            peek()?.type === 'id' &&
            tokens[pos + 1]?.type === 'op' &&
            tokens[pos + 1]?.val === '='
          ) {
            const kName = String(consume().val);
            consume(); // '='
            kwArgs[kName] = await parseOr();
          } else {
            posArgs.push(await parseOr());
          }
          if (peek()?.type === 'punc' && peek()?.val === ',') {
            consume();
          } else if (peek() && !(peek()?.type === 'punc' && peek()?.val === ')')) {
            throw new Error(`SyntaxError: Thiếu dấu phẩy ',' hoặc dấu đóng ngoặc ')' trong lời gọi hàm '${dottedName ?? ''}'`);
          }
        }
        if (peek()?.type !== 'punc' || peek()?.val !== ')') {
          throw new Error('SyntaxError: Thiếu dấu đóng ngoặc ")" khi gọi hàm');
        }
        consume();
        if (!dottedName) {
          throw new Error('TypeError: Đối tượng không thể gọi như hàm');
        }
        value = await callCallable(dottedName, posArgs, kwArgs, env, currentLine);
        dottedName = null;
        resolvedValue = true;
      } else if (next.type === 'punc' && next.val === '[') {
        consume();
        const idxVal = await parseOr();
        if (peek()?.type !== 'punc' || peek()?.val !== ']') {
          throw new Error('SyntaxError: Thiếu dấu đóng ngoặc vuông "]"');
        }
        consume();
        if (Array.isArray(value)) {
          const iNum = Math.floor(requireNumericArg(idxVal, 'list[]', 'index'));
          const realIdx = iNum < 0 ? value.length + iNum : iNum;
          if (realIdx < 0 || realIdx >= value.length) {
            throw new Error(`IndexError: Chỉ số danh sách [${iNum}] vượt ngoài phạm vi (độ dài ${value.length})`);
          }
          value = value[realIdx];
        } else if (value && typeof value === 'object') {
          const key = String(idxVal);
          if (!(key in value)) {
            throw new Error(`KeyError: Không tìm thấy khóa '${key}' trong dictionary`);
          }
          value = value[key];
        } else if (typeof value === 'string') {
          const iNum = Math.floor(requireNumericArg(idxVal, 'str[]', 'index'));
          const realIdx = iNum < 0 ? value.length + iNum : iNum;
          if (realIdx < 0 || realIdx >= value.length) {
            throw new Error(`IndexError: Chỉ số chuỗi [${iNum}] vượt ngoài phạm vi`);
          }
          value = value[realIdx];
        } else {
          throw new Error(`TypeError: Đối tượng không hỗ trợ truy cập chỉ số '[]'`);
        }
        dottedName = null;
        resolvedValue = true;
      } else {
        break;
      }
    }

    if (dottedName && !resolvedValue) {
      throw new Error(`NameError: Biến hoặc lệnh '${dottedName}' chưa được định nghĩa hoặc viết thiếu dấu '()'`);
    }

    return value;
  };

  const finalValue = await parseOr();
  if (pos < tokens.length) {
    const extra = tokens[pos];
    throw new Error(`SyntaxError: Cú pháp không hợp lệ tại token thừa "${'val' in extra ? extra.val : ''}"`);
  }
  return finalValue;
}

// ============================================================================
// EXECUTION ENGINE (PRE-FLIGHT ATOMIC VALIDATION + REAL-TIME 3D RUNNER)
// ============================================================================

interface ExecResult {
  signal: 'normal' | 'break' | 'continue' | 'return';
  returnValue?: PyValue;
}

const MAX_LOOP_ITERATIONS = 400;

async function execStatements(stmts: PyStmt[], env: PyRuntimeEnv): Promise<ExecResult> {
  for (const stmt of stmts) {
    if (env.bridge.isCancelled()) return { signal: 'break' };

    try {
      if (stmt.type === 'import') {
        if (stmt.kind === 'import') {
          for (const mod of stmt.modules) {
            env.importedModules.add(mod);
          }
        } else if (stmt.kind === 'from' && stmt.fromModule && stmt.importedSymbols) {
          for (const sym of stmt.importedSymbols) {
            if (sym === '*') {
              const allSyms = MODULE_EXPORTED_SYMBOLS[stmt.fromModule];
              if (allSyms) {
                for (const s of allSyms) {
                  if (s !== '*') env.importedSymbols.add(s);
                }
              }
            } else {
              env.importedSymbols.add(sym);
            }
          }
        }
        continue;
      }
      if (stmt.type === 'pass') {
        continue;
      }
      if (stmt.type === 'break') return { signal: 'break' };
      if (stmt.type === 'continue') return { signal: 'continue' };
      if (stmt.type === 'return') {
        const retVal = stmt.expr ? await evalExpression(stmt.expr, env, stmt.line) : null;
        return { signal: 'return', returnValue: retVal };
      }

      if (stmt.type === 'def') {
        env.funcs[stmt.name] = {
          name: stmt.name,
          params: stmt.params,
          body: stmt.body
        };
        continue;
      }

      if (stmt.type === 'expr') {
        await evalExpression(stmt.expr, env, stmt.line);
        continue;
      }

      if (stmt.type === 'assign') {
        const rhs = await evalExpression(stmt.expr, env, stmt.line);

        // Special hardware motor attribute assignments: robot.left_motor.value = 0.5
        if (stmt.target.endsWith('.left_motor.value') || stmt.target.endsWith('.right_motor.value')) {
          const rootVar = stmt.target.split('.')[0];
          if (!(rootVar in env.vars)) {
            throw new Error(`NameError: Biến '${rootVar}' chưa được khởi tạo`);
          }
          const rhsNum = requireNumericArg(rhs, stmt.target, 'value');
          if (rhsNum < -1 || rhsNum > 1) {
            throw new Error(`ValueError: Giá trị motor '${stmt.target} = ${rhsNum}' vượt ngưỡng [-1.0, 1.0]`);
          }
          env.actionCount++;
          env.motorCommandCount++;
          if (stmt.target.endsWith('.left_motor.value')) {
            const nextL =
              stmt.op === '='
                ? rhsNum
                : stmt.op === '+='
                  ? env.leftPwm + rhsNum
                  : stmt.op === '-='
                    ? env.leftPwm - rhsNum
                    : env.leftPwm * rhsNum;
            env.leftPwm = clampPwm(nextL);
            env.bridge.setMotors(env.leftPwm, env.rightPwm);
          } else {
            const nextR =
              stmt.op === '='
                ? rhsNum
                : stmt.op === '+='
                  ? env.rightPwm + rhsNum
                  : stmt.op === '-='
                    ? env.rightPwm - rhsNum
                    : env.rightPwm * rhsNum;
            env.rightPwm = clampPwm(nextR);
            env.bridge.setMotors(env.leftPwm, env.rightPwm);
          }
          if (env.leftPwm !== 0 || env.rightPwm !== 0) {
            env.pendingUnsleptMotorLine = stmt.line;
          }
          continue;
        }

        if (stmt.target.includes('.')) {
          throw new Error(`AttributeError: Thuộc tính '${stmt.target}' không tồn tại hoặc không hỗ trợ gán`);
        }

        if (stmt.op === '=') {
          env.vars[stmt.target] = rhs;
        } else {
          if (!(stmt.target in env.vars)) {
            throw new Error(`NameError: Biến '${stmt.target}' chưa được định nghĩa trước khi dùng '${stmt.op}'`);
          }
          const cur = env.vars[stmt.target];
          if (stmt.op === '+=') {
            if (typeof cur === 'string' && typeof rhs === 'string') {
              env.vars[stmt.target] = cur + rhs;
            } else if (typeof cur === 'number' && typeof rhs === 'number') {
              env.vars[stmt.target] = cur + rhs;
            } else {
              throw new Error(`TypeError: Không thể dùng '+=' cho kiểu ${typeof cur} và ${typeof rhs}`);
            }
          } else if (stmt.op === '-=') {
            env.vars[stmt.target] = requireNumericArg(cur, '-=', stmt.target) - requireNumericArg(rhs, '-=', 'rhs');
          } else if (stmt.op === '*=') {
            env.vars[stmt.target] = requireNumericArg(cur, '*=', stmt.target) * requireNumericArg(rhs, '*=', 'rhs');
          } else if (stmt.op === '/=') {
            const denom = requireNumericArg(rhs, '/=', 'rhs');
            if (denom === 0) throw new Error('ZeroDivisionError: Không thể chia cho 0');
            env.vars[stmt.target] = requireNumericArg(cur, '/=', stmt.target) / denom;
          }
        }
        continue;
      }

      if (stmt.type === 'if') {
        for (const br of stmt.branches) {
          if (br.cond === null || isTruthy(await evalExpression(br.cond, env, stmt.line))) {
            const res = await execStatements(br.body, env);
            if (res.signal !== 'normal') return res;
            break;
          }
        }
        continue;
      }

      if (stmt.type === 'for') {
        const iterable = await evalExpression(stmt.iterExpr, env, stmt.line);
        if (!Array.isArray(iterable)) {
          throw new Error(`TypeError: Đối tượng sau 'in' không thể lặp được`);
        }
        let iterCount = 0;
        for (const item of iterable) {
          if (env.bridge.isCancelled()) return { signal: 'break' };
          if (++iterCount > MAX_LOOP_ITERATIONS) {
            throw new Error(`RuntimeError: Vòng lặp vượt quá giới hạn an toàn (${MAX_LOOP_ITERATIONS} bước)`);
          }
          env.vars[stmt.varName] = item;
          const res = await execStatements(stmt.body, env);
          if (res.signal === 'break') break;
          if (res.signal === 'continue') continue;
          if (res.signal === 'return') return res;
        }
        continue;
      }

      if (stmt.type === 'while') {
        let iterCount = 0;
        while (isTruthy(await evalExpression(stmt.cond, env, stmt.line))) {
          if (env.bridge.isCancelled()) return { signal: 'break' };
          if (++iterCount > MAX_LOOP_ITERATIONS) {
            throw new Error(`RuntimeError: Vòng lặp while vượt quá giới hạn an toàn (${MAX_LOOP_ITERATIONS} lần)`);
          }
          const res = await execStatements(stmt.body, env);
          if (res.signal === 'break') break;
          if (res.signal === 'continue') continue;
          if (res.signal === 'return') return res;
        }
        continue;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('(dòng ')) throw new Error(msg);
      throw new Error(`${msg} (dòng ${stmt.line})`);
    }
  }

  return { signal: 'normal' };
}

function deepClonePyVars(vars: Record<string, PyValue>): Record<string, PyValue> {
  return JSON.parse(JSON.stringify(vars));
}

function createFreshEnv(
  bridge: SandboxHardwareBridge,
  sharedVars?: Record<string, PyValue>
): PyRuntimeEnv {
  return {
    vars: sharedVars ? deepClonePyVars(sharedVars) : {},
    funcs: {},
    importedModules: new Set<string>(),
    importedSymbols: new Set<string>(),
    actionCount: 0,
    motorCommandCount: 0,
    sleepAfterMotorCount: 0,
    pendingUnsleptMotorLine: null,
    leftPwm: 0,
    rightPwm: 0,
    cameraWidth: 224,
    cameraHeight: 224,
    cs2nStationId: 'CS2N-LAB-10A',
    bridge
  };
}

/**
 * Pre-flight atomic validation & completeness check:
 * Verifies the entire Python cell from first line to last line against cloned state
 * in 0ms before ANY real 3D motor command or output is emitted.
 * Rejects BOTH broken syntax/runtime errors AND incomplete/missing code:
 * - Empty code or comments only
 * - Missing `from jetbot import Robot` or `import time` when used
 * - Missing `robot = Robot()` initialization
 * - Missing speed argument `robot.forward()` or duration `time.sleep()`
 * - Motor commands (`robot.forward`, `robot.left`, `robot.right`, `robot.set_motors`)
 *   without a following `time.sleep(...)` duration
 * - Incomplete code that only imports/initializes variables without executing any action
 */
export async function validateJetBotPythonCell(
  source: string,
  initialBot: DiffDriveState,
  sharedVars?: Record<string, PyValue>,
  obstacles: ObstacleBox[] = SANDBOX_OBSTACLES,
  arenaHalfExtent: number = SANDBOX_ARENA_HALF_EXTENT
): Promise<{ ok: boolean; ast?: PyStmt[]; errorMessage?: string }> {
  try {
    const ast = parseJetBotPython(source);
    let simBot = { ...initialBot };
    let simL = 0;
    let simR = 0;

    const dryEnv = createFreshEnv(
      {
        getBotState: () => simBot,
        setMotors: (l, r) => {
          simL = l;
          simR = r;
        },
        stopMotors: () => {
          simL = 0;
          simR = 0;
        },
        sleep: async (seconds) => {
          const stepDt = 0.025;
          let rem = seconds;
          while (rem > 1e-6) {
            const dt = Math.min(stepDt, rem);
            simBot = stepSandboxDifferentialDrive(simBot, simL, simR, dt, arenaHalfExtent, obstacles);
            rem -= dt;
          }
        },
        onOutput: () => {
          // Silent during pre-flight dry-run
        },
        isCancelled: () => false,
        obstacles,
        arenaHalfExtent
      },
      sharedVars
    );

    await execStatements(ast, dryEnv);

    // Completeness check 1: If a motor command was called without a subsequent time.sleep(...)
    if (dryEnv.pendingUnsleptMotorLine !== null) {
      throw new Error(
        `IncompleteCodeError (dòng ${dryEnv.pendingUnsleptMotorLine}): Lệnh chạy động cơ bị thiếu câu lệnh 'time.sleep(...)' phía sau để xác định thời gian di chuyển`
      );
    }

    // Completeness check 2: If the script only has imports / variable declarations and no executable action
    if (dryEnv.actionCount === 0) {
      const lastLine = ast[ast.length - 1]?.line ?? 1;
      throw new Error(
        `IncompleteCodeError (dòng ${lastLine}): Code bị thiếu lệnh thực thi cho JetBot (hãy thêm các lệnh điều khiển như robot.forward(0.5), time.sleep(1.0), lidar.front_distance() hoặc print(...))`
      );
    }

    return { ok: true, ast };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    return { ok: false, errorMessage };
  }
}

export async function runJetBotPythonCell(
  source: string,
  bridge: SandboxHardwareBridge,
  sharedVars?: Record<string, PyValue>
): Promise<{
  ok: boolean;
  errorMessage?: string;
  vars: Record<string, PyValue>;
}> {
  const obstacles = bridge.obstacles ?? SANDBOX_OBSTACLES;
  const arenaHalfExtent = bridge.arenaHalfExtent ?? SANDBOX_ARENA_HALF_EXTENT;

  // 1. Atomic Pre-Flight Check: If ANY line in the cell has an error OR missing/incomplete code,
  // reject immediately BEFORE sending a single motor command to the live 3D JetBot!
  const preflight = await validateJetBotPythonCell(
    source,
    bridge.getBotState(),
    sharedVars,
    obstacles,
    arenaHalfExtent
  );

  if (!preflight.ok || !preflight.ast) {
    const errorMessage = preflight.errorMessage || 'SyntaxError: Mã nguồn Python bị sai hoặc thiếu lệnh';
    bridge.stopMotors();
    bridge.onOutput({ kind: 'error', text: errorMessage });
    return {
      ok: false,
      errorMessage,
      vars: sharedVars ? { ...sharedVars } : {}
    };
  }

  // 2. Code is 100% valid & complete -> Execute live in real time synchronized with the 3D JetBot!
  const env = createFreshEnv(bridge, sharedVars);

  try {
    await execStatements(preflight.ast, env);
    return { ok: true, vars: env.vars };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    bridge.stopMotors();
    bridge.onOutput({ kind: 'error', text: errorMessage });
    return { ok: false, errorMessage, vars: env.vars };
  }
}

/**
 * Deterministic synchronous-style simulation helper used by unit tests to execute
 * a JetBot Python cell against the calibrated differential drive physics & RPLIDAR obstacles.
 */
export async function simulateJetBotPythonCellHeadless(
  source: string,
  initialBot: DiffDriveState = createInitialSandboxBotState(),
  obstacles: ObstacleBox[] = SANDBOX_OBSTACLES
): Promise<{
  ok: boolean;
  errorMessage?: string;
  finalBot: DiffDriveState;
  outputs: SandboxOutputEvent[];
  trajectory: { x: number; z: number }[];
}> {
  let bot = { ...initialBot };
  let leftPwm = 0;
  let rightPwm = 0;
  const outputs: SandboxOutputEvent[] = [];
  const trajectory: { x: number; z: number }[] = [{ x: bot.x, z: bot.z }];

  const result = await runJetBotPythonCell(source, {
    getBotState: () => bot,
    setMotors: (l, r) => {
      leftPwm = l;
      rightPwm = r;
    },
    stopMotors: () => {
      leftPwm = 0;
      rightPwm = 0;
    },
    sleep: async (seconds) => {
      const stepDt = 0.025;
      let remaining = seconds;
      while (remaining > 1e-6) {
        const dt = Math.min(stepDt, remaining);
        bot = stepSandboxDifferentialDrive(
          bot,
          leftPwm,
          rightPwm,
          dt,
          SANDBOX_ARENA_HALF_EXTENT,
          obstacles
        );
        trajectory.push({ x: Number(bot.x.toFixed(3)), z: Number(bot.z.toFixed(3)) });
        remaining -= dt;
      }
    },
    onOutput: (evt) => outputs.push(evt),
    isCancelled: () => false,
    obstacles,
    arenaHalfExtent: SANDBOX_ARENA_HALF_EXTENT
  });

  return {
    ok: result.ok,
    errorMessage: result.errorMessage,
    finalBot: bot,
    outputs,
    trajectory
  };
}
