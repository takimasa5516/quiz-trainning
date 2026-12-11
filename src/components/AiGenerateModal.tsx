import React, { useState } from 'react';
import { Sparkles, X, Key, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { getApiKey, setApiKey, addQuestions } from '../utils/storage';
import { generateCurrentAffairsQuestions } from '../utils/aiGenerator';
import { QuizQuestion } from '../types/quiz';

interface AiGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onQuestionsAdded: (newQuestions: QuizQuestion[]) => void;
}

const PRESET_THEMES = [
  '直近の重要ニュース・時事問題（政治・国際・社会全般）',
  'パリオリンピック・MLB・最新スポーツの話題',
  '最新科学技術・ノーベル賞・生成AIの動向',
  '新語・流行語・最近話題のエンタメカルチャー',
  'ランク戦S帯で差がつく高難度時事・マニアック定石',
];

export const AiGenerateModal: React.FC<AiGenerateModalProps> = ({
  isOpen,
  onClose,
  onQuestionsAdded,
}) => {
  const [apiKey, setApiKeyInput] = useState(() => getApiKey());
  const [theme, setTheme] = useState(PRESET_THEMES[0]);
  const [customTheme, setCustomTheme] = useState('');
  const [count, setCount] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successCount, setSuccessCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleSaveApiKey = () => {
    setApiKey(apiKey);
  };

  const handleGenerate = async () => {
    setErrorMsg('');
    setSuccessCount(null);

    const keyToUse = apiKey.trim() || getApiKey();
    if (!keyToUse) {
      setErrorMsg('Gemini APIキーを入力してください。Google AI Studioから無料で取得できます。');
      return;
    }
    setApiKey(keyToUse);

    const targetTheme = customTheme.trim() ? customTheme.trim() : theme;

    setIsLoading(true);
    try {
      const generated = await generateCurrentAffairsQuestions({
        theme: targetTheme,
        count,
        apiKey: keyToUse,
      });

      addQuestions(generated);
      setSuccessCount(generated.length);
      onQuestionsAdded(generated);
    } catch (err: any) {
      setErrorMsg(err.message || '問題の生成に失敗しました。');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-900/60 to-purple-900/60 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-base text-white">直近時事問題 AI自動生成</h2>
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
          {/* Gemini APIキー設定 */}
          <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
            <label className="flex items-center gap-1.5 font-bold text-slate-300 mb-1.5">
              <Key className="w-4 h-4 text-amber-400" />
              Gemini API Key（Google AI Studio）
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKeyInput(e.target.value)}
                onBlur={handleSaveApiKey}
                placeholder="AIzaSy... (無料枠でOK)"
                className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs font-mono focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={handleSaveApiKey}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-lg border border-slate-700 transition-all"
              >
                保存
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
              ※ キーはあなたの端末のブラウザ内のみに安全に保存されます（外部サーバーには送信されません）。
            </p>
          </div>

          {/* テーマ選択 */}
          <div>
            <label className="block font-bold text-slate-300 mb-1.5">
              🎯 時事テーマの選択
            </label>
            <div className="space-y-1.5">
              {PRESET_THEMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTheme(t);
                    setCustomTheme('');
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                    theme === t && !customTheme
                      ? 'bg-indigo-600/30 border-indigo-500 text-white font-bold'
                      : 'bg-slate-800/50 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* カスタム自由入力 */}
            <div className="mt-2">
              <input
                type="text"
                value={customTheme}
                onChange={(e) => setCustomTheme(e.target.value)}
                placeholder="または自由にテーマを入力（例: 2026年WBC・野球など）"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* 生成問数 */}
          <div className="flex items-center justify-between bg-slate-950/50 p-3 rounded-xl border border-slate-800">
            <label className="font-bold text-slate-300 text-xs">生成する問題数</label>
            <div className="flex gap-2">
              {[3, 5, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setCount(num)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                    count === num
                      ? 'bg-amber-500 text-slate-950 shadow-md'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {num}問
                </button>
              ))}
            </div>
          </div>

          {/* エラー表示 */}
          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2 text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 成功表示 */}
          {successCount !== null && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-emerald-300 text-xs">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>{successCount}問</strong> の時事問題を新しく生成・追加しました！
              </span>
            </div>
          )}
        </div>

        {/* フッター */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-all"
          >
            閉じる
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={handleGenerate}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-black text-xs shadow-lg shadow-indigo-600/30 disabled:opacity-50 flex items-center justify-center gap-1.5 transition-all"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>AI生成中...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-yellow-300" />
                <span>問題を生成して追加</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
