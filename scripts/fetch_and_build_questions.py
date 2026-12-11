# -*- coding: utf-8 -*-
"""
mininome（みんはや道場）およびQuizooからクイズ問題を抽出し、
みんはやトレーナー用の標準問題JSON（確定ポイント付き）を生成するスクリプト
"""

import urllib.request
import re
import json
import html
import os

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
}

ARTICLES = [
    {
        "url": "https://mininome.com/science%ef%bc%92/",
        "genre": "自然科学",
        "default_diff": "A",
        "name": "自然科学（上級）"
    },
    {
        "url": "https://mininome.com/minhaya-science/",
        "genre": "自然科学",
        "default_diff": "C",
        "name": "自然科学（初級）"
    },
    {
        "url": "https://mininome.com/bungaku-a/",
        "genre": "文学・ことば",
        "default_diff": "A",
        "name": "文学・ことば（上級）"
    },
    {
        "url": "https://mininome.com/bungaku-c/",
        "genre": "文学・ことば",
        "default_diff": "C",
        "name": "文学・ことば（初級）"
    },
    {
        "url": "https://mininome.com/minhaya-sports-b/",
        "genre": "スポーツ・趣味",
        "default_diff": "B",
        "name": "スポーツ・趣味（中級〜上級）"
    },
    {
        "url": "https://mininome.com/sports-c/",
        "genre": "スポーツ・趣味",
        "default_diff": "C",
        "name": "スポーツ・趣味（初級）"
    },
    {
        "url": "https://mininome.com/minhaya-art-b/",
        "genre": "芸術・エンタメ",
        "default_diff": "B",
        "name": "芸術・エンタメ（中級以上）"
    }
]

def clean_html(text):
    text = re.sub(r'<[^>]+>', '', text)
    text = html.unescape(text)
    return text.strip()

def add_slash_point(question):
    """
    問題文に確定ポイント（スラッシュ）がなければ、
    定石パターン（「〜ですが、」「〜といい、」「〜を指す、」「〜という意味がある、」等）で自動付与
    """
    if '/' in question or '／' in question:
        return question.replace('／', '/')
    
    # 代表的な前フリ・分岐パターン
    patterns = [
        r'(ですが、|ですが|ではありますが、)',
        r'(という意味がある、|という意味がある|という言葉がある、)',
        r'(と総称される[0-9０-９一二三四五六七八九十]+つとは、)',
        r'(とも呼ばれる、|とも呼ばれる)',
        r'(の略称で|の頭文字をとった)',
        r'(を指す、|を指す)',
    ]
    for p in patterns:
        m = re.search(p, question)
        if m:
            idx = m.end()
            return question[:idx] + '/' + question[idx:]
    
    # 読点「、」があれば最初の読点の直後
    comma_idx = question.find('、')
    if 5 <= comma_idx <= len(question) - 10:
        return question[:comma_idx+1] + '/' + question[comma_idx+1:]
    
    # なければ全体の約40%の位置
    split_pos = int(len(question) * 0.4)
    return question[:split_pos] + '/' + question[split_pos:]

def fetch_url(url):
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            return res.read().decode('utf-8', errors='ignore')
    except Exception as e:
        print(f"Failed to fetch {url}: {e}")
        return None

def parse_mininome_html(html_text, genre, default_diff, article_name):
    questions = []
    
    # jin-ac-box02 を抽出
    # <div class="jin-ac-box02-title">(問題文)</div>
    # <div class="jin-ac-box02-inner">...(正解)...(解説)...</div>
    
    blocks = re.split(r'第\s*([0-9０-９]+)\s*問', html_text)
    if len(blocks) <= 1:
        # パターン2: 直接 jin-ac-box02 を探す
        matches = re.findall(
            r'<div class="jin-ac-box02-title">(.*?)</div>\s*<div class="jin-ac-box02-inner">(.*?)</div>\s*</div>',
            html_text,
            re.DOTALL
        )
        for i, (q_raw, inner_raw) in enumerate(matches, 1):
            q_text = clean_html(q_raw)
            if not q_text:
                continue
            
            # 正解抽出
            ans_m = re.search(r'<span[^>]*color:\s*(?:#ff0000|red)[^>]*>(.*?)</span>', inner_raw, re.IGNORECASE)
            if not ans_m:
                ans_m = re.search(r'<strong>(.*?)</strong>', inner_raw)
            
            answer = clean_html(ans_m.group(1)) if ans_m else ""
            if not answer:
                continue
            
            # 正答率抽出（前後のテキストから）
            acc = 50
            
            note = clean_html(inner_raw)
            # 解説から正解部分を取り除く
            note = note.replace(answer, '').strip()
            if len(note) > 150:
                note = note[:150] + '...'
            
            q_with_slash = add_slash_point(q_text)
            slash_idx = q_with_slash.find('/')
            
            diff = "B"
            if acc < 40:
                diff = "S"
            elif acc < 55:
                diff = "A"
            elif acc < 70:
                diff = "B"
            else:
                diff = "C"

            questions.append({
                "id": f"min_{genre[:2]}_{i}_{hash(q_text) % 10000}",
                "question": q_with_slash,
                "answers": [answer],
                "display_answer": answer,
                "reading": answer, # ひらがな・カタカナは後で正規化
                "slash_index": slash_idx,
                "genre": genre,
                "difficulty": diff,
                "accuracy_rate": acc,
                "source": f"mininome ({article_name})",
                "note": note,
                "stats": {
                    "attempts": 0,
                    "corrects": 0,
                    "avg_push_char": 0,
                    "last_played": None
                }
            })
        return questions

    # blocks を処理
    for k in range(1, len(blocks), 2):
        q_num = blocks[k]
        body = blocks[k+1]
        
        # 正答率
        acc_m = re.search(r'正答率\s*[：:]\s*(?:<strong>)?([0-9]+)％', body)
        acc = int(acc_m.group(1)) if acc_m else 50
        
        # タイトル・問題文
        title_m = re.search(r'<div class="jin-ac-box02-title">(.*?)</div>', body, re.DOTALL)
        if not title_m:
            continue
        q_text = clean_html(title_m.group(1))
        
        # 答え
        inner_m = re.search(r'<div class="jin-ac-box02-inner">(.*?)</div>\s*</div>', body, re.DOTALL)
        if not inner_m:
            continue
        inner_raw = inner_m.group(1)
        
        ans_m = re.search(r'<span[^>]*color:\s*(?:#ff0000|red)[^>]*>(.*?)</span>', inner_raw, re.IGNORECASE)
        if not ans_m:
            ans_m = re.search(r'<strong><span[^>]*>(.*?)</span></strong>', inner_raw)
        if not ans_m:
            ans_m = re.search(r'<strong>(.*?)</strong>', inner_raw)
            
        answer = clean_html(ans_m.group(1)) if ans_m else ""
        if not answer:
            continue
        # 答えのゴミ取り
        answer = answer.replace('正解は', '').replace('です。', '').strip()
        
        note = clean_html(inner_raw)
        note = note.replace('正解は' + answer, '').strip()
        if len(note) > 120:
            note = note[:120] + '...'
            
        q_with_slash = add_slash_point(q_text)
        slash_idx = q_with_slash.find('/')
        
        diff = "B"
        if acc <= 40:
            diff = "S"
        elif acc <= 55:
            diff = "A"
        elif acc <= 70:
            diff = "B"
        else:
            diff = "C"

        questions.append({
            "id": f"min_{genre[:2]}_{q_num}_{hash(q_text) % 10000}",
            "question": q_with_slash,
            "answers": [answer],
            "display_answer": answer,
            "reading": answer,
            "slash_index": slash_idx,
            "genre": genre,
            "difficulty": diff,
            "accuracy_rate": acc,
            "source": f"mininome ({article_name})",
            "note": note,
            "stats": {
                "attempts": 0,
                "corrects": 0,
                "avg_push_char": 0,
                "last_played": None
            }
        })

    return questions

def get_quizoo_curated_questions():
    """
    Quizoo (アメリカ横断ウルトラクイズ 機内ペーパークイズ・過去問) の良問キュレーション
    """
    raw_list = [
        {
            "q": "アメリカの1ドル紙幣の裏面に描かれている、/未完成のピラミッドの頂上にある「目」のことを何と呼ぶでしょう？",
            "a": "プロビデンスの目",
            "reading": "ぷろびでんすのめ",
            "genre": "生活・雑学",
            "diff": "B",
            "note": "神の全能の目を表す意匠。フリーメイソンの象徴とも。"
        },
        {
            "q": "お寿司やおにぎりの具としても人気のサケ（鮭）は、/その身はサーモンピンクですが生物学的には何魚に分類されるでしょう？",
            "a": "白身魚",
            "reading": "しろみざかな",
            "genre": "自然科学",
            "diff": "B",
            "note": "筋肉中のミオグロビンが少ないため白身魚。オキアミのアスタキサンチンで赤くなる。"
        },
        {
            "q": "有名な童謡『犬のおまわりさん』で、/迷子になって泣いている子猫ちゃんの名前は何でしょう？",
            "a": "わからない",
            "reading": "わからない",
            "genre": "文学・ことば",
            "diff": "B",
            "note": "歌詞は「からすにきいてもわからない すずめにきいてもわからない」。"
        },
        {
            "q": "楽譜の最初に書かれている「ト音記号」は、/あるアルファベットの文字がデザイン化されてできたものです。そのアルファベットは何でしょう？",
            "a": "G",
            "reading": "じー",
            "genre": "芸術・エンタメ",
            "diff": "B",
            "note": "ト音＝G音（ソ）の位置を表すことから、Gの文字が変化して作られた。"
        },
        {
            "q": "勝負事などで事前に申し合わせて負ける「八百長」の語源となった、/実在した店主「長兵衛」さんの職業は何だったでしょう？",
            "a": "八百屋",
            "reading": "やおや",
            "genre": "社会",
            "diff": "C",
            "note": "八百屋の長兵衛（八百長）が囲碁の勝負でわざと負けて機嫌をとっていた故事から。"
        },
        {
            "q": "ペットボトル飲料の中で、/底の形が「花びら」のようにデコボコしているペタロイド形状のものは、主にどんな種類の飲み物でしょう？",
            "a": "炭酸飲料",
            "reading": "たんさんいんりょう",
            "genre": "生活・雑学",
            "diff": "C",
            "note": "高い内圧に耐えられるよう、底面が球面の集合体（花びら状）になっている。"
        },
        {
            "q": "太陽系の惑星の中で、/平均密度が水よりも低く、巨大なプールがあれば「水に浮かぶ」と言われている星はどれでしょう？",
            "a": "土星",
            "reading": "どせい",
            "genre": "自然科学",
            "diff": "C",
            "note": "土星の平均密度は約0.69 g/cm³で、水（1.0 g/cm³）より軽い。"
        },
        {
            "q": "千円札の肖像としても知られる細菌学者・野口英世が、/1歳の時に大やけどを負ったのは何に落ちてしまったからでしょう？",
            "a": "囲炉裏",
            "reading": "いろり",
            "genre": "地理・歴史",
            "diff": "B",
            "note": "福島県の生家で囲炉裏に落ちて左手に大火傷を負った。"
        },
        {
            "q": "ニューヨークの象徴「自由の女神像」は、/現在は緑色ですが、フランスから贈られて完成したばかりの時は何色だったでしょう？",
            "a": "銅色",
            "reading": "どういろ",
            "genre": "地理・歴史",
            "diff": "B",
            "note": "表面が銅製のため元は赤茶色。酸化して緑青（ろくしょう）に覆われた。"
        },
        {
            "q": "相撲の土俵は円形ですが、/オリンピック競技にもなっている「柔道」の試合場の形は何でしょう？",
            "a": "四角形",
            "reading": "しかくけい",
            "genre": "スポーツ・趣味",
            "diff": "C",
            "note": "柔道の試合場は8〜10メートル四方の正方形（四角形）。"
        }
    ]
    
    results = []
    for i, item in enumerate(raw_list, 1):
        slash_idx = item["q"].find('/')
        results.append({
            "id": f"quizoo_ultra_{i}",
            "question": item["q"],
            "answers": [item["a"]],
            "display_answer": item["a"],
            "reading": item["reading"],
            "slash_index": slash_idx,
            "genre": item["genre"],
            "difficulty": item["diff"],
            "accuracy_rate": 65 if item["diff"] == "C" else 45,
            "source": "Quizoo (ウルトラクイズ機内ペーパー)",
            "note": item["note"],
            "stats": {
                "attempts": 0,
                "corrects": 0,
                "avg_push_char": 0,
                "last_played": None
            }
        })
    return results

def get_current_affairs_seed_questions():
    """
    直近の時事問題（みんはやランク戦頻出の定石・ニュース）
    """
    items = [
        {
            "q": "2024年のノーベル平和賞を受賞した、/日本の被爆者らで構成される全国組織は何でしょう？",
            "a": "日本被団協",
            "reading": "にほんひだんきょう",
            "answers": ["日本被団協", "日本原水爆被害者団体協議会"],
            "genre": "時事・社会",
            "diff": "A",
            "note": "核兵器のない世界の実現に向けた長年の草の根活動が評価された。"
        },
        {
            "q": "2024年パリオリンピックのブレイキン女子で、/初代金メダルに輝いた日本のダンサーは誰でしょう？",
            "a": "AMI",
            "reading": "あみ",
            "answers": ["AMI", "アミ", "湯浅亜実"],
            "genre": "時事・スポーツ",
            "diff": "A",
            "note": "本名は湯浅亜実。パリ五輪の新競技ブレイキンで初代女王に。"
        },
        {
            "q": "2024年7月に発行された日本の新千円札の肖像に採用された、/「近代日本医学の父」と称される細菌学者は誰でしょう？",
            "a": "北里柴三郎",
            "reading": "きたざとしばさぶろう",
            "answers": ["北里柴三郎", "きたざとしばさぶろう"],
            "genre": "時事・社会",
            "diff": "B",
            "note": "破傷風菌の純粋培養や血清療法の確立で知られる。"
        },
        {
            "q": "2024年7月に発行された新一万円札の肖像に採用された、/「日本資本主義の父」と呼ばれる実業家は誰でしょう？",
            "a": "渋沢栄一",
            "reading": "しぶさわえいいち",
            "answers": ["渋沢栄一", "しぶさわえいいち"],
            "genre": "時事・社会",
            "diff": "C",
            "note": "第一国立銀行をはじめ約500もの企業の設立に関わった。"
        },
        {
            "q": "MLBにおいて、日本人選手として史上初めてシーズン50本塁打50盗塁の/「50-50」を達成したドジャースの選手は誰でしょう？",
            "a": "大谷翔平",
            "reading": "おおたにしょうへい",
            "answers": ["大谷翔平", "おおたにしょうへい"],
            "genre": "時事・スポーツ",
            "diff": "C",
            "note": "2024年シーズンに前人未到の54本塁打・59盗塁を記録。"
        },
        {
            "q": "生成AIブームの火付け役となった「ChatGPT」を/開発・提供しているアメリカの人工知能研究所は何でしょう？",
            "a": "OpenAI",
            "reading": "おーぷんえーあい",
            "answers": ["OpenAI", "オープンAI"],
            "genre": "時事・IT",
            "diff": "B",
            "note": "サム・アルトマンらがCEOを務める米国のAI研究企業。"
        }
    ]
    results = []
    for i, it in enumerate(items, 1):
        slash_idx = it["q"].find('/')
        results.append({
            "id": f"seed_news_{i}",
            "question": it["q"],
            "answers": it["answers"],
            "display_answer": it["a"],
            "reading": it["reading"],
            "slash_index": slash_idx,
            "genre": it["genre"],
            "difficulty": it["diff"],
            "accuracy_rate": 50,
            "source": "最新時事クイズ",
            "note": it["note"],
            "stats": {
                "attempts": 0,
                "corrects": 0,
                "avg_push_char": 0,
                "last_played": None
            }
        })
    return results

def main():
    all_questions = []
    
    # 1. mininome からのスクレイピング
    for art in ARTICLES:
        print(f"Fetching {art['name']} from {art['url']}...")
        html_content = fetch_url(art["url"])
        if html_content:
            qs = parse_mininome_html(html_content, art["genre"], art["default_diff"], art["name"])
            print(f"  -> Extracted {len(qs)} questions")
            all_questions.extend(qs)
        else:
            print("  -> Skipped")

    # 2. Quizoo の問題
    print("Adding Quizoo curated questions...")
    quizoo_qs = get_quizoo_curated_questions()
    all_questions.extend(quizoo_qs)
    print(f"  -> Added {len(quizoo_qs)} questions")

    # 3. 直近時事問題シード
    print("Adding Current Affairs seed questions...")
    news_qs = get_current_affairs_seed_questions()
    all_questions.extend(news_qs)
    print(f"  -> Added {len(news_qs)} questions")

    # 重複排除
    seen = set()
    unique_questions = []
    for q in all_questions:
        norm = re.sub(r'[/／\s]', '', q["question"])
        if norm not in seen:
            seen.add(norm)
            unique_questions.append(q)

    print(f"Total Unique Questions: {len(unique_questions)}")

    # 保存先
    out_dir = os.path.join(os.path.dirname(__file__), "..", "src", "data")
    os.makedirs(out_dir, exist_ok=True)
    out_file = os.path.join(out_dir, "defaultQuestions.json")
    
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(unique_questions, f, ensure_ascii=False, indent=2)

    print(f"Saved successfully to: {out_file}")

if __name__ == '__main__':
    main()
