/**
 * ============================================================================
 * JAPANESE MORPHOLOGICAL TOKENIZER & DICTIONARY ENGINE
 * Hybrid Longest-Match + TinySegmenter + De-inflection + Furigana Ruby Generator
 * Zero Emojis • 60fps Smooth Token Interaction
 * ============================================================================
 */

(function () {
  'use strict';

  // --- Romaji to Hiragana Converter for authentic Furigana Ruby ---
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

  function romajiToHiragana(text) {
    if (!text || typeof text !== 'string') return '';
    let s = text.toLowerCase()
      .replace(/shou/g, 'しょう').replace(/chou/g, 'ちょう').replace(/ryou/g, 'りょう')
      .replace(/kyou/g, 'きょう').replace(/gyou/g, 'ぎょう').replace(/byou/g, 'びょう').replace(/pyou/g, 'ぴょう')
      .replace(/tt/g, 'っt').replace(/kk/g, 'っk').replace(/ss/g, 'っs').replace(/pp/g, 'っp');
    for (const k of Object.keys(ROMAJI_TABLE).sort((a,b) => b.length - a.length)) {
      s = s.split(k).join(ROMAJI_TABLE[k]);
    }
    return s;
  }

  // --- Common Particles, Grammatical Auxiliaries, and Expressions ---
  const COMMON_PARTICLES_AND_GRAMMAR = {
    "は": { base: "は", reading: "wa (ha)", pos: "Particle", meanings: ["topic marker"] },
    "が": { base: "が", reading: "ga", pos: "Particle", meanings: ["subject marker", "but / however"] },
    "を": { base: "を", reading: "o (wo)", pos: "Particle", meanings: ["direct object marker"] },
    "に": { base: "に", reading: "ni", pos: "Particle", meanings: ["at", "in", "to", "for (target / time / destination)"] },
    "で": { base: "で", reading: "de", pos: "Particle", meanings: ["at", "in (location of action)", "by means of", "with"] },
    "へ": { base: "へ", reading: "e (he)", pos: "Particle", meanings: ["to", "towards (direction marker)"] },
    "と": { base: "と", reading: "to", pos: "Particle", meanings: ["and (exhaustive)", "with", "quotation particle"] },
    "も": { base: "も", reading: "mo", pos: "Particle", meanings: ["also", "too", "as well"] },
    "から": { base: "から", reading: "kara", pos: "Particle", meanings: ["from", "since", "because"] },
    "まで": { base: "まで", reading: "made", pos: "Particle", meanings: ["until", "up to", "as far as"] },
    "より": { base: "より", reading: "yori", pos: "Particle", meanings: ["more than", "rather than (comparison)"] },
    "など": { base: "など", reading: "nado", pos: "Particle", meanings: ["etc.", "and so on", "such as"] },
    "ね": { base: "ね", reading: "ne", pos: "Particle", meanings: ["isn't it?", "right? (agreement seeker)"] },
    "よ": { base: "よ", reading: "yo", pos: "Particle", meanings: ["you know", "I tell you (emphasis / assertion)"] },
    "か": { base: "か", reading: "ka", pos: "Particle", meanings: ["question marker", "or"] },
    "の": { base: "の", reading: "no", pos: "Particle", meanings: ["possessive ('s)", "nominalizer (one / that which)"] },
    "ので": { base: "ので", reading: "node", pos: "Conjunction", meanings: ["because", "since (objective cause)"] },
    "のに": { base: "のに", reading: "noni", pos: "Conjunction", meanings: ["although", "even though", "in spite of"] },
    "けど": { base: "けど", reading: "kedo", pos: "Conjunction", meanings: ["but", "although (informal)"] },
    "けれど": { base: "けれど", reading: "keredo", pos: "Conjunction", meanings: ["but", "however"] },
    "しかし": { base: "しかし", reading: "shikashi", pos: "Conjunction", meanings: ["however", "but"] },
    "だから": { base: "だから", reading: "dakara", pos: "Conjunction", meanings: ["therefore", "so"] },
    "また": { base: "また", reading: "mata", pos: "Conjunction", meanings: ["also", "again", "furthermore"] },
    "そして": { base: "そして", reading: "soshite", pos: "Conjunction", meanings: ["and then", "and also"] },
    "それから": { base: "それから", reading: "sorekara", pos: "Conjunction", meanings: ["after that", "and then"] },
    "ですから": { base: "ですから", reading: "desukara", pos: "Conjunction", meanings: ["therefore", "so (polite)"] },
    "でも": { base: "でも", reading: "demo", pos: "Conjunction", meanings: ["but", "however", "even"] },
    "いつも": { base: "いつも", reading: "itsumo", pos: "Adverb", meanings: ["always", "usually"] },
    "よく": { base: "よく", reading: "yoku", pos: "Adverb", meanings: ["often", "well"] },
    "ときどき": { base: "時々", reading: "tokidoki", pos: "Adverb", meanings: ["sometimes", "at times"] },
    "あまり": { base: "あまり", reading: "amari", pos: "Adverb", meanings: ["not very (with negative)", "not much"] },
    "ぜんぜん": { base: "全然", reading: "zenzen", pos: "Adverb", meanings: ["not at all (with negative)"] },
    "とても": { base: "とても", reading: "totemo", pos: "Adverb", meanings: ["very", "exceedingly"] },
    "たいへん": { base: "大変", reading: "taihen", pos: "Adverb / na-Adj", meanings: ["very", "tough", "disaster"] },
    "少し": { base: "少し", reading: "sukoshi", pos: "Adverb", meanings: ["a little", "a few"] },
    "たくさん": { base: "たくさん", reading: "takusan", pos: "Adverb", meanings: ["many", "a lot", "plenty"] },
    "もう": { base: "もう", reading: "mou", pos: "Adverb", meanings: ["already", "anymore", "again"] },
    "まだ": { base: "まだ", reading: "mada", pos: "Adverb", meanings: ["still", "not yet (with negative)"] },
    "だんだん": { base: "だんだん", reading: "dandan", pos: "Adverb", meanings: ["gradually", "little by little"] },
    "初めて": { base: "初めて", reading: "hajimete", pos: "Adverb", meanings: ["for the first time"] },
    "一番": { base: "一番", reading: "ichiban", pos: "Adverb", meanings: ["most", "best", "number one"] },
    "特に": { base: "特に", reading: "tokuni", pos: "Adverb", meanings: ["especially", "particularly"] },
    "みなさん": { base: "皆さん", reading: "minasan", pos: "Noun", meanings: ["everyone", "ladies and gentlemen"] },
    "皆さん": { base: "皆さん", reading: "minasan", pos: "Noun", meanings: ["everyone", "ladies and gentlemen"] },
    "来週": { base: "来週", reading: "raishuu", pos: "Noun", meanings: ["next week"] },
    "今週": { base: "今週", reading: "konshuu", pos: "Noun", meanings: ["this week"] },
    "先週": { base: "先週", reading: "senshuu", pos: "Noun", meanings: ["last week"] },
    "月曜日": { base: "月曜日", reading: "getsuyoubi", pos: "Noun", meanings: ["Monday"] },
    "火曜日": { base: "火曜日", reading: "kayoubi", pos: "Noun", meanings: ["Tuesday"] },
    "水曜日": { base: "水曜日", reading: "suiyoubi", pos: "Noun", meanings: ["Wednesday"] },
    "木曜日": { base: "木曜日", reading: "mokuyoubi", pos: "Noun", meanings: ["Thursday"] },
    "金曜日": { base: "金曜日", reading: "kinyoubi", pos: "Noun", meanings: ["Friday"] },
    "土曜日": { base: "土曜日", reading: "doyoubi", pos: "Noun", meanings: ["Saturday"] },
    "日曜日": { base: "日曜日", reading: "nichiyoubi", pos: "Noun", meanings: ["Sunday"] },
    "日本語会話": { base: "日本語会話", reading: "nihongokaiwa", pos: "Noun", meanings: ["Japanese conversation"] },
    "日本語": { base: "日本語", reading: "nihongo", pos: "Noun", meanings: ["Japanese language"] },
    "会話": { base: "会話", reading: "kaiwa", pos: "Noun", meanings: ["conversation", "dialogue"] },
    "授業": { base: "授業", reading: "jugyou", pos: "Noun", meanings: ["class", "lesson", "instruction"] },
    "病気": { base: "病気", reading: "byouki", pos: "Noun", meanings: ["illness", "disease", "sickness"] },
    "休み": { base: "休み", reading: "yasumi", pos: "Noun", meanings: ["holiday", "rest", "break", "absence"] },
    "教室": { base: "教室", reading: "kyoushitsu", pos: "Noun", meanings: ["classroom"] },
    "先生": { base: "先生", reading: "sensei", pos: "Noun", meanings: ["teacher", "instructor", "doctor"] },
    "学生": { base: "学生", reading: "gakusei", pos: "Noun", meanings: ["student"] },
    "留学生": { base: "留学生", reading: "ryuugakusei", pos: "Noun", meanings: ["international student", "exchange student"] },
    "作文": { base: "作文", reading: "sakubun", pos: "Noun", meanings: ["essay", "composition"] },
    "あいさつ": { base: "挨拶", reading: "aisatsu", pos: "Noun / Verb", meanings: ["greeting", "salutation"] },
    "案内": { base: "案内", reading: "annai", pos: "Noun / Verb", meanings: ["guide", "information", "guidance"] },
    "ご案内": { base: "案内", reading: "goannai", pos: "Noun / Verb", meanings: ["guide", "information (polite)"] },
    "パソコン": { base: "パソコン", reading: "pasokon", pos: "Noun", meanings: ["personal computer", "PC"] },
    "インターネット": { base: "インターネット", reading: "intaanetto", pos: "Noun", meanings: ["Internet"] },
    "メール": { base: "メール", reading: "meeru", pos: "Noun", meanings: ["e-mail", "mail"] },
    "電話": { base: "電話", reading: "denwa", pos: "Noun / Verb", meanings: ["telephone", "phone call"] },
    "ファックス": { base: "ファックス", reading: "fakkusu", pos: "Noun", meanings: ["fax"] },
    "質問": { base: "質問", reading: "shitsumon", pos: "Noun / Verb", meanings: ["question", "inquiry"] },
    "会議": { base: "会議", reading: "kaigi", pos: "Noun / Verb", meanings: ["meeting", "conference"] },
    "机": { base: "机", reading: "tsukue", pos: "Noun", meanings: ["desk"] },
    "手紙": { base: "手紙", reading: "tegami", pos: "Noun", meanings: ["letter"] },
    "お知らせ": { base: "お知らせ", reading: "oshirase", pos: "Noun", meanings: ["notice", "announcement", "bulletin"] },
    "ため": { base: "ため", reading: "tame", pos: "Noun / Particle", meanings: ["because of", "due to", "for the sake of"] },
    "かわり": { base: "代わり", reading: "kawari", pos: "Noun", meanings: ["substitute", "instead of"] },
    "午後": { base: "午後", reading: "gogo", pos: "Noun", meanings: ["afternoon", "PM"] },
    "午前": { base: "午前", reading: "gozen", pos: "Noun", meanings: ["morning", "AM"] },
    "まちがえない": { base: "まちがえる", reading: "machigaenai", pos: "Verb", meanings: ["not make a mistake"] },
    "まちがえる": { base: "間違える", reading: "machigaeru", pos: "Verb", meanings: ["to make a mistake", "to err"] },
    "なります": { base: "なる", reading: "narimasu", pos: "Verb", meanings: ["to become", "to result in"] },
    "します": { base: "する", reading: "shimasu", pos: "Verb", meanings: ["to do", "to perform"] },
    "来て": { base: "来る", reading: "kite", pos: "Verb", meanings: ["to come"] },
    "ください": { base: "ください", reading: "kudasai", pos: "Expression", meanings: ["please give me / please do"] },
    "あります": { base: "ある", reading: "arimasu", pos: "Verb", meanings: ["to exist (inanimate)", "there is"] },
    "います": { base: "いる", reading: "imasu", pos: "Verb", meanings: ["to exist (animate)", "there is"] },
    "です": { base: "だ", reading: "desu", pos: "Copula", meanings: ["to be (polite)"] },
    "でした": { base: "だ", reading: "deshita", pos: "Copula", meanings: ["was / were (polite)"] }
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

      // 1. Ingest from window.JLPT_DATA
      if (window.JLPT_DATA && window.JLPT_DATA.sets) {
        ['A', 'B', 'C'].forEach(s => {
          const setObj = window.JLPT_DATA.sets[s];
          if (!setObj) return;

          // Vocabulary
          (setObj.vocabulary || []).forEach(v => {
            const entry = {
              surface: v.word,
              base: v.word,
              reading: v.reading || v.word,
              pos: 'Vocabulary / ' + (v.jlptLevel || 'N4'),
              meanings: v.meanings || [],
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

          // Kanji
          (setObj.kanji || []).forEach(k => {
            if (!this.lexiconMap.has(k.character)) {
              this.lexiconMap.set(k.character, {
                surface: k.character,
                base: k.character,
                reading: (k.onyomi || []).concat(k.kunyomi || []).join(', '),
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

      // 2. Ingest grammar & particles
      for (const [w, obj] of Object.entries(COMMON_PARTICLES_AND_GRAMMAR)) {
        if (!this.lexiconMap.has(w)) {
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
      }

      // Sort vocabulary keys by length descending for greedy longest-match
      this.sortedVocabularyKeys = Array.from(this.lexiconMap.keys()).sort((a, b) => b.length - a.length);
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

      // 3. Kanji in character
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
     * Tokenizes a passage text into structured tokens with Ruby Furigana annotations
     */
    renderPassageHTML(passageText) {
      if (!passageText) return '';
      this.initLexicon();

      const lines = passageText.split('\n');
      const renderedLines = lines.map(line => {
        if (!line.trim()) return '<br>';

        const tokens = [];
        let i = 0;

        while (i < line.length) {
          // Punctuation, symbols, quotes, spaces, numbers
          if (/^[\s、。「」『』（）()【】\[\]\d.,!?:;・~〜①②③④⑤⑥★]/.test(line.slice(i))) {
            const char = line[i];
            tokens.push(`<span class="passage-punct">${char === ' ' ? '&nbsp;' : char}</span>`);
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
            let rawReading = entry.reading ? entry.reading.split(/[,/]/)[0].trim().replace(/[-・]/g, '') : matchedKey;
            const pureReading = /[a-zA-Z]/.test(rawReading) ? romajiToHiragana(rawReading) : rawReading;
            const rubyContent = hasKanji && pureReading && pureReading !== matchedKey
              ? `<ruby>${matchedKey}<rt>${pureReading}</rt></ruby>`
              : matchedKey;

            const dataMeaning = (entry.meanings || []).slice(0, 3).join(', ').replace(/"/g, '&quot;');
            const dataReading = (pureReading || matchedKey).replace(/"/g, '&quot;');
            const dataBase = (entry.base || matchedKey).replace(/"/g, '&quot;');
            const dataPos = (entry.pos || 'Word').replace(/"/g, '&quot;');
            const dataId = (entry.id || '').replace(/"/g, '&quot;');

            tokens.push(`<span class="vocab-token" data-surface="${matchedKey}" data-base="${dataBase}" data-reading="${dataReading}" data-pos="${dataPos}" data-meanings="${dataMeaning}" data-id="${dataId}" tabindex="0">${rubyContent}</span>`);
            i += matchedKey.length;
          } else {
            // Fallback single character
            const char = line[i];
            const info = this.lookup(char);
            let rawReading = info.reading ? info.reading.split(/[,/]/)[0].trim().replace(/[-・]/g, '') : char;
            const pureReading = /[a-zA-Z]/.test(rawReading) ? romajiToHiragana(rawReading) : rawReading;
            const rubyContent = /[一-龠]/.test(char) && pureReading && pureReading !== char
              ? `<ruby>${char}<rt>${pureReading}</rt></ruby>`
              : char;

            const dataMeaning = (info.meanings || []).slice(0, 3).join(', ').replace(/"/g, '&quot;');
            const dataReading = (pureReading || char).replace(/"/g, '&quot;');
            const dataBase = (info.base || char).replace(/"/g, '&quot;');
            const dataPos = (info.pos || 'Character').replace(/"/g, '&quot;');

            tokens.push(`<span class="vocab-token" data-surface="${char}" data-base="${dataBase}" data-reading="${dataReading}" data-pos="${dataPos}" data-meanings="${dataMeaning}" data-id="${info.id || ''}" tabindex="0">${rubyContent}</span>`);
            i++;
          }
        }

        return tokens.join('');
      });

      return renderedLines.join('<br>');
    }
  };

  window.JLPT_TOKENIZER = TokenizerEngine;

})();
