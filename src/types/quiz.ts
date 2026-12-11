/**
 * クイズ問題および学習ステータスの型定義
 */

export type Difficulty = 'S' | 'A' | 'B' | 'C';

export type Genre = 
  | '自然科学'
  | '文学・ことば'
  | 'スポーツ・趣味'
  | '芸術・エンタメ'
  | '社会'
  | '地理・歴史'
  | '生活・雑学'
  | '時事・社会'
  | '時事・スポーツ'
  | '時事・IT'
  | 'その他';

export interface QuizQuestion {
  id: string;
  question: string; // スラッシュ '/' が確定ポイント
  answers: string[]; // 正解リスト（別名含む）
  display_answer: string; // 表示用代表正解
  reading?: string; // ひらがな・カタカナ読み
  slash_index: number; // 理想の確定ポイント（文字インデックス）
  genre: Genre | string;
  difficulty: Difficulty;
  accuracy_rate?: number; // みんはや過去問の正答率（％）
  source: string; // 出典（mininome, Quizoo, AI生成など）
  note?: string; // 解説・前フリ後フリのポイント
  stats: {
    attempts: number; // 挑戦回数
    corrects: number; // 正解回数
    avg_push_char: number; // 平均押下文字数
    last_played: string | null; // 最終挑戦日時 (ISO string)
    last_pushed_char?: number; // 直近の押下文字数
  };
}

export type InputMode = 'palette' | 'typing' | 'speed';

export type PlayState = 
  | 'ready'       // 開始待機
  | 'reading'     // 問題文文字送り中
  | 'answering'   // ボタン押下後・解答入力中（シンキングタイム）
  | 'judged'      // 判定・スラッシュポイント確認・解説表示
  | 'finished';   // セッション終了

export interface SessionSettings {
  mode: InputMode;
  speedMultiplier: number; // 0.8, 1.0, 1.2, 1.5, 2.0
  thinkingTimeSeconds: number; // 5, 7, 10
  selectedGenres: string[];
  selectedDifficulties: Difficulty[];
  onlyWeak: boolean; // 間違えた問題・低正答率のみ
  questionCount: number; // 1セッションあたりの問題数 (10, 20, 50, all)
}

export interface UserOverallStats {
  totalAttempts: number;
  totalCorrects: number;
  avgSlashDelta: number; // 理想スラッシュ位置との平均差（負なら手前押し、正なら遅れ押し）
  currentStreak: number;
  bestStreak: number;
}
