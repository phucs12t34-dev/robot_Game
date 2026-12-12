import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  simulateJetBotPythonCellHeadless,
  SANDBOX_OBSTACLES,
  createInitialSandboxBotState
} from './sandboxPythonEngine';
import { JETBOT_CODE_SAMPLES } from './jetbotCodeSamples';

describe('JetBot Python Sandbox Interpreter & Code Samples', () => {
  it('executes every curated JetBot Python code sample cleanly without runtime errors', async () => {
    assert.ok(JETBOT_CODE_SAMPLES.length >= 8);
    for (const sample of JETBOT_CODE_SAMPLES) {
      const res = await simulateJetBotPythonCellHeadless(sample.code);
      assert.equal(
        res.ok,
        true,
        `Sample "${sample.id}" failed with error: ${res.errorMessage}`
      );
      assert.ok(
        res.outputs.length >= 1,
        `Sample "${sample.id}" should produce stdout/telemetry output`
      );
      assert.ok(
        res.finalBot.distanceTraveled > 0.2 || Math.abs(res.finalBot.heading) > 0.05,
        `Sample "${sample.id}" should visibly move or rotate the simulated JetBot`
      );
    }
  });

  it('accurately traces closed geometric trajectories for Equilateral Triangle, Square, and Rectangle samples', async () => {
    // 1. Equilateral Triangle: 3 sides of 3.0m (= 9.0m total), 3 turns of 120° (= 360°), returns to (0,0)
    const triSample = JETBOT_CODE_SAMPLES.find((s) => s.id === 'shape-equilateral-triangle');
    assert.ok(triSample, 'Equilateral Triangle sample must exist');
    const triRes = await simulateJetBotPythonCellHeadless(triSample.code);
    assert.equal(triRes.ok, true, triRes.errorMessage);
    assert.ok(
      Math.abs(triRes.finalBot.distanceTraveled - 9.0) < 0.15,
      `Expected triangle perimeter ~9.0m, got ${triRes.finalBot.distanceTraveled}`
    );
    assert.ok(
      Math.hypot(triRes.finalBot.x, triRes.finalBot.z) < 0.12,
      `Expected triangle to close back at origin (0,0), got (${triRes.finalBot.x}, ${triRes.finalBot.z})`
    );

    // 2. Square: 4 sides of 3.0m (= 12.0m total), 4 turns of 90° (= 360°), returns to (0,0)
    const sqSample = JETBOT_CODE_SAMPLES.find((s) => s.id === 'shape-square');
    assert.ok(sqSample, 'Square sample must exist');
    const sqRes = await simulateJetBotPythonCellHeadless(sqSample.code);
    assert.equal(sqRes.ok, true, sqRes.errorMessage);
    assert.ok(
      Math.abs(sqRes.finalBot.distanceTraveled - 12.0) < 0.15,
      `Expected square perimeter ~12.0m, got ${sqRes.finalBot.distanceTraveled}`
    );
    assert.ok(
      Math.hypot(sqRes.finalBot.x, sqRes.finalBot.z) < 0.12,
      `Expected square to close back at origin (0,0), got (${sqRes.finalBot.x}, ${sqRes.finalBot.z})`
    );

    // 3. Rectangle: 2 * (3.4m + 2.0m) = 10.8m total, 4 turns of 90° (= 360°), returns to (0,0)
    const rectSample = JETBOT_CODE_SAMPLES.find((s) => s.id === 'shape-rectangle');
    assert.ok(rectSample, 'Rectangle sample must exist');
    const rectRes = await simulateJetBotPythonCellHeadless(rectSample.code);
    assert.equal(rectRes.ok, true, rectRes.errorMessage);
    assert.ok(
      Math.abs(rectRes.finalBot.distanceTraveled - 10.8) < 0.15,
      `Expected rectangle perimeter ~10.8m, got ${rectRes.finalBot.distanceTraveled}`
    );
    assert.ok(
      Math.hypot(rectRes.finalBot.x, rectRes.finalBot.z) < 0.12,
      `Expected rectangle to close back at origin (0,0), got (${rectRes.finalBot.x}, ${rectRes.finalBot.z})`
    );
  });

  it('enforces atomic pre-flight validation: invalid code reports error and NEVER moves the JetBot even if earlier lines had valid movement', async () => {
    // Case A: Typo in method name on line 6 AFTER valid forward + sleep on lines 4-5
    const lateErrorScript = `
from jetbot import Robot
import time
robot = Robot()
robot.forward(0.5)
time.sleep(1.5)
robot.forwrad_typo(0.5)
`;
    const resA = await simulateJetBotPythonCellHeadless(lateErrorScript);
    assert.equal(resA.ok, false);
    assert.ok(resA.errorMessage?.includes('AttributeError'));
    assert.equal(
      resA.finalBot.distanceTraveled,
      0,
      'Robot must NOT move at all when a later line in the cell contains an error'
    );
    assert.equal(resA.trajectory.length, 1);

    // Case B: Missing parentheses on method call `robot.stop`
    const missingParensScript = `
from jetbot import Robot
robot = Robot()
robot.stop
`;
    const resB = await simulateJetBotPythonCellHeadless(missingParensScript);
    assert.equal(resB.ok, false);
    assert.ok(resB.errorMessage?.includes('Thiếu dấu ngoặc tròn'));

    // Case C: Wrong argument type `robot.forward("nhanh")`
    const wrongTypeScript = `
from jetbot import Robot
robot = Robot()
robot.forward("nhanh")
`;
    const resC = await simulateJetBotPythonCellHeadless(wrongTypeScript);
    assert.equal(resC.ok, false);
    assert.ok(resC.errorMessage?.includes('TypeError'));

    // Case D: Uninitialized robot variable
    const uninitScript = `
from jetbot import Robot
import time
robot.forward(0.5)
time.sleep(1.0)
`;
    const resD = await simulateJetBotPythonCellHeadless(uninitScript);
    assert.equal(resD.ok, false);
    assert.ok(resD.errorMessage?.includes('NameError'));
  });

  it('rejects missing or incomplete code (empty cell, missing imports, missing arguments, missing time.sleep, or no action)', async () => {
    // 1. Empty cell or comments only
    const emptyRes = await simulateJetBotPythonCellHeadless(`
# Chỉ có dòng ghi chú, chưa viết lệnh
`);
    assert.equal(emptyRes.ok, false);
    assert.ok(emptyRes.errorMessage?.includes('trống hoặc thiếu lệnh'));
    assert.equal(emptyRes.finalBot.distanceTraveled, 0);

    // 2. Missing `from jetbot import Robot`
    const missingRobotImportRes = await simulateJetBotPythonCellHeadless(`
import time
robot = Robot()
robot.forward(0.5)
time.sleep(1.0)
`);
    assert.equal(missingRobotImportRes.ok, false);
    assert.ok(missingRobotImportRes.errorMessage?.includes("Thiếu lệnh 'from jetbot import Robot'"));
    assert.equal(missingRobotImportRes.finalBot.distanceTraveled, 0);

    // 3. Missing `import time` when calling `time.sleep(1.0)`
    const missingTimeImportRes = await simulateJetBotPythonCellHeadless(`
from jetbot import Robot
robot = Robot()
robot.forward(0.5)
time.sleep(1.0)
`);
    assert.equal(missingTimeImportRes.ok, false);
    assert.ok(missingTimeImportRes.errorMessage?.includes("Thiếu lệnh 'import time'"));
    assert.equal(missingTimeImportRes.finalBot.distanceTraveled, 0);

    // 4. Missing speed parameter in `robot.forward()`
    const missingSpeedArgRes = await simulateJetBotPythonCellHeadless(`
from jetbot import Robot
import time
robot = Robot()
robot.forward()
time.sleep(1.0)
`);
    assert.equal(missingSpeedArgRes.ok, false);
    assert.ok(missingSpeedArgRes.errorMessage?.includes('Thiếu tham số tốc độ'));
    assert.equal(missingSpeedArgRes.finalBot.distanceTraveled, 0);

    // 5. Missing `time.sleep(...)` after `robot.forward(0.5)`
    const missingSleepRes = await simulateJetBotPythonCellHeadless(`
from jetbot import Robot
import time
robot = Robot()
robot.forward(0.5)
`);
    assert.equal(missingSleepRes.ok, false);
    assert.ok(missingSleepRes.errorMessage?.includes("thiếu câu lệnh 'time.sleep(...)'"));
    assert.equal(missingSleepRes.finalBot.distanceTraveled, 0);

    // 6. Calling `robot.stop()` immediately after `robot.forward(0.5)` without `time.sleep(...)`
    const stopWithoutSleepRes = await simulateJetBotPythonCellHeadless(`
from jetbot import Robot
import time
robot = Robot()
robot.forward(0.5)
robot.stop()
`);
    assert.equal(stopWithoutSleepRes.ok, false);
    assert.ok(stopWithoutSleepRes.errorMessage?.includes("thiếu 'time.sleep(...)'"));
    assert.equal(stopWithoutSleepRes.finalBot.distanceTraveled, 0);

    // 7. Incomplete code that only imports and creates `robot = Robot()` without any action
    const noActionRes = await simulateJetBotPythonCellHeadless(`
from jetbot import Robot
import time
robot = Robot()
`);
    assert.equal(noActionRes.ok, false);
    assert.ok(noActionRes.errorMessage?.includes('IncompleteCodeError'));
    assert.equal(noActionRes.finalBot.distanceTraveled, 0);
  });

  it('drives JetBot forward, rotates left, and sets individual left/right motor attributes accurately', async () => {
    const code = `
from jetbot import Robot
import time

robot = Robot()
robot.forward(0.6)
time.sleep(1.0)
pos_mid = robot.position()
print(f"Mid Z={pos_mid['z']:.2f}")

robot.left_motor.value = -0.5
robot.right_motor.value = 0.5
time.sleep(0.5)
robot.stop()
print(f"Heading={robot.heading_deg():.1f}")
`;
    const res = await simulateJetBotPythonCellHeadless(code);
    assert.equal(res.ok, true, res.errorMessage);
    assert.ok(res.finalBot.z > 2.0, `Expected forward displacement z > 2.0m, got ${res.finalBot.z}`);
    assert.ok(res.finalBot.heading > 0.4, `Expected positive left turn heading, got ${res.finalBot.heading}`);
    assert.ok(res.outputs.some((o) => o.text.startsWith('Mid Z=')));
    assert.ok(res.outputs.some((o) => o.text.startsWith('Heading=')));
  });

  it('queries live RPLIDAR obstacle distances and avoids the front north pillar at (0, 5.2)', async () => {
    const code = `
from jetbot import Robot
import rplidar
import time

robot = Robot()
lidar = rplidar.RPLidar('/dev/ttyUSB0')

d0 = lidar.front_distance()
print(f"Initial front={d0:.2f}")
robot.forward(0.6)
time.sleep(0.8)
d1 = lidar.front_distance()
print(f"After forward={d1:.2f}")
robot.stop()
`;
    const res = await simulateJetBotPythonCellHeadless(code, createInitialSandboxBotState(), SANDBOX_OBSTACLES);
    assert.equal(res.ok, true, res.errorMessage);

    const initLine = res.outputs.find((o) => o.text.startsWith('Initial front='));
    const afterLine = res.outputs.find((o) => o.text.startsWith('After forward='));
    assert.ok(initLine && afterLine);

    const d0 = parseFloat(initLine.text.split('=')[1]);
    const d1 = parseFloat(afterLine.text.split('=')[1]);
    // Pillar at z = 5.2, radius = 0.78 -> initial front distance ~ 4.42m
    assert.ok(d0 > 4.0 && d0 < 4.9, `Expected initial front distance ~4.42m, got ${d0}`);
    assert.ok(d1 < d0 - 1.5, `Expected robot moving forward to get closer to pillar (${d1} < ${d0})`);
  });

  it('reads CSI camera frame metrics and handles CS2N station telemetry packets', async () => {
    const code = `
from jetbot import Robot, Camera
import cs2n

robot = Robot()
cam = Camera.instance(width=224, height=224)
frame = cam.read()
print(frame["detected"])

station = cs2n.StationClient("CS2N-10A")
station.send_telemetry(robot.position(), robot.battery())
`;
    const res = await simulateJetBotPythonCellHeadless(code);
    assert.equal(res.ok, true, res.errorMessage);
    assert.ok(
      res.outputs.some((o) => o.kind === 'stdout' && o.text.includes('Trụ Kiểm Định Bắc')),
      'Camera facing north from (0,0) should detect the north calibration pillar'
    );
    assert.ok(
      res.outputs.some((o) => o.kind === 'telemetry' && o.text.includes('[CS2N TX -> CS2N-10A]')),
      'CS2N client should emit structured telemetry output'
    );
  });

  it('catches syntax errors and protects against infinite while loops without hanging', async () => {
    const badRes = await simulateJetBotPythonCellHeadless(`
if True:
print("missing indent")
`);
    assert.equal(badRes.ok, false);
    assert.ok(
      badRes.errorMessage?.includes('IndentationError') ||
        badRes.errorMessage?.includes('SyntaxError')
    );

    const loopRes = await simulateJetBotPythonCellHeadless(`
count = 0
while True:
    count += 1
`);
    assert.equal(loopRes.ok, false);
    assert.ok(loopRes.errorMessage?.includes('vượt quá giới hạn an toàn'));
  });
});
