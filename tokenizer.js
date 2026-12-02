/**
 * ============================================================================
 * JAPANESE MORPHOLOGICAL TOKENIZER & DICTIONARY ENGINE
 * Hybrid Longest-Match + De-inflection + Accurate Hiragana Furigana Engine
 * Zero Emojis • Paragraph-Safe Rendering • 60fps Smooth Token Interaction
 * ============================================================================
 */

(function () {
  'use strict';

  // --- Romaji & Katakana to Hiragana Converters for Authentic Furigana ---
  const ROMAJI_TABLE = {
    'kya':'きゃ','kyu':'きゅ','kyo':'きょ','sha':'しゃ','shu':'しゅ','sho':'しょ','cha':'ちゃ','chu':'ちゅ','cho':'ちょ',
    'nya':'にゃ','nyu':'にゅ','nyo':'にょ','hya':'ひゃ','hyu':'ひゅ','hyo':'ひょ','mya':'みゃ','myu':'みゅ','myo':'みょ',
    'rya':'りゃ','ryu':'りゅ','ryo':'りょ','gya':'ぎゃ','gyu':'ぎゅ','gyo':'ぎょ','ja':'じゃ','ju':'じゅ','jo':'じょ',
    'bya':'びゃ','byu':'びゅ','byo':'びょ','pya':'ぴゃ','pyu':'ぴゅ','pyo':'ぴょ',
    'ka':'か','ki':'き','ku':'く','ke':'け','ko':'こ','sa':'さ','shi':'し','su':'す','se':'せ','so':'そ',
    'ta':'た','chi':'ち','tsu':'つ','te':'て','to':'と','na':'な','ni':'に','nu':'ぬ','ne':'ね','no':'の',
    'ha':'は','hi':'ひ','fu':'ふ','he':'へ','ho':'ほ','ma':'ま','mi':'み','mu':'む','me':'め','mo':'も',
    'ya':'や','yu':'ゆ','yo':'よ','ra':'ら','ri':'り','ru':'る','re':'れ','ro':'ろ','wa':'わ','wo':'を','nn':'ん',
    'ga':'が','gi':'ぎ','gu':'ぐ','ge':'げ','go':'ご','za':'ざ','ji':'じ','zu':'ず','ze':'ぜ','zo':'ぞ',
    'da':'だ','di':'ぢ','du':'づ','de':'で','do':'ど','ba':'ば','bi':'び','bu':'ぶ','be':'べ','bo':'ぼ',
    'pa':'ぱ','pi':'ぴ','pu':'ぷ','pe':'ぺ','po':'ぽ',
    'a':'あ','i':'い','u':'う','e':'え','o':'お','n':'ん'
  };

  function katakanaToHiragana(str) {
    if (!str) return '';
    return str.replace(/[\u30A1-\u30F6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  }

  function romajiToHiragana(text) {
    if (!text || typeof text !== 'string') return '';
    let s = text.toLowerCase()
      .replace(/\([^)]*\)/g, '')
      .trim()
      .replace(/shou/g, 'しょう').replace(/chou/g, 'ちょう').replace(/ryou/g, 'りょう')
      .replace(/kyou/g, 'きょう').replace(/gyou/g, 'ぎょう').replace(/byou/g, 'びょう').replace(/pyou/g, 'ぴょう')
      .replace(/shuu/g, 'しゅう').replace(/chuu/g, 'ちゅう').replace(/ryuu/g, 'りゅう')
      .replace(/kyuu/g, 'きゅう').replace(/gyuu/g, 'ぎゅう').replace(/juu/g, 'じゅう')
      .replace(/tt/g, 'っt').replace(/kk/g, 'っk').replace(/ss/g, 'っs').replace(/pp/g, 'っp');
    for (const k of Object.keys(ROMAJI_TABLE).sort((a, b) => b.length - a.length)) {
      s = s.split(k).join(ROMAJI_TABLE[k]);
    }
    return s;
  }

  function normalizeReadingToHiragana(raw) {
    if (!raw || typeof raw !== 'string') return '';
    let first = raw.split(/[,/]/)[0].trim().replace(/\([^)]*\)/g, '').replace(/[()（）\-・.\s]/g, '');
    if (/[a-zA-Z]/.test(first)) {
      first = romajiToHiragana(first);
    }
    first = katakanaToHiragana(first);
    return first;
  }

  function escapeHtmlAttr(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeHtmlText(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // --- Built-in Particles, Grammar, and Passage Vocabulary Lexicon ---
  const BUILTIN_LEXICON = {
    // Particles & Conjunctions
    "は": { base: "は", reading: "は (wa)", pos: "Particle", meanings: ["topic marker"] },
    "が": { base: "が", reading: "が", pos: "Particle", meanings: ["subject marker", "but / however"] },
    "を": { base: "を", reading: "を (o)", pos: "Particle", meanings: ["direct object marker"] },
    "に": { base: "に", reading: "に", pos: "Particle", meanings: ["at", "in", "to", "for (time / target / destination)"] },
    "で": { base: "で", reading: "で", pos: "Particle", meanings: ["at / in (location of action)", "by means of", "with"] },
    "へ": { base: "へ", reading: "へ (e)", pos: "Particle", meanings: ["to", "towards (direction marker)"] },
    "と": { base: "と", reading: "と", pos: "Particle", meanings: ["and", "with", "quotation particle"] },
    "も": { base: "も", reading: "も", pos: "Particle", meanings: ["also", "too", "as well"] },
    "から": { base: "から", reading: "から", pos: "Particle", meanings: ["from", "since", "because"] },
    "まで": { base: "まで", reading: "まで", pos: "Particle", meanings: ["until", "up to", "by"] },
    "までに": { base: "までに", reading: "までに", pos: "Particle", meanings: ["by (deadline)"] },
    "より": { base: "より", reading: "より", pos: "Particle", meanings: ["more than", "rather than"] },
    "など": { base: "など", reading: "など", pos: "Particle", meanings: ["etc.", "and so on", "such as"] },
    "ね": { base: "ね", reading: "ね", pos: "Particle", meanings: ["isn't it?", "right?"] },
    "よ": { base: "よ", reading: "よ", pos: "Particle", meanings: ["you know", "emphasis"] },
    "か": { base: "か", reading: "か", pos: "Particle", meanings: ["question marker", "or"] },
    "の": { base: "の", reading: "の", pos: "Particle", meanings: ["possessive ('s)", "nominalizer"] },
    "ので": { base: "ので", reading: "ので", pos: "Conjunction", meanings: ["because", "since"] },
    "のに": { base: "のに", reading: "のに", pos: "Conjunction", meanings: ["although", "even though", "in spite of"] },
    "けど": { base: "けど", reading: "けど", pos: "Conjunction", meanings: ["but", "although"] },
    "けれど": { base: "けれど", reading: "けれど", pos: "Conjunction", meanings: ["but", "however"] },
    "しかし": { base: "しかし", reading: "しかし", pos: "Conjunction", meanings: ["however", "but"] },
    "だから": { base: "だから", reading: "だから", pos: "Conjunction", meanings: ["therefore", "so"] },
    "それで": { base: "それで", reading: "それで", pos: "Conjunction", meanings: ["and so", "therefore"] },
    "また": { base: "また", reading: "また", pos: "Conjunction", meanings: ["also", "again", "moreover"] },
    "そして": { base: "そして", reading: "そして", pos: "Conjunction", meanings: ["and then", "and also"] },
    "それから": { base: "それから", reading: "それから", pos: "Conjunction", meanings: ["after that", "and then"] },
    "ですから": { base: "ですから", reading: "ですから", pos: "Conjunction", meanings: ["therefore", "so (polite)"] },
    "でも": { base: "でも", reading: "でも", pos: "Conjunction", meanings: ["but", "however", "even"] },
    "実は": { base: "実は", reading: "じつは", pos: "Adverb", meanings: ["actually", "to tell the truth"] },
    "例えば": { base: "例えば", reading: "たとえば", pos: "Adverb", meanings: ["for example", "for instance"] },
    "によって": { base: "によって", reading: "によって", pos: "Grammar", meanings: ["depending on", "according to", "by means of"] },
    "について": { base: "について", reading: "について", pos: "Grammar", meanings: ["about", "concerning", "regarding"] },
    "ため": { base: "ため", reading: "ため", pos: "Noun / Grammar", meanings: ["because of", "for the sake of", "in order to"] },
    "ように": { base: "ように", reading: "ように", pos: "Grammar", meanings: ["so that", "in order to", "like"] },
    "かわり": { base: "代わり", reading: "かわり", pos: "Noun", meanings: ["substitute", "instead of"] },
    "つもり": { base: "つもり", reading: "つもり", pos: "Noun / Grammar", meanings: ["intention", "plan"] },
    "はず": { base: "はず", reading: "はず", pos: "Noun / Grammar", meanings: ["expected to", "supposed to"] },

    // Adverbs & Expressions
    "いつも": { base: "いつも", reading: "いつも", pos: "Adverb", meanings: ["always", "usually"] },
    "よく": { base: "よく", reading: "よく", pos: "Adverb", meanings: ["often", "well"] },
    "ときどき": { base: "時々", reading: "ときどき", pos: "Adverb", meanings: ["sometimes"] },
    "時々": { base: "時々", reading: "ときどき", pos: "Adverb", meanings: ["sometimes"] },
    "あまり": { base: "あまり", reading: "あまり", pos: "Adverb", meanings: ["not very (with negative)"] },
    "ぜんぜん": { base: "全然", reading: "ぜんぜん", pos: "Adverb", meanings: ["not at all (with negative)"] },
    "とても": { base: "とても", reading: "とても", pos: "Adverb", meanings: ["very", "exceedingly"] },
    "たいへん": { base: "大変", reading: "たいへん", pos: "Adverb / na-Adj", meanings: ["very", "tough", "hard"] },
    "大変": { base: "大変", reading: "たいへん", pos: "Adverb / na-Adj", meanings: ["very", "tough", "serious"] },
    "少し": { base: "少し", reading: "すこし", pos: "Adverb", meanings: ["a little", "a few"] },
    "少しずつ": { base: "少しずつ", reading: "すこしずつ", pos: "Adverb", meanings: ["little by little"] },
    "たくさん": { base: "たくさん", reading: "たくさん", pos: "Adverb", meanings: ["many", "a lot"] },
    "おおぜい": { base: "大勢", reading: "おおぜい", pos: "Noun / Adverb", meanings: ["many people", "crowd"] },
    "もう": { base: "もう", reading: "もう", pos: "Adverb", meanings: ["already", "anymore"] },
    "まだ": { base: "まだ", reading: "まだ", pos: "Adverb", meanings: ["still", "not yet"] },
    "だんだん": { base: "だんだん", reading: "だんだん", pos: "Adverb", meanings: ["gradually", "little by little"] },
    "初めて": { base: "初めて", reading: "はじめて", pos: "Adverb", meanings: ["for the first time"] },
    "初め": { base: "初め", reading: "はじめ", pos: "Noun", meanings: ["beginning", "start"] },
    "最初": { base: "最初", reading: "さいしょ", pos: "Noun / Adverb", meanings: ["first", "beginning"] },
    "一番": { base: "一番", reading: "いちばん", pos: "Adverb", meanings: ["most", "best", "number one"] },
    "いちばん": { base: "一番", reading: "いちばん", pos: "Adverb", meanings: ["most", "best", "number one"] },
    "特に": { base: "特に", reading: "とくに", pos: "Adverb", meanings: ["especially", "particularly"] },
    "本当に": { base: "本当に", reading: "ほんとうに", pos: "Adverb", meanings: ["really", "truly"] },
    "いっしょに": { base: "一緒に", reading: "いっしょに", pos: "Adverb", meanings: ["together"] },
    "一緒に": { base: "一緒に", reading: "いっしょに", pos: "Adverb", meanings: ["together"] },
    "なかなか": { base: "なかなか", reading: "なかなか", pos: "Adverb", meanings: ["quite", "not easily (with negative)"] },
    "きっと": { base: "きっと", reading: "きっと", pos: "Adverb", meanings: ["surely", "undoubtedly"] },
    "すぐ": { base: "すぐ", reading: "すぐ", pos: "Adverb", meanings: ["immediately", "soon"] },
    "自然に": { base: "自然に", reading: "しぜんに", pos: "Adverb", meanings: ["naturally", "spontaneously"] },
    "気持ちよく": { base: "気持ちよく", reading: "きもちよく", pos: "Adverb", meanings: ["pleasantly", "comfortably"] },
    "気持ち": { base: "気持ち", reading: "きもち", pos: "Noun", meanings: ["feeling", "mood"] },

    // People, Titles & Nouns from Passages
    "わたし": { base: "私", reading: "わたし", pos: "Pronoun", meanings: ["I", "me"] },
    "私": { base: "私", reading: "わたし", pos: "Pronoun", meanings: ["I", "me"] },
    "みなさん": { base: "皆さん", reading: "みなさん", pos: "Noun", meanings: ["everyone", "ladies and gentlemen"] },
    "皆さん": { base: "皆さん", reading: "みなさん", pos: "Noun", meanings: ["everyone", "ladies and gentlemen"] },
    "みんな": { base: "みんな", reading: "みんな", pos: "Noun", meanings: ["everyone", "all"] },
    "先生": { base: "先生", reading: "せんせい", pos: "Noun", meanings: ["teacher", "instructor", "doctor"] },
    "学生": { base: "学生", reading: "がくせい", pos: "Noun", meanings: ["student"] },
    "留学生": { base: "留学生", reading: "りゅうがくせい", pos: "Noun", meanings: ["international student"] },
    "友達": { base: "友達", reading: "ともだち", pos: "Noun", meanings: ["friend"] },
    "お客様": { base: "お客様", reading: "おきゃくさま", pos: "Noun", meanings: ["customer", "guest (polite)"] },
    "お客さん": { base: "お客さん", reading: "おきゃくさん", pos: "Noun", meanings: ["customer", "guest"] },
    "相手": { base: "相手", reading: "あいて", pos: "Noun", meanings: ["partner", "other person"] },
    "方": { base: "方", reading: "かた", pos: "Noun", meanings: ["person (polite)", "way / method"] },
    "人": { base: "人", reading: "ひと", pos: "Noun", meanings: ["person", "people"] },

    // Days, Time & Counters
    "来週": { base: "来週", reading: "らいしゅう", pos: "Noun", meanings: ["next week"] },
    "今週": { base: "今週", reading: "こんしゅう", pos: "Noun", meanings: ["this week"] },
    "先週": { base: "先週", reading: "せんしゅう", pos: "Noun", meanings: ["last week"] },
    "毎週": { base: "毎週", reading: "まいしゅう", pos: "Noun", meanings: ["every week"] },
    "来月": { base: "来月", reading: "らいげつ", pos: "Noun", meanings: ["next month"] },
    "一週間": { base: "一週間", reading: "いっしゅうかん", pos: "Noun", meanings: ["one week"] },
    "一か月": { base: "一か月", reading: "いっかげつ", pos: "Noun", meanings: ["one month"] },
    "三日": { base: "三日", reading: "みっか", pos: "Noun", meanings: ["three days", "3rd day of the month"] },
    "一日": { base: "一日", reading: "いちにち", pos: "Noun", meanings: ["one day", "all day"] },
    "月曜日": { base: "月曜日", reading: "げつようび", pos: "Noun", meanings: ["Monday"] },
    "火曜日": { base: "火曜日", reading: "かようび", pos: "Noun", meanings: ["Tuesday"] },
    "水曜日": { base: "水曜日", reading: "すいようび", pos: "Noun", meanings: ["Wednesday"] },
    "木曜日": { base: "木曜日", reading: "もくようび", pos: "Noun", meanings: ["Thursday"] },
    "金曜日": { base: "金曜日", reading: "きんようび", pos: "Noun", meanings: ["Friday"] },
    "土曜日": { base: "土曜日", reading: "どようび", pos: "Noun", meanings: ["Saturday"] },
    "日曜日": { base: "日曜日", reading: "にちようび", pos: "Noun", meanings: ["Sunday"] },
    "夏休み": { base: "夏休み", reading: "なつやすみ", pos: "Noun", meanings: ["summer vacation"] },
    "休み": { base: "休み", reading: "やすみ", pos: "Noun", meanings: ["holiday", "break", "closed / absent"] },
    "お休み": { base: "お休み", reading: "おやすみ", pos: "Noun", meanings: ["holiday", "closure (polite)"] },
    "午前": { base: "午前", reading: "ごぜん", pos: "Noun", meanings: ["morning", "AM"] },
    "午後": { base: "午後", reading: "ごご", pos: "Noun", meanings: ["afternoon", "PM"] },
    "朝": { base: "朝", reading: "あさ", pos: "Noun", meanings: ["morning"] },
    "昼ごはん": { base: "昼ごはん", reading: "ひるごはん", pos: "Noun", meanings: ["lunch"] },
    "夕方": { base: "夕方", reading: "ゆうがた", pos: "Noun", meanings: ["evening", "dusk"] },
    "きょう": { base: "今日", reading: "きょう", pos: "Noun", meanings: ["today"] },
    "あした": { base: "明日", reading: "あした", pos: "Noun", meanings: ["tomorrow"] },
    "さきに": { base: "先に", reading: "さきに", pos: "Adverb", meanings: ["ahead", "first", "earlier"] },
    "ころ": { base: "頃", reading: "ころ", pos: "Noun", meanings: ["around (time)", "about"] },
    "日時": { base: "日時", reading: "にちじ", pos: "Noun", meanings: ["date and time"] },
    "期間": { base: "期間", reading: "きかん", pos: "Noun", meanings: ["period", "term"] },
    "受付期間": { base: "受付期間", reading: "うけつけきかん", pos: "Noun", meanings: ["application / reception period"] },
    "以降": { base: "以降", reading: "いこう", pos: "Noun", meanings: ["on and after", "thereafter"] },
    "月": { base: "月", reading: "がつ", pos: "Counter / Noun", meanings: ["month (counter)"] },
    "日": { base: "日", reading: "にち", pos: "Counter / Noun", meanings: ["day (counter)"] },
    "時": { base: "時", reading: "じ", pos: "Counter / Noun", meanings: ["o'clock", "hour"] },
    "回": { base: "回", reading: "かい", pos: "Counter", meanings: ["times / sessions (counter)"] },
    "名": { base: "名", reading: "めい", pos: "Counter", meanings: ["people (polite counter)"] },
    "円": { base: "円", reading: "えん", pos: "Counter", meanings: ["yen (Japanese currency)"] },
    "階": { base: "階", reading: "かい", pos: "Counter", meanings: ["floor / story"] },
    "火": { base: "火", reading: "か", pos: "Abbreviation", meanings: ["Tuesday (abbr.)"] },
    "木": { base: "木", reading: "もく", pos: "Abbreviation", meanings: ["Thursday (abbr.)"] },
    "金": { base: "金", reading: "きん", pos: "Abbreviation", meanings: ["Friday (abbr.)"] },

    // Core Nouns & Compounds
    "日本": { base: "日本", reading: "にほん", pos: "Noun", meanings: ["Japan"] },
    "日本語会話": { base: "日本語会話", reading: "にほんごかいわ", pos: "Noun", meanings: ["Japanese conversation"] },
    "日本語": { base: "日本語", reading: "にほんご", pos: "Noun", meanings: ["Japanese language"] },
    "会話": { base: "会話", reading: "かいわ", pos: "Noun", meanings: ["conversation"] },
    "授業": { base: "授業", reading: "じゅぎょう", pos: "Noun", meanings: ["class", "lesson"] },
    "病気": { base: "病気", reading: "びょうき", pos: "Noun", meanings: ["illness", "sickness"] },
    "教室": { base: "教室", reading: "きょうしつ", pos: "Noun", meanings: ["classroom"] },
    "図書館": { base: "図書館", reading: "としょかん", pos: "Noun", meanings: ["library"] },
    "学校": { base: "学校", reading: "がっこう", pos: "Noun", meanings: ["school"] },
    "市民センター": { base: "市民センター", reading: "しみんせんたー", pos: "Noun", meanings: ["civic center", "community center"] },
    "センター": { base: "センター", reading: "せんたー", pos: "Noun", meanings: ["center"] },
    "クラス": { base: "クラス", reading: "くらす", pos: "Noun", meanings: ["class"] },
    "作文": { base: "作文", reading: "さくぶん", pos: "Noun", meanings: ["essay", "composition"] },
    "文章": { base: "文章", reading: "ぶんしょう", pos: "Noun", meanings: ["sentence", "passage", "text"] },
    "あいさつ": { base: "挨拶", reading: "あいさつ", pos: "Noun / Verb", meanings: ["greeting"] },
    "使い方": { base: "使い方", reading: "つかいかた", pos: "Noun", meanings: ["how to use", "usage"] },
    "並べ方": { base: "並べ方", reading: "ならべかた", pos: "Noun", meanings: ["how to arrange", "arrangement"] },
    "しかた": { base: "仕方", reading: "しかた", pos: "Noun", meanings: ["way", "method of doing"] },
    "案内": { base: "案内", reading: "あんない", pos: "Noun / Verb", meanings: ["guidance", "information", "to show around"] },
    "ご案内": { base: "案内", reading: "ごあんない", pos: "Noun", meanings: ["information / guide (polite)"] },
    "お知らせ": { base: "お知らせ", reading: "おしらせ", pos: "Noun", meanings: ["notice", "announcement"] },
    "ご利用": { base: "利用", reading: "ごりよう", pos: "Noun / Verb", meanings: ["use / patronage (polite)"] },
    "利用": { base: "利用", reading: "りよう", pos: "Noun / Verb", meanings: ["use", "utilization"] },
    "整理": { base: "整理", reading: "せいり", pos: "Noun / Verb", meanings: ["organizing", "sorting", "putting in order"] },
    "返却ポスト": { base: "返却ポスト", reading: "へんきゃくぽすと", pos: "Noun", meanings: ["book return box / drop slot"] },
    "返却": { base: "返却", reading: "へんきゃく", pos: "Noun", meanings: ["return (of a borrowed item)"] },
    "カウンター": { base: "カウンター", reading: "かうんたー", pos: "Noun", meanings: ["counter", "desk"] },
    "いりぐち": { base: "入口", reading: "いりぐち", pos: "Noun", meanings: ["entrance"] },
    "横": { base: "横", reading: "よこ", pos: "Noun", meanings: ["beside", "side", "next to"] },
    "近く": { base: "近く", reading: "ちかく", pos: "Noun", meanings: ["nearby", "neighborhood"] },
    "駅": { base: "駅", reading: "えき", pos: "Noun", meanings: ["train station"] },
    "カレー屋": { base: "カレー屋", reading: "かれーや", pos: "Noun", meanings: ["curry shop / restaurant"] },
    "本屋": { base: "本屋", reading: "ほんや", pos: "Noun", meanings: ["bookstore"] },
    "本": { base: "本", reading: "ほん", pos: "Noun", meanings: ["book"] },
    "店": { base: "店", reading: "みせ", pos: "Noun", meanings: ["shop", "store"] },
    "場所": { base: "場所", reading: "ばしょ", pos: "Noun", meanings: ["place", "location"] },
    "袋": { base: "袋", reading: "ふくろ", pos: "Noun", meanings: ["bag", "sack"] },
    "家具": { base: "家具", reading: "かぐ", pos: "Noun", meanings: ["furniture"] },
    "ペット": { base: "ペット", reading: "ぺっと", pos: "Noun", meanings: ["pet"] },
    "ベッド": { base: "ベッド", reading: "べっど", pos: "Noun", meanings: ["bed"] },
    "アルバイト": { base: "アルバイト", reading: "あるばいと", pos: "Noun", meanings: ["part-time job"] },
    "サービス": { base: "サービス", reading: "さーびす", pos: "Noun", meanings: ["customer service", "service"] },
    "勉強": { base: "勉強", reading: "べんきょう", pos: "Noun / Verb", meanings: ["study"] },
    "経験": { base: "経験", reading: "けいけん", pos: "Noun / Verb", meanings: ["experience"] },
    "意味": { base: "意味", reading: "いみ", pos: "Noun", meanings: ["meaning"] },
    "自分": { base: "自分", reading: "じぶん", pos: "Pronoun", meanings: ["oneself", "myself"] },
    "お金": { base: "お金", reading: "おかね", pos: "Noun", meanings: ["money"] },
    "大切": { base: "大切", reading: "たいせつ", pos: "na-Adjective", meanings: ["important", "precious"] },
    "大切さ": { base: "大切さ", reading: "たいせつさ", pos: "Noun", meanings: ["importance", "value"] },
    "大変さ": { base: "大変さ", reading: "たいへんさ", pos: "Noun", meanings: ["difficulty", "hardship"] },
    "パソコン": { base: "パソコン", reading: "ぱそこん", pos: "Noun", meanings: ["personal computer", "PC"] },
    "インターネット": { base: "インターネット", reading: "いんたーねっと", pos: "Noun", meanings: ["Internet"] },
    "メール": { base: "メール", reading: "めーる", pos: "Noun", meanings: ["e-mail"] },
    "テキスト代": { base: "テキスト代", reading: "てきすとだい", pos: "Noun", meanings: ["textbook fee"] },
    "費用": { base: "費用", reading: "ひよう", pos: "Noun", meanings: ["cost", "fee", "expense"] },
    "対象": { base: "対象", reading: "たいしょう", pos: "Noun", meanings: ["target audience", "eligibility"] },
    "文字": { base: "文字", reading: "もじ", pos: "Noun", meanings: ["character", "letter"] },
    "入力": { base: "入力", reading: "にゅうりょく", pos: "Noun / Verb", meanings: ["input", "typing"] },
    "申し込み方法": { base: "申し込み方法", reading: "もうしこみほうほう", pos: "Noun", meanings: ["how to apply", "application method"] },
    "申し込み": { base: "申し込み", reading: "もうしこみ", pos: "Noun", meanings: ["application", "registration"] },
    "窓口": { base: "窓口", reading: "まどぐち", pos: "Noun", meanings: ["reception counter / window"] },
    "定員": { base: "定員", reading: "ていいん", pos: "Noun", meanings: ["capacity", "max enrollment"] },
    "必要": { base: "必要", reading: "ひつよう", pos: "Noun / na-Adj", meanings: ["necessary", "needed"] },
    "デパート": { base: "デパート", reading: "でぱーと", pos: "Noun", meanings: ["department store"] },
    "電話": { base: "電話", reading: "でんわ", pos: "Noun / Verb", meanings: ["telephone", "phone call"] },
    "ファックス": { base: "ファックス", reading: "ふぁっくす", pos: "Noun", meanings: ["fax"] },
    "質問": { base: "質問", reading: "しつもん", pos: "Noun / Verb", meanings: ["question", "inquiry"] },
    "会議": { base: "会議", reading: "かいぎ", pos: "Noun / Verb", meanings: ["meeting", "conference"] },
    "ドア": { base: "ドア", reading: "どあ", pos: "Noun", meanings: ["door"] },
    "机": { base: "机", reading: "つくえ", pos: "Noun", meanings: ["desk"] },
    "手紙": { base: "手紙", reading: "てがみ", pos: "Noun", meanings: ["letter"] },
    "約束": { base: "約束", reading: "やくそく", pos: "Noun / Verb", meanings: ["promise", "appointment"] },
    "用事": { base: "用事", reading: "ようじ", pos: "Noun", meanings: ["errand", "urgent business"] },
    "急な": { base: "急な", reading: "きゅうな", pos: "na-Adjective", meanings: ["sudden", "urgent"] },
    "営業": { base: "営業", reading: "えいぎょう", pos: "Noun / Verb", meanings: ["business / open for business"] },
    "漢字": { base: "漢字", reading: "かんじ", pos: "Noun", meanings: ["kanji", "Chinese character"] },
    "試験": { base: "試験", reading: "しけん", pos: "Noun", meanings: ["exam", "test"] },
    "言葉": { base: "言葉", reading: "ことば", pos: "Noun", meanings: ["word", "language"] },
    "読み方": { base: "読み方", reading: "よみかた", pos: "Noun", meanings: ["how to read", "reading"] },
    "辞書": { base: "辞書", reading: "じしょ", pos: "Noun", meanings: ["dictionary"] },
    "料理": { base: "料理", reading: "りょうり", pos: "Noun / Verb", meanings: ["cooking", "cuisine", "dish"] },
    "天気": { base: "天気", reading: "てんき", pos: "Noun", meanings: ["weather"] },
    "時間": { base: "時間", reading: "じかん", pos: "Noun", meanings: ["time", "hour"] },

    // Conjugated Verbs & Adjectives common in passages
    "広い": { base: "広い", reading: "ひろい", pos: "i-Adjective", meanings: ["spacious", "wide"] },
    "新しい": { base: "新しい", reading: "あたらしい", pos: "i-Adjective", meanings: ["new"] },
    "短い": { base: "短い", reading: "みじかい", pos: "i-Adjective", meanings: ["short", "brief"] },
    "難しい": { base: "難しい", reading: "むずかしい", pos: "i-Adjective", meanings: ["difficult"] },
    "難しかった": { base: "難しい", reading: "むずかしかった", pos: "i-Adjective (Past)", meanings: ["was difficult"] },
    "長い": { base: "長い", reading: "ながい", pos: "i-Adjective", meanings: ["long"] },
    "同じ": { base: "同じ", reading: "おなじ", pos: "Adjective", meanings: ["same", "identical"] },
    "来て": { base: "来る", reading: "きて", pos: "Verb (te-form)", meanings: ["to come"] },
    "来ました": { base: "来る", reading: "きました", pos: "Verb (Past)", meanings: ["came"] },
    "来ません": { base: "来る", reading: "きません", pos: "Verb (Neg)", meanings: ["will not come"] },
    "来てください": { base: "来る", reading: "きてください", pos: "Verb", meanings: ["please come"] },
    "持って": { base: "持つ", reading: "もって", pos: "Verb (te-form)", meanings: ["to hold", "to bring"] },
    "言って": { base: "言う", reading: "いって", pos: "Verb (te-form)", meanings: ["to say"] },
    "言います": { base: "言う", reading: "いいます", pos: "Verb", meanings: ["say", "is called"] },
    "言われます": { base: "言う", reading: "いわれます", pos: "Verb (Passive)", meanings: ["is told / said"] },
    "言われました": { base: "言う", reading: "いわれました", pos: "Verb (Passive Past)", meanings: ["was told / said"] },
    "言える": { base: "言える", reading: "いえる", pos: "Verb (Potential)", meanings: ["can say", "able to say"] },
    "思って": { base: "思う", reading: "おもって", pos: "Verb (te-form)", meanings: ["to think"] },
    "思いました": { base: "思う", reading: "おもいました", pos: "Verb (Past)", meanings: ["thought"] },
    "思います": { base: "思う", reading: "おもいます", pos: "Verb", meanings: ["think"] },
    "知って": { base: "知る", reading: "しって", pos: "Verb (te-form)", meanings: ["to know"] },
    "知りました": { base: "知る", reading: "しりました", pos: "Verb (Past)", meanings: ["learned", "came to know"] },
    "知ることが": { base: "知る", reading: "しることが", pos: "Verb", meanings: ["knowing / learning"] },
    "覚えました": { base: "覚える", reading: "おぼえました", pos: "Verb (Past)", meanings: ["memorized", "learned"] },
    "覚えたり": { base: "覚える", reading: "おぼえたり", pos: "Verb (tari-form)", meanings: ["memorizing (among other things)"] },
    "使ってみる": { base: "使う", reading: "つかってみる", pos: "Verb", meanings: ["to try using"] },
    "使います": { base: "使う", reading: "つかいます", pos: "Verb", meanings: ["use"] },
    "使った": { base: "使う", reading: "つかった", pos: "Verb (Past)", meanings: ["used"] },
    "入れて": { base: "入れる", reading: "いれて", pos: "Verb (te-form)", meanings: ["to put in", "insert"] },
    "入れた": { base: "入れる", reading: "いれた", pos: "Verb (Past)", meanings: ["put in"] },
    "入れました": { base: "入れる", reading: "いれました", pos: "Verb (Past)", meanings: ["put in"] },
    "入れましょう": { base: "入れる", reading: "いれましょう", pos: "Verb (Volitional)", meanings: ["shall I put it in?"] },
    "入れないで": { base: "入れる", reading: "いれないで", pos: "Verb (Neg te-form)", meanings: ["without putting in"] },
    "教えて": { base: "教える", reading: "おしえて", pos: "Verb (te-form)", meanings: ["to teach", "tell"] },
    "聞いて": { base: "聞く", reading: "きいて", pos: "Verb (te-form)", meanings: ["to ask", "listen"] },
    "聞く": { base: "聞く", reading: "きく", pos: "Verb", meanings: ["to ask", "to listen"] },
    "聞こえた": { base: "聞こえる", reading: "きこえた", pos: "Verb (Past)", meanings: ["was audible", "sounded like"] },
    "違って": { base: "違う", reading: "ちがって", pos: "Verb (te-form)", meanings: ["to differ"] },
    "違う": { base: "違う", reading: "ちがう", pos: "Verb", meanings: ["to differ", "to be wrong"] },
    "違いました": { base: "違う", reading: "ちがいました", pos: "Verb (Past)", meanings: ["was wrong / different"] },
    "会った": { base: "会う", reading: "あった", pos: "Verb (Past)", meanings: ["met"] },
    "始めて": { base: "始める", reading: "はじめて", pos: "Verb (te-form)", meanings: ["starting", "beginning"] },
    "始める": { base: "始める", reading: "はじめる", pos: "Verb", meanings: ["to start", "to begin"] },
    "働いて": { base: "働く", reading: "はたらいて", pos: "Verb (te-form)", meanings: ["working"] },
    "働く": { base: "働く", reading: "はたらく", pos: "Verb", meanings: ["to work"] },
    "慣れました": { base: "慣れる", reading: "なれました", pos: "Verb (Past)", meanings: ["got used to"] },
    "返したい": { base: "返す", reading: "かえしたい", pos: "Verb (tai-form)", meanings: ["want to return"] },
    "返して": { base: "返す", reading: "かえして", pos: "Verb (te-form)", meanings: ["to return (something)"] },
    "書いた": { base: "書く", reading: "かいた", pos: "Verb (Past)", meanings: ["wrote"] },
    "送った": { base: "送る", reading: "おくった", pos: "Verb (Past)", meanings: ["sent"] },
    "食べる": { base: "食べる", reading: "たべる", pos: "Verb", meanings: ["to eat"] },
    "食べ": { base: "食べる", reading: "たべ", pos: "Verb (stem)", meanings: ["eat"] },
    "行く": { base: "行く", reading: "いく", pos: "Verb", meanings: ["to go"] },
    "行けなく": { base: "行ける", reading: "いけなく", pos: "Verb (Pot. Neg)", meanings: ["unable to go"] },
    "変わりました": { base: "変わる", reading: "かわりました", pos: "Verb (Past)", meanings: ["changed"] },
    "お申し込み": { base: "申し込む", reading: "おもうしこみ", pos: "Noun / Verb", meanings: ["application (polite)"] },
    "締め切ります": { base: "締め切る", reading: "しめきります", pos: "Verb", meanings: ["closes (registration)"] },
    "含む": { base: "含む", reading: "ふくむ", pos: "Verb", meanings: ["to include"] },
    "できます": { base: "できる", reading: "できます", pos: "Verb", meanings: ["can do", "is possible"] },
    "できました": { base: "できる", reading: "できました", pos: "Verb (Past)", meanings: ["could do", "was formed/completed"] },
    "できて": { base: "できる", reading: "できて", pos: "Verb (te-form)", meanings: ["came up / formed"] },
    "できる": { base: "できる", reading: "できる", pos: "Verb", meanings: ["can do", "to be able to"] },
    "まちがえない": { base: "間違える", reading: "まちがえない", pos: "Verb", meanings: ["not make a mistake"] },
    "まちがえる": { base: "間違える", reading: "まちがえる", pos: "Verb", meanings: ["to make a mistake"] },
    "なります": { base: "なる", reading: "なります", pos: "Verb", meanings: ["to become", "to result in"] },
    "なりました": { base: "なる", reading: "なりました", pos: "Verb (Past)", meanings: ["became"] },
    "します": { base: "する", reading: "します", pos: "Verb", meanings: ["to do", "to perform"] },
    "しました": { base: "する", reading: "しました", pos: "Verb (Past)", meanings: ["did"] },
    "ください": { base: "ください", reading: "ください", pos: "Expression", meanings: ["please do / give"] },
    "あります": { base: "ある", reading: "あります", pos: "Verb", meanings: ["there is (inanimate)"] },
    "ありました": { base: "ある", reading: "ありました", pos: "Verb (Past)", meanings: ["there was (inanimate)"] },
    "います": { base: "いる", reading: "います", pos: "Verb", meanings: ["there is (animate)"] },
    "いた": { base: "いる", reading: "いた", pos: "Verb (Past)", meanings: ["was (animate)"] },
    "です": { base: "だ", reading: "です", pos: "Copula", meanings: ["to be (polite)"] },
    "でした": { base: "だ", reading: "でした", pos: "Copula", meanings: ["was / were (polite)"] },

    // Additional N4 Translation & Passage Vocabulary
    "急いで": { base: "急ぐ", reading: "いそいで", pos: "Verb (te-form)", meanings: ["hurrying"] },
    "傘": { base: "傘", reading: "かさ", pos: "Noun", meanings: ["umbrella"] },
    "切符": { base: "切符", reading: "きっぷ", pos: "Noun", meanings: ["ticket"] },
    "読める": { base: "読める", reading: "よめる", pos: "Verb (Potential)", meanings: ["can read"] },
    "作れる": { base: "作れる", reading: "つくれる", pos: "Verb (Potential)", meanings: ["can make / cook"] },
    "書ける": { base: "書ける", reading: "かける", pos: "Verb (Potential)", meanings: ["can write"] },
    "起きられる": { base: "起きる", reading: "おきられる", pos: "Verb (Potential)", meanings: ["can wake up"] },
    "並べて": { base: "並べる", reading: "ならべて", pos: "Verb (te-form)", meanings: ["lining up", "arranging"] },
    "予約": { base: "予約", reading: "よやく", pos: "Noun / Verb", meanings: ["reservation", "booking"] },
    "音楽": { base: "音楽", reading: "おんがく", pos: "Noun", meanings: ["music"] },
    "聞きながら": { base: "聞く", reading: "ききながら", pos: "Verb", meanings: ["while listening"] },
    "天気予報": { base: "天気予報", reading: "てんきよほう", pos: "Noun", meanings: ["weather forecast"] },
    "暗く": { base: "暗い", reading: "くらく", pos: "i-Adjective", meanings: ["dark"] },
    "風邪": { base: "風邪", reading: "かぜ", pos: "Noun", meanings: ["a cold (illness)"] },
    "偶然": { base: "偶然", reading: "ぐうぜん", pos: "Adverb / Noun", meanings: ["by chance", "unexpectedly"] },
    "結果": { base: "結果", reading: "けっか", pos: "Noun", meanings: ["result", "outcome"] },
    "合格": { base: "合格", reading: "ごうかく", pos: "Noun / Verb", meanings: ["passing (an exam)"] },
    "続ければ": { base: "続ける", reading: "つづければ", pos: "Verb (Conditional)", meanings: ["if you continue"] },
    "京都": { base: "京都", reading: "きょうと", pos: "Proper Noun", meanings: ["Kyoto"] },
    "お寺": { base: "お寺", reading: "おてら", pos: "Noun", meanings: ["Buddhist temple"] },
    "和菓子": { base: "和菓子", reading: "わがし", pos: "Noun", meanings: ["Japanese traditional sweets"] },
    "過ごしました": { base: "過ごす", reading: "すごしました", pos: "Verb (Past)", meanings: ["spent (time)"] },
    "店長": { base: "店長", reading: "てんちょう", pos: "Noun", meanings: ["store manager"] },
    "失敗": { base: "失敗", reading: "しっぱい", pos: "Noun / Verb", meanings: ["mistake", "failure"] },
    "お医者さん": { base: "お医者さん", reading: "おいしゃさん", pos: "Noun", meanings: ["doctor"] },
    "薬": { base: "薬", reading: "くすり", pos: "Noun", meanings: ["medicine"] },
    "無理": { base: "無理", reading: "むり", pos: "Noun / na-Adj", meanings: ["unreasonable", "overdoing it"] },
    "元気": { base: "元気", reading: "げんき", pos: "na-Adjective", meanings: ["healthy", "energetic", "well"] },
    "新鮮": { base: "新鮮", reading: "しんせん", pos: "na-Adjective", meanings: ["fresh"] },
    "野菜": { base: "野菜", reading: "やさい", pos: "Noun", meanings: ["vegetables"] },
    "魚": { base: "魚", reading: "さかな", pos: "Noun", meanings: ["fish"] },
    "作り方": { base: "作り方", reading: "つくりかた", pos: "Noun", meanings: ["recipe", "how to make"] },
    "辛すぎる": { base: "辛い", reading: "からすぎる", pos: "i-Adjective", meanings: ["too spicy"] },
    "甘く": { base: "甘い", reading: "あまく", pos: "i-Adjective", meanings: ["sweet", "mild"] },
    "資料": { base: "資料", reading: "しりょう", pos: "Noun", meanings: ["materials", "documents"] },
    "練習": { base: "練習", reading: "れんしゅう", pos: "Noun / Verb", meanings: ["practice"] },
    "去年": { base: "去年", reading: "きょねん", pos: "Noun", meanings: ["last year"] },
    "秋": { base: "秋", reading: "あき", pos: "Noun", meanings: ["autumn", "fall"] },
    "春休み": { base: "春休み", reading: "はるやすみ", pos: "Noun", meanings: ["spring break"] },
    "週末": { base: "週末", reading: "しゅうまつ", pos: "Noun", meanings: ["weekend"] },
    "家族": { base: "家族", reading: "かぞく", pos: "Noun", meanings: ["family"] },
    "病院": { base: "病院", reading: "びょういん", pos: "Noun", meanings: ["hospital", "clinic"] },
    "予定": { base: "予定", reading: "よてい", pos: "Noun", meanings: ["schedule", "plan"] },
    "おみやげ": { base: "お土産", reading: "おみやげ", pos: "Noun", meanings: ["souvenir"] },
    "写真": { base: "写真", reading: "しゃしん", pos: "Noun", meanings: ["photograph", "photo"] },
    "部屋": { base: "部屋", reading: "へや", pos: "Noun", meanings: ["room"] }
  };

  // --- De-inflection Table for Verbs & Adjectives ---
  const DEINFLECTIONS = [
    { suffix: "ませんでした", baseEnding: "る", pos: "Verb" },
    { suffix: "ませんでした", baseEnding: "う", pos: "Verb" },
    { suffix: "ました", baseEnding: "る", pos: "Verb" },
    { suffix: "ました", baseEnding: "う", pos: "Verb" },
    { suffix: "ません", baseEnding: "る", pos: "Verb" },
    { suffix: "ません", baseEnding: "う", pos: "Verb" },
    { suffix: "ます", baseEnding: "る", pos: "Verb" },
    { suffix: "ます", baseEnding: "う", pos: "Verb" },
    { suffix: "って", baseEnding: "う", pos: "Verb" },
    { suffix: "って", baseEnding: "つ", pos: "Verb" },
    { suffix: "って", baseEnding: "る", pos: "Verb" },
    { suffix: "んで", baseEnding: "む", pos: "Verb" },
    { suffix: "んで", baseEnding: "ぶ", pos: "Verb" },
    { suffix: "いて", baseEnding: "く", pos: "Verb" },
    { suffix: "いで", baseEnding: "ぐ", pos: "Verb" },
    { suffix: "して", baseEnding: "す", pos: "Verb" },
    { suffix: "て", baseEnding: "る", pos: "Verb" },
    { suffix: "った", baseEnding: "う", pos: "Verb" },
    { suffix: "った", baseEnding: "つ", pos: "Verb" },
    { suffix: "った", baseEnding: "る", pos: "Verb" },
    { suffix: "んだ", baseEnding: "む", pos: "Verb" },
    { suffix: "いた", baseEnding: "く", pos: "Verb" },
    { suffix: "した", baseEnding: "す", pos: "Verb" },
    { suffix: "た", baseEnding: "る", pos: "Verb" },
    { suffix: "ない", baseEnding: "る", pos: "Verb" },
    { suffix: "わない", baseEnding: "う", pos: "Verb" },
    { suffix: "かない", baseEnding: "く", pos: "Verb" },
    { suffix: "さない", baseEnding: "す", pos: "Verb" },
    { suffix: "たない", baseEnding: "つ", pos: "Verb" },
    { suffix: "まない", baseEnding: "む", pos: "Verb" },
    { suffix: "らない", baseEnding: "る", pos: "Verb" },
    { suffix: "かった", baseEnding: "い", pos: "i-Adjective" },
    { suffix: "くない", baseEnding: "い", pos: "i-Adjective" },
    { suffix: "くて", baseEnding: "い", pos: "i-Adjective" },
    { suffix: "く", baseEnding: "い", pos: "i-Adjective" }
  ];

  const TokenizerEngine = {
    lexiconMap: null,
    sortedVocabularyKeys: null,

    initLexicon() {
      if (this.lexiconMap) return;
      this.lexiconMap = new Map();

      // 1. Builtin lexicon takes precedence for passage-accurate hiragana readings
      for (const [w, obj] of Object.entries(BUILTIN_LEXICON)) {
        this.lexiconMap.set(w, {
          surface: w,
          base: obj.base,
          reading: obj.reading,
          pos: obj.pos,
          meanings: obj.meanings,
          jlptLevel: 'N5-N4',
          isDataset: false
        });
      }

      // 2. Ingest from window.JLPT_DATA (sets A, B, C)
      if (window.JLPT_DATA && window.JLPT_DATA.sets) {
        ['A', 'B', 'C'].forEach(s => {
          const setObj = window.JLPT_DATA.sets[s];
          if (!setObj) return;

          // Vocabulary
          (setObj.vocabulary || []).forEach(v => {
            const existing = this.lexiconMap.get(v.word);
            const entry = {
              surface: v.word,
              base: v.word,
              reading: v.reading || (existing ? existing.reading : v.word),
              pos: 'Vocabulary / ' + (v.jlptLevel || 'N4'),
              meanings: (v.meanings && v.meanings.length) ? v.meanings : (existing ? existing.meanings : []),
              jlptLevel: v.jlptLevel || 'N4',
              example: v.example,
              isDataset: true,
              id: v.id
            };
            this.lexiconMap.set(v.word, entry);
            if (v.reading && !this.lexiconMap.has(v.reading)) {
              this.lexiconMap.set(v.reading, entry);
            }
          });

          // Kanji fallback (prefer kunyomi hiragana reading over katakana onyomi for standalone kanji)
          (setObj.kanji || []).forEach(k => {
            if (!this.lexiconMap.has(k.character)) {
              const kunFirst = (k.kunyomi && k.kunyomi.length > 0) ? k.kunyomi[0].replace(/[-・.]/g, '') : '';
              const onFirst = (k.onyomi && k.onyomi.length > 0) ? katakanaToHiragana(k.onyomi[0]) : '';
              const preferredReading = kunFirst || onFirst || k.character;
              this.lexiconMap.set(k.character, {
                surface: k.character,
                base: k.character,
                reading: preferredReading,
                pos: 'Kanji / ' + (k.jlptLevel || 'N4'),
                meanings: k.meanings || [],
                jlptLevel: k.jlptLevel || 'N4',
                onyomi: k.onyomi,
                kunyomi: k.kunyomi,
                example: k.example,
                isDataset: true,
                id: k.id
              });
            }
          });
        });
      }

      // Sort vocabulary keys by length descending for greedy longest-match
      this.sortedVocabularyKeys = Array.from(this.lexiconMap.keys())
        .filter(k => k && k.length > 0)
        .sort((a, b) => b.length - a.length);
    },

    lookup(word) {
      if (!word) return null;
      this.initLexicon();

      const clean = word.trim();
      if (!clean) return null;

      // 1. Direct match
      if (this.lexiconMap.has(clean)) {
        return this.lexiconMap.get(clean);
      }

      // 2. Try de-inflecting
      for (const rule of DEINFLECTIONS) {
        if (clean.endsWith(rule.suffix) && clean.length > rule.suffix.length) {
          const stem = clean.slice(0, clean.length - rule.suffix.length);
          const candidateBase = stem + rule.baseEnding;
          if (this.lexiconMap.has(candidateBase)) {
            const baseObj = this.lexiconMap.get(candidateBase);
            return {
              surface: clean,
              base: candidateBase,
              reading: baseObj.reading,
              pos: rule.pos + ' (' + rule.suffix + ')',
              meanings: baseObj.meanings,
              jlptLevel: baseObj.jlptLevel,
              isDataset: baseObj.isDataset,
              id: baseObj.id
            };
          }
        }
      }

      // 3. Single kanji fallback
      for (let i = 0; i < clean.length; i++) {
        const char = clean[i];
        if (this.lexiconMap.has(char)) {
          const kObj = this.lexiconMap.get(char);
          return {
            surface: clean,
            base: char,
            reading: kObj.reading,
            pos: kObj.pos,
            meanings: kObj.meanings,
            jlptLevel: kObj.jlptLevel,
            isDataset: kObj.isDataset,
            id: kObj.id
          };
        }
      }

      // 4. Default fallback
      return {
        surface: clean,
        base: clean,
        reading: clean,
        pos: 'Term / Vocabulary',
        meanings: ['JLPT N4 contextual vocabulary item'],
        jlptLevel: 'N4',
        isDataset: false
      };
    },

    /**
     * Tokenizes a single line of Japanese text into interactive tokens + cloze pills
     */
    renderLineTokens(line) {
      const tokens = [];
      let i = 0;

      while (i < line.length) {
        // Cloze numbered blank marker like ( 35 ) or （ 35 ）
        const clozeMatch = line.slice(i).match(/^[（(]\s*(\d+)\s*[）)]/);
        if (clozeMatch) {
          tokens.push(`<span class="cloze-blank-pill">${escapeHtmlText(clozeMatch[0])}</span>`);
          i += clozeMatch[0].length;
          continue;
        }

        // Punctuation, symbols, quotes, spaces, numbers, circled numerals
        if (/^[\s、。「」『』（）()【】\[\]\d.,!?:;：・~〜①②③④⑤⑥★※]/.test(line.slice(i))) {
          const char = line[i];
          tokens.push(`<span class="passage-punct">${char === ' ' ? '&nbsp;' : escapeHtmlText(char)}</span>`);
          i++;
          continue;
        }

        // Greedily match longest known dictionary entry
        let matchedKey = null;
        for (const key of this.sortedVocabularyKeys) {
          if (line.startsWith(key, i)) {
            matchedKey = key;
            break;
          }
        }

        if (matchedKey) {
          const entry = this.lexiconMap.get(matchedKey);
          const hasKanji = /[一-龠]/.test(matchedKey);
          const pureReading = normalizeReadingToHiragana(entry.reading || matchedKey);
          const rubyContent = hasKanji && pureReading && pureReading !== matchedKey
            ? `<ruby>${escapeHtmlText(matchedKey)}<rt>${escapeHtmlText(pureReading)}</rt></ruby>`
            : escapeHtmlText(matchedKey);

          const dataMeaning = escapeHtmlAttr((entry.meanings || []).slice(0, 3).join(', '));
          const dataReading = escapeHtmlAttr(pureReading || matchedKey);
          const dataBase = escapeHtmlAttr(entry.base || matchedKey);
          const dataPos = escapeHtmlAttr(entry.pos || 'Word');
          const dataId = escapeHtmlAttr(entry.id || '');

          tokens.push(`<span class="vocab-token" data-surface="${escapeHtmlAttr(matchedKey)}" data-base="${dataBase}" data-reading="${dataReading}" data-pos="${dataPos}" data-meanings="${dataMeaning}" data-id="${dataId}" tabindex="0">${rubyContent}</span>`);
          i += matchedKey.length;
        } else {
          // Fallback single character
          const char = line[i];
          const info = this.lookup(char);
          const pureReading = normalizeReadingToHiragana(info.reading || char);
          const rubyContent = /[一-龠]/.test(char) && pureReading && pureReading !== char
            ? `<ruby>${escapeHtmlText(char)}<rt>${escapeHtmlText(pureReading)}</rt></ruby>`
            : escapeHtmlText(char);

          const dataMeaning = escapeHtmlAttr((info.meanings || []).slice(0, 3).join(', '));
          const dataReading = escapeHtmlAttr(pureReading || char);
          const dataBase = escapeHtmlAttr(info.base || char);
          const dataPos = escapeHtmlAttr(info.pos || 'Character');

          tokens.push(`<span class="vocab-token" data-surface="${escapeHtmlAttr(char)}" data-base="${dataBase}" data-reading="${dataReading}" data-pos="${dataPos}" data-meanings="${dataMeaning}" data-id="${escapeHtmlAttr(info.id || '')}" tabindex="0">${rubyContent}</span>`);
          i++;
        }
      }

      return tokens.join('');
    },

    /**
     * Tokenizes a passage text into clean semantic paragraphs (<p class="passage-paragraph">)
     * with Ruby Furigana annotations and interactive click-to-define tokens.
     */
    renderPassageHTML(passageText) {
      if (!passageText) return '';
      this.initLexicon();

      const normalized = String(passageText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const lines = normalized.split('\n');

      const paragraphs = lines.map(line => {
        if (!line.trim()) {
          return '<div class="passage-spacer" aria-hidden="true"></div>';
        }
        return `<p class="passage-paragraph">${this.renderLineTokens(line)}</p>`;
      });

      return paragraphs.join('');
    }
  };

  window.JLPT_TOKENIZER = TokenizerEngine;

})();
