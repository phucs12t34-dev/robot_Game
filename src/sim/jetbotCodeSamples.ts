export type CodeSampleCategory =
  | 'all'
  | 'shapes'
  | 'motors'
  | 'lidar'
  | 'camera'
  | 'cs2n'
  | 'autonomy';

export interface JetBotCodeSample {
  id: string;
  titleVi: string;
  category: Exclude<CodeSampleCategory, 'all'>;
  categoryLabelVi: string;
  cs2nUnit: string;
  difficultyVi: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  summaryVi: string;
  hardwareUsed: string[];
  code: string;
  sandboxNotesVi: string;
}

export const CODE_SAMPLE_CATEGORIES: { id: CodeSampleCategory; labelVi: string }[] = [
  { id: 'all', labelVi: 'Tất cả' },
  { id: 'shapes', labelVi: '3 Hình Quỹ Đạo Mẫu' },
  { id: 'motors', labelVi: 'Động cơ vi sai' },
  { id: 'lidar', labelVi: 'RPLIDAR 360°' },
  { id: 'camera', labelVi: 'Camera CSI' },
  { id: 'cs2n', labelVi: 'Trạm CS2N' },
  { id: 'autonomy', labelVi: 'Tự hành & Né vật cản' }
];

export const JETBOT_CODE_SAMPLES: JetBotCodeSample[] = [
  {
    id: 'shape-equilateral-triangle',
    titleVi: '1. Code Chạy Hình Tam Giác Đều (3 Cạnh 3.0m · Góc Quay 120°)',
    category: 'shapes',
    categoryLabelVi: 'Quỹ đạo hình học',
    cs2nUnit: 'CS2N Unit 2 · Equilateral Triangle Trajectory',
    difficultyVi: 'Cơ bản',
    summaryVi:
      'Lập trình JetBot chạy khép kín hình tam giác đều 3 cạnh bằng nhau (mỗi cạnh 3.0m = tốc độ 0.5 trong 1.5s) và xoay góc ngoài đúng 120° (tốc độ 0.5 trong 1.0s) tại mỗi đỉnh để quay về đúng tọa độ xuất phát.',
    hardwareUsed: ['Jetson Nano', 'Động cơ vi sai JGA25-370', 'Bộ mã hóa quỹ đạo'],
    sandboxNotesVi: 'Ở tốc độ PWM = 0.50 (2.0 m/s, 120°/s): đi thẳng 1.5s = 3.0m, xoay phải 1.0s = đúng 120°.',
    code: `from jetbot import Robot
import time

robot = Robot()
print("▲ Bắt đầu chạy quỹ đạo HÌNH TAM GIÁC ĐỀU (cạnh 3.0m)...")

# Tam giác đều: 3 cạnh bằng nhau (3.0m), mỗi đỉnh quay góc ngoài 120°
for canh in range(3):
    print(f"-> Cạnh {canh + 1}/3: Tiến thẳng 3.0m (speed=0.5, t=1.5s)")
    robot.forward(0.5)
    time.sleep(1.5)

    print(f"-> Đỉnh {canh + 1}/3: Quay phải góc ngoài 120° (speed=0.5, t=1.0s)")
    robot.right(0.5)
    time.sleep(1.0)

robot.stop()
pos = robot.position()
print(f"Hoàn thành TAM GIÁC ĐỀU khép kín! Vị trí cuối: X={pos['x']:.2f}m, Z={pos['z']:.2f}m")`
  },
  {
    id: 'shape-square',
    titleVi: '2. Code Chạy Hình Vuông (4 Cạnh 3.0m · Góc Quay 90°)',
    category: 'shapes',
    categoryLabelVi: 'Quỹ đạo hình học',
    cs2nUnit: 'CS2N Unit 2 · Closed Square Trajectory',
    difficultyVi: 'Cơ bản',
    summaryVi:
      'Điều khiển JetBot chạy khép kín hình vuông 4 cạnh bằng nhau (mỗi cạnh 3.0m = tốc độ 0.5 trong 1.5s) và xoay vuông góc đúng 90° (tốc độ 0.5 trong 0.75s) tại 4 góc.',
    hardwareUsed: ['Jetson Nano', 'Động cơ vi sai JGA25-370'],
    sandboxNotesVi: 'Ở tốc độ PWM = 0.50 (2.0 m/s, 120°/s): đi thẳng 1.5s = 3.0m, xoay phải 0.75s = đúng 90°.',
    code: `from jetbot import Robot
import time

robot = Robot()
print("■ Bắt đầu chạy quỹ đạo HÌNH VUÔNG (4 cạnh 3.0m)...")

# Hình vuông: 4 cạnh bằng nhau (3.0m), mỗi góc quay vuông 90°
for canh in range(4):
    print(f"-> Cạnh {canh + 1}/4: Tiến thẳng 3.0m (speed=0.5, t=1.5s)")
    robot.forward(0.5)
    time.sleep(1.5)

    print(f"-> Góc {canh + 1}/4: Quay phải đúng 90° (speed=0.5, t=0.75s)")
    robot.right(0.5)
    time.sleep(0.75)

robot.stop()
pos = robot.position()
print(f"Hoàn thành HÌNH VUÔNG khép kín! Vị trí cuối: X={pos['x']:.2f}m, Z={pos['z']:.2f}m")`
  },
  {
    id: 'shape-rectangle',
    titleVi: '3. Code Chạy Hình Chữ Nhật (Cạnh Dài 3.4m × Cạnh Ngắn 2.0m · Góc 90°)',
    category: 'shapes',
    categoryLabelVi: 'Quỹ đạo hình học',
    cs2nUnit: 'CS2N Unit 2 · Rectangle Trajectory',
    difficultyVi: 'Cơ bản',
    summaryVi:
      'Lập trình JetBot chạy quỹ đạo hình chữ nhật gồm 2 cặp cạnh dài (3.4m = 1.7s) và cạnh ngắn (2.0m = 1.0s) xen kẽ, kết hợp xoay góc vuông 90° (0.75s) tại mỗi đỉnh.',
    hardwareUsed: ['Jetson Nano', 'Động cơ vi sai JGA25-370'],
    sandboxNotesVi: 'Ở tốc độ PWM = 0.50 (2.0 m/s): cạnh dài 1.7s = 3.4m, cạnh ngắn 1.0s = 2.0m, quay 0.75s = 90°.',
    code: `from jetbot import Robot
import time

robot = Robot()
print("▬ Bắt đầu chạy quỹ đạo HÌNH CHỮ NHẬT (3.4m x 2.0m)...")

# Hình chữ nhật gồm 2 lần lặp cặp: (Cạnh dài 3.4m -> Quay 90° -> Cạnh ngắn 2.0m -> Quay 90°)
for cap in range(2):
    print(f"-> Cạnh dài {cap + 1}/2: Tiến thẳng 3.4m (speed=0.5, t=1.7s)")
    robot.forward(0.5)
    time.sleep(1.7)

    print("   Quay phải góc vuông 90° (t=0.75s)")
    robot.right(0.5)
    time.sleep(0.75)

    print(f"-> Cạnh ngắn {cap + 1}/2: Tiến thẳng 2.0m (speed=0.5, t=1.0s)")
    robot.forward(0.5)
    time.sleep(1.0)

    print("   Quay phải góc vuông 90° (t=0.75s)")
    robot.right(0.5)
    time.sleep(0.75)

robot.stop()
pos = robot.position()
print(f"Hoàn thành HÌNH CHỮ NHẬT khép kín! Vị trí cuối: X={pos['x']:.2f}m, Z={pos['z']:.2f}m")`
  },
  {
    id: 'motors-basic-drive',
    titleVi: 'Điều khiển động cơ vi sai cơ bản (Robot API)',
    category: 'motors',
    categoryLabelVi: 'Động cơ vi sai',
    cs2nUnit: 'CS2N Unit 2 · Differential Drive',
    difficultyVi: 'Cơ bản',
    summaryVi:
      'Khởi tạo lớp Robot trên Jetson Nano, điều khiển tiến, lùi, rẽ trái/phải và đặt xung PWM độc lập cho từng bánh xe.',
    hardwareUsed: ['Jetson Nano', 'Động cơ JGA25-370', 'Bo mạch mở rộng I2C'],
    sandboxNotesVi: 'Robot 3D sẽ tiến thẳng 1.4 giây, rẽ trái, chạy vòng cung bằng set_motors rồi phanh dừng.',
    code: `from jetbot import Robot
import time

robot = Robot()

print("Bắt đầu kiểm tra động cơ vi sai...")

# 1. Đi thẳng về phía trước (tốc độ 55%)
robot.forward(0.55)
time.sleep(1.4)

# 2. Xoay tại chỗ sang trái
robot.left(0.45)
time.sleep(0.85)

# 3. Chạy vòng cung bằng PWM độc lập (bánh trái nhanh hơn bánh phải)
robot.set_motors(0.65, 0.30)
time.sleep(1.2)

# 4. Dừng hoàn toàn hai động cơ
robot.stop()
pos = robot.position()
print(f"Hoàn tất! Tọa độ mới: X={pos['x']:.2f}m, Z={pos['z']:.2f}m")`
  },
  {
    id: 'lidar-read-360',
    titleVi: 'Đọc dữ liệu quét Laser 360° từ RPLIDAR A1M8',
    category: 'lidar',
    categoryLabelVi: 'RPLIDAR 360°',
    cs2nUnit: 'CS2N Unit 5 · RPLIDAR SLAM',
    difficultyVi: 'Cơ bản',
    summaryVi:
      'Thu thập khoảng cách ở 4 hướng chính (Trước, Trái, Phải, Sau) và tìm khoảng cách tới chướng ngại vật gần nhất.',
    hardwareUsed: ['RPLIDAR A1M8 360°', 'Jetson Nano USB-TTL'],
    sandboxNotesVi: 'Đọc khoảng cách tia laser trực tiếp từ các vật cản đặt trong sân tập 3D.',
    code: `from jetbot import Robot
import rplidar
import time

robot = Robot()
lidar = rplidar.RPLidar('/dev/ttyUSB0')

print("Đang quét không gian 360° bằng RPLIDAR A1M8...")

front = lidar.front_distance()
left = lidar.get_distance(90)
right = lidar.get_distance(270)
back = lidar.get_distance(180)
nearest = lidar.min_distance()

print(f"Phía trước (0°):   {front:.2f} m")
print(f"Bên trái   (90°):  {left:.2f} m")
print(f"Bên phải   (270°): {right:.2f} m")
print(f"Phía sau   (180°): {back:.2f} m")
print(f"Vật cản gần nhất:  {nearest:.2f} m")

if front < 2.5:
    print("Cảnh báo: Có vật cản phía trước -> Lùi nhẹ để giữ an toàn")
    robot.backward(0.35)
    time.sleep(0.6)
    robot.stop()
else:
    print("Đường phía trước thông thoáng -> Tiến lên 0.8 giây")
    robot.forward(0.45)
    time.sleep(0.8)
    robot.stop()`
  },
  {
    id: 'camera-csi-capture',
    titleVi: 'Đọc khung hình & phân tích độ sáng Camera CSI IMX219',
    category: 'camera',
    categoryLabelVi: 'Camera CSI',
    cs2nUnit: 'CS2N Unit 3 · Computer Vision',
    difficultyVi: 'Trung bình',
    summaryVi:
      'Kết nối cảm biến Sony IMX219 góc rộng 160° qua cổng MIPI CSI-2, đọc khung hình RGB và kiểm tra vật thể phía trước.',
    hardwareUsed: ['Camera CSI IMX219 8MP', 'Jetson Nano GPU Maxwell'],
    sandboxNotesVi: 'Đọc thông số khung hình giả lập theo hướng nhìn thực tế của JetBot trong sân tập 3D.',
    code: `from jetbot import Robot, Camera
import time

robot = Robot()
camera = Camera.instance(width=224, height=224)

print("Khởi tạo luồng GStreamer MIPI CSI-2 (224x224)...")

for frame_idx in range(3):
    frame = camera.read()
    print(f"Khung #{frame_idx + 1}: {frame['width']}x{frame['height']} | Độ sáng={frame['brightness']:.1f} | Vật thể={frame['detected']}")
    robot.right(0.35)
    time.sleep(0.45)

robot.stop()
print("Đã hoàn tất quét góc nhìn bằng Camera CSI!")`
  },
  {
    id: 'cs2n-telemetry-handler',
    titleVi: 'Xử lý gói tin điều khiển & Telemetry Trạm CS2N',
    category: 'cs2n',
    categoryLabelVi: 'Trạm CS2N',
    cs2nUnit: 'CS2N Unit 4 · Wireless Telemetry',
    difficultyVi: 'Trung bình',
    summaryVi:
      'Lắng nghe chuỗi lệnh JSON từ trạm điều khiển CS2N qua WiFi băng tần kép, thực thi lệnh di chuyển và gửi báo cáo trạng thái.',
    hardwareUsed: ['2 Anten WiFi Dual-Band', 'Jetson Nano', 'Màn hình OLED'],
    sandboxNotesVi: 'Mô phỏng nhận danh sách 3 gói tin điều khiển từ trạm CS2N và gửi gói phản hồi vị trí.',
    code: `from jetbot import Robot
import cs2n
import time

robot = Robot()
station = cs2n.StationClient("CS2N-LAB-10A")

commands = station.receive_batch()
print(f"Nhận được {len(commands)} lệnh từ trạm CS2N:")

for cmd in commands:
    action = cmd["action"]
    speed = cmd["speed"]
    duration = cmd["duration"]
    print(f"-> Thực thi lệnh [{action}] tốc độ={speed} trong {duration}s")

    if action == "FORWARD":
        robot.forward(speed)
    elif action == "TURN_LEFT":
        robot.left(speed)
    elif action == "TURN_RIGHT":
        robot.right(speed)
    else:
        robot.stop()

    time.sleep(duration)
    robot.stop()
    station.send_telemetry(robot.position(), robot.battery())

print("Đã phản hồi đầy đủ Telemetry về trạm CS2N.")`
  },
  {
    id: 'autonomy-lidar-avoid',
    titleVi: 'Tự hành né chướng ngại vật thời gian thực bằng RPLIDAR',
    category: 'autonomy',
    categoryLabelVi: 'Tự hành & Né vật cản',
    cs2nUnit: 'CS2N Unit 5 · Obstacle Avoidance',
    difficultyVi: 'Nâng cao',
    summaryVi:
      'Vòng lặp tự hành kiểm tra khoảng cách RPLIDAR liên tục: khi phát hiện vật cản gần hơn 2.6m sẽ so sánh bên trái/phải và chọn hướng rẽ rộng hơn.',
    hardwareUsed: ['RPLIDAR A1M8 360°', 'Jetson Nano', 'Động cơ vi sai'],
    sandboxNotesVi: 'JetBot tự lái 12 bước liên tiếp trong sân tập và chủ động tránh các cột vật cản.',
    code: `from jetbot import Robot
import rplidar
import time

robot = Robot()
lidar = rplidar.RPLidar('/dev/ttyUSB0')

print("Kích hoạt chế độ tự hành tránh vật cản RPLIDAR...")

for step in range(12):
    front = lidar.front_distance()
    left = lidar.get_distance(75)
    right = lidar.get_distance(285)

    if front < 2.6:
        if left >= right:
            print(f"[Bước {step + 1}] Vật cản {front:.2f}m -> Rẽ trái (Trái={left:.1f}m)")
            robot.left(0.50)
        else:
            print(f"[Bước {step + 1}] Vật cản {front:.2f}m -> Rẽ phải (Phải={right:.1f}m)")
            robot.right(0.50)
        time.sleep(0.45)
    else:
        print(f"[Bước {step + 1}] Thông thoáng ({front:.2f}m) -> Tiến thẳng")
        robot.forward(0.58)
        time.sleep(0.45)

robot.stop()
print("Đã hoàn tất chu trình tự hành an toàn!")`
  }
];

export interface NotebookCellModel {
  id: string;
  cellType: 'code' | 'markdown';
  titleVi?: string;
  source: string;
  executionCount: number | null;
  status: 'idle' | 'running' | 'done' | 'error';
  outputs: {
    kind: 'stdout' | 'telemetry' | 'error';
    text: string;
  }[];
  durationMs?: number;
}

export function createDefaultSandboxNotebookCells(): NotebookCellModel[] {
  return [
    {
      id: 'cell-intro',
      cellType: 'markdown',
      source:
        'JetBot Python Live Sandbox — Khung code kiểm tra cú pháp & kiểu dữ liệu nghiêm ngặt: CODE ĐÚNG MỚI CHẠY, CODE LỖI SẼ BÁO LỖI CHI TIẾT VÀ DỪNG ROBOT NGAY LẬP TỨC. Tốc độ chuẩn tại PWM 0.50: đi thẳng 2.0 m/s, xoay 120°/s (1.0s = 120°, 0.75s = 90°).',
      executionCount: null,
      status: 'idle',
      outputs: []
    },
    {
      id: 'cell-1',
      cellType: 'code',
      titleVi: 'Mẫu 1: Chạy Hình Tam Giác Đều (3 cạnh 3.0m · Góc quay 120°)',
      source: JETBOT_CODE_SAMPLES[0].code,
      executionCount: null,
      status: 'idle',
      outputs: []
    },
    {
      id: 'cell-2',
      cellType: 'code',
      titleVi: 'Mẫu 2: Chạy Hình Vuông (4 cạnh 3.0m · Góc quay 90°)',
      source: JETBOT_CODE_SAMPLES[1].code,
      executionCount: null,
      status: 'idle',
      outputs: []
    },
    {
      id: 'cell-3',
      cellType: 'code',
      titleVi: 'Mẫu 3: Chạy Hình Chữ Nhật (Cạnh dài 3.4m × Cạnh ngắn 2.0m · Góc 90°)',
      source: JETBOT_CODE_SAMPLES[2].code,
      executionCount: null,
      status: 'idle',
      outputs: []
    }
  ];
}
