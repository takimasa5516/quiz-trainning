import React, { useState } from 'react';
import { X, Search, Upload, BookOpen } from 'lucide-react';
import { QuizQuestion } from '../types/quiz';
import { addQuestions } from '../utils/storage';

interface QuestionListModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: QuizQuestion[];
  onQuestionsUpdated: () => void;
}

export const QuestionListModal: React.FC<QuestionListModalProps> = ({
  isOpen,
  onClose,
  questions,
  onQuestionsUpdated,
}) => {
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('ALL');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const genres = ['ALL', ...Array.from(new Set(questions.map((q) => q.genre).filter(Boolean)))];

  const filtered = questions.filter((q) => {
    if (selectedGenre !== 'ALL' && q.genre !== selectedGenre) return false;
    if (search.trim()) {
      const s = search.toLowerCase();
      const inQ = q.question.toLowerCase().includes(s);
      const inA = q.display_answer.toLowerCase().includes(s);
      const inNote = (q.note || '').toLowerCase().includes(s);
      return inQ || inA || inNote;
    }
    return true;
  });

  // ファイルインポート（JSONまたはCSV）
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(text) as QuizQuestion[];
          if (Array.isArray(parsed)) {
            addQuestions(parsed);
            setImportStatus(`${parsed.length}問のJSONデータをインポートしました！`);
            onQuestionsUpdated();
          }
        } else {
          // CSVパース（簡易）
          const lines = text.split('\n').filter((l) => l.trim().length > 0);
          const newQs: QuizQuestion[] = [];
          // 1行目はヘッダー
          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
            if (cols.length >= 3) {
              const qText = cols[1];
              const ans = cols[2];
              newQs.push({
                id: `import_${Date.now()}_${i}`,
                question: qText.includes('/') ? qText : qText.slice(0, 10) + '/' + qText.slice(10),
                answers: [ans],
                display_answer: ans,
                reading: cols[3] || ans,
                slash_index: qText.indexOf('/') !== -1 ? qText.indexOf('/') : 10,
                genre: cols[4] || 'その他',
                difficulty: 'B',
                source: 'CSVインポート',
                note: cols[8] || '',
                stats: { attempts: 0, corrects: 0, avg_push_char: 0, last_played: null },
              });
            }
          }
          if (newQs.length > 0) {
            addQuestions(newQs);
            setImportStatus(`${newQs.length}問のCSVデータをインポートしました！`);
            onQuestionsUpdated();
          }
        }
      } catch (err) {
        setImportStatus('ファイルの解析に失敗しました。フォーマットを確認してください。');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-base text-white">
              問題集・管理 ({questions.length}問)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 検索 & インポートバー */}
        <div className="p-3 bg-slate-950/60 border-b border-slate-800 flex flex-col gap-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="問題文・正解・解説を検索..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            {/* CSV/JSONインポートボタン */}
            <label className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg border border-slate-700 flex items-center gap-1.5 cursor-pointer transition-all shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>ファイル追加</span>
              <input
                type="file"
                accept=".csv,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* ジャンルタブ */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
            {genres.map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGenre(g)}
                className={`px-2 py-0.5 rounded-full font-bold whitespace-nowrap transition-all ${
                  selectedGenre === g
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800/60 text-slate-400 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {importStatus && (
            <div className="text-[11px] text-amber-300 bg-amber-500/10 p-2 rounded border border-amber-500/30">
              {importStatus}
            </div>
          )}
        </div>

        {/* 問題リスト */}
        <div className="p-3 overflow-y-auto space-y-2 flex-1 text-xs">
          {filtered.length === 0 ? (
            <div className="text-center py-8 text-slate-500">該当する問題が見つかりません。</div>
          ) : (
            filtered.map((q) => (
              <div
                key={q.id}
                className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 flex flex-col gap-1.5 hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold">
                    {q.genre}
                  </span>
                  <div className="flex items-center gap-2 text-slate-500">
                    <span className="font-bold text-amber-400">{q.difficulty}ランク</span>
                    {q.accuracy_rate && <span>正答率: {q.accuracy_rate}%</span>}
                    {q.stats.attempts > 0 && (
                      <span className="text-emerald-400">
                        正解率: {Math.round((q.stats.corrects / q.stats.attempts) * 100)}% ({q.stats.attempts}戦)
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-slate-200 font-medium leading-relaxed">
                  {q.question.replace('/', '【/確定】')}
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-[11px]">
                  <span className="font-black text-amber-400">答: {q.display_answer}</span>
                  <span className="text-slate-500 text-[10px] truncate max-w-[200px]">
                    {q.source}
                  </span>
                </div>
              </div>
            ))
          )}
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
