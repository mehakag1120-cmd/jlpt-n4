/**
 * ============================================================================
 * JLPT N4 COMPOSITIONAL TRANSLATION GENERATOR & SEMANTIC EVALUATOR
 * Pure Client-Side • Zero Hallucinations • Sentence & Paragraph Progression
 * Evaluates translations by semantic concepts, grammar polarity & lexical match
 * ============================================================================
 */

(function () {
  'use strict';

  // --- Irregular English Verb & Stem Normalization Map ---
  const IRREGULAR_STEMS = {
    'went': 'go', 'going': 'go', 'goes': 'go', 'gone': 'go',
    'came': 'come', 'coming': 'come', 'comes': 'come',
    'bought': 'buy', 'buying': 'buy', 'buys': 'buy',
    'thought': 'think', 'thinking': 'think', 'thinks': 'think',
    'wrote': 'write', 'written': 'write', 'writing': 'write', 'writes': 'write',
    'spoke': 'speak', 'spoken': 'speak', 'speaking': 'speak', 'speaks': 'speak',
    'made': 'make', 'making': 'make', 'makes': 'make',
    'took': 'take', 'taken': 'take', 'taking': 'take', 'takes': 'take',
    'gave': 'give', 'given': 'give', 'giving': 'give', 'gives': 'give',
    'saw': 'see', 'seen': 'see', 'seeing': 'see', 'sees': 'see',
    'knew': 'know', 'known': 'know', 'knowing': 'know', 'knows': 'know',
    'felt': 'feel', 'feeling': 'feel', 'feels': 'feel',
    'slept': 'sleep', 'sleeping': 'sleep', 'sleeps': 'sleep',
    'taught': 'teach', 'teaching': 'teach', 'teaches': 'teach',
    'told': 'tell', 'telling': 'tell', 'tells': 'tell',
    'left': 'leave', 'leaving': 'leave', 'leaves': 'leave',
    'ate': 'eat', 'eaten': 'eat', 'eating': 'eat', 'eats': 'eat',
    'drank': 'drink', 'drunk': 'drink', 'drinking': 'drink', 'drinks': 'drink',
    'forgot': 'forget', 'forgotten': 'forget', 'forgetting': 'forget', 'forgets': 'forget',
    'lost': 'lose', 'losing': 'lose', 'loses': 'lose',
    'met': 'meet', 'meeting': 'meet', 'meets': 'meet',
    'drove': 'drive', 'driven': 'drive', 'driving': 'drive', 'drives': 'drive',
    'rode': 'ride', 'ridden': 'ride', 'riding': 'ride', 'rides': 'ride',
    'wore': 'wear', 'worn': 'wear', 'wearing': 'wear', 'wears': 'wear',
    'caught': 'catch', 'catching': 'catch', 'catches': 'catch',
    'became': 'become', 'becoming': 'become', 'becomes': 'become',
    'studied': 'study', 'studying': 'study', 'studies': 'study',
    'tried': 'try', 'trying': 'try', 'tries': 'try',
    'carried': 'carry', 'carrying': 'carry', 'carries': 'carry',
    'worried': 'worry', 'worrying': 'worry', 'worries': 'worry',
    'hurried': 'hurry', 'hurrying': 'hurry', 'hurries': 'hurry',
    'decided': 'decide', 'deciding': 'decide', 'decides': 'decide',
    'prepared': 'prepare', 'preparing': 'prepare', 'prepares': 'prepare',
    'practiced': 'practice', 'practicing': 'practice', 'practices': 'practice',
    'memorized': 'memorize', 'memorizing': 'memorize', 'memorizes': 'memorize',
    'remembered': 'remember', 'remembering': 'remember', 'remembers': 'remember',
    'checked': 'check', 'checking': 'check', 'checks': 'check',
    'looked': 'look', 'looking': 'look', 'looks': 'look',
    'worked': 'work', 'working': 'work', 'works': 'work',
    'walked': 'walk', 'walking': 'walk', 'walks': 'walk',
    'visited': 'visit', 'visiting': 'visit', 'visits': 'visit',
    'stayed': 'stay', 'staying': 'stay', 'stays': 'stay',
    'opened': 'open', 'opening': 'open', 'opens': 'open',
    'closed': 'close', 'closing': 'close', 'closes': 'close',
    'borrowed': 'borrow', 'borrowing': 'borrow', 'borrows': 'borrow',
    'lent': 'lend', 'lending': 'lend', 'lends': 'lend',
    'broken': 'break', 'broke': 'break', 'breaking': 'break',
    'stopped': 'stop', 'stopping': 'stop', 'stops': 'stop',
    'started': 'start', 'starting': 'start', 'starts': 'start',
    'began': 'begin', 'begun': 'begin', 'beginning': 'begin', 'begins': 'begin',
    'finished': 'finish', 'finishing': 'finish', 'finishes': 'finish',
    'returned': 'return', 'returning': 'return', 'returns': 'return',
    'arrived': 'arrive', 'arriving': 'arrive', 'arrives': 'arrive',
    'waiting': 'wait', 'waited': 'wait', 'waits': 'wait',
    'heard': 'hear', 'hearing': 'hear', 'hears': 'hear',
    'listened': 'listen', 'listening': 'listen', 'listens': 'listen',
    'watched': 'watch', 'watching': 'watch', 'watches': 'watch',
    'washed': 'wash', 'washing': 'wash', 'washes': 'wash',
    'cleaned': 'clean', 'cleaning': 'clean', 'cleans': 'clean',
    'moved': 'move', 'moving': 'move', 'moves': 'move',
    'rain': 'rain', 'rained': 'rain', 'raining': 'rain', 'rains': 'rain',
    'snowed': 'snow', 'snowing': 'snow', 'snows': 'snow',
    'better': 'good', 'best': 'good', 'worse': 'bad', 'worst': 'bad',
    'easier': 'easy', 'easiest': 'easy', 'harder': 'hard', 'hardest': 'hard',
    'children': 'child', 'friends': 'friend', 'books': 'book', 'meals': 'meal',
    'dishes': 'dish', 'days': 'day', 'weeks': 'week', 'months': 'month', 'years': 'year',
    'doctors': 'doctor', 'teachers': 'teacher', 'students': 'student', 'trains': 'train',
    'letters': 'letter', 'words': 'word', 'readings': 'reading', 'tickets': 'ticket'
  };

  function stemWord(w) {
    if (!w) return '';
    if (IRREGULAR_STEMS[w]) return IRREGULAR_STEMS[w];
    if (w.length > 4 && w.endsWith('ing')) return w.slice(0, -3);
    if (w.length > 3 && w.endsWith('ied')) return w.slice(0, -3) + 'y';
    if (w.length > 3 && w.endsWith('ed')) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith('es')) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
    return w;
  }

  function normalizeEnglish(text) {
    if (!text) return '';
    return text
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\bcan't\b/g, 'can not')
      .replace(/\bcannot\b/g, 'can not')
      .replace(/\bwon't\b/g, 'will not')
      .replace(/\bdon't\b/g, 'do not')
      .replace(/\bdoesn't\b/g, 'does not')
      .replace(/\bdidn't\b/g, 'did not')
      .replace(/\bcouldn't\b/g, 'could not')
      .replace(/\bwouldn't\b/g, 'would not')
      .replace(/\bshouldn't\b/g, 'should not')
      .replace(/\bmustn't\b/g, 'must not')
      .replace(/\bhaven't\b/g, 'have not')
      .replace(/\bhasn't\b/g, 'has not')
      .replace(/\bisn't\b/g, 'is not')
      .replace(/\baren't\b/g, 'are not')
      .replace(/\bwasn't\b/g, 'was not')
      .replace(/\bweren't\b/g, 'were not')
      .replace(/\bi'm\b/g, 'i am')
      .replace(/\bi've\b/g, 'i have')
      .replace(/\bi'll\b/g, 'i will')
      .replace(/\bi'd\b/g, 'i would')
      .replace(/\bit's\b/g, 'it is')
      .replace(/\bthat's\b/g, 'that is')
      .replace(/\bthere's\b/g, 'there is')
      .replace(/\bwe're\b/g, 'we are')
      .replace(/\bthey're\b/g, 'they are')
      .replace(/\byou're\b/g, 'you are')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildTokenSet(normalizedText) {
    const words = normalizedText ? normalizedText.split(' ') : [];
    const stemmed = words.map(stemWord);
    return {
      raw: normalizedText,
      words,
      stemmed,
      wordSet: new Set(words),
      stemmedSet: new Set(stemmed)
    };
  }

  // ============================================================================
  // COMPOSITIONAL SENTENCE BLUEPRINTS (LEVEL 1: SENTENCES)
  // Generates 100+ unique, 100% grammatical N4 sentences with exact rubrics
  // ============================================================================

  const SENTENCE_BLUEPRINTS = [
    // 1. 〜ようになる (Change in ability / habit)
    {
      id: 'ability-change',
      category: 'Change of State',
      grammarPoint: '〜ようになる (Change in ability / state)',
      grammarExplanation: 'Potential verb (dictionary form) + ようになる expresses that someone has become able to do something they could not do before.',
      generate: (pick) => {
        const intro = pick([
          {
            jp: '日本に来てから、',
            reading: 'にほんにきてから、',
            en: 'Since coming to Japan,',
            kanji: ['日', '本', '来'],
            concept: { label: 'since coming to Japan', weight: 2, synonyms: ['since coming to japan', 'since i came to japan', 'after coming to japan', 'since arriving in japan'] }
          },
          {
            jp: '毎日練習したので、',
            reading: 'まいにちれんしゅうしたので、',
            en: 'Because I practiced every day,',
            kanji: ['毎', '日', '練', '習'],
            concept: { label: 'practiced every day (cause)', weight: 2, synonyms: ['practiced every day', 'daily practice', 'practiced daily', 'practice every day'] }
          },
          {
            jp: '去年の秋から、',
            reading: 'きょねんのあきから、',
            en: 'Since last autumn,',
            kanji: ['去', '年', '秋'],
            concept: { label: 'since last autumn', weight: 2, synonyms: ['since last autumn', 'since last fall', 'from last autumn', 'from last fall'] }
          }
        ]);

        const action = pick([
          {
            jp: '漢字が少し読めるようになりました。',
            reading: 'かんじがすこしよめるようになりました。',
            en: 'I became able to read a little kanji.',
            altEn: 'I can read a few kanji now.',
            kanji: ['漢', '字', '少', '読'],
            concepts: [
              { label: 'kanji', weight: 2, synonyms: ['kanji', 'chinese character', 'character'] },
              { label: 'read', weight: 2, synonyms: ['read'] },
              { label: 'a little', weight: 1, synonyms: ['a little', 'a bit', 'some', 'a few', 'little'] },
              { label: 'became able to / can now (〜ようになる)', weight: 2.5, synonyms: ['able to', 'can now', 'can read', 'learned to', 'became able'] }
            ],
            note: '「読める」is the potential form of「読む」(can read), and「ようになりました」shows the acquired ability.'
          },
          {
            jp: '自分で料理が作れるようになりました。',
            reading: 'じぶんでりょうりがつくれるようになりました。',
            en: 'I became able to cook by myself.',
            altEn: 'I can make food on my own now.',
            kanji: ['自', '分', '料', '理', '作'],
            concepts: [
              { label: 'by myself / on my own', weight: 1.5, synonyms: ['by myself', 'myself', 'on my own', 'alone'] },
              { label: 'cook / make food', weight: 2.5, synonyms: ['cook', 'cooking', 'make food', 'prepare food', 'make meal', 'make dish'] },
              { label: 'became able to / can now (〜ようになる)', weight: 2.5, synonyms: ['able to', 'can now', 'can cook', 'can make', 'learned to', 'became able'] }
            ],
            note: '「自分で」means "by oneself", and「作れるようになる」means "to become able to make/cook".'
          },
          {
            jp: '日本語で手紙が書けるようになりました。',
            reading: 'にほんごでてがみがかけるようになりました。',
            en: 'I became able to write letters in Japanese.',
            altEn: 'I can write a letter in Japanese now.',
            kanji: ['日', '本', '語', '手', '紙', '書'],
            concepts: [
              { label: 'in Japanese', weight: 2, synonyms: ['in japanese', 'japanese'] },
              { label: 'letter(s)', weight: 2, synonyms: ['letter'] },
              { label: 'write', weight: 2, synonyms: ['write'] },
              { label: 'became able to / can now (〜ようになる)', weight: 2.5, synonyms: ['able to', 'can now', 'can write', 'learned to', 'became able'] }
            ],
            note: '「書ける」is the potential form of「書く」(to write); particle「で」marks the language used as a tool.'
          },
          {
            jp: '朝の六時に起きられるようになりました。',
            reading: 'あさのろくじにおきられるようになりました。',
            en: 'I became able to wake up at 6 in the morning.',
            altEn: 'I can get up at 6 a.m. now.',
            kanji: ['朝', '六', '時', '起'],
            concepts: [
              { label: '6 AM / 6 in the morning', weight: 2, synonyms: ['6', 'six', '6am', '6 am', '6 oclock', 'morning'] },
              { label: 'wake up / get up', weight: 2, synonyms: ['wake up', 'get up', 'wake'] },
              { label: 'became able to / can now (〜ようになる)', weight: 2.5, synonyms: ['able to', 'can now', 'can wake', 'can get up', 'became able'] }
            ],
            note: '「起きられる」is the potential form of Group 2 verb「起きる」(to wake up).'
          }
        ]);

        return {
          jp: intro.jp + action.jp,
          reading: intro.reading + action.reading,
          en: `${intro.en} ${action.en}`,
          altEn: `${intro.en} ${action.altEn}`,
          kanji: [...new Set([...intro.kanji, ...action.kanji])],
          grammarPoint: '〜ようになる (Change in ability / state)',
          grammarExplanation: 'Potential verb + ようになる indicates a gradual transition from not being able to do something to being able to do it.',
          explanation: `${intro.en.replace(/,$/, '')} sets the timeframe/reason, and ${action.note}`,
          concepts: [intro.concept, ...action.concepts]
        };
      }
    },

    // 2. 〜てみる (Try doing something)
    {
      id: 'try-doing',
      category: 'Attempt / Trial',
      grammarPoint: '〜てみる (Try doing something)',
      grammarExplanation: 'Verb te-form + みる expresses trying an action to experience or see what happens.',
      generate: (pick) => {
        const subject = pick([
          { jp: '姉は', reading: 'あねは', en: 'My older sister', kanji: ['姉'], concept: { label: 'older sister', weight: 1.5, synonyms: ['older sister', 'elder sister', 'sister'] } },
          { jp: '友達は', reading: 'ともだちは', en: 'My friend', kanji: ['友', '達'], concept: { label: 'friend', weight: 1.5, synonyms: ['friend'] } },
          { jp: '私は', reading: 'わたしは', en: 'I', kanji: ['私'], concept: { label: 'I / speaker', weight: 1, synonyms: ['i', 'me', 'my'] } }
        ]);
        const target = pick([
          {
            jp: '新しい料理を作ってみました。',
            reading: 'あたらしいりょうりをつくってみました。',
            en: 'tried making a new dish.',
            altEn: 'tried cooking a new recipe.',
            kanji: ['新', '料', '理', '作'],
            concepts: [
              { label: 'new', weight: 1.5, synonyms: ['new'] },
              { label: 'dish / cooking / food', weight: 2, synonyms: ['dish', 'food', 'cooking', 'recipe', 'meal', 'cook'] },
              { label: 'tried (〜てみた)', weight: 2.5, synonyms: ['tried', 'try'] }
            ],
            detail: '「新しい料理」is "a new dish/cuisine", and「作ってみました」uses past tense of「作ってみる」("tried making").'
          },
          {
            jp: 'この映画を日本語で見てみました。',
            reading: 'このえいがをにほんごでみてみました。',
            en: 'tried watching this movie in Japanese.',
            altEn: 'tried to watch this film in Japanese.',
            kanji: ['映', '画', '日', '本', '語', '見'],
            concepts: [
              { label: 'this movie / film', weight: 2, synonyms: ['movie', 'film'] },
              { label: 'in Japanese', weight: 2, synonyms: ['japanese'] },
              { label: 'watch / see', weight: 1.5, synonyms: ['watch', 'see'] },
              { label: 'tried (〜てみた)', weight: 2.5, synonyms: ['tried', 'try'] }
            ],
            detail: '「日本語で」means "in Japanese", and「見てみました」means "tried watching".'
          },
          {
            jp: '駅の近くの店に入って休んでみました。',
            reading: 'えきのちかくのみせにはいってやすんでみました。',
            en: 'entered a shop near the station and tried resting.',
            altEn: 'went into a store near the station to take a rest.',
            kanji: ['駅', '近', '店', '入', '休'],
            concepts: [
              { label: 'near the station', weight: 2, synonyms: ['near the station', 'near station', 'station'] },
              { label: 'shop / store', weight: 1.5, synonyms: ['shop', 'store', 'cafe'] },
              { label: 'entered / went in', weight: 1.5, synonyms: ['enter', 'went in', 'went into'] },
              { label: 'tried resting (〜てみた)', weight: 2.5, synonyms: ['rest', 'tried resting', 'try resting', 'break'] }
            ],
            detail: '「駅の近くの店」modifies "shop" ("shop near the station"), followed by chained te-form actions.'
          }
        ]);
        return {
          jp: `${subject.jp}${target.jp}`,
          reading: `${subject.reading}${target.reading}`,
          en: `${subject.en} ${target.en}`,
          altEn: `${subject.en} ${target.altEn}`,
          kanji: [...new Set([...subject.kanji, ...target.kanji])],
          grammarPoint: '〜てみる (Try doing something)',
          grammarExplanation: 'Attach「みる」to the te-form of a verb to convey "to try doing ~ and see how it turns out."',
          explanation: `${subject.en} is the topic. ${target.detail}`,
          concepts: [subject.concept, ...target.concepts]
        };
      }
    },

    // 3. 〜てしまう (Regrettable completion / unintentional mistake)
    {
      id: 'regret-completion',
      category: 'Completion / Regret',
      grammarPoint: '〜てしまう (Unintentional / regrettable action)',
      grammarExplanation: 'Verb te-form + しまう expresses an action completed completely, often with a nuance of regret or accident.',
      generate: (pick) => {
        const cause = pick([
          { jp: '急いでいたので、', reading: 'いそいでいたので、', en: 'Because I was in a hurry,', kanji: ['急'], concept: { label: 'in a hurry (cause)', weight: 2, synonyms: ['hurry', 'rushing', 'rushed', 'in a rush'] } },
          { jp: '電車の中でねむかったので、', reading: 'でんしゃのなかでねむかったので、', en: 'Because I was sleepy on the train,', kanji: ['電', '車', '中'], concept: { label: 'sleepy on the train', weight: 2, synonyms: ['sleepy', 'drowsy', 'tired', 'train'] } },
          { jp: 'うっかりして、', reading: 'うっかりして、', en: 'Carelessly,', kanji: [], concept: { label: 'carelessly / by mistake', weight: 1.5, synonyms: ['careless', 'by mistake', 'accidentally', 'forgot'] } }
        ]);
        const result = pick([
          {
            jp: '大切な切符をなくしてしまいました。',
            reading: 'たいせつなきっぷをなくしてしまいました。',
            en: 'I accidentally lost my important ticket.',
            altEn: 'I ended up losing an important ticket.',
            kanji: ['大', '切', '切', '符'],
            concepts: [
              { label: 'important', weight: 1.5, synonyms: ['important', 'precious', 'valuable'] },
              { label: 'ticket', weight: 2, synonyms: ['ticket', 'pass'] },
              { label: 'lost / ended up losing (〜てしまった)', weight: 3, synonyms: ['lost', 'lose', 'ended up losing'] }
            ],
            detail: '「なくしてしまいました」emphasizes regret over losing something important.'
          },
          {
            jp: '傘を学校にわすれてしまいました。',
            reading: 'かさをがっこうにわすれてしまいました。',
            en: 'I accidentally left my umbrella at school.',
            altEn: 'I ended up forgetting my umbrella at school.',
            kanji: ['傘', '学', '校'],
            concepts: [
              { label: 'umbrella', weight: 2, synonyms: ['umbrella'] },
              { label: 'at school', weight: 1.5, synonyms: ['school'] },
              { label: 'forgot / left behind (〜てしまった)', weight: 3, synonyms: ['forgot', 'forget', 'left'] }
            ],
            detail: '「わすれてしまいました」expresses accidental forgetting/leaving an item behind.'
          },
          {
            jp: '友だちとの約束の時間をまちがえてしまいました。',
            reading: 'ともだちとのやくそくのじかんをまちがえてしまいました。',
            en: 'I got the time of my appointment with my friend wrong.',
            altEn: 'I accidentally mistook the time to meet my friend.',
            kanji: ['友', '約', '束', '時', '間'],
            concepts: [
              { label: 'friend', weight: 1.5, synonyms: ['friend'] },
              { label: 'appointment / plan / promise', weight: 2, synonyms: ['appointment', 'plan', 'promise', 'meeting'] },
              { label: 'time', weight: 1.5, synonyms: ['time', 'hour'] },
              { label: 'got wrong / mistook (〜てしまった)', weight: 2.5, synonyms: ['wrong', 'mistook', 'mistake', 'messed up', 'confused'] }
            ],
            detail: '「まちがえてしまいました」conveys regret at making a mistake about the meeting time.'
          }
        ]);
        return {
          jp: cause.jp + result.jp,
          reading: cause.reading + result.reading,
          en: `${cause.en} ${result.en}`,
          altEn: `${cause.en} ${result.altEn}`,
          kanji: [...new Set([...cause.kanji, ...result.kanji])],
          grammarPoint: '〜てしまう (Regrettable / accidental completion)',
          grammarExplanation: 'Te-form + しまう (past: しまいました) adds the speaker\'s feeling of regret or accident ("ended up doing ~").',
          explanation: `${cause.en.replace(/,$/, '')} gives the background reason. ${result.detail}`,
          concepts: [cause.concept, ...result.concepts]
        };
      }
    },

    // 4. 〜なくてもいい vs 〜なければなりません (Obligation vs Lack of Obligation)
    {
      id: 'obligation-contrast',
      category: 'Rules & Obligation',
      grammarPoint: '〜なくてもいい / 〜なければならない (Permission vs Obligation)',
      grammarExplanation: '「〜なくてもいい」means "don\'t have to", whereas「〜なければならない」means "must / have to". Watch the polarity closely!',
      generate: (pick) => {
        return pick([
          {
            jp: '明日は日曜日ですから、早く起きなくてもいいです。',
            reading: 'あしたはにちようびですから、はやくおきなくてもいいです。',
            en: 'Because tomorrow is Sunday, you do not have to wake up early.',
            altEn: 'Since tomorrow is Sunday, I do not need to get up early.',
            kanji: ['明', '日', '日', '曜', '早', '起'],
            grammarPoint: '〜なくてもいい (Lack of obligation)',
            grammarExplanation: 'Verb nai-stem + くてもいい means "do not have to" or "it is fine even if you don\'t."',
            explanation: '「明日は日曜日ですから」means "because tomorrow is Sunday", and「起きなくてもいいです」means "you don\'t have to wake up (early)".',
            polarity: 'no_obligation',
            concepts: [
              { label: 'tomorrow is Sunday', weight: 2, synonyms: ['tomorrow', 'sunday'] },
              { label: 'wake up / get up early', weight: 2, synonyms: ['wake up', 'get up', 'early'] },
              { label: 'do not have to / no need to (〜なくてもいい)', weight: 3, synonyms: ['do not have to', 'do not need to', 'need not', 'not necessary', 'it is okay not to', 'fine not to'] }
            ]
          },
          {
            jp: 'この部屋では、写真をとってはいけません。',
            reading: 'このへやでは、しゃしんをとってはいけません。',
            en: 'You must not take photos in this room.',
            altEn: 'Taking pictures is not allowed in this room.',
            kanji: ['部', '屋', '写', '真'],
            grammarPoint: '〜てはいけない (Prohibition)',
            grammarExplanation: 'Verb te-form + はいけません expresses strict prohibition ("must not / may not / is not allowed").',
            explanation: '「この部屋では」sets the location ("in this room"), and「とってはいけません」forbids taking photos.',
            polarity: 'prohibition',
            concepts: [
              { label: 'in this room', weight: 2, synonyms: ['room'] },
              { label: 'take photos / pictures', weight: 2.5, synonyms: ['photo', 'picture', 'camera', 'photograph'] },
              { label: 'must not / not allowed (〜てはいけない)', weight: 3, synonyms: ['must not', 'may not', 'not allowed', 'forbidden', 'prohibited', 'cannot', 'can not', 'do not take', 'no taking'] }
            ]
          },
          {
            jp: 'テストの前に、自分の名前を紙に書かなければなりません。',
            reading: 'てすとのまえに、じぶんのなまえをかみにかかなければなりません。',
            en: 'Before the test, you must write your own name on the paper.',
            altEn: 'You have to write your name on the paper before the exam.',
            kanji: ['前', '自', '分', '名', '前', '紙', '書'],
            grammarPoint: '〜なければならない (Obligation)',
            grammarExplanation: 'Verb nai-stem + ければなりません expresses necessity or obligation ("must / have to").',
            explanation: '「テストの前に」means "before the test", and「書かなければなりません」means "must write".',
            polarity: 'obligation',
            concepts: [
              { label: 'before the test / exam', weight: 2, synonyms: ['before', 'test', 'exam'] },
              { label: 'write your name on paper', weight: 2.5, synonyms: ['write', 'name', 'paper'] },
              { label: 'must / have to (〜なければならない)', weight: 3, synonyms: ['must', 'have to', 'need to', 'required'] }
            ]
          }
        ]);
      }
    },

    // 5. 〜ておく (Preparation in advance)
    {
      id: 'prepare-advance',
      category: 'Preparation',
      grammarPoint: '〜ておく (Do in advance / leave in a state)',
      grammarExplanation: 'Verb te-form + おく indicates doing something ahead of time to prepare for a future event.',
      generate: (pick) => {
        const reason = pick([
          { jp: '来週旅行に行くので、', reading: 'らいしゅうりょこうにいくので、', en: 'Because I am going on a trip next week,', kanji: ['来', '週', '旅', '行'], concept: { label: 'trip next week', weight: 2, synonyms: ['next week', 'trip', 'travel'] } },
          { jp: '明日友だちが遊びに来るので、', reading: 'あしたともだちがあそびにくるので、', en: 'Because my friend is coming to visit tomorrow,', kanji: ['明', '日', '友', '遊', '来'], concept: { label: 'friend visiting tomorrow', weight: 2, synonyms: ['tomorrow', 'friend', 'visit', 'coming over'] } },
          { jp: '午後から会議があるので、', reading: 'ごごからかいぎがあるので、', en: 'Because there is a meeting in the afternoon,', kanji: ['午', '後', '会', '議'], concept: { label: 'afternoon meeting', weight: 2, synonyms: ['afternoon', 'meeting'] } }
        ]);
        const prep = pick([
          {
            jp: '今日のうちに部屋のそうじをしておきます。',
            reading: 'きょうのうちにへやのそうじをしておきます。',
            en: 'I will clean the room in advance today.',
            altEn: 'I am going to clean the room ahead of time today.',
            kanji: ['今', '日', '部', '屋'],
            concepts: [
              { label: 'today / before today ends', weight: 1.5, synonyms: ['today'] },
              { label: 'clean the room', weight: 2.5, synonyms: ['clean', 'room'] },
              { label: 'in advance / ahead of time (〜ておく)', weight: 2, synonyms: ['in advance', 'ahead of time', 'beforehand', 'will clean', 'prepare'] }
            ],
            detail: '「今日のうちに」means "before today is over", and「そうじをしておきます」means "clean in preparation".'
          },
          {
            jp: '必要な資料を机の上に並べておきました。',
            reading: 'ひつようなしりょうをつくえのうえにならべておきました。',
            en: 'I arranged the necessary materials on the desk in advance.',
            altEn: 'I laid out the needed documents on top of the desk beforehand.',
            kanji: ['必', '要', '資', '料', '机', '上', '並'],
            concepts: [
              { label: 'necessary materials / documents', weight: 2, synonyms: ['necessary', 'needed', 'material', 'document', 'paper'] },
              { label: 'on the desk', weight: 1.5, synonyms: ['desk', 'table'] },
              { label: 'arranged / prepared in advance (〜ておく)', weight: 2.5, synonyms: ['arrange', 'laid out', 'set out', 'put', 'prepared', 'in advance', 'ahead', 'beforehand'] }
            ],
            detail: '「並べておきました」means "lined up / arranged ahead of time".'
          },
          {
            jp: 'ホテルを予約して、切符も買っておきます。',
            reading: 'ほてるをよやくして、きっぷもかっておきます。',
            en: 'I will book the hotel and buy the tickets in advance.',
            altEn: 'I will reserve a hotel and buy the ticket beforehand.',
            kanji: ['予', '約', '切', '符', '買'],
            concepts: [
              { label: 'book / reserve hotel', weight: 2, synonyms: ['hotel', 'book', 'reserve', 'reservation'] },
              { label: 'buy ticket(s)', weight: 2, synonyms: ['ticket', 'buy'] },
              { label: 'in advance (〜ておく)', weight: 2, synonyms: ['in advance', 'ahead of time', 'beforehand', 'will'] }
            ],
            detail: '「予約して…買っておきます」shows preparing both reservations and tickets ahead of time.'
          }
        ]);
        return {
          jp: reason.jp + prep.jp,
          reading: reason.reading + prep.reading,
          en: `${reason.en} ${prep.en}`,
          altEn: `${reason.en} ${prep.altEn}`,
          kanji: [...new Set([...reason.kanji, ...prep.kanji])],
          grammarPoint: '〜ておく (Preparatory action)',
          grammarExplanation: 'Te-form + おく signals that an action is done proactively to prepare for what follows.',
          explanation: `${reason.en.replace(/,$/, '')} explains why preparation is needed. ${prep.detail}`,
          concepts: [reason.concept, ...prep.concepts]
        };
      }
    },

    // 6. 〜ながら (Simultaneous actions)
    {
      id: 'simultaneous-actions',
      category: 'Simultaneous Action',
      grammarPoint: '〜ながら (Doing two actions at the same time)',
      grammarExplanation: 'Verb masu-stem + ながら + Main Verb means "while doing A, do B" (with the main focus on B).',
      generate: (pick) => {
        return pick([
          {
            jp: '音楽を聞きながら、日本語の勉強をします。',
            reading: 'おんがくをききながら、にほんごのべんきょうをします。',
            en: 'While listening to music, I study Japanese.',
            altEn: 'I study Japanese while listening to music.',
            kanji: ['音', '楽', '聞', '日', '本', '語', '勉', '強'],
            grammarPoint: '〜ながら (While doing A, do B)',
            grammarExplanation: 'Attach「ながら」to the masu-stem of the background verb (聞き + ながら -> while listening).',
            explanation: '「音楽を聞きながら」is the background action ("while listening to music"), and「日本語の勉強をします」is the main action.',
            concepts: [
              { label: 'while (〜ながら)', weight: 2, synonyms: ['while', 'as'] },
              { label: 'listening to music', weight: 2, synonyms: ['music', 'listen'] },
              { label: 'study Japanese', weight: 2.5, synonyms: ['study', 'japanese'] }
            ]
          },
          {
            jp: '電車に乗りながら、今日のニュースを読みました。',
            reading: 'でんしゃにのりながら、きょうのにゅーすをよみました。',
            en: 'While riding the train, I read today\'s news.',
            altEn: 'I read today\'s news while on the train.',
            kanji: ['電', '車', '乗', '今', '日', '読'],
            grammarPoint: '〜ながら (While doing A, do B)',
            grammarExplanation: '「乗りながら」combines the masu-stem of「乗る」(to ride) with「ながら」.',
            explanation: '「電車に乗りながら」describes being on the train as the simultaneous backdrop for reading the news.',
            concepts: [
              { label: 'while riding train', weight: 2.5, synonyms: ['while', 'train', 'ride', 'riding', 'on the train'] },
              { label: 'today\'s news', weight: 2, synonyms: ['today', 'news'] },
              { label: 'read (past)', weight: 2, synonyms: ['read'] }
            ]
          },
          {
            jp: '辞書を引きながら、難しい本を読んでいます。',
            reading: 'じしょをひきながら、むずかしいほんをよんでいます。',
            en: 'I am reading a difficult book while looking up words in a dictionary.',
            altEn: 'While using a dictionary, I am reading a hard book.',
            kanji: ['辞', '書', '引', '難', '本', '読'],
            grammarPoint: '〜ながら (While doing A, do B)',
            grammarExplanation: '「辞書を引く」means "to look up in a dictionary"; with「ながら」it becomes "while looking things up".',
            explanation: 'Combines「辞書を引きながら」("while checking a dictionary") with progressive「読んでいます」("am reading").',
            concepts: [
              { label: 'while using/checking dictionary', weight: 2.5, synonyms: ['while', 'dictionary', 'look up', 'using'] },
              { label: 'difficult book', weight: 2, synonyms: ['difficult', 'hard', 'book'] },
              { label: 'reading', weight: 2, synonyms: ['read'] }
            ]
          }
        ]);
      }
    },

    // 7. 〜そうだ / 〜らしい / 〜ようだ (Hearsay & Conjecture)
    {
      id: 'hearsay-conjecture',
      category: 'Hearsay & Appearance',
      grammarPoint: '〜そうです / 〜らしいです / 〜ようです (Hearsay & conjecture)',
      grammarExplanation: 'Plain form + そうです reports hearsay ("I heard that..."), while ようです / みたいです indicates inference from observation.',
      generate: (pick) => {
        return pick([
          {
            jp: '天気予報によると、明日は午後から雨がふるそうです。',
            reading: 'てんきよほうによると、あしたはごごからあめがふるそうです。',
            en: 'According to the weather forecast, I heard it will rain from tomorrow afternoon.',
            altEn: 'According to the weather report, it is supposed to rain starting tomorrow afternoon.',
            kanji: ['天', '気', '予', '報', '明', '日', '午', '後', '雨'],
            grammarPoint: '〜によると〜そうです (According to X, I heard...)',
            grammarExplanation: '「N によると + Plain form + そうです」cites an information source for hearsay.',
            explanation: '「天気予報によると」cites the source ("according to the weather forecast"), and「ふるそうです」reports that it will rain.',
            concepts: [
              { label: 'according to weather forecast', weight: 2.5, synonyms: ['weather forecast', 'weather report', 'forecast', 'according to'] },
              { label: 'tomorrow afternoon', weight: 2, synonyms: ['tomorrow', 'afternoon'] },
              { label: 'rain', weight: 2, synonyms: ['rain'] },
              { label: 'hearsay (heard / they say / supposed to)', weight: 2, synonyms: ['heard', 'say', 'said', 'supposed to', 'will', 'according to'] }
            ]
          },
          {
            jp: '空が暗くなってきたから、もうすぐ雨がふりそうです。',
            reading: 'そらがくらくなってきたから、もうすぐあめがふりそうです。',
            en: 'Because the sky has gotten dark, it looks like it is about to rain soon.',
            altEn: 'Since the sky became dark, it seems likely to rain soon.',
            kanji: ['空', '暗', '来', '雨'],
            grammarPoint: 'V-ます stem + そうです (Visual appearance / about to happen)',
            grammarExplanation: 'Attaching「そうだ」to the masu-stem of a verb (ふり + そう) expresses something looks like it is about to happen.',
            explanation: '「暗くなってきた」uses「〜てくる」(gradual change up to now), and「ふりそうです」expresses visual likelihood ("looks like it will rain").',
            concepts: [
              { label: 'sky became dark', weight: 2.5, synonyms: ['sky', 'dark'] },
              { label: 'looks like / seems about to (〜そう)', weight: 2, synonyms: ['look', 'seem', 'likely', 'about to', 'going to'] },
              { label: 'rain soon', weight: 2, synonyms: ['soon', 'rain'] }
            ]
          },
          {
            jp: '山田さんは先週から風邪をひいているようです。',
            reading: 'やまださんはせんしゅうからかぜをひいているようです。',
            en: 'It seems that Yamada has had a cold since last week.',
            altEn: 'Yamada appears to have caught a cold since last week.',
            kanji: ['山', '田', '先', '週', '風', '邪'],
            grammarPoint: '〜ようです (Conjecture from observation)',
            grammarExplanation: 'Plain form + ようです conveys the speaker\'s deduction based on evidence ("it seems / appears that...").',
            explanation: '「風邪をひいている」means "has caught/has a cold", and「ようです」softens it into an observation-based inference.',
            concepts: [
              { label: 'Yamada', weight: 1.5, synonyms: ['yamada'] },
              { label: 'since last week', weight: 2, synonyms: ['last week', 'since'] },
              { label: 'has a cold', weight: 2.5, synonyms: ['cold', 'sick', 'ill'] },
              { label: 'it seems / appears (〜ようだ)', weight: 2, synonyms: ['seem', 'appear', 'looks like'] }
            ]
          }
        ]);
      }
    },

    // 8. 〜のに / 〜たら / 〜ていただけませんか (Contrast, Conditionals & Polite Requests)
    {
      id: 'n4-nuance-mix',
      category: 'Contrast & Requests',
      grammarPoint: '〜のに / 〜たら / 〜ていただけませんか (N4 Core Connectors)',
      grammarExplanation: 'Tests contrast (なのに = even though), conditional discovery (たら = when/if), and polite requests (ていただけませんか).',
      generate: (pick) => {
        return pick([
          {
            jp: 'たくさん勉強したのに、テストの結果はあまりよくなかったです。',
            reading: 'たくさんべんきょうしたのに、てすとのけっかはあまりよくなかったです。',
            en: 'Even though I studied a lot, the test results were not very good.',
            altEn: 'Although I studied a lot, my exam score wasn\'t very good.',
            kanji: ['勉', '強', '結', '果'],
            grammarPoint: '〜のに (Even though / Despite)',
            grammarExplanation: 'Plain form + のに connects an expected cause with a surprising or disappointing outcome ("even though / despite").',
            explanation: '「勉強したのに」sets up the unmet expectation ("even though I studied"), followed by「あまりよくなかった」("was not very good").',
            polarity: 'negative_result',
            concepts: [
              { label: 'even though / although (〜のに)', weight: 2.5, synonyms: ['even though', 'although', 'though', 'despite', 'in spite of', 'but'] },
              { label: 'studied a lot', weight: 2, synonyms: ['study', 'lot', 'hard', 'much'] },
              { label: 'test results not good', weight: 3, synonyms: ['test', 'exam', 'result', 'score', 'not very good', 'not good', 'bad', 'poor'] }
            ]
          },
          {
            jp: '駅の近くを歩いていたら、偶然古い友だちに会いました。',
            reading: 'えきのちかくをあるいていたら、ぐうぜんふるいともだちにあいました。',
            en: 'When I was walking near the station, I unexpectedly ran into an old friend.',
            altEn: 'While walking near the station, I met an old friend by chance.',
            kanji: ['駅', '近', '歩', '偶', '然', '古', '友', '会'],
            grammarPoint: '〜ていたら (When doing A, B happened)',
            grammarExplanation: 'Progressive past conditional「〜ていたら」indicates an unexpected event happening in the middle of an ongoing action.',
            explanation: '「歩いていたら」sets the scene ("when I was walking"), and「偶然会いました」expresses meeting by chance.',
            concepts: [
              { label: 'when walking near station', weight: 2.5, synonyms: ['walk', 'station', 'near'] },
              { label: 'unexpectedly / by chance', weight: 1.5, synonyms: ['unexpectedly', 'by chance', 'accidentally', 'happened to', 'coincidentally'] },
              { label: 'met old friend', weight: 2.5, synonyms: ['old', 'friend', 'met', 'meet', 'ran into', 'bumped into'] }
            ]
          },
          {
            jp: 'すみませんが、この漢字の読み方を教えていただけませんか。',
            reading: 'すみませんが、このかんじのよみかたをおしえていただけませんか。',
            en: 'Excuse me, could you please teach me how to read this kanji?',
            altEn: 'Sorry to bother you, would you mind telling me the reading of this kanji?',
            kanji: ['漢', '字', '読', '方', '教'],
            grammarPoint: '〜ていただけませんか (Very polite request)',
            grammarExplanation: 'Te-form + いただけませんか is a respectful way to ask a teacher or stranger to do something for you.',
            explanation: '「読み方」means "how to read / reading", and「教えていただけませんか」is a polite request ("could you tell/teach me?").',
            concepts: [
              { label: 'excuse me', weight: 1, synonyms: ['excuse me', 'sorry', 'pardon'] },
              { label: 'how to read / reading of this kanji', weight: 2.5, synonyms: ['read', 'reading', 'kanji', 'pronounce'] },
              { label: 'polite request (could you teach/tell me)', weight: 2.5, synonyms: ['could you', 'would you', 'please', 'teach', 'tell', 'show'] }
            ]
          }
        ]);
      }
    }
  ];

  // ============================================================================
  // MULTI-SENTENCE PARAGRAPH SCENARIOS (LEVEL 2: PASSAGES, 3–4 SENTENCES EACH)
  // Cohesive narrative paragraphs assembled dynamically from compatible story beats
  // ============================================================================

  const PASSAGE_SCENARIOS = [
    // Scenario 1: Study & JLPT N4 Exam Preparation
    {
      id: 'study-exam',
      topic: 'Study & Exam Preparation',
      beats: [
        [
          {
            jp: '来月の日本語の試験のために、毎日図書館で勉強しています。',
            reading: 'らいげつのにほんごのしけんのために、まいにちとしょかんでべんきょうしています。',
            en: 'For next month\'s Japanese exam, I study at the library every day.',
            grammarPoint: '〜ために (Purpose: in order to / for)',
            grammarExplanation: 'Noun + のために expresses purpose or benefit ("for the sake of / for the exam").',
            explanation: '「来月の試験のために」states the goal, and「勉強しています」shows an ongoing daily habit at the library.',
            kanji: ['来', '月', '日', '本', '語', '試', '験', '毎', '日', '図', '書', '館', '勉', '強'],
            concepts: [
              { label: 'next month\'s Japanese exam', weight: 2, synonyms: ['next month', 'japanese', 'exam', 'test'] },
              { label: 'study at library every day', weight: 2.5, synonyms: ['library', 'every day', 'daily', 'study'] }
            ]
          },
          {
            jp: '今度の試験に合格できるように、毎日新しい言葉を覚えています。',
            reading: 'こんどのしけんにごうかくできるように、まいにちあたらしいことばをおぼえています。',
            en: 'So that I can pass the upcoming exam, I am memorizing new words every day.',
            grammarPoint: '〜ように (So that / in order to achieve a goal)',
            grammarExplanation: 'Potential verb + ように expresses a target state you want to achieve.',
            explanation: '「合格できるように」means "so that I can pass", followed by your daily effort.',
            kanji: ['今', '度', '試', '験', '合', '格', '毎', '日', '新', '言', '葉', '覚'],
            concepts: [
              { label: 'so that I can pass exam', weight: 2.5, synonyms: ['pass', 'exam', 'test', 'so that', 'in order to'] },
              { label: 'memorize new words daily', weight: 2, synonyms: ['memorize', 'learn', 'new', 'word', 'every day'] }
            ]
          }
        ],
        [
          {
            jp: 'しかし、漢字の読み方がたくさんあって、なかなか覚えられません。',
            reading: 'しかし、かんじのよみかたがたくさんあって、なかなかおぼえられません。',
            en: 'However, there are many kanji readings, so I cannot easily memorize them.',
            grammarPoint: 'なかなか〜ない (Not easily)',
            grammarExplanation: 'Adverb「なかなか」paired with a negative verb means "not easily / takes a lot of effort".',
            explanation: '「たくさんあって」gives the reason ("there are many"), and「なかなか覚えられません」states the difficulty.',
            kanji: ['漢', '字', '読', '方', '覚'],
            concepts: [
              { label: 'however / but', weight: 1, synonyms: ['however', 'but', 'yet'] },
              { label: 'many kanji readings', weight: 2, synonyms: ['kanji', 'reading', 'many', 'a lot'] },
              { label: 'cannot easily memorize', weight: 2.5, synonyms: ['not', 'hard to', 'difficult', 'easily', 'memorize', 'remember', 'can not'] }
            ]
          },
          {
            jp: 'でも、長い文章を読むのはまだ少し難しいと感じます。',
            reading: 'でも、ながいぶんしょうをよむのはまだすこしむずかしいとかんじます。',
            en: 'However, I still feel that reading long passages is a little difficult.',
            grammarPoint: 'V-dictionary + のは (Nominalizer)',
            grammarExplanation: 'Adding「の」turns a verb phrase into a noun topic ("reading long passages").',
            explanation: '「長い文章を読むのは」acts as the subject of "still a little difficult".',
            kanji: ['長', '文', '章', '読', '少', '難', '感'],
            concepts: [
              { label: 'however / but', weight: 1, synonyms: ['however', 'but'] },
              { label: 'reading long passages', weight: 2, synonyms: ['read', 'long', 'passage', 'sentence', 'text'] },
              { label: 'still a little difficult', weight: 2, synonyms: ['still', 'little', 'difficult', 'hard', 'feel'] }
            ]
          }
        ],
        [
          {
            jp: 'だから、わからない言葉があったら、すぐ辞書で調べてノートに書いておくことにしました。',
            reading: 'だから、わからないことばがあったら、すぐじしょでしらべてのーとにかいておくことにしました。',
            en: 'Therefore, I decided that when there is a word I do not know, I will look it up in a dictionary right away and write it down in my notebook.',
            grammarPoint: '〜たら + 〜ておく + 〜ことにする',
            grammarExplanation: 'Combines conditional「〜たら」(when/if), preparatory「〜ておく」(write down for future review), and decision「〜ことにする」.',
            explanation: 'Expresses a deliberate study decision whenever an unknown word appears.',
            kanji: ['言', '葉', '辞', '書', '調', '書'],
            concepts: [
              { label: 'therefore / so', weight: 1, synonyms: ['therefore', 'so'] },
              { label: 'when there is unknown word', weight: 2, synonyms: ['unknown', 'not know', 'not understand', 'word', 'if', 'when'] },
              { label: 'look up in dictionary & write in notebook', weight: 3, synonyms: ['dictionary', 'look up', 'check', 'write', 'notebook', 'decided'] }
            ]
          },
          {
            jp: 'それで、友達にやさしい本を貸してもらって、少しずつ読んでみるつもりです。',
            reading: 'それで、ともだちにやさしいほんをかしてもらって、すこしずつよんでみるつもりです。',
            en: 'So, I plan to borrow an easy book from my friend and try reading it little by little.',
            grammarPoint: '〜てもらう + 〜てみる + 〜つもりです',
            grammarExplanation: '「貸してもらって」= receive the favor of borrowing;「読んでみる」= try reading;「つもりです」= plan to.',
            explanation: 'Describes a plan involving help from a friend and gradual reading practice.',
            kanji: ['友', '達', '本', '貸', '少', '読'],
            concepts: [
              { label: 'borrow easy book from friend', weight: 2.5, synonyms: ['borrow', 'lent', 'friend', 'easy', 'simple', 'book'] },
              { label: 'plan to try reading little by little', weight: 2.5, synonyms: ['plan', 'intend', 'try', 'read', 'little by little', 'gradually'] }
            ]
          }
        ],
        [
          {
            jp: '毎日続ければ、きっと試験に合格できると思います。',
            reading: 'まいにちつづければ、きっとしけんにごうかくできるとおもいます。',
            en: 'If I continue every day, I think I will surely be able to pass the exam.',
            grammarPoint: '〜ば (Provisional conditional: if)',
            grammarExplanation: 'Verb ba-conditional「続ければ」means "if I continue", expressing a logical condition for success.',
            explanation: 'Concludes on an optimistic conditional statement ("if I keep going every day...").',
            kanji: ['毎', '日', '続', '試', '験', '合', '格', '思'],
            concepts: [
              { label: 'if I continue every day', weight: 2.5, synonyms: ['if', 'continue', 'keep', 'every day'] },
              { label: 'think I can pass exam', weight: 2.5, synonyms: ['think', 'surely', 'able to', 'can', 'pass', 'exam', 'test'] }
            ]
          },
          {
            jp: '試験の日までに、もっと速く読めるようになりたいです。',
            reading: 'しけんのひまでに、もっとはやくよめるようになりたいです。',
            en: 'By the day of the exam, I want to become able to read faster.',
            grammarPoint: '〜までに + 〜ようになりたい',
            grammarExplanation: '「までに」marks a deadline ("by X"), and「ようになりたい」expresses wanting to acquire a new ability.',
            explanation: 'States the target goal before exam day arrives.',
            kanji: ['試', '験', '日', '速', '読'],
            concepts: [
              { label: 'by the exam day', weight: 2, synonyms: ['by', 'exam', 'test', 'day'] },
              { label: 'want to read faster', weight: 2.5, synonyms: ['want', 'faster', 'quickly', 'read', 'able to'] }
            ]
          }
        ]
      ]
    },

    // Scenario 2: Kyoto Travel & Weather
    {
      id: 'travel-kyoto',
      topic: 'Travel & Weather',
      beats: [
        [
          {
            jp: '先週の土曜日に、家族といっしょに京都へ旅行に行きました。',
            reading: 'せんしゅうのどようびに、かぞくといっしょにきょうとへりょこうにいきました。',
            en: 'Last Saturday, I went on a trip to Kyoto together with my family.',
            grammarPoint: 'N + へ + 行く (Purpose of movement: に)',
            grammarExplanation: '「旅行に行く」uses particle「に」to show the purpose of going.',
            explanation: 'Establishes when (last Saturday), with whom (family), and where (Kyoto) the trip happened.',
            kanji: ['先', '週', '土', '曜', '日', '家', '族', '京', '都', '旅', '行'],
            concepts: [
              { label: 'last Saturday', weight: 1.5, synonyms: ['last saturday', 'saturday'] },
              { label: 'with family', weight: 2, synonyms: ['family', 'with'] },
              { label: 'went on trip to Kyoto', weight: 2.5, synonyms: ['kyoto', 'trip', 'travel', 'went'] }
            ]
          },
          {
            jp: '春休みに、友達と電車で京都へ遊びに行くことにしました。',
            reading: 'はるやすみに、ともだちとでんしゃできょうとへあそびにいくことにしました。',
            en: 'During spring break, I decided to go visit Kyoto by train with my friends.',
            grammarPoint: '〜ことにする (Decision)',
            grammarExplanation: 'Verb dictionary form + ことにする indicates making a personal decision.',
            explanation: 'Explains the spring vacation travel plan made with friends.',
            kanji: ['春', '休', '友', '達', '電', '車', '京', '都', '遊', '行'],
            concepts: [
              { label: 'spring break', weight: 1.5, synonyms: ['spring', 'vacation', 'break', 'holiday'] },
              { label: 'by train with friend(s)', weight: 2, synonyms: ['friend', 'train'] },
              { label: 'decided to visit Kyoto', weight: 2.5, synonyms: ['decide', 'kyoto', 'visit', 'go'] }
            ]
          }
        ],
        [
          {
            jp: '天気予報では雨がふるそうでしたが、実際にはとてもよく晴れました。',
            reading: 'てんきよほうではあめがふるそうでしたが、じっさいにはとてもよくはれました。',
            en: 'According to the weather forecast it was supposed to rain, but in reality it cleared up nicely.',
            grammarPoint: '〜そうでしたが (Hearsay contrast)',
            grammarExplanation: '「雨がふるそうでした」means "I heard it would rain", contrasted with「が」("but").',
            explanation: 'Contrasts the rainy forecast against the sunny real weather.',
            kanji: ['天', '気', '予', '報', '雨', '実', '際', '晴'],
            concepts: [
              { label: 'weather forecast said rain', weight: 2.5, synonyms: ['forecast', 'report', 'rain', 'supposed to', 'heard', 'said'] },
              { label: 'but actually cleared up / sunny', weight: 2.5, synonyms: ['but', 'actually', 'in reality', 'sunny', 'clear', 'nice'] }
            ]
          },
          {
            jp: '有名なお寺のまわりは人がおおぜいいて、とてもにぎやかでした。',
            reading: 'ゆうめいなおてらのまわりはひとがおおぜいいて、とてもにぎやかでした。',
            en: 'Around the famous temple, there were many people and it was very lively.',
            grammarPoint: '〜て (Joining clauses smoothly)',
            grammarExplanation: 'Connects two descriptive states: many people being there and the lively atmosphere.',
            explanation: 'Describes the atmosphere around the famous temple.',
            kanji: ['有', '名', '寺', '人', '大', '勢'],
            concepts: [
              { label: 'around famous temple', weight: 2.5, synonyms: ['famous', 'temple', 'around'] },
              { label: 'many people & lively', weight: 2.5, synonyms: ['many', 'lot', 'people', 'crowd', 'lively', 'busy'] }
            ]
          }
        ],
        [
          {
            jp: '古い建物を見たり、おいしいお茶を飲んだりして、楽しい時間を過ごしました。',
            reading: 'ふるいたてものをみたり、おいしいおちゃをのんだりして、たのしいじかんをすごしました。',
            en: 'Doing things like seeing old buildings and drinking delicious tea, I spent an enjoyable time.',
            grammarPoint: '〜たり〜たりする (Listing representative activities)',
            grammarExplanation: 'Verb ta-form + り lists sample actions among others ("doing things like A and B").',
            explanation: 'Lists activities enjoyed during the trip using the「〜たり〜たりして」structure.',
            kanji: ['古', '建', '物', '見', '茶', '飲', '楽', '時', '間', '過'],
            concepts: [
              { label: 'seeing old buildings', weight: 2, synonyms: ['old', 'building', 'see', 'saw', 'look'] },
              { label: 'drinking delicious tea', weight: 2, synonyms: ['delicious', 'good', 'tea', 'drink', 'drank'] },
              { label: 'spent enjoyable time', weight: 2, synonyms: ['fun', 'enjoyable', 'good', 'time', 'spent'] }
            ]
          },
          {
            jp: '写真をたくさんとってから、おみやげに和菓子を買って帰りました。',
            reading: 'しゃしんをたくさんとってから、おみやげにわがしをかってかえりました。',
            en: 'After taking many photos, I bought Japanese sweets as souvenirs and went home.',
            grammarPoint: '〜てから (After doing A, do B)',
            grammarExplanation: 'Verb te-form + から establishes chronological sequence ("after taking photos...").',
            explanation: 'Shows the sequence of taking photos, buying souvenirs, and heading home.',
            kanji: ['写', '真', '和', '菓', '子', '買', '帰'],
            concepts: [
              { label: 'after taking many photos', weight: 2, synonyms: ['after', 'photo', 'picture', 'many', 'took'] },
              { label: 'bought sweets as souvenirs & went home', weight: 2.5, synonyms: ['souvenir', 'sweet', 'buy', 'bought', 'home', 'return'] }
            ]
          }
        ]
      ]
    },

    // Scenario 3: Part-Time Job & Service
    {
      id: 'parttime-job',
      topic: 'Part-Time Job & Experience',
      beats: [
        [
          {
            jp: '私は先月から駅の近くの本屋でアルバイトを始めました。',
            reading: 'わたしはせんげつからえきのちかくのほんやであるばいとをはじめました。',
            en: 'Since last month, I started a part-time job at a bookstore near the station.',
            grammarPoint: 'Time + から + Action (Starting point)',
            grammarExplanation: 'Particle「から」marks when an ongoing situation began ("since last month").',
            explanation: 'Introduces when and where the speaker started working part-time.',
            kanji: ['私', '先', '月', '駅', '近', '本', '屋', '始'],
            concepts: [
              { label: 'since last month', weight: 1.5, synonyms: ['last month', 'since'] },
              { label: 'bookstore near station', weight: 2, synonyms: ['bookstore', 'book store', 'bookshop', 'near', 'station'] },
              { label: 'started part-time job', weight: 2.5, synonyms: ['start', 'began', 'part time', 'job', 'work'] }
            ]
          },
          {
            jp: '週末だけ、大学の近くのレストランで働くことにしました。',
            reading: 'しゅうまつだけ、だいがくのちかくのれすとらんでたらくことにしました。',
            en: 'Only on weekends, I decided to work at a restaurant near my university.',
            grammarPoint: '〜だけ + 〜ことにする',
            grammarExplanation: '「だけ」limits scope ("only on weekends"), and「ことにしました」expresses a decision.',
            explanation: 'Describes deciding to take a weekend-only job near campus.',
            kanji: ['週', '末', '大', '学', '近', '働'],
            concepts: [
              { label: 'only on weekends', weight: 2, synonyms: ['weekend', 'only'] },
              { label: 'restaurant near university', weight: 2, synonyms: ['restaurant', 'near', 'university', 'college'] },
              { label: 'decided to work', weight: 2, synonyms: ['decide', 'work'] }
            ]
          }
        ],
        [
          {
            jp: '初めのころは仕事がたくさんあって、ときどき失敗してしまいました。',
            reading: 'はじめのころはしごとがたくさんあって、ときどきしっぱいしてしまいました。',
            en: 'At first there was a lot of work, and sometimes I ended up making mistakes.',
            grammarPoint: '〜てしまいました (Regret)',
            grammarExplanation: '「失敗してしまいました」expresses regret over making mistakes early on.',
            explanation: 'Contrasts the busy beginning with accidental mistakes.',
            kanji: ['初', '仕', '事', '失', '敗'],
            concepts: [
              { label: 'at first / in the beginning', weight: 1.5, synonyms: ['first', 'beginning', 'start'] },
              { label: 'a lot of work', weight: 1.5, synonyms: ['work', 'job', 'lot', 'much'] },
              { label: 'sometimes made mistakes (〜てしまった)', weight: 2.5, synonyms: ['sometimes', 'mistake', 'fail', 'error'] }
            ]
          },
          {
            jp: 'でも、店長がていねいに仕事のしかたを教えてくれました。',
            reading: 'でも、てんちょうがていねいにしごとのしかたをおしえてくれました。',
            en: 'However, the store manager kindly taught me how to do the job.',
            grammarPoint: '〜てくれる (Someone does a favor for me)',
            grammarExplanation: 'Te-form + くれる shows gratitude that another person performed an action for the speaker.',
            explanation: '「〜のしかた」means "how to do ~", and「教えてくれました」expresses gratitude toward the manager.',
            kanji: ['店', '長', '仕', '事', '教'],
            concepts: [
              { label: 'store manager', weight: 2, synonyms: ['manager', 'boss', 'owner'] },
              { label: 'politely/kindly taught how to work', weight: 3, synonyms: ['kindly', 'politely', 'carefully', 'teach', 'taught', 'show', 'how to', 'work', 'job'] }
            ]
          }
        ],
        [
          {
            jp: '今では仕事に慣れて、お客さんと話すのが楽しくなりました。',
            reading: 'いまではしごとになれて、おきゃくさんとはなすのがたのしくなりました。',
            en: 'Nowadays I have gotten used to the work, and talking with customers has become fun.',
            grammarPoint: 'Adjective く + なる (Change in state)',
            grammarExplanation: 'Replace「い」with「く」+ なる ("has become fun").',
            explanation: 'Shows positive progression: getting used to the job and enjoying customer interaction.',
            kanji: ['今', '仕', '事', '慣', '客', '話', '楽'],
            concepts: [
              { label: 'nowadays / now', weight: 1, synonyms: ['now', 'nowadays', 'these days'] },
              { label: 'gotten used to work', weight: 2, synonyms: ['used to', 'accustomed', 'work', 'job'] },
              { label: 'talking with customers became fun', weight: 3, synonyms: ['talk', 'speak', 'customer', 'guest', 'fun', 'enjoyable', 'became'] }
            ]
          },
          {
            jp: 'アルバイトをして、働くことの大変さを知ることができました。',
            reading: 'あるばいとをして、はたらくことのたいへんさをしることができました。',
            en: 'By doing a part-time job, I was able to learn how hard working is.',
            grammarPoint: 'い/な-adj stem + さ (Abstract noun) + ことができた',
            grammarExplanation: 'Changing「大変」into「大変さ」creates the noun "the difficulty of ~".',
            explanation: 'Reflects on what the part-time job taught the speaker about working.',
            kanji: ['働', '大', '変', '知'],
            concepts: [
              { label: 'doing part-time job', weight: 2, synonyms: ['part time', 'job', 'working'] },
              { label: 'was able to learn/know how hard work is', weight: 3, synonyms: ['learn', 'know', 'understand', 'hard', 'difficulty', 'tough', 'able to'] }
            ]
          }
        ]
      ]
    },

    // Scenario 4: Health, Clinic & Advice
    {
      id: 'health-clinic',
      topic: 'Health & Medical Advice',
      beats: [
        [
          {
            jp: 'きのうの夜から頭がいたくて、少し熱もあるようです。',
            reading: 'きのうのよるからあたまがいたくて、すこしねつもあるようです。',
            en: 'Since last night my head has hurt, and it seems I also have a slight fever.',
            grammarPoint: '〜ようです (Sensory deduction)',
            grammarExplanation: '「〜ようです」expresses an impression based on how the speaker feels.',
            explanation: 'Describes symptoms starting last night: headache and a suspected mild fever.',
            kanji: ['夜', '頭', '少', '熱'],
            concepts: [
              { label: 'since last night', weight: 1.5, synonyms: ['last night', 'yesterday night', 'since'] },
              { label: 'head hurts / headache', weight: 2, synonyms: ['headache', 'head', 'hurt', 'ache', 'pain'] },
              { label: 'seems to have slight fever', weight: 2.5, synonyms: ['seem', 'appear', 'feel', 'fever', 'temperature', 'little', 'slight'] }
            ]
          }
        ],
        [
          {
            jp: 'だから、今日は学校を休んで、近くの病院へ行ってみることにしました。',
            reading: 'だから、きょうはがっこうをやすんで、ちかくのびょういんへいってみることにしました。',
            en: 'Therefore, I decided to take the day off from school today and go check out the nearby hospital.',
            grammarPoint: '〜てみる + 〜ことにする',
            grammarExplanation: '「休んで」chains actions;「行ってみることにしました」means "decided to go see (a doctor)".',
            explanation: 'States the decision to skip school and visit a local clinic.',
            kanji: ['今', '日', '学', '校', '休', '近', '病', '院', '行'],
            concepts: [
              { label: 'take day off school today', weight: 2, synonyms: ['today', 'school', 'absent', 'day off', 'skip', 'rest'] },
              { label: 'decided to go to nearby hospital/clinic', weight: 2.5, synonyms: ['hospital', 'clinic', 'doctor', 'nearby', 'near', 'decide', 'go'] }
            ]
          }
        ],
        [
          {
            jp: 'お医者さんに「薬を飲んだあとで、ゆっくり休んでください」と言われました。',
            reading: 'おいしゃさんに「くすりをのんだあとで、ゆっくりやすんでください」といわれました。',
            en: 'I was told by the doctor, "After taking your medicine, please rest well."',
            grammarPoint: 'Passive「言われました」 + 〜たあとで',
            grammarExplanation: '「先生に〜と言われました」is passive voice ("was told by the doctor");「〜たあとで」means "after doing ~".',
            explanation: 'Uses passive reporting to quote the doctor\'s recovery instructions.',
            kanji: ['医', '者', '薬', '飲', '休', '言'],
            concepts: [
              { label: 'told by the doctor', weight: 2.5, synonyms: ['doctor', 'told', 'said'] },
              { label: 'after taking medicine', weight: 2, synonyms: ['after', 'medicine', 'pill', 'take'] },
              { label: 'please rest well', weight: 2, synonyms: ['rest', 'relax', 'sleep', 'please'] }
            ]
          }
        ],
        [
          {
            jp: '無理をしないで早くねれば、明日には元気になるはずです。',
            reading: 'むりをしないではやくねれば、あしたにはげんきになるはずです。',
            en: 'If I go to bed early without overdoing it, I should feel better by tomorrow.',
            grammarPoint: '〜ないで + 〜ば + 〜はずです',
            grammarExplanation: '「無理をしないで」= without pushing oneself;「ねれば」= if I sleep;「はずです」= expected outcome.',
            explanation: 'Concludes with confidence that resting will restore health by tomorrow.',
            kanji: ['無', '理', '早', '明', '日', '元', '気'],
            concepts: [
              { label: 'without overdoing it / pushing too hard', weight: 2, synonyms: ['without', 'overdo', 'push', 'strain'] },
              { label: 'if sleep early', weight: 2, synonyms: ['if', 'early', 'sleep', 'bed'] },
              { label: 'should recover / feel better by tomorrow', weight: 2.5, synonyms: ['tomorrow', 'better', 'well', 'fine', 'healthy', 'should', 'expect'] }
            ]
          }
        ]
      ]
    },

    // Scenario 5: Cooking & Preparing for Guests
    {
      id: 'cooking-guests',
      topic: 'Cooking & Hosting',
      beats: [
        [
          {
            jp: '今日の夕方、日本人の友達が私の家に遊びに来る予定です。',
            reading: 'きょうのゆうがた、にほんじんのともだちがわたしのいえにあそびにくるよていです。',
            en: 'This evening, my Japanese friend is scheduled to come visit my house.',
            grammarPoint: 'Dictionary form + 予定です (Scheduled plan)',
            grammarExplanation: '「〜予定です」expresses a fixed schedule or plan ("is scheduled / expected to").',
            explanation: 'Introduces the visitor and scheduled arrival time.',
            kanji: ['今', '日', '夕', '方', '日', '本', '人', '友', '達', '私', '家', '遊', '来', '予', '定'],
            concepts: [
              { label: 'this evening / today evening', weight: 1.5, synonyms: ['today', 'evening'] },
              { label: 'Japanese friend', weight: 2, synonyms: ['japanese', 'friend'] },
              { label: 'planned/scheduled to visit home', weight: 2.5, synonyms: ['plan', 'schedule', 'visit', 'come', 'house', 'home'] }
            ]
          }
        ],
        [
          {
            jp: '駅前のスーパーで新鮮な野菜と魚を買っておきました。',
            reading: 'えきまえのすーぱーでしんせんなやさいとさかなをかっておきました。',
            en: 'I bought fresh vegetables and fish in advance at the supermarket in front of the station.',
            grammarPoint: '〜ておきました (Bought in advance)',
            grammarExplanation: 'Te-form + おきました marks preparatory shopping done ahead of the guest\'s arrival.',
            explanation: 'Describes preparing ingredients beforehand.',
            kanji: ['駅', '前', '新', '鮮', '野', '菜', '魚', '買'],
            concepts: [
              { label: 'supermarket in front of station', weight: 2, synonyms: ['supermarket', 'grocery', 'station', 'front'] },
              { label: 'fresh vegetables and fish', weight: 2, synonyms: ['fresh', 'vegetable', 'fish'] },
              { label: 'bought in advance', weight: 2.5, synonyms: ['bought', 'buy', 'in advance', 'ahead', 'beforehand'] }
            ]
          }
        ],
        [
          {
            jp: '母に教えてもらった作り方で、おいしいカレーを作ってみたいと思います。',
            reading: 'ははにおしえてもらったつくりかたで、おいしいかれーをつくってみたいとおもいます。',
            en: 'I think I will try making delicious curry using the recipe my mother taught me.',
            grammarPoint: '〜てもらった + 〜てみたい + 〜と思う',
            grammarExplanation: 'Noun-modifying clause「母に教えてもらった」("taught by my mother") +「作ってみたい」("want to try making").',
            explanation: 'Combines receiving a recipe from one\'s mother with intending to try cooking it.',
            kanji: ['母', '教', '作', '方', '作', '思'],
            concepts: [
              { label: 'recipe/method taught by mother', weight: 2.5, synonyms: ['mother', 'mom', 'taught', 'recipe', 'way', 'how to'] },
              { label: 'try making delicious curry', weight: 2.5, synonyms: ['delicious', 'tasty', 'good', 'curry', 'try', 'make', 'cook'] }
            ]
          }
        ],
        [
          {
            jp: '辛すぎると食べられないかもしれないので、少し甘く作ります。',
            reading: 'からすぎるとたべられないかもしれないので、すこしあまくつくります。',
            en: 'Because they might not be able to eat it if it is too spicy, I will make it a little sweet.',
            grammarPoint: '〜すぎる + 〜かもしれない (Too much / might)',
            grammarExplanation: '「辛すぎる」means "too spicy", and「〜かもしれない」means "might / maybe".',
            explanation: 'Adjusts the seasoning because of concern that too much spice might be inedible.',
            kanji: ['辛', '食', '少', '甘', '作'],
            concepts: [
              { label: 'if too spicy', weight: 2, synonyms: ['too spicy', 'spicy', 'hot'] },
              { label: 'might not be able to eat', weight: 2.5, synonyms: ['might', 'maybe', 'not', 'able to', 'can', 'eat'] },
              { label: 'make it a little sweet/mild', weight: 2, synonyms: ['little', 'sweet', 'mild', 'make'] }
            ]
          }
        ]
      ]
    }
  ];

  // Track recent IDs to prevent consecutive duplicates
  const recentPromptIds = [];

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /**
   * Look up detailed metadata for kanji characters from window.JLPT_DATA
   */
  function enrichKanjiMetadata(kanjiChars) {
    const uniqueChars = [...new Set(kanjiChars || [])];
    const results = [];
    const datasetKanji = [];

    if (window.JLPT_DATA && window.JLPT_DATA.sets) {
      ['A', 'B', 'C'].forEach(s => {
        const list = window.JLPT_DATA.sets[s]?.kanji || [];
        list.forEach(k => datasetKanji.push(k));
      });
    }

    uniqueChars.forEach(ch => {
      const found = datasetKanji.find(k => k.character === ch);
      if (found) {
        results.push({
          id: found.id,
          character: found.character,
          onyomi: (found.onyomi || []).slice(0, 2).join(', '),
          kunyomi: (found.kunyomi || []).slice(0, 2).join(', '),
          meanings: (found.meanings || []).slice(0, 3).join(', '),
          set: found.set,
          obj: found
        });
      }
    });

    return results;
  }

  const TranslatorEngine = {
    /**
     * Generates either a single easy N4 sentence or a tougher 3-4 sentence passage
     * @param {'sentence'|'passage'} mode
     */
    generatePrompt(mode = 'sentence') {
      if (mode === 'passage') {
        const scenario = pickRandom(PASSAGE_SCENARIOS);
        const selectedSentences = scenario.beats.map(beatVariations => pickRandom(beatVariations));
        const jp = selectedSentences.map(s => s.jp).join('\n');
        const reading = selectedSentences.map(s => s.reading).join('\n');
        const allKanji = selectedSentences.flatMap(s => s.kanji || []);

        return {
          id: `PASSAGE-${scenario.id}-${Date.now()}`,
          mode: 'passage',
          topic: scenario.topic,
          jp,
          reading,
          sentences: selectedSentences.map((s, idx) => ({
            index: idx + 1,
            jp: s.jp,
            reading: s.reading,
            en: s.en,
            altEn: s.altEn || '',
            grammarPoint: s.grammarPoint,
            grammarExplanation: s.grammarExplanation,
            explanation: s.explanation,
            polarity: s.polarity || null,
            kanjiDetails: enrichKanjiMetadata(s.kanji),
            concepts: s.concepts || []
          })),
          kanjiDetails: enrichKanjiMetadata(allKanji)
        };
      }

      // Single sentence mode (Easy / Core N4)
      let blueprint = pickRandom(SENTENCE_BLUEPRINTS);
      if (recentPromptIds.length > 0 && SENTENCE_BLUEPRINTS.length > 1) {
        let safety = 0;
        while (recentPromptIds[recentPromptIds.length - 1] === blueprint.id && safety < 5) {
          blueprint = pickRandom(SENTENCE_BLUEPRINTS);
          safety++;
        }
      }
      recentPromptIds.push(blueprint.id);
      if (recentPromptIds.length > 4) recentPromptIds.shift();

      const generated = blueprint.generate(pickRandom);

      return {
        id: `SENTENCE-${blueprint.id}-${Date.now()}`,
        mode: 'sentence',
        topic: blueprint.category,
        jp: generated.jp,
        reading: generated.reading,
        sentences: [
          {
            index: 1,
            jp: generated.jp,
            reading: generated.reading,
            en: generated.en,
            altEn: generated.altEn || '',
            grammarPoint: generated.grammarPoint,
            grammarExplanation: generated.grammarExplanation,
            explanation: generated.explanation,
            polarity: generated.polarity || null,
            kanjiDetails: enrichKanjiMetadata(generated.kanji),
            concepts: generated.concepts || []
          }
        ],
        kanjiDetails: enrichKanjiMetadata(generated.kanji)
      };
    },

    /**
     * Checks if a concept's synonyms appear in the normalized user submission
     */
    matchConcept(concept, tokenData) {
      if (!concept || !Array.isArray(concept.synonyms)) return false;

      for (const syn of concept.synonyms) {
        const normSyn = normalizeEnglish(syn);
        if (!normSyn) continue;

        // 1. Multi-word phrase check on normalized string
        if (normSyn.includes(' ')) {
          if (tokenData.raw.includes(normSyn)) return true;
          // Also check stemmed tokens in sequence / presence of all content words
          const synWords = normSyn.split(' ').map(stemWord);
          if (synWords.every(sw => tokenData.stemmedSet.has(sw) || tokenData.wordSet.has(sw))) {
            return true;
          }
        } else {
          // 2. Single word exact or stemmed check
          const stemSyn = stemWord(normSyn);
          if (tokenData.wordSet.has(normSyn) || tokenData.stemmedSet.has(stemSyn)) {
            return true;
          }
        }
      }
      return false;
    },

    /**
     * Checks polarity guardrails (e.g. "don't have to" vs "must")
     */
    checkPolarityAlert(sentence, normText) {
      if (!sentence.polarity) return null;
      const hasNegation = /\b(not|no|never|neither|without)\b/.test(normText);

      if (sentence.polarity === 'no_obligation') {
        if (/\b(must|have to|need to|should)\b/.test(normText) && !hasNegation) {
          return 'Polarity check: 「〜なくてもいい」means "do NOT have to", not "must / have to".';
        }
      } else if (sentence.polarity === 'prohibition') {
        if (!hasNegation && !/\b(forbidden|prohibit|prohibited|ban|banned|avoid|stop|refrain)\b/.test(normText)) {
          return 'Polarity check: 「〜てはいけない」expresses prohibition ("must NOT / not allowed").';
        }
      } else if (sentence.polarity === 'obligation') {
        if (hasNegation && /\b(do not have to|not need to|not have to)\b/.test(normText)) {
          return 'Polarity check: 「〜なければならない」expresses obligation ("MUST / HAVE TO"), not lack of obligation.';
        }
      } else if (sentence.polarity === 'negative_result') {
        if (!hasNegation && !/\b(bad|poor|worse|low|disappointing)\b/.test(normText)) {
          return 'Polarity check: 「あまりよくなかった」is negative ("was NOT very good").';
        }
      }
      return null;
    },

    /**
     * Evaluates a user's English translation against a generated sentence or paragraph
     * Returns detailed accuracy metrics, sentence-by-sentence breakdown, grammar & kanji notes
     */
    evaluateTranslation(promptObj, userTranslation) {
      const trimmed = (userTranslation || '').trim();
      if (!trimmed) {
        return { error: 'Please type your English translation before submitting.' };
      }
      if (/[\u3040-\u30FF\u4E00-\u9FAF]/.test(trimmed) && !/[a-zA-Z]{3,}/.test(trimmed)) {
        return { error: 'Please type the translation in English rather than Japanese characters.' };
      }

      const normFull = normalizeEnglish(trimmed);
      const tokenData = buildTokenSet(normFull);

      if (tokenData.words.length < 2) {
        return { error: 'Your translation seems too short to evaluate. Try writing a full English sentence.' };
      }

      const sentenceResults = [];
      let totalScoreSum = 0;

      promptObj.sentences.forEach(sent => {
        const concepts = sent.concepts || [];
        let maxWeight = 0;
        let earnedWeight = 0;
        const matchedLabels = [];
        const missedLabels = [];

        concepts.forEach(c => {
          const w = c.weight || 1;
          maxWeight += w;
          if (this.matchConcept(c, tokenData)) {
            earnedWeight += w;
            matchedLabels.push(c.label);
          } else {
            missedLabels.push(c.label);
          }
        });

        let rawPct = maxWeight > 0 ? Math.round((earnedWeight / maxWeight) * 100) : 0;

        // Check polarity alert
        const polarityAlert = this.checkPolarityAlert(sent, normFull);
        if (polarityAlert) {
          rawPct = Math.max(0, rawPct - 25);
        }

        // Reference word overlap tie-breaker (for natural phrasing variation)
        const refNorm = normalizeEnglish(sent.en + ' ' + (sent.altEn || ''));
        const refWords = new Set(refNorm.split(' ').map(stemWord).filter(w => w.length > 2));
        let overlapCount = 0;
        refWords.forEach(rw => {
          if (tokenData.stemmedSet.has(rw)) overlapCount++;
        });
        const overlapPct = refWords.size > 0 ? Math.round((overlapCount / refWords.size) * 100) : 0;

        // Blend: 80% semantic concepts + 20% lexical overlap, capped cleanly
        let finalSentScore = Math.min(100, Math.round(rawPct * 0.85 + overlapPct * 0.15));
        if (rawPct === 100) finalSentScore = 100;
        if (rawPct >= 90 && !polarityAlert) finalSentScore = Math.max(finalSentScore, 92);

        let status = 'missed';
        if (finalSentScore >= 75) status = 'accurate';
        else if (finalSentScore >= 45) status = 'partial';

        totalScoreSum += finalSentScore;

        sentenceResults.push({
          index: sent.index,
          jp: sent.jp,
          reading: sent.reading,
          en: sent.en,
          altEn: sent.altEn,
          grammarPoint: sent.grammarPoint,
          grammarExplanation: sent.grammarExplanation,
          explanation: sent.explanation,
          kanjiDetails: sent.kanjiDetails || [],
          score: finalSentScore,
          status,
          matchedLabels,
          missedLabels,
          polarityAlert
        });
      });

      const overallScore = sentenceResults.length > 0
        ? Math.round(totalScoreSum / sentenceResults.length)
        : 0;

      let verdict = 'NEEDS REVIEW';
      let summaryNote = 'Review the sentence-by-sentence breakdown and N4 grammar patterns below.';
      if (overallScore >= 85) {
        verdict = 'EXCELLENT MASTERY';
        summaryNote = 'Your translation accurately captures the meaning, vocabulary, and N4 grammatical nuance.';
      } else if (overallScore >= 65) {
        verdict = 'GOOD COMPREHENSION';
        summaryNote = 'You captured the core message. Check the highlighted missed nuances below to sharpen exam precision.';
      } else if (overallScore >= 40) {
        verdict = 'PARTIAL UNDERSTANDING';
        summaryNote = 'Several key words or grammar structures were missed or shifted. Study the grammar notes and kanji chips below.';
      }

      return {
        userTranslation: trimmed,
        overallScore,
        verdict,
        summaryNote,
        sentenceResults
      };
    }
  };

  window.JLPT_TRANSLATOR = TranslatorEngine;

})();
