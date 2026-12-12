import React, { useState } from 'react';
import {
  Play,
  Square,
  Plus,
  RotateCcw,
  Trash2,
  Copy,
  Check,
  ChevronUp,
  ChevronDown,
  FastForward,
  Terminal,
  BookOpen,
  Loader2,
  Eraser,
  AlertTriangle
} from 'lucide-react';
import {
  JETBOT_CODE_SAMPLES,
  JetBotCodeSample,
  NotebookCellModel
} from '../sim/jetbotCodeSamples';
import { soundEngine } from '../audio/soundEngine';

interface JupyterSandboxPaneProps {
  cells: NotebookCellModel[];
  activeCellId: string;
  isKernelBusy: boolean;
  runningCellId: string | null;
  executionCounter: number;
  onSelectCell: (cellId: string) => void;
  onUpdateCellSource: (cellId: string, nextSource: string) => void;
  onRunCell: (cellId: string) => void;
  onRunAllCells: () => void;
  onStopExecution: () => void;
  onResetKernelAndRobot: () => void;
  onAddCell: (afterCellId?: string) => void;
  onDeleteCell: (cellId: string) => void;
  onMoveCell: (cellId: string, direction: 'up' | 'down') => void;
  onClearAllOutputs: () => void;
  onInsertSample: (sample: JetBotCodeSample) => void;
  onLoadSampleIntoActiveCell?: (sample: JetBotCodeSample) => void;
}

function copyTextSafe(text: string) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text).catch(() => {});
  }
}

export const JupyterSandboxPane: React.FC<JupyterSandboxPaneProps> = ({
  cells,
  activeCellId,
  isKernelBusy,
  runningCellId,
  executionCounter,
  onSelectCell,
  onUpdateCellSource,
  onRunCell,
  onRunAllCells,
  onStopExecution,
  onResetKernelAndRobot,
  onAddCell,
  onDeleteCell,
  onMoveCell,
  onClearAllOutputs,
  onInsertSample,
  onLoadSampleIntoActiveCell
}) => {
  const [copiedCellId, setCopiedCellId] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  const handleCopyCell = (cell: NotebookCellModel) => {
    soundEngine.playClick();
    copyTextSafe(cell.source);
    setCopiedCellId(cell.id);
    setTimeout(() => {
      setCopiedCellId((prev) => (prev === cell.id ? null : prev));
    }, 1800);
  };

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedTemplateId('');
    if (!val) return;
    const found = JETBOT_CODE_SAMPLES.find((s) => s.id === val);
    if (found) {
      soundEngine.playClick();
      onInsertSample(found);
    }
  };

  const handleQuickShapeSample = (sampleId: string) => {
    const found = JETBOT_CODE_SAMPLES.find((s) => s.id === sampleId);
    if (!found) return;
    soundEngine.playClick();
    if (onLoadSampleIntoActiveCell) {
      onLoadSampleIntoActiveCell(found);
    } else {
      onInsertSample(found);
    }
  };

  const hasErrorCell = cells.some((c) => c.status === 'error');

  return (
    <section
      aria-label="Khung lập trình Jupyter Notebook JetBot"
      data-testid="jupyter-sandbox-pane"
      data-kernel-busy={isKernelBusy ? 'true' : 'false'}
      data-exec-counter={executionCounter}
      className="h-full flex flex-col bg-[#0D1117] border-r border-slate-800 select-text"
    >
      {/* 1. Notebook File Header & Kernel Status */}
      <div className="px-4 py-2.5 bg-[#090D13] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpen className="w-4 h-4 text-[#f97316] shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-xs font-semibold text-white truncate">
                jetbot_sandbox_lab.ipynb
              </span>
              <span className="text-[11px] text-slate-500 whitespace-nowrap">
                · Strict Python Kernel
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono-tech shrink-0">
          {isKernelBusy ? (
            <span className="flex items-center gap-1.5 text-amber-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Kernel: Đang chạy 3D</span>
            </span>
          ) : hasErrorCell ? (
            <span
              data-testid="kernel-error-indicator"
              className="flex items-center gap-1.5 text-red-400 font-semibold"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Code lỗi · Robot dừng</span>
            </span>
          ) : (
            <span className="text-slate-400">
              Python 3 (JetBot Sim) · Sẵn sàng
            </span>
          )}
        </div>
      </div>

      {/* 2. Classic Jupyter Toolbar */}
      <div className="px-4 py-2 bg-[#111620] border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-testid="jupyter-run-cell-btn"
            onClick={() => {
              soundEngine.playClick();
              onRunCell(activeCellId);
            }}
            disabled={isKernelBusy}
            title="Kiểm tra cú pháp & Chạy ô code đang chọn (Shift + Enter)"
            className="px-3 py-1.5 rounded-md bg-[#76B900] hover:bg-[#8ad600] disabled:opacity-45 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Chạy ô</span>
          </button>

          <button
            type="button"
            data-testid="jupyter-run-all-btn"
            onClick={() => {
              soundEngine.playClick();
              onRunAllCells();
            }}
            disabled={isKernelBusy}
            title="Chạy lần lượt tất cả các ô code trong Notebook"
            className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FastForward className="w-3.5 h-3.5 text-[#a3e635]" />
            <span>Chạy tất cả</span>
          </button>

          <button
            type="button"
            data-testid="jupyter-stop-btn"
            onClick={() => {
              soundEngine.playClick();
              onStopExecution();
            }}
            disabled={!isKernelBusy}
            title="Ngắt chương trình và dừng khẩn cấp 2 bánh xe"
            className="px-2.5 py-1.5 rounded-md bg-red-950/70 hover:bg-red-900/80 disabled:opacity-40 border border-red-700/70 text-red-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Dừng</span>
          </button>

          <div className="h-5 w-px bg-slate-800 mx-0.5" />

          <button
            type="button"
            data-testid="jupyter-add-cell-btn"
            onClick={() => {
              soundEngine.playClick();
              onAddCell(activeCellId);
            }}
            title="Thêm một ô code Python mới bên dưới"
            className="px-2.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm ô</span>
          </button>

          <button
            type="button"
            data-testid="jupyter-reset-robot-btn"
            onClick={() => {
              soundEngine.playClick();
              onResetKernelAndRobot();
            }}
            title="Đưa JetBot về gốc tọa độ (0, 0), xóa vệt đường đi và làm mới Kernel"
            className="px-2.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
            <span>Đặt lại Robot</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClearAllOutputs();
            }}
            title="Xóa toàn bộ kết quả Out[] của các ô"
            className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Xóa toàn bộ kết quả đầu ra"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Sample Loader Dropdown */}
        <div className="flex items-center gap-1.5">
          <label htmlFor="sandbox-template-select" className="sr-only">
            Nạp bài mẫu Python vào Notebook
          </label>
          <select
            id="sandbox-template-select"
            data-testid="sandbox-template-select"
            value={selectedTemplateId}
            onChange={handleTemplateChange}
            className="px-2.5 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-[#76B900] cursor-pointer"
          >
            <option value="">+ Thêm ô từ thư viện mẫu...</option>
            {JETBOT_CODE_SAMPLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.categoryLabelVi}: {s.titleVi}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2B. Quick-Load Bar for the 3 Geometric Trajectory Samples */}
      <div className="px-4 py-2 bg-[#0B1018] border-b border-slate-800/90 flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-mono-tech text-slate-400 mr-1">
            3 Code Mẫu Quỹ Đạo:
          </span>
          <button
            type="button"
            data-testid="sample-triangle-btn"
            disabled={isKernelBusy}
            onClick={() => handleQuickShapeSample('shape-equilateral-triangle')}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-[#76B900]/20 border border-slate-700 hover:border-[#76B900] text-xs font-mono-tech text-[#a3e635] disabled:opacity-40 transition-colors cursor-pointer"
            title="Nạp code mẫu chạy Hình Tam Giác Đều (3 cạnh 3.0m, góc quay 120°)"
          >
            ▲ Tam Giác Đều
          </button>
          <button
            type="button"
            data-testid="sample-square-btn"
            disabled={isKernelBusy}
            onClick={() => handleQuickShapeSample('shape-square')}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-400 text-xs font-mono-tech text-sky-300 disabled:opacity-40 transition-colors cursor-pointer"
            title="Nạp code mẫu chạy Hình Vuông (4 cạnh 3.0m, góc quay 90°)"
          >
            ■ Hình Vuông
          </button>
          <button
            type="button"
            data-testid="sample-rectangle-btn"
            disabled={isKernelBusy}
            onClick={() => handleQuickShapeSample('shape-rectangle')}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-xs font-mono-tech text-amber-300 disabled:opacity-40 transition-colors cursor-pointer"
            title="Nạp code mẫu chạy Hình Chữ Nhật (3.4m x 2.0m, góc quay 90°)"
          >
            ▬ Hình Chữ Nhật
          </button>
        </div>

        <span className="text-[11px] font-mono-tech text-slate-400">
          Code đúng mới chạy · Code lỗi dừng ngay
        </span>
      </div>

      {/* 3. Notebook Cells Workspace */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3.5">
        {cells.map((cell, index) => {
          const isSelected = cell.id === activeCellId;
          const isRunning = cell.id === runningCellId;

          if (cell.cellType === 'markdown') {
            return (
              <div
                key={cell.id}
                onClick={() => onSelectCell(cell.id)}
                className={`rounded-lg px-4 py-3 border transition-colors ${
                  isSelected
                    ? 'bg-[#121824] border-slate-600'
                    : 'bg-[#0F141D] border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="text-xs text-[#a3e635] font-mono-tech font-semibold mb-1">
                  Quy tắc kiểm định Python · Shift+Enter để chạy ô đang chọn
                </div>
                <p className="text-[12.5px] text-slate-200 leading-relaxed">{cell.source}</p>
              </div>
            );
          }

          const lineCount = Math.max(4, Math.min(26, cell.source.split('\n').length + 1));
          const execLabel = isRunning
            ? 'In [*]:'
            : cell.executionCount !== null
              ? `In [${cell.executionCount}]:`
              : 'In [ ]:';

          return (
            <div
              key={cell.id}
              data-testid={`notebook-cell-${cell.id}`}
              data-cell-status={cell.status}
              onClick={() => onSelectCell(cell.id)}
              className={`rounded-lg border transition-colors overflow-hidden ${
                isRunning
                  ? 'bg-[#111824] border-amber-500/80'
                  : cell.status === 'error'
                    ? 'bg-[#171116] border-red-500/85'
                    : isSelected
                      ? 'bg-[#111722] border-[#76B900]/75'
                      : 'bg-[#0F141D] border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Cell Header Bar */}
              <div className="px-3 py-1.5 bg-[#0B1018] border-b border-slate-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-mono-tech text-[11px] font-semibold tabular-nums ${
                      isRunning
                        ? 'text-amber-300'
                        : cell.status === 'error'
                          ? 'text-red-400'
                          : cell.executionCount !== null
                            ? 'text-[#a3e635]'
                            : 'text-slate-500'
                    }`}
                  >
                    {execLabel}
                  </span>
                  <span className="text-xs text-slate-200 font-medium truncate">
                    {cell.titleVi || `Ô Python #${index}`}
                  </span>
                  {cell.status === 'error' && (
                    <span
                      data-testid={`cell-error-badge-${cell.id}`}
                      className="text-[10px] font-mono-tech font-bold text-red-400 uppercase"
                    >
                      · CODE SAI HOẶC THIẾU (KHÔNG CHẠY ROBOT)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    data-testid={`run-cell-btn-${cell.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playClick();
                      onSelectCell(cell.id);
                      onRunCell(cell.id);
                    }}
                    disabled={isKernelBusy}
                    aria-label={`Chạy ${cell.titleVi || `ô ${index}`}`}
                    className="px-2 py-1 rounded bg-[#76B900]/20 hover:bg-[#76B900] text-[#a3e635] hover:text-slate-950 disabled:opacity-40 text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Chạy</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyCell(cell);
                    }}
                    aria-label={`Sao chép mã nguồn của ${cell.titleVi || `ô ${index}`}`}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Sao chép mã ô này"
                  >
                    {copiedCellId === cell.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveCell(cell.id, 'up');
                    }}
                    aria-label={`Di chuyển lên ${cell.titleVi || `ô ${index}`}`}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Đẩy ô lên trên"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveCell(cell.id, 'down');
                    }}
                    aria-label={`Di chuyển xuống ${cell.titleVi || `ô ${index}`}`}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Đẩy ô xuống dưới"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>

                  {cells.filter((c) => c.cellType === 'code').length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playClick();
                        onDeleteCell(cell.id);
                      }}
                      aria-label={`Xóa ${cell.titleVi || `ô ${index}`}`}
                      className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Xóa ô này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Editable Code Input Area with Gutter */}
              <div className="flex bg-[#070B11]">
                <div
                  aria-hidden="true"
                  className="w-10 py-3 pr-2 text-right font-mono-tech text-[11px] leading-[1.45rem] text-slate-600 bg-[#0A0F17] border-r border-slate-800/70 select-none shrink-0 tabular-nums"
                >
                  {cell.source.split('\n').map((_, lIdx) => (
                    <div key={lIdx}>{lIdx + 1}</div>
                  ))}
                </div>

                <textarea
                  aria-label={`Mã nguồn Python cho ${cell.titleVi || `ô ${index}`}`}
                  data-testid={`notebook-textarea-${cell.id}`}
                  value={cell.source}
                  rows={lineCount}
                  spellCheck={false}
                  onFocus={() => onSelectCell(cell.id)}
                  onChange={(e) => onUpdateCellSource(cell.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.shiftKey || e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      if (!isKernelBusy) {
                        soundEngine.playClick();
                        onRunCell(cell.id);
                      }
                    } else if (e.key === 'Tab') {
                      e.preventDefault();
                      const el = e.currentTarget;
                      const start = el.selectionStart;
                      const end = el.selectionEnd;
                      const updated =
                        cell.source.slice(0, start) + '    ' + cell.source.slice(end);
                      onUpdateCellSource(cell.id, updated);
                      requestAnimationFrame(() => {
                        el.selectionStart = el.selectionEnd = start + 4;
                      });
                    }
                  }}
                  className="w-full px-3.5 py-3 bg-transparent text-[#E6EDF3] font-mono-tech text-[12.5px] leading-[1.45rem] resize-y focus:outline-none"
                />
              </div>

              {/* Jupyter Cell Output Area (`Out [n]:`) */}
              {(cell.outputs.length > 0 || isRunning) && (
                <div
                  data-testid={`notebook-output-${cell.id}`}
                  className={`border-t px-3.5 py-2.5 flex gap-3 ${
                    cell.status === 'error'
                      ? 'border-red-900/70 bg-red-950/25'
                      : 'border-slate-800 bg-[#0B0F17]'
                  }`}
                >
                  <div
                    className={`w-16 shrink-0 font-mono-tech text-[11px] pt-0.5 tabular-nums whitespace-nowrap ${
                      cell.status === 'error' ? 'text-red-400 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {cell.executionCount !== null ? `Out [${cell.executionCount}]:` : 'Out:'}
                  </div>
                  <div className="flex-1 min-w-0 font-mono-tech text-xs space-y-1">
                    {cell.outputs.map((out, oIdx) => (
                      <div
                        key={oIdx}
                        data-testid={out.kind === 'error' ? `notebook-error-msg-${cell.id}` : undefined}
                        className={`whitespace-pre-wrap break-words leading-relaxed ${
                          out.kind === 'error'
                            ? 'text-red-300 font-semibold'
                            : out.kind === 'telemetry'
                              ? 'text-sky-300'
                              : 'text-slate-200'
                        }`}
                      >
                        {out.kind === 'error'
                          ? `[PHÁT HIỆN LỖI — JETBOT KHÔNG CHẠY]\n${out.text}`
                          : out.text}
                      </div>
                    ))}
                    {isRunning && (
                      <div className="text-amber-300/90 text-[11px] flex items-center gap-1.5 pt-0.5">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Đang điều khiển JetBot 3D thời gian thực...</span>
                      </div>
                    )}
                    {!isRunning && cell.durationMs !== undefined && cell.status !== 'error' && (
                      <div className="text-[10px] text-slate-500 pt-1 tabular-nums">
                        Hoàn tất trong {(cell.durationMs / 1000).toFixed(2)}s
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 4. Compact Python API Quick-Reference Footer */}
      <div className="px-4 py-2 bg-[#090D13] border-t border-slate-800 flex items-center gap-2 text-[11px] font-mono-tech text-slate-400 overflow-x-auto shrink-0">
        <Terminal className="w-3.5 h-3.5 text-[#76B900] shrink-0" />
        <span className="text-slate-500 shrink-0">Chuẩn PWM=0.5 (2.0m/s, 120°/s):</span>
        <span className="text-slate-300 whitespace-nowrap">robot.forward(0.5)</span>
        <span aria-hidden="true">·</span>
        <span className="text-slate-300 whitespace-nowrap">robot.right(0.5)</span>
        <span aria-hidden="true">·</span>
        <span className="text-slate-300 whitespace-nowrap">time.sleep(1.0) # 120°</span>
        <span aria-hidden="true">·</span>
        <span className="text-slate-300 whitespace-nowrap">time.sleep(0.75) # 90°</span>
        <span aria-hidden="true">·</span>
        <span className="text-slate-300 whitespace-nowrap">robot.turn_right(90)</span>
      </div>
    </section>
  );
};
