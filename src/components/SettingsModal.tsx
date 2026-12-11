import React from 'react';
import { X, Sliders, Download, RefreshCw } from 'lucide-react';
import { SessionSettings, InputMode, Difficulty } from '../types/quiz';
import { exportQuestionsCSV, exportQuestionsJSON, resetToDefaults } from '../utils/storage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SessionSettings;
  onUpdateSettings: (newSettings: SessionSettings) => void;
  availableGenres: string[];
  totalQuestionCount: number;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  availableGenres,
  totalQuestionCount,
}) => {
  if (!isOpen) return null;

  const handleModeChange = (mode: InputMode) => {
    onUpdateSettings({ ...settings, mode });
  };

  const handleSpeedChange = (speedMultiplier: number) => {
    onUpdateSettings({ ...settings, speedMultiplier });
  };

  const handleThinkingTimeChange = (thinkingTimeSeconds: number) => {
    onUpdateSettings({ ...settings, thinkingTimeSeconds });
  };

  const toggleGenre = (genre: string) => {
    const current = settings.selectedGenres || [];
    const next = current.includes(genre)
      ? current.filter((g) => g !== genre)
      : [...current, genre];
    onUpdateSettings({ ...settings, selectedGenres: next });
  };

  const toggleDiff = (diff: Difficulty) => {
    const current = settings.selectedDifficulties || ['S', 'A', 'B', 'C'];
    const next = current.includes(diff)
      ? current.filter((d) => d !== diff)
      : [...current, diff];
    onUpdateSettings({ ...settings, selectedDifficulties: next.length > 0 ? next : ['S', 'A', 'B', 'C'] });
  };

  const handleDownloadCSV = () => {
    const csv = exportQuestionsCSV();
    const blob = new Blob([new Uint8Array([0xef, 0xbb, 0xbf]), csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `minhaya_questions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const handleDownloadJSON = () => {
    const json = exportQuestionsJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `minhaya_questions_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const handleResetDefaults = () => {
    if (window.confirm('収録問題を初期状態（156問）にリセットしますか？')) {
      resetToDefaults();
      window.location.reload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-base text-white">トレーニング設定</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 設定リスト */}
        <div className="p-4 overflow-y-auto space-y-4 text-xs sm:text-sm">
          {/* 解答入力モード */}
          <div>
            <label className="block font-bold text-slate-300 mb-1.5">🎮 解答入力方式</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'palette', name: 'パレット入力', desc: 'みんはや実戦再現' },
                { id: 'typing', name: 'タイピング', desc: '直接フリー入力' },
                { id: 'speed', name: '自己採点', desc: '超高速周回' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeChange(m.id as InputMode)}
                  className={`p-2 rounded-xl text-center border transition-all ${
                    settings.mode === m.id
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <div className="font-bold">{m.name}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 文字送り速度 */}
          <div>
            <label className="block font-bold text-slate-300 mb-1.5">⚡ 問題文の表示速度</label>
            <div className="grid grid-cols-5 gap-1.5">
              {[0.8, 1.0, 1.2, 1.5, 2.0].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => handleSpeedChange(spd)}
                  className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                    settings.speedMultiplier === spd
                      ? 'bg-amber-500 border-amber-400 text-slate-950 font-black'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* 1文字ごとの入力時間制限（みんはや準拠） */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-300">
                ⏱️ 1文字ごとの入力制限時間（みんはや準拠）
              </label>
              <span className="text-[10px] text-amber-400 font-medium">1文字打つたびにリセット</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[
                { sec: 3, label: '3秒' },
                { sec: 4, label: '4秒 (標準)' },
                { sec: 5, label: '5秒' },
                { sec: 8, label: '8秒' },
                { sec: 99, label: '無制限' },
              ].map(({ sec, label }) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleThinkingTimeChange(sec)}
                  className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                    settings.thinkingTimeSeconds === sec
                      ? 'bg-amber-500 border-amber-400 text-slate-950 font-black'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              ※ ボタン押下後および文字を入力するたびに制限時間が満タンにリセットされます。
            </p>
          </div>

          {/* 難易度帯（ランク） */}
          <div>
            <label className="block font-bold text-slate-300 mb-1.5">🏆 難易度（みんはやランク帯）</label>
            <div className="grid grid-cols-4 gap-2">
              {(['S', 'A', 'B', 'C'] as Difficulty[]).map((d) => {
                const isSelected = settings.selectedDifficulties?.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDiff(d)}
                    className={`py-2 rounded-xl text-center font-black text-sm border transition-all ${
                      isSelected
                        ? 'bg-gradient-to-tr from-amber-600 to-yellow-500 text-white border-amber-400 shadow-md'
                        : 'bg-slate-800/40 border-slate-800 text-slate-500 hover:bg-slate-800'
                    }`}
                  >
                    {d}ランク
                  </button>
                );
              })}
            </div>
          </div>

          {/* 苦手問題フィルター */}
          <div className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div>
              <div className="font-bold text-slate-200">苦手・ミス問題のみ出題</div>
              <div className="text-[10px] text-slate-500">過去に間違えた問題や未クリア問題を優先</div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ ...settings, onlyWeak: !settings.onlyWeak })}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                settings.onlyWeak ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-0.5 ${
                  settings.onlyWeak ? 'right-0.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* ジャンル選択 */}
          <div>
            <label className="block font-bold text-slate-300 mb-1.5">📚 出題ジャンル絞り込み</label>
            <div className="flex flex-wrap gap-1.5">
              {availableGenres.map((genre) => {
                const isSelected =
                  settings.selectedGenres.length === 0 || settings.selectedGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleGenre(genre)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                      isSelected
                        ? 'bg-blue-600/30 border-blue-500 text-blue-300'
                        : 'bg-slate-800/40 border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>

          {/* データバックアップ & 初期化 */}
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <label className="block font-bold text-slate-400 text-xs">
              💾 データ管理（全{totalQuestionCount}問収録）
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadCSV}
                className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg border border-slate-700 flex items-center justify-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                CSV保存
              </button>
              <button
                type="button"
                onClick={handleDownloadJSON}
                className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg border border-slate-700 flex items-center justify-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                JSON保存
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="w-full py-2 px-3 bg-rose-950/30 hover:bg-rose-900/40 text-rose-400 text-xs font-bold rounded-lg border border-rose-800/50 flex items-center justify-center gap-1.5 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              問題を初期データ（156問）に復元
            </button>
          </div>
        </div>

        {/* 閉じるボタン */}
        <div className="p-3 bg-slate-950 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all shadow-md shadow-amber-500/20"
          >
            設定を完了して戻る
          </button>
        </div>
      </div>
    </div>
  );
};
