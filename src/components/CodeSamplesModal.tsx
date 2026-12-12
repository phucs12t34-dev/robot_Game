import React, { useState } from 'react';
import { X, Copy, Check, Play, Code2, Cpu } from 'lucide-react';
import {
  CODE_SAMPLE_CATEGORIES,
  CodeSampleCategory,
  JETBOT_CODE_SAMPLES,
  JetBotCodeSample
} from '../sim/jetbotCodeSamples';
import { soundEngine } from '../audio/soundEngine';

interface CodeSamplesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunInSandbox: (sample: JetBotCodeSample) => void;
}

function copyTextFallback(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => legacyCopy(text));
  }
  return Promise.resolve(legacyCopy(text));
}

function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const CodeSamplesModal: React.FC<CodeSamplesModalProps> = ({
  isOpen,
  onClose,
  onRunInSandbox
}) => {
  const [activeCategory, setActiveCategory] = useState<CodeSampleCategory>('all');
  const [selectedSampleId, setSelectedSampleId] = useState<string>(JETBOT_CODE_SAMPLES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredSamples =
    activeCategory === 'all'
      ? JETBOT_CODE_SAMPLES
      : JETBOT_CODE_SAMPLES.filter((s) => s.category === activeCategory);

  const selectedSample =
    filteredSamples.find((s) => s.id === selectedSampleId) ||
    filteredSamples[0] ||
    JETBOT_CODE_SAMPLES[0];

  const handleCopy = async (sample: JetBotCodeSample) => {
    soundEngine.playClick();
    await copyTextFallback(sample.code);
    setCopiedId(sample.id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === sample.id ? null : prev));
    }, 2000);
  };

  const codeLines = selectedSample.code.split('\n');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thư viện Code Mẫu Python JetBot"
      data-testid="code-samples-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[88vw] max-w-[1220px] h-[84vh] bg-[#0B101A] border border-slate-700/90 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-[#080C14] border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#76B900]/15 border border-[#76B900]/40 flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5 text-[#a3e635]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg text-white truncate">
                Thư Viện Code Mẫu Python — NVIDIA JetBot Nano
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                <span>Python 3</span>
                <span aria-hidden="true">·</span>
                <span>Học liệu CS2N CMU</span>
                <span aria-hidden="true">·</span>
                <span>{JETBOT_CODE_SAMPLES.length} bài mẫu sẵn sàng sao chép hoặc chạy trực tiếp</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Đóng thư viện code mẫu"
            className="w-9 h-9 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Category Filter Bar */}
        <div className="px-6 py-3 bg-[#090D16] border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {CODE_SAMPLE_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-testid={`code-filter-${cat.id}`}
                onClick={() => {
                  soundEngine.playClick();
                  setActiveCategory(cat.id);
                  const firstMatch =
                    cat.id === 'all'
                      ? JETBOT_CODE_SAMPLES[0]
                      : JETBOT_CODE_SAMPLES.find((s) => s.category === cat.id);
                  if (firstMatch) setSelectedSampleId(firstMatch.id);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#76B900] text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
                }`}
              >
                {cat.labelVi}
              </button>
            );
          })}
        </div>

        {/* 2-Column Content Split: Snippet Index (Left) + Code Preview & Actions (Right) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Snippet List */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#080C14] overflow-y-auto p-4 space-y-2">
            {filteredSamples.map((sample, idx) => {
              const isSelected = sample.id === selectedSample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  data-testid={`code-sample-item-${sample.id}`}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedSampleId(sample.id);
                  }}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 border-[#76B900]/80 text-white'
                      : 'bg-transparent border-slate-800/80 text-slate-300 hover:bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-mono-tech text-[#a3e635]">
                      0{idx + 1}. {sample.categoryLabelVi}
                    </span>
                    <span>{sample.difficultyVi}</span>
                  </div>
                  <div className="font-display font-semibold text-sm text-white mt-1 leading-snug">
                    {sample.titleVi}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                    {sample.summaryVi}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Detailed Code Viewer */}
          <div className="lg:col-span-8 flex flex-col min-h-0 bg-[#0B101A]">
            {/* Selected Snippet Meta + Primary Actions */}
            <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-start justify-between gap-4 shrink-0">
              <div className="min-w-0 flex-1">
                <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                  <span className="text-[#a3e635] font-medium">{selectedSample.categoryLabelVi}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedSample.cs2nUnit}</span>
                  <span aria-hidden="true">·</span>
                  <span>Mức độ: {selectedSample.difficultyVi}</span>
                </div>
                <h3 className="font-display font-bold text-base text-white mt-1">
                  {selectedSample.titleVi}
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {selectedSample.summaryVi}
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Cpu className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Phần cứng liên quan: {selectedSample.hardwareUsed.join(' · ')}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="copy-sample-code-btn"
                  onClick={() => handleCopy(selectedSample)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    copiedId === selectedSample.id
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {copiedId === selectedSample.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép code</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="run-sample-in-sandbox-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    onRunInSandbox(selectedSample);
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#76B900] hover:bg-[#8ad600] text-slate-950 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Chạy thử trong Sandbox</span>
                </button>
              </div>
            </div>

            {/* Code Block with Line Numbers */}
            <div className="flex-1 min-h-0 overflow-auto bg-[#06090F] p-5 select-text">
              <div className="font-mono-tech text-[13px] leading-6">
                {codeLines.map((line, lineIdx) => {
                  const trimmed = line.trim();
                  const isComment = trimmed.startsWith('#');
                  const isKeywordLine =
                    trimmed.startsWith('from ') ||
                    trimmed.startsWith('import ') ||
                    trimmed.startsWith('for ') ||
                    trimmed.startsWith('while ') ||
                    trimmed.startsWith('if ') ||
                    trimmed.startsWith('elif ') ||
                    trimmed.startsWith('else:');

                  return (
                    <div key={lineIdx} className="flex items-start hover:bg-slate-900/50 rounded px-1">
                      <span className="w-9 pr-4 text-right text-slate-600 select-none shrink-0 tabular-nums">
                        {lineIdx + 1}
                      </span>
                      <pre
                        className={`whitespace-pre flex-1 ${
                          isComment
                            ? 'text-slate-500 italic'
                            : isKeywordLine
                              ? 'text-sky-300'
                              : 'text-slate-100'
                        }`}
                      >
                        {line || ' '}
                      </pre>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Sandbox Note */}
            <div className="px-6 py-3 bg-[#080C14] border-t border-slate-800 flex items-center justify-between gap-4 text-xs text-slate-400 shrink-0">
              <span>Mô phỏng thực tế: {selectedSample.sandboxNotesVi}</span>
              <span className="font-mono-tech text-slate-500 shrink-0 tabular-nums">
                {codeLines.length} dòng · UTF-8
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
