/**
 * Gemini APIを活用した「みんはや形式」時事問題の自動生成エンジン
 */

import { QuizQuestion } from '../types/quiz';

interface GenerateOptions {
  theme: string;
  count: number;
  apiKey: string;
}

// フォールバック候補モデル（優先度順）
const CANDIDATE_MODELS = [
  'gemini-2.0-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-flash-002',
  'gemini-1.5-pro',
  'gemini-1.5-flash',
];

/**
 * APIキーで利用可能な最適モデルを自動検出
 */
async function detectBestModel(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (res.ok) {
      const data = await res.json();
      const models = data.models || [];
      const supported = models
        .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
        .map((m: any) => m.name.replace(/^models\//, ''));

      if (supported.length > 0) {
        // flash 優先でソート
        const flashModels = supported.filter((name: string) => name.includes('flash'));
        const otherGemini = supported.filter((name: string) => !name.includes('flash') && name.includes('gemini'));
        return [...flashModels, ...otherGemini, ...supported];
      }
    }
  } catch (e) {
    console.warn('Could not list models, using fallback list:', e);
  }
  return CANDIDATE_MODELS;
}

export async function generateCurrentAffairsQuestions(
  options: GenerateOptions
): Promise<QuizQuestion[]> {
  const { theme, count, apiKey } = options;

  if (!apiKey) {
    throw new Error('Gemini APIキーが設定されていません。設定画面でAPIキーを入力してください。');
  }

  const prompt = `あなたは「みんなで早押しクイズ（みんはや）」のランク戦（Sランク帯〜Aランク帯）の作問責任者です。
以下のテーマに基づいて、直近の時事問題・最新ニュース・定石知識から、質の高い早押しクイズ問題を【${count}問】作成し、指定のJSON配列形式のみで出力してください。

【テーマ】: ${theme}

【問題文の作成ルール（極めて重要）】:
1. 問題文は必ず「前フリ」と「後フリ」のパラレル構造または分岐構造を持つ、みんはや特有の早押し文体にしてください。
2. 問題文の中で「ここが確定ポイント（これ以上読まなくても答えが一意に定まる地点）」の直後に必ず半角スラッシュ「/」を1つだけ挿入してください。
   例: "2024年のノーベル平和賞を受賞した、/日本の被爆者らで構成される全国組織は何でしょう？"
   例: "MLBにおいて、日本人選手として史上初の「50-50」を達成した、/ロサンゼルス・ドジャースの選手は誰でしょう？"
3. 正解（display_answer）は明確で議論の余地がない単語にしてください。
4. 別解（answers）には、ひらがな表記や略称も含めてください。
5. readingには、正解のひらがな・カタカナ読み（みんはやの文字パレット生成用）を記載してください。
6. noteには、早押し定石としての解説（「『〜』で即押し」「〜と混同注意」など）を簡潔に記載してください。

【出力形式】:
以下のキーを持つJSONオブジェクトの配列（マークダウンのコードブロックなし、または\`\`\`jsonで囲んだ純粋なJSON）のみを出力してください:
[
  {
    "question": "問題文（確定ポイントに半角スラッシュ/を含む）",
    "answers": ["代表正解", "ひらがな別解", "アルファベット略称等"],
    "display_answer": "画面に表示する代表的な正解",
    "reading": "せいかいのよみ（ひらがな）",
    "genre": "時事・社会 または 時事・スポーツ または 時事・IT または 自然科学",
    "difficulty": "A",
    "note": "解説や早押し確定ポイントの解説"
  }
]`;

  // 利用可能なモデルを取得
  const candidateModels = await detectBestModel(apiKey);

  let lastErrorText = '';
  let responseText = '';

  // 候補モデルを順次試行
  for (const model of candidateModels) {
    try {
      // v1beta で試行、ダメなら v1 でも試行
      const endpoints = [
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${apiKey}`,
      ];

      for (const url of endpoints) {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: prompt }],
              },
            ],
            generationConfig: {
              temperature: 0.7,
              topP: 0.95,
              responseMimeType: 'application/json',
            },
          }),
        });

        if (response.ok) {
          const data = await response.json();
          responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (responseText) {
            break; // 成功！
          }
        } else {
          lastErrorText = await response.text();
        }
      }

      if (responseText) {
        break; // 成功したのでモデルループ終了
      }
    } catch (e: any) {
      lastErrorText = e.message || String(e);
    }
  }

  if (!responseText) {
    // エラーメッセージの日本語整形
    if (lastErrorText.includes('API_KEY_INVALID') || lastErrorText.includes('PERMISSION_DENIED')) {
      throw new Error('APIキーが無効です。Google AI Studioで正しいAPIキーを取得して再入力してください。');
    }
    if (lastErrorText.includes('404') || lastErrorText.includes('NOT_FOUND')) {
      throw new Error('利用可能なGeminiモデルが見つかりませんでした。APIキーの権限をご確認ください。');
    }
    throw new Error(`Gemini API エラー: ${lastErrorText || '応答の取得に失敗しました。'}`);
  }

  // JSONパース
  const cleanJsonText = responseText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let rawList: any[];
  try {
    rawList = JSON.parse(cleanJsonText);
  } catch {
    console.error('Failed to parse AI output:', responseText);
    throw new Error('AIの出力をJSONとして解析できませんでした。もう一度お試しください。');
  }

  if (!Array.isArray(rawList)) {
    throw new Error('AIの出力形式が配列ではありませんでした。');
  }

  const timestamp = Date.now();

  const generatedQuestions: QuizQuestion[] = rawList.map((item, index) => {
    let qText = (item.question || '').trim();
    if (!qText.includes('/')) {
      // スラッシュがなければ中盤に挿入
      const comma = qText.indexOf('、');
      if (comma !== -1) {
        qText = qText.slice(0, comma + 1) + '/' + qText.slice(comma + 1);
      } else {
        const half = Math.floor(qText.length / 2);
        qText = qText.slice(0, half) + '/' + qText.slice(half);
      }
    }
    const slashIdx = qText.indexOf('/');

    return {
      id: `ai_gen_${timestamp}_${index + 1}`,
      question: qText,
      answers: Array.isArray(item.answers) && item.answers.length > 0 ? item.answers : [item.display_answer],
      display_answer: item.display_answer || item.answers?.[0] || '正解',
      reading: item.reading || item.display_answer || '',
      slash_index: slashIdx,
      genre: item.genre || '時事・社会',
      difficulty: (['S', 'A', 'B', 'C'].includes(item.difficulty) ? item.difficulty : 'A') as any,
      accuracy_rate: 45,
      source: `AI生成時事 (${theme})`,
      note: item.note || '',
      stats: {
        attempts: 0,
        corrects: 0,
        avg_push_char: 0,
        last_played: null,
      },
    };
  });

  return generatedQuestions;
}
