import React from 'react';
import { X, Trophy, Target, Zap, BarChart3 } from 'lucide-react';
import { QuizQuestion } from '../types/quiz';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: QuizQuestion[];
}

export const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose, questions }) => {
  if (!isOpen) return null;

  // 統計集計
  let totalAttempts = 0;
  let totalCorrects = 0;
  let attemptedQuestions = 0;

  const genreMap: Record<string, { attempts: number; corrects: number; sumChars: number; count: number }> = {};
  const diffMap: Record<string, { attempts: number; corrects: number; count: number }> = {
    S: { attempts: 0, corrects: 0, count: 0 },
    A: { attempts: 0, corrects: 0, count: 0 },
    B: { attempts: 0, corrects: 0, count: 0 },
    C: { attempts: 0, corrects: 0, count: 0 },
  };

  questions.forEach((q) => {
    const att = q.stats.attempts || 0;
    const corr = q.stats.corrects || 0;
    const avgChar = q.stats.avg_push_char || 0;

    totalAttempts += att;
    totalCorrects += corr;
    if (att > 0) attemptedQuestions++;

    // ジャンル集計
    const g = q.genre || 'その他';
    if (!genreMap[g]) {
      genreMap[g] = { attempts: 0, corrects: 0, sumChars: 0, count: 0 };
    }
    genreMap[g].attempts += att;
    genreMap[g].corrects += corr;
    if (att > 0) {
      genreMap[g].sumChars += avgChar * att;
      genreMap[g].count += att;
    }

    // 難易度集計
    const d = q.difficulty || 'B';
    if (diffMap[d]) {
      diffMap[d].attempts += att;
      diffMap[d].corrects += corr;
      diffMap[d].count++;
    }
  });

  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrects / totalAttempts) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-base text-white">成績 & スピード分析</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* コンテンツ */}
        <div className="p-4 overflow-y-auto space-y-4 text-xs sm:text-sm">
          {/* サマリーカード */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block font-bold">総合正答率</span>
              <span className="text-xl sm:text-2xl font-black text-amber-400 mt-0.5 block">
                {overallAccuracy}%
              </span>
              <span className="text-[10px] text-slate-500">
                {totalCorrects}/{totalAttempts}問
              </span>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block font-bold">挑戦済み問題</span>
              <span className="text-xl sm:text-2xl font-black text-white mt-0.5 block">
                {attemptedQuestions}
              </span>
              <span className="text-[10px] text-slate-500">全{questions.length}問中</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block font-bold">習得進捗</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-400 mt-0.5 block">
                {Math.round((attemptedQuestions / (questions.length || 1)) * 100)}%
              </span>
              <span className="text-[10px] text-slate-500">カバー率</span>
            </div>
          </div>

          {/* 難易度（ランク帯）別成績 */}
          <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
            <h3 className="font-bold text-slate-300 text-xs flex items-center gap-1.5 mb-2.5">
              <Target className="w-4 h-4 text-amber-400" />
              ランク帯別 正答率
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {(['S', 'A', 'B', 'C'] as const).map((rank) => {
                const item = diffMap[rank];
                const acc = item.attempts > 0 ? Math.round((item.corrects / item.attempts) * 100) : 0;
                return (
                  <div key={rank} className="p-2 bg-slate-900 rounded-lg text-center border border-slate-800">
                    <span className="font-black text-xs text-amber-400">{rank}ランク</span>
                    <span className="block text-sm font-bold text-white mt-0.5">
                      {item.attempts > 0 ? `${acc}%` : '-'}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {item.corrects}/{item.attempts}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ジャンル別成績リスト */}
          <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
            <h3 className="font-bold text-slate-300 text-xs flex items-center gap-1.5 mb-2.5">
              <BarChart3 className="w-4 h-4 text-blue-400" />
              ジャンル別 成績 & 平均押下スピード
            </h3>
            <div className="space-y-2">
              {Object.entries(genreMap).map(([genre, stat]) => {
                const acc = stat.attempts > 0 ? Math.round((stat.corrects / stat.attempts) * 100) : 0;
                const avgSpeed = stat.count > 0 ? Math.round((stat.sumChars / stat.count) * 10) / 10 : 0;
                return (
                  <div
                    key={genre}
                    className="p-2.5 bg-slate-900 rounded-lg border border-slate-800/80 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-white text-xs block">{genre}</span>
                      <span className="text-[10px] text-slate-400">
                        挑戦: {stat.attempts}回 (正解: {stat.corrects})
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-amber-400 text-sm block">
                        {stat.attempts > 0 ? `${acc}%` : '-'}
                      </span>
                      {avgSpeed > 0 && (
                        <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 justify-end">
                          <Zap className="w-2.5 h-2.5" />
                          平均{avgSpeed}文字目
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* フッター */}
        <div className="p-3 bg-slate-950 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-all"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};
