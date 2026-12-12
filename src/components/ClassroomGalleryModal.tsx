import React, { useState } from 'react';
import { X, Camera, Cpu, ChevronLeft, ChevronRight } from 'lucide-react';
import { JETBOT_PARTS, type PartId } from '../sim/jetbotLogic';

interface ClassroomGalleryModalProps {
  isOpen: boolean;
  initialPartId: PartId | null;
  onClose: () => void;
  onSelectPartIn3D: (partId: PartId) => void;
}

export const ALL_CLASSROOM_PHOTOS = [
  {
    url: '/assets/aistudio/1793002792593_4300942544876249387_g1809629514897665670_f2ab4833059e738400ebe62d8ab2c982_444f1436.jpg',
    title: 'Góc nhìn 3/4 toàn cảnh NVIDIA JetBot Nano thực tế tại lớp',
    partId: 'chassis' as PartId,
    desc: 'Thấy rõ đĩa nhôm Anodized xanh lá tròn, bánh xe địa hình mâm xanh dương, Camera CSI cáp dẹt và tháp RPLIDAR trên đỉnh.'
  },
  {
    url: '/assets/aistudio/1793002792538_4300942544876249387_g1809629514897665670_f231b354968564a46aeb63ed023d0d5a_cea5cb11.jpg',
    title: 'Cận cảnh mặt trước: Camera CSI IMX219 & Bánh đa hướng trước',
    partId: 'camera_csi' as PartId,
    desc: 'Ống kính góc rộng 160° gắn trên giá đỡ nhôm xanh lá, cáp dẹt AWM 20706 105C 60V VW-1 và bánh mắt trâu xoay 360° dưới gầm.'
  },
  {
    url: '/assets/aistudio/1793002792638_4300942544876249387_g1809629514897665670_d0576df099c9cae7c51919a744a316d0_196b6259.jpg',
    title: 'Bo mạch chủ NVIDIA Jetson Nano & Quạt tản nhiệt PWM',
    partId: 'jetson_nano' as PartId,
    desc: 'Nhìn từ trên xuống khi tháo tầng LIDAR: Tản nhiệt nhôm đen, quạt làm mát 40mm, dây nguồn đỏ-vàng-đen và hàng chân 40-pin GPIO.'
  },
  {
    url: '/assets/aistudio/1793002792562_4300942544876249387_g1809629514897665670_7de1e60469daa55ac7bab65316179317_e58ec011.jpg',
    title: 'Cảm biến Laser 360° Slamtec RPLIDAR A1M8 tầng trên cùng',
    partId: 'rplidar' as PartId,
    desc: 'Tháp quét laser xoay 360° bằng dây đai gắn trên tấm mica đen thông qua 4 trụ đồng lục giác cao.'
  },
  {
    url: '/assets/aistudio/1793002792682_4300942544876249387_g1809629514897665670_736b3d6ab0368c00759f4b7a4ba23963_f5138da6.jpg',
    title: 'Hệ thống truyền động dưới gầm: 2 Động cơ DC & 2 Bánh đa hướng',
    partId: 'drive_motors' as PartId,
    desc: 'Cấu trúc truyền động vi sai (Differential Drive) với 2 mô-tơ DC hộp số kim loại đối xứng và 2 bánh tự lựa đầu-đuôi.'
  },
  {
    url: '/assets/aistudio/1793002792648_4300942544876249387_g1809629514897665670_3b68ada3bdac7eb941a0eec95c2f7b37_4160995a.jpg',
    title: 'Bánh xe cao su gai địa hình mâm nhôm Anodized xanh dương',
    partId: 'drive_motors' as PartId,
    desc: 'Lốp cao su có vân gai bám đường tốt kèm mâm hợp kim nhôm màu xanh dương và hộp pin dưới gầm.'
  },
  {
    url: '/assets/aistudio/1793002792659_4300942544876249387_g1809629514897665670_3dd444a5d04d3c340680c6e30519fd15_2f35be72.jpg',
    title: 'Cụm cổng kết nối I/O phía sau của Jetson Nano & Mạch mở rộng',
    partId: 'expansion_power' as PartId,
    desc: '4 cổng USB 3.0 xanh dương, cổng mạng Gigabit Ethernet RJ45, HDMI/DisplayPort và công tắc gạt nguồn ON/OFF.'
  },
  {
    url: '/assets/aistudio/1793002792615_4300942544876249387_g1809629514897665670_f8dc6ff910d749c545515b3026a6daca_d4e166ae.jpg',
    title: 'Cặp Ăng-ten WiFi băng tần kép gắn ở 2 góc sau mâm nhôm',
    partId: 'wifi_antennas' as PartId,
    desc: 'Thu phát sóng WiFi 2.4GHz/5GHz phục vụ điều khiển từ xa qua JupyterLab và truyền luồng video Camera CSI.'
  }
];

export const ClassroomGalleryModal: React.FC<ClassroomGalleryModalProps> = ({
  isOpen,
  initialPartId,
  onClose,
  onSelectPartIn3D
}) => {
  const initialIdx = initialPartId
    ? Math.max(
        0,
        ALL_CLASSROOM_PHOTOS.findIndex((p) => p.partId === initialPartId)
      )
    : 0;
  const [activeIndex, setActiveIndex] = useState(initialIdx);

  if (!isOpen) return null;

  const currentPhoto = ALL_CLASSROOM_PHOTOS[activeIndex] || ALL_CLASSROOM_PHOTOS[0];
  const matchedPart = JETBOT_PARTS.find((p) => p.id === currentPhoto.partId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
      <div className="bg-[#0B101A] border border-slate-700 rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#070A0F]">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-[#76B900]" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Tư Liệu Ảnh Chụp Robot JetBot Thực Tế Tại Lớp (CMU 10A)
              </h2>
              <p className="text-xs text-slate-400">
                Đối chiếu trực tiếp linh kiện thật ngoài đời với mô hình 3D tương tác & giáo trình CS2N
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-0 flex-1 overflow-y-auto">
          {/* Main Photo Viewer */}
          <div className="md:col-span-7 bg-black flex flex-col items-center justify-center relative min-h-[320px] p-4">
            <img
              src={currentPhoto.url}
              alt={currentPhoto.title}
              className="max-h-[380px] w-auto object-contain rounded border border-slate-800"
            />
            <div className="flex items-center justify-between w-full mt-3 px-2">
              <button
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + ALL_CLASSROOM_PHOTOS.length) % ALL_CLASSROOM_PHOTOS.length)
                }
                className="flex items-center gap-1 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Ảnh trước
              </button>
              <span className="text-xs font-mono-tech text-slate-400">
                Ảnh {activeIndex + 1} / {ALL_CLASSROOM_PHOTOS.length}
              </span>
              <button
                onClick={() => setActiveIndex((prev) => (prev + 1) % ALL_CLASSROOM_PHOTOS.length)}
                className="flex items-center gap-1 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Ảnh tiếp <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Info & Thumbnail Strip */}
          <div className="md:col-span-5 p-5 flex flex-col justify-between border-l border-slate-800">
            <div>
              <div className="text-xs font-mono-tech uppercase text-[#76B900] mb-1">
                {matchedPart?.code} — {matchedPart?.cs2nModule}
              </div>
              <h3 className="font-display text-lg font-bold text-white mb-2">{currentPhoto.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed mb-4">{currentPhoto.desc}</p>

              {matchedPart && (
                <div className="bg-[#070A0F] border border-slate-800 rounded-lg p-3.5 mb-4">
                  <div className="text-xs font-semibold text-slate-200 mb-2">
                    Thông số kỹ thuật CS2N ({matchedPart.nameVi}):
                  </div>
                  <div className="space-y-1.5">
                    {matchedPart.specs.map((sp, i) => (
                      <div key={i} className="flex justify-between text-xs border-b border-slate-800/60 pb-1">
                        <span className="text-slate-400">{sp.label}:</span>
                        <span className="text-slate-200 font-mono-tech text-right ml-2">{sp.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-xs font-semibold text-slate-400 mb-2">Chọn nhanh góc chụp thực tế:</div>
              <div className="grid grid-cols-4 gap-2">
                {ALL_CLASSROOM_PHOTOS.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-14 rounded overflow-hidden border-2 transition-all cursor-pointer ${
                      idx === activeIndex ? 'border-[#76B900] scale-105' : 'border-slate-800 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {matchedPart && (
              <button
                onClick={() => {
                  onSelectPartIn3D(matchedPart.id);
                  onClose();
                }}
                className="mt-4 w-full py-2.5 px-4 rounded-lg bg-[#76B900] hover:bg-[#86d104] text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Cpu className="w-4 h-4" />
                 Định Vị Linh Kiện Này Trên Mô Hình 3D
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
