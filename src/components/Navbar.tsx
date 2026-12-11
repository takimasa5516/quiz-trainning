import React from 'react';
import { Sparkles, Settings, BarChart2, BookOpen, RotateCcw } from 'lucide-react';

interface NavbarProps {
  onOpenSettings: () => void;
  onOpenAiModal: () => void;
  onOpenStats: () => void;
  onOpenQuestionList: () => void;
  onResetSession: () => void;
  sessionProgress?: { current: number; total: number };
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSettings,
  onOpenAiModal,
  onOpenStats,
  onOpenQuestionList,
  onResetSession,
  sessionProgress,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-3 py-2.5 sm:px-4">
      <div className="max-w-2xl mx-auto flex items-center justify-between">
        {/* ロゴ / タイトル */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-red-500 flex items-center justify-center font-black text-white text-base shadow-lg shadow-amber-500/20">
            早
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight bg-gradient-to-r from-amber-400 via-orange-300 to-yellow-200 bg-clip-text text-transparent">
              みんはや特訓
            </h1>
            <span className="text-[10px] text-slate-400 block -mt-0.5 font-medium">
              ランク戦対策トレーナー
            </span>
          </div>
        </div>

        {/* 進捗表示 */}
        {sessionProgress && sessionProgress.total > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-bold text-amber-400">
            <span>第</span>
            <span className="text-sm font-black text-white">{sessionProgress.current}</span>
            <span>/</span>
            <span>{sessionProgress.total}</span>
            <span>問</span>
          </div>
        )}

        {/* アクションボタン */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* AI時事問題生成 */}
          <button
            onClick={onOpenAiModal}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all active:scale-95"
            title="直近の時事問題をAI自動生成"
          >
            <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin-slow" />
            <span className="hidden xs:inline sm:inline">時事AI生成</span>
          </button>

          {/* 問題一覧 */}
          <button
            onClick={onOpenQuestionList}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all active:scale-95"
            title="問題集・管理"
          >
            <BookOpen className="w-4 h-4" />
          </button>

          {/* 統計 */}
          <button
            onClick={onOpenStats}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all active:scale-95"
            title="成績・分析"
          >
            <BarChart2 className="w-4 h-4" />
          </button>

          {/* 設定 */}
          <button
            onClick={onOpenSettings}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all active:scale-95"
            title="設定"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* セッションリセット */}
          <button
            onClick={onResetSession}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-red-400 transition-all active:scale-95"
            title="最初からやり直す"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
