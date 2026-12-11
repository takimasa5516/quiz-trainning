import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { BuzzButton } from './components/BuzzButton';
import { PaletteInput } from './components/PaletteInput';
import { TypingInput } from './components/TypingInput';
import { SpeedScoreInput } from './components/SpeedScoreInput';
import { SlashResult } from './components/SlashResult';
import { SettingsModal } from './components/SettingsModal';
import { AiGenerateModal } from './components/AiGenerateModal';
import { StatsModal } from './components/StatsModal';
import { QuestionListModal } from './components/QuestionListModal';
import { QuizQuestion, PlayState, SessionSettings } from './types/quiz';
import {
  loadQuestions,
  loadSettings,
  saveSettings,
  updateQuestionResult,
  DEFAULT_SETTINGS,
} from './utils/storage';
import { checkAnswer } from './utils/paletteHelper';
import { Play, AlertTriangle, Flame } from 'lucide-react';

export const App: React.FC = () => {
  // 全問題データ & 設定
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [settings, setSettings] = useState<SessionSettings>(DEFAULT_SETTINGS);

  // セッション状態
  const [sessionQueue, setSessionQueue] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playState, setPlayState] = useState<PlayState>('ready');

  // 文字送り状態
  const [displayedLength, setDisplayedLength] = useState(0);
  const [pushedCharIndex, setPushedCharIndex] = useState(0);

  // 解答 & 判定
  const [userAnswer, setUserAnswer] = useState('');
  const [isCorrect, setIsCorrect] = useState(false);
  const [thinkingTimeRemaining, setThinkingTimeRemaining] = useState(0);

  // 全文表示後の5秒間回答猶予ステート
  const [fullTextGraceRemaining, setFullTextGraceRemaining] = useState<number>(5.0);
  const [isFullTextWaiting, setIsFullTextWaiting] = useState<boolean>(false);

  // 連続正解ストリーク
  const [streak, setStreak] = useState(0);

  // モーダル開閉
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isQuestionListOpen, setIsQuestionListOpen] = useState(false);

  // 二重送信・重複判定防止フラグ（フリーズ・無限ループ防止）
  const isSubmittingRef = useRef<boolean>(false);

  // リアルタイムの入力文字列保持（タイムアップ時の提出用）
  const currentDraftAnswerRef = useRef<string>('');
  // 1文字ごとの入力制限時間のリセット用タイムスタンプ
  const lastCharInputTimeRef = useRef<number>(Date.now());

  // 初回ロード
  useEffect(() => {
    const qList = loadQuestions();
    setQuestions(qList);
    const saved = loadSettings();
    setSettings(saved);
  }, []);

  // 設定から出題キューを構築
  const buildSessionQueue = useCallback(
    (qList: QuizQuestion[], sett: SessionSettings) => {
      let filtered = [...qList];

      // 難易度フィルター
      if (sett.selectedDifficulties && sett.selectedDifficulties.length > 0) {
        filtered = filtered.filter((q) => sett.selectedDifficulties.includes(q.difficulty));
      }

      // ジャンルフィルター
      if (sett.selectedGenres && sett.selectedGenres.length > 0) {
        filtered = filtered.filter((q) => sett.selectedGenres.includes(q.genre));
      }

      // 苦手問題フィルター
      if (sett.onlyWeak) {
        filtered = filtered.filter((q) => {
          if (!q.stats.attempts) return true; // 未着手
          const rate = q.stats.corrects / q.stats.attempts;
          return rate < 0.6; // 正答率60%未満
        });
      }

      // ランダムシャッフル
      for (let i = filtered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [filtered[i], filtered[j]] = [filtered[j], filtered[i]];
      }

      // 出題数の制限
      const count = sett.questionCount && sett.questionCount > 0 ? sett.questionCount : 10;
      return filtered.slice(0, count);
    },
    []
  );

  // 問題データや設定変更時にキューをリセット
  const startNewSession = useCallback(
    (qList: QuizQuestion[] = questions, sett: SessionSettings = settings) => {
      isSubmittingRef.current = false;
      setIsFullTextWaiting(false);

      const queue = buildSessionQueue(qList, sett);
      setSessionQueue(queue);
      setCurrentIndex(0);
      setPlayState('ready');
      setDisplayedLength(0);
      setPushedCharIndex(0);
      setUserAnswer('');
      setIsCorrect(false);
      currentDraftAnswerRef.current = '';
    },
    [questions, settings, buildSessionQueue]
  );

  // 初回キュー構築
  useEffect(() => {
    if (questions.length > 0 && sessionQueue.length === 0) {
      startNewSession(questions, settings);
    }
  }, [questions, settings, sessionQueue.length, startNewSession]);

  // 現在の問題
  const currentQuestion = sessionQueue[currentIndex] as QuizQuestion | undefined;

  // スラッシュを除いた問題全文
  const fullQuestionText = useMemo(() => {
    if (!currentQuestion) return '';
    return currentQuestion.question.replace(/[/／]/g, '');
  }, [currentQuestion]);

  // 問題文の文字送り開始
  const startReading = useCallback(() => {
    if (!currentQuestion) return;

    isSubmittingRef.current = false;
    setIsFullTextWaiting(false);
    setDisplayedLength(1);
    setPushedCharIndex(0);
    setUserAnswer('');
    setIsCorrect(false);
    currentDraftAnswerRef.current = '';
    setPlayState('reading');
  }, [currentQuestion]);

  // 早押しボタン押下
  const handleBuzz = useCallback(() => {
    if (playState !== 'reading' || !currentQuestion) return;

    setIsFullTextWaiting(false);
    const pushedCount = displayedLength;
    setPushedCharIndex(pushedCount);
    currentDraftAnswerRef.current = '';

    // 1文字ごとの入力制限時間を開始（みんはや準拠）
    const perCharLimit = settings.thinkingTimeSeconds || 4;
    setThinkingTimeRemaining(perCharLimit);
    lastCharInputTimeRef.current = Date.now();

    setPlayState('answering');
  }, [playState, currentQuestion, displayedLength, settings.thinkingTimeSeconds]);

  // 文字が入力・削除された時のタイマーリセット
  const handleCharInput = useCallback(() => {
    lastCharInputTimeRef.current = Date.now();
    setThinkingTimeRemaining(settings.thinkingTimeSeconds || 4);
  }, [settings.thinkingTimeSeconds]);

  // 入力途中の文字列の同期
  const handleDraftChange = useCallback((text: string) => {
    currentDraftAnswerRef.current = text;
  }, []);

  // 解答送信 & 判定（多重送信ガード付き）
  const handleAnswerSubmit = useCallback(
    (input: string) => {
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;

      if (!currentQuestion) return;

      setUserAnswer(input);
      const correct = checkAnswer(input, currentQuestion.answers);
      setIsCorrect(correct);

      if (correct) {
        setStreak((s) => s + 1);
      } else {
        setStreak(0);
      }

      // 成績更新
      updateQuestionResult(currentQuestion.id, correct, pushedCharIndex || displayedLength);
      setQuestions(loadQuestions());
      setPlayState('judged');
    },
    [currentQuestion, pushedCharIndex, displayedLength]
  );

  // 時間切れ（スルー）判定ハンドラー
  const handleTimeUpThrough = useCallback(() => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    if (!currentQuestion) return;

    const cleanLen = fullQuestionText.length;
    setPushedCharIndex(cleanLen);
    setUserAnswer('(時間切れ・スルー)');
    setIsCorrect(false);
    setStreak(0);

    updateQuestionResult(currentQuestion.id, false, cleanLen);
    setQuestions(loadQuestions());
    setPlayState('judged');
  }, [currentQuestion, fullQuestionText.length]);

  // 自己採点モード判定
  const handleSpeedScoreJudge = useCallback(
    (correct: boolean) => {
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;

      if (!currentQuestion) return;
      setIsCorrect(correct);
      setUserAnswer(correct ? currentQuestion.display_answer : '不正解');

      if (correct) {
        setStreak((s) => s + 1);
      } else {
        setStreak(0);
      }

      updateQuestionResult(currentQuestion.id, correct, pushedCharIndex || displayedLength);
      setQuestions(loadQuestions());
      setPlayState('judged');
    },
    [currentQuestion, pushedCharIndex, displayedLength]
  );

  // 次の問題へ
  const handleNextQuestion = useCallback(() => {
    isSubmittingRef.current = false;
    setIsFullTextWaiting(false);

    if (currentIndex + 1 < sessionQueue.length) {
      setCurrentIndex((i) => i + 1);
      setPlayState('ready');
      setDisplayedLength(0);
      setPushedCharIndex(0);
      setUserAnswer('');
      setIsCorrect(false);
      currentDraftAnswerRef.current = '';
    } else {
      setPlayState('finished');
    }
  }, [currentIndex, sessionQueue.length]);

  // ==============================================================
  // タイマー1: 文字送り（useEffectによる純粋なライフサイクル管理）
  // ==============================================================
  useEffect(() => {
    if (playState !== 'reading' || isFullTextWaiting) return;

    const cleanLen = fullQuestionText.length;
    if (displayedLength >= cleanLen) {
      setIsFullTextWaiting(true);
      return;
    }

    const baseSpeedMs = 85;
    const intervalMs = Math.max(25, Math.round(baseSpeedMs / (settings.speedMultiplier || 1.0)));

    const timer = window.setInterval(() => {
      setDisplayedLength((prev) => {
        if (prev + 1 >= cleanLen) {
          setIsFullTextWaiting(true);
          return cleanLen;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [playState, isFullTextWaiting, fullQuestionText.length, displayedLength, settings.speedMultiplier]);

  // ==============================================================
  // タイマー2: 全文表示後の5秒間回答猶予カウントダウン
  // ==============================================================
  useEffect(() => {
    if (playState !== 'reading' || !isFullTextWaiting) return;

    const graceTotal = 5.0;
    setFullTextGraceRemaining(graceTotal);
    const graceStart = Date.now();

    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - graceStart) / 1000;
      const rem = Math.max(0, graceTotal - elapsed);
      setFullTextGraceRemaining(rem);

      if (rem <= 0) {
        window.clearInterval(timer);
        handleTimeUpThrough();
      }
    }, 40);

    return () => {
      window.clearInterval(timer);
    };
  }, [playState, isFullTextWaiting, handleTimeUpThrough]);

  // ==============================================================
  // タイマー3: 解答中の1文字ごと入力制限時間カウントダウン
  // ==============================================================
  useEffect(() => {
    if (playState !== 'answering') return;

    const perCharLimit = settings.thinkingTimeSeconds || 4;
    // 90秒以上は無制限扱い
    if (perCharLimit >= 90) return;

    setThinkingTimeRemaining(perCharLimit);
    lastCharInputTimeRef.current = Date.now();

    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - lastCharInputTimeRef.current) / 1000;
      const rem = Math.max(0, perCharLimit - elapsed);
      setThinkingTimeRemaining(rem);

      if (rem <= 0) {
        window.clearInterval(timer);
        // タイムアップ自動提出
        handleAnswerSubmit(currentDraftAnswerRef.current || '');
      }
    }, 40);

    return () => {
      window.clearInterval(timer);
    };
  }, [playState, settings.thinkingTimeSeconds, handleAnswerSubmit]);

  // ==============================================================
  // グローバルキーボードショートカット（Space / Enter の一元管理）
  // ==============================================================
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // モーダル表示中は無効
      if (isSettingsOpen || isAiModalOpen || isStatsOpen || isQuestionListOpen) return;

      // 入力フォームにフォーカスがある時は無効
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (e.code === 'Space' || e.code === 'Enter') {
        if (playState === 'ready') {
          e.preventDefault();
          startReading();
        } else if (playState === 'reading') {
          e.preventDefault();
          handleBuzz();
        } else if (playState === 'judged') {
          e.preventDefault();
          handleNextQuestion();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    playState,
    isSettingsOpen,
    isAiModalOpen,
    isStatsOpen,
    isQuestionListOpen,
    startReading,
    handleBuzz,
    handleNextQuestion,
  ]);

  // 利用可能なジャンルリスト
  const availableGenres = useMemo(() => {
    return Array.from(new Set(questions.map((q) => q.genre).filter(Boolean)));
  }, [questions]);

  // 設定更新ハンドラー
  const handleUpdateSettings = (newSettings: SessionSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
    startNewSession(questions, newSettings);
  };

  // AI問題追加ハンドラー
  const handleQuestionsAdded = (_newQs: QuizQuestion[]) => {
    const updated = loadQuestions();
    setQuestions(updated);
    startNewSession(updated, settings);
  };

  return (
    <div className="h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none overflow-hidden">
      {/* ナビゲーションバー */}
      <Navbar
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAiModal={() => setIsAiModalOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)}
        onOpenQuestionList={() => setIsQuestionListOpen(true)}
        onResetSession={() => startNewSession()}
        sessionProgress={{
          current: currentIndex + 1,
          total: sessionQueue.length,
        }}
      />

      {/* メインプレイエリア（スマホ対応スクロールコンテナ） */}
      <main className="flex-1 max-w-xl w-full mx-auto p-3 sm:p-4 flex flex-col justify-between overflow-y-auto min-h-0">
        {/* 上部: 問題情報・シンキングタイマー・問題文カード */}
        <div className="flex flex-col gap-2.5 shrink-0">
          {/* 問題ステータスバー */}
          <div className="flex items-center justify-between text-xs px-1">
            <div className="flex items-center gap-1.5">
              {currentQuestion && (
                <>
                  <span className="px-2 py-0.5 rounded-full bg-blue-600/30 text-blue-300 font-bold border border-blue-500/40">
                    {currentQuestion.genre}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                    {currentQuestion.difficulty}ランク
                  </span>
                  {currentQuestion.accuracy_rate && (
                    <span className="hidden xs:inline text-slate-400">
                      正答率: {currentQuestion.accuracy_rate}%
                    </span>
                  )}
                </>
              )}
            </div>

            {/* 連勝ストリーク */}
            {streak > 1 && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 font-black border border-orange-500/40 animate-pulse">
                <Flame className="w-3.5 h-3.5 fill-orange-500" />
                <span>{streak}連正解！</span>
              </div>
            )}
          </div>

          {/* タイムバー: 解答中（1文字ごとタイマー） または 全文表示後の5秒間回答猶予 */}
          {playState === 'answering' && (
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75"
                style={{
                  width:
                    settings.thinkingTimeSeconds >= 90
                      ? '100%'
                      : `${(thinkingTimeRemaining / (settings.thinkingTimeSeconds || 4)) * 100}%`,
                }}
              />
            </div>
          )}

          {/* 全文表示後の5秒間猶予バー */}
          {playState === 'reading' && isFullTextWaiting && (
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden border border-amber-500/50">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-75"
                style={{
                  width: `${(fullTextGraceRemaining / 5.0) * 100}%`,
                }}
              />
            </div>
          )}

          {/* 問題文表示スクリーン（みんはや風） */}
          <div className="relative min-h-[130px] sm:min-h-[150px] p-4 sm:p-5 bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl border-2 border-slate-800 shadow-xl flex flex-col justify-between">
            {/* 未開始時 */}
            {playState === 'ready' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-4">
                <span className="text-amber-400 font-bold text-sm mb-1">
                  第 {currentIndex + 1} 問 の準備ができました
                </span>
                <p className="text-xs text-slate-400">
                  下の「問題をスタート」を押すか、Spaceキーで開始します
                </p>
              </div>
            )}

            {/* 文字送り中 / 解答中 / 判定後 */}
            {playState !== 'ready' && playState !== 'finished' && (
              <div className="text-base sm:text-lg leading-relaxed font-bold tracking-wider text-slate-100 break-words">
                {/* 読まれた部分 */}
                <span>{fullQuestionText.slice(0, displayedLength)}</span>
                {/* 文字送り中の点滅カーソル */}
                {playState === 'reading' && !isFullTextWaiting && (
                  <span className="inline-block w-2.5 h-4 bg-amber-400 ml-0.5 animate-pulse" />
                )}
              </div>
            )}

            {/* セッション終了時 */}
            {playState === 'finished' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                <h3 className="text-xl font-black text-amber-400 mb-2">🎉 セッション完了！</h3>
                <p className="text-xs text-slate-300">
                  全 {sessionQueue.length} 問 のトレーニングが終了しました。
                </p>
                <button
                  type="button"
                  onClick={() => startNewSession()}
                  className="mt-4 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  もう一度特訓する
                </button>
              </div>
            )}

            {/* 問題下部フッター情報 */}
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-3 border-t border-slate-800/60 mt-2">
              <span>
                {playState === 'reading' && !isFullTextWaiting && '問題文 送り中...'}
                {playState === 'reading' && isFullTextWaiting && (
                  <span className="text-amber-400 font-extrabold animate-pulse">
                    ⚡ 全文表示！回答猶予: {fullTextGraceRemaining.toFixed(1)}秒 (PUSH可能)
                  </span>
                )}
                {playState === 'answering' && (
                  <span className="text-amber-400 font-bold">
                    次の1文字まで:{' '}
                    {settings.thinkingTimeSeconds >= 90
                      ? '無制限'
                      : `${thinkingTimeRemaining.toFixed(1)}秒`}
                  </span>
                )}
                {playState === 'judged' && '判定完了'}
              </span>
              <span>
                文字数: {displayedLength} / {fullQuestionText.length}字
              </span>
            </div>
          </div>
        </div>

        {/* 中部〜下部: インタラクション操作エリア */}
        <div className="my-auto py-3">
          {/* 1. スタート待機中 */}
          {playState === 'ready' && (
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={startReading}
                className="w-full max-w-xs py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-lg shadow-xl shadow-amber-500/30 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <Play className="w-6 h-6 fill-slate-950" />
                <span>問題をスタート</span>
              </button>
              <span className="text-[11px] text-slate-500">PCは [SPACE] キーでも開始可能</span>
            </div>
          )}

          {/* 2. 文字送り中: 早押しボタン */}
          {playState === 'reading' && (
            <BuzzButton disabled={false} onBuzz={handleBuzz} />
          )}

          {/* 3. ボタン押下後: 解答入力モードに応じたコンポーネント */}
          {playState === 'answering' && currentQuestion && (
            <div className="w-full flex flex-col items-center">
              {settings.mode === 'palette' && (
                <PaletteInput
                  displayAnswer={currentQuestion.display_answer}
                  reading={currentQuestion.reading}
                  onSubmit={handleAnswerSubmit}
                  onCharInput={handleCharInput}
                  onInputChange={handleDraftChange}
                />
              )}

              {settings.mode === 'typing' && (
                <TypingInput
                  onSubmit={handleAnswerSubmit}
                  onCharInput={handleCharInput}
                  onInputChange={handleDraftChange}
                />
              )}

              {settings.mode === 'speed' && (
                <SpeedScoreInput
                  displayAnswer={currentQuestion.display_answer}
                  onJudge={handleSpeedScoreJudge}
                />
              )}
            </div>
          )}

          {/* 4. 判定・リザルト: スラッシュポイント確定位置の分析表示 */}
          {playState === 'judged' && currentQuestion && (
            <SlashResult
              question={currentQuestion}
              isCorrect={isCorrect}
              userAnswer={userAnswer}
              pushedCharIndex={pushedCharIndex}
              onNext={handleNextQuestion}
            />
          )}

          {/* 空キュー時の警告 */}
          {sessionQueue.length === 0 && (
            <div className="text-center p-6 bg-slate-900 rounded-2xl border border-slate-800">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-300">
                条件に一致する問題がありません。
              </p>
              <p className="text-xs text-slate-500 mt-1">
                設定でジャンルや難易度フィルターを緩和してください。
              </p>
              <button
                type="button"
                onClick={() => startNewSession(questions, DEFAULT_SETTINGS)}
                className="mt-3 px-4 py-2 bg-slate-800 text-slate-200 text-xs font-bold rounded-xl"
              >
                フィルターを初期化
              </button>
            </div>
          )}
        </div>

        {/* 最下部: ショートカット案内 */}
        <div className="text-center text-[10px] text-slate-500 py-1 shrink-0">
          <span>PC操作: [Space / Enter] でスタート・早押し・次へ</span>
        </div>
      </main>

      {/* モーダル群 */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        availableGenres={availableGenres}
        totalQuestionCount={questions.length}
      />

      <AiGenerateModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onQuestionsAdded={handleQuestionsAdded}
      />

      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        questions={questions}
      />

      <QuestionListModal
        isOpen={isQuestionListOpen}
        onClose={() => setIsQuestionListOpen(false)}
        questions={questions}
        onQuestionsUpdated={() => {
          const updated = loadQuestions();
          setQuestions(updated);
          startNewSession(updated, settings);
        }}
      />
    </div>
  );
};

export default App;
