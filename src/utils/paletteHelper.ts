/**
 * みんはや風 文字パレット生成 & 入力判定ユーティリティ
 */

// ひらがなダミー文字
const HIRAGANA_DUMMY = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽっゃゅょ';

// カタカナダミー文字
const KATAKANA_DUMMY = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワンガギグゲウザジズゼゾダヂヅデドバビブベボパピプペポッャュョー';

// 英数字ダミー
const ALPHABET_DUMMY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * 全角・半角、カタカナ・ひらがな、空白を正規化して判定比較
 */
export function normalizeAnswer(str: string): string {
  if (!str) return '';
  return str
    .trim()
    .toLowerCase()
    // 全角英数を半角に変換
    .replace(/[！-～]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
    // カタカナをひらがなに変換
    .replace(/[\u30a1-\u30f6]/g, (match) => String.fromCharCode(match.charCodeAt(0) - 0x60))
    // 記号や空白を除去
    .replace(/[\s・\-_/／.,!?:;()（）「」『』]/g, '');
}

/**
 * 正解判定
 */
export function checkAnswer(userInput: string, targetQuestionAnswers: string[]): boolean {
  const normUser = normalizeAnswer(userInput);
  if (!normUser) return false;

  for (const ans of targetQuestionAnswers) {
    const normAns = normalizeAnswer(ans);
    if (normUser === normAns) return true;
  }
  return false;
}

/**
 * 入力対象の文字列（クリーンな解答文字配列）を取得
 */
export function getAnswerCharacters(displayAnswer: string, reading?: string): string[] {
  // 漢字が含まれていて読み仮名がある場合は読み仮名を優先
  const hasKanji = /[\u4e00-\u9faf]/.test(displayAnswer);
  const source = (hasKanji && reading && !/[\u4e00-\u9faf]/.test(reading)) ? reading : displayAnswer;
  
  // 記号や空白を除去
  const cleaned = source.replace(/[\s・\-_/／.,!?:;()（）「」『』]/g, '');
  return Array.from(cleaned);
}

/**
 * みんはや準拠の文字パレットを生成
 * - 合計文字数を 8文字（4×2）または 10文字（5×2）に抑えて視認性を最大化
 * - 正解の文字種（ひらがな/カタカナ/英字）に合わせてダミー文字を選択
 */
export function generateMinhayaPalette(
  displayAnswer: string,
  reading?: string
): { palette: string[]; targetLength: number } {
  const answerChars = getAnswerCharacters(displayAnswer, reading);
  const targetLength = answerChars.length;

  // みんはや準拠のパレット総文字数を決定
  // 4文字以下 -> 8文字 (4×2)
  // 5〜6文字  -> 10文字 (5×2)
  // 7文字以上 -> 12文字 (6×2)
  let targetCount = 8;
  if (targetLength >= 7) {
    targetCount = Math.max(12, targetLength + 2);
  } else if (targetLength >= 5) {
    targetCount = 10;
  }

  // 正解文字の種類を判定
  const firstChar = answerChars[0] || 'あ';
  let dummyPool = HIRAGANA_DUMMY;

  if (/[a-zA-Z0-9]/.test(firstChar)) {
    dummyPool = ALPHABET_DUMMY;
  } else if (/[\u30a1-\u30f6ー]/.test(firstChar)) {
    dummyPool = KATAKANA_DUMMY;
  } else {
    dummyPool = HIRAGANA_DUMMY;
  }

  // 正解文字をそのままセット（重複文字も保持）
  const result: string[] = [...answerChars];

  // ダミー文字を追加
  const usedDummies = new Set<string>(answerChars);
  while (result.length < targetCount) {
    const randChar = dummyPool[Math.floor(Math.random() * dummyPool.length)];
    if (!usedDummies.has(randChar)) {
      usedDummies.add(randChar);
      result.push(randChar);
    }
  }

  // Fisher-Yates シャッフル
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return {
    palette: result,
    targetLength,
  };
}
