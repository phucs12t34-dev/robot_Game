/**
 * Pure simulation logic for NVIDIA JetBot Nano 3D Studio & Horror Puzzle Mode.
 * Zero DOM / WebGL dependencies — fully testable via node:test.
 */

export type PartId =
  | 'chassis'
  | 'jetson_nano'
  | 'rplidar'
  | 'camera_csi'
  | 'drive_motors'
  | 'caster_wheels'
  | 'expansion_power'
  | 'wifi_antennas';

export interface PartRealPhoto {
  url: string;
  captionVi: string;
}

export interface JetBotPartSpec {
  id: PartId;
  code: string;
  nameVi: string;
  nameEn: string;
  category: 'compute' | 'sensor' | 'actuator' | 'power' | 'chassis' | 'comms';
  cs2nModule: string;
  summaryVi: string;
  functionBulletsVi: string[];
  specs: { label: string; value: string }[];
  realPhotos: PartRealPhoto[];
  explodeOffset: [number, number, number];
  cameraTarget: [number, number, number];
  cameraPosition: [number, number, number];
}

export const JETBOT_PARTS: JetBotPartSpec[] = [
  {
    id: 'jetson_nano',
    code: 'MOD-01',
    nameVi: 'Bo Mạch Chủ NVIDIA Jetson Nano (4GB) & Tản Nhiệt',
    nameEn: 'NVIDIA Jetson Nano Developer Kit + PWM Heatsink',
    category: 'compute',
    cs2nModule: 'CS2N Unit 1: Getting Started & Embedded AI Compute',
    summaryVi:
      'Bộ não xử lý trung tâm của JetBot chạy hệ điều hành Linux Ubuntu (JetPack SDK) và ROS. Thực thi các mạng nơ-ron tích chập (CNN) thời gian thực để nhận diện vật cản, bám làn đường và xử lý bản đồ SLAM.',
    functionBulletsVi: [
      'Xử lý luồng ảnh từ Camera CSI bằng GPU 128 nhân NVIDIA Maxwell (472 GFLOPS).',
      'Giao tiếp I2C với mạch mở rộng để băm xung PWM điều khiển tốc độ 2 động cơ DC.',
      'Đọc dữ liệu quét laser 360° từ RPLIDAR qua cổng USB 3.0 để lập bản đồ SLAM.',
      'Tản nhiệt nhôm đen cỡ lớn kèm quạt PWM 5V giữ nhiệt độ lõi luôn ổn định dưới 55°C.'
    ],
    specs: [
      { label: 'GPU', value: '128-core NVIDIA Maxwell™ (472 GFLOPS)' },
      { label: 'CPU', value: 'Quad-core ARM® Cortex®-A57 MPCore 1.43 GHz' },
      { label: 'RAM', value: '4GB 64-bit LPDDR4 (25.6 GB/s)' },
      { label: 'Cổng kết nối', value: '4x USB 3.0, Gigabit Ethernet, HDMI, DisplayPort, 40-pin GPIO, CSI-2' }
    ],
    realPhotos: [
      {
        url: '/assets/aistudio/1793002792605_4300942544876249387_g1809629514897665670_c75a0da2ea79eb39ea5ffafa5783d569_91cc8d7c.jpg',
        captionVi: 'Cận cảnh cụm cổng HDMI/DP, 4x USB 3.0, LAN RJ45, cầu nối USB Waveshare (WS) và tản nhiệt + quạt PWM trên Jetson Nano'
      },
      {
        url: '/assets/aistudio/1793002792625_4300942544876249387_g1809629514897665670_009b07da839bda0713e6edf19a5b7f8c_f27926f2.jpg',
        captionVi: 'Góc nhìn từ trên xuống: Bo mạch Jetson Nano, khe SO-DIMM 260-pin, hàng chân 40-pin GPIO (J41) và dây cáp tín hiệu'
      },
      {
        url: '/assets/aistudio/1793002792538_4300942544876249387_g1809629514897665670_f231b354968564a46aeb63ed023d0d5a_cea5cb11.jpg',
        captionVi: 'Tổng thể mặt trước-trên Jetson Nano gắn giữa tháp RPLIDAR và mâm nhôm xanh lá'
      }
    ],
    explodeOffset: [0, 0.72, 0],
    cameraTarget: [0, 0.62, 0],
    cameraPosition: [1.38, 1.22, 1.42]
  },
  {
    id: 'rplidar',
    code: 'MOD-02',
    nameVi: 'Cảm Biến Quét Laser 360° Slamtec RPLIDAR A1M8',
    nameEn: 'Slamtec RPLIDAR A1M8 360° 2D Laser Scanner',
    category: 'sensor',
    cs2nModule: 'CS2N Unit 5: SLAM, Obstacle Detection & Autonomous Mapping',
    summaryVi:
      'Tháp radar quang học gắn ở tầng cao nhất của JetBot, quay 360° liên tục nhờ mô-tơ truyền động dây đai để bắn các tia laser hồng ngoại đo khoảng cách tới mọi vật cản xung quanh.',
    functionBulletsVi: [
      'Quét xoay 360° dạng radar: tia laser chỉ lóe lên khi đầu quét đi qua và lưu vị trí vật cản trong 1.35 giây.',
      'Cung cấp dữ liệu khoảng cách chính xác tới từng milimet cho thuật toán tránh vật cản và SLAM.',
      'Hoạt động hoàn hảo cả trong bóng tối tuyệt đối khi đèn pha bị hỏng (nền tảng sống còn ở chế độ Hardcore & Mê Cung).'
    ],
    specs: [
      { label: 'Góc quét', value: '360° toàn cảnh (Rotating Laser Radar Sweep)' },
      { label: 'Bán kính đo', value: '0.15m – 14.0m (Tần số quét 5.5Hz – 10Hz)' },
      { label: 'Tốc độ lấy mẫu', value: '8.000 điểm/giây (Laser Triangulation)' },
      { label: 'Truyền động', value: 'Động cơ DC không chổi than ngoài + dây curoa cao su' }
    ],
    realPhotos: [
      {
        url: '/assets/aistudio/1793003033710_4300942544876249387_g1809629514897665670_1efa83dedee0293d0e82c7db8ca51861_479a6e45.jpg',
        captionVi: 'Mặt trên tháp quay SLAMTEC RPLIDAR A1M8 với logo dập nổi, 3 hốc vít, mô-tơ truyền động dây đai và cáp USB'
      },
      {
        url: '/assets/aistudio/1793003033722_4300942544876249387_g1809629514897665670_aa53ef2dd8de55a7ac37995e9ec045c5_a3592de3.jpg',
        captionVi: 'Cận cảnh mắt thần Laser hồng ngoại + thấu kính thu CMOS, mô-tơ bước vỏ bạc và dây đai cao su'
      },
      {
        url: '/assets/aistudio/1793003033743_4300942544876249387_g1809629514897665670_4248f8241d2ccca5e94ab45f46469a98_4b3670dd.jpg',
        captionVi: 'Mặt dưới cụm RPLIDAR A1M8: Bo mạch điều khiển màu xanh lá, tem mã QR A1M8 và giắc cắm 7-pin'
      },
      {
        url: '/assets/aistudio/1793003033733_4300942544876249387_g1809629514897665670_0c3b15fb694ef1e8dc6240c012b6a106_fff82927.jpg',
        captionVi: 'Góc nhìn ngang 2 tầng tấm đỡ đen và 4 trụ chống rung giữ cụm RPLIDAR'
      }
    ],
    explodeOffset: [0, 1.38, 0],
    cameraTarget: [0, 1.08, 0],
    cameraPosition: [1.28, 1.52, 1.28]
  },
  {
    id: 'camera_csi',
    code: 'MOD-03',
    nameVi: 'Camera Góc Rộng IMX219 8MP & Cáp Dẹt CSI',
    nameEn: 'Sony IMX219 8MP 160° Wide-Angle CSI Camera',
    category: 'sensor',
    cs2nModule: 'CS2N Unit 3 & 4: Basic IO, Computer Vision & Road Following',
    summaryVi:
      'Thị giác máy tính phía mũi xe với ống kính mắt cá góc siêu rộng 160°, kết nối trực tiếp vào khe MIPI CSI-2 của Jetson Nano bằng cáp dẹt AWM 20706 độ trễ cực thấp.',
    functionBulletsVi: [
      'Thu nhận hình ảnh 1080p@30fps hoặc 720p@60fps phục vụ điều khiển từ xa (Teleoperation).',
      'Đầu vào trực tiếp cho mạng AI ResNet-18 phân loại vùng trống / vật cản và bám vạch đường.',
      'Giá đỡ nhôm xanh lá cho phép tinh chỉnh góc nghiêng (Pitch) bằng 2 ốc vặn bên hông.'
    ],
    specs: [
      { label: 'Cảm biến', value: 'Sony IMX219 8 Megapixels' },
      { label: 'Góc nhìn (FOV)', value: '160° Wide-Angle Fisheye Lens' },
      { label: 'Chuẩn cáp', value: 'MIPI CSI-2 15-pin Ribbon (AWM 20706 105C 60V)' },
      { label: 'Giá đỡ', value: 'Cổ nhôm Anodized xanh lá điều chỉnh góc gật gù' }
    ],
    realPhotos: [
      {
        url: '/assets/aistudio/1793002792581_4300942544876249387_g1809629514897665670_f544d93116ec5afb642d3214cde2998b_47af7c69.jpg',
        captionVi: 'Chính diện Camera CSI IMX219-160: Thấu kính mắt cá 160°, bo mạch 25x24mm, cáp dẹt AWM 20706 và cổ đỡ nhôm xanh lá'
      },
      {
        url: '/assets/aistudio/1793003033661_4300942544876249387_g1809629514897665670_f0be18432d2f737bf5705514b1c9c209_5295bbc6.jpg',
        captionVi: 'Góc nhìn ngang cụm giá đỡ Camera CSI và núm ốc đồng vặn chỉnh góc nghiêng'
      }
    ],
    explodeOffset: [0, 0.15, 0.95],
    cameraTarget: [0, 0.54, 0.65],
    cameraPosition: [0.88, 0.72, 1.68]
  },
  {
    id: 'drive_motors',
    code: 'MOD-04',
    nameVi: 'Cặp Động Cơ DC Giảm Tốc & Bánh Xe Địa Hình Mâm Xanh',
    nameEn: 'Dual DC Geared Motors + Blue-Rimmed Off-Road Wheels',
    category: 'actuator',
    cs2nModule: 'CS2N Unit 2: Basic Navigation & Differential Drive Kinematics',
    summaryVi:
      'Hệ thống truyền động vi sai (Differential Drive) gồm 2 động cơ DC hộp số kim loại gắn độc lập hai bên trái/phải kết hợp bánh cao su gai địa hình mâm nhôm xanh dương.',
    functionBulletsVi: [
      'Đi thẳng / Lùi: Khi 2 bánh Trái (vL) và Phải (vR) quay cùng chiều, cùng tốc độ PWM.',
      'Rẽ cong mượt: Khi cả 2 bánh cùng tiến nhưng có sự chênh lệch tốc độ (vL ≠ vR).',
      'Xoay tại chỗ 360° (Pivot Turn): Khi 1 bánh quay tiến và bánh kia quay lùi ngược chiều (vL = -vR).',
      'Tích hợp Encoder Hall từ tính đuôi động cơ để đo vận tốc góc thực tế (Odometry).'
    ],
    specs: [
      { label: 'Cấu hình', value: 'Truyền động vi sai 2 bánh độc lập (Differential Drive)' },
      { label: 'Động cơ', value: 'DC 12V JGA25-370 kèm hộp số kim loại & Hall Encoder' },
      { label: 'Bánh xe', value: 'Đường kính 65mm, mâm nhôm Anodized xanh dương, lốp gai cao su' },
      { label: 'Điều khiển', value: 'Mạch cầu H kép TB6612FNG (Xung PWM -1.0 đến +1.0)' }
    ],
    realPhotos: [
      {
        url: '/assets/aistudio/1793002792671_4300942544876249387_g1809629514897665670_7f5f6a439452b9bf57948eb0e463bead_5e84d54c.jpg',
        captionVi: 'Mặt dưới gầm: Cặp động cơ giảm tốc JGA25-370, gá nhôm xanh lá, khớp nối trục đồng lục giác và mạch Hall Encoder kèm giắc JST 6-pin'
      },
      {
        url: '/assets/aistudio/1793002792648_4300942544876249387_g1809629514897665670_3b68ada3bdac7eb941a0eec95c2f7b37_4160995a.jpg',
        captionVi: 'Cận cảnh vân gai lốp cao su chữ S đan xen và mâm nhôm Anodized 10 chấu màu xanh dương'
      }
    ],
    explodeOffset: [0, -0.45, 0],
    cameraTarget: [0, 0.14, 0],
    cameraPosition: [1.65, 0.42, 1.25]
  },
  {
    id: 'chassis',
    code: 'MOD-05',
    nameVi: 'Mâm Khung Gầm Nhôm Anodized Xanh Lá Tròn & Trụ Đồng',
    nameEn: 'Green Anodized Aluminum Circular Chassis & Brass Standoffs',
    category: 'chassis',
    cs2nModule: 'CS2N Unit 1: Mechanical Structure & Center of Gravity',
    summaryVi:
      'Đĩa khung gầm hợp kim nhôm CNC nguyên khối mạ Anodized màu xanh lá cây đặc trưng của NVIDIA, thiết kế dạng đĩa tròn đối xứng giúp robot xoay tại chỗ trong không gian hẹp mà không bị vướng góc.',
    functionBulletsVi: [
      'Cắt khuyết 2 hốc bên hông đặt vừa vặn 2 bánh xe chủ động ngay trên trục trọng tâm.',
      'Hệ thống trụ đồng lục giác M3 phân tầng vững chắc giữa mâm đáy, mạch mở rộng, Jetson Nano và LIDAR.',
      'Chống va đập cơ học, tản nhiệt thụ động và giữ trọng tâm thấp giúp xe không bị lật khi phanh gấp.'
    ],
    specs: [
      { label: 'Vật liệu', value: 'Hợp kim nhôm CNC 6061 dày 3mm mạ Anodized xanh lá' },
      { label: 'Hình dáng', value: 'Đĩa tròn đường kính 170mm khoét hốc bánh xe đối xứng' },
      { label: 'Liên kết tầng', value: 'Trụ đồng lục giác M3 (Brass Standoffs) chịu lực' }
    ],
    realPhotos: [
      {
        url: '/assets/aistudio/1793002792682_4300942544876249387_g1809629514897665670_736b3d6ab0368c00759f4b7a4ba23963_f5138da6.jpg',
        captionVi: 'Mặt dưới đĩa nhôm CNC Anodized xanh lá tròn với 2 rãnh luồn cáp động cơ và hốc bánh xe đối xứng'
      },
      {
        url: '/assets/aistudio/1793003033661_4300942544876249387_g1809629514897665670_f0be18432d2f737bf5705514b1c9c209_5295bbc6.jpg',
        captionVi: 'Góc nhìn ngang hệ khung gầm đĩa nhôm xanh lá và các trụ đồng lục giác M3 nâng đỡ các tầng mạch'
      }
    ],
    explodeOffset: [0, -0.15, 0],
    cameraTarget: [0, 0.22, 0],
    cameraPosition: [1.55, 0.78, 1.55]
  },
  {
    id: 'caster_wheels',
    code: 'MOD-06',
    nameVi: 'Cặp Bánh Đa Hướng Xoay 360° (Trước & Sau)',
    nameEn: 'Front & Rear 360° Swivel Steel Caster Wheels',
    category: 'chassis',
    cs2nModule: 'CS2N Unit 2: Four-Point Stability & Zero-Radius Turning',
    summaryVi:
      'Hai bánh xe tự lựa xoay 360° bằng thép mạ kẽm lắp ở mặt dưới phía mũi và đuôi mâm nhôm, tạo thành hệ điểm tựa hình thoi 4 điểm giúp JetBot cân bằng hoàn hảo.',
    functionBulletsVi: [
      'Đỡ tải trọng đầu và đuôi xe khi robot tăng tốc đột ngột hoặc phanh gấp.',
      'Cổ xoay bi thép 360° tự động đổi hướng theo vector chuyển động của 2 bánh chính.',
      'Giảm thiểu ma sát trượt giúp robot xoay compa tại chỗ mượt mà trên sàn phòng thí nghiệm.'
    ],
    specs: [
      { label: 'Số lượng', value: '02 bánh (1 bánh mũi trước + 1 bánh đuôi sau)' },
      { label: 'Cấu tạo', value: 'Càng thép dập xoay bi 360° + bánh xe nhựa cứng chịu mài mòn' },
      { label: 'Vai trò', value: 'Cân bằng tĩnh và động cho hệ truyền động vi sai 2 bánh' }
    ],
    realPhotos: [
      {
        url: '/assets/aistudio/1793002792671_4300942544876249387_g1809629514897665670_7f5f6a439452b9bf57948eb0e463bead_5e84d54c.jpg',
        captionVi: 'Cặp bánh đa hướng càng thép xoay bi 360° lắp ở mũi trước và đuôi sau dưới mâm nhôm'
      },
      {
        url: '/assets/aistudio/1793003033681_4300942544876249387_g1809629514897665670_db6ce709cc447405c74b8746da6cffa5_4b697d75.jpg',
        captionVi: 'Bánh đa hướng phía đuôi xe nhìn từ mặt sau giúp giữ thăng bằng 4 điểm'
      }
    ],
    explodeOffset: [0, -0.78, 0],
    cameraTarget: [0, 0.08, 0],
    cameraPosition: [1.45, 0.28, 1.45]
  },
  {
    id: 'expansion_power',
    code: 'MOD-07',
    nameVi: 'Bo Mạch Mở Rộng JetBot & Khối Pin Lithium 18650',
    nameEn: 'Waveshare JetBot Expansion Board + 18650 Li-ion Battery Pack',
    category: 'power',
    cs2nModule: 'CS2N Unit 1 & 3: Power Management, I2C Motor Driver & Telemetry',
    summaryVi:
      'Bo mạch tầng giữa tích hợp IC điều khiển động cơ, mạch sạc bảo vệ pin, còi báo Buzzer, công tắc nguồn ON/OFF và khay 3 pin sạc Lithium 18650 dung lượng cao gắn dưới gầm.',
    functionBulletsVi: [
      'Cung cấp nguồn ổn áp 5V-4A liên tục cho Jetson Nano và nguồn 12.6V cho cặp động cơ DC.',
      'Tích hợp chip INA219 giám sát điện áp pin, dòng tiêu thụ và báo động qua còi Buzzer khi yếu pin.',
      'Chuyển đổi lệnh I2C từ Jetson Nano thành xung PWM điều khiển cầu H cho 2 bánh xe.'
    ],
    specs: [
      { label: 'Nguồn Pin', value: '3x Pin sạc Li-ion 18650 (12.6V thu gọn trong hộp đen dưới gầm)' },
      { label: 'IC Giám sát', value: 'INA219 I2C Voltage/Current/Power Monitor' },
      { label: 'Tiện ích trên mạch', value: 'Công tắc gạt ON/OFF, cổng sạc 12.6V, Còi Buzzer, Màn OLED 0.91"' }
    ],
    realPhotos: [
      {
        url: '/assets/aistudio/1793002792638_4300942544876249387_g1809629514897665670_d0576df099c9cae7c51919a744a316d0_196b6259.jpg',
        captionVi: 'Bo mạch mở rộng Waveshare JetBot: Công tắc ON/OFF, nút BOOT/RESET, cổng sạc 12.6V, còi Buzzer và màn OLED'
      },
      {
        url: '/assets/aistudio/1793002792659_4300942544876249387_g1809629514897665670_3dd444a5d04d3c340680c6e30519fd15_2f35be72.jpg',
        captionVi: 'Cận cảnh khay hộp pin 3 cell 18650 màu đen gắn dưới gầm bo mạch mở rộng và giắc cắm JST trắng'
      }
    ],
    explodeOffset: [0, 0.32, 0],
    cameraTarget: [0, 0.42, 0],
    cameraPosition: [1.48, 0.65, -1.38]
  },
  {
    id: 'wifi_antennas',
    code: 'MOD-08',
    nameVi: 'Cặp Ăng-ten WiFi Băng Tần Kép 2.4GHz / 5GHz',
    nameEn: 'Dual-Band RP-SMA High-Gain WiFi Antennas (2x2 MIMO)',
    category: 'comms',
    cs2nModule: 'CS2N Unit 1 & 3: Wireless JupyterLab & ROS Teleoperation',
    summaryVi:
      'Hai cần ăng-ten sóng vô tuyến độ lợi cao gắn đối xứng ở hai góc đuôi mâm nhôm, kết nối với card mạng Intel AC8265 dưới gầm Jetson Nano để truyền video và nhận lệnh điều khiển không dây.',
    functionBulletsVi: [
      'Duy trì kết nối WiFi băng tần 5GHz tốc độ cao để lập trình trực tiếp qua JupyterLab trên trình duyệt.',
      'Truyền luồng hình ảnh Camera CSI và bản đồ LIDAR về máy trạm với độ trễ dưới 30ms.',
      'Khớp xoay 90° linh hoạt giúp định hướng sóng tối ưu.'
    ],
    specs: [
      { label: 'Băng tần', value: 'Dual-Band 2.4GHz / 5GHz (Chuẩn 802.11ac 2x2 MIMO + Bluetooth 4.2)' },
      { label: 'Độ lợi thu phát', value: '2x 3dBi Omni-directional RP-SMA Antennas' },
      { label: 'Giao thức hỗ trợ', value: 'SSH, JupyterLab Web UI, ROS Master/Node TCPROS' }
    ],
    realPhotos: [
      {
        url: '/assets/aistudio/1793003033681_4300942544876249387_g1809629514897665670_db6ce709cc447405c74b8746da6cffa5_4b697d75.jpg',
        captionVi: 'Cặp ăng-ten WiFi RP-SMA gắn đối xứng phía đuôi mâm nhôm kèm dây cáp đồng trục luồn dưới gầm'
      },
      {
        url: '/assets/aistudio/1793003033698_4300942544876249387_g1809629514897665670_9c4df7318a63b4f78747836665948281_2748e38b.jpg',
        captionVi: 'Góc nhìn 3/4 phía sau cặp ăng-ten WiFi băng tần kép và toàn bộ tháp robot JetBot'
      }
    ],
    explodeOffset: [0, 0.45, -0.65],
    cameraTarget: [0, 0.58, -0.45],
    cameraPosition: [-1.48, 1.05, -1.48]
  }
];

export interface CS2NFunctionModule {
  id: 'teleop' | 'avoidance' | 'path_follow' | 'slam_lidar';
  code: string;
  titleVi: string;
  cs2nBadge: string;
  descriptionVi: string;
  activeParts: PartId[];
  codeSnippet: string;
}

export const CS2N_MODULES: CS2NFunctionModule[] = [
  {
    id: 'teleop',
    code: 'FUNC-01',
    titleVi: 'Điều Khiển Vi Sai & Chuyển Động Cơ Bản (Basic Navigation)',
    cs2nBadge: 'CS2N Unit 2: Basic Movement',
    descriptionVi:
      'Điều khiển độc lập vận tốc PWM của bánh Trái (vL) và bánh Phải (vR). Khi vL = vR robot tiến/lùi thẳng; khi vL = -vR robot xoay compa tại chỗ quanh tâm trục bánh xe.',
    activeParts: ['drive_motors', 'caster_wheels', 'expansion_power', 'chassis'],
    codeSnippet: `from jetbot import Robot
import time

robot = Robot()
# Tiến thẳng với 60% công suất PWM
robot.set_motors(0.6, 0.6)
time.sleep(1.5)
# Xoay tại chỗ sang trái (Pivot Turn)
robot.set_motors(-0.5, 0.5)
time.sleep(0.8)
robot.stop()`
  },
  {
    id: 'avoidance',
    code: 'FUNC-02',
    titleVi: 'Tránh Vật Cản Thông Minh Bằng AI & LIDAR (Collision Avoidance)',
    cs2nBadge: 'CS2N Unit 4: Obstacle Avoidance',
    descriptionVi:
      'Kết hợp mạng nơ-ron ResNet-18 phân tích hình ảnh từ Camera CSI 160° và dữ liệu khoảng cách từ RPLIDAR 360°. Khi phát hiện chướng ngại vật phía trước < 0.8m, robot tự động giảm tốc và bẻ lái sang hướng thoáng.',
    activeParts: ['camera_csi', 'rplidar', 'jetson_nano', 'drive_motors'],
    codeSnippet: `import torch
from jetbot import Robot, Camera

# Mô hình AI phân loại đường thoáng vs vật cản
prob_blocked = collision_model(camera_frame)
if prob_blocked > 0.5 or lidar_front_dist < 0.85:
    robot.left(0.45)  # Tự động xoay né vật cản
else:
    robot.forward(0.55)`
  },
  {
    id: 'path_follow',
    code: 'FUNC-03',
    titleVi: 'Tự Hành Bám Làn Đường & Quỹ Đạo (Road / Path Following)',
    cs2nBadge: 'CS2N Unit 4: Path Following',
    descriptionVi:
      'Camera CSI nhìn xuống mặt đường, mạng AI dự đoán tọa độ tâm quỹ đạo (x, y) phía trước và bộ điều khiển PID liên tục tinh chỉnh độ lệch vận tốc giữa 2 bánh để robot bám sát vạch dẫn đường.',
    activeParts: ['camera_csi', 'jetson_nano', 'drive_motors', 'expansion_power'],
    codeSnippet: `angle = np.arctan2(target_x, target_y)
pid = angle * KP + (angle - last_angle) * KD
steering = np.clip(pid, -0.4, 0.4)
robot.left_motor.value = max(min(SPEED + steering, 1.0), 0.0)
robot.right_motor.value = max(min(SPEED - steering, 1.0), 0.0)`
  },
  {
    id: 'slam_lidar',
    code: 'FUNC-04',
    titleVi: 'Quét Tia Laser 360° RPLIDAR & Lập Bản Đồ SLAM',
    cs2nBadge: 'CS2N Unit 5: RPLIDAR SLAM',
    descriptionVi:
      'Cảm biến RPLIDAR A1M8 bắn các tia laser xoay 360° thu thập đám mây điểm khoảng cách xung quanh robot. Jetson Nano kết hợp dữ liệu Encoder bánh xe và tia laser để dựng bản đồ mặt bằng thời gian thực.',
    activeParts: ['rplidar', 'jetson_nano', 'wifi_antennas'],
    codeSnippet: `def scan_callback(scan_msg):
    # Đọc 360 góc quét tia laser từ RPLIDAR A1M8
    min_dist = min(scan_msg.ranges)
    occupancy_grid.update(robot_pose, scan_msg.ranges)
    publish_ros_map(occupancy_grid)`
  }
];

export interface DiffDriveState {
  x: number;
  z: number;
  heading: number;
  leftPwm: number;
  rightPwm: number;
  linearSpeed: number;
  angularSpeed: number;
  leftWheelAngle: number;
  rightWheelAngle: number;
  distanceTraveled: number;
  batteryPct: number;
}

export interface ObstacleBox {
  id: string;
  x: number;
  z: number;
  radius: number;
  label?: string;
  labelVi?: string;
}

export const WHEEL_BASE = 0.72;
export const MAX_LINEAR_SPEED = 4.6; // Normal Shift max linear speed (m/s)

/**
 * Computes differential drive step with wall and circular obstacle collision response.
 */
export function stepDifferentialDrive(
  state: DiffDriveState,
  targetLeftPwm: number,
  targetRightPwm: number,
  dt: number,
  arenaHalfExtent: number = 9.2,
  obstacles: ObstacleBox[] = [],
  flashlightOn: boolean = false,
  speedMultiplier: number = 1.0
): DiffDriveState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  const leftPwm = Math.max(-1, Math.min(1, targetLeftPwm));
  const rightPwm = Math.max(-1, Math.min(1, targetRightPwm));

  const effectiveScale = state.batteryPct <= 0 ? 0 : speedMultiplier;
  const vL = leftPwm * MAX_LINEAR_SPEED * effectiveScale;
  const vR = rightPwm * MAX_LINEAR_SPEED * effectiveScale;

  const linearSpeed = (vL + vR) * 0.5;
  const angularSpeed = (vR - vL) / WHEEL_BASE;

  const nextHeading = state.heading + angularSpeed * clampedDt;
  const midHeading = state.heading + angularSpeed * clampedDt * 0.5;

  let nextX = state.x + Math.sin(midHeading) * linearSpeed * clampedDt;
  let nextZ = state.z + Math.cos(midHeading) * linearSpeed * clampedDt;

  // Arena boundary clamp
  nextX = Math.max(-arenaHalfExtent, Math.min(arenaHalfExtent, nextX));
  nextZ = Math.max(-arenaHalfExtent, Math.min(arenaHalfExtent, nextZ));

  // Obstacle push-out (robot radius ~ 0.55)
  const robotRadius = 0.55;
  for (const obs of obstacles) {
    const dx = nextX - obs.x;
    const dz = nextZ - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = robotRadius + obs.radius;
    if (dist < minDist && dist > 0.0001) {
      const push = (minDist - dist) / dist;
      nextX += dx * push;
      nextZ += dz * push;
    } else if (dist <= 0.0001) {
      nextX += minDist;
    }
  }

  const movedDist = Math.hypot(nextX - state.x, nextZ - state.z);
  const wheelRadius = 0.24;
  const leftWheelAngle = state.leftWheelAngle + (vL * clampedDt) / wheelRadius;
  const rightWheelAngle = state.rightWheelAngle + (vR * clampedDt) / wheelRadius;

  // Battery consumption
  const motorLoad = (Math.abs(leftPwm) + Math.abs(rightPwm)) * 0.2;
  const lightLoad = flashlightOn ? 0.3 : 0.04;
  const batteryPct = Math.max(0, state.batteryPct - (motorLoad + lightLoad) * clampedDt);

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
    distanceTraveled: state.distanceTraveled + movedDist,
    batteryPct
  };
}

/**
 * Converts keyboard inputs (W/S/A/D + Boost + Stealth) into differential drive Left/Right PWM values.
 */
export function computeTeleopPwm(input: {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  boost?: boolean;
  stealth?: boolean;
}): { leftPwm: number; rightPwm: number } {
  const speedScale = input.stealth ? 0.45 : input.boost ? 1.0 : 0.78;
  let throttle = 0;
  if (input.forward) throttle += 1;
  if (input.backward) throttle -= 1;

  let turn = 0;
  if (input.left) turn += 1;
  if (input.right) turn -= 1;

  if (throttle === 0 && turn !== 0) {
    const pivot = 0.65 * speedScale;
    return {
      leftPwm: -turn * pivot,
      rightPwm: turn * pivot
    };
  }

  const left = Math.max(-1, Math.min(1, (throttle - turn * 0.52) * speedScale));
  const right = Math.max(-1, Math.min(1, (throttle + turn * 0.52) * speedScale));
  return { leftPwm: left, rightPwm: right };
}

// ============================================================================
// 360° RPLIDAR RAYCAST SCANNER MATH (FOR 3D LASER BEAMS & SLAM POINT CLOUD)
// ============================================================================

export type LidarHitType = 'none' | 'wall' | 'obstacle' | 'trap' | 'terminal' | 'enemy' | 'item' | 'alcove';

export interface LidarRaySample {
  angleWorld: number;
  angleLocal: number;
  distance: number;
  hitX: number;
  hitZ: number;
  hitType: LidarHitType;
  age: number; // Seconds since the rotating RPLIDAR head swept across this ray
  hitSubKind?: EnemyArchetype | TrapKind | 'heal' | 'boost';
  entityId?: string;
  entityX?: number;
  entityZ?: number;
  entityRadius?: number;
  threatLabelVi?: string;
}

export const LIDAR_RAY_LIFETIME = 0.55; // Reduced surface trace persistence so LIDAR traces fade quickly (0.55s)
export const LIDAR_HAZARD_LIFETIME = 1.15; // Monsters & traps lock briefly (1.15s) without lingering too long
export const LIDAR_SWEEP_OMEGA = 3.2; // Radians per second (~1.96s per full 360° rotation)

export interface LidarLockedEnemyEcho {
  id: string;
  x: number;
  z: number;
  distance: number;
  localAngle: number;
  archetype: EnemyArchetype;
  labelVi: string;
  alpha: number;
  isChasing: boolean;
}

export interface LidarLockedTrapEcho {
  id: string;
  x: number;
  z: number;
  distance: number;
  localAngle: number;
  kind: TrapKind;
  labelVi: string;
  alpha: number;
  radius: number;
}

export interface LidarThreatSummary {
  detectedEnemies: LidarLockedEnemyEcho[];
  detectedTraps: LidarLockedTrapEcho[];
  nearestHazardDistance: number | null;
  nearestHazardLabelVi: string | null;
  dangerLevel: 'safe' | 'caution' | 'critical';
}

function getEnemyLidarLabelVi(archetype: EnemyArchetype): string {
  switch (archetype) {
    case 'king':
      return 'VUA KING';
    case 'speed_demon':
      return 'QUÁI TỐC ĐỘ';
    case 'emp_drone':
      return 'DRONE EMP';
    case 'crawler':
      return 'QUÁI BÒ';
    default:
      return 'QUÁI RÌNH';
  }
}

function getTrapLidarLabelVi(kind: TrapKind): string {
  switch (kind) {
    case 'explosive_red':
      return 'BẪY NỔ ĐỎ';
    case 'stun_yellow':
      return 'BẪY CHOÁNG';
    default:
      return 'BẪY EMP';
  }
}

/**
 * Casts a single laser ray from (botX, botZ) along world angle `angleWorld`
 * and returns the closest intersection distance, coordinates, hit type, and hazard metadata.
 */
export function castSingleLidarRay(
  botX: number,
  botZ: number,
  angleLocal: number,
  angleWorld: number,
  maxRange: number,
  arenaHalfExtent: number,
  obstacles: ObstacleBox[],
  traps: HorrorTrap[] = [],
  terminals: SecurityTerminal[] = [],
  enemies: HorrorEnemy[] = [],
  items: MazePowerupItem[] = []
): LidarRaySample {
  const dx = Math.sin(angleWorld);
  const dz = Math.cos(angleWorld);

  const intersectCircle = (cx: number, cz: number, r: number): number | null => {
    const fx = cx - botX;
    const fz = cz - botZ;
    const proj = fx * dx + fz * dz;
    if (proj < 0) return null;
    const perpSq = fx * fx + fz * fz - proj * proj;
    const rSq = r * r;
    if (perpSq > rSq) return null;
    const thc = Math.sqrt(rSq - perpSq);
    const t0 = proj - thc;
    const t1 = proj + thc;
    if (t0 > 0.1) return t0;
    if (t1 > 0.1) return t1;
    return null;
  };

  let bestDist = maxRange;
  let bestType: LidarHitType = 'none';
  let hitSubKind: LidarRaySample['hitSubKind'] = undefined;
  let entityId: string | undefined = undefined;
  let entityX: number | undefined = undefined;
  let entityZ: number | undefined = undefined;
  let entityRadius: number | undefined = undefined;
  let threatLabelVi: string | undefined = undefined;

  // 1. Arena outer wall intersection
  if (Math.abs(dx) > 1e-5) {
    const tx = ((dx > 0 ? arenaHalfExtent : -arenaHalfExtent) - botX) / dx;
    if (tx > 0.1 && tx < bestDist) {
      bestDist = tx;
      bestType = 'wall';
      threatLabelVi = 'TƯỜNG BAO';
    }
  }
  if (Math.abs(dz) > 1e-5) {
    const tz = ((dz > 0 ? arenaHalfExtent : -arenaHalfExtent) - botZ) / dz;
    if (tz > 0.1 && tz < bestDist) {
      bestDist = tz;
      bestType = 'wall';
      threatLabelVi = 'TƯỜNG BAO';
    }
  }

  // 2. Obstacles / Pillars / Maze Walls
  for (const obs of obstacles) {
    const d = intersectCircle(obs.x, obs.z, obs.radius);
    if (d !== null && d < bestDist) {
      bestDist = d;
      bestType = 'obstacle';
      hitSubKind = undefined;
      entityId = obs.id;
      entityX = obs.x;
      entityZ = obs.z;
      entityRadius = obs.radius;
      threatLabelVi = obs.label || 'VẬT CẢN';
    }
  }

  // 3. Security Terminals
  for (const term of terminals) {
    const d = intersectCircle(term.x, term.z, 0.72);
    if (d !== null && d < bestDist) {
      bestDist = d;
      bestType = 'terminal';
      hitSubKind = undefined;
      entityId = term.id;
      entityX = term.x;
      entityZ = term.z;
      entityRadius = 0.72;
      threatLabelVi = term.code;
    }
  }

  // 4. Floor Traps (EMP / Explosive Red / Stun Yellow) — generous laser cross-section for crisp hazard detection
  for (const trap of traps) {
    if (!trap.triggered) {
      const detectR = trap.radius + 0.15;
      const d = intersectCircle(trap.x, trap.z, detectR);
      if (d !== null && d < bestDist) {
        bestDist = d;
        bestType = 'trap';
        hitSubKind = trap.kind;
        entityId = trap.id;
        entityX = trap.x;
        entityZ = trap.z;
        entityRadius = trap.radius;
        threatLabelVi = getTrapLidarLabelVi(trap.kind);
      }
    }
  }

  // 5. Power-up Shards (Heal & Boost in Maze Mode)
  for (const item of items) {
    if (!item.collected) {
      const d = intersectCircle(item.x, item.z, item.radius + 0.1);
      if (d !== null && d < bestDist) {
        bestDist = d;
        bestType = 'item';
        hitSubKind = item.kind;
        entityId = item.id;
        entityX = item.x;
        entityZ = item.z;
        entityRadius = item.radius;
        threatLabelVi = item.kind === 'heal' ? 'MẢNH HỒI MÁU' : 'MẢNH TĂNG TỐC';
      }
    }
  }

  // 6. Horror Enemies — high-priority laser cross-section so monsters register crisply on LIDAR
  for (const en of enemies) {
    const r = en.archetype === 'king' ? 1.05 : 0.72;
    const d = intersectCircle(en.x, en.z, r);
    if (d !== null && d < bestDist) {
      bestDist = d;
      bestType = 'enemy';
      hitSubKind = en.archetype;
      entityId = en.id;
      entityX = en.x;
      entityZ = en.z;
      entityRadius = r;
      threatLabelVi = getEnemyLidarLabelVi(en.archetype);
    }
  }

  return {
    angleWorld,
    angleLocal,
    distance: bestDist,
    hitX: botX + dx * bestDist,
    hitZ: botZ + dz * bestDist,
    hitType: bestType,
    age: 0,
    hitSubKind,
    entityId,
    entityX,
    entityZ,
    entityRadius,
    threatLabelVi
  };
}

/**
 * Pure helper that extracts deduplicated, active LIDAR hazard locks (monsters & traps)
 * from the current ray buffer and active Sonar Burst state, returning sorted threat telemetry.
 */
export function computeLidarHazardLocks(
  botX: number,
  botZ: number,
  botHeading: number,
  rays: LidarRaySample[],
  enemies: HorrorEnemy[],
  traps: HorrorTrap[],
  lidarPulseActiveTimer: number = 0
): LidarThreatSummary {
  const enemyBestAge = new Map<string, number>();
  const trapBestAge = new Map<string, number>();

  for (const r of rays) {
    if (r.hitType === 'enemy' && r.entityId && r.age < LIDAR_HAZARD_LIFETIME) {
      const prev = enemyBestAge.get(r.entityId);
      if (prev === undefined || r.age < prev) {
        enemyBestAge.set(r.entityId, r.age);
      }
    } else if (r.hitType === 'trap' && r.entityId && r.age < LIDAR_HAZARD_LIFETIME) {
      const prev = trapBestAge.get(r.entityId);
      if (prev === undefined || r.age < prev) {
        trapBestAge.set(r.entityId, r.age);
      }
    }
  }

  const detectedEnemies: LidarLockedEnemyEcho[] = [];
  for (const en of enemies) {
    const rayAge = enemyBestAge.get(en.id);
    const isPulseRevealed = lidarPulseActiveTimer > 0;
    const isAlertRevealed = en.alertTimer > 0;
    if (rayAge !== undefined || isPulseRevealed || isAlertRevealed) {
      const effectiveAge = isPulseRevealed ? 0 : rayAge !== undefined ? rayAge : 0.35;
      const alpha = Math.max(0.25, Math.min(1, Math.pow(1 - effectiveAge / LIDAR_HAZARD_LIFETIME, 0.85)));
      const dx = en.x - botX;
      const dz = en.z - botZ;
      const distance = Math.hypot(dx, dz);
      const localAngle = Math.atan2(dx, dz) - botHeading;
      detectedEnemies.push({
        id: en.id,
        x: en.x,
        z: en.z,
        distance,
        localAngle,
        archetype: en.archetype,
        labelVi: getEnemyLidarLabelVi(en.archetype),
        alpha,
        isChasing: en.state === 'chase' || en.state === 'telegraph' || en.alertTimer > 0
      });
    }
  }

  const detectedTraps: LidarLockedTrapEcho[] = [];
  for (const trap of traps) {
    if (trap.triggered) continue;
    const rayAge = trapBestAge.get(trap.id);
    const isPulseRevealed = lidarPulseActiveTimer > 0;
    if (rayAge !== undefined || isPulseRevealed) {
      const effectiveAge = isPulseRevealed ? 0 : rayAge!;
      const alpha = Math.max(0.25, Math.min(1, Math.pow(1 - effectiveAge / LIDAR_HAZARD_LIFETIME, 0.85)));
      const dx = trap.x - botX;
      const dz = trap.z - botZ;
      const distance = Math.hypot(dx, dz);
      const localAngle = Math.atan2(dx, dz) - botHeading;
      detectedTraps.push({
        id: trap.id,
        x: trap.x,
        z: trap.z,
        distance,
        localAngle,
        kind: trap.kind,
        labelVi: getTrapLidarLabelVi(trap.kind),
        alpha,
        radius: trap.radius
      });
    }
  }

  detectedEnemies.sort((a, b) => a.distance - b.distance);
  detectedTraps.sort((a, b) => a.distance - b.distance);

  let nearestHazardDistance: number | null = null;
  let nearestHazardLabelVi: string | null = null;

  if (detectedEnemies.length > 0) {
    nearestHazardDistance = detectedEnemies[0].distance;
    nearestHazardLabelVi = `${detectedEnemies[0].labelVi} (${detectedEnemies[0].distance.toFixed(1)}m)`;
  }
  if (detectedTraps.length > 0) {
    if (nearestHazardDistance === null || detectedTraps[0].distance < nearestHazardDistance) {
      nearestHazardDistance = detectedTraps[0].distance;
      nearestHazardLabelVi = `${detectedTraps[0].labelVi} (${detectedTraps[0].distance.toFixed(1)}m)`;
    }
  }

  let dangerLevel: 'safe' | 'caution' | 'critical' = 'safe';
  if (nearestHazardDistance !== null) {
    if (nearestHazardDistance <= 4.8) {
      dangerLevel = 'critical';
    } else if (nearestHazardDistance <= 9.8) {
      dangerLevel = 'caution';
    }
  }

  return {
    detectedEnemies,
    detectedTraps,
    nearestHazardDistance,
    nearestHazardLabelVi,
    dangerLevel
  };
}

/**
 * Computes analytical ray-circle and ray-boundary intersections for N rays around the JetBot.
 */
export function computeLidarScanRays(
  botX: number,
  botZ: number,
  botHeading: number,
  numRays: number,
  maxRange: number,
  arenaHalfExtent: number,
  obstacles: ObstacleBox[],
  traps: HorrorTrap[] = [],
  terminals: SecurityTerminal[] = [],
  enemies: HorrorEnemy[] = [],
  items: MazePowerupItem[] = []
): LidarRaySample[] {
  const samples: LidarRaySample[] = [];
  for (let i = 0; i < numRays; i++) {
    const angleLocal = (i / numRays) * Math.PI * 2;
    const angleWorld = botHeading + angleLocal;
    samples.push(
      castSingleLidarRay(
        botX,
        botZ,
        angleLocal,
        angleWorld,
        maxRange,
        arenaHalfExtent,
        obstacles,
        traps,
        terminals,
        enemies,
        items
      )
    );
  }
  return samples;
}

// ============================================================================
// HORROR & MAZE GAME MODES ("NIGHTFALL LAB & LABYRINTH ESCAPE") PURE LOGIC
// ============================================================================

export type HorrorDifficulty = 'normal' | 'hardcore' | 'maze';
export type EnemyArchetype = 'stalker' | 'crawler' | 'emp_drone' | 'speed_demon' | 'king';
export type TrapKind = 'emp' | 'explosive_red' | 'stun_yellow';

export const HORROR_ARENA_HALF_EXTENT = 24.0; // Huge 48m x 48m map
export const TERMINAL_SAFE_RADIUS = 3.4; // Safe barrier radius around each terminal
export const MONSTER_MAX_CAMP_SECONDS = 3.5; // Anti-camp timer before monster wanders away
export const HARDCORE_VISUAL_RADIUS = 4.2; // Ultra-short visual radius in Hardcore mode

export interface HorrorEnemy {
  id: string;
  nameVi: string;
  archetype: EnemyArchetype;
  x: number;
  z: number;
  heading: number;
  speed: number;
  visionRange: number; // Each monster archetype has a distinct sight distance!
  attackDamage: number; // 15 for speed_demon, 50 for king, etc.
  state: 'patrol' | 'telegraph' | 'chase' | 'stunned' | 'redirect';
  telegraphTimer: number;
  stunTimer: number;
  campTimer: number;
  redirectTimer: number;
  alertTimer: number; // > 0 when alerted by [SPACE] radar ping, [SHIFT] sprint, or Speed Demon broadcast!
  alertedTargetPos: [number, number] | null;
  patrolWaypoints: [number, number][];
  currentWaypointIdx: number;
}

export interface SecurityTerminal {
  id: string;
  code: string;
  nameVi: string;
  x: number;
  z: number;
  safeRadius: number;
  hacked: boolean;
  hackProgress: number;
  puzzleQuestionVi: string;
  puzzleHintVi: string;
  options: string[];
  correctIndex: number;
}

export interface HorrorTrap {
  id: string;
  kind: TrapKind;
  nameVi: string;
  x: number;
  z: number;
  radius: number;
  triggered: boolean;
  cooldown: number;
}

export interface StealthAlcove {
  id: string;
  nameVi: string;
  x: number;
  z: number;
  radius: number;
}

export interface MazePowerupItem {
  id: string;
  kind: 'heal' | 'boost';
  nameVi: string;
  x: number;
  z: number;
  radius: number;
  collected: boolean;
}

export type DamageSourceKind =
  | 'none'
  | 'trap_emp'
  | 'trap_explosive'
  | 'trap_stun'
  | 'monster_king'
  | 'monster_speed_demon'
  | 'monster_other'
  | 'terminal_shock';

export interface ScreenShakeSample {
  active: boolean;
  decayEnvelope: number; // 0..1 non-linear trauma decay envelope
  hudOffsetX: number; // px horizontal jolt for 2D HUD & viewport wrapper
  hudOffsetY: number; // px vertical jolt for 2D HUD & viewport wrapper
  hudRotateDeg: number; // deg roll jolt for 2D viewport wrapper
  chromaticShiftPx: number; // px RGB split / glitch aberration shift
  camOffsetX: number; // 3D camera world X jitter (meters)
  camOffsetY: number; // 3D camera world Y jitter (meters)
  camOffsetZ: number; // 3D camera world Z jitter (meters)
  camRollRad: number; // 3D camera roll angle (radians)
  vignetteOpacity: number; // 0..0.92 impact flash & edge vignette opacity
}

export interface HorrorGameState {
  difficulty: HorrorDifficulty;
  status: 'playing' | 'won' | 'lost';
  worldRestored: boolean; // True once all 3 terminals are lit: monsters vanish, trees/flowers/houses bloom!
  failReasonVi: string | null;
  bot: DiffDriveState;
  hullIntegrity: number;
  flashlightOn: boolean;
  flashlightBroken: boolean; // True in Hardcore mode
  inSafeZoneTerminalId: string | null;
  inAlcoveId: string | null; // Non-null when hiding inside a straight-corridor Stealth Alcove in Maze mode
  botStunTimer: number; // > 0 when immobilized for 2s by a Yellow Stun Trap (bẫy choáng màu vàng)
  superBoostTimer: number; // > 0 (up to 5s) when a Boost Shard is collected, making [SHIFT] ultra-fast!
  isSpeedDemonChasing: boolean; // True when Speed Demon is actively chasing (triggers darkening horror vignette)
  screenShakeTimer: number; // Remaining seconds of visceral screen-shake trauma (> 0 when taking damage)
  screenShakeDuration: number; // Initial duration of the active screen-shake trauma
  screenShakeIntensity: number; // Peak normalized trauma intensity (0..1)
  lastDamageSource: DamageSourceKind; // Source of the most recent monster/trap/terminal hit
  damageHitCount: number; // Monotonically increasing counter of damage hits taken
  lidarPingCooldown: number;
  lidarPulseActiveTimer: number;
  noiseLevel: number;
  terminals: SecurityTerminal[];
  traps: HorrorTrap[];
  alcoves: StealthAlcove[];
  items: MazePowerupItem[];
  activeTerminalId: string | null;
  extractionUnlocked: boolean;
  extractionPoint: { x: number; z: number; radius: number };
  enemies: HorrorEnemy[];
  elapsedSeconds: number;
  warningMessageVi: string | null;
}

/**
 * Pure multi-frequency damped harmonic oscillator that computes synchronized 3D camera
 * and 2D HUD screen-shake offsets, roll angles, chromatic aberration shift, and vignette opacity.
 */
export function computeScreenShakeOffsets(
  timer: number,
  duration: number,
  intensity: number,
  elapsedSeconds: number
): ScreenShakeSample {
  if (timer <= 0 || duration <= 0 || intensity <= 0) {
    return {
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
  }

  const normalizedRemaining = Math.min(1, Math.max(0, timer / Math.max(0.05, duration)));
  const clampedIntensity = Math.min(1, Math.max(0, intensity));
  // Non-linear trauma envelope: sharp initial impact punch followed by rapid mechanical decay
  const decayEnvelope = Math.pow(normalizedRemaining, 1.45) * clampedIntensity;

  // Prime-ratio high-frequency oscillators for chaotic, visceral mechanical chassis trauma
  const t = elapsedSeconds;
  const waveX =
    Math.sin(t * 53.0) * 0.52 +
    Math.cos(t * 89.0 + 0.7) * 0.33 +
    Math.sin(t * 137.0 + 1.9) * 0.15;
  const waveY =
    Math.cos(t * 61.0 + 0.4) * 0.5 +
    Math.sin(t * 97.0 + 1.3) * 0.35 +
    Math.cos(t * 149.0 + 2.5) * 0.15;
  const waveZ =
    Math.sin(t * 47.0 + 1.1) * 0.55 +
    Math.cos(t * 83.0 + 2.2) * 0.45;
  const waveRoll =
    Math.sin(t * 43.0 + 0.3) * 0.65 +
    Math.cos(t * 79.0 + 1.7) * 0.35;

  return {
    active: true,
    decayEnvelope,
    hudOffsetX: Number((waveX * 22.0 * decayEnvelope).toFixed(2)),
    hudOffsetY: Number((waveY * 18.0 * decayEnvelope).toFixed(2)),
    hudRotateDeg: Number((waveRoll * 2.4 * decayEnvelope).toFixed(3)),
    chromaticShiftPx: Number((10.5 * decayEnvelope).toFixed(2)),
    camOffsetX: Number((waveX * 0.42 * decayEnvelope).toFixed(4)),
    camOffsetY: Number((waveY * 0.34 * decayEnvelope).toFixed(4)),
    camOffsetZ: Number((waveZ * 0.38 * decayEnvelope).toFixed(4)),
    camRollRad: Number((waveRoll * 0.065 * decayEnvelope).toFixed(4)),
    vignetteOpacity: Number(Math.min(0.92, decayEnvelope * 0.95).toFixed(3))
  };
}

/**
 * Triggers a deterministic damage & screen-shake trauma event on the JetBot state
 * (used for both test verification and simulated hazard impacts).
 */
export function triggerDamageTrauma(
  state: HorrorGameState,
  source: DamageSourceKind = 'trap_explosive',
  customDamageHp?: number
): HorrorGameState {
  if (state.worldRestored || state.status !== 'playing') return state;

  let duration = 0.8;
  let intensity = 0.82;
  let defaultDamage = 15;
  let warningVi = 'CẢNH BÁO VA CHẠM MẠNH: Khung gầm JetBot chịu chấn động cơ học!';

  if (source === 'monster_king') {
    duration = 1.1;
    intensity = 1.0;
    defaultDamage = 50;
    warningVi = 'BỊ VUA KING ĐẬP TRÚNG (-50 HP)! Khung gầm JetBot rung chấn & móp méo nghiêm trọng!';
  } else if (source === 'trap_explosive') {
    duration = 0.95;
    intensity = 0.95;
    defaultDamage = 28;
    warningVi = 'NỔ TUNG BỞI BẪY NỔ ĐỎ (-28 HP)! Sóng xung kích làm rung lắc dữ dội Camera CSI!';
  } else if (source === 'monster_speed_demon') {
    duration = 0.85;
    intensity = 0.88;
    defaultDamage = 15;
    warningVi = 'BỊ QUÁI TỐC ĐỘ VỒ TRÚNG (-15 HP)! Rung chấn khẩn cấp & báo động toàn bản đồ!';
  } else if (source === 'trap_emp') {
    duration = 0.75;
    intensity = 0.78;
    defaultDamage = 15;
    warningVi = 'DÍNH BẪY XUNG TỪ EMP! Nhiễu loạn điện từ làm giật khung hình & sụt nguồn Pin!';
  } else if (source === 'trap_stun') {
    duration = 0.65;
    intensity = 0.65;
    defaultDamage = 5;
    warningVi = 'DÍNH BẪY CHOÁNG VÀNG! Khóa cứng bánh xe vi sai trong 2 giây!';
  } else if (source === 'terminal_shock') {
    duration = 0.65;
    intensity = 0.68;
    defaultDamage = 12;
    warningVi = 'XUNG ĐIỆN PHẢN HỒI TỪ TRẠM BẢO MẬT (-12 HP)!';
  }

  const dmg = customDamageHp !== undefined ? customDamageHp : defaultDamage;
  const nextHull = Math.max(0, state.hullIntegrity - dmg);
  const nextStatus = nextHull <= 0 ? 'lost' : state.status;

  return {
    ...state,
    status: nextStatus,
    failReasonVi:
      nextStatus === 'lost'
        ? 'Bo mạch NVIDIA Jetson Nano và khung gầm đã bị phá hủy hoàn toàn (0% HP).'
        : state.failReasonVi,
    hullIntegrity: nextHull,
    botStunTimer: source === 'trap_stun' ? Math.max(state.botStunTimer, 2.0) : state.botStunTimer,
    screenShakeTimer: duration,
    screenShakeDuration: duration,
    screenShakeIntensity: intensity,
    lastDamageSource: source,
    damageHitCount: state.damageHitCount + 1,
    warningMessageVi: warningVi
  };
}

export const HORROR_OBSTACLES: ObstacleBox[] = [
  { id: 'pil-1', x: -7.5, z: 9.0, radius: 1.15, label: 'Cột Chắn B1' },
  { id: 'pil-2', x: 7.5, z: 9.0, radius: 1.15, label: 'Cột Chắn B2' },
  { id: 'pil-3', x: -8.0, z: -6.5, radius: 1.15, label: 'Cột Chắn B3' },
  { id: 'pil-4', x: 8.0, z: -6.5, radius: 1.15, label: 'Cột Chắn B4' },
  { id: 'pil-5', x: 0.0, z: 2.0, radius: 1.4, label: 'Lõi Phản Ứng Giữa' },
  { id: 'pil-6', x: -16.0, z: -2.5, radius: 1.25, label: 'Cột Khu Tây' },
  { id: 'pil-7', x: 16.0, z: -3.5, radius: 1.25, label: 'Cột Khu Đông' },
  { id: 'pil-8', x: -6.0, z: -16.5, radius: 1.15, label: 'Cột Hành Lang Bắc' },
  { id: 'pil-9', x: 7.5, z: -15.5, radius: 1.15, label: 'Cột Trạm Biến Áp' },
  { id: 'pil-10', x: -12.5, z: 16.5, radius: 1.1, label: 'Khoang Máy Nam Tây' },
  { id: 'pil-11', x: 12.5, z: 16.5, radius: 1.1, label: 'Khoang Máy Nam Đông' }
];

/**
 * Generates straight maze corridor walls for Maze Mode (`difficulty === 'maze'`),
 * creating long straight North-South and East-West hallways with hiding alcoves along them.
 */
function buildMazeObstacles(): ObstacleBox[] {
  const walls: ObstacleBox[] = [];
  let idx = 1;
  const addWallLine = (x1: number, z1: number, x2: number, z2: number, step: number = 1.9, radius: number = 1.05) => {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const count = Math.max(1, Math.round(dist / step));
    for (let i = 0; i <= count; i++) {
      const t = count === 0 ? 0 : i / count;
      walls.push({
        id: `maze-w-${idx++}`,
        x: Number((x1 + (x2 - x1) * t).toFixed(2)),
        z: Number((z1 + (z2 - z1) * t).toFixed(2)),
        radius,
        label: 'Tường Mê Cung'
      });
    }
  };

  // Straight North-South Corridor Dividers (leaving cross-corridor gaps at z = 18, z = 4, z = -9, z = -20)
  // West Corridor Wall (x = -11)
  addWallLine(-11, 15.5, -11, 7.0);
  addWallLine(-11, 0.5, -11, -6.5);
  addWallLine(-11, -11.5, -11, -15.5);

  // Center-West Corridor Wall (x = -3.5)
  addWallLine(-3.5, 16.0, -3.5, 6.5);
  addWallLine(-3.5, 1.0, -3.5, -6.5);
  addWallLine(-3.5, -12.0, -3.5, -19.0);

  // Center-East Corridor Wall (x = 4.5)
  addWallLine(4.5, 16.0, 4.5, 6.5);
  addWallLine(4.5, 1.0, 4.5, -6.5);
  addWallLine(4.5, -12.0, 4.5, -19.0);

  // East Corridor Wall (x = 12.5)
  addWallLine(12.5, 15.5, 12.5, 8.5);
  addWallLine(12.5, 2.0, 12.5, -6.5);
  addWallLine(12.5, -11.5, 12.5, -16.5);

  // Straight East-West Horizontal Barrier Segments
  addWallLine(-21.5, 1.5, -14.5, 1.5);
  addWallLine(15.5, -2.5, 21.5, -2.5);
  addWallLine(-9.0, -16.0, -5.5, -16.0);
  addWallLine(7.0, -15.0, 10.5, -15.0);

  return walls;
}

export const MAZE_OBSTACLES: ObstacleBox[] = buildMazeObstacles();

/**
 * Hiding Alcoves (`Hốc Trốn`) placed alongside the straight corridors in Maze Mode.
 * Entering an alcove hides the JetBot from pursuing monsters (including the Speed Demon!).
 */
export const MAZE_ALCOVES: StealthAlcove[] = [
  { id: 'alcove-1', nameVi: 'Hốc Trốn Hành Lang Nam #1', x: -2.0, z: 12.0, radius: 1.55 },
  { id: 'alcove-2', nameVi: 'Hốc Trốn Hành Lang Đông #2', x: 6.0, z: 11.5, radius: 1.55 },
  { id: 'alcove-3', nameVi: 'Hốc Trốn Trung Tâm Tây #3', x: -9.5, z: -2.5, radius: 1.55 },
  { id: 'alcove-4', nameVi: 'Hốc Trốn Lõi Giữa #4', x: 3.0, z: -2.5, radius: 1.55 },
  { id: 'alcove-5', nameVi: 'Hốc Trốn Khu Đông #5', x: 11.0, z: -2.0, radius: 1.55 },
  { id: 'alcove-6', nameVi: 'Hốc Trốn Hành Lang Bắc #6', x: -2.0, z: -15.0, radius: 1.55 },
  { id: 'alcove-7', nameVi: 'Hốc Trốn Cực Tây #7', x: -20.5, z: -5.0, radius: 1.55 },
  { id: 'alcove-8', nameVi: 'Hốc Trốn Cực Đông #8', x: 20.5, z: -10.0, radius: 1.55 }
];

export function getObstaclesForDifficulty(difficulty: HorrorDifficulty, worldRestored: boolean = false): ObstacleBox[] {
  if (worldRestored) return []; // Clear dark pillars/walls when world transforms into blooming Sanctuary!
  return difficulty === 'maze' ? MAZE_OBSTACLES : HORROR_OBSTACLES;
}

export function createInitialHorrorState(difficulty: HorrorDifficulty = 'normal'): HorrorGameState {
  const isHardcore = difficulty === 'hardcore';
  const isMaze = difficulty === 'maze';
  const speedMul = isHardcore ? 1.32 : 1.0;

  const terminals: SecurityTerminal[] = [
    {
      id: 'term-alpha',
      code: 'TRẠM ALPHA-01',
      nameVi: 'Trạm Nguồn Vi Sai Khu Tây Nam',
      x: -17.5,
      z: 10.5,
      safeRadius: TERMINAL_SAFE_RADIUS,
      hacked: false,
      hackProgress: 0,
      puzzleQuestionVi:
        'MÃ KHÓA ĐỘNG HỌC: Để JetBot xoay compa tại chỗ 360° (Pivot Turn) sang phải trong hành lang hẹp mà không tiến lên, xung PWM của 2 bánh Trái (vL) và Phải (vR) phải đặt như thế nào?',
      puzzleHintVi: 'Gợi ý CS2N Unit 2: Hai bánh phải quay ngược chiều nhau với cùng độ lớn vận tốc.',
      options: [
        'vL = +0.65 PWM | vR = -0.65 PWM (Hai bánh ngược chiều)',
        'vL = +0.65 PWM | vR = +0.65 PWM (Hai bánh cùng tiến)',
        'vL = 0.00 PWM | vR = -0.65 PWM (Khóa cứng bánh trái)',
        'vL = -0.65 PWM | vR = -0.65 PWM (Hai bánh cùng lùi)'
      ],
      correctIndex: 0
    },
    {
      id: 'term-beta',
      code: 'TRẠM BETA-02',
      nameVi: 'Trạm Quang Học Laser Khu Đông',
      x: 18.0,
      z: 6.5,
      safeRadius: TERMINAL_SAFE_RADIUS,
      hacked: false,
      hackProgress: 0,
      puzzleQuestionVi:
        'MÃ KHÓA CẢM BIẾN: Trong bóng tối hoàn toàn khi đèn pha bị hỏng, bộ phận nào trên đỉnh JetBot vẫn bắn tia quét được khoảng cách 360° tới quái vật và bẫy nhờ tia hồng ngoại?',
      puzzleHintVi: 'Gợi ý CS2N Unit 5: Tháp quay 360° bằng dây đai ở tầng trên cùng.',
      options: [
        'Camera góc rộng IMX219 8MP (Cáp dẹt CSI)',
        'Cảm biến quét Laser 360° Slamtec RPLIDAR A1M8',
        'Cặp bánh đa hướng mắt trâu (Caster Wheels)',
        'Quạt tản nhiệt PWM 5V trên Jetson Nano'
      ],
      correctIndex: 1
    },
    {
      id: 'term-omega',
      code: 'TRẠM OMEGA-03',
      nameVi: 'Lõi Máy Chủ AI Khu Tây Bắc Sâu',
      x: -16.0,
      z: -17.0,
      safeRadius: TERMINAL_SAFE_RADIUS,
      hacked: false,
      hackProgress: 0,
      puzzleQuestionVi:
        'MÃ KHÓA VI XỬ LÝ: Bo mạch chủ NVIDIA Jetson Nano sử dụng chuẩn giao tiếp nào để truyền hình ảnh trực tiếp từ Camera góc rộng IMX219 với độ trễ cực thấp?',
      puzzleHintVi: 'Gợi ý CS2N Unit 3: Dây cáp dẹt màu trắng/xanh AWM 20706 cắm phía trước quạt.',
      options: [
        'Cổng âm thanh Analog 3.5mm Audio Jack',
        'Khe cắm cáp dẹt MIPI CSI-2 (Camera Serial Interface)',
        'Cổng xuất màn hình HDMI 2.0 phía sau',
        'Giắc nguồn DC Barrel 5.5x2.1mm'
      ],
      correctIndex: 1
    }
  ];

  // Traps: In Maze Mode, 2 distinct trap types: Explosive Red ('explosive_red') & Yellow Stun ('stun_yellow', 2s immobilize)!
  const mazeTraps: HorrorTrap[] = [
    { id: 'm-trap-1', kind: 'explosive_red', nameVi: 'Bẫy Nổ Đỏ #1', x: -7.2, z: 14.0, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'm-trap-2', kind: 'stun_yellow', nameVi: 'Bẫy Choáng Vàng #1 (Khóa 2s)', x: 0.5, z: 8.5, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'm-trap-3', kind: 'explosive_red', nameVi: 'Bẫy Nổ Đỏ #2', x: 8.5, z: 14.0, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'm-trap-4', kind: 'stun_yellow', nameVi: 'Bẫy Choáng Vàng #2 (Khóa 2s)', x: -7.2, z: 2.5, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'm-trap-5', kind: 'explosive_red', nameVi: 'Bẫy Nổ Đỏ #3', x: 8.5, z: -2.0, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'm-trap-6', kind: 'stun_yellow', nameVi: 'Bẫy Choáng Vàng #3 (Khóa 2s)', x: -7.2, z: -10.0, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'm-trap-7', kind: 'explosive_red', nameVi: 'Bẫy Nổ Đỏ #4', x: 0.5, z: -11.0, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'm-trap-8', kind: 'stun_yellow', nameVi: 'Bẫy Choáng Vàng #4 (Khóa 2s)', x: 16.0, z: -9.0, radius: 1.15, triggered: false, cooldown: 0 }
  ];

  const baseTraps: HorrorTrap[] = [
    { id: 'trap-1', kind: 'emp', nameVi: 'Bẫy Xung Từ EMP #1', x: -10.5, z: 12.5, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'trap-2', kind: 'emp', nameVi: 'Bẫy Xung Từ EMP #2', x: 10.5, z: 11.0, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'trap-3', kind: 'emp', nameVi: 'Bẫy Xung Từ EMP #3', x: -11.0, z: -10.5, radius: 1.15, triggered: false, cooldown: 0 },
    { id: 'trap-4', kind: 'emp', nameVi: 'Bẫy Xung Từ EMP #4', x: 4.5, z: -11.5, radius: 1.15, triggered: false, cooldown: 0 }
  ];

  const hardcoreExtraTraps: HorrorTrap[] = [
    { id: 'trap-5', kind: 'explosive_red', nameVi: 'Bẫy Nổ Đỏ #5', x: -4.5, z: 6.5, radius: 1.2, triggered: false, cooldown: 0 },
    { id: 'trap-6', kind: 'stun_yellow', nameVi: 'Bẫy Choáng Vàng #6', x: 12.5, z: -1.5, radius: 1.2, triggered: false, cooldown: 0 },
    { id: 'trap-7', kind: 'explosive_red', nameVi: 'Bẫy Nổ Đỏ #7', x: -14.5, z: -7.5, radius: 1.2, triggered: false, cooldown: 0 },
    { id: 'trap-8', kind: 'stun_yellow', nameVi: 'Bẫy Choáng Vàng #8', x: 9.5, z: -18.0, radius: 1.2, triggered: false, cooldown: 0 }
  ];

  // Scattered Power-Up Shards in Maze Mode: Heal Shards (+25 HP) & Boost Shards (5s Super Shift)
  const mazeItems: MazePowerupItem[] = isMaze
    ? [
        { id: 'heal-1', kind: 'heal', nameVi: 'Mảnh Hồi Phục (+25 HP)', x: -7.2, z: 18.0, radius: 0.85, collected: false },
        { id: 'heal-2', kind: 'heal', nameVi: 'Mảnh Hồi Phục (+25 HP)', x: 8.5, z: 5.0, radius: 0.85, collected: false },
        { id: 'heal-3', kind: 'heal', nameVi: 'Mảnh Hồi Phục (+25 HP)', x: -16.5, z: -6.0, radius: 0.85, collected: false },
        { id: 'heal-4', kind: 'heal', nameVi: 'Mảnh Hồi Phục (+25 HP)', x: 0.5, z: -18.5, radius: 0.85, collected: false },
        { id: 'heal-5', kind: 'heal', nameVi: 'Mảnh Hồi Phục (+25 HP)', x: 16.5, z: 15.5, radius: 0.85, collected: false },
        { id: 'boost-1', kind: 'boost', nameVi: 'Mảnh Siêu Tốc Shift (5 Giây)', x: 0.5, z: 14.5, radius: 0.85, collected: false },
        { id: 'boost-2', kind: 'boost', nameVi: 'Mảnh Siêu Tốc Shift (5 Giây)', x: -7.2, z: -4.0, radius: 0.85, collected: false },
        { id: 'boost-3', kind: 'boost', nameVi: 'Mảnh Siêu Tốc Shift (5 Giây)', x: 8.5, z: -14.5, radius: 0.85, collected: false },
        { id: 'boost-4', kind: 'boost', nameVi: 'Mảnh Siêu Tốc Shift (5 Giây)', x: -16.5, z: 3.5, radius: 0.85, collected: false },
        { id: 'boost-5', kind: 'boost', nameVi: 'Mảnh Siêu Tốc Shift (5 Giây)', x: 16.5, z: -1.0, radius: 0.85, collected: false }
      ]
    : [];

  // Enemies with distinct vision ranges, speeds, and attack damages
  const baseEnemies: HorrorEnemy[] = [
    {
      id: 'stalker-1',
      nameVi: 'Thực Thể Săn Âm (Stalker - Tầm nhìn 8.5m)',
      archetype: 'stalker',
      x: -7.2,
      z: 3.0,
      heading: 0,
      speed: 2.35 * speedMul,
      visionRange: 8.5,
      attackDamage: 24,
      state: 'patrol',
      telegraphTimer: 0,
      stunTimer: 0,
      campTimer: 0,
      redirectTimer: 0,
      alertTimer: 0,
      alertedTargetPos: null,
      patrolWaypoints: [
        [-7.2, 16.0],
        [-7.2, -16.0],
        [-16.0, -10.0],
        [-16.0, 6.0]
      ],
      currentWaypointIdx: 0
    },
    {
      id: 'crawler-1',
      nameVi: 'Ký Sinh Bóng Tối (Crawler - Tầm nhìn 6.0m)',
      archetype: 'crawler',
      x: 8.5,
      z: -1.5,
      heading: 0,
      speed: 2.65 * speedMul,
      visionRange: 6.0,
      attackDamage: 20,
      state: 'patrol',
      telegraphTimer: 0,
      stunTimer: 0,
      campTimer: 0,
      redirectTimer: 0,
      alertTimer: 0,
      alertedTargetPos: null,
      patrolWaypoints: [
        [8.5, 16.0],
        [8.5, -16.0],
        [16.5, -12.0],
        [16.5, 12.0]
      ],
      currentWaypointIdx: 0
    },
    {
      id: 'drone-1',
      nameVi: 'Mắt Thần Canh Gác (EMP Watcher - Tầm nhìn 12.5m)',
      archetype: 'emp_drone',
      x: 0.5,
      z: -13.0,
      heading: 0,
      speed: 2.15 * speedMul,
      visionRange: 12.5,
      attackDamage: 18,
      state: 'patrol',
      telegraphTimer: 0,
      stunTimer: 0,
      campTimer: 0,
      redirectTimer: 0,
      alertTimer: 0,
      alertedTargetPos: null,
      patrolWaypoints: [
        [-15.0, -9.0],
        [15.0, -9.0],
        [15.0, 4.5],
        [-15.0, 4.5]
      ],
      currentWaypointIdx: 0
    }
  ];

  // Special Maze / Hardcore Monsters:
  // 1. Speed Demon (Quái Tốc Độ Siêu Tốc): Faster than normal Shift (5.35 m/s vs 4.6 m/s), 15 HP damage, darkens screen on chase, alerts ALL monsters on hit!
  // 2. KING (Quái Vua Khổng Lồ): Moves very slowly (2.05 m/s = C stealth speed), deals massive 50 HP damage!
  const specialEnemies: HorrorEnemy[] = [
    {
      id: 'speed-demon-1',
      nameVi: 'Quái Tốc Độ Siêu Thanh (Speed Demon - Sát thương 15HP & Báo Động Toàn Bản Đồ)',
      archetype: 'speed_demon',
      x: 0.5,
      z: -4.0,
      heading: 0,
      speed: 5.35, // Faster than normal [SHIFT] speed (4.6 m/s)! Requires Alcove or Boost Shard!
      visionRange: 10.5,
      attackDamage: 15,
      state: 'patrol',
      telegraphTimer: 0,
      stunTimer: 0,
      campTimer: 0,
      redirectTimer: 0,
      alertTimer: 0,
      alertedTargetPos: null,
      patrolWaypoints: [
        [0.5, 15.0],
        [0.5, -18.0],
        [8.5, -18.0],
        [8.5, 15.0]
      ],
      currentWaypointIdx: 0
    },
    {
      id: 'king-boss-1',
      nameVi: 'VUA HỦY DIỆT (THE KING - Chậm cỡ phím [C], Đánh 50 HP!)',
      archetype: 'king',
      x: -7.2,
      z: -9.0,
      heading: 0,
      speed: 2.05, // Very slow (~JetBot [C] stealth speed 2.07 m/s), but hits for 50 HP!
      visionRange: 7.8,
      attackDamage: 50,
      state: 'patrol',
      telegraphTimer: 0,
      stunTimer: 0,
      campTimer: 0,
      redirectTimer: 0,
      alertTimer: 0,
      alertedTargetPos: null,
      patrolWaypoints: [
        [-7.2, -18.0],
        [-7.2, 10.0],
        [0.5, 4.5],
        [-16.0, -9.0]
      ],
      currentWaypointIdx: 0
    }
  ];

  return {
    difficulty,
    status: 'playing',
    worldRestored: false,
    failReasonVi: null,
    bot: {
      x: 0.5,
      z: 20.5, // Spawn near South entrance
      heading: Math.PI, // Facing North (-Z)
      leftPwm: 0,
      rightPwm: 0,
      linearSpeed: 0,
      angularSpeed: 0,
      leftWheelAngle: 0,
      rightWheelAngle: 0,
      distanceTraveled: 0,
      batteryPct: 100
    },
    hullIntegrity: 100,
    flashlightOn: !isHardcore,
    flashlightBroken: isHardcore,
    inSafeZoneTerminalId: null,
    inAlcoveId: null,
    botStunTimer: 0,
    superBoostTimer: 0,
    isSpeedDemonChasing: false,
    screenShakeTimer: 0,
    screenShakeDuration: 0,
    screenShakeIntensity: 0,
    lastDamageSource: 'none',
    damageHitCount: 0,
    lidarPingCooldown: 0,
    lidarPulseActiveTimer: isHardcore || isMaze ? 2.0 : 0,
    noiseLevel: 8,
    terminals,
    traps: isMaze ? mazeTraps : isHardcore ? [...baseTraps, ...hardcoreExtraTraps] : baseTraps,
    alcoves: isMaze ? MAZE_ALCOVES : [],
    items: mazeItems,
    activeTerminalId: null,
    extractionUnlocked: false,
    extractionPoint: { x: 16.5, z: -19.5, radius: 2.2 },
    enemies: isMaze || isHardcore ? [...baseEnemies, ...specialEnemies] : [...baseEnemies, specialEnemies[1]],
    elapsedSeconds: 0,
    warningMessageVi: isMaze
      ? 'CHẾ ĐỘ MÊ CUNG: Nhặt mảnh Heal (+25HP) & Boost (5s), nấp vào Hốc Trốn khi gặp Quái Tốc Độ (15HP) và né Vua King (50HP)!'
      : isHardcore
        ? 'CHẾ ĐỘ HARDCORE: Tầm nhìn cực thấp & Đèn pha hỏng! Hãy tập trung nhìn Radar LIDAR để định vị!'
        : null
  };
}

/**
 * Triggers a 360° wide-area LIDAR burst ping ([SPACE]).
 * Because this wide-area pulse is powerful, it reveals the JetBot's current position to ALL monsters on the map!
 */
export function triggerLidarBurstPing(state: HorrorGameState): HorrorGameState {
  if (state.lidarPingCooldown > 0 || state.worldRestored) return state;

  const pingPos: [number, number] = [state.bot.x, state.bot.z];
  const alertedEnemies: HorrorEnemy[] = state.enemies.map((en) => ({
    ...en,
    alertTimer: 6.5,
    alertedTargetPos: pingPos,
    state: en.state === 'stunned' ? 'stunned' : 'chase',
    redirectTimer: 0
  }));

  return {
    ...state,
    lidarPingCooldown: 3.5,
    lidarPulseActiveTimer: 1.5,
    noiseLevel: 95,
    enemies: alertedEnemies,
    warningMessageVi: 'CẢNH BÁO PHÁT XUNG [SPACE]: Sóng Radar diện rộng đã làm lộ vị trí của bạn cho toàn bộ quái vật!'
  };
}

/**
 * Checks whether a target point (tx, tz) lies inside the JetBot's front spotlight cone.
 */
export function isPointInFlashlightCone(
  botX: number,
  botZ: number,
  botHeading: number,
  targetX: number,
  targetZ: number,
  maxRange: number = 7.5,
  halfAngleRad: number = 0.54
): boolean {
  const dx = targetX - botX;
  const dz = targetZ - botZ;
  const dist = Math.hypot(dx, dz);
  if (dist > maxRange || dist < 0.001) return false;

  const forwardX = Math.sin(botHeading);
  const forwardZ = Math.cos(botHeading);
  const dot = (dx * forwardX + dz * forwardZ) / dist;
  return dot >= Math.cos(halfAngleRad);
}

/**
 * Steps the Horror / Maze Puzzle game simulation forward by dt seconds.
 */
export function stepHorrorGame(
  state: HorrorGameState,
  targetLeftPwm: number,
  targetRightPwm: number,
  dt: number,
  obstacles?: ObstacleBox[],
  isHoldingShiftBoost: boolean = false
): HorrorGameState {
  if (state.status !== 'playing') return state;

  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  const activeObstacles = obstacles ?? getObstaclesForDifficulty(state.difficulty, state.worldRestored);

  // If all 3 terminals are hacked, the world is restored (Sanctuary mode):
  // Player can drive around freely enjoying the sunlit trees, flowers, and houses, or drive to exit / restart!
  if (state.worldRestored) {
    const nextBot = stepDifferentialDrive(
      state.bot,
      targetLeftPwm,
      targetRightPwm,
      clampedDt,
      HORROR_ARENA_HALF_EXTENT,
      activeObstacles,
      false,
      isHoldingShiftBoost ? 1.35 : 1.0
    );
    return {
      ...state,
      bot: {
        ...nextBot,
        batteryPct: 100
      },
      hullIntegrity: 100,
      enemies: [],
      traps: [],
      isSpeedDemonChasing: false,
      botStunTimer: 0,
      screenShakeTimer: 0,
      screenShakeDuration: 0,
      screenShakeIntensity: 0,
      lastDamageSource: 'none',
      elapsedSeconds: state.elapsedSeconds + clampedDt,
      warningMessageVi: 'THẾ GIỚI ĐÃ HỒI SINH! Quái vật đã tan biến — hãy lái JetBot dạo quanh rừng cây, hoa nở & ngôi làng hoặc bấm Chơi Lại!'
    };
  }

  const effectiveFlashlight = state.flashlightBroken ? false : state.flashlightOn;
  const nextStunTimer = Math.max(0, state.botStunTimer - clampedDt);
  const nextSuperBoostTimer = Math.max(0, state.superBoostTimer - clampedDt);
  let screenShakeTimer = Math.max(0, state.screenShakeTimer - clampedDt);
  let screenShakeDuration = screenShakeTimer > 0 ? state.screenShakeDuration : 0;
  let screenShakeIntensity = screenShakeTimer > 0 ? state.screenShakeIntensity : 0;
  let lastDamageSource: DamageSourceKind = screenShakeTimer > 0 ? state.lastDamageSource : 'none';
  let damageHitCount = state.damageHitCount;

  // If immobilized by a Yellow Stun Trap (bẫy choáng màu vàng), lock wheel PWMs to 0!
  const effectiveLeftPwm = nextStunTimer > 0 ? 0 : targetLeftPwm;
  const effectiveRightPwm = nextStunTimer > 0 ? 0 : targetRightPwm;

  // Super Boost Shard makes [SHIFT] run 1.55x faster (~7.1 m/s, faster than Speed Demon's 5.35 m/s!)
  const boostSpeedMul = isHoldingShiftBoost && nextSuperBoostTimer > 0 ? 1.55 : 1.0;

  const nextBot = stepDifferentialDrive(
    state.bot,
    effectiveLeftPwm,
    effectiveRightPwm,
    clampedDt,
    HORROR_ARENA_HALF_EXTENT,
    activeObstacles,
    effectiveFlashlight,
    boostSpeedMul
  );

  const isMovingWithShift =
    isHoldingShiftBoost && (Math.abs(effectiveLeftPwm) > 0.1 || Math.abs(effectiveRightPwm) > 0.1);

  const instantNoise =
    ((Math.abs(nextBot.leftPwm) + Math.abs(nextBot.rightPwm)) * 0.5) * (isMovingWithShift ? 100 : 75) +
    (effectiveFlashlight ? 8 : 0);
  const noiseLevel = Math.max(
    5,
    Math.min(100, state.noiseLevel * 0.85 + instantNoise * 0.15)
  );

  let hullIntegrity = state.hullIntegrity;
  let batteryPct = nextBot.batteryPct;
  let warningMessageVi: string | null = null;
  let botStunnedNow = nextStunTimer;
  let superBoostNow = nextSuperBoostTimer;

  if (botStunnedNow > 0) {
    warningMessageVi = `BỊ TÊ LIỆT BỞI BẪY CHOÁNG VÀNG! Bất động còn ${botStunnedNow.toFixed(1)}s!`;
  } else if (isMovingWithShift) {
    warningMessageVi =
      superBoostNow > 0
        ? `SIÊU TỐC BOOST (${superBoostNow.toFixed(1)}s)! Lưu ý: Giữ [SHIFT] đang làm lộ vị trí cho quái vật!`
        : 'CẢNH BÁO TIẾNG ỒN [SHIFT]: Động cơ tăng tốc đang liên tục làm lộ vị trí của bạn!';
  }

  // 1. Check if JetBot is inside any Security Terminal's Safe Zone ring
  let activeTerminalId: string | null = null;
  let inSafeZoneTerminalId: string | null = null;

  for (const term of state.terminals) {
    const dist = Math.hypot(nextBot.x - term.x, nextBot.z - term.z);
    if (dist <= term.safeRadius) {
      inSafeZoneTerminalId = term.id;
      if (!term.hacked) {
        activeTerminalId = term.id;
      }
      break;
    }
  }

  // 2. Check if JetBot is hidden inside a Maze Stealth Alcove (Hốc Trốn)
  // Moving with [SHIFT] or firing [SPACE] breaks alcove stealth!
  let inAlcoveId: string | null = null;
  if (!isMovingWithShift && state.lidarPulseActiveTimer <= 0) {
    for (const alc of state.alcoves) {
      const dist = Math.hypot(nextBot.x - alc.x, nextBot.z - alc.z);
      if (dist <= alc.radius) {
        inAlcoveId = alc.id;
        break;
      }
    }
  }

  if (inAlcoveId) {
    warningMessageVi = 'ĐANG TRỐN TRONG HỐC AN TOÀN: Quái vật trên hành lang thẳng không thể nhìn thấy bạn!';
  } else if (inSafeZoneTerminalId) {
    warningMessageVi = 'ĐANG TRONG VÒNG BẢO VỆ TRẠM: Quái vật bị từ trường cản bên ngoài!';
  }

  // 3. Collect Maze Power-up Shards (Heal Shard +25 HP & Boost Shard +5s Super Shift)
  const nextItems: MazePowerupItem[] = state.items.map((item) => {
    if (item.collected) return item;
    const dist = Math.hypot(nextBot.x - item.x, nextBot.z - item.z);
    if (dist <= item.radius + 0.55) {
      if (item.kind === 'heal') {
        hullIntegrity = Math.min(100, hullIntegrity + 25);
        batteryPct = Math.min(100, batteryPct + 12);
        warningMessageVi = 'ĐÃ NHẶT MẢNH HEAL: Hồi phục +25 HP độ bền khung gầm & +12% Pin!';
      } else {
        superBoostNow = 5.0;
        batteryPct = Math.min(100, batteryPct + 10);
        warningMessageVi = 'ĐÃ NHẶT MẢNH BOOST: Giữ [SHIFT] chạy siêu tốc trong 5 giây (vượt cả Quái Tốc Độ)!';
      }
      return { ...item, collected: true };
    }
    return item;
  });

  // 4. Update Floor Traps (EMP, Red Explosive Mine, Yellow 2s Stun Trap) + Trigger Screen-Shake Trauma
  let broadcastAllMonstersFromTrapOrDemon = false;
  const nextTraps: HorrorTrap[] = state.traps.map((trap) => {
    const cd = Math.max(0, trap.cooldown - clampedDt);
    const dist = Math.hypot(nextBot.x - trap.x, nextBot.z - trap.z);
    if (dist < trap.radius + 0.45 && cd <= 0) {
      damageHitCount += 1;
      if (trap.kind === 'stun_yellow') {
        hullIntegrity = Math.max(0, hullIntegrity - 5);
        botStunnedNow = 2.0; // Immobilize player for 2.0 seconds!
        screenShakeTimer = Math.max(screenShakeTimer, 0.65);
        screenShakeDuration = 0.65;
        screenShakeIntensity = Math.max(screenShakeIntensity, 0.65);
        lastDamageSource = 'trap_stun';
        warningMessageVi = `DÍNH ${trap.nameVi.toUpperCase()}! JetBot bị khóa bánh bất động trong 2 giây!`;
      } else if (trap.kind === 'explosive_red') {
        hullIntegrity = Math.max(0, hullIntegrity - 28);
        broadcastAllMonstersFromTrapOrDemon = true;
        screenShakeTimer = Math.max(screenShakeTimer, 0.95);
        screenShakeDuration = 0.95;
        screenShakeIntensity = Math.max(screenShakeIntensity, 0.95);
        lastDamageSource = 'trap_explosive';
        warningMessageVi = `NỔ TUNG BỞI ${trap.nameVi.toUpperCase()} (-28 HP)! Tiếng nổ thu hút quái vật!`;
      } else {
        hullIntegrity = Math.max(0, hullIntegrity - (state.difficulty === 'hardcore' ? 22 : 15));
        batteryPct = Math.max(0, batteryPct - 10);
        screenShakeTimer = Math.max(screenShakeTimer, 0.75);
        screenShakeDuration = 0.75;
        screenShakeIntensity = Math.max(screenShakeIntensity, 0.78);
        lastDamageSource = 'trap_emp';
        warningMessageVi = `DÍNH ${trap.nameVi.toUpperCase()}! Sụt nguồn pin & hư hại khung gầm!`;
      }
      return { ...trap, triggered: true, cooldown: 6.0 };
    }
    return { ...trap, triggered: cd > 0, cooldown: cd };
  });

  // 5. Update Enemies (Per-monster visionRange, Shift/Space position reveal, Speed Demon & King mechanics)
  let speedDemonCaughtPlayerThisTick = false;
  let isSpeedDemonChasing = false;

  const updatedEnemies: HorrorEnemy[] = state.enemies.map((enemy) => {
    const distToBot = Math.hypot(nextBot.x - enemy.x, nextBot.z - enemy.z);
    const angleToBot = Math.atan2(nextBot.x - enemy.x, nextBot.z - enemy.z);

    // Photophobic Crawler stunned by active Camera Spotlight
    if (
      enemy.archetype === 'crawler' &&
      effectiveFlashlight &&
      isPointInFlashlightCone(nextBot.x, nextBot.z, nextBot.heading, enemy.x, enemy.z, 7.5, 0.55)
    ) {
      warningMessageVi = 'Đèn pha Camera đang khóa cứng Ký Sinh Bóng Tối!';
      return {
        ...enemy,
        state: 'stunned',
        stunTimer: 0.7,
        heading: angleToBot + Math.PI
      };
    }

    if (enemy.stunTimer > 0) {
      const rem = Math.max(0, enemy.stunTimer - clampedDt);
      return {
        ...enemy,
        stunTimer: rem,
        state: rem > 0 ? 'stunned' : 'patrol'
      };
    }

    // If JetBot is hidden inside a Maze Stealth Alcove (Hốc Trốn), enemy immediately loses track and patrols!
    if (inAlcoveId) {
      const wp = enemy.patrolWaypoints[enemy.currentWaypointIdx] || [0, 0];
      const dx = wp[0] - enemy.x;
      const dz = wp[1] - enemy.z;
      const dWp = Math.hypot(dx, dz);
      let nextWpIdx = enemy.currentWaypointIdx;
      let nextX = enemy.x;
      let nextZ = enemy.z;
      let nextHeading = enemy.heading;
      if (dWp < 0.8) {
        nextWpIdx = (nextWpIdx + 1) % enemy.patrolWaypoints.length;
      } else {
        nextHeading = Math.atan2(dx, dz);
        nextX += (dx / dWp) * enemy.speed * 0.78 * clampedDt;
        nextZ += (dz / dWp) * enemy.speed * 0.78 * clampedDt;
      }
      return {
        ...enemy,
        x: nextX,
        z: nextZ,
        heading: nextHeading,
        state: 'patrol',
        telegraphTimer: 0,
        alertTimer: 0,
        alertedTargetPos: null,
        currentWaypointIdx: nextWpIdx
      };
    }

    // Anti-camp redirect state
    if (enemy.redirectTimer > 0) {
      const remRedirect = Math.max(0, enemy.redirectTimer - clampedDt);
      const wp = enemy.patrolWaypoints[enemy.currentWaypointIdx] || [0, 0];
      const dx = wp[0] - enemy.x;
      const dz = wp[1] - enemy.z;
      const dWp = Math.hypot(dx, dz);
      let nextWpIdx = enemy.currentWaypointIdx;
      let nextX = enemy.x;
      let nextZ = enemy.z;
      let nextHeading = enemy.heading;

      if (dWp < 0.8) {
        nextWpIdx = (nextWpIdx + 1) % enemy.patrolWaypoints.length;
      } else {
        nextHeading = Math.atan2(dx, dz);
        nextX += (dx / dWp) * enemy.speed * 0.9 * clampedDt;
        nextZ += (dz / dWp) * enemy.speed * 0.9 * clampedDt;
      }

      for (const term of state.terminals) {
        const dTerm = Math.hypot(nextX - term.x, nextZ - term.z);
        const minAllow = term.safeRadius + 0.65;
        if (dTerm < minAllow && dTerm > 0.001) {
          nextX = term.x + ((nextX - term.x) / dTerm) * minAllow;
          nextZ = term.z + ((nextZ - term.z) / dTerm) * minAllow;
        }
      }

      return {
        ...enemy,
        x: nextX,
        z: nextZ,
        heading: nextHeading,
        state: remRedirect > 0 ? 'redirect' : 'patrol',
        redirectTimer: remRedirect,
        campTimer: 0,
        currentWaypointIdx: nextWpIdx
      };
    }

    // Check if enemy is alerted by [SHIFT] continuous movement or [SPACE] radar ping
    let nextAlertTimer = Math.max(0, enemy.alertTimer - clampedDt);
    let nextAlertPos = enemy.alertedTargetPos;

    if (isMovingWithShift) {
      // Holding [SHIFT] continuously reveals player position to monsters!
      nextAlertTimer = Math.max(nextAlertTimer, 2.2);
      nextAlertPos = [nextBot.x, nextBot.z];
    }

    // Distinct vision range per monster archetype + acoustic sensitivity
    let detectedBySight = distToBot <= enemy.visionRange;
    if (enemy.archetype === 'stalker' && noiseLevel > 45 && distToBot <= enemy.visionRange + 3.5) {
      detectedBySight = true;
    }

    const isAlerted = nextAlertTimer > 0 && nextAlertPos !== null;
    const detected = detectedBySight || isAlerted;

    let nextState = enemy.state;
    let nextTelegraph = enemy.telegraphTimer;

    if (detected && enemy.state === 'patrol') {
      nextState = enemy.archetype === 'speed_demon' ? 'chase' : 'telegraph';
      nextTelegraph = enemy.archetype === 'speed_demon' ? 0 : 0.45;
    } else if (enemy.state === 'telegraph') {
      nextTelegraph = Math.max(0, enemy.telegraphTimer - clampedDt);
      if (nextTelegraph <= 0) {
        nextState = 'chase';
      }
    } else if (!detected && enemy.state === 'chase' && distToBot > enemy.visionRange + 3.0) {
      nextState = 'patrol';
    }

    if (enemy.archetype === 'speed_demon' && (nextState === 'chase' || nextState === 'telegraph') && !inSafeZoneTerminalId) {
      isSpeedDemonChasing = true;
    }

    let nextX = enemy.x;
    let nextZ = enemy.z;
    let nextHeading = enemy.heading;
    let nextWpIdx = enemy.currentWaypointIdx;
    let nextCampTimer = enemy.campTimer;

    if (nextState === 'telegraph') {
      nextHeading = angleToBot;
      if (!inSafeZoneTerminalId) {
        warningMessageVi = `CẢNH BÁO: ${enemy.nameVi} đã phát hiện ra bạn!`;
      }
    } else if (nextState === 'chase') {
      const targetX = detectedBySight || !nextAlertPos ? nextBot.x : nextAlertPos[0];
      const targetZ = detectedBySight || !nextAlertPos ? nextBot.z : nextAlertPos[1];
      nextHeading = Math.atan2(targetX - enemy.x, targetZ - enemy.z);
      const chaseSpeed = enemy.archetype === 'speed_demon' || enemy.archetype === 'king' ? enemy.speed : enemy.speed * 1.12;
      nextX += Math.sin(nextHeading) * chaseSpeed * clampedDt;
      nextZ += Math.cos(nextHeading) * chaseSpeed * clampedDt;

      if (!inSafeZoneTerminalId) {
        if (enemy.archetype === 'speed_demon') {
          warningMessageVi = `BÁO ĐỘNG ĐỎ: QUÁI TỐC ĐỘ ĐANG LAO TỚI (${distToBot.toFixed(1)}m)! Mau trốn vào HỐC TRỐN hoặc dùng MẢNH BOOST!`;
        } else if (enemy.archetype === 'king') {
          warningMessageVi = `NGUY HIỂM: VUA KING (50 HP) đang tiến lại gần (${distToBot.toFixed(1)}m)!`;
        } else {
          warningMessageVi = `NGUY HIỂM: ${enemy.nameVi} đang truy đuổi (${distToBot.toFixed(1)}m)!`;
        }
      }
    } else {
      const wp = enemy.patrolWaypoints[nextWpIdx] || [0, 0];
      const dx = wp[0] - enemy.x;
      const dz = wp[1] - enemy.z;
      const dWp = Math.hypot(dx, dz);
      if (dWp < 0.7) {
        nextWpIdx = (nextWpIdx + 1) % enemy.patrolWaypoints.length;
      } else {
        nextHeading = Math.atan2(dx, dz);
        nextX += (dx / dWp) * enemy.speed * 0.78 * clampedDt;
        nextZ += (dz / dWp) * enemy.speed * 0.78 * clampedDt;
      }
      nextCampTimer = Math.max(0, nextCampTimer - clampedDt * 0.5);
    }

    // TERMINAL SAFE ZONE BARRIER: Monsters are physically blocked outside EVERY terminal's safeRadius!
    let blockedBySafeZone = false;
    for (const term of state.terminals) {
      const dTerm = Math.hypot(nextX - term.x, nextZ - term.z);
      const barrierRadius = term.safeRadius + 0.65;
      if (dTerm < barrierRadius) {
        blockedBySafeZone = true;
        const safeDist = Math.max(0.001, dTerm);
        nextX = term.x + ((nextX - term.x) / safeDist) * barrierRadius;
        nextZ = term.z + ((nextZ - term.z) / safeDist) * barrierRadius;
      }
    }

    // ANTI-CAMP REDIRECT
    if (inSafeZoneTerminalId && (blockedBySafeZone || distToBot < TERMINAL_SAFE_RADIUS + 2.2)) {
      nextCampTimer += clampedDt;
      if (nextCampTimer >= MONSTER_MAX_CAMP_SECONDS) {
        let farthestIdx = 0;
        let maxWpDist = -1;
        enemy.patrolWaypoints.forEach((wp, idx) => {
          const d = Math.hypot(wp[0] - nextBot.x, wp[1] - nextBot.z);
          if (d > maxWpDist) {
            maxWpDist = d;
            farthestIdx = idx;
          }
        });
        warningMessageVi = `${enemy.nameVi} không thể xuyên qua khiên bảo vệ trạm và đã bỏ đi hướng khác!`;
        return {
          ...enemy,
          x: nextX,
          z: nextZ,
          heading: nextHeading + Math.PI,
          state: 'redirect',
          campTimer: 0,
          redirectTimer: 7.5,
          telegraphTimer: 0,
          alertTimer: 0,
          alertedTargetPos: null,
          currentWaypointIdx: farthestIdx
        };
      }
    }

    // Contact damage ONLY if JetBot is NOT inside a terminal safe zone or stealth alcove
    const hitRadius = enemy.archetype === 'king' ? 1.15 : 0.92;
    const newDist = Math.hypot(nextBot.x - nextX, nextBot.z - nextZ);
    if (!inSafeZoneTerminalId && !inAlcoveId && newDist < hitRadius) {
      hullIntegrity = Math.max(0, hullIntegrity - enemy.attackDamage);
      damageHitCount += 1;

      if (enemy.archetype === 'speed_demon') {
        // Speed Demon deals 15 HP and broadcasts player location to ALL monsters on the map!
        speedDemonCaughtPlayerThisTick = true;
        screenShakeTimer = Math.max(screenShakeTimer, 0.85);
        screenShakeDuration = 0.85;
        screenShakeIntensity = Math.max(screenShakeIntensity, 0.88);
        lastDamageSource = 'monster_speed_demon';
        warningMessageVi = 'BỊ QUÁI TỐC ĐỘ BẮT (-15 HP)! Nó đã phát tín hiệu gọi TẤT CẢ QUÁI VẬT trên bản đồ kéo tới vị trí của bạn!';
      } else if (enemy.archetype === 'king') {
        screenShakeTimer = Math.max(screenShakeTimer, 1.1);
        screenShakeDuration = 1.1;
        screenShakeIntensity = 1.0;
        lastDamageSource = 'monster_king';
        warningMessageVi = 'BỊ VUA KING ĐẬP TRÚNG (-50 HP)! Khung gầm JetBot móp méo nghiêm trọng!';
      } else if (enemy.archetype === 'emp_drone') {
        batteryPct = Math.max(0, batteryPct - 12);
        screenShakeTimer = Math.max(screenShakeTimer, 0.78);
        screenShakeDuration = 0.78;
        screenShakeIntensity = Math.max(screenShakeIntensity, 0.82);
        lastDamageSource = 'monster_other';
        warningMessageVi = `BỊ ${enemy.nameVi.toUpperCase()} TẤN CÔNG (-${enemy.attackDamage} HP & -12% Pin)!`;
      } else {
        screenShakeTimer = Math.max(screenShakeTimer, 0.8);
        screenShakeDuration = 0.8;
        screenShakeIntensity = Math.max(screenShakeIntensity, 0.84);
        lastDamageSource = 'monster_other';
        warningMessageVi = `VA CHẠM VỚI ${enemy.nameVi.toUpperCase()} (-${enemy.attackDamage} HP)!`;
      }

      const pushAngle = Math.atan2(nextX - nextBot.x, nextZ - nextBot.z);
      nextX = nextBot.x + Math.sin(pushAngle) * 3.2;
      nextZ = nextBot.z + Math.cos(pushAngle) * 3.2;
      return {
        ...enemy,
        x: nextX,
        z: nextZ,
        heading: nextHeading,
        state: 'stunned',
        stunTimer: 1.8,
        telegraphTimer: 0,
        campTimer: 0,
        alertTimer: 0,
        alertedTargetPos: null,
        currentWaypointIdx: nextWpIdx
      };
    }

    return {
      ...enemy,
      x: nextX,
      z: nextZ,
      heading: nextHeading,
      state: nextState,
      telegraphTimer: nextTelegraph,
      campTimer: nextCampTimer,
      alertTimer: nextAlertTimer,
      alertedTargetPos: nextAlertPos,
      currentWaypointIdx: nextWpIdx
    };
  });

  // If Speed Demon caught the player (or Red Explosive Mine detonated), broadcast player position to ALL monsters!
  const finalEnemies =
    speedDemonCaughtPlayerThisTick || broadcastAllMonstersFromTrapOrDemon
      ? updatedEnemies.map((en) => ({
          ...en,
          alertTimer: 9.0,
          alertedTargetPos: [nextBot.x, nextBot.z] as [number, number],
          state: en.state === 'stunned' ? ('stunned' as const) : ('chase' as const),
          redirectTimer: 0
        }))
      : updatedEnemies;

  let status: HorrorGameState['status'] = state.status;
  let failReasonVi: string | null = null;

  if (hullIntegrity <= 0) {
    status = 'lost';
    failReasonVi = 'Bo mạch NVIDIA Jetson Nano và khung gầm đã bị phá hủy hoàn toàn (0% HP).';
  } else if (batteryPct <= 0) {
    status = 'lost';
    failReasonVi = 'Cạn kiệt năng lượng khối pin 18650 (0%). JetBot mất kết nối giữa bóng tối.';
  }

  return {
    ...state,
    status,
    failReasonVi,
    bot: {
      ...nextBot,
      batteryPct
    },
    hullIntegrity,
    flashlightOn: effectiveFlashlight,
    inSafeZoneTerminalId,
    inAlcoveId,
    botStunTimer: botStunnedNow,
    superBoostTimer: superBoostNow,
    isSpeedDemonChasing,
    screenShakeTimer,
    screenShakeDuration,
    screenShakeIntensity,
    lastDamageSource,
    damageHitCount,
    noiseLevel,
    traps: nextTraps,
    items: nextItems,
    activeTerminalId,
    enemies: finalEnemies,
    lidarPingCooldown: Math.max(0, state.lidarPingCooldown - clampedDt),
    lidarPulseActiveTimer: Math.max(0, state.lidarPulseActiveTimer - clampedDt),
    elapsedSeconds: state.elapsedSeconds + clampedDt,
    warningMessageVi
  };
}

/**
 * Submits a puzzle answer for a security terminal.
 * When all 3 terminals are solved, `worldRestored` becomes true:
 * all monsters vanish, and the world lights up with trees, flowers, and houses!
 */
export function submitTerminalAnswer(
  state: HorrorGameState,
  terminalId: string,
  selectedOptionIndex: number
): { nextState: HorrorGameState; correct: boolean } {
  const target = state.terminals.find((t) => t.id === terminalId);
  if (!target || target.hacked) {
    return { nextState: state, correct: false };
  }

  if (selectedOptionIndex === target.correctIndex) {
    const updatedTerminals = state.terminals.map((t) =>
      t.id === terminalId ? { ...t, hacked: true, hackProgress: 100 } : t
    );
    const allThreeLit = updatedTerminals.every((t) => t.hacked);

    if (allThreeLit) {
      return {
        correct: true,
        nextState: {
          ...state,
          terminals: updatedTerminals,
          extractionUnlocked: true,
          worldRestored: true,
          enemies: [],
          traps: [],
          isSpeedDemonChasing: false,
          botStunTimer: 0,
          screenShakeTimer: 0,
          screenShakeDuration: 0,
          screenShakeIntensity: 0,
          lastDamageSource: 'none',
          hullIntegrity: 100,
          bot: {
            ...state.bot,
            batteryPct: 100
          },
          warningMessageVi:
            'CẢ 3 TRỤ ĐÃ THẮP SÁNG! Tất cả quái vật đã biến mất — Thế giới được soi sáng, cây cối, hoa và nhà cửa đã mọc lên! Hãy lái xe dạo chơi tận hưởng hoặc bấm Chơi Lại!'
        }
      };
    }

    return {
      correct: true,
      nextState: {
        ...state,
        terminals: updatedTerminals,
        extractionUnlocked: false,
        bot: {
          ...state.bot,
          batteryPct: Math.min(100, state.bot.batteryPct + 18)
        },
        warningMessageVi: `Đã thắp sáng ${target.code}! Nạp bù +18% Pin 18650.`
      }
    };
  } else {
    const hullIntegrity = Math.max(0, state.hullIntegrity - 12);
    const status = hullIntegrity <= 0 ? 'lost' : state.status;
    return {
      correct: false,
      nextState: {
        ...state,
        status,
        failReasonVi:
          status === 'lost'
            ? 'Xung điện phản hồi từ trạm bảo mật đã làm cháy mạch Jetson Nano.'
            : state.failReasonVi,
        hullIntegrity,
        screenShakeTimer: 0.65,
        screenShakeDuration: 0.65,
        screenShakeIntensity: 0.68,
        lastDamageSource: 'terminal_shock',
        damageHitCount: state.damageHitCount + 1,
        noiseLevel: 95,
        warningMessageVi: 'SAI MÃ KHÓA! Còi báo động Buzzer kích hoạt — thu hút thực thể xung quanh!'
      }
    };
  }
}

// ============================================================================
// LAB DRIVING MODE: MINIATURE CITY (76x76m), 5 LANDSCAPE LEVELS, ACCESSORY SHOP & VIP GOLD MINE
// ============================================================================

export const LAB_CITY_HALF_EXTENT = 38.0; // 76m x 76m Miniature City Scale!

export type LabCityLevelId = 1 | 2 | 3 | 4 | 5 | 6;

export type LabCityTheme =
  | 'cyber_city'
  | 'cargo_harbor'
  | 'desert_pyramid'
  | 'arctic_glacier'
  | 'mars_colony'
  | 'vip_gold_mine';

export type LabShopItemId =
  | 'turbo_boots'
  | 'magnet_coil'
  | 'double_gold'
  | 'quad_gold'
  | 'vip_mine_ticket';

export interface LabShopItemSpec {
  id: LabShopItemId;
  nameVi: string;
  shortNameVi: string;
  badgeVi: string;
  descriptionVi: string;
  cost: number;
  isVip: boolean;
}

export const LAB_SHOP_ITEMS: LabShopItemSpec[] = [
  {
    id: 'turbo_boots',
    nameVi: 'Giày Siêu Tốc (Turbo Boots)',
    shortNameVi: 'Boots +60% Tốc Độ',
    badgeVi: '+60% TỐC ĐỘ XE',
    descriptionVi:
      'Tăng +60% vận tốc chạy trên toàn thành phố thu nhỏ & mở rộng bán kính chạm ăn vàng thêm +0.7m.',
    cost: 2500,
    isVip: false
  },
  {
    id: 'magnet_coil',
    nameVi: 'Nam Châm Siêu Từ Trường',
    shortNameVi: 'Nam Châm Hút 6.5m',
    badgeVi: 'HÚT VÀNG 6.5M',
    descriptionVi:
      'Tự động hút mọi đồng vàng và thỏi vàng trong bán kính 6.5m bay thẳng vào xe JetBot khi lướt qua!',
    cost: 6000,
    isVip: false
  },
  {
    id: 'double_gold',
    nameVi: 'Nhân Đôi Tiền (Chip x2 Vàng)',
    shortNameVi: 'Nhân Đôi Tiền (x2)',
    badgeVi: 'X2 TIỀN VĨNH VIỄN',
    descriptionVi:
      'Nhân đôi (x2) toàn bộ số tiền Vàng nhận được từ mọi đồng vàng, thỏi vàng và phần thưởng qua đợt!',
    cost: 12000,
    isVip: false
  },
  {
    id: 'quad_gold',
    nameVi: 'Lõi Khuếch Đại Hoàng Kim (x3)',
    shortNameVi: 'Khuếch Đại x3 (Tổng x6)',
    badgeVi: 'X3 CỘNG DỒN (TỚI X6)',
    descriptionVi:
      'Nhân thêm x3 lượng Vàng thu hoạch (kết hợp cùng Chip x2 Tiền tạo thành hệ số x6 Vàng siêu khủng!).',
    cost: 35000,
    isVip: false
  },
  {
    id: 'vip_mine_ticket',
    nameVi: 'VÉ VÀO HẦM MỎ HOÀNG KIM VIP',
    shortNameVi: 'Vé Hầm Mỏ VIP',
    badgeVi: 'SIÊU PHẨM VIP • MỞ MAP MỎ VÀNG',
    descriptionVi:
      'Vật phẩm VIP siêu đắt giá! Mở khóa ngay Bản Đồ HẦM MỎ HOÀNG KIM — nơi 75+ Thỏi Vàng Ròng 10,000$ trải thảm dày đặc sát xe, tiền siêu nhiều & siêu dễ kiếm như cho luôn!',
    cost: 95000,
    isVip: true
  }
];

export interface LabCityLevelSpec {
  id: LabCityLevelId;
  code: string;
  nameVi: string;
  locationVi: string;
  descriptionVi: string;
  theme: LabCityTheme;
  targetGold: number;
  coinCount: number;
  baseCoinValue: number;
  waveBonusGold: number;
  requiresVipTicket: boolean;
  skyColorHex: number;
  fogColorHex: number;
  floorColorHex: number;
  roadColorHex: number;
  accentHex: string;
}

export const LAB_CITY_LEVELS: LabCityLevelSpec[] = [
  {
    id: 1,
    code: 'LV.1',
    nameVi: 'Đô Thị Cyber Neo-Tokyo',
    locationVi: 'Thành Phố Thu Nhỏ Trung Tâm',
    descriptionVi:
      'Đại lộ nhựa đường 4 làn, tòa nhà chọc trời kính xanh, công viên cây xanh & đèn đường đô thị.',
    theme: 'cyber_city',
    targetGold: 15000,
    coinCount: 36,
    baseCoinValue: 250,
    waveBonusGold: 2000,
    requiresVipTicket: false,
    skyColorHex: 0x070b14,
    fogColorHex: 0x070b14,
    floorColorHex: 0x0f172a,
    roadColorHex: 0x1e293b,
    accentHex: '#38BDF8'
  },
  {
    id: 2,
    code: 'LV.2',
    nameVi: 'Cảng Biển Container Quốc Tế',
    locationVi: 'Khu Cầu Cảng & Kho Vận',
    descriptionVi:
      'Bến cảng công nghiệp rộng lớn với cần cẩu tháp, lô thùng Container sắc màu và ngọn hải đăng.',
    theme: 'cargo_harbor',
    targetGold: 45000,
    coinCount: 40,
    baseCoinValue: 450,
    waveBonusGold: 4500,
    requiresVipTicket: false,
    skyColorHex: 0x06151f,
    fogColorHex: 0x06151f,
    floorColorHex: 0x0c2434,
    roadColorHex: 0x1e3a4c,
    accentHex: '#F97316'
  },
  {
    id: 3,
    code: 'LV.3',
    nameVi: 'Thung Lũng Kim Tự Tháp Sa Mạc',
    locationVi: 'Ốc Đảo Cổ Đại Pharaoh',
    descriptionVi:
      'Quần thể Kim Tự Tháp vàng rực, cột đá Obelisk cổ đại, ốc đảo rừng cọ và những kho báu sa mạc.',
    theme: 'desert_pyramid',
    targetGold: 120000,
    coinCount: 44,
    baseCoinValue: 850,
    waveBonusGold: 9000,
    requiresVipTicket: false,
    skyColorHex: 0x1c1208,
    fogColorHex: 0x27190b,
    floorColorHex: 0x452b11,
    roadColorHex: 0x71471c,
    accentHex: '#FACC15'
  },
  {
    id: 4,
    code: 'LV.4',
    nameVi: 'Thành Phố Băng Tuyết Bắc Cực',
    locationVi: 'Trạm Nghiên Cứu Sông Băng',
    descriptionVi:
      'Cánh đồng băng vĩnh cửu, tháp tinh thể băng phát sáng, trạm mái vòm địa cực và rừng thông tuyết.',
    theme: 'arctic_glacier',
    targetGold: 300000,
    coinCount: 48,
    baseCoinValue: 1600,
    waveBonusGold: 18000,
    requiresVipTicket: false,
    skyColorHex: 0x081c2e,
    fogColorHex: 0x0c2740,
    floorColorHex: 0x163b5c,
    roadColorHex: 0x265882,
    accentHex: '#22D3EE'
  },
  {
    id: 5,
    code: 'LV.5',
    nameVi: 'Siêu Đô Thị Hạt Nhân Sao Hỏa',
    locationVi: 'Thuộc Địa Hành Tinh Đỏ',
    descriptionVi:
      'Căn cứ tương lai trên bề mặt Sao Hỏa với lò phản ứng nhiệt hạch, tháp năng lượng Plasma & hẻm núi đỏ.',
    theme: 'mars_colony',
    targetGold: 800000,
    coinCount: 52,
    baseCoinValue: 3200,
    waveBonusGold: 45000,
    requiresVipTicket: false,
    skyColorHex: 0x1f0909,
    fogColorHex: 0x2b0c0c,
    floorColorHex: 0x3b1212,
    roadColorHex: 0x5c1d1d,
    accentHex: '#F43F5E'
  },
  {
    id: 6,
    code: 'VIP MINE',
    nameVi: 'HẦM MỎ HOÀNG KIM VIP (MƯA TIỀN)',
    locationVi: 'Đặc Khu Kho Báu Kim Cương & Vàng Ròng',
    descriptionVi:
      'Bản đồ VIP độc quyền! 75+ Thỏi Vàng Ròng & Kim Cương mệnh giá 8,000–20,000 Vàng xếp thành thảm dày đặc ngay quanh xe, tự động hút vào xe như cho không!',
    theme: 'vip_gold_mine',
    targetGold: 5000000,
    coinCount: 75,
    baseCoinValue: 9500,
    waveBonusGold: 250000,
    requiresVipTicket: true,
    skyColorHex: 0x1c1403,
    fogColorHex: 0x261b04,
    floorColorHex: 0x332406,
    roadColorHex: 0x66490c,
    accentHex: '#FDE047'
  }
];

export interface LabObstacleSpec extends ObstacleBox {
  kind: 'crate' | 'pylon' | 'barrier' | 'bollard' | 'building' | 'landmark';
  height?: number;
  colorHex?: number;
}

export const LAB_DRIVING_OBSTACLES: LabObstacleSpec[] = [
  // Inner Ring Landmarks & Obstacles
  { id: 'obs-crate-1', x: -7.5, z: -6.5, radius: 1.35, label: 'Tòa Tháp Khối A1', kind: 'building', height: 5.5, colorHex: 0x1e293b },
  { id: 'obs-pylon-2', x: 7.5, z: -6.5, radius: 1.35, label: 'Tòa Tháp Khối A2', kind: 'building', height: 6.2, colorHex: 0x0f172a },
  { id: 'obs-crate-3', x: -7.5, z: 6.5, radius: 1.35, label: 'Trung Tâm Dữ Liệu B1', kind: 'building', height: 4.8, colorHex: 0x1e3a5f },
  { id: 'obs-pylon-4', x: 7.5, z: 6.5, radius: 1.35, label: 'Trung Tâm Dữ Liệu B2', kind: 'building', height: 5.8, colorHex: 0x1e293b },
  { id: 'obs-bollard-5', x: -5.2, z: -12.5, radius: 1.15, label: 'Đài Phun Nước Bắc #5', kind: 'landmark', height: 3.6, colorHex: 0x0284c7 },
  { id: 'obs-bollard-6', x: 5.2, z: 12.5, radius: 1.15, label: 'Tháp Đồng Hồ Nam #6', kind: 'landmark', height: 4.2, colorHex: 0x76b900 },
  { id: 'obs-barrier-7', x: -12.0, z: 0.0, radius: 1.15, label: 'Rào Chắn Đại Lộ Tây #7', kind: 'barrier', height: 1.5, colorHex: 0xf97316 },
  { id: 'obs-barrier-8', x: 12.0, z: 0.0, radius: 1.15, label: 'Rào Chắn Đại Lộ Đông #8', kind: 'barrier', height: 1.5, colorHex: 0xf97316 },
  { id: 'obs-pylon-9', x: -15.5, z: -14.5, radius: 1.85, label: 'Cao Ốc Tây Bắc #9', kind: 'building', height: 8.5, colorHex: 0x334155 },
  { id: 'obs-pylon-10', x: 15.5, z: 14.5, radius: 1.85, label: 'Cao Ốc Đông Nam #10', kind: 'building', height: 9.2, colorHex: 0x334155 },
  // Outer Miniature City District Blocks (spanning up to ±32m)
  { id: 'obs-city-11', x: 15.5, z: -14.5, radius: 1.85, label: 'Cao Ốc Đông Bắc #11', kind: 'building', height: 7.8, colorHex: 0x1e293b },
  { id: 'obs-city-12', x: -15.5, z: 14.5, radius: 1.85, label: 'Cao Ốc Tây Nam #12', kind: 'building', height: 8.0, colorHex: 0x1e293b },
  { id: 'obs-city-13', x: -24.5, z: -8.0, radius: 2.1, label: 'Khu Phố Thương Mại W1', kind: 'building', height: 10.5, colorHex: 0x0f172a },
  { id: 'obs-city-14', x: -24.5, z: 8.0, radius: 2.1, label: 'Khu Phố Thương Mại W2', kind: 'building', height: 9.5, colorHex: 0x1e3a8a },
  { id: 'obs-city-15', x: 24.5, z: -8.0, radius: 2.1, label: 'Khu Phố Thương Mại E1', kind: 'building', height: 11.0, colorHex: 0x0f172a },
  { id: 'obs-city-16', x: 24.5, z: 8.0, radius: 2.1, label: 'Khu Phố Thương Mại E2', kind: 'building', height: 9.8, colorHex: 0x1e3a8a },
  { id: 'obs-city-17', x: -8.5, z: -24.5, radius: 2.0, label: 'Tòa Nhà Hành Chính N1', kind: 'building', height: 8.8, colorHex: 0x334155 },
  { id: 'obs-city-18', x: 8.5, z: -24.5, radius: 2.0, label: 'Tòa Nhà Hành Chính N2', kind: 'building', height: 9.4, colorHex: 0x334155 },
  { id: 'obs-city-19', x: -8.5, z: 24.5, radius: 2.0, label: 'Tòa Nhà Công Nghệ S1', kind: 'building', height: 8.6, colorHex: 0x1e293b },
  { id: 'obs-city-20', x: 8.5, z: 24.5, radius: 2.0, label: 'Tòa Nhà Công Nghệ S2', kind: 'building', height: 9.0, colorHex: 0x1e293b },
  { id: 'obs-city-21', x: -26.0, z: -25.0, radius: 2.4, label: 'Tháp Đôi Viễn Thông NW', kind: 'landmark', height: 13.0, colorHex: 0x0284c7 },
  { id: 'obs-city-22', x: 26.0, z: -25.0, radius: 2.4, label: 'Tháp Đôi Viễn Thông NE', kind: 'landmark', height: 13.0, colorHex: 0x76b900 },
  { id: 'obs-city-23', x: -26.0, z: 25.0, radius: 2.4, label: 'Tháp Năng Lượng SW', kind: 'landmark', height: 12.0, colorHex: 0xf59e0b },
  { id: 'obs-city-24', x: 26.0, z: 25.0, radius: 2.4, label: 'Tháp Năng Lượng SE', kind: 'landmark', height: 12.0, colorHex: 0xec4899 }
];

/**
 * Physical In-World Shop Zone & Teleportation Portal Zone inside the 76x76m Miniature City!
 * - Player drives to `LAB_CITY_SHOP_ZONE` (0, 13.5) and presses [F] to open the Accessory & VIP Ticket Shop.
 * - Player drives to `LAB_CITY_PORTAL_ZONE` (0, -13.5) and presses [F] to open the Map Selection Board.
 */
export interface LabInteractiveZoneSpec {
  id: 'shop' | 'portal';
  x: number;
  z: number;
  radius: number;
  nameVi: string;
  promptVi: string;
}

export const LAB_CITY_SHOP_ZONE: LabInteractiveZoneSpec = {
  id: 'shop',
  x: 0.0,
  z: 13.5,
  radius: 4.6,
  nameVi: 'TRẠM CỬA HÀNG PHỤ KIỆN & VÉ VIP',
  promptVi: 'ĐANG Ở CỬA HÀNG PHỤ KIỆN & VÉ VIP — Nhấn phím [F] để Mở Bảng Shop!'
};

export const LAB_CITY_PORTAL_ZONE: LabInteractiveZoneSpec = {
  id: 'portal',
  x: 0.0,
  z: -13.5,
  radius: 4.6,
  nameVi: 'ĐIỂM DỊCH CHUYỂN CẢNH QUAN (TELEPORT)',
  promptVi: 'ĐANG Ở ĐIỂM DỊCH CHUYỂN MAP — Nhấn phím [F] để Mở Bảng Chọn Map!'
};

export function getLabLevelSpec(levelId: LabCityLevelId): LabCityLevelSpec {
  return LAB_CITY_LEVELS.find((l) => l.id === levelId) || LAB_CITY_LEVELS[0];
}

export function getObstaclesForLabLevel(levelId: LabCityLevelId): LabObstacleSpec[] {
  if (levelId === 6) {
    // In VIP Gold Mine Map, keep the entire inner cavern wide open so the player can effortlessly scoop up mountains of gold!
    return LAB_DRIVING_OBSTACLES.filter((obs) => Math.hypot(obs.x, obs.z) > 22.0).map((obs) => ({
      ...obs,
      label: 'Trụ Quặng Vàng Khổng Lồ',
      colorHex: 0xfacc15
    }));
  }
  return LAB_DRIVING_OBSTACLES;
}

export interface LabGoldCoin {
  id: string;
  x: number;
  z: number;
  radius: number;
  value: number;
  collected: boolean;
  isJackpotBar?: boolean;
}

export interface LabCoinBurstEvent {
  id: string;
  x: number;
  z: number;
  age: number;
  maxAge: number;
  value: number;
}

export interface LabCoinArenaState {
  levelId: LabCityLevelId;
  unlockedMaxLevelId: LabCityLevelId;
  levelGold: number;
  targetGold: number;
  targetReached: boolean;
  completedLevels: LabCityLevelId[];
  goldWallet: number;
  ownedItems: LabShopItemId[];
  goldMultiplier: number;
  speedMultiplier: number;
  pickupRadiusBonus: number;
  inShopZone: boolean;
  inPortalZone: boolean;
  distanceToShop: number;
  distanceToPortal: number;
  coins: LabGoldCoin[];
  score: number;
  collectedCount: number;
  totalCoins: number;
  combo: number;
  comboTimer: number;
  wave: number;
  bursts: LabCoinBurstEvent[];
  lastEventVi: string | null;
}

export function isLabLevelUnlocked(
  state: Pick<LabCoinArenaState, 'unlockedMaxLevelId' | 'completedLevels' | 'ownedItems'>,
  targetLevelId: LabCityLevelId
): boolean {
  if (targetLevelId === 6) {
    return state.ownedItems.includes('vip_mine_ticket');
  }
  return targetLevelId <= state.unlockedMaxLevelId || state.completedLevels.includes(targetLevelId);
}

export function computeShopMultipliers(ownedItems: LabShopItemId[]): {
  goldMultiplier: number;
  speedMultiplier: number;
  pickupRadiusBonus: number;
  hasMagnet: boolean;
  hasVipTicket: boolean;
} {
  let goldMultiplier = 1;
  if (ownedItems.includes('double_gold')) goldMultiplier *= 2;
  if (ownedItems.includes('quad_gold')) goldMultiplier *= 3;

  const speedMultiplier = ownedItems.includes('turbo_boots') ? 1.6 : 1.0;
  const pickupRadiusBonus = ownedItems.includes('turbo_boots') ? 0.7 : 0;
  const hasMagnet = ownedItems.includes('magnet_coil');
  const hasVipTicket = ownedItems.includes('vip_mine_ticket');

  return {
    goldMultiplier,
    speedMultiplier,
    pickupRadiusBonus,
    hasMagnet,
    hasVipTicket
  };
}

function generateCityLevelCoins(
  levelSpec: LabCityLevelSpec,
  wave: number
): LabGoldCoin[] {
  const obstacles = getObstaclesForLabLevel(levelSpec.id);
  const coins: LabGoldCoin[] = [];
  const count = levelSpec.coinCount;
  const rotOffset = ((wave - 1) * 0.55 + levelSpec.id * 0.35) % (Math.PI * 2);

  if (levelSpec.id === 6) {
    // VIP GOLD MINE: 75 massive Gold Bars & Jackpot Coins packed in lush concentric treasure rings & boulevards right around the player!
    for (let i = 0; i < count; i++) {
      const ring = i % 5; // 5 dense rings from 2.4m to 22m
      const radius = 2.5 + ring * 4.4 + ((i * 7) % 10) * 0.18;
      const angle = (i / (count / 5)) * Math.PI * 2 + rotOffset + ring * 0.25;
      let rx = Math.cos(angle) * radius;
      let rz = Math.sin(angle) * radius;

      for (const obs of obstacles) {
        const dx = rx - obs.x;
        const dz = rz - obs.z;
        const d = Math.hypot(dx, dz);
        const minSafe = obs.radius + 0.85;
        if (d < minSafe) {
          const ang = d > 0.001 ? Math.atan2(dx, dz) : i * 0.5;
          rx = obs.x + Math.sin(ang) * minSafe;
          rz = obs.z + Math.cos(ang) * minSafe;
        }
      }

      const isMegaBar = i % 3 === 0;
      coins.push({
        id: `vip-gold-w${wave}-${i + 1}`,
        x: Number(rx.toFixed(2)),
        z: Number(rz.toFixed(2)),
        radius: isMegaBar ? 0.75 : 0.58,
        value: isMegaBar ? levelSpec.baseCoinValue * 2 : levelSpec.baseCoinValue,
        collected: false,
        isJackpotBar: true
      });
    }
    return coins;
  }

  // Standard 5 Miniature City Levels: distribute coins along boulevards, intersections, and landmark plazas across the 76x76m city
  for (let i = 0; i < count; i++) {
    let rx = 0;
    let rz = 0;

    if (i < 12) {
      // Inner Plaza & Main Cross-Boulevards (easy immediate pickup near spawn)
      const ang = (i / 12) * Math.PI * 2 + rotOffset;
      const rad = 3.2 + (i % 3) * 2.6;
      rx = Math.cos(ang) * rad;
      rz = Math.sin(ang) * rad;
    } else if (i < 24) {
      // Mid-City Avenue Ring (11m - 20m)
      const idx = i - 12;
      const ang = (idx / 12) * Math.PI * 2 - rotOffset * 0.7;
      const rad = 13.5 + (idx % 2) * 4.5;
      rx = Math.cos(ang) * rad;
      rz = Math.sin(ang) * rad;
    } else {
      // Outer Miniature City Highway & District Boulevards (21m - 33m)
      const idx = i - 24;
      const totalOuter = Math.max(1, count - 24);
      const ang = (idx / totalOuter) * Math.PI * 2 + rotOffset * 1.2;
      const rad = 22.5 + (idx % 3) * 4.2;
      rx = Math.cos(ang) * rad;
      rz = Math.sin(ang) * rad;
    }

    // Clamp inside city bounds
    rx = Math.max(-LAB_CITY_HALF_EXTENT + 2.5, Math.min(LAB_CITY_HALF_EXTENT - 2.5, rx));
    rz = Math.max(-LAB_CITY_HALF_EXTENT + 2.5, Math.min(LAB_CITY_HALF_EXTENT - 2.5, rz));

    // Push outside of any building or obstacle
    for (const obs of obstacles) {
      const dx = rx - obs.x;
      const dz = rz - obs.z;
      const d = Math.hypot(dx, dz);
      const minSafe = obs.radius + 0.95;
      if (d < minSafe) {
        const ang = d > 0.001 ? Math.atan2(dx, dz) : i * 0.5;
        rx = obs.x + Math.sin(ang) * minSafe;
        rz = obs.z + Math.cos(ang) * minSafe;
      }
    }

    // Keep coins slightly outside the physical Shop Pavilion center (0, 13.5) and Portal Gate center (0, -13.5)
    for (const zone of [LAB_CITY_SHOP_ZONE, LAB_CITY_PORTAL_ZONE]) {
      const dx = rx - zone.x;
      const dz = rz - zone.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.6) {
        const ang = d > 0.001 ? Math.atan2(dx, dz) : i * 0.7;
        rx = zone.x + Math.sin(ang) * 2.8;
        rz = zone.z + Math.cos(ang) * 2.8;
      }
    }

    const isJackpotBar = i % 6 === 0;
    const coinVal = isJackpotBar
      ? Math.round(levelSpec.baseCoinValue * 2.5)
      : levelSpec.baseCoinValue;

    coins.push({
      id: `gold-lv${levelSpec.id}-w${wave}-${i + 1}`,
      x: Number(rx.toFixed(2)),
      z: Number(rz.toFixed(2)),
      radius: isJackpotBar ? 0.62 : 0.48,
      value: coinVal,
      collected: false,
      isJackpotBar
    });
  }

  return coins;
}

export function createInitialLabCoinArena(
  wave: number = 1,
  carryScore: number = 0,
  levelId: LabCityLevelId = 1,
  ownedItems: LabShopItemId[] = [],
  carryWallet?: number,
  carryLevelGold: number = 0,
  completedLevels: LabCityLevelId[] = [],
  unlockedMaxLevelId: LabCityLevelId = 1
): LabCoinArenaState {
  const levelSpec = getLabLevelSpec(levelId);
  const mults = computeShopMultipliers(ownedItems);
  const coins = generateCityLevelCoins(levelSpec, wave);
  const wallet = carryWallet !== undefined ? carryWallet : carryScore;
  const targetReached =
    carryLevelGold >= levelSpec.targetGold || completedLevels.includes(levelId);

  const nextCompleted =
    targetReached && !completedLevels.includes(levelId)
      ? [...completedLevels, levelId]
      : completedLevels;

  let highestUnlocked: number = Math.max(unlockedMaxLevelId, levelId === 6 ? 1 : levelId);
  for (const doneLvl of nextCompleted) {
    if (doneLvl < 5) {
      highestUnlocked = Math.max(highestUnlocked, doneLvl + 1);
    }
  }
  const finalUnlockedMax = Math.min(5, Math.max(1, highestUnlocked)) as LabCityLevelId;

  return {
    levelId,
    unlockedMaxLevelId: finalUnlockedMax,
    levelGold: carryLevelGold,
    targetGold: levelSpec.targetGold,
    targetReached,
    completedLevels: nextCompleted,
    goldWallet: wallet,
    ownedItems,
    goldMultiplier: mults.goldMultiplier,
    speedMultiplier: mults.speedMultiplier,
    pickupRadiusBonus: mults.pickupRadiusBonus,
    inShopZone: false,
    inPortalZone: false,
    distanceToShop: Math.hypot(LAB_CITY_SHOP_ZONE.x, LAB_CITY_SHOP_ZONE.z),
    distanceToPortal: Math.hypot(LAB_CITY_PORTAL_ZONE.x, LAB_CITY_PORTAL_ZONE.z),
    coins,
    score: carryScore,
    collectedCount: 0,
    totalCoins: coins.length,
    combo: 0,
    comboTimer: 0,
    wave,
    bursts: [],
    lastEventVi:
      levelId === 6
        ? 'CHÀO MỪNG TỚI HẦM MỎ HOÀNG KIM VIP! 75+ Thỏi Vàng Ròng tự hút quanh xe — tiền siêu nhiều như cho không!'
        : wave > 1
          ? `HOÀN THÀNH ĐỢT ${wave - 1} (${levelSpec.code})! Đã mở khóa Đợt Vàng #${wave}!`
          : `Đang ở ${levelSpec.code}: ${levelSpec.nameVi} • Đạt Target ${levelSpec.targetGold.toLocaleString('en-US')}$ để mở khóa LV tiếp theo!`
  };
}

/**
 * Switches the Miniature City Driving Arena to any unlocked Landscape Level (or Level 6 VIP Gold Mine if VIP Ticket is owned).
 * Levels 2..5 must be unlocked sequentially by completing the previous level's target!
 */
export function selectLabCityLevel(
  state: LabCoinArenaState,
  targetLevelId: LabCityLevelId
): LabCoinArenaState {
  const spec = getLabLevelSpec(targetLevelId);
  if (spec.requiresVipTicket && !state.ownedItems.includes('vip_mine_ticket')) {
    return {
      ...state,
      lastEventVi: `CẦN LÁI XE TỚI SHOP (0, 14) BẤM [F] MUA "VÉ VÀO HẦM MỎ VIP" (${LAB_SHOP_ITEMS.find((i) => i.id === 'vip_mine_ticket')!.cost.toLocaleString('en-US')} Vàng) ĐỂ MỞ KHÓA HẦM MỎ HOÀNG KIM!`
    };
  }

  if (!isLabLevelUnlocked(state, targetLevelId)) {
    const prevLevel = Math.max(1, targetLevelId - 1) as LabCityLevelId;
    const prevSpec = getLabLevelSpec(prevLevel);
    return {
      ...state,
      lastEventVi: `BẢN ĐỒ ${spec.code} ĐANG KHÓA! Hãy đạt Mục Tiêu (Target ${prevSpec.targetGold.toLocaleString('en-US')} Vàng) của ${prevSpec.code} trước để mở khóa!`
    };
  }

  return createInitialLabCoinArena(
    1,
    state.score,
    targetLevelId,
    state.ownedItems,
    state.goldWallet,
    0,
    state.completedLevels,
    state.unlockedMaxLevelId
  );
}

/**
 * Purchases an accessory or the VIP Gold Mine Ticket from the Shop using `goldWallet`.
 * If `vip_mine_ticket` is purchased, automatically unlocks and enters Level 6 (VIP Gold Mine)!
 */
export function buyLabShopItem(
  state: LabCoinArenaState,
  itemId: LabShopItemId
): {
  nextState: LabCoinArenaState;
  purchased: boolean;
  reasonVi: string;
} {
  const itemSpec = LAB_SHOP_ITEMS.find((it) => it.id === itemId);
  if (!itemSpec) {
    return { nextState: state, purchased: false, reasonVi: 'Vật phẩm không tồn tại.' };
  }

  if (state.ownedItems.includes(itemId)) {
    // If player already owns the VIP Mine Ticket and clicks it again, teleport them straight into the VIP Gold Mine!
    if (itemId === 'vip_mine_ticket' && state.levelId !== 6) {
      const entered = selectLabCityLevel(state, 6);
      return {
        nextState: entered,
        purchased: true,
        reasonVi: 'Đã dịch chuyển vào Bản Đồ HẦM MỎ HOÀNG KIM VIP!'
      };
    }
    return {
      nextState: {
        ...state,
        lastEventVi: `Bạn đã sở hữu "${itemSpec.nameVi}" rồi!`
      },
      purchased: false,
      reasonVi: 'Đã sở hữu phụ kiện này.'
    };
  }

  if (state.goldWallet < itemSpec.cost) {
    const missing = itemSpec.cost - state.goldWallet;
    const msg = `Chưa đủ Vàng mua ${itemSpec.shortNameVi}! Cần thêm ${missing.toLocaleString('en-US')} Vàng.`;
    return {
      nextState: {
        ...state,
        lastEventVi: msg
      },
      purchased: false,
      reasonVi: msg
    };
  }

  const nextWallet = state.goldWallet - itemSpec.cost;
  const nextOwned: LabShopItemId[] = [...state.ownedItems, itemId];
  const mults = computeShopMultipliers(nextOwned);

  // If the player just bought the VIP Mine Ticket, immediately transport them to the VIP Gold Mine (Level 6)!
  if (itemId === 'vip_mine_ticket') {
    const mineState = createInitialLabCoinArena(
      1,
      state.score,
      6,
      nextOwned,
      nextWallet,
      0,
      state.completedLevels,
      state.unlockedMaxLevelId
    );
    return {
      nextState: {
        ...mineState,
        lastEventVi:
          'ĐÃ SỞ HỮU VÉ HẦM MỎ VIP! Chào mừng tới HẦM MỎ HOÀNG KIM — Tiền trải thảm siêu nhiều như cho luôn!'
      },
      purchased: true,
      reasonVi: 'Mua thành công Vé Vào Hầm Mỏ VIP!'
    };
  }

  const msg = `ĐÃ MUA "${itemSpec.nameVi.toUpperCase()}"! Hệ số Vàng: x${mults.goldMultiplier} • Tốc độ: ${(mults.speedMultiplier * 100).toFixed(0)}%!`;
  return {
    nextState: {
      ...state,
      goldWallet: nextWallet,
      ownedItems: nextOwned,
      goldMultiplier: mults.goldMultiplier,
      speedMultiplier: mults.speedMultiplier,
      pickupRadiusBonus: mults.pickupRadiusBonus,
      lastEventVi: msg
    },
    purchased: true,
    reasonVi: msg
  };
}

export function stepLabCoinArena(
  state: LabCoinArenaState,
  botX: number,
  botZ: number,
  dt: number
): {
  nextState: LabCoinArenaState;
  collectedThisTick: number;
  waveCompletedThisTick: boolean;
  targetJustReachedThisTick: boolean;
} {
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  let nextComboTimer = Math.max(0, state.comboTimer - clampedDt);
  let nextCombo = nextComboTimer > 0 ? state.combo : 0;
  let nextScore = state.score;
  let nextWallet = state.goldWallet;
  let nextLevelGold = state.levelGold;
  let nextCollectedCount = state.collectedCount;
  let lastEventVi = state.lastEventVi;
  let collectedThisTick = 0;

  const distanceToShop = Math.hypot(botX - LAB_CITY_SHOP_ZONE.x, botZ - LAB_CITY_SHOP_ZONE.z);
  const distanceToPortal = Math.hypot(botX - LAB_CITY_PORTAL_ZONE.x, botZ - LAB_CITY_PORTAL_ZONE.z);
  const inShopZone = distanceToShop <= LAB_CITY_SHOP_ZONE.radius;
  const inPortalZone = distanceToPortal <= LAB_CITY_PORTAL_ZONE.radius;

  const activeBursts: LabCoinBurstEvent[] = state.bursts
    .map((b) => ({ ...b, age: b.age + clampedDt }))
    .filter((b) => b.age < b.maxAge);

  const isVipMine = state.levelId === 6;
  const hasMagnet = state.ownedItems.includes('magnet_coil') || isVipMine;
  const magnetPullRadius = isVipMine ? 7.5 : hasMagnet ? 6.5 : 0;
  const pickupRadius = 0.68 + state.pickupRadiusBonus + (isVipMine ? 0.85 : 0);

  const updatedCoins = state.coins.map((coin) => {
    if (coin.collected) return coin;
    let cx = coin.x;
    let cz = coin.z;
    let dist = Math.hypot(botX - cx, botZ - cz);

    // Magnetic attraction pulls nearby coins/gold bars smoothly toward the JetBot
    if (magnetPullRadius > 0 && dist <= magnetPullRadius && dist > 0.05) {
      const pullSpeed = isVipMine ? 16.0 : 12.0;
      const stepPull = Math.min(dist, pullSpeed * clampedDt);
      cx += ((botX - cx) / dist) * stepPull;
      cz += ((botZ - cz) / dist) * stepPull;
      dist = Math.hypot(botX - cx, botZ - cz);
    }

    if (dist <= coin.radius + pickupRadius) {
      collectedThisTick++;
      nextCombo += 1;
      nextComboTimer = 5.0;
      const comboBonus = 1 + Math.min(2.5, (nextCombo - 1) * 0.2);
      const earned = Math.round(coin.value * state.goldMultiplier * comboBonus);
      nextScore += earned;
      nextWallet += earned;
      nextLevelGold += earned;
      nextCollectedCount += 1;
      const levelSpec = getLabLevelSpec(state.levelId);
      lastEventVi =
        isVipMine
          ? `MỎ VÀNG VIP NỔ LỚN! +${earned.toLocaleString('en-US')} Vàng (Ví: ${nextWallet.toLocaleString('en-US')}$)`
          : `ĂN VÀNG x${state.goldMultiplier} (Combo x${nextCombo})! +${earned.toLocaleString('en-US')} Vàng (${nextLevelGold.toLocaleString('en-US')}/${levelSpec.targetGold.toLocaleString('en-US')})`;

      activeBursts.push({
        id: `burst-${coin.id}-${nextCollectedCount}`,
        x: cx,
        z: cz,
        age: 0,
        maxAge: 0.85,
        value: earned
      });

      return { ...coin, x: Number(cx.toFixed(2)), z: Number(cz.toFixed(2)), collected: true };
    }

    if (cx !== coin.x || cz !== coin.z) {
      return { ...coin, x: Number(cx.toFixed(2)), z: Number(cz.toFixed(2)) };
    }
    return coin;
  });

  const wasTargetReached = state.targetReached;
  const nowTargetReached = wasTargetReached || nextLevelGold >= state.targetGold;
  const targetJustReachedThisTick = !wasTargetReached && nowTargetReached;

  let nextCompletedLevels = state.completedLevels;
  if (nowTargetReached && !nextCompletedLevels.includes(state.levelId)) {
    nextCompletedLevels = [...nextCompletedLevels, state.levelId];
  }

  let nextUnlockedMaxLevelId = state.unlockedMaxLevelId;
  if (nowTargetReached && state.levelId < 5) {
    const unlockedNext = (state.levelId + 1) as LabCityLevelId;
    if (unlockedNext > nextUnlockedMaxLevelId) {
      nextUnlockedMaxLevelId = unlockedNext;
    }
  }

  if (targetJustReachedThisTick) {
    const levelSpec = getLabLevelSpec(state.levelId);
    if (state.levelId < 5) {
      const nextSpec = getLabLevelSpec((state.levelId + 1) as LabCityLevelId);
      lastEventVi = `CHÚC MỪNG ĐẠT TARGET ${levelSpec.code}! ĐÃ MỞ KHÓA ${nextSpec.code}: ${nextSpec.nameVi} — Hãy lái xe tới Điểm Dịch Chuyển (0, -13.5) và bấm [F] để sang Map mới!`;
    } else {
      lastEventVi = `CHÚC MỪNG PHÁ ĐẢO TARGET LV.5 (${levelSpec.targetGold.toLocaleString('en-US')} VÀNG)! Hãy lái xe tới Shop (0, 13.5) bấm [F] mua Vé Hầm Mỏ VIP!`;
    }
  }

  if (nextCollectedCount >= state.totalCoins && state.totalCoins > 0) {
    const levelSpec = getLabLevelSpec(state.levelId);
    const waveBonus = levelSpec.waveBonusGold * state.goldMultiplier;
    const totalNextLevelGold = nextLevelGold + waveBonus;
    const waveReachedTarget = nowTargetReached || totalNextLevelGold >= state.targetGold;
    if (waveReachedTarget && !nextCompletedLevels.includes(state.levelId)) {
      nextCompletedLevels = [...nextCompletedLevels, state.levelId];
    }
    if (waveReachedTarget && state.levelId < 5) {
      nextUnlockedMaxLevelId = Math.max(
        nextUnlockedMaxLevelId,
        (state.levelId + 1) as LabCityLevelId
      ) as LabCityLevelId;
    }

    const respawned = createInitialLabCoinArena(
      state.wave + 1,
      nextScore + waveBonus,
      state.levelId,
      state.ownedItems,
      nextWallet + waveBonus,
      totalNextLevelGold,
      nextCompletedLevels,
      nextUnlockedMaxLevelId
    );
    return {
      nextState: {
        ...respawned,
        inShopZone,
        inPortalZone,
        distanceToShop,
        distanceToPortal,
        combo: nextCombo,
        comboTimer: nextComboTimer,
        bursts: activeBursts
      },
      collectedThisTick,
      waveCompletedThisTick: true,
      targetJustReachedThisTick: targetJustReachedThisTick || (!wasTargetReached && waveReachedTarget)
    };
  }

  return {
    nextState: {
      ...state,
      unlockedMaxLevelId: nextUnlockedMaxLevelId,
      levelGold: nextLevelGold,
      targetReached: nowTargetReached,
      completedLevels: nextCompletedLevels,
      goldWallet: nextWallet,
      inShopZone,
      inPortalZone,
      distanceToShop,
      distanceToPortal,
      coins: updatedCoins,
      score: nextScore,
      collectedCount: nextCollectedCount,
      combo: nextCombo,
      comboTimer: nextComboTimer,
      bursts: activeBursts,
      lastEventVi
    },
    collectedThisTick,
    waveCompletedThisTick: false,
    targetJustReachedThisTick
  };
}

// ============================================================================
// AMBIENT SOUNDSCAPE PROFILE SELECTION & WHEEL DUST PARTICLE SIMULATION
// ============================================================================

export type AmbientSoundProfileId =
  | 'horror_wind'
  | 'city_traffic'
  | 'gold_cavern'
  | 'lab_cleanroom'
  | 'sanctuary_nature';

export interface AmbientSoundProfileSpec {
  id: AmbientSoundProfileId;
  labelVi: string;
  shortTagVi: string;
  descriptionVi: string;
  accentHex: string;
}

export const AMBIENT_SOUND_PROFILES: AmbientSoundProfileSpec[] = [
  {
    id: 'city_traffic',
    labelVi: 'Tiếng Ồn Thành Phố & Giao Thông Đô Thị',
    shortTagVi: 'Đô Thị Ồn Ào',
    descriptionVi:
      'Âm thanh rì rầm của xe cộ đại lộ, gió luồn qua các tòa cao ốc và tiếng còi xe từ xa trong thành phố thu nhỏ.',
    accentHex: '#38BDF8'
  },
  {
    id: 'horror_wind',
    labelVi: 'Gió Hú Lạnh Lẽo & Rung Chấn Hầm Ngầm',
    shortTagVi: 'Gió Hú Kinh Dị',
    descriptionVi:
      'Tiếng gió rít qua hành lang tối tăm, âm trầm hầm ngầm u ám và tiếng kim loại cót két tạo cảm giác rùng rợn.',
    accentHex: '#EF4444'
  },
  {
    id: 'gold_cavern',
    labelVi: 'Vang Vọng Hầm Mỏ Hoàng Kim VIP',
    shortTagVi: 'Hầm Mỏ Vang Vọng',
    descriptionVi:
      'Tiếng gió luồn hang động sâu kết hợp âm vang lấp lánh của tinh thể quặng vàng ròng.',
    accentHex: '#FACC15'
  },
  {
    id: 'lab_cleanroom',
    labelVi: 'Phòng Lab Robotics & Quạt Tản Nhiệt',
    shortTagVi: 'Phòng Lab 3D',
    descriptionVi:
      'Âm thanh luồng khí quạt PWM tản nhiệt êm dịu và không gian phòng thí nghiệm kỹ thuật số.',
    accentHex: '#76B900'
  },
  {
    id: 'sanctuary_nature',
    labelVi: 'Gió Rừng & Thiên Nhiên Hồi Sinh',
    shortTagVi: 'Gió Rừng Êm Dịu',
    descriptionVi:
      'Tiếng gió mát thổi qua tán cây xanh và âm hưởng bình yên khi thế giới được khôi phục ánh sáng.',
    accentHex: '#22C55E'
  }
];

export function selectAmbientSoundProfile(params: {
  appMode: 'anatomy' | 'lab' | 'horror' | 'sandbox';
  labLevelId?: LabCityLevelId;
  worldRestored?: boolean;
}): AmbientSoundProfileId {
  if (params.appMode === 'anatomy' || params.appMode === 'sandbox') {
    return 'lab_cleanroom';
  }
  if (params.appMode === 'horror') {
    return params.worldRestored ? 'sanctuary_nature' : 'horror_wind';
  }
  if (params.labLevelId === 6) {
    return 'gold_cavern';
  }
  return 'city_traffic';
}

export type WheelDustTheme =
  | 'city_asphalt'
  | 'desert_sand'
  | 'snow_frost'
  | 'gold_sparkle'
  | 'horror_ash';

export interface WheelDustParticle {
  id: string;
  wheelSide: 'left' | 'right';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  initialScale: number;
  scale: number;
  opacity: number;
  rotationSpeed: number;
  colorHex: number;
  theme: WheelDustTheme;
}

export interface WheelDustStepResult {
  particles: WheelDustParticle[];
  spawnedThisTick: number;
  nextSpawnAccum: number;
  nextSeq: number;
}

export function resolveWheelDustTheme(params: {
  appMode: 'anatomy' | 'lab' | 'horror' | 'sandbox';
  labLevelId?: LabCityLevelId;
  worldRestored?: boolean;
}): { theme: WheelDustTheme; primaryHex: number; secondaryHex: number } {
  if (params.appMode === 'horror') {
    if (params.worldRestored) {
      return { theme: 'city_asphalt', primaryHex: 0xd9f99d, secondaryHex: 0xbbf7d0 };
    }
    return { theme: 'horror_ash', primaryHex: 0x94a3b8, secondaryHex: 0x64748b };
  }
  switch (params.labLevelId) {
    case 3:
      return { theme: 'desert_sand', primaryHex: 0xfde68a, secondaryHex: 0xf59e0b };
    case 4:
      return { theme: 'snow_frost', primaryHex: 0xe0f2fe, secondaryHex: 0xbae6fd };
    case 6:
      return { theme: 'gold_sparkle', primaryHex: 0xfef08a, secondaryHex: 0xfacc15 };
    default:
      return { theme: 'city_asphalt', primaryHex: 0xcbd5e1, secondaryHex: 0x94a3b8 };
  }
}

/**
 * Pure deterministic update for 3D wheel dust clouds emitted from the left & right tires
 * whenever the JetBot drives or pivots in place.
 */
export function stepWheelDustParticles(
  existing: WheelDustParticle[],
  bot: Pick<DiffDriveState, 'x' | 'z' | 'heading' | 'linearSpeed' | 'angularSpeed'>,
  dt: number,
  options: {
    appMode: 'anatomy' | 'lab' | 'horror' | 'sandbox';
    labLevelId?: LabCityLevelId;
    worldRestored?: boolean;
    boostActive?: boolean;
    spawnAccum?: number;
    seq?: number;
    maxParticles?: number;
  }
): WheelDustStepResult {
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  const maxParticles = options.maxParticles ?? 64;
  let nextSeq = options.seq ?? 0;
  let spawnAccum = options.spawnAccum ?? 0;

  // 1. Age and advect existing dust particles
  const activeParticles: WheelDustParticle[] = [];
  for (const p of existing) {
    const nextAge = p.age + clampedDt;
    if (nextAge >= p.maxAge) continue;
    const progress = nextAge / p.maxAge;
    // Drag slows horizontal velocity while buoyant thermal/turbulence lifts dust slightly
    const drag = Math.exp(-3.2 * clampedDt);
    const vx = p.vx * drag;
    const vz = p.vz * drag;
    const vy = p.vy * Math.exp(-1.8 * clampedDt);

    const x = p.x + vx * clampedDt;
    const y = Math.max(0.03, p.y + vy * clampedDt);
    const z = p.z + vz * clampedDt;

    // Expand cloud radius and fade opacity smoothly
    const scale = p.initialScale * (1 + progress * 2.55);
    const opacity = Math.max(0, (1 - progress * progress) * 0.82);

    activeParticles.push({
      ...p,
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      z: Number(z.toFixed(4)),
      vx,
      vy,
      vz,
      age: nextAge,
      scale: Number(scale.toFixed(4)),
      opacity: Number(opacity.toFixed(4))
    });
  }

  if (options.appMode === 'anatomy') {
    return {
      particles: activeParticles,
      spawnedThisTick: 0,
      nextSpawnAccum: 0,
      nextSeq
    };
  }

  // 2. Check if wheels are rolling or skidding fast enough to kick up dust
  const absLin = Math.abs(bot.linearSpeed);
  const absAng = Math.abs(bot.angularSpeed);
  const effectiveWheelMotion = absLin + absAng * 0.42;

  if (effectiveWheelMotion < 0.14) {
    return {
      particles: activeParticles,
      spawnedThisTick: 0,
      nextSpawnAccum: 0,
      nextSeq
    };
  }

  // Emission rate scales from ~16 puffs/sec at low speed up to ~48 puffs/sec under boost
  const speedNorm = Math.min(1.6, effectiveWheelMotion / 3.2);
  const boostFactor = options.boostActive ? 1.45 : 1.0;
  const puffsPerSecondPerWheel = (12 + speedNorm * 18) * boostFactor;
  spawnAccum += clampedDt * puffsPerSecondPerWheel;

  // Ensure the very first moving tick immediately emits a pair of wheel dust puffs
  if (activeParticles.length === 0 && spawnAccum < 1.0) {
    spawnAccum = 1.0;
  }

  const { theme, primaryHex, secondaryHex } = resolveWheelDustTheme({
    appMode: options.appMode,
    labLevelId: options.labLevelId,
    worldRestored: options.worldRestored
  });

  // Forward unit vector: (sin(heading), cos(heading))
  // Right unit vector: (cos(heading), -sin(heading))
  const fwdX = Math.sin(bot.heading);
  const fwdZ = Math.cos(bot.heading);
  const rightX = Math.cos(bot.heading);
  const rightZ = -Math.sin(bot.heading);

  const moveDirSign = bot.linearSpeed >= -0.05 ? 1 : -1;
  // Tire ground contact is at lateral ±0.71m and slightly behind tire center (-0.22m along travel direction)
  const contactLongitudinalOffset = -moveDirSign * 0.22;
  const wheelLateralOffset = 0.71;

  let spawnedThisTick = 0;
  while (spawnAccum >= 1.0) {
    spawnAccum -= 1.0;
    for (const side of ['left', 'right'] as const) {
      const sideSign = side === 'left' ? -1 : 1;
      nextSeq += 1;
      spawnedThisTick += 1;

      // Deterministic pseudo-random jitter from nextSeq so tests are 100% reproducible
      const hashA = ((nextSeq * 9301 + 49297) % 233280) / 233280;
      const hashB = ((nextSeq * 4253 + 17389) % 233280) / 233280;
      const hashC = ((nextSeq * 7919 + 104729) % 233280) / 233280;

      const jitterLat = (hashA - 0.5) * 0.16;
      const jitterLong = (hashB - 0.5) * 0.16;

      const wx =
        bot.x +
        rightX * (sideSign * wheelLateralOffset + jitterLat) +
        fwdX * (contactLongitudinalOffset + jitterLong);
      const wz =
        bot.z +
        rightZ * (sideSign * wheelLateralOffset + jitterLat) +
        fwdZ * (contactLongitudinalOffset + jitterLong);

      // Eject dust backward relative to wheel motion + slight outward lateral spray + upward lift
      const backwardSpeed = (0.55 + speedNorm * 1.05) * moveDirSign;
      const outwardSpeed = sideSign * (0.2 + (hashA - 0.3) * 0.38);
      const vx = -fwdX * backwardSpeed + rightX * outwardSpeed;
      const vz = -fwdZ * backwardSpeed + rightZ * outwardSpeed;
      const vy = 0.38 + speedNorm * 0.42 + hashC * 0.25;

      const initialScale = (0.15 + speedNorm * 0.09 + hashB * 0.05) * (options.boostActive ? 1.25 : 1.0);
      const maxAge = 0.54 + hashC * 0.36 + (options.boostActive ? 0.12 : 0);

      activeParticles.push({
        id: `dust-${nextSeq}`,
        wheelSide: side,
        x: Number(wx.toFixed(4)),
        y: 0.08,
        z: Number(wz.toFixed(4)),
        vx,
        vy,
        vz,
        age: 0,
        maxAge: Number(maxAge.toFixed(3)),
        initialScale: Number(initialScale.toFixed(4)),
        scale: Number(initialScale.toFixed(4)),
        opacity: 0.8,
        rotationSpeed: (hashA - 0.5) * 6.0,
        colorHex: nextSeq % 2 === 0 ? primaryHex : secondaryHex,
        theme
      });
    }
  }

  // Keep particle count bounded for lossless 60fps performance
  const trimmed =
    activeParticles.length > maxParticles
      ? activeParticles.slice(activeParticles.length - maxParticles)
      : activeParticles;

  return {
    particles: trimmed,
    spawnedThisTick,
    nextSpawnAccum: Number(spawnAccum.toFixed(4)),
    nextSeq
  };
}

// ============================================================================
// TEMPORARY FADING GROUND FOOTPRINTS / TREAD-PRINTS IN HORROR & MAZE MODE
// ============================================================================

export const HORROR_FOOTPRINT_LIFETIME = 8.5; // Seconds before ground footprint completely fades
export const HORROR_FOOTPRINT_STRIDE_DIST = 0.38; // Meters between successive footprint stamps

export interface HorrorFootprintStamp {
  id: string;
  seq: number;
  x: number;
  z: number;
  leftX: number;
  leftZ: number;
  rightX: number;
  rightZ: number;
  heading: number;
  stepPhase: 'left' | 'right';
  age: number;
  maxAge: number;
  opacity: number;
  scale: number;
  isBoosted: boolean;
  colorHex: number;
}

export interface HorrorFootprintStepResult {
  footprints: HorrorFootprintStamp[];
  spawnedThisTick: number;
  nextSeq: number;
  lastStampX: number | null;
  lastStampZ: number | null;
  lastStampHeading: number | null;
}

/**
 * Pure deterministic update for temporary, fading footprints stamped on the ground
 * behind the JetBot when moving in Horror / Maze mode.
 */
export function stepHorrorFootprints(
  existing: HorrorFootprintStamp[],
  bot: Pick<DiffDriveState, 'x' | 'z' | 'heading' | 'linearSpeed' | 'angularSpeed'>,
  dt: number,
  options: {
    appMode: 'anatomy' | 'lab' | 'horror' | 'sandbox';
    worldRestored?: boolean;
    boostActive?: boolean;
    seq?: number;
    lastStampX?: number | null;
    lastStampZ?: number | null;
    lastStampHeading?: number | null;
    maxFootprints?: number;
    lifetimeSec?: number;
    strideDist?: number;
  }
): HorrorFootprintStepResult {
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  const maxFootprints = options.maxFootprints ?? 96;
  const lifetimeSec = options.lifetimeSec ?? HORROR_FOOTPRINT_LIFETIME;
  const strideDist = options.strideDist ?? HORROR_FOOTPRINT_STRIDE_DIST;

  let nextSeq = options.seq ?? 0;
  let lastX = options.lastStampX ?? null;
  let lastZ = options.lastStampZ ?? null;
  let lastHeading = options.lastStampHeading ?? null;

  // Outside Horror mode, clear footprints immediately
  if (options.appMode !== 'horror') {
    return {
      footprints: [],
      spawnedThisTick: 0,
      nextSeq,
      lastStampX: null,
      lastStampZ: null,
      lastStampHeading: null
    };
  }

  // 1. Age and smoothly fade existing footprints on the floor
  const activeFootprints: HorrorFootprintStamp[] = [];
  for (const fp of existing) {
    const nextAge = fp.age + clampedDt;
    if (nextAge >= fp.maxAge) continue;
    const lifeRatio = Math.max(0, 1 - nextAge / fp.maxAge);
    // Smooth nonlinear fade curve so footprints stay legible for the first 60% of life then fade out gracefully
    const opacity = Number((Math.pow(lifeRatio, 1.25) * 0.88).toFixed(4));
    const scale = Number((0.92 + lifeRatio * 0.12).toFixed(4));

    activeFootprints.push({
      ...fp,
      age: Number(nextAge.toFixed(4)),
      opacity,
      scale
    });
  }

  // 2. Check if the robot is moving or pivoting in Horror mode
  const absLin = Math.abs(bot.linearSpeed);
  const absAng = Math.abs(bot.angularSpeed);
  const isMoving = absLin > 0.12 || absAng > 0.28;

  if (!isMoving) {
    return {
      footprints: activeFootprints,
      spawnedThisTick: 0,
      nextSeq,
      lastStampX: lastX,
      lastStampZ: lastZ,
      lastStampHeading: lastHeading
    };
  }

  // Compute ground contact position slightly behind the robot's drive axle
  const fwdX = Math.sin(bot.heading);
  const fwdZ = Math.cos(bot.heading);
  const rightX = Math.cos(bot.heading);
  const rightZ = -Math.sin(bot.heading);

  const moveDirSign = bot.linearSpeed >= -0.05 ? 1 : -1;
  const rearOffset = -moveDirSign * 0.58;
  const stampCenterX = bot.x + fwdX * rearOffset;
  const stampCenterZ = bot.z + fwdZ * rearOffset;

  const distFromLast =
    lastX !== null && lastZ !== null
      ? Math.hypot(stampCenterX - lastX, stampCenterZ - lastZ)
      : Infinity;

  const headingDiff =
    lastHeading !== null
      ? Math.abs(Math.atan2(Math.sin(bot.heading - lastHeading), Math.cos(bot.heading - lastHeading)))
      : Infinity;

  const shouldStamp =
    activeFootprints.length === 0 ||
    distFromLast >= strideDist ||
    (distFromLast >= 0.12 && headingDiff >= 0.42) ||
    (absLin <= 0.15 && absAng > 0.45 && headingDiff >= 0.48);

  let spawnedThisTick = 0;
  if (shouldStamp) {
    nextSeq += 1;
    spawnedThisTick = 1;
    lastX = stampCenterX;
    lastZ = stampCenterZ;
    lastHeading = bot.heading;

    const stepPhase: 'left' | 'right' = nextSeq % 2 === 0 ? 'left' : 'right';
    const stepLeadOffset = stepPhase === 'left' ? 0.08 : -0.08;
    const lateralTrackHalfWidth = 0.68;

    const leftX =
      stampCenterX - rightX * lateralTrackHalfWidth + fwdX * stepLeadOffset;
    const leftZ =
      stampCenterZ - rightZ * lateralTrackHalfWidth + fwdZ * stepLeadOffset;

    const rightXPos =
      stampCenterX + rightX * lateralTrackHalfWidth - fwdX * stepLeadOffset;
    const rightZPos =
      stampCenterZ + rightZ * lateralTrackHalfWidth - fwdZ * stepLeadOffset;

    const colorHex = options.worldRestored
      ? 0x4ade80
      : options.boostActive
        ? 0xf97316
        : 0x22d3ee;

    activeFootprints.push({
      id: `fp-${nextSeq}`,
      seq: nextSeq,
      x: Number(stampCenterX.toFixed(4)),
      z: Number(stampCenterZ.toFixed(4)),
      leftX: Number(leftX.toFixed(4)),
      leftZ: Number(leftZ.toFixed(4)),
      rightX: Number(rightXPos.toFixed(4)),
      rightZ: Number(rightZPos.toFixed(4)),
      heading: Number(bot.heading.toFixed(4)),
      stepPhase,
      age: 0,
      maxAge: lifetimeSec,
      opacity: 0.88,
      scale: 1.04,
      isBoosted: Boolean(options.boostActive),
      colorHex
    });
  }

  const trimmed =
    activeFootprints.length > maxFootprints
      ? activeFootprints.slice(activeFootprints.length - maxFootprints)
      : activeFootprints;

  return {
    footprints: trimmed,
    spawnedThisTick,
    nextSeq,
    lastStampX: lastX,
    lastStampZ: lastZ,
    lastStampHeading: lastHeading
  };
}

// ============================================================================
// UNIVERSAL 3D SCENE LIDAR SCANNABLE OBJECT CATALOG (100% OF SCENE OBJECTS)
// ============================================================================

const LAB_PARKED_VEHICLE_SCANNABLES: ObstacleBox[] = [
  { id: 'veh_taxi_1', x: -3.5, z: -6.2, radius: 0.95, labelVi: 'Xe Taxi Đỗ' },
  { id: 'veh_sedan_1', x: 3.5, z: 6.2, radius: 0.95, labelVi: 'Xe Sedan Đỗ' },
  { id: 'veh_bus_1', x: -3.6, z: 22.0, radius: 1.25, labelVi: 'Xe Buýt Đô Thị' },
  { id: 'veh_truck_1', x: 3.6, z: -22.0, radius: 1.25, labelVi: 'Xe Tải Vận Chuyển' },
  { id: 'veh_sedan_2', x: -6.5, z: -3.5, radius: 0.95, labelVi: 'Xe Sedan Xanh' },
  { id: 'veh_taxi_2', x: 6.5, z: 3.5, radius: 0.95, labelVi: 'Xe Taxi Vàng' },
  { id: 'veh_truck_2', x: -22.0, z: -3.6, radius: 1.25, labelVi: 'Xe Tải Cam' },
  { id: 'veh_bus_2', x: 22.0, z: 3.6, radius: 1.25, labelVi: 'Xe Buýt Tím' },
  { id: 'veh_sedan_3', x: -18.5, z: 10.5, radius: 0.95, labelVi: 'Xe Hơi Đỏ' },
  { id: 'veh_sedan_4', x: 18.5, z: -10.5, radius: 0.95, labelVi: 'Xe Hơi Lục' },
  { id: 'veh_taxi_3', x: -10.5, z: -18.5, radius: 0.95, labelVi: 'Xe Taxi Khu Phố' },
  { id: 'veh_sedan_5', x: 10.5, z: 18.5, radius: 0.95, labelVi: 'Xe Hơi Lam' },
  { id: 'veh_bus_3', x: -29.0, z: -14.0, radius: 1.25, labelVi: 'Xe Buýt Ngoại Ô' },
  { id: 'veh_truck_3', x: 29.0, z: 14.0, radius: 1.25, labelVi: 'Xe Tải Hạng Nặng' }
];

const LAB_STREET_TREE_COORDS: [number, number][] = [
  [-5.5, -5.0], [5.5, -5.0], [-5.5, 5.0], [5.5, 5.0],
  [-11.5, -9.5], [11.5, -9.5], [-11.5, 9.5], [11.5, 9.5],
  [-19.5, -19.5], [19.5, -19.5], [-19.5, 19.5], [19.5, 19.5],
  [-28.5, -5.5], [28.5, -5.5], [-28.5, 5.5], [28.5, 5.5],
  [-5.5, -28.5], [5.5, -28.5], [-5.5, 28.5], [5.5, 28.5],
  [-21.5, -28.5], [21.5, -28.5], [-21.5, 28.5], [21.5, 28.5],
  [-32.5, -19.5], [32.5, -19.5], [-32.5, 19.5], [32.5, 19.5]
];

const LAB_SUBURBAN_HOUSE_COORDS: [number, number][] = [
  [-13.5, -21.5], [13.5, -21.5], [-13.5, 21.5], [13.5, 21.5],
  [-21.5, -13.5], [21.5, -13.5], [-21.5, 13.5], [21.5, 13.5],
  [-32.0, -11.5], [32.0, -11.5], [-32.0, 11.5], [32.0, 11.5]
];

const LAB_BENCH_COORDS: [number, number][] = [
  [-4.2, -9.2], [4.2, -9.2], [-4.2, 9.2], [4.2, 9.2], [-9.2, -4.2], [9.2, 4.2]
];

const LAB_TRAFFIC_LIGHT_COORDS: [number, number][] = [
  [-3.1, -3.1], [3.1, -3.1], [-3.1, 3.1], [3.1, 3.1]
];

/**
 * Returns a comprehensive list of ALL 3D objects in the Lab City / VIP Gold Mine scene
 * so that the RPLIDAR 360° laser scans every single object (buildings, Shop Pavilion,
 * Teleport Portal Gate, parked vehicles, houses, street trees, park benches, traffic lights,
 * streetlamps, level-specific mega-landmarks, and uncollected 3D Gold Coins/Bullion Bars).
 */
export function getAllScannableLabObjects(
  levelId: LabCityLevelId = 1,
  coins: LabGoldCoin[] = []
): ObstacleBox[] {
  const all: ObstacleBox[] = [...getObstaclesForLabLevel(levelId)];

  // 1. Physical 3D Shop Pavilion Kiosk & 4 Corner Columns at (0, 13.5)
  all.push(
    { id: 'shop_pavilion_kiosk', x: LAB_CITY_SHOP_ZONE.x, z: LAB_CITY_SHOP_ZONE.z, radius: 1.65, labelVi: 'Trạm Shop Nâng Cấp' },
    { id: 'shop_pillar_nw', x: -2.7, z: 15.3, radius: 0.36, labelVi: 'Cột Mái Vòm Shop' },
    { id: 'shop_pillar_ne', x: 2.7, z: 15.3, radius: 0.36, labelVi: 'Cột Mái Vòm Shop' },
    { id: 'shop_pillar_sw', x: -2.7, z: 11.7, radius: 0.36, labelVi: 'Cột Mái Vòm Shop' },
    { id: 'shop_pillar_se', x: 2.7, z: 11.7, radius: 0.36, labelVi: 'Cột Mái Vòm Shop' }
  );

  // 2. Physical 3D Teleport Portal Gate Archway Pillars & Core at (0, -13.5)
  all.push(
    { id: 'portal_gate_core', x: LAB_CITY_PORTAL_ZONE.x, z: LAB_CITY_PORTAL_ZONE.z, radius: 0.95, labelVi: 'Cổng Dịch Chuyển Map' },
    { id: 'portal_pillar_west', x: -3.35, z: -13.5, radius: 0.65, labelVi: 'Trụ Cổng Dịch Chuyển' },
    { id: 'portal_pillar_east', x: 3.35, z: -13.5, radius: 0.65, labelVi: 'Trụ Cổng Dịch Chuyển' }
  );

  // 3. Central 3-Color Traffic Light Poles
  LAB_TRAFFIC_LIGHT_COORDS.forEach(([tx, tz], idx) => {
    all.push({
      id: `traffic_light_${idx + 1}`,
      x: tx,
      z: tz,
      radius: 0.32,
      labelVi: 'Cột Đèn Giao Thông'
    });
  });

  // 4. Boulevard Streetlamp Poles
  let lampIdx = 0;
  for (const pos of [-28, -21, -8, 8, 21, 28]) {
    lampIdx += 1;
    all.push({
      id: `streetlamp_ns_${lampIdx}`,
      x: 2.85,
      z: pos,
      radius: 0.28,
      labelVi: 'Cột Đèn Đường'
    });
    all.push({
      id: `streetlamp_ew_${lampIdx}`,
      x: pos,
      z: 2.85,
      radius: 0.28,
      labelVi: 'Cột Đèn Đường'
    });
  }

  // 5. Roadside Park Benches
  LAB_BENCH_COORDS.forEach(([bx, bz], idx) => {
    all.push({
      id: `park_bench_${idx + 1}`,
      x: bx,
      z: bz,
      radius: 0.55,
      labelVi: 'Ghế Công Viên'
    });
  });

  // 6. Urban Vehicles, Street Trees & Cozy Suburban Houses (Levels 1..5)
  if (levelId !== 6) {
    all.push(...LAB_PARKED_VEHICLE_SCANNABLES);

    LAB_STREET_TREE_COORDS.forEach(([tx, tz], idx) => {
      all.push({
        id: `street_tree_${idx + 1}`,
        x: tx,
        z: tz,
        radius: 0.85,
        labelVi: 'Cây Xanh Đô Thị'
      });
    });

    LAB_SUBURBAN_HOUSE_COORDS.forEach(([hx, hz], idx) => {
      all.push({
        id: `suburban_house_${idx + 1}`,
        x: hx,
        z: hz,
        radius: 1.55,
        labelVi: 'Nhà Phố Dân Cư'
      });
    });
  }

  // 7. Level-Specific Signature Mega-Landmarks
  if (levelId === 2) {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + 0.18;
      const rad = 33.5;
      all.push({
        id: `lv2_cargo_container_${i + 1}`,
        x: Number((Math.cos(ang) * rad).toFixed(2)),
        z: Number((Math.sin(ang) * rad).toFixed(2)),
        radius: 1.45,
        labelVi: 'Container Cảng Biển'
      });
    }
  } else if (levelId === 3) {
    const pyrCoords: [number, number][] = [
      [-31, -31], [31, -31], [-31, 31], [31, 31]
    ];
    pyrCoords.forEach(([px, pz], idx) => {
      all.push({
        id: `lv3_desert_pyramid_${idx + 1}`,
        x: px,
        z: pz,
        radius: 4.8,
        labelVi: 'Kim Tự Tháp Cổ'
      });
    });
  } else if (levelId === 4) {
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + 0.15;
      const rad = 33.0;
      all.push({
        id: `lv4_ice_spire_${i + 1}`,
        x: Number((Math.cos(ang) * rad).toFixed(2)),
        z: Number((Math.sin(ang) * rad).toFixed(2)),
        radius: 1.25,
        labelVi: 'Tháp Tinh Thể Băng'
      });
    }
  } else if (levelId === 5) {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.25;
      const rad = 33.0;
      all.push({
        id: `lv5_mars_biodome_${i + 1}`,
        x: Number((Math.cos(ang) * rad).toFixed(2)),
        z: Number((Math.sin(ang) * rad).toFixed(2)),
        radius: 2.5,
        labelVi: 'Vòm Sinh Quyển Sao Hỏa'
      });
    }
  } else if (levelId === 6) {
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const rad = 30.5;
      all.push({
        id: `lv6_gold_cluster_${i + 1}`,
        x: Number((Math.cos(ang) * rad).toFixed(2)),
        z: Number((Math.sin(ang) * rad).toFixed(2)),
        radius: 1.5,
        labelVi: 'Cụm Tinh Thể Vàng Ròng'
      });
    }
  }

  // 8. Uncollected 3D Gold Coins & Bullion Bars
  for (const coin of coins) {
    if (!coin.collected) {
      all.push({
        id: `scannable_${coin.id}`,
        x: coin.x,
        z: coin.z,
        radius: coin.value >= 30 ? 0.52 : 0.38,
        labelVi: coin.value >= 30 ? 'Thỏi Vàng Ròng' : 'Đồng Xu Vàng'
      });
    }
  }

  return all;
}

const SANCTUARY_HOUSE_COORDS: [number, number][] = [
  [-12.5, 14.0], [13.5, 13.5], [-14.0, -6.0], [14.5, -7.5], [0.0, -14.5], [-7.5, 3.5]
];

const SANCTUARY_TREE_COORDS: [number, number][] = [
  [-8.5, 16.5], [8.5, 16.5], [-19.5, 16.5], [19.5, 16.5],
  [-19.5, 2.0], [19.5, 1.0], [-5.5, 10.5], [6.5, 10.0],
  [-10.5, -1.5], [10.5, -1.5], [-4.5, -7.5], [5.5, -7.5],
  [-19.5, -12.5], [19.5, -13.5], [-9.5, -19.5], [8.5, -19.5],
  [-2.5, 16.0], [3.5, 15.5], [-15.0, 6.0], [15.0, 2.5],
  [-12.0, -13.0], [12.0, -14.0], [0.0, 7.0], [0.0, -4.0]
];

/**
 * Returns ALL structural/environmental 3D objects in Horror & Maze mode so that every object
 * (pillars/maze walls, stealth hiding alcoves, extraction portal archway, and even Sanctuary
 * trees & cottages when the world is restored) can be scanned by the RPLIDAR 360°.
 */
export function getAllScannableHorrorObjects(
  horrorState: Pick<HorrorGameState, 'difficulty' | 'worldRestored' | 'extractionPoint'>
): ObstacleBox[] {
  const all: ObstacleBox[] = [];

  // Extraction Portal Archway Pillars & Core
  const extPt = horrorState.extractionPoint;
  all.push(
    { id: 'extraction_arch_west', x: extPt.x - 1.9, z: extPt.z, radius: 0.38, labelVi: 'Trụ Cổng Thoát Hiểm' },
    { id: 'extraction_arch_east', x: extPt.x + 1.9, z: extPt.z, radius: 0.38, labelVi: 'Trụ Cổng Thoát Hiểm' },
    { id: 'extraction_portal_core', x: extPt.x, z: extPt.z, radius: 0.65, labelVi: 'Tâm Cổng Thoát Hiểm' }
  );

  if (horrorState.worldRestored) {
    SANCTUARY_HOUSE_COORDS.forEach(([hx, hz], idx) => {
      all.push({
        id: `sanctuary_house_${idx + 1}`,
        x: hx,
        z: hz,
        radius: 1.55,
        labelVi: 'Ngôi Nhà Bình Minh'
      });
    });
    SANCTUARY_TREE_COORDS.forEach(([tx, tz], idx) => {
      all.push({
        id: `sanctuary_tree_${idx + 1}`,
        x: tx,
        z: tz,
        radius: 0.85,
        labelVi: 'Cây Xanh Bình Minh'
      });
    });
    return all;
  }

  if (horrorState.difficulty === 'maze') {
    all.push(...MAZE_OBSTACLES);
    for (const alc of MAZE_ALCOVES) {
      all.push({
        id: `scannable_${alc.id}`,
        x: alc.x,
        z: alc.z,
        radius: alc.radius * 0.85,
        labelVi: 'Hốc Trốn An Toàn'
      });
    }
  } else {
    all.push(...HORROR_OBSTACLES);
  }

  return all;
}





