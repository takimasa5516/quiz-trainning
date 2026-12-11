/**
 * 問題データおよび統計の永続化管理（LocalStorage）
 */

import { QuizQuestion, SessionSettings } from '../types/quiz';
import defaultQuestionsData from '../data/defaultQuestions.json';

const STORAGE_KEYS = {
  QUESTIONS: 'minhaya_trainer_questions_v1',
  SETTINGS: 'minhaya_trainer_settings_v1',
  API_KEY: 'minhaya_gemini_api_key',
  STREAK: 'minhaya_trainer_streak',
};

export const DEFAULT_SETTINGS: SessionSettings = {
  mode: 'palette',
  speedMultiplier: 1.0,
  thinkingTimeSeconds: 4, // 1文字あたりの制限時間（みんはや準拠: 4秒）
  selectedGenres: [],
  selectedDifficulties: ['S', 'A', 'B', 'C'],
  onlyWeak: false,
  questionCount: 10,
};

/**
 * 全問題データを取得（未保存時はデフォルト156問をロード）
 */
export function loadQuestions(): QuizQuestion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
    if (!raw) {
      // デフォルトデータを保存して返す
      const defaults = defaultQuestionsData as QuizQuestion[];
      saveQuestions(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw) as QuizQuestion[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return defaultQuestionsData as QuizQuestion[];
    }
    return parsed;
  } catch (e) {
    console.error('Failed to load questions from storage:', e);
    return defaultQuestionsData as QuizQuestion[];
  }
}

/**
 * 問題データを全保存
 */
export function saveQuestions(questions: QuizQuestion[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
  } catch (e) {
    console.error('Failed to save questions:', e);
  }
}

/**
 * 個別の問題の解答結果を記録・更新
 */
export function updateQuestionResult(
  questionId: string,
  isCorrect: boolean,
  pushedCharCount: number
): void {
  const list = loadQuestions();
  const q = list.find((item) => item.id === questionId);
  if (!q) return;

  const prevAttempts = q.stats.attempts || 0;
  const prevCorrects = q.stats.corrects || 0;
  const prevAvg = q.stats.avg_push_char || 0;

  const newAttempts = prevAttempts + 1;
  const newCorrects = isCorrect ? prevCorrects + 1 : prevCorrects;
  const newAvg = (prevAvg * prevAttempts + pushedCharCount) / newAttempts;

  q.stats = {
    attempts: newAttempts,
    corrects: newCorrects,
    avg_push_char: Math.round(newAvg * 10) / 10,
    last_played: new Date().toISOString(),
    last_pushed_char: pushedCharCount,
  };

  saveQuestions(list);
}

/**
 * 新しい問題（AI生成問題など）を先頭または末尾に追加
 */
export function addQuestions(newQuestions: QuizQuestion[]): void {
  const current = loadQuestions();
  const currentIds = new Set(current.map((q) => q.id));
  const toAdd = newQuestions.filter((q) => !currentIds.has(q.id));
  const merged = [...toAdd, ...current];
  saveQuestions(merged);
}

/**
 * セッション設定の読み書き
 */
export function loadSettings(): SessionSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: SessionSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
}

/**
 * Gemini API Key の読み書き
 */
export function getApiKey(): string {
  return localStorage.getItem(STORAGE_KEYS.API_KEY) || '';
}

export function setApiKey(key: string): void {
  localStorage.setItem(STORAGE_KEYS.API_KEY, key.trim());
}

/**
 * JSONエクスポート用文字列の生成
 */
export function exportQuestionsJSON(): string {
  const questions = loadQuestions();
  return JSON.stringify(questions, null, 2);
}

/**
 * CSVエクスポート用文字列の生成
 */
export function exportQuestionsCSV(): string {
  const questions = loadQuestions();
  const header = ['ID', '問題文(確定位置は/)', '正解', '読み', 'ジャンル', '難易度', '正答率', '出典', '解説'];
  const rows = questions.map((q) => [
    `"${q.id}"`,
    `"${(q.question || '').replace(/"/g, '""')}"`,
    `"${(q.display_answer || '').replace(/"/g, '""')}"`,
    `"${(q.reading || '').replace(/"/g, '""')}"`,
    `"${q.genre || ''}"`,
    `"${q.difficulty || ''}"`,
    `"${q.accuracy_rate || ''}"`,
    `"${(q.source || '').replace(/"/g, '""')}"`,
    `"${(q.note || '').replace(/"/g, '""')}"`,
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

/**
 * 問題データの初期化（初期156問に戻す）
 */
export function resetToDefaults(): void {
  const defaults = defaultQuestionsData as QuizQuestion[];
  saveQuestions(defaults);
}
