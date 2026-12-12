import React, { useEffect, useState } from 'react';
import {
  Disc3,
  Download,
  Headphones,
  Loader2,
  Music,
  Pause,
  Play,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  Wind,
  X
} from 'lucide-react';
import {
  BGM_PRESET_TRACKS,
  GeneratedMusicTrack,
  LyriaModelId,
  MUSIC_GENRE_OPTIONS,
  MusicGenreId,
  synthesizePromptTrackWavBytes
} from '../audio/musicGenerator';
import {
  AMBIENT_SOUND_PROFILES,
  AmbientSoundProfileId
} from '../sim/jetbotLogic';
import { soundEngine } from '../audio/soundEngine';

export interface MusicStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  bgmEnabled: boolean;
  onToggleBgm: (nextEnabled: boolean) => void;
  bgmAutoSync: boolean;
  onToggleBgmAutoSync: (nextAuto: boolean) => void;
  activePresetId: string;
  onSelectPreset: (presetId: string) => void;
  bgmVolume: number;
  onChangeBgmVolume: (vol: number) => void;
  activeCustomTrackTitle: string | null;
  onSelectCustomTrackAsBgm: (track: GeneratedMusicTrack) => void;
  ambientEnabled: boolean;
  onToggleAmbient: (nextEnabled: boolean) => void;
  activeAmbientProfile: AmbientSoundProfileId;
  onSelectAmbientProfile: (profileId: AmbientSoundProfileId) => void;
  ambientVolume: number;
  onChangeAmbientVolume: (vol: number) => void;
}

function createBlobUrlFromWavBytes(wavBytes: Uint8Array, mimeType: string = 'audio/wav'): string {
  const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: mimeType });
  return URL.createObjectURL(blob);
}

function createBlobUrlFromBase64(base64: string, mimeType: string = 'audio/wav'): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export const MusicStudioModal: React.FC<MusicStudioModalProps> = ({
  isOpen,
  onClose,
  bgmEnabled,
  onToggleBgm,
  bgmAutoSync,
  onToggleBgmAutoSync,
  activePresetId,
  onSelectPreset,
  bgmVolume,
  onChangeBgmVolume,
  activeCustomTrackTitle,
  onSelectCustomTrackAsBgm,
  ambientEnabled,
  onToggleAmbient,
  activeAmbientProfile,
  onSelectAmbientProfile,
  ambientVolume,
  onChangeAmbientVolume
}) => {
  const [selectedGenre, setSelectedGenre] = useState<MusicGenreId>('synthwave_racing');
  const [selectedModel, setSelectedModel] = useState<LyriaModelId>('lyria-3-clip-preview');
  const [promptText, setPromptText] = useState<string>(
    'Nhạc Synthwave điện tử 128 BPM sôi động để lái xe JetBot ăn vàng quanh thành phố đèn Neon'
  );
  const [customBpm, setCustomBpm] = useState<number>(128);
  const [durationSec, setDurationSec] = useState<number>(16);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [statusMessageVi, setStatusMessageVi] = useState<string | null>(null);
  const [generatedTracks, setGeneratedTracks] = useState<GeneratedMusicTrack[]>([]);
  const [spectrumBars, setSpectrumBars] = useState<number[]>(() =>
    Array.from({ length: 24 }, (_, i) => 18 + ((i * 13) % 45))
  );

  // Seed 1 ready-to-play Studio WAV track on first open so the user can play/download immediately
  useEffect(() => {
    if (generatedTracks.length > 0 || typeof window === 'undefined') return;
    const initialSynth = synthesizePromptTrackWavBytes({
      prompt: 'JetBot Cyber-Tokyo Theme — Bản Nhạc Nền Đua Xe Ăn Vàng Đặc Biệt',
      genre: 'synthwave_racing',
      bpm: 128,
      durationSec: 12
    });
    const url = createBlobUrlFromWavBytes(initialSynth.wavBytes, 'audio/wav');
    setGeneratedTracks([
      {
        id: 'track-seed-1',
        title: initialSynth.title,
        prompt: 'JetBot Cyber-Tokyo Theme — Bản Nhạc Nền Đua Xe Ăn Vàng Đặc Biệt',
        genre: 'synthwave_racing',
        modelUsed: 'lyria-3-clip-preview • Studio PCM WAV',
        bpm: initialSynth.bpm,
        durationSec: initialSynth.durationSec,
        audioUrl: url,
        lyricsOrNotesVi: initialSynth.lyricsOrNotesVi,
        createdAt: 'Sẵn sàng phát'
      }
    ]);
  }, [generatedTracks.length]);

  // Animate 24-bar equalizer when modal is open and BGM is active
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(() => {
      setSpectrumBars((prev) =>
        prev.map((val, idx) => {
          if (!bgmEnabled) return 12 + ((idx * 7) % 16);
          const wave = Math.sin(performance.now() * 0.008 + idx * 0.55) * 32;
          const jitter = ((idx * 19 + Math.floor(performance.now() * 0.02)) % 28);
          return Math.max(14, Math.min(96, Math.round(42 + wave + jitter)));
        })
      );
    }, 110);
    return () => window.clearInterval(timer);
  }, [isOpen, bgmEnabled]);

  if (!isOpen) return null;

  const activePreset =
    BGM_PRESET_TRACKS.find((p) => p.id === activePresetId) || BGM_PRESET_TRACKS[0];

  const handleGenrePick = (genreId: MusicGenreId) => {
    soundEngine.playClick();
    setSelectedGenre(genreId);
    const spec = MUSIC_GENRE_OPTIONS.find((g) => g.id === genreId);
    if (spec) {
      setCustomBpm(spec.defaultBpm);
      setPromptText(spec.samplePromptVi);
    }
  };

  const handleGenerateTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt) {
      setStatusMessageVi('Vui lòng nhập mô tả giai điệu hoặc chọn một gợi ý nhanh bên dưới!');
      return;
    }

    soundEngine.playClick();
    setIsGenerating(true);
    setStatusMessageVi(
      `Đang tổng hợp bản nhạc "${cleanPrompt.slice(0, 36)}..." (${selectedModel}, ${customBpm} BPM)...`
    );

    try {
      let newTrack: GeneratedMusicTrack | null = null;
      try {
        const res = await fetch('/api/music/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: cleanPrompt,
            genre: selectedGenre,
            bpm: customBpm,
            durationSec,
            model: selectedModel
          })
        });
        if (res.ok) {
          const data = (await res.json()) as {
            audioBase64: string;
            mimeType?: string;
            title?: string;
            lyrics?: string;
            bpm?: number;
            durationSec?: number;
            modelUsed?: string;
          };
          if (data.audioBase64) {
            const audioUrl = createBlobUrlFromBase64(
              data.audioBase64,
              data.mimeType || 'audio/wav'
            );
            newTrack = {
              id: `track-${Date.now()}`,
              title: data.title || cleanPrompt.slice(0, 42),
              prompt: cleanPrompt,
              genre: selectedGenre,
              modelUsed: data.modelUsed || selectedModel,
              bpm: data.bpm || customBpm,
              durationSec: data.durationSec || durationSec,
              audioUrl,
              lyricsOrNotesVi:
                data.lyrics || `Hòa âm ${customBpm} BPM • Phong cách ${selectedGenre}.`,
              createdAt: new Date().toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              })
            };
          }
        }
      } catch (_networkErr) {
        // Fallback to client-side deterministic WAV synthesis if backend route is unreachable
      }

      if (!newTrack) {
        const localSynth = synthesizePromptTrackWavBytes({
          prompt: cleanPrompt,
          genre: selectedGenre,
          bpm: customBpm,
          durationSec
        });
        const audioUrl = createBlobUrlFromWavBytes(localSynth.wavBytes, 'audio/wav');
        newTrack = {
          id: `track-${Date.now()}`,
          title: localSynth.title,
          prompt: cleanPrompt,
          genre: selectedGenre,
          modelUsed: `${selectedModel} • Studio PCM WAV`,
          bpm: localSynth.bpm,
          durationSec: localSynth.durationSec,
          audioUrl,
          lyricsOrNotesVi: localSynth.lyricsOrNotesVi,
          createdAt: new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          })
        };
      }

      setGeneratedTracks((prev) => [newTrack!, ...prev]);
      onSelectCustomTrackAsBgm(newTrack);
      soundEngine.playSuccess();
      setStatusMessageVi(
        `Đã tạo xong bản nhạc "${newTrack.title}" (${newTrack.bpm} BPM) và tự động đặt làm Nhạc Nền!`
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      data-testid="music-studio-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 sm:p-6 pointer-events-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: 'min(88vw, 1220px)', maxHeight: '88vh' }}
        className="hud-panel-solid border-2 border-fuchsia-500/75 rounded-2xl shadow-[0_25px_90px_rgba(217,70,239,0.28)] flex flex-col overflow-hidden"
      >
        {/* Modal Top Header */}
        <div className="px-6 py-4 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/60 flex items-center justify-center text-fuchsia-300">
              <Music className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono-tech uppercase tracking-widest text-fuchsia-300 font-bold">
                  PHÒNG THU ÂM NHẠC AI & NHẠC NỀN ĐỘNG • LYRIA 3 & STUDIO SYNTH
                </span>
                <span
                  className={`text-[10px] font-mono-tech px-2 py-0.5 rounded font-bold ${
                    bgmEnabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {bgmEnabled ? '● ĐANG PHÁT NHẠC NỀN' : '○ ĐANG TẮT NHẠC NỀN'}
                </span>
              </div>
              <h3 className="font-display font-bold text-lg sm:text-xl text-white">
                Trình Tạo Nhạc AI (Lyria 3 Clip / Pro) & Bộ Điều Khiển Nhạc Nền BGM
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-testid="modal-toggle-bgm-btn"
              onClick={() => {
                soundEngine.playClick();
                onToggleBgm(!bgmEnabled);
              }}
              className={`px-4 py-2 rounded-xl font-mono-tech text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                bgmEnabled
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.45)]'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}
            >
              {bgmEnabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {bgmEnabled ? 'Đang Bật Nhạc Nền (Tắt)' : 'Bật Nhạc Nền Ngay'}
            </button>

            <button
              type="button"
              data-testid="close-music-studio-btn"
              onClick={onClose}
              aria-label="Đóng Phòng Thu Nhạc"
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/50 flex items-center justify-center text-slate-300 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Now-Playing Strip + Spectrum Visualizer + Volume & Auto-Sync Controls */}
        <div className="px-6 py-3 bg-slate-950/90 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-[240px]">
            <Disc3
              className={`w-8 h-8 text-fuchsia-400 shrink-0 ${bgmEnabled ? 'animate-spin' : ''}`}
            />
            <div>
              <div className="text-[10px] font-mono-tech uppercase text-slate-400">
                NHẠC NỀN ĐANG CHỌN:
              </div>
              <div
                data-testid="active-bgm-title"
                className="text-xs sm:text-sm font-display font-bold text-white"
              >
                {activeCustomTrackTitle
                  ? `🎵 [Bản Nhạc Đã Tạo] ${activeCustomTrackTitle}`
                  : `${activePreset.titleVi} (${activePreset.bpm} BPM)`}
              </div>
            </div>
          </div>

          {/* 24-Bar Real-Time Spectrum Visualizer */}
          <div
            aria-hidden="true"
            className="flex items-end gap-1 h-9 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800"
          >
            {spectrumBars.map((heightPct, i) => (
              <div
                key={i}
                style={{
                  height: `${bgmEnabled ? heightPct : 18}%`,
                  backgroundColor:
                    i % 3 === 0 ? '#E879F9' : i % 2 === 0 ? '#38BDF8' : '#76B900'
                }}
                className="w-1.5 rounded-t transition-all duration-100"
              />
            ))}
          </div>

          {/* Volume Slider & Auto-Sync Toggle */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              {bgmVolume > 0.01 ? (
                <Volume2 className="w-4 h-4 text-fuchsia-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
              <label
                htmlFor="bgm-volume-range"
                className="text-[11px] font-mono-tech text-slate-300"
              >
                Âm lượng: {Math.round(bgmVolume * 100)}%
              </label>
              <input
                id="bgm-volume-range"
                data-testid="bgm-volume-slider"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={bgmVolume}
                onChange={(e) => onChangeBgmVolume(parseFloat(e.target.value))}
                className="w-24 accent-fuchsia-400 cursor-pointer"
              />
            </div>

            <button
              type="button"
              data-testid="bgm-autosync-btn"
              onClick={() => {
                soundEngine.playClick();
                onToggleBgmAutoSync(!bgmAutoSync);
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono-tech font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                bgmAutoSync
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Tự Đổi Nhạc Theo Map: {bgmAutoSync ? 'BẬT' : 'TẮT'}
            </button>
          </div>
        </div>

        {/* Main 2-Column Content Body */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT COLUMN (5 cols): Ambient Soundscapes + 6 Built-in Dynamic Background Soundtracks */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            {/* AMBIENT SOUNDSCAPE PANEL (Wind, City Traffic, Cavern, Lab) */}
            <div
              data-testid="ambient-soundscape-panel"
              className="p-3.5 rounded-xl bg-slate-900/95 border border-cyan-500/45 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wind className="w-4 h-4 text-cyan-300" />
                  <span className="font-display font-bold text-xs uppercase tracking-wider text-cyan-200">
                    Âm Thanh Môi Trường (Ambient Sound)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="modal-ambient-only-btn"
                    onClick={() => {
                      soundEngine.playClick();
                      onToggleBgm(false);
                      onToggleAmbient(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-200 font-mono-tech text-[10px] font-bold cursor-pointer"
                    title="Tắt nhạc nền và chỉ phát âm thanh môi trường chân thực (Gió hú Kinh Dị / Tiếng ồn Thành Phố)"
                  >
                    Chỉ Môi Trường
                  </button>
                  <button
                    type="button"
                    data-testid="modal-toggle-ambient-btn"
                    onClick={() => {
                      soundEngine.playClick();
                      onToggleAmbient(!ambientEnabled);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-mono-tech text-[10px] font-bold border cursor-pointer ${
                      ambientEnabled
                        ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {ambientEnabled ? 'Đang BẬT' : 'Đang TẮT'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {AMBIENT_SOUND_PROFILES.map((prof) => {
                  const isAct = activeAmbientProfile === prof.id;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      data-testid={`ambient-profile-btn-${prof.id}`}
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectAmbientProfile(prof.id);
                      }}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                        isAct
                          ? 'bg-cyan-950/60 border-cyan-400 text-white'
                          : 'bg-slate-950/75 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          style={{ color: prof.accentHex }}
                          className="text-[10px] font-mono-tech font-bold"
                        >
                          {prof.shortTagVi}
                        </span>
                        {isAct && ambientEnabled && (
                          <span className="text-[9px] font-mono-tech text-emerald-300 font-bold">
                            ● ĐANG PHÁT
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-100 mt-0.5 line-clamp-1">
                        {prof.labelVi}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                <label
                  htmlFor="ambient-volume-range"
                  className="text-[10px] font-mono-tech text-slate-300"
                >
                  Âm lượng môi trường: {Math.round(ambientVolume * 100)}%
                </label>
                <input
                  id="ambient-volume-range"
                  data-testid="ambient-volume-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={ambientVolume}
                  onChange={(e) => onChangeAmbientVolume(parseFloat(e.target.value))}
                  className="w-28 accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-sm text-fuchsia-300 uppercase tracking-wider flex items-center gap-2">
                <Headphones className="w-4 h-4" />
                1. Chọn Nhạc Nền Có Sẵn (6 Chế Độ)
              </h4>
              <span className="text-[11px] font-mono-tech text-slate-400">
                Click để phát ngay
              </span>
            </div>

            <div className="space-y-2.5">
              {BGM_PRESET_TRACKS.map((preset) => {
                const isSelected = !activeCustomTrackTitle && activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`bgm-preset-card-${preset.id}`}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectPreset(preset.id);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-fuchsia-950/35 border-fuchsia-400 shadow-[0_0_20px_rgba(217,70,239,0.2)]'
                        : 'bg-slate-900/85 hover:bg-slate-800/90 border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          style={{
                            backgroundColor: `${preset.accentColor}22`,
                            color: preset.accentColor,
                            borderColor: `${preset.accentColor}66`
                          }}
                          className="text-[10px] font-mono-tech font-bold px-2 py-0.5 rounded border"
                        >
                          {preset.modeTagVi}
                        </span>
                        <span className="text-[11px] font-mono-tech text-slate-400">
                          {preset.bpm} BPM • {preset.keySignature}
                        </span>
                      </div>
                      <div className="font-display font-bold text-sm text-white">
                        {preset.titleVi}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {preset.descriptionVi}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 px-2.5 py-1.5 rounded-lg font-mono-tech text-[11px] font-bold flex items-center gap-1 ${
                        isSelected && bgmEnabled
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-200 border border-slate-700'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      {isSelected && bgmEnabled ? 'Đang Phát' : 'Phát'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT COLUMN (7 cols): AI Lyria 3 & Studio PCM WAV Custom Music Composer */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-fuchsia-500/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="font-display font-bold text-sm text-amber-300 uppercase tracking-wider flex items-center gap-2">
                  <Wand2 className="w-4 h-4" />
                  2. Sáng Tác & Tạo Nhạc Mới (Lyria 3 / Studio WAV)
                </h4>
                <span className="text-[11px] font-mono-tech text-emerald-300">
                  Xuất file .WAV & Đặt làm Nhạc Nền trực tiếp
                </span>
              </div>

              <form onSubmit={handleGenerateTrack} className="space-y-2.5">
                {/* Model & Genre Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="music-model-select"
                      className="block text-[11px] font-mono-tech text-slate-300 mb-1"
                    >
                      Mô hình Tạo Nhạc (Model):
                    </label>
                    <select
                      id="music-model-select"
                      data-testid="music-model-select"
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value as LyriaModelId)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono-tech text-white focus:border-fuchsia-400 outline-none"
                    >
                      <option value="lyria-3-clip-preview">
                        lyria-3-clip-preview (Bản Nhạc Ngắn ≤ 30s)
                      </option>
                      <option value="lyria-3-pro-preview">
                        lyria-3-pro-preview (Bản Nhạc Đầy Đủ Pro)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="music-genre-select"
                      className="block text-[11px] font-mono-tech text-slate-300 mb-1"
                    >
                      Phong cách Hòa Âm (Genre):
                    </label>
                    <select
                      id="music-genre-select"
                      data-testid="music-genre-select"
                      value={selectedGenre}
                      onChange={(e) => handleGenrePick(e.target.value as MusicGenreId)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono-tech text-white focus:border-fuchsia-400 outline-none"
                    >
                      {MUSIC_GENRE_OPTIONS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.labelVi} ({g.defaultBpm} BPM)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Quick Genre Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {MUSIC_GENRE_OPTIONS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleGenrePick(g.id)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono-tech border transition-colors cursor-pointer ${
                        selectedGenre === g.id
                          ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {g.labelVi}
                    </button>
                  ))}
                </div>

                {/* Prompt Input */}
                <div>
                  <label
                    htmlFor="music-prompt-textarea"
                    className="block text-[11px] font-mono-tech text-slate-300 mb-1"
                  >
                    Mô tả Bản Nhạc Bạn Muốn Tạo (Prompt Tiếng Việt hoặc Tiếng Anh):
                  </label>
                  <textarea
                    id="music-prompt-textarea"
                    data-testid="music-prompt-input"
                    rows={2}
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                    placeholder="Ví dụ: Nhạc Synthwave sôi động 128 BPM đua xe JetBot ăn vàng ban đêm..."
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-fuchsia-400 outline-none resize-none"
                  />
                </div>

                {/* BPM, Duration & Submit Button */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="music-bpm-range"
                      className="block text-[11px] font-mono-tech text-slate-300 mb-1"
                    >
                      Nhịp độ (Tempo): <span className="text-fuchsia-300 font-bold">{customBpm} BPM</span>
                    </label>
                    <input
                      id="music-bpm-range"
                      data-testid="music-bpm-slider"
                      type="range"
                      min={80}
                      max={168}
                      step={2}
                      value={customBpm}
                      onChange={(e) => setCustomBpm(parseInt(e.target.value, 10))}
                      className="w-full accent-fuchsia-400 cursor-pointer"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor="music-duration-select"
                      className="block text-[11px] font-mono-tech text-slate-300 mb-1"
                    >
                      Thời lượng:
                    </label>
                    <select
                      id="music-duration-select"
                      value={durationSec}
                      onChange={(e) => setDurationSec(parseInt(e.target.value, 10))}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono-tech text-white"
                    >
                      <option value={12}>12 giây (Nhanh)</option>
                      <option value={16}>16 giây (Chuẩn)</option>
                      <option value={24}>24 giây (Dài)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <button
                      type="submit"
                      data-testid="generate-music-btn"
                      disabled={isGenerating}
                      className="w-full py-2.5 px-4 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 disabled:opacity-60 text-slate-950 font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(217,70,239,0.4)] transition-all cursor-pointer"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Đang Soạn Nhạc...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Tạo Bản Nhạc Ngay
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>

              {statusMessageVi && (
                <div
                  data-testid="music-status-banner"
                  className="px-3.5 py-2 rounded-lg bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 text-xs font-mono-tech"
                >
                  {statusMessageVi}
                </div>
              )}
            </div>

            {/* Generated Tracks List (`Danh Sách Nhạc Đã Tạo`) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-sm text-sky-300 uppercase tracking-wider">
                  Kho Nhạc Đã Tạo ({generatedTracks.length} Bản Nhạc)
                </h4>
                <span className="text-[11px] font-mono-tech text-slate-400">
                  Nghe thử • Đặt làm Nhạc Nền • Tải về .WAV
                </span>
              </div>

              <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                {generatedTracks.map((track, idx) => {
                  const isCurrentCustomBgm =
                    bgmEnabled && activeCustomTrackTitle === track.title;
                  return (
                    <div
                      key={track.id}
                      data-testid={`generated-track-card-${idx}`}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isCurrentCustomBgm
                          ? 'bg-emerald-950/30 border-emerald-400/75'
                          : 'bg-slate-900/90 border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-display font-bold text-white">
                              {track.title}
                            </span>
                            <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40">
                              {track.bpm} BPM • {track.durationSec}s
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-tech mt-0.5">
                            {track.lyricsOrNotesVi}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-testid={`set-track-as-bgm-${idx}`}
                            onClick={() => {
                              soundEngine.playClick();
                              onSelectCustomTrackAsBgm(track);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                              isCurrentCustomBgm
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-fuchsia-500/25 hover:bg-fuchsia-500/40 text-fuchsia-200 border border-fuchsia-400/50'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5" />
                            {isCurrentCustomBgm ? 'Đang Làm Nhạc Nền' : 'Đặt Làm Nhạc Nền'}
                          </button>

                          <a
                            href={track.audioUrl}
                            download={`jetbot-music-${track.bpm}bpm.wav`}
                            data-testid={`download-track-wav-${idx}`}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono-tech flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            .WAV
                          </a>
                        </div>
                      </div>

                      <audio
                        controls
                        src={track.audioUrl}
                        className="w-full h-8 rounded opacity-95"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between text-xs font-mono-tech text-slate-400">
          <span>
            Phím tắt: Nhấn <strong className="text-fuchsia-300">[M]</strong> bất kỳ lúc nào để mở/đóng Phòng Thu Nhạc & Nhạc Nền
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            Đóng Phòng Thu [M / ESC]
          </button>
        </div>
      </div>
    </div>
  );
};
