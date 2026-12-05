/**
 * ============================================================================
 * LASTRESORT — RE-ARCHITECTED EDITORIAL STUDY & QUIZ ENGINE
 * Japanese Minimalist Aesthetic • Zero Emojis • 60fps Liquid Motion
 * JLPT N4 Exam Date: December 6, 2026
 * ============================================================================
 */

(function () {
  'use strict';

  // --- Constants & Persistence Keys ---
  const STORAGE_KEY = 'jlpt_n4_srs_state_v2';
  const SETTINGS_KEY = 'jlpt_n4_settings_v1';
  const EXAM_DATE_STR = '2026-12-06';

  // --- Global Application State ---
  const state = {
    // Current Active View: 'home' | 'quiz' | 'library'
    currentView: 'home',

    // Themes: 'light' | 'dark'
    theme: 'light',
    audioSpeed: 0.95,
    interventionThreshold: 2, // Miss threshold to trigger physical writing intervention

    // Raw and Indexed Dataset
    rawDataset: null,
    kanjiList: [],
    vocabList: [],
    kanjiMap: new Map(),
    vocabMap: new Map(),
    kanjiToVocab: new Map(),
    vocabToKanji: new Map(),

    // Persistent Spaced-Repetition & Error-Frequency Metrics
    srsState: {},

    // Quiz Engine State
    quiz: {
      activeModes: ['readings', 'meanings', 'fillblank', 'sentence'],
      activeSet: 'ALL', // 'ALL' | 'A' | 'B' | 'C'
      practiceScope: 'all', // 'all' (Standard) | 'weak' (Weakness Sanctuary)
      currentQuestion: null,
      hasAnswered: false,
      selectedChoiceIndex: -1,
      streak: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      recentQuestionIds: [] // prevent immediate repeats
    },

    // Library View State
    library: {
      type: 'kanji', // 'kanji' | 'vocab'
      setFilter: 'ALL',
      statusFilter: 'ALL',
      searchQuery: ''
    },

    // Past-Paper Practice State (2010–2021)
    pyq: {
      activeSection: 'kanji', // 'kanji' | 'grammar' | 'reading'
      selectedPaper: 'ALL',
      kanjiSubType: 'ALL', // 'ALL' | 'kanji_reading' | 'orthography'
      grammarSubType: 'ALL', // 'ALL' | 'sentence_grammar' | 'composition_scramble'
      readingSubType: 'ALL', // 'ALL' | 'short_passage' | 'medium_passage' | 'cloze_passage' | 'info_retrieval'
      furiganaVisible: true,
      allKanjiItems: [],
      allGrammarItems: [],
      allReadingItems: [],
      filteredKanji: [],
      filteredGrammar: [],
      filteredReading: [],
      kanjiIndex: 0,
      grammarIndex: 0,
      readingIndex: 0,
      kanjiAnswered: false,
      kanjiSelectedChoice: -1,
      grammarAnswered: false,
      grammarSelectedChoice: -1,
      starSlots: [null, null, null, null],
      starUsedOptions: [false, false, false, false],
      starSubmitted: false,
      starCorrect: false,
      readingAnswers: {},
      activeToken: null
    },

    // Translation Studio State
    translate: {
      mode: 'sentence', // 'sentence' | 'passage'
      furiganaVisible: true,
      currentPrompt: null,
      evaluatedCount: 0,
      scoreHistory: []
    }
  };

  // ==========================================================================
  // UTILITY HELPERS
  // ==========================================================================

  function getTodayString() {
    const now = new Date();
    return now.toISOString().split('T')[0];
  }

  function addDays(dateStr, days) {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function showToast(message) {
    const host = document.getElementById('minimal-toast-host');
    if (!host) return;
    const toast = document.createElement('div');
    toast.className = 'minimal-toast';
    toast.textContent = message;
    host.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2400);
  }

  // ==========================================================================
  // LOCALSTORAGE PERSISTENCE (SM-2 & ERROR FREQUENCY)
  // ==========================================================================

  function loadSRSState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        state.srsState = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to parse saved SRS state:', e);
      state.srsState = {};
    }

    const today = getTodayString();

    // Ensure backwards compatibility and default fields
    state.kanjiList.forEach(k => {
      if (!state.srsState[k.id]) {
        state.srsState[k.id] = {
          reps: k.srs?.reps || 0,
          intervalDays: k.srs?.intervalDays || 0,
          easeFactor: k.srs?.easeFactor || 2.5,
          dueDate: k.srs?.dueDate || today,
          lapses: k.srs?.lapses || 0,
          status: k.srs?.status || 'new',
          lastReviewed: null,
          attempts: 0,
          wrongCount: 0,
          streak: 0,
          consecutiveMisses: 0,
          lastMissedTimestamp: 0
        };
      } else {
        const item = state.srsState[k.id];
        if (item.attempts === undefined) item.attempts = (item.reps || 0) + (item.lapses || 0);
        if (item.wrongCount === undefined) item.wrongCount = item.lapses || 0;
        if (item.streak === undefined) item.streak = item.reps || 0;
        if (item.consecutiveMisses === undefined) item.consecutiveMisses = 0;
        if (item.lastMissedTimestamp === undefined) item.lastMissedTimestamp = 0;
      }
    });

    state.vocabList.forEach(v => {
      if (!state.srsState[v.id]) {
        state.srsState[v.id] = {
          reps: v.srs?.reps || 0,
          intervalDays: v.srs?.intervalDays || 0,
          easeFactor: v.srs?.easeFactor || 2.5,
          dueDate: v.srs?.dueDate || today,
          lapses: v.srs?.lapses || 0,
          status: v.srs?.status || 'new',
          lastReviewed: null,
          attempts: 0,
          wrongCount: 0,
          streak: 0,
          consecutiveMisses: 0,
          lastMissedTimestamp: 0
        };
      } else {
        const item = state.srsState[v.id];
        if (item.attempts === undefined) item.attempts = (item.reps || 0) + (item.lapses || 0);
        if (item.wrongCount === undefined) item.wrongCount = item.lapses || 0;
        if (item.streak === undefined) item.streak = item.reps || 0;
        if (item.consecutiveMisses === undefined) item.consecutiveMisses = 0;
        if (item.lastMissedTimestamp === undefined) item.lastMissedTimestamp = 0;
      }
    });

    saveSRSState();
    updateMasteryMetrics();
  }

  function saveSRSState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.srsState));
    } catch (e) {
      console.error('Failed to save SRS state:', e);
    }
  }

  function getItemSRS(id) {
    return state.srsState[id] || {
      reps: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      dueDate: getTodayString(),
      lapses: 0,
      status: 'new',
      lastReviewed: null,
      attempts: 0,
      wrongCount: 0,
      streak: 0,
      consecutiveMisses: 0,
      lastMissedTimestamp: 0
    };
  }

  function getWeakItemsCount() {
    let count = 0;
    state.kanjiList.forEach(k => {
      const s = getItemSRS(k.id);
      if ((s.wrongCount || 0) >= 2 || (s.consecutiveMisses || 0) >= 1 || (s.lapses || 0) >= 1) count++;
    });
    state.vocabList.forEach(v => {
      const s = getItemSRS(v.id);
      if ((s.wrongCount || 0) >= 2 || (s.consecutiveMisses || 0) >= 1 || (s.lapses || 0) >= 1) count++;
    });
    return count;
  }

  function updateQuizScopeCounts() {
    const allEl = document.getElementById('quiz-count-all');
    const weakEl = document.getElementById('quiz-count-weak');
    const totalAll = state.kanjiList.length;
    const weakCount = getWeakItemsCount();
    if (allEl) allEl.textContent = totalAll;
    if (weakEl) weakEl.textContent = weakCount;
  }

  function updateItemSRSOnResult(id, isCorrect) {
    const srs = getItemSRS(id);
    const today = getTodayString();
    srs.attempts = (srs.attempts || 0) + 1;
    srs.lastReviewed = today;

    if (isCorrect) {
      srs.streak = (srs.streak || 0) + 1;
      srs.consecutiveMisses = 0;
      srs.reps = (srs.reps || 0) + 1;
      srs.easeFactor = Math.min(3.0, (srs.easeFactor || 2.5) + 0.1);

      if (srs.reps === 1) {
        srs.intervalDays = 1;
      } else if (srs.reps === 2) {
        srs.intervalDays = 5;
      } else {
        srs.intervalDays = Math.max(1, Math.round((srs.intervalDays || 1) * srs.easeFactor));
      }

      srs.status = srs.reps >= 3 ? 'mastered' : 'review';
    } else {
      srs.streak = 0;
      srs.wrongCount = (srs.wrongCount || 0) + 1;
      srs.consecutiveMisses = (srs.consecutiveMisses || 0) + 1;
      srs.lapses = (srs.lapses || 0) + 1;
      srs.lastMissedTimestamp = Date.now();
      srs.reps = 0;
      srs.intervalDays = 1;
      srs.easeFactor = Math.max(1.3, (srs.easeFactor || 2.5) - 0.2);
      srs.status = 'learning';
    }

    srs.dueDate = addDays(today, srs.intervalDays || 1);
    state.srsState[id] = srs;
    saveSRSState();
    updateMasteryMetrics();
    updateQuizScopeCounts();
  }

  function loadSettings() {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.theme) state.theme = parsed.theme;
        if (parsed.audioSpeed) state.audioSpeed = parsed.audioSpeed;
        if (parsed.interventionThreshold) state.interventionThreshold = parsed.interventionThreshold;
        if (parsed.practiceScope) state.quiz.practiceScope = parsed.practiceScope;
        if (parsed.activeModes && Array.isArray(parsed.activeModes)) {
          state.quiz.activeModes = parsed.activeModes;
        }
        if (parsed.activeSet) state.quiz.activeSet = parsed.activeSet;
      }
    } catch (e) {
      console.warn('Could not read settings:', e);
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        theme: state.theme,
        audioSpeed: state.audioSpeed,
        interventionThreshold: state.interventionThreshold,
        practiceScope: state.quiz.practiceScope,
        activeModes: state.quiz.activeModes,
        activeSet: state.quiz.activeSet
      }));
    } catch (e) {
      console.error('Could not save settings:', e);
    }
  }

  // ==========================================================================
  // JAPANESE SPEECH SYNTHESIS ENGINE (ja-JP)
  // ==========================================================================

  function speakJapanese(text) {
    if (!text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      // Remove furigana separator hyphens or bullets if present
      const clean = text.replace(/[-・~〜]/g, '').trim();
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = 'ja-JP';
      utterance.rate = state.audioSpeed || 0.95;

      const voices = window.speechSynthesis.getVoices();
      const jaVoice = voices.find(v => v.lang.startsWith('ja') || v.lang.includes('JP'));
      if (jaVoice) utterance.voice = jaVoice;

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis error:', err);
    }
  }

  // Ensure voices are loaded asynchronously
  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }

  // ==========================================================================
  // COUNTDOWN & MASTERY METRICS
  // ==========================================================================

  function updateCountdown() {
    const target = new Date(EXAM_DATE_STR + 'T00:00:00');
    const now = new Date();
    const diffTime = target - now;
    const diffDays = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    const el = document.getElementById('countdown-days-val');
    if (el) el.textContent = diffDays;
  }

  function updateMasteryMetrics() {
    const totalEntries = state.kanjiList.length + state.vocabList.length;
    if (totalEntries === 0) return;

    let masteredCount = 0;
    Object.values(state.srsState).forEach(s => {
      if (s.status === 'mastered' || ((s.reps || 0) >= 3 && (s.wrongCount || 0) === 0)) {
        masteredCount++;
      }
    });

    const pct = Math.round((masteredCount / totalEntries) * 100);
    const dockedVal = document.getElementById('docked-mastery-val');
    if (dockedVal) dockedVal.textContent = `${pct}%`;
  }

  // ==========================================================================
  // 60FPS CUSTOM ANIMATED CURSOR
  // ==========================================================================

  function initCustomCursor() {
    const follower = document.getElementById('custom-cursor-follower');
    if (!follower) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let followerX = mouseX;
    let followerY = mouseY;
    let isVisible = false;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isVisible) {
        isVisible = true;
        follower.style.opacity = '0.85';
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      isVisible = false;
      follower.style.opacity = '0';
    });

    // Micro-interaction hover morph on interactive elements
    const interactiveSelector = 'button, a, input, select, label, .kanji-tile-card, .custom-checkbox-label, .set-filter-btn, .nav-pill-btn';
    
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(interactiveSelector)) {
        document.body.classList.add('cursor-hover');
      }
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(interactiveSelector)) {
        document.body.classList.remove('cursor-hover');
      }
    }, { passive: true });

    function renderCursor() {
      // 60fps smooth RAF lerp
      followerX += (mouseX - followerX) * 0.2;
      followerY += (mouseY - followerY) * 0.2;

      follower.style.left = `${followerX}px`;
      follower.style.top = `${followerY}px`;

      requestAnimationFrame(renderCursor);
    }

    requestAnimationFrame(renderCursor);
  }

  // ==========================================================================
  // 60FPS INTERACTIVE LIQUID CANVAS (HOME BACKDROP)
  // ==========================================================================

  function initLiquidCanvas() {
    const canvas = document.getElementById('liquid-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = window.devicePixelRatio || 1;

    function resize() {
      const parent = canvas.parentElement;
      width = (parent && parent.clientWidth) || window.innerWidth || 800;
      height = (parent && parent.clientHeight) || window.innerHeight || 600;
      dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Interactive metaballs and ripples
    const metaballs = [
      { x: width * 0.25, y: height * 0.35, vx: 0.35, vy: 0.25, r: 160, baseR: 160 },
      { x: width * 0.75, y: height * 0.45, vx: -0.28, vy: 0.32, r: 210, baseR: 210 },
      { x: width * 0.5, y: height * 0.7, vx: 0.2, vy: -0.25, r: 180, baseR: 180 },
      { x: width * 0.85, y: height * 0.8, vx: -0.25, vy: -0.2, r: 140, baseR: 140 }
    ];

    let mouse = { x: width / 2, y: height / 2, vx: 0, vy: 0, lastX: width / 2, lastY: height / 2 };

    window.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;
      mouse.vx = currentX - mouse.lastX;
      mouse.vy = currentY - mouse.lastY;
      mouse.x = currentX;
      mouse.y = currentY;
      mouse.lastX = currentX;
      mouse.lastY = currentY;

      // Gentle interactive displacement
      metaballs.forEach(mb => {
        const dx = mb.x - mouse.x;
        const dy = mb.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < mb.r + 80 && dist > 0) {
          const force = (1 - dist / (mb.r + 80)) * 1.5;
          mb.vx += (dx / dist) * force;
          mb.vy += (dy / dist) * force;
        }
      });
    }, { passive: true });

    function animate() {
      // Only animate if Home view is active and visible
      if (state.currentView === 'home') {
        ctx.clearRect(0, 0, width, height);

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const colorGradStart = isDark ? 'rgba(232, 168, 184, 0.12)' : 'rgba(247, 214, 224, 0.45)';
        const colorGradEnd = isDark ? 'rgba(26, 24, 27, 0)' : 'rgba(250, 246, 245, 0)';

        metaballs.forEach(mb => {
          mb.x += mb.vx;
          mb.y += mb.vy;

          // Dampen velocity smoothly
          mb.vx *= 0.985;
          mb.vy *= 0.985;

          // Wall containment
          if (mb.x < -mb.r) mb.x = width + mb.r;
          if (mb.x > width + mb.r) mb.x = -mb.r;
          if (mb.y < -mb.r) mb.y = height + mb.r;
          if (mb.y > height + mb.r) mb.y = -mb.r;

          // Render soft fluid gradient orb
          const grad = ctx.createRadialGradient(mb.x, mb.y, 0, mb.x, mb.y, mb.r);
          grad.addColorStop(0, colorGradStart);
          grad.addColorStop(1, colorGradEnd);

          ctx.beginPath();
          ctx.arc(mb.x, mb.y, mb.r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
        });
      }

      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }

  // ==========================================================================
  // SCROLL-DRIVEN POLARITY TRANSITION (HOME PAGE)
  // ==========================================================================

  function initScrollPolarity() {
    const anchor = document.getElementById('polarity-scroll-anchor');
    if (!anchor) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        // If the dark affirmation section is in view, transition to dark theme
        if (state.currentView === 'home') {
          if (entry.isIntersecting && entry.intersectionRatio > 0.15) {
            document.documentElement.setAttribute('data-theme', 'dark');
          } else {
            // Restore chosen theme when at the top hero
            document.documentElement.setAttribute('data-theme', state.theme);
          }
        }
      });
    }, {
      threshold: [0.1, 0.25, 0.5]
    });

    observer.observe(anchor);
  }

  // ==========================================================================
  // ADAPTIVE WEIGHTED SELECTION ALGORITHM
  // ==========================================================================

  function getEligibleItems() {
    let kanjis = state.kanjiList;
    let vocabs = state.vocabList;

    if (state.quiz.practiceScope === 'weak') {
      // Weakness Sanctuary: Only items with 2+ misses or active lapses
      kanjis = kanjis.filter(k => {
        const s = getItemSRS(k.id);
        return (s.wrongCount || 0) >= 2 || (s.consecutiveMisses || 0) >= 1 || (s.lapses || 0) >= 1;
      });
      vocabs = vocabs.filter(v => {
        const s = getItemSRS(v.id);
        return (s.wrongCount || 0) >= 2 || (s.consecutiveMisses || 0) >= 1 || (s.lapses || 0) >= 1;
      });
    } else if (state.quiz.activeSet !== 'ALL') {
      kanjis = kanjis.filter(k => k.set === state.quiz.activeSet);
      vocabs = vocabs.filter(v => v.set === state.quiz.activeSet);
    }

    return { kanjis, vocabs };
  }

  /**
   * Calculates selection weight:
   * Boosts frequently missed items, recent lapses, and unreviewed items.
   */
  function calculateItemWeight(item) {
    const stats = getItemSRS(item.id);
    let weight = 1.0;

    // Error-frequency multiplier
    weight += (stats.wrongCount || 0) * 3.5;
    weight += (stats.lapses || 0) * 2.0;

    // Recency lapse boost (missed in last 30 minutes)
    if (stats.lastMissedTimestamp && (Date.now() - stats.lastMissedTimestamp) < 1800000) {
      weight += 4.5;
    }

    // High current streak reduces repeat frequency
    if (stats.streak > 0) {
      weight = Math.max(0.4, weight - (stats.streak * 0.9));
    }

    // New items have slightly higher baseline priority
    if (stats.status === 'new' && (stats.attempts || 0) === 0) {
      weight += 1.8;
    }

    // Avoid immediate back-to-back question repeats
    if (state.quiz.recentQuestionIds.includes(item.id)) {
      weight *= 0.1;
    }

    return Math.max(0.1, weight);
  }

  function pickWeightedItem(items) {
    if (!items || items.length === 0) return null;
    const weights = items.map(calculateItemWeight);
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let randomVal = Math.random() * totalWeight;

    for (let i = 0; i < items.length; i++) {
      randomVal -= weights[i];
      if (randomVal <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  // ==========================================================================
  // QUESTION GENERATORS
  // ==========================================================================

  function generateNextQuestion() {
    const { kanjis, vocabs } = getEligibleItems();
    const activeModes = state.quiz.activeModes;

    if (activeModes.length === 0 || kanjis.length === 0) {
      state.quiz.currentQuestion = null;
      renderQuizArena();
      return;
    }

    // Randomly select one of the actively checked question types
    const chosenMode = activeModes[Math.floor(Math.random() * activeModes.length)];

    let q = null;

    if (chosenMode === 'readings') {
      // Mode 1: On'yomi & Kun'yomi Readings
      const target = pickWeightedItem(kanjis);
      if (!target) return;

      const hasOn = Array.isArray(target.onyomi) && target.onyomi.length > 0;
      const hasKun = Array.isArray(target.kunyomi) && target.kunyomi.length > 0;
      const testOn = hasOn && (!hasKun || Math.random() > 0.5);

      const readingType = testOn ? "On'yomi (Katakana)" : "Kun'yomi (Hiragana)";
      const rawCorrect = testOn ? target.onyomi[0] : target.kunyomi[0];
      const correctAnswer = rawCorrect.replace(/[-]/g, '');

      // Distractors
      const distractorPool = kanjis
        .filter(k => k.id !== target.id)
        .flatMap(k => testOn ? (k.onyomi || []) : (k.kunyomi || []))
        .map(r => r.replace(/[-]/g, ''))
        .filter(r => Boolean(r) && r !== correctAnswer);

      const uniqueDistractors = Array.from(new Set(distractorPool));
      const chosenDistractors = shuffle(uniqueDistractors).slice(0, 3);
      const choices = shuffle([correctAnswer, ...chosenDistractors]);

      const srs = getItemSRS(target.id);
      const isWeak = (srs.wrongCount || 0) >= 2 && (srs.streak || 0) < 2;

      q = {
        type: 'readings',
        target,
        isWeak,
        wrongCount: srs.wrongCount || 0,
        badgeText: `READING RECOGNITION • ${readingType}`,
        promptMain: target.character,
        promptSub: `Identify the correct ${readingType} reading for this kanji`,
        correctAnswer,
        choices,
        onyomiList: target.onyomi || [],
        kunyomiList: target.kunyomi || [],
        meaningsText: (target.meanings || []).slice(0, 3).join(', '),
        speakAudioText: correctAnswer
      };

    } else if (chosenMode === 'meanings') {
      // Mode 2: English Meanings (Alternates Kanji -> Meaning and Meaning -> Kanji)
      const target = pickWeightedItem(kanjis);
      if (!target) return;

      const isReverse = Math.random() > 0.5;
      const correctMeaning = (target.meanings || [])[0] || 'Unknown';
      const srs = getItemSRS(target.id);
      const isWeak = (srs.wrongCount || 0) >= 2 && (srs.streak || 0) < 2;

      if (!isReverse) {
        // Kanji -> English Meaning
        const distractorPool = kanjis
          .filter(k => k.id !== target.id)
          .map(k => (k.meanings || [])[0])
          .filter(m => Boolean(m) && m !== correctMeaning);

        const uniqueDistractors = Array.from(new Set(distractorPool));
        const chosenDistractors = shuffle(uniqueDistractors).slice(0, 3);
        const choices = shuffle([correctMeaning, ...chosenDistractors]);

        q = {
          type: 'meanings',
          target,
          isWeak,
          wrongCount: srs.wrongCount || 0,
          badgeText: `MEANING RECALL • KANJI TO ENGLISH`,
          promptMain: target.character,
          promptSub: `Select the primary English meaning for this character`,
          correctAnswer: correctMeaning,
          choices,
          onyomiList: target.onyomi || [],
          kunyomiList: target.kunyomi || [],
          meaningsText: (target.meanings || []).join(', '),
          speakAudioText: target.character
        };
      } else {
        // Reverse Recall: English -> Kanji Character
        const correctKanji = target.character;
        const distractorPool = kanjis
          .filter(k => k.id !== target.id)
          .map(k => k.character)
          .filter(c => Boolean(c) && c !== correctKanji);

        const uniqueDistractors = Array.from(new Set(distractorPool));
        const chosenDistractors = shuffle(uniqueDistractors).slice(0, 3);
        const choices = shuffle([correctKanji, ...chosenDistractors]);

        q = {
          type: 'meanings',
          target,
          isWeak,
          wrongCount: srs.wrongCount || 0,
          badgeText: `REVERSE RECALL • ENGLISH TO KANJI`,
          promptMain: correctMeaning.toUpperCase(),
          promptSub: `Which JLPT N4 Kanji character represents this meaning?`,
          correctAnswer: correctKanji,
          choices,
          onyomiList: target.onyomi || [],
          kunyomiList: target.kunyomi || [],
          meaningsText: (target.meanings || []).join(', '),
          speakAudioText: target.character
        };
      }

    } else if (chosenMode === 'fillblank') {
      // Mode 3: Word Fill-in-the-Blank (Compound Word / Okurigana completion)
      const compoundCandidates = vocabs.filter(v => v.kanjiCharacters && v.kanjiCharacters.length >= 2);
      const targetVocab = compoundCandidates.length > 0 
        ? pickWeightedItem(compoundCandidates) 
        : pickWeightedItem(vocabs);

      if (!targetVocab) return;

      const kanjiChars = targetVocab.kanjiCharacters || [];
      const blankIndex = Math.floor(Math.random() * kanjiChars.length);
      const targetKanjiChar = kanjiChars[blankIndex] || targetVocab.word[0];

      // Form blanked compound
      const blankedWord = targetVocab.word.split('').map((char, i) => {
        return char === targetKanjiChar ? '＿＿' : char;
      }).join('');

      const distractorPool = kanjis
        .map(k => k.character)
        .filter(c => Boolean(c) && c !== targetKanjiChar);

      const uniqueDistractors = Array.from(new Set(distractorPool));
      const chosenDistractors = shuffle(uniqueDistractors).slice(0, 3);
      const choices = shuffle([targetKanjiChar, ...chosenDistractors]);

      const srs = getItemSRS(targetVocab.id);
      const isWeak = (srs.wrongCount || 0) >= 2 && (srs.streak || 0) < 2;

      // Find constituent kanji object if available
      const matchedKanji = state.kanjiList.find(k => k.character === targetKanjiChar);

      q = {
        type: 'fillblank',
        target: matchedKanji || { id: targetVocab.id, character: targetKanjiChar, onyomi: [], kunyomi: [] },
        vocabTarget: targetVocab,
        isWeak,
        wrongCount: srs.wrongCount || 0,
        badgeText: `COMPOUND COMPLETION • FILL-IN-THE-BLANK`,
        promptMain: blankedWord,
        promptSub: `Reading: ${targetVocab.reading} • Meaning: ${(targetVocab.meanings || []).join(', ')}`,
        correctAnswer: targetKanjiChar,
        choices,
        onyomiList: matchedKanji?.onyomi || [],
        kunyomiList: matchedKanji?.kunyomi || [],
        meaningsText: (targetVocab.meanings || []).join(', '),
        fullWord: targetVocab.word,
        speakAudioText: targetVocab.word
      };

    } else if (chosenMode === 'sentence') {
      // Mode 4: Sentence Contextual Questions
      const sentenceCandidates = vocabs.filter(v => v.example && v.example.japanese && v.example.japanese.includes(v.word));
      const targetVocab = sentenceCandidates.length > 0
        ? pickWeightedItem(sentenceCandidates)
        : pickWeightedItem(vocabs);

      if (!targetVocab) return;

      const rawSentence = targetVocab.example.japanese;
      const sentenceWithBlank = rawSentence.replace(targetVocab.word, '＿＿＿＿');

      const distractorPool = vocabs
        .filter(v => v.id !== targetVocab.id)
        .map(v => v.word)
        .filter(w => Boolean(w) && w !== targetVocab.word);

      const uniqueDistractors = Array.from(new Set(distractorPool));
      const chosenDistractors = shuffle(uniqueDistractors).slice(0, 3);
      const choices = shuffle([targetVocab.word, ...chosenDistractors]);

      const srs = getItemSRS(targetVocab.id);
      const isWeak = (srs.wrongCount || 0) >= 2 && (srs.streak || 0) < 2;

      q = {
        type: 'sentence',
        target: targetVocab,
        vocabTarget: targetVocab,
        isWeak,
        wrongCount: srs.wrongCount || 0,
        badgeText: `NATURAL CONTEXT • N4 SENTENCE COMPLETION`,
        promptSentence: sentenceWithBlank,
        promptSub: targetVocab.example.english,
        correctAnswer: targetVocab.word,
        choices,
        onyomiList: [],
        kunyomiList: [],
        meaningsText: `${targetVocab.reading} — ${(targetVocab.meanings || []).join(', ')}`,
        fullSentence: targetVocab.example.japanese,
        speakAudioText: targetVocab.example.japanese
      };
    }

    if (q) {
      state.quiz.currentQuestion = q;
      state.quiz.hasAnswered = false;
      state.quiz.selectedChoiceIndex = -1;

      // Track recent question IDs
      state.quiz.recentQuestionIds.push(q.target.id);
      if (state.quiz.recentQuestionIds.length > 8) {
        state.quiz.recentQuestionIds.shift();
      }

      renderQuizArena();
    }
  }

  // ==========================================================================
  // RENDER QUIZ ARENA & POST-ANSWER FEEDBACK BAR
  // ==========================================================================

  function renderQuizArena() {
    const root = document.getElementById('quiz-arena-root');
    if (!root) return;

    const q = state.quiz.currentQuestion;
    if (!q) {
      if (state.quiz.practiceScope === 'weak') {
        root.innerHTML = `
          <div style="text-align:center;padding:48px 20px;">
            <div style="font-family:var(--font-mono);font-size:0.75rem;letter-spacing:0.14em;color:var(--color-sakura-deep);margin-bottom:12px;text-transform:uppercase;">
              WEAKNESS SANCTUARY CLEARED
            </div>
            <h3 style="font-family:var(--font-display);font-size:clamp(1.8rem, 4.5vw, 2.6rem);text-transform:uppercase;margin-bottom:14px;">
              NO FORGOTTEN KANJIS IN YOUR QUEUE
            </h3>
            <p style="color:var(--text-secondary);font-size:0.92rem;max-width:540px;margin:0 auto 28px;line-height:1.6;">
              Impressive retention! You currently have zero frequently missed kanji. Any questions you answer incorrectly during standard practice will automatically gather here for focused repetition.
            </p>
            <button class="editorial-cta-btn" id="btn-return-all-practice" style="margin:0 auto;">
              <span>RETURN TO ALL PRACTICE</span>
            </button>
          </div>
        `;
        const returnBtn = document.getElementById('btn-return-all-practice');
        if (returnBtn) {
          returnBtn.addEventListener('click', () => {
            const allBtn = document.getElementById('btn-quiz-mode-all');
            if (allBtn) allBtn.click();
          });
        }
        return;
      }

      root.innerHTML = `
        <div style="text-align:center;padding:50px 20px;">
          <h3 style="font-family:var(--font-display);font-size:1.8rem;text-transform:uppercase;margin-bottom:12px;">NO QUESTION TYPES SELECTED</h3>
          <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:24px;">Please check at least one question type above to generate practice questions.</p>
          <button class="editorial-cta-btn" onclick="document.getElementById('mode-chk-readings').click()">ENABLE READINGS</button>
        </div>
      `;
      return;
    }

    const answered = state.quiz.hasAnswered;

    // Header Meta Bar with Adaptive Weakness Indicator
    const weakBadgeHtml = q.isWeak ? `
      <div class="focus-weak-tag">
        <svg viewBox="0 0 24 24" style="width:12px;height:12px;stroke:currentColor;stroke-width:2;fill:none;">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
        <span>FOCUS ITEM • MISSED ${q.wrongCount}X</span>
      </div>
    ` : '';

    // Prompt presentation based on question type
    let promptHtml = '';
    if (q.type === 'sentence') {
      promptHtml = `
        <div class="question-type-badge">${q.badgeText}</div>
        <div class="quiz-context-sentence">${q.promptSentence}</div>
        <div class="quiz-sub-prompt" style="font-style:italic;">"${q.promptSub}"</div>
      `;
    } else {
      promptHtml = `
        <div class="question-type-badge">${q.badgeText}</div>
        <div class="quiz-main-glyph">${q.promptMain}</div>
        <div class="quiz-sub-prompt">${q.promptSub}</div>
      `;
    }

    // Choices Buttons
    const choicesHtml = q.choices.map((choice, idx) => {
      let stateClass = '';
      let iconSvg = '';

      if (answered) {
        if (choice === q.correctAnswer) {
          stateClass = 'correct';
          iconSvg = `
            <svg class="choice-state-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
          `;
        } else if (idx === state.quiz.selectedChoiceIndex) {
          stateClass = 'wrong';
          iconSvg = `
            <svg class="choice-state-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          `;
        }
      }

      return `
        <button class="quiz-option-btn ${stateClass}" data-choice-index="${idx}" ${answered ? 'disabled' : ''}>
          <div style="display:flex;align-items:center;">
            <span class="choice-key-indicator">${idx + 1}</span>
            <span class="choice-text">${choice}</span>
          </div>
          ${iconSvg}
        </button>
      `;
    }).join('');

    // Post-Answer Interactive Feedback Bar (MANDATORY on BOTH correct & incorrect)
    let feedbackBarHtml = '';
    if (answered) {
      const isCorrect = q.choices[state.quiz.selectedChoiceIndex] === q.correctAnswer;
      const statusTitle = isCorrect ? 'CORRECT RECALL' : `INCORRECT — ANSWER: ${q.correctAnswer}`;
      const statusClass = isCorrect ? 'correct' : 'wrong';

      // Readings controls
      const onyomiFirst = (q.onyomiList && q.onyomiList.length > 0) ? q.onyomiList[0] : null;
      const kunyomiFirst = (q.kunyomiList && q.kunyomiList.length > 0) ? q.kunyomiList[0] : null;

      const audioBtnOn = onyomiFirst ? `
        <button class="btn-pronounce-audio" data-speak-reading="${onyomiFirst}" title="Listen to On'yomi">
          <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
          <span>HEAR ON'YOMI (${onyomiFirst})</span>
        </button>
      ` : '';

      const audioBtnKun = kunyomiFirst ? `
        <button class="btn-pronounce-audio" data-speak-reading="${kunyomiFirst}" title="Listen to Kun'yomi">
          <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
          <span>HEAR KUN'YOMI (${kunyomiFirst})</span>
        </button>
      ` : '';

      const audioBtnWordSentence = q.speakAudioText ? `
        <button class="btn-pronounce-audio" data-speak-reading="${q.speakAudioText}" title="Listen to Full Audio">
          <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
          <span>HEAR TARGET</span>
        </button>
      ` : '';

      feedbackBarHtml = `
        <div class="post-answer-feedback-bar">
          <div class="feedback-headline-row">
            <div class="feedback-status-badge ${statusClass}">
              <svg viewBox="0 0 24 24" style="width:16px;height:16px;stroke:currentColor;stroke-width:2;fill:none;">
                ${isCorrect 
                  ? '<path d="M20 6L9 17l-5-5"/>' 
                  : '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'}
              </svg>
              <span>${statusTitle}</span>
            </div>

            <button id="btn-quiz-advance" class="btn-next-question">
              <span>NEXT QUESTION</span>
              <svg viewBox="0 0 24 24" style="width:14px;height:14px;stroke:currentColor;stroke-width:2;fill:none;"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </div>

          <div class="audio-pronounce-controls">
            ${audioBtnOn}
            ${audioBtnKun}
            ${audioBtnWordSentence}
          </div>

          <div class="feedback-details-content" style="margin-top:16px;">
            <div class="target-head">
              ${q.target.character || q.target.word} 
              <span style="font-size:0.85rem;font-weight:400;color:var(--text-secondary);">— ${q.meaningsText || ''}</span>
            </div>
            ${(q.onyomiList.length > 0 || q.kunyomiList.length > 0) ? `
              <div class="readings-sub">
                On: ${q.onyomiList.join(', ') || '—'} | Kun: ${q.kunyomiList.join(', ') || '—'}
              </div>
            ` : ''}
            ${q.fullSentence ? `
              <div class="example-sub">
                Sentence: "${q.fullSentence}"
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="arena-meta-bar">
        <div class="arena-status-group">
          ${weakBadgeHtml}
          <div class="quiz-score-pill">
            SESSION: <strong>${state.quiz.totalCorrect}</strong> / <strong>${state.quiz.totalAnswered}</strong>
          </div>
        </div>
        <div class="quiz-streak-tag">
          <svg viewBox="0 0 24 24" style="width:14px;height:14px;stroke:currentColor;stroke-width:2;fill:none;">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          <span>STREAK ${state.quiz.streak}</span>
        </div>
      </div>

      <div class="quiz-prompt-zone">
        ${promptHtml}
      </div>

      <div class="quiz-choices-grid">
        ${choicesHtml}
      </div>

      ${feedbackBarHtml}
    `;

    // Attach choice listeners
    root.querySelectorAll('.quiz-option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-choice-index'), 10);
        handleQuizAnswer(idx);
      });
    });

    // Attach audio triggers
    root.querySelectorAll('[data-speak-reading]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const text = btn.getAttribute('data-speak-reading');
        speakJapanese(text);
      });
    });

    // Attach next button
    const nextBtn = document.getElementById('btn-quiz-advance');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        generateNextQuestion();
      });
    }
  }

  function handleQuizAnswer(choiceIndex) {
    const q = state.quiz.currentQuestion;
    if (!q || state.quiz.hasAnswered) return;

    state.quiz.hasAnswered = true;
    state.quiz.selectedChoiceIndex = choiceIndex;
    state.quiz.totalAnswered++;

    const chosen = q.choices[choiceIndex];
    const isCorrect = chosen === q.correctAnswer;

    if (isCorrect) {
      state.quiz.streak++;
      state.quiz.totalCorrect++;
      showToast(`Correct! Current streak: ${state.quiz.streak}`);
    } else {
      state.quiz.streak = 0;
      showToast(`Incorrect. Missed item flagged for high-frequency repetition.`);
    }

    // Update SRS state and error weighting
    updateItemSRSOnResult(q.target.id, isCorrect);

    // Speak audio pronunciation automatically
    if (q.speakAudioText) {
      speakJapanese(q.speakAudioText);
    }

    renderQuizArena();

    // Check if item hit the muscle memory intervention threshold
    if (!isCorrect) {
      const srs = getItemSRS(q.target.id);
      const threshold = state.interventionThreshold || 2;
      if ((srs.wrongCount || 0) >= threshold) {
        setTimeout(() => {
          openInterventionModal(q.target, srs.wrongCount);
        }, 650);
      }
    }
  }

  // ==========================================================================
  // VIEW 3: LIBRARY (COMPLETE ARCHIVE & SEARCH)
  // ==========================================================================

  function renderLibrary() {
    const grid = document.getElementById('library-tiles-grid');
    const countEl = document.getElementById('library-entry-count');
    if (!grid) return;

    const { type, setFilter, statusFilter, searchQuery } = state.library;
    const isKanji = type === 'kanji';
    const sourceList = isKanji ? state.kanjiList : state.vocabList;
    const q = searchQuery.trim().toLowerCase();

    const filtered = sourceList.filter(item => {
      // Set Filter
      if (setFilter !== 'ALL' && item.set !== setFilter) return false;

      // Status Filter
      if (statusFilter !== 'ALL') {
        const srs = getItemSRS(item.id);
        if (statusFilter === 'WEAK') {
          if ((srs.wrongCount || 0) < 2) return false;
        } else if (statusFilter === 'MASTERED') {
          if (srs.status !== 'mastered' && (srs.reps || 0) < 3) return false;
        } else if (statusFilter === 'LEARNING') {
          if (srs.status !== 'learning') return false;
        } else if (statusFilter === 'UNSEEN') {
          if ((srs.attempts || 0) > 0) return false;
        }
      }

      // Search Query
      if (q) {
        if (isKanji) {
          const matchChar = item.character && item.character.includes(q);
          const matchMean = (item.meanings || []).some(m => m.toLowerCase().includes(q));
          const matchOn = (item.onyomi || []).some(o => o.toLowerCase().includes(q));
          const matchKun = (item.kunyomi || []).some(k => k.toLowerCase().includes(q));
          return matchChar || matchMean || matchOn || matchKun;
        } else {
          const matchWord = item.word && item.word.includes(q);
          const matchReading = item.reading && item.reading.includes(q);
          const matchMean = (item.meanings || []).some(m => m.toLowerCase().includes(q));
          return matchWord || matchReading || matchMean;
        }
      }

      return true;
    });

    if (countEl) {
      const typeLabel = isKanji ? 'KANJI' : 'VOCABULARY';
      countEl.textContent = `SHOWING ${filtered.length} ${typeLabel}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:60px 20px;background:var(--surface-main);">
          <p style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-muted);letter-spacing:0.08em;">
            NO MATCHES FOUND FOR "${searchQuery.toUpperCase()}"
          </p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(item => {
      const srs = getItemSRS(item.id);
      const isWeak = (srs.wrongCount || 0) >= 2;
      const weakDot = isWeak ? '<span class="tile-weak-dot" title="Frequently Missed"></span>' : '<span></span>';

      if (isKanji) {
        const meaning = (item.meanings || [])[0] || '';
        const onFirst = (item.onyomi || [])[0] || (item.kunyomi || [])[0] || '';
        return `
          <div class="kanji-tile-card" data-item-id="${item.id}" data-item-type="kanji">
            <div class="tile-top-row">
              <span class="tile-set-badge">SET ${item.set}</span>
              ${weakDot}
            </div>
            <div class="tile-glyph">${item.character}</div>
            <div>
              <div class="tile-meaning">${meaning}</div>
              <div class="tile-reading">${onFirst}</div>
            </div>
          </div>
        `;
      } else {
        const meaning = (item.meanings || [])[0] || '';
        return `
          <div class="kanji-tile-card" data-item-id="${item.id}" data-item-type="vocab">
            <div class="tile-top-row">
              <span class="tile-set-badge">SET ${item.set}</span>
              ${weakDot}
            </div>
            <div class="tile-glyph" style="font-size:1.8rem;">${item.word}</div>
            <div>
              <div class="tile-meaning">${meaning}</div>
              <div class="tile-reading">${item.reading || ''}</div>
            </div>
          </div>
        `;
      }
    }).join('');

    // Attach tile inspection click
    grid.querySelectorAll('.kanji-tile-card').forEach(tile => {
      tile.addEventListener('click', () => {
        const id = tile.getAttribute('data-item-id');
        const type = tile.getAttribute('data-item-type');
        openInspectionModal(id, type);
      });
    });
  }

  // ==========================================================================
  // DETAIL INSPECTION DRAWER / MODAL
  // ==========================================================================

  function openInspectionModal(id, type) {
    const modal = document.getElementById('tile-inspection-modal');
    const container = document.getElementById('modal-inner-content');
    if (!modal || !container) return;

    const isKanji = type === 'kanji';
    const item = isKanji ? state.kanjiMap.get(id) : state.vocabMap.get(id);
    if (!item) return;

    const srs = getItemSRS(id);

    if (isKanji) {
      const matchedCompounds = state.kanjiToVocab.get(id) || [];
      const onyomiStr = (item.onyomi || []).join(', ') || '—';
      const kunyomiStr = (item.kunyomi || []).join(', ') || '—';
      const meaningsStr = (item.meanings || []).join(', ');

      container.innerHTML = `
        <div class="tile-top-row" style="margin-bottom:12px;">
          <span style="font-family:var(--font-mono);font-size:0.75rem;letter-spacing:0.12em;font-weight:700;">
            SET ${item.set} • ${item.jlptLevel || 'N4'}
          </span>
          <span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-muted);">
            ID: ${item.id}
          </span>
        </div>

        <div class="modal-glyph-large">${item.character}</div>

        <div class="modal-audio-row">
          ${item.onyomi && item.onyomi.length > 0 ? `
            <button class="btn-pronounce-audio" data-modal-speak="${item.onyomi[0]}">
              <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <span>ON'YOMI (${item.onyomi[0]})</span>
            </button>
          ` : ''}
          ${item.kunyomi && item.kunyomi.length > 0 ? `
            <button class="btn-pronounce-audio" data-modal-speak="${item.kunyomi[0]}">
              <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <span>KUN'YOMI (${item.kunyomi[0]})</span>
            </button>
          ` : ''}
          <button class="btn-pronounce-audio" data-modal-speak="${item.character}">
            <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            <span>CHARACTER</span>
          </button>
        </div>

        <div class="modal-info-grid">
          <div class="modal-info-block">
            <div class="label">ON'YOMI (CHINESE READING)</div>
            <div class="value">${onyomiStr}</div>
          </div>
          <div class="modal-info-block">
            <div class="label">KUN'YOMI (JAPANESE READING)</div>
            <div class="value">${kunyomiStr}</div>
          </div>
          <div class="modal-info-block" style="grid-column:1/-1;">
            <div class="label">ENGLISH MEANINGS</div>
            <div class="value">${meaningsStr}</div>
          </div>
        </div>

        ${matchedCompounds.length > 0 ? `
          <div style="margin-bottom:20px;">
            <div class="modal-info-block" style="margin-bottom:8px;">
              <div class="label">COMPOUND VOCABULARY</div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${matchedCompounds.slice(0, 6).map(v => `
                <div style="padding:6px 10px;background:var(--surface-alt);border:1px solid var(--hairline);border-radius:2px;font-size:0.8rem;">
                  <strong>${v.word}</strong> (${v.reading}) — ${(v.meanings || [])[0]}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="modal-stats-section">
          <div class="label" style="font-family:var(--font-mono);font-size:0.7rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--text-muted);margin-bottom:10px;">
            PERSONAL ADAPTIVE MASTERY METRICS
          </div>
          <div class="stats-grid-row">
            <div>
              <div class="stat-metric-val">${srs.attempts || 0}</div>
              <div class="stat-metric-name">ATTEMPTS</div>
            </div>
            <div>
              <div class="stat-metric-val" style="color:var(--color-sakura-deep);">${srs.wrongCount || 0}</div>
              <div class="stat-metric-name">MISSES</div>
            </div>
            <div>
              <div class="stat-metric-val">${srs.streak || 0}</div>
              <div class="stat-metric-name">STREAK</div>
            </div>
            <div>
              <div class="stat-metric-val">${(srs.status || 'NEW').toUpperCase()}</div>
              <div class="stat-metric-name">STATUS</div>
            </div>
          </div>
        </div>
      `;
    } else {
      // Vocabulary Inspection
      const matchedKanjis = state.vocabToKanji.get(id) || [];
      container.innerHTML = `
        <div class="tile-top-row" style="margin-bottom:12px;">
          <span style="font-family:var(--font-mono);font-size:0.75rem;letter-spacing:0.12em;font-weight:700;">
            SET ${item.set} • ${item.jlptLevel || 'N4'}
          </span>
          <span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-muted);">
            ID: ${item.id}
          </span>
        </div>

        <div class="modal-glyph-large" style="font-size:3.5rem;">${item.word}</div>
        <div style="text-align:center;font-family:var(--font-mono);font-size:1.1rem;color:var(--text-secondary);margin-bottom:16px;">
          ${item.reading || ''}
        </div>

        <div class="modal-audio-row">
          <button class="btn-pronounce-audio" data-modal-speak="${item.word}">
            <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            <span>HEAR VOCABULARY</span>
          </button>
          ${item.example?.japanese ? `
            <button class="btn-pronounce-audio" data-modal-speak="${item.example.japanese}">
              <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <span>HEAR EXAMPLE SENTENCE</span>
            </button>
          ` : ''}
        </div>

        <div class="modal-info-grid">
          <div class="modal-info-block" style="grid-column:1/-1;">
            <div class="label">ENGLISH MEANINGS</div>
            <div class="value">${(item.meanings || []).join(', ')}</div>
          </div>
          ${item.example ? `
            <div class="modal-info-block" style="grid-column:1/-1;">
              <div class="label">EXAMPLE IN CONTEXT</div>
              <div class="value" style="font-family:var(--font-japanese);margin-bottom:4px;">${item.example.japanese}</div>
              <div style="font-size:0.85rem;color:var(--text-secondary);font-style:italic;">"${item.example.english}"</div>
            </div>
          ` : ''}
        </div>

        <div class="modal-stats-section">
          <div class="label" style="font-family:var(--font-mono);font-size:0.7rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--text-muted);margin-bottom:10px;">
            PERSONAL ADAPTIVE MASTERY METRICS
          </div>
          <div class="stats-grid-row">
            <div>
              <div class="stat-metric-val">${srs.attempts || 0}</div>
              <div class="stat-metric-name">ATTEMPTS</div>
            </div>
            <div>
              <div class="stat-metric-val" style="color:var(--color-sakura-deep);">${srs.wrongCount || 0}</div>
              <div class="stat-metric-name">MISSES</div>
            </div>
            <div>
              <div class="stat-metric-val">${srs.streak || 0}</div>
              <div class="stat-metric-name">STREAK</div>
            </div>
            <div>
              <div class="stat-metric-val">${(srs.status || 'NEW').toUpperCase()}</div>
              <div class="stat-metric-name">STATUS</div>
            </div>
          </div>
        </div>
      `;
    }

    // Attach speak button in modal
    container.querySelectorAll('[data-modal-speak]').forEach(btn => {
      btn.addEventListener('click', () => {
        speakJapanese(btn.getAttribute('data-modal-speak'));
      });
    });

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeInspectionModal() {
    const modal = document.getElementById('tile-inspection-modal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  // ==========================================================================
  // MUSCLE MEMORY & PHYSICAL PRACTICE INTERVENTION MODAL
  // ==========================================================================

  function openInterventionModal(target, missCount) {
    const modal = document.getElementById('intervention-modal');
    const container = document.getElementById('intervention-inner-content');
    if (!modal || !container) return;

    let kanjiChar = target.character;
    let onyomiArr = target.onyomi || [];
    let kunyomiArr = target.kunyomi || [];
    let meaningsArr = target.meanings || [];
    let compoundsArr = state.kanjiToVocab.get(target.id) || [];

    if (!kanjiChar && target.word) {
      kanjiChar = (target.kanjiCharacters && target.kanjiCharacters[0]) || target.word;
      const matchedKanji = state.kanjiList.find(k => k.character === kanjiChar);
      if (matchedKanji) {
        onyomiArr = matchedKanji.onyomi || [];
        kunyomiArr = matchedKanji.kunyomi || [];
        meaningsArr = matchedKanji.meanings || target.meanings || [];
        compoundsArr = state.kanjiToVocab.get(matchedKanji.id) || [target];
      }
    }

    const onyomiStr = onyomiArr.join(', ') || '—';
    const kunyomiStr = kunyomiArr.join(', ') || '—';
    const meaningsStr = meaningsArr.join(', ');

    container.innerHTML = `
      <div class="intervention-banner">
        <svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;stroke-width:2;fill:none;">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
        <span>MUSCLE MEMORY INTERVENTION • MISSED ${missCount} TIMES</span>
      </div>

      <h3 class="intervention-title">CRITICAL RETENTION PROTOCOL</h3>
      <p class="intervention-subdesc">
        Passive recognition tapping has failed to anchor this character. Physical handwriting motor encoding creates lasting neural traces.
      </p>

      <div class="intervention-kanji-frame">
        <div class="intervention-glyph">${kanjiChar}</div>
        <div style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-secondary);margin-bottom:12px;">
          MEANING: <strong style="color:var(--text-primary);">${meaningsStr.toUpperCase()}</strong>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          ${onyomiArr.length > 0 ? `
            <button class="btn-pronounce-audio" data-intervention-speak="${onyomiArr[0]}">
              <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <span>HEAR ON'YOMI (${onyomiArr[0]})</span>
            </button>
          ` : ''}
          ${kunyomiArr.length > 0 ? `
            <button class="btn-pronounce-audio" data-intervention-speak="${kunyomiArr[0]}">
              <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <span>HEAR KUN'YOMI (${kunyomiArr[0]})</span>
            </button>
          ` : ''}
        </div>
      </div>

      <div class="modal-info-grid" style="margin-bottom:16px;">
        <div class="modal-info-block">
          <div class="label">ON'YOMI READING</div>
          <div class="value">${onyomiStr}</div>
        </div>
        <div class="modal-info-block">
          <div class="label">KUN'YOMI READING</div>
          <div class="value">${kunyomiStr}</div>
        </div>
      </div>

      ${compoundsArr.length > 0 ? `
        <div style="margin-bottom:20px;">
          <div style="font-family:var(--font-mono);font-size:0.7rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--text-muted);margin-bottom:6px;">
            ASSOCIATED VOCABULARY
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${compoundsArr.slice(0, 4).map(v => `
              <span style="padding:4px 8px;background:var(--surface-alt);border:1px solid var(--hairline);border-radius:2px;font-size:0.78rem;">
                <strong>${v.word}</strong> (${v.reading}) — ${(v.meanings || [])[0]}
              </span>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Physical Writing Practice Box -->
      <div class="intervention-writing-box">
        <div class="writing-box-head">
          <svg viewBox="0 0 24 24" style="width:16px;height:16px;stroke:currentColor;stroke-width:2;fill:none;">
            <path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>
          </svg>
          <span>PHYSICAL PEN & PAPER PRACTICE REQUIRED</span>
        </div>
        <p class="writing-box-instruction">
          Take out a pen or pencil and write <strong>【 ${kanjiChar} 】</strong> physically 5 times on paper right now. Tap each repetition count as you write it:
        </p>

        <div class="physical-practice-pills">
          <button class="writing-pill" data-step="1" title="Mark repetition 1">1</button>
          <button class="writing-pill" data-step="2" title="Mark repetition 2">2</button>
          <button class="writing-pill" data-step="3" title="Mark repetition 3">3</button>
          <button class="writing-pill" data-step="4" title="Mark repetition 4">4</button>
          <button class="writing-pill" data-step="5" title="Mark repetition 5">5</button>
        </div>

        <button id="btn-confirm-physical-practice" class="btn-next-question" style="width:100%;justify-content:center;margin-top:16px;">
          <span>I HAVE WRITTEN THIS DOWN 5 TIMES — CONTINUE QUIZ</span>
          <svg viewBox="0 0 24 24" style="width:14px;height:14px;stroke:currentColor;stroke-width:2;fill:none;"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </button>
      </div>
    `;

    // Audio triggers
    container.querySelectorAll('[data-intervention-speak]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        speakJapanese(btn.getAttribute('data-intervention-speak'));
      });
    });

    // Pill check triggers
    container.querySelectorAll('.writing-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        pill.classList.toggle('completed');
      });
    });

    // Confirm button
    const confirmBtn = container.querySelector('#btn-confirm-physical-practice');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        closeInterventionModal();
        showToast("Muscle memory recorded. Re-testing scheduled shortly.");
      });
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeInterventionModal() {
    const modal = document.getElementById('intervention-modal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  // ==========================================================================
  // SETTINGS DRAWER & DATA EXPORT / IMPORT / RESET
  // ==========================================================================

  function openSettingsDrawer() {
    const drawer = document.getElementById('settings-drawer');
    if (drawer) {
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
    }
  }

  function closeSettingsDrawer() {
    const drawer = document.getElementById('settings-drawer');
    if (drawer) {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
    }
  }

  function exportBackupJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.srsState, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `jlpt_n4_progress_backup_${getTodayString()}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
    showToast("Progress backup downloaded successfully.");
  }

  function importBackupJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (typeof parsed === 'object') {
          state.srsState = parsed;
          saveSRSState();
          updateMasteryMetrics();
          showToast("Progress successfully imported.");
          if (state.currentView === 'library') renderLibrary();
        }
      } catch (err) {
        showToast("Error importing JSON file: Invalid format.");
      }
    };
    reader.readAsText(file);
  }

  function resetProgress() {
    if (confirm("Reset all study intervals, streaks, and error records? This action cannot be undone.")) {
      localStorage.removeItem(STORAGE_KEY);
      state.srsState = {};
      loadSRSState();
      updateMasteryMetrics();
      showToast("All progress has been reset.");
      if (state.currentView === 'library') renderLibrary();
      if (state.currentView === 'quiz') generateNextQuestion();
    }
  }

  // ==========================================================================
  // PAST-PAPER PRACTICE ENGINE (PYQ) — KANJI, GRAMMAR & READING
  // Authentic JLPT N4 Past-Paper Practice (2010–2021) • Zero Emojis
  // ==========================================================================

  function initPastPapersData() {
    if (!window.JLPT_PAST_PAPERS || !window.JLPT_PAST_PAPERS.papers) {
      console.warn('JLPT_PAST_PAPERS not loaded');
      return;
    }
    const papers = window.JLPT_PAST_PAPERS.papers;
    state.pyq.allKanjiItems = [];
    state.pyq.allGrammarItems = [];
    state.pyq.allReadingItems = [];

    Object.keys(papers).forEach(paperKey => {
      const paper = papers[paperKey];
      const paperId = paper.meta?.paperId || paperKey;
      const yearLabel = paper.meta?.yearLabel || paperId;
      const sec = paper.sections;
      if (sec && Array.isArray(sec.kanji)) {
        sec.kanji.forEach(k => {
          state.pyq.allKanjiItems.push({ ...k, paperId, paperYear: yearLabel, sectionType: 'kanji' });
        });
      }
      if (sec && Array.isArray(sec.grammar)) {
        sec.grammar.forEach(g => {
          state.pyq.allGrammarItems.push({ ...g, paperId, paperYear: yearLabel, sectionType: 'grammar' });
        });
      }
      if (sec && Array.isArray(sec.reading)) {
        sec.reading.forEach(r => {
          state.pyq.allReadingItems.push({ ...r, paperId, paperYear: yearLabel, sectionType: 'reading' });
        });
      }
    });

    if (window.JLPT_TOKENIZER && window.JLPT_DATA) {
      window.JLPT_TOKENIZER.initLexicon(window.JLPT_DATA);
    }

    applyPyqFilters();
    console.log(`PYQ Initialized: ${state.pyq.allKanjiItems.length} Kanji, ${state.pyq.allGrammarItems.length} Grammar, ${state.pyq.allReadingItems.length} Reading passages.`);
  }

  function applyPyqFilters() {
    const { selectedPaper, kanjiSubType, grammarSubType, readingSubType } = state.pyq;

    // 1. Filter Kanji
    state.pyq.filteredKanji = state.pyq.allKanjiItems.filter(item => {
      const matchPaper = selectedPaper === 'ALL' || item.paperId === selectedPaper;
      const matchType = kanjiSubType === 'ALL' || item.subType === kanjiSubType;
      return matchPaper && matchType;
    });

    // 2. Filter Grammar
    state.pyq.filteredGrammar = state.pyq.allGrammarItems.filter(item => {
      const matchPaper = selectedPaper === 'ALL' || item.paperId === selectedPaper;
      const matchType = grammarSubType === 'ALL' || item.subType === grammarSubType;
      return matchPaper && matchType;
    });

    // 3. Filter Reading
    state.pyq.filteredReading = state.pyq.allReadingItems.filter(item => {
      const matchPaper = selectedPaper === 'ALL' || item.paperId === selectedPaper;
      const matchType = readingSubType === 'ALL' || item.subType === readingSubType;
      return matchPaper && matchType;
    });

    // Safe index bounds
    if (state.pyq.kanjiIndex >= state.pyq.filteredKanji.length) state.pyq.kanjiIndex = 0;
    if (state.pyq.grammarIndex >= state.pyq.filteredGrammar.length) state.pyq.grammarIndex = 0;
    if (state.pyq.readingIndex >= state.pyq.filteredReading.length) state.pyq.readingIndex = 0;

    resetPyqItemStates();
    updatePyqCounter();
  }

  function resetPyqItemStates() {
    state.pyq.kanjiAnswered = false;
    state.pyq.kanjiSelectedChoice = -1;
    state.pyq.grammarAnswered = false;
    state.pyq.grammarSelectedChoice = -1;
    state.pyq.starSlots = [null, null, null, null];
    state.pyq.starUsedOptions = [false, false, false, false];
    state.pyq.starSubmitted = false;
    state.pyq.starCorrect = false;
  }

  function updatePyqCounter() {
    const counterEl = document.getElementById('pyq-total-counter');
    if (!counterEl) return;
    const { activeSection, filteredKanji, filteredGrammar, filteredReading, kanjiIndex, grammarIndex, readingIndex } = state.pyq;

    if (activeSection === 'kanji') {
      const total = filteredKanji.length;
      counterEl.textContent = total > 0 ? `KANJI ITEM ${kanjiIndex + 1} OF ${total}` : '0 KANJI ITEMS';
    } else if (activeSection === 'grammar') {
      const total = filteredGrammar.length;
      counterEl.textContent = total > 0 ? `GRAMMAR ITEM ${grammarIndex + 1} OF ${total}` : '0 GRAMMAR ITEMS';
    } else if (activeSection === 'reading') {
      const total = filteredReading.length;
      counterEl.textContent = total > 0 ? `PASSAGE ${readingIndex + 1} OF ${total}` : '0 PASSAGES';
    }
  }

  function renderPyqArena() {
    const arenaRoot = document.getElementById('pyq-arena-root');
    if (!arenaRoot) return;

    // Synchronize UI tab buttons
    document.querySelectorAll('.pyq-submode-btn').forEach(btn => {
      const sec = btn.getAttribute('data-pyq-section');
      const isActive = (sec === state.pyq.activeSection);
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    // Synchronize filter visibility
    const kanjiGroup = document.getElementById('pyq-kanji-type-group');
    const grammarGroup = document.getElementById('pyq-grammar-type-group');
    const readingGroup = document.getElementById('pyq-reading-type-group');
    const furiganaGroup = document.getElementById('pyq-furigana-group');

    if (kanjiGroup) kanjiGroup.style.display = state.pyq.activeSection === 'kanji' ? '' : 'none';
    if (grammarGroup) grammarGroup.style.display = state.pyq.activeSection === 'grammar' ? '' : 'none';
    if (readingGroup) readingGroup.style.display = state.pyq.activeSection === 'reading' ? '' : 'none';
    if (furiganaGroup) furiganaGroup.style.display = state.pyq.activeSection === 'reading' ? '' : 'none';

    updatePyqCounter();

    if (state.pyq.activeSection === 'kanji') {
      renderPyqKanji(arenaRoot);
    } else if (state.pyq.activeSection === 'grammar') {
      renderPyqGrammar(arenaRoot);
    } else if (state.pyq.activeSection === 'reading') {
      renderPyqReading(arenaRoot);
    }
  }

  // --- PYQ KANJI PRACTICE ---

  function renderPyqKanji(container) {
    const total = state.pyq.filteredKanji.length;
    const currentIndex = state.pyq.kanjiIndex;
    const item = state.pyq.filteredKanji[currentIndex];

    if (!item) {
      container.innerHTML = `
        <div class="pyq-quiz-card" style="text-align:center;padding:48px 24px;">
          <p style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-secondary);">
            No authentic kanji items match the current session or task filters.
          </p>
          <button class="btn-pyq-next" style="margin:16px auto 0;" onclick="window.resetPyqFilters()">RESET FILTERS</button>
        </div>`;
      return;
    }

    const isAnswered = state.pyq.kanjiAnswered;
    const userChoice = state.pyq.kanjiSelectedChoice;
    const isCorrect = userChoice === item.correctIndex;

    // Highlight target word or target kanji in prompt
    let promptSentence = item.prompt;
    if (item.targetWord && promptSentence.includes(item.targetWord)) {
      promptSentence = promptSentence.replace(
        item.targetWord,
        `<span class="pyq-target-highlight">${item.targetWord}</span>`
      );
    }

    // Identify linked kanji in dataset for SRS linking
    let matchedKanjiObj = null;
    if (Array.isArray(item.targetKanji) && item.targetKanji.length > 0) {
      for (const char of item.targetKanji) {
        const found = state.kanjiList.find(k => k.character === char);
        if (found) {
          matchedKanjiObj = found;
          break;
        }
      }
    }

    const srsEntry = matchedKanjiObj ? (state.srsState[matchedKanjiObj.id] || matchedKanjiObj.srs || {}) : null;

    let srsHtml = '';
    if (matchedKanjiObj && isAnswered) {
      const srsStatus = srsEntry.status || 'learning';
      srsHtml = `
        <div class="pyq-srs-status-box">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="pyq-srs-label">LINKED SRS KANJI:</span>
            <strong style="font-family:var(--font-kanji);font-size:1.1rem;color:var(--text-primary);">${matchedKanjiObj.character}</strong>
            <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--text-secondary);">(${(matchedKanjiObj.meanings || []).slice(0, 2).join(', ')})</span>
            <span class="pyq-badge" style="border-color:var(--color-sakura-rose);color:var(--color-sakura-deep);">${srsStatus.toUpperCase()}</span>
          </div>
          <button class="btn-star-clear" id="btn-inspect-linked-kanji" data-kanji-id="${matchedKanjiObj.id}">
            INSPECT FLASHCARD
          </button>
        </div>`;
    }

    let choicesHtml = item.options.map((opt, idx) => {
      let stateClass = '';
      if (isAnswered) {
        if (idx === item.correctIndex) {
          stateClass = 'state-correct';
        } else if (idx === userChoice) {
          stateClass = 'state-wrong';
        }
      }
      return `
        <button class="pyq-choice-btn ${stateClass}" data-choice-index="${idx}" ${isAnswered ? 'disabled' : ''}>
          <span class="pyq-choice-num">${idx + 1}</span>
          <span class="pyq-choice-text">${opt}</span>
        </button>`;
    }).join('');

    let feedbackHtml = '';
    if (isAnswered) {
      feedbackHtml = `
        <div class="pyq-feedback-panel">
          <div class="pyq-feedback-headline">
            ${isCorrect ? '<span style="color:var(--color-sakura-deep);">CORRECT</span>' : '<span style="color:var(--text-muted);">INCORRECT</span>'}
            <span>—</span>
            <span style="font-weight:400;color:var(--text-secondary);">${item.options[item.correctIndex]}</span>
          </div>
          <div class="pyq-feedback-text">${item.explanation || ''}</div>
          ${srsHtml}
        </div>`;
    }

    // Build question jump dropdown options
    let jumpOptionsHtml = state.pyq.filteredKanji.map((kItem, kIdx) => {
      const selected = (kIdx === currentIndex) ? 'selected' : '';
      const preview = kItem.targetWord ? `(${kItem.targetWord})` : '';
      return `<option value="${kIdx}" ${selected}>${kIdx + 1}. ${kItem.paperYear} ${preview}</option>`;
    }).join('');

    container.innerHTML = `
      <div class="pyq-quiz-card">
        <!-- Top Question Navigation Strip -->
        <div class="pyq-question-nav-strip">
          <button class="btn-pyq-nav-prev" id="btn-pyq-kanji-prev" ${currentIndex === 0 ? 'disabled' : ''}>
            &larr; PREV
          </button>
          <div class="pyq-nav-selector-wrap">
            <span class="pyq-nav-label">JUMP TO:</span>
            <select id="pyq-kanji-jump-select" class="pyq-jump-select" aria-label="Jump to Kanji Question">
              ${jumpOptionsHtml}
            </select>
          </div>
          <button class="btn-pyq-nav-next" id="btn-pyq-kanji-next-top" ${currentIndex >= total - 1 ? 'disabled' : ''}>
            NEXT &rarr;
          </button>
        </div>

        <div class="pyq-meta-strip">
          <div class="pyq-badge-group">
            <span class="pyq-badge badge-year">${item.paperYear} EXAM</span>
            <span class="pyq-badge">MONDAI ${item.mondai}</span>
            <span class="pyq-badge">${item.subType === 'kanji_reading' ? 'KANJI READING (読み)' : 'ORTHOGRAPHY (表記)'}</span>
          </div>
          <button class="pyq-audio-action-btn" id="btn-pyq-audio-kanji" title="Pronounce Sentence (R)">
            <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
          </button>
        </div>

        <div class="pyq-prompt-box">
          <span class="pyq-instruction-label">${item.subType === 'kanji_reading' ? 'What is the correct hiragana reading for the underlined kanji?' : 'Which kanji correctly writes the underlined word?'}</span>
          <div class="pyq-prompt-sentence">${promptSentence}</div>
        </div>

        <div class="pyq-choices-grid">
          ${choicesHtml}
        </div>

        ${feedbackHtml}

        <!-- Bottom Navigation & Action Strip -->
        <div class="pyq-bottom-nav-row">
          <button class="btn-star-clear" id="btn-pyq-kanji-prev-bottom" ${currentIndex === 0 ? 'disabled' : ''}>
            &larr; PREVIOUS QUESTION
          </button>
          <span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-muted);font-weight:700;">
            QUESTION ${currentIndex + 1} OF ${total}
          </span>
          <button class="btn-pyq-next" id="btn-pyq-kanji-next-bottom">
            ${isAnswered ? 'NEXT QUESTION &rarr;' : 'SKIP / NEXT &rarr;'}
          </button>
        </div>
      </div>`;

    // Wire choices
    container.querySelectorAll('.pyq-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-choice-index'), 10);
        handlePyqKanjiAnswer(idx);
      });
    });

    // Wire navigation buttons
    const prevTop = container.querySelector('#btn-pyq-kanji-prev');
    if (prevTop) prevTop.addEventListener('click', () => changePyqKanji(-1));

    const nextTop = container.querySelector('#btn-pyq-kanji-next-top');
    if (nextTop) nextTop.addEventListener('click', () => changePyqKanji(1));

    const prevBottom = container.querySelector('#btn-pyq-kanji-prev-bottom');
    if (prevBottom) prevBottom.addEventListener('click', () => changePyqKanji(-1));

    const nextBottom = container.querySelector('#btn-pyq-kanji-next-bottom');
    if (nextBottom) nextBottom.addEventListener('click', () => changePyqKanji(1));

    // Wire Jump Select
    const jumpSelect = container.querySelector('#pyq-kanji-jump-select');
    if (jumpSelect) {
      jumpSelect.addEventListener('change', (e) => {
        const targetIdx = parseInt(e.target.value, 10);
        if (!isNaN(targetIdx) && targetIdx >= 0 && targetIdx < total) {
          state.pyq.kanjiIndex = targetIdx;
          resetPyqItemStates();
          renderPyqArena();
        }
      });
    }

    // Wire audio
    const audioBtn = container.querySelector('#btn-pyq-audio-kanji');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        speakJapanese(item.prompt || item.targetWord);
      });
    }

    // Wire linked inspection
    const inspectBtn = container.querySelector('#btn-inspect-linked-kanji');
    if (inspectBtn && matchedKanjiObj) {
      inspectBtn.addEventListener('click', () => {
        openInspectionModal(matchedKanjiObj);
      });
    }
  }

  function handlePyqKanjiAnswer(choiceIdx) {
    if (state.pyq.kanjiAnswered) return;
    const item = state.pyq.filteredKanji[state.pyq.kanjiIndex];
    if (!item) return;

    state.pyq.kanjiAnswered = true;
    state.pyq.kanjiSelectedChoice = choiceIdx;
    const isCorrect = (choiceIdx === item.correctIndex);

    // Update linked kanji SRS if present
    if (Array.isArray(item.targetKanji) && item.targetKanji.length > 0) {
      for (const char of item.targetKanji) {
        const found = state.kanjiList.find(k => k.character === char);
        if (found) {
          if (!state.srsState[found.id]) {
            state.srsState[found.id] = { ...found.srs, missCount: 0 };
          }
          const srs = state.srsState[found.id];
          if (isCorrect) {
            srs.reps = (srs.reps || 0) + 1;
            srs.intervalDays = Math.max(1, (srs.intervalDays || 1) * 2);
            srs.dueDate = addDays(getTodayString(), srs.intervalDays);
            srs.status = srs.reps >= 3 ? 'mastered' : 'learning';
          } else {
            srs.lapses = (srs.lapses || 0) + 1;
            srs.missCount = (srs.missCount || 0) + 1;
            srs.intervalDays = 1;
            srs.dueDate = getTodayString();
            srs.status = 'learning';
          }
          saveSRSState();
          updateMasteryMetrics();
          break;
        }
      }
    }

    renderPyqArena();
  }

  function changePyqKanji(delta) {
    const total = state.pyq.filteredKanji.length;
    if (total === 0) return;
    const nextIdx = state.pyq.kanjiIndex + delta;
    if (nextIdx >= 0 && nextIdx < total) {
      state.pyq.kanjiIndex = nextIdx;
      resetPyqItemStates();
      renderPyqArena();
    } else if (nextIdx >= total) {
      state.pyq.kanjiIndex = 0;
      resetPyqItemStates();
      renderPyqArena();
    }
  }

  // --- PYQ GRAMMAR PRACTICE (Fill-in-the-Blank & ★ Star Ordering) ---

  function renderPyqGrammar(container) {
    const total = state.pyq.filteredGrammar.length;
    const currentIndex = state.pyq.grammarIndex;
    const item = state.pyq.filteredGrammar[currentIndex];

    if (!item) {
      container.innerHTML = `
        <div class="pyq-quiz-card" style="text-align:center;padding:48px 24px;">
          <p style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-secondary);">
            No authentic grammar items match the current session or task filters.
          </p>
          <button class="btn-pyq-next" style="margin:16px auto 0;" onclick="window.resetPyqFilters()">RESET FILTERS</button>
        </div>`;
      return;
    }

    if (item.subType === 'composition_scramble') {
      renderPyqStarOrdering(container, item, currentIndex, total);
    } else {
      renderPyqSentenceGrammar(container, item, currentIndex, total);
    }
  }

  function renderPyqSentenceGrammar(container, item, currentIndex, total) {
    const isAnswered = state.pyq.grammarAnswered;
    const userChoice = state.pyq.grammarSelectedChoice;
    const isCorrect = userChoice === item.correctIndex;

    let choicesHtml = item.options.map((opt, idx) => {
      let stateClass = '';
      if (isAnswered) {
        if (idx === item.correctIndex) {
          stateClass = 'state-correct';
        } else if (idx === userChoice) {
          stateClass = 'state-wrong';
        }
      }
      return `
        <button class="pyq-choice-btn ${stateClass}" data-choice-index="${idx}" ${isAnswered ? 'disabled' : ''}>
          <span class="pyq-choice-num">${idx + 1}</span>
          <span class="pyq-choice-text">${opt}</span>
        </button>`;
    }).join('');

    let feedbackHtml = '';
    if (isAnswered) {
      feedbackHtml = `
        <div class="pyq-feedback-panel">
          <div class="pyq-feedback-headline">
            ${isCorrect ? '<span style="color:var(--color-sakura-deep);">CORRECT</span>' : '<span style="color:var(--text-muted);">INCORRECT</span>'}
            <span>—</span>
            <span style="font-weight:600;color:var(--text-primary);">${item.options[item.correctIndex]}</span>
          </div>
          <div style="font-family:var(--font-mono);font-size:0.75rem;color:var(--color-sakura-deep);font-weight:700;">
            POINT: ${item.grammarPoint || ''}
          </div>
          <div class="pyq-feedback-text">${item.explanation || ''}</div>
        </div>`;
    }

    // Build question jump dropdown options
    let jumpOptionsHtml = state.pyq.filteredGrammar.map((gItem, gIdx) => {
      const selected = (gIdx === currentIndex) ? 'selected' : '';
      const typeLabel = gItem.subType === 'composition_scramble' ? '★ Star' : 'Blank';
      return `<option value="${gIdx}" ${selected}>${gIdx + 1}. ${gItem.paperYear} (${typeLabel})</option>`;
    }).join('');

    container.innerHTML = `
      <div class="pyq-quiz-card">
        <!-- Top Navigation Strip -->
        <div class="pyq-question-nav-strip">
          <button class="btn-pyq-nav-prev" id="btn-pyq-grammar-prev" ${currentIndex === 0 ? 'disabled' : ''}>
            &larr; PREV
          </button>
          <div class="pyq-nav-selector-wrap">
            <span class="pyq-nav-label">JUMP TO:</span>
            <select id="pyq-grammar-jump-select" class="pyq-jump-select" aria-label="Jump to Grammar Question">
              ${jumpOptionsHtml}
            </select>
          </div>
          <button class="btn-pyq-nav-next" id="btn-pyq-grammar-next-top" ${currentIndex >= total - 1 ? 'disabled' : ''}>
            NEXT &rarr;
          </button>
        </div>

        <div class="pyq-meta-strip">
          <div class="pyq-badge-group">
            <span class="pyq-badge badge-year">${item.paperYear} EXAM</span>
            <span class="pyq-badge">MONDAI ${item.mondai}</span>
            <span class="pyq-badge">FILL-IN-THE-BLANK (文法形式)</span>
          </div>
          <button class="pyq-audio-action-btn" id="btn-pyq-audio-grammar" title="Pronounce Sentence (R)">
            <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
          </button>
        </div>

        <div class="pyq-prompt-box">
          <span class="pyq-instruction-label">Select the correct grammatical form to complete the sentence:</span>
          <div class="pyq-prompt-sentence">${item.prompt}</div>
        </div>

        <div class="pyq-choices-grid">
          ${choicesHtml}
        </div>

        ${feedbackHtml}

        <!-- Bottom Navigation & Action Strip -->
        <div class="pyq-bottom-nav-row">
          <button class="btn-star-clear" id="btn-pyq-grammar-prev-bottom" ${currentIndex === 0 ? 'disabled' : ''}>
            &larr; PREVIOUS QUESTION
          </button>
          <span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-muted);font-weight:700;">
            QUESTION ${currentIndex + 1} OF ${total}
          </span>
          <button class="btn-pyq-next" id="btn-pyq-grammar-next-bottom">
            ${isAnswered ? 'NEXT QUESTION &rarr;' : 'SKIP / NEXT &rarr;'}
          </button>
        </div>
      </div>`;

    container.querySelectorAll('.pyq-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-choice-index'), 10);
        handlePyqGrammarAnswer(idx);
      });
    });

    const prevTop = container.querySelector('#btn-pyq-grammar-prev');
    if (prevTop) prevTop.addEventListener('click', () => changePyqGrammar(-1));

    const nextTop = container.querySelector('#btn-pyq-grammar-next-top');
    if (nextTop) nextTop.addEventListener('click', () => changePyqGrammar(1));

    const prevBottom = container.querySelector('#btn-pyq-grammar-prev-bottom');
    if (prevBottom) prevBottom.addEventListener('click', () => changePyqGrammar(-1));

    const nextBottom = container.querySelector('#btn-pyq-grammar-next-bottom');
    if (nextBottom) nextBottom.addEventListener('click', () => changePyqGrammar(1));

    const jumpSelect = container.querySelector('#pyq-grammar-jump-select');
    if (jumpSelect) {
      jumpSelect.addEventListener('change', (e) => {
        const targetIdx = parseInt(e.target.value, 10);
        if (!isNaN(targetIdx) && targetIdx >= 0 && targetIdx < total) {
          state.pyq.grammarIndex = targetIdx;
          resetPyqItemStates();
          renderPyqArena();
        }
      });
    }

    const audioBtn = container.querySelector('#btn-pyq-audio-grammar');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => speakJapanese(item.prompt));
    }
  }

  function handlePyqGrammarAnswer(choiceIdx) {
    if (state.pyq.grammarAnswered) return;
    state.pyq.grammarAnswered = true;
    state.pyq.grammarSelectedChoice = choiceIdx;
    renderPyqArena();
  }

  function changePyqGrammar(delta) {
    const total = state.pyq.filteredGrammar.length;
    if (total === 0) return;
    const nextIdx = state.pyq.grammarIndex + delta;
    if (nextIdx >= 0 && nextIdx < total) {
      state.pyq.grammarIndex = nextIdx;
      resetPyqItemStates();
      renderPyqArena();
    } else if (nextIdx >= total) {
      state.pyq.grammarIndex = 0;
      resetPyqItemStates();
      renderPyqArena();
    }
  }

  // --- INTERACTIVE 4-SLOT STAR ORDERING (★) ---

  function renderPyqStarOrdering(container, item, currentIndex, total) {
    const isSubmitted = state.pyq.starSubmitted;
    const isCorrect = state.pyq.starCorrect;
    const slots = state.pyq.starSlots;
    const starSlotIndex = Array.isArray(item.slots) ? item.slots.indexOf('★') : 2;

    // Render 4 slots
    let slotsHtml = [0, 1, 2, 3].map(slotIdx => {
      const isStarSlot = (slotIdx === starSlotIndex);
      const optIdx = slots[slotIdx];
      const hasTile = (optIdx !== null && optIdx !== undefined);
      const text = hasTile ? item.options[optIdx] : '___';

      return `
        <div class="star-slot ${isStarSlot ? 'slot-star' : ''} ${hasTile ? 'filled' : 'empty'}" data-slot-index="${slotIdx}">
          <span class="star-slot-indicator">${isStarSlot ? '★ SLOT ' + (slotIdx + 1) : (slotIdx + 1)}</span>
          <span class="star-slot-content">${text}</span>
        </div>`;
    }).join('');

    // Render 4 scramble fragment tiles
    let scrambleHtml = item.options.map((optText, optIdx) => {
      const isUsed = state.pyq.starUsedOptions[optIdx];
      return `
        <button class="star-fragment-tile ${isUsed ? 'used' : ''}" data-fragment-index="${optIdx}" ${isUsed || isSubmitted ? 'disabled' : ''}>
          <span class="star-fragment-num">${optIdx + 1}</span>
          <span class="star-fragment-text">${optText}</span>
        </button>`;
    }).join('');

    const allSlotsFilled = slots.every(s => s !== null && s !== undefined);

    let feedbackHtml = '';
    if (isSubmitted) {
      const selectedStarOptIndex = slots[starSlotIndex];
      const correctStarOptIndex = item.starCorrectIndex !== undefined ? item.starCorrectIndex : item.correctOrderIndices[starSlotIndex];
      const correctFragmentText = item.options[correctStarOptIndex];

      feedbackHtml = `
        <div class="pyq-feedback-panel">
          <div class="pyq-feedback-headline">
            ${isCorrect ? '<span style="color:var(--color-sakura-deep);">CORRECT ★ PLACEMENT</span>' : '<span style="color:var(--text-muted);">INCORRECT ORDER</span>'}
            <span>—</span>
            <span style="font-weight:600;color:var(--text-primary);">★ Slot ${starSlotIndex + 1}: ${correctFragmentText}</span>
          </div>

          <div style="padding:14px;background:var(--surface-main);border:1px solid var(--hairline);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <span style="font-family:var(--font-mono);font-size:0.68rem;color:var(--text-muted);display:block;">RECONSTRUCTED SENTENCE:</span>
              <strong style="font-family:var(--font-japanese);font-size:1.15rem;color:var(--text-primary);line-height:1.5;">${item.fullSentence || ''}</strong>
            </div>
            <button class="pyq-audio-action-btn" id="btn-audio-star-sentence" title="Pronounce Full Reconstructed Sentence">
              <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>

          <div style="font-family:var(--font-mono);font-size:0.75rem;color:var(--color-sakura-deep);font-weight:700;">
            RULE: ${item.grammarPoint || ''}
          </div>
          <div class="pyq-feedback-text">${item.explanation || ''}</div>
        </div>`;
    }

    // Build question jump dropdown options
    let jumpOptionsHtml = state.pyq.filteredGrammar.map((gItem, gIdx) => {
      const selected = (gIdx === currentIndex) ? 'selected' : '';
      const typeLabel = gItem.subType === 'composition_scramble' ? '★ Star' : 'Blank';
      return `<option value="${gIdx}" ${selected}>${gIdx + 1}. ${gItem.paperYear} (${typeLabel})</option>`;
    }).join('');

    container.innerHTML = `
      <div class="star-order-workspace">
        <!-- Top Navigation Strip -->
        <div class="pyq-question-nav-strip">
          <button class="btn-pyq-nav-prev" id="btn-pyq-star-prev" ${currentIndex === 0 ? 'disabled' : ''}>
            &larr; PREV
          </button>
          <div class="pyq-nav-selector-wrap">
            <span class="pyq-nav-label">JUMP TO:</span>
            <select id="pyq-star-jump-select" class="pyq-jump-select" aria-label="Jump to Grammar Question">
              ${jumpOptionsHtml}
            </select>
          </div>
          <button class="btn-pyq-nav-next" id="btn-pyq-star-next-top" ${currentIndex >= total - 1 ? 'disabled' : ''}>
            NEXT &rarr;
          </button>
        </div>

        <div class="pyq-meta-strip">
          <div class="pyq-badge-group">
            <span class="pyq-badge badge-year">${item.paperYear} EXAM</span>
            <span class="pyq-badge">MONDAI ${item.mondai}</span>
            <span class="pyq-badge">★ STAR ORDERING (文の組み立て)</span>
          </div>
          <span class="star-instruction-note">Click fragments to fill slots in order. Find the item landing on ★.</span>
        </div>

        <!-- Sentence Flow with 4 Interactive Slots -->
        <div class="star-sentence-builder">
          <span class="star-sentence-affix">${item.sentencePrefix || ''}</span>
          <div class="star-slots-row">
            ${slotsHtml}
          </div>
          <span class="star-sentence-affix">${item.sentenceSuffix || ''}</span>
        </div>

        <!-- Scramble Tiles Bank -->
        <div class="star-scramble-shelf">
          <div class="star-scramble-label">FRAGMENT BANK (SELECT IN SEQUENCE):</div>
          <div class="star-scramble-tiles">
            ${scrambleHtml}
          </div>
        </div>

        <!-- Controls Row -->
        <div class="star-controls-row">
          <button class="btn-star-clear" id="btn-star-clear" ${isSubmitted ? 'disabled' : ''}>CLEAR ALL SLOTS</button>
          <button class="btn-star-submit" id="btn-star-submit" ${(!allSlotsFilled || isSubmitted) ? 'disabled' : ''}>
            SUBMIT ★ ORDER
          </button>
        </div>

        ${feedbackHtml}

        <!-- Bottom Navigation & Action Strip -->
        <div class="pyq-bottom-nav-row">
          <button class="btn-star-clear" id="btn-pyq-star-prev-bottom" ${currentIndex === 0 ? 'disabled' : ''}>
            &larr; PREVIOUS QUESTION
          </button>
          <span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-muted);font-weight:700;">
            QUESTION ${currentIndex + 1} OF ${total}
          </span>
          <button class="btn-pyq-next" id="btn-pyq-star-next-bottom">
            ${isSubmitted ? 'NEXT QUESTION &rarr;' : 'SKIP / NEXT &rarr;'}
          </button>
        </div>
      </div>`;

    // Wire Scramble Tile clicks
    container.querySelectorAll('.star-fragment-tile').forEach(btn => {
      btn.addEventListener('click', () => {
        const fragIdx = parseInt(btn.getAttribute('data-fragment-index'), 10);
        handleStarFragmentClick(fragIdx);
      });
    });

    // Wire Slot clicks (to remove placed tile)
    container.querySelectorAll('.star-slot.filled').forEach(slot => {
      slot.addEventListener('click', () => {
        if (state.pyq.starSubmitted) return;
        const slotIdx = parseInt(slot.getAttribute('data-slot-index'), 10);
        handleStarSlotClick(slotIdx);
      });
    });

    // Wire Clear
    const clearBtn = container.querySelector('#btn-star-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', handleStarClear);
    }

    // Wire Submit
    const submitBtn = container.querySelector('#btn-star-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => handleStarSubmit(item));
    }

    // Wire Navigation buttons
    const prevTop = container.querySelector('#btn-pyq-star-prev');
    if (prevTop) prevTop.addEventListener('click', () => changePyqGrammar(-1));

    const nextTop = container.querySelector('#btn-pyq-star-next-top');
    if (nextTop) nextTop.addEventListener('click', () => changePyqGrammar(1));

    const prevBottom = container.querySelector('#btn-pyq-star-prev-bottom');
    if (prevBottom) prevBottom.addEventListener('click', () => changePyqGrammar(-1));

    const nextBottom = container.querySelector('#btn-pyq-star-next-bottom');
    if (nextBottom) nextBottom.addEventListener('click', () => changePyqGrammar(1));

    const jumpSelect = container.querySelector('#pyq-star-jump-select');
    if (jumpSelect) {
      jumpSelect.addEventListener('change', (e) => {
        const targetIdx = parseInt(e.target.value, 10);
        if (!isNaN(targetIdx) && targetIdx >= 0 && targetIdx < total) {
          state.pyq.grammarIndex = targetIdx;
          resetPyqItemStates();
          renderPyqArena();
        }
      });
    }

    // Wire Audio
    const audioBtn = container.querySelector('#btn-audio-star-sentence');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => speakJapanese(item.fullSentence));
    }
  }

  function handleStarFragmentClick(fragIdx) {
    if (state.pyq.starSubmitted) return;
    const slots = state.pyq.starSlots;
    const firstEmpty = slots.findIndex(s => s === null || s === undefined);
    if (firstEmpty !== -1) {
      slots[firstEmpty] = fragIdx;
      state.pyq.starUsedOptions[fragIdx] = true;
      renderPyqArena();
    }
  }

  function handleStarSlotClick(slotIdx) {
    if (state.pyq.starSubmitted) return;
    const placedOpt = state.pyq.starSlots[slotIdx];
    if (placedOpt !== null && placedOpt !== undefined) {
      state.pyq.starSlots[slotIdx] = null;
      state.pyq.starUsedOptions[placedOpt] = false;
      renderPyqArena();
    }
  }

  function handleStarClear() {
    if (state.pyq.starSubmitted) return;
    state.pyq.starSlots = [null, null, null, null];
    state.pyq.starUsedOptions = [false, false, false, false];
    renderPyqArena();
  }

  function handleStarSubmit(item) {
    if (state.pyq.starSubmitted) return;
    const slots = state.pyq.starSlots;
    if (!slots.every(s => s !== null && s !== undefined)) return;

    state.pyq.starSubmitted = true;
    const starSlotIndex = Array.isArray(item.slots) ? item.slots.indexOf('★') : 2;
    const userStarChoice = slots[starSlotIndex];
    const correctStarChoice = item.starCorrectIndex !== undefined ? item.starCorrectIndex : item.correctOrderIndices[starSlotIndex];

    state.pyq.starCorrect = (userStarChoice === correctStarChoice);
    renderPyqArena();

    if (state.pyq.starCorrect && item.fullSentence) {
      speakJapanese(item.fullSentence);
    }
  }

  // --- PYQ READING COMPREHENSION (読解) ---

  function renderPyqReading(container) {
    const total = state.pyq.filteredReading.length;
    const currentIndex = state.pyq.readingIndex;
    const item = state.pyq.filteredReading[currentIndex];

    if (!item) {
      container.innerHTML = `
        <div class="pyq-quiz-card" style="text-align:center;padding:48px 24px;">
          <p style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-secondary);">
            No authentic reading passages match the current session or task filters.
          </p>
          <button class="btn-pyq-next" style="margin:16px auto 0;" onclick="window.resetPyqFilters()">RESET FILTERS</button>
        </div>`;
      return;
    }

    const { furiganaVisible, readingAnswers } = state.pyq;

    // Render Passage Text with Interactive Tokenizer
    let passageHtml = '';
    if (item.subType === 'info_retrieval' && item.tableData) {
      // Information Retrieval structured table/flyer
      const tableHeaders = (item.tableData.headers || []).map(h => `<th>${h}</th>`).join('');
      const tableRows = (item.tableData.rows || []).map(row => {
        const cells = row.map(cell => `<td>${window.JLPT_TOKENIZER.renderPassageHTML(cell)}</td>`).join('');
        return `<tr>${cells}</tr>`;
      }).join('');

      passageHtml = `
        <div class="reading-table-wrap" style="margin-bottom:16px;">
          <table class="reading-ir-table">
            <thead><tr>${tableHeaders}</tr></thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
        <div style="line-height:1.9;">${window.JLPT_TOKENIZER.renderPassageHTML(item.passage || '')}</div>`;
    } else {
      passageHtml = window.JLPT_TOKENIZER.renderPassageHTML(item.passage || '');
    }

    // Render Questions
    const questionsHtml = (item.questions || []).map((q, qIndex) => {
      const qState = readingAnswers[q.id] || { answered: false, selectedIndex: -1 };
      const isAnswered = qState.answered;
      const isCorrect = qState.selectedIndex === q.correctIndex;

      const choicesHtml = (q.options || []).map((opt, optIdx) => {
        let stateClass = '';
        if (isAnswered) {
          if (optIdx === q.correctIndex) {
            stateClass = 'state-correct';
          } else if (optIdx === qState.selectedIndex) {
            stateClass = 'state-wrong';
          }
        }
        return `
          <button class="reading-q-choice-btn ${stateClass}" data-q-id="${q.id}" data-choice-index="${optIdx}" ${isAnswered ? 'disabled' : ''}>
            <span class="pyq-choice-num">${optIdx + 1}</span>
            <span class="pyq-choice-text">${opt}</span>
          </button>`;
      }).join('');

      let explanationHtml = '';
      if (isAnswered) {
        explanationHtml = `
          <div class="pyq-feedback-panel" style="margin-top:10px;padding:14px;">
            <div class="pyq-feedback-headline">
              ${isCorrect ? '<span style="color:var(--color-sakura-deep);">CORRECT</span>' : '<span style="color:var(--text-muted);">INCORRECT</span>'}
              <span>—</span>
              <span style="font-weight:600;color:var(--text-primary);">${q.options[q.correctIndex]}</span>
            </div>
            <div class="pyq-feedback-text">${q.explanation || ''}</div>
          </div>`;
      }

      return `
        <div class="reading-question-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="reading-q-num-label">QUESTION ${qIndex + 1}</span>
            <button class="pyq-audio-action-btn" data-audio-prompt="${encodeURIComponent(q.prompt)}" title="Pronounce Question Prompt">
              <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
          <div class="reading-q-prompt">${q.prompt}</div>
          <div class="reading-q-choices">
            ${choicesHtml}
          </div>
          ${explanationHtml}
        </div>`;
    }).join('');

    const passageLabel = item.subType === 'short_passage' ? '短文 (Short Memo)' :
                         item.subType === 'medium_passage' ? '中文 (Medium Passage)' :
                         item.subType === 'cloze_passage' ? '文章の文法 (Cloze)' :
                         '情報検索 (Info Retrieval)';

    const qTotal = (item.questions || []).length;
    const qBadgeLabel = `${qTotal} ${qTotal === 1 ? 'QUESTION' : 'QUESTIONS'}`;

    // Build passage jump dropdown options with explicit question counts
    let jumpOptionsHtml = state.pyq.filteredReading.map((rItem, rIdx) => {
      const selected = (rIdx === currentIndex) ? 'selected' : '';
      const pType = rItem.subType === 'short_passage' ? '短文 Short' :
                    rItem.subType === 'medium_passage' ? '中文 Medium' :
                    rItem.subType === 'cloze_passage' ? '文章 Cloze' : '情報 Info';
      const rqCount = (rItem.questions || []).length;
      return `<option value="${rIdx}" ${selected}>${rIdx + 1}. ${rItem.paperYear} — ${pType} (${rqCount}Q)</option>`;
    }).join('');

    const hasMediumInAll = state.pyq.allReadingItems.some(r => (r.questions || []).length >= 3);
    const archiveNoteHtml = (qTotal === 1 && hasMediumInAll) ? `
      <div class="reading-excerpt-note">
        <div class="reading-excerpt-note-title">SHORT PASSAGE EXCERPT (${qBadgeLabel} IN ARCHIVE)</div>
        <p class="reading-excerpt-note-desc">
          This exam file includes a 1-question Mondai 4 short notice. Multi-question passages in this repository include <strong>2010–2011 Medium Essay (4Q)</strong>, <strong>2012 Cloze (3Q)</strong>, and <strong>2018 Info Table (2Q)</strong>.
        </p>
        <div class="reading-excerpt-actions">
          <button type="button" class="btn-star-clear" id="btn-jump-medium-passage">OPEN 4-QUESTION PASSAGE &rarr;</button>
          <button type="button" class="btn-star-clear" id="btn-jump-translate-passage">OPEN TRANSLATION STUDIO &rarr;</button>
        </div>
      </div>` : '';

    container.innerHTML = `
      <div class="reading-reader-container">
        <!-- Top Reader Navigation Bar -->
        <div class="pyq-question-nav-strip">
          <button class="btn-pyq-nav-prev" id="btn-reading-prev-top" ${currentIndex === 0 ? 'disabled' : ''}>
            &larr; PREVIOUS PASSAGE
          </button>
          <div class="pyq-nav-selector-wrap">
            <span class="pyq-nav-label">JUMP TO PASSAGE:</span>
            <select id="pyq-reading-jump-select" class="pyq-jump-select" aria-label="Jump to Reading Passage">
              ${jumpOptionsHtml}
            </select>
          </div>
          <button class="btn-pyq-nav-next" id="btn-reading-next-top" ${currentIndex >= total - 1 ? 'disabled' : ''}>
            NEXT PASSAGE &rarr;
          </button>
        </div>

        <!-- Reader Sub-Header -->
        <div class="reading-reader-header">
          <div class="reading-meta-group">
            <span class="pyq-badge badge-year">${item.paperYear} EXAM</span>
            <span class="pyq-badge">MONDAI ${item.mondai}</span>
            <span class="pyq-badge">${passageLabel}</span>
            <span class="pyq-badge">${qBadgeLabel}</span>
          </div>
          <div style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-muted);">
            CLICK ANY WORD FOR LIVE DEFINITION & AUDIO
          </div>
        </div>

        <!-- Split Grid (Side-by-Side on Desktop, Stacked on Mobile) -->
        <div class="reading-split-grid">
          <!-- Left: Passage Text with Tokenizer Spans -->
          <div class="reading-passage-panel">
            ${item.contextNote ? `<div class="reading-context-note">${item.contextNote}</div>` : ''}
            ${item.title ? `<h3 class="reading-passage-title">${item.title}${item.author ? ` <span class="reading-passage-author">— ${item.author}</span>` : ''}</h3>` : ''}
            <div class="reading-passage-content ${!furiganaVisible ? 'hide-furigana' : ''}">
              ${passageHtml}
            </div>
          </div>

          <!-- Right: Questions Column -->
          <div class="reading-questions-panel">
            ${questionsHtml}
            ${archiveNoteHtml}
          </div>
        </div>

        <!-- Passage Navigation Bar Bottom -->
        <div class="reading-nav-bar">
          <button class="btn-reading-nav" id="btn-reading-prev" ${currentIndex === 0 ? 'disabled' : ''}>
            &larr; PREVIOUS PASSAGE
          </button>
          <span class="reading-pagination-label">
            PASSAGE ${currentIndex + 1} OF ${total}
          </span>
          <button class="btn-reading-nav" id="btn-reading-next" ${currentIndex >= total - 1 ? 'disabled' : ''}>
            NEXT PASSAGE &rarr;
          </button>
        </div>
      </div>`;

    // Wire Interactive Click-to-Define Tokens
    container.querySelectorAll('.vocab-token').forEach(token => {
      token.addEventListener('click', (e) => {
        e.stopPropagation();
        openTokenPopover(token);
      });
      token.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openTokenPopover(token);
        }
      });
    });

    // Wire Questions Choices
    container.querySelectorAll('.reading-q-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const qId = btn.getAttribute('data-q-id');
        const choiceIdx = parseInt(btn.getAttribute('data-choice-index'), 10);
        handleReadingQuestionAnswer(qId, choiceIdx);
      });
    });

    // Wire Questions Audio
    container.querySelectorAll('[data-audio-prompt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const text = decodeURIComponent(btn.getAttribute('data-audio-prompt'));
        speakJapanese(text);
      });
    });

    // Wire Navigation
    const prevTop = container.querySelector('#btn-reading-prev-top');
    if (prevTop) prevTop.addEventListener('click', () => changeReadingPassage(-1));

    const nextTop = container.querySelector('#btn-reading-next-top');
    if (nextTop) nextTop.addEventListener('click', () => changeReadingPassage(1));

    const prevBtn = container.querySelector('#btn-reading-prev');
    if (prevBtn) prevBtn.addEventListener('click', () => changeReadingPassage(-1));

    const nextBtn = container.querySelector('#btn-reading-next');
    if (nextBtn) nextBtn.addEventListener('click', () => changeReadingPassage(1));

    const jumpSelect = container.querySelector('#pyq-reading-jump-select');
    if (jumpSelect) {
      jumpSelect.addEventListener('change', (e) => {
        const targetIdx = parseInt(e.target.value, 10);
        if (!isNaN(targetIdx) && targetIdx >= 0 && targetIdx < total) {
          state.pyq.readingIndex = targetIdx;
          closeTokenPopover();
          renderPyqArena();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }

    const jumpMedBtn = container.querySelector('#btn-jump-medium-passage');
    if (jumpMedBtn) {
      jumpMedBtn.addEventListener('click', () => {
        state.pyq.selectedPaper = 'ALL';
        state.pyq.readingSubType = 'ALL';
        const paperSel = document.getElementById('pyq-paper-select');
        const readSel = document.getElementById('pyq-reading-type-select');
        if (paperSel) paperSel.value = 'ALL';
        if (readSel) readSel.value = 'ALL';
        applyPyqFilters();
        const medIdx = state.pyq.filteredReading.findIndex(r => (r.questions || []).length >= 3 && r.subType === 'medium_passage');
        state.pyq.readingIndex = medIdx >= 0 ? medIdx : 0;
        closeTokenPopover();
        renderPyqArena();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const jumpTransBtn = container.querySelector('#btn-jump-translate-passage');
    if (jumpTransBtn) {
      jumpTransBtn.addEventListener('click', () => {
        state.translate.mode = 'passage';
        document.querySelectorAll('.translate-mode-btn').forEach(b => {
          const isAct = b.getAttribute('data-translate-mode') === 'passage';
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });
        switchView('translate');
        generateNewTranslatePrompt();
      });
    }
  }

  function handleReadingQuestionAnswer(qId, choiceIdx) {
    if (!state.pyq.readingAnswers[qId]) {
      state.pyq.readingAnswers[qId] = {
        answered: true,
        selectedIndex: choiceIdx
      };
      renderPyqArena();
    }
  }

  function changeReadingPassage(delta) {
    const total = state.pyq.filteredReading.length;
    if (total === 0) return;
    const nextIdx = state.pyq.readingIndex + delta;
    if (nextIdx >= 0 && nextIdx < total) {
      state.pyq.readingIndex = nextIdx;
      closeTokenPopover();
      renderPyqArena();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // --- INTERACTIVE CLICK-TO-DEFINE TOKEN POPOVER ---

  function openTokenPopover(tokenEl) {
    const popover = document.getElementById('token-def-popover');
    if (!popover) return;

    // Remove active highlight from all other tokens
    document.querySelectorAll('.vocab-token.active-token').forEach(t => t.classList.remove('active-token'));
    tokenEl.classList.add('active-token');

    const surface = tokenEl.getAttribute('data-surface') || tokenEl.textContent;
    const base = tokenEl.getAttribute('data-base') || surface;
    const reading = tokenEl.getAttribute('data-reading') || surface;
    const pos = tokenEl.getAttribute('data-pos') || 'Vocabulary';
    const meanings = tokenEl.getAttribute('data-meanings') || 'JLPT N4 contextual vocabulary item';
    const id = tokenEl.getAttribute('data-id') || '';

    state.pyq.activeToken = { surface, base, reading, pos, meanings, id };

    // Fill Popover DOM
    const surfaceEl = document.getElementById('popover-surface');
    const readingEl = document.getElementById('popover-reading');
    const posEl = document.getElementById('popover-pos');
    const baseEl = document.getElementById('popover-base');
    const meaningsEl = document.getElementById('popover-meanings');
    const saveBtn = document.getElementById('popover-save-srs-btn');
    const saveLabel = document.getElementById('popover-save-label');

    if (surfaceEl) surfaceEl.textContent = surface;
    if (readingEl) readingEl.textContent = reading;
    if (posEl) posEl.textContent = pos;
    if (baseEl) baseEl.textContent = `Base: ${base}`;
    if (meaningsEl) meaningsEl.textContent = meanings;

    // Check if already in SRS state
    const srsKey = id || (`VOCAB-USER-` + surface);
    const isSaved = Boolean(state.srsState[srsKey] || (id && state.srsState[id]));

    if (saveBtn) {
      saveBtn.classList.toggle('saved', isSaved);
    }
    if (saveLabel) {
      saveLabel.textContent = isSaved ? 'SAVED IN STUDY DECK' : 'SAVE TO STUDY DECK';
    }

    // Position Popover
    popover.classList.add('active');
    popover.setAttribute('aria-hidden', 'false');

    const isMobile = window.innerWidth <= 600;
    if (!isMobile) {
      const rect = tokenEl.getBoundingClientRect();
      const popWidth = 320;
      let left = rect.left + window.scrollX;
      let top = rect.bottom + window.scrollY + 8;

      if (left + popWidth > window.innerWidth - 16) {
        left = window.innerWidth - popWidth - 16;
      }
      if (left < 16) left = 16;

      popover.style.top = `${top}px`;
      popover.style.left = `${left}px`;
    }
  }

  function closeTokenPopover() {
    const popover = document.getElementById('token-def-popover');
    if (popover) {
      popover.classList.remove('active');
      popover.setAttribute('aria-hidden', 'true');
    }
    document.querySelectorAll('.vocab-token.active-token').forEach(t => t.classList.remove('active-token'));
    state.pyq.activeToken = null;
  }

  function saveTokenToSRS() {
    if (!state.pyq.activeToken) return;
    const { surface, base, reading, meanings, id } = state.pyq.activeToken;
    const srsKey = id || (`VOCAB-USER-` + surface);

    state.srsState[srsKey] = {
      reps: 1,
      intervalDays: 1,
      easeFactor: 2.5,
      dueDate: addDays(getTodayString(), 1),
      lapses: 0,
      status: 'learning',
      lastStudied: getTodayString(),
      missCount: 0,
      customWord: surface,
      customReading: reading,
      customMeanings: [meanings]
    };

    saveSRSState();
    updateMasteryMetrics();
    showToast(`Saved "${surface}" to Study Deck`);

    const saveBtn = document.getElementById('popover-save-srs-btn');
    if (saveBtn) saveBtn.classList.add('saved');
    const saveLabel = document.getElementById('popover-save-label');
    if (saveLabel) saveLabel.textContent = 'SAVED IN STUDY DECK';
  }

  // --- WIRE PYQ CONTROLS & LISTENERS ---

  function wirePyqEventListeners() {
    // 1. Primary Sub-mode Pills (Kanji, Grammar, Reading)
    document.querySelectorAll('.pyq-submode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.pyq-submode-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        const sec = btn.getAttribute('data-pyq-section');
        state.pyq.activeSection = sec;

        applyPyqFilters();
        renderPyqArena();
      });
    });

    // 2. Paper Dropdown
    const paperSelect = document.getElementById('pyq-paper-select');
    if (paperSelect) {
      paperSelect.addEventListener('change', (e) => {
        state.pyq.selectedPaper = e.target.value;
        applyPyqFilters();
        renderPyqArena();
      });
    }

    // 3. Kanji SubType Dropdown
    const kanjiSelect = document.getElementById('pyq-kanji-type-select');
    if (kanjiSelect) {
      kanjiSelect.addEventListener('change', (e) => {
        state.pyq.kanjiSubType = e.target.value;
        applyPyqFilters();
        renderPyqArena();
      });
    }

    // 4. Grammar SubType Dropdown
    const grammarSelect = document.getElementById('pyq-grammar-type-select');
    if (grammarSelect) {
      grammarSelect.addEventListener('change', (e) => {
        state.pyq.grammarSubType = e.target.value;
        applyPyqFilters();
        renderPyqArena();
      });
    }

    // 5. Reading SubType Dropdown
    const readingSelect = document.getElementById('pyq-reading-type-select');
    if (readingSelect) {
      readingSelect.addEventListener('change', (e) => {
        state.pyq.readingSubType = e.target.value;
        applyPyqFilters();
        renderPyqArena();
      });
    }

    // 6. Furigana Toggle Switch
    const furiganaBtn = document.getElementById('btn-toggle-furigana');
    if (furiganaBtn) {
      furiganaBtn.addEventListener('click', () => {
        state.pyq.furiganaVisible = !state.pyq.furiganaVisible;
        furiganaBtn.classList.toggle('active', state.pyq.furiganaVisible);
        furiganaBtn.setAttribute('aria-pressed', state.pyq.furiganaVisible ? 'true' : 'false');
        const labelEl = furiganaBtn.querySelector('.switch-label');
        if (labelEl) labelEl.textContent = state.pyq.furiganaVisible ? 'RUBY ON' : 'RUBY OFF';

        const contentEl = document.querySelector('.reading-passage-content');
        if (contentEl) {
          contentEl.classList.toggle('hide-furigana', !state.pyq.furiganaVisible);
        }
      });
    }

    // 7. Popover Close & Actions
    const popoverClose = document.getElementById('popover-close-btn');
    if (popoverClose) {
      popoverClose.addEventListener('click', closeTokenPopover);
    }

    const popoverAudio = document.getElementById('popover-audio-btn');
    if (popoverAudio) {
      popoverAudio.addEventListener('click', () => {
        if (state.pyq.activeToken) {
          speakJapanese(state.pyq.activeToken.surface || state.pyq.activeToken.base);
        }
      });
    }

    const popoverSave = document.getElementById('popover-save-srs-btn');
    if (popoverSave) {
      popoverSave.addEventListener('click', saveTokenToSRS);
    }

    // Close popover on clicking outside
    document.addEventListener('click', (e) => {
      const popover = document.getElementById('token-def-popover');
      if (popover && popover.classList.contains('active')) {
        if (!popover.contains(e.target) && !e.target.closest('.vocab-token')) {
          closeTokenPopover();
        }
      }
    });

    window.resetPyqFilters = function () {
      state.pyq.selectedPaper = 'ALL';
      state.pyq.kanjiSubType = 'ALL';
      state.pyq.grammarSubType = 'ALL';
      state.pyq.readingSubType = 'ALL';
      if (paperSelect) paperSelect.value = 'ALL';
      if (kanjiSelect) kanjiSelect.value = 'ALL';
      if (grammarSelect) grammarSelect.value = 'ALL';
      if (readingSelect) readingSelect.value = 'ALL';
      applyPyqFilters();
      renderPyqArena();
    };
  }

  // ==========================================================================
  // TRANSLATION STUDIO ENGINE (N4 SENTENCES & PASSAGES + CHATBOX EVALUATOR)
  // ==========================================================================

  function escapeTranslateHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateTranslateStatsBadge() {
    const badge = document.getElementById('translate-stats-badge');
    if (!badge) return;
    const count = state.translate.evaluatedCount;
    if (count === 0) {
      badge.textContent = '0 EVALUATED • AVG —';
      return;
    }
    const sum = state.translate.scoreHistory.reduce((a, b) => a + b, 0);
    const avg = Math.round(sum / state.translate.scoreHistory.length);
    badge.textContent = `${count} EVALUATED • AVG ${avg}%`;
  }

  function generateNewTranslatePrompt() {
    if (!window.JLPT_TRANSLATOR) {
      console.warn('JLPT_TRANSLATOR not loaded');
      return;
    }

    const promptObj = window.JLPT_TRANSLATOR.generatePrompt(state.translate.mode);
    state.translate.currentPrompt = promptObj;
    renderTranslatePrompt();
    resetTranslateChatThread(promptObj);
  }

  function renderTranslatePrompt() {
    const promptObj = state.translate.currentPrompt;
    const sourceEl = document.getElementById('translate-source-text');
    const modeBadge = document.getElementById('translate-mode-badge');
    const topicBadge = document.getElementById('translate-topic-badge');
    const kanjiCountBadge = document.getElementById('translate-kanji-count-badge');

    if (!promptObj || !sourceEl) return;

    if (modeBadge) {
      modeBadge.textContent = promptObj.mode === 'passage'
        ? `TOUGHER • ${promptObj.sentences.length}-SENTENCE PASSAGE`
        : 'EASY • SINGLE SENTENCE';
    }
    if (topicBadge) {
      topicBadge.textContent = (promptObj.topic || 'N4 GRAMMAR').toUpperCase();
    }
    if (kanjiCountBadge) {
      kanjiCountBadge.textContent = `${(promptObj.kanjiDetails || []).length} TARGET KANJI`;
    }

    sourceEl.classList.toggle('hide-furigana', !state.translate.furiganaVisible);

    if (window.JLPT_TOKENIZER) {
      sourceEl.innerHTML = window.JLPT_TOKENIZER.renderPassageHTML(promptObj.jp);
      sourceEl.querySelectorAll('.vocab-token').forEach(token => {
        token.addEventListener('click', (e) => {
          e.stopPropagation();
          openTokenPopover(token);
        });
        token.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openTokenPopover(token);
          }
        });
      });
    } else {
      sourceEl.textContent = promptObj.jp;
    }
  }

  function resetTranslateChatThread(promptObj) {
    const thread = document.getElementById('translate-chat-thread');
    const input = document.getElementById('translate-input');
    if (input) input.value = '';
    if (!thread) return;

    const isPassage = promptObj.mode === 'passage';
    thread.innerHTML = `
      <div class="chat-msg chat-msg-system">
        <span class="chat-msg-label">TRANSLATION PROMPT • ${isPassage ? 'PARAGRAPH MODE' : 'SENTENCE MODE'}</span>
        <div class="chat-bubble">
          ${isPassage
            ? `Read all <strong>${promptObj.sentences.length} sentences</strong> above carefully and type your full English translation below. The evaluator checks meaning, N4 grammar nuances, and each sentence individually.`
            : `Translate the Japanese sentence above into natural English below. Click any Japanese word above if you need a reading or meaning hint before submitting.`}
        </div>
      </div>`;
  }

  function appendTranslateUserBubble(userText) {
    const thread = document.getElementById('translate-chat-thread');
    if (!thread) return;

    const msgEl = document.createElement('div');
    msgEl.className = 'chat-msg chat-msg-user';
    msgEl.innerHTML = `
      <span class="chat-msg-label">YOUR TRANSLATION</span>
      <div class="chat-bubble">${escapeTranslateHtml(userText).replace(/\n/g, '<br>')}</div>`;
    thread.appendChild(msgEl);
    thread.scrollTop = thread.scrollHeight;
  }

  function appendTranslateEvaluationBubble(evalResult) {
    const thread = document.getElementById('translate-chat-thread');
    if (!thread) return;

    const msgEl = document.createElement('div');
    msgEl.className = 'chat-msg chat-msg-eval';

    if (evalResult.error) {
      msgEl.innerHTML = `
        <span class="chat-msg-label">EVALUATOR NOTICE</span>
        <div class="chat-msg-system">
          <div class="chat-bubble">${escapeTranslateHtml(evalResult.error)}</div>
        </div>`;
      thread.appendChild(msgEl);
      thread.scrollTop = thread.scrollHeight;
      return;
    }

    const sentencesHtml = evalResult.sentenceResults.map(sr => {
      const statusLabel = sr.status === 'accurate' ? 'ACCURATE' :
                          sr.status === 'partial' ? 'PARTIAL' : 'MISSED';

      const matchedChips = (sr.matchedLabels || []).map(l =>
        `<span class="concept-pill matched">MATCHED: ${escapeTranslateHtml(l)}</span>`
      ).join('');

      const missedChips = (sr.missedLabels || []).map(l =>
        `<span class="concept-pill missed">MISSED: ${escapeTranslateHtml(l)}</span>`
      ).join('');

      const kanjiChipsHtml = (sr.kanjiDetails || []).map(kd => `
        <button type="button" class="eval-kanji-chip" data-kanji-id="${escapeTranslateHtml(kd.id)}" title="Inspect Kanji Flashcard">
          <span class="k-char">${escapeTranslateHtml(kd.character)}</span>
          <span class="k-meta">${escapeTranslateHtml(kd.kunyomi || kd.onyomi || '')} — ${escapeTranslateHtml(kd.meanings)}</span>
        </button>`
      ).join('');

      return `
        <div class="eval-sentence-card">
          <div class="eval-sentence-head">
            <div class="eval-sentence-badges">
              <span class="pyq-badge">SENTENCE ${sr.index}</span>
              <span class="eval-status-pill ${sr.status}">${statusLabel} • ${sr.score}%</span>
            </div>
            <button type="button" class="pyq-audio-action-btn" data-eval-audio="${encodeURIComponent(sr.jp)}" title="Pronounce Sentence">
              <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>

          <div>
            <div class="eval-jp-line">${escapeTranslateHtml(sr.jp)}</div>
            <div class="eval-reading-line">${escapeTranslateHtml(sr.reading)}</div>
          </div>

          <div class="eval-ref-translation">
            <strong>REFERENCE TRANSLATION</strong>
            <div>${escapeTranslateHtml(sr.en)}</div>
            ${sr.altEn ? `<div style="font-size:0.82rem;color:var(--text-secondary);margin-top:3px;">Alt: ${escapeTranslateHtml(sr.altEn)}</div>` : ''}
          </div>

          ${sr.polarityAlert ? `<div class="eval-polarity-alert">${escapeTranslateHtml(sr.polarityAlert)}</div>` : ''}

          <div class="eval-concept-pills">
            ${matchedChips}${missedChips}
          </div>

          <div class="eval-grammar-box">
            <div class="eval-grammar-title">GRAMMAR: ${escapeTranslateHtml(sr.grammarPoint)}</div>
            <div class="eval-explanation-text">${escapeTranslateHtml(sr.grammarExplanation)}</div>
            <div class="eval-explanation-text" style="margin-top:4px;color:var(--text-primary);"><strong>Breakdown:</strong> ${escapeTranslateHtml(sr.explanation)}</div>
          </div>

          ${kanjiChipsHtml ? `
            <div style="display:flex;flex-direction:column;gap:6px;">
              <span style="font-family:var(--font-mono);font-size:0.66rem;letter-spacing:0.1em;color:var(--text-muted);text-transform:uppercase;">KANJI USED IN THIS SENTENCE (CLICK TO INSPECT):</span>
              <div class="eval-kanji-row">${kanjiChipsHtml}</div>
            </div>` : ''}
        </div>`;
    }).join('');

    const isHigh = evalResult.overallScore >= 75;
    msgEl.innerHTML = `
      <span class="chat-msg-label">EVALUATION REPORT</span>
      <div class="eval-result-card">
        <div class="eval-score-banner">
          <div class="eval-score-left">
            <span class="eval-score-number ${isHigh ? 'high' : ''}">${evalResult.overallScore}%</span>
            <div class="eval-verdict-block">
              <span class="eval-verdict-title">${escapeTranslateHtml(evalResult.verdict)}</span>
              <span class="eval-summary-note">${escapeTranslateHtml(evalResult.summaryNote)}</span>
            </div>
          </div>
          <button type="button" class="btn-pyq-next btn-eval-next-prompt">NEXT PROMPT &rarr;</button>
        </div>

        <div class="eval-sentences-list">
          ${sentencesHtml}
        </div>
      </div>`;

    thread.appendChild(msgEl);

    // Wire audio replay buttons inside evaluation cards
    msgEl.querySelectorAll('[data-eval-audio]').forEach(btn => {
      btn.addEventListener('click', () => {
        const text = decodeURIComponent(btn.getAttribute('data-eval-audio'));
        speakJapanese(text);
      });
    });

    // Wire clickable Kanji inspection chips
    msgEl.querySelectorAll('.eval-kanji-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const kId = chip.getAttribute('data-kanji-id');
        const kObj = state.kanjiMap.get(kId);
        if (kObj) openInspectionModal(kObj);
      });
    });

    // Wire Next Prompt button inside card
    const nextBtn = msgEl.querySelector('.btn-eval-next-prompt');
    if (nextBtn) {
      nextBtn.addEventListener('click', generateNewTranslatePrompt);
    }

    // Scroll cleanly to the top of this evaluation report so the score banner is immediately visible
    thread.scrollTo({
      top: Math.max(0, msgEl.offsetTop - thread.offsetTop - 12),
      behavior: 'smooth'
    });
  }

  function handleTranslateSubmit(e) {
    if (e) e.preventDefault();
    const input = document.getElementById('translate-input');
    if (!input || !window.JLPT_TRANSLATOR || !state.translate.currentPrompt) return;

    const userText = input.value.trim();
    if (!userText) {
      showToast('Type your English translation first.');
      return;
    }

    appendTranslateUserBubble(userText);
    const result = window.JLPT_TRANSLATOR.evaluateTranslation(state.translate.currentPrompt, userText);
    appendTranslateEvaluationBubble(result);

    if (!result.error) {
      state.translate.evaluatedCount += 1;
      state.translate.scoreHistory.push(result.overallScore);
      updateTranslateStatsBadge();
      input.value = '';
    }
  }

  function wireTranslateEventListeners() {
    // Mode toggle pills: Sentence vs Passage
    document.querySelectorAll('.translate-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-translate-mode');
        if (!mode || mode === state.translate.mode) return;
        state.translate.mode = mode;

        document.querySelectorAll('.translate-mode-btn').forEach(b => {
          const isAct = b.getAttribute('data-translate-mode') === mode;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });

        generateNewTranslatePrompt();
      });
    });

    // Furigana toggle
    const furiBtn = document.getElementById('btn-translate-furigana');
    if (furiBtn) {
      furiBtn.addEventListener('click', () => {
        state.translate.furiganaVisible = !state.translate.furiganaVisible;
        furiBtn.classList.toggle('active', state.translate.furiganaVisible);
        furiBtn.setAttribute('aria-pressed', state.translate.furiganaVisible ? 'true' : 'false');
        const label = furiBtn.querySelector('.switch-label');
        if (label) label.textContent = state.translate.furiganaVisible ? 'RUBY ON' : 'RUBY OFF';
        const srcEl = document.getElementById('translate-source-text');
        if (srcEl) srcEl.classList.toggle('hide-furigana', !state.translate.furiganaVisible);
      });
    }

    // Audio playback
    const audioBtn = document.getElementById('btn-translate-audio');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        if (state.translate.currentPrompt && state.translate.currentPrompt.jp) {
          speakJapanese(state.translate.currentPrompt.jp);
        }
      });
    }

    // Generate New Prompt
    const newBtn = document.getElementById('btn-translate-new');
    if (newBtn) {
      newBtn.addEventListener('click', generateNewTranslatePrompt);
    }

    // Clear input
    const clearBtn = document.getElementById('btn-translate-clear-chat');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        const input = document.getElementById('translate-input');
        if (input) {
          input.value = '';
          input.focus();
        }
      });
    }

    // Chatbox form submit
    const form = document.getElementById('translate-chat-form');
    if (form) {
      form.addEventListener('submit', handleTranslateSubmit);
    }

    // Enter to submit (Shift+Enter for newline)
    const textarea = document.getElementById('translate-input');
    if (textarea) {
      textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleTranslateSubmit(e);
        }
      });
    }
  }

  // ==========================================================================
  // NAVIGATION & VIEW SWITCHING
  // ==========================================================================

  function switchView(viewName) {
    if (state.currentView === viewName) return;

    state.currentView = viewName;

    // Update pill buttons
    document.querySelectorAll('.nav-pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });

    // Update pane visibility
    document.querySelectorAll('.view-pane').forEach(pane => {
      pane.classList.remove('active');
    });

    const targetPane = document.getElementById(`view-${viewName}`);
    if (targetPane) {
      targetPane.classList.add('active');
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Always restore user-chosen polarity when switching views (prevents Home scroll-observer dark bleed)
    document.documentElement.setAttribute('data-theme', state.theme);

    // Hide docked tab while actively inside Quiz or Translate view to declutter mobile viewports
    const dockedJump = document.getElementById('docked-quiz-jump');
    if (dockedJump) {
      dockedJump.style.display = (viewName === 'quiz' || viewName === 'translate') ? 'none' : '';
    }

    // Close floating definition popover on view switch
    closeTokenPopover();

    // Handle view-specific initializations
    if (viewName === 'home') {
      document.documentElement.setAttribute('data-theme', state.theme);
    } else if (viewName === 'quiz') {
      if (!state.quiz.currentQuestion) {
        generateNextQuestion();
      } else {
        renderQuizArena();
      }
    } else if (viewName === 'pastpapers') {
      renderPyqArena();
    } else if (viewName === 'translate') {
      if (!state.translate.currentPrompt) {
        generateNewTranslatePrompt();
      }
    } else if (viewName === 'library') {
      renderLibrary();
    }
  }

  // ==========================================================================
  // KEYBOARD SHORTCUTS
  // ==========================================================================

  function initKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      // Don't trigger when user is typing in search or inputs
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        return;
      }

      // Escape closes modals & popovers
      if (e.key === 'Escape') {
        closeInspectionModal();
        closeInterventionModal();
        closeSettingsDrawer();
        closeTokenPopover();
        return;
      }

      // Translation Studio Shortcuts
      if (state.currentView === 'translate') {
        if ((e.key === 'r' || e.key === 'R') && state.translate.currentPrompt) {
          speakJapanese(state.translate.currentPrompt.jp);
        }
        return;
      }

      // Past Paper Shortcuts
      if (state.currentView === 'pastpapers') {
        if (state.pyq.activeSection === 'kanji') {
          const item = state.pyq.filteredKanji[state.pyq.kanjiIndex];
          if (item) {
            if (['1', '2', '3', '4'].includes(e.key) && !state.pyq.kanjiAnswered) {
              const idx = parseInt(e.key, 10) - 1;
              if (idx >= 0 && idx < item.options.length) {
                handlePyqKanjiAnswer(idx);
              }
            }
            if (e.key === 'r' || e.key === 'R') {
              speakJapanese(item.prompt || item.targetWord);
            }
            if ((e.key === ' ' || e.key === 'Enter') && state.pyq.kanjiAnswered) {
              e.preventDefault();
              changePyqKanji(1);
            }
          }
        } else if (state.pyq.activeSection === 'grammar') {
          const item = state.pyq.filteredGrammar[state.pyq.grammarIndex];
          if (item && item.subType === 'sentence_grammar') {
            if (['1', '2', '3', '4'].includes(e.key) && !state.pyq.grammarAnswered) {
              const idx = parseInt(e.key, 10) - 1;
              if (idx >= 0 && idx < item.options.length) {
                handlePyqGrammarAnswer(idx);
              }
            }
            if (e.key === 'r' || e.key === 'R') {
              speakJapanese(item.prompt);
            }
            if ((e.key === ' ' || e.key === 'Enter') && state.pyq.grammarAnswered) {
              e.preventDefault();
              changePyqGrammar(1);
            }
          }
        }
      }

      // Quiz Shortcuts (Only when quiz view is active)
      if (state.currentView === 'quiz') {
        const q = state.quiz.currentQuestion;
        if (!q) return;

        // 1-4 Choice selection
        if (['1', '2', '3', '4'].includes(e.key) && !state.quiz.hasAnswered) {
          const idx = parseInt(e.key, 10) - 1;
          if (idx >= 0 && idx < q.choices.length) {
            handleQuizAnswer(idx);
          }
        }

        // R key: Replay audio pronunciation
        if (e.key === 'r' || e.key === 'R') {
          if (q.speakAudioText) {
            speakJapanese(q.speakAudioText);
          }
        }

        // Space or Enter: Advance to next question
        if ((e.key === ' ' || e.key === 'Enter') && state.quiz.hasAnswered) {
          e.preventDefault();
          generateNextQuestion();
        }
      }
    });
  }

  // ==========================================================================
  // EVENT LISTENERS & WIRING
  // ==========================================================================

  function wireEventListeners() {
    // Nav Pills
    document.querySelectorAll('.nav-pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        switchView(view);
      });
    });

    // Brand link to home
    const brandHome = document.getElementById('brand-home-link');
    if (brandHome) {
      brandHome.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('home');
      });
    }

    // Right-edge Docked Quick Tab (Mastery Jump to Quiz)
    const dockedJump = document.getElementById('docked-quiz-jump');
    if (dockedJump) {
      dockedJump.addEventListener('click', () => {
        switchView('quiz');
      });
    }

    // Hero CTA button
    const heroBtn = document.getElementById('hero-btn-begin');
    if (heroBtn) {
      heroBtn.addEventListener('click', () => {
        switchView('quiz');
      });
    }

    // Theme Toggle
    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', state.theme);
        saveSettings();
      });
    }

    // Settings Drawer Open / Close
    const openSettingsBtn = document.getElementById('btn-open-settings');
    const closeSettingsBtn = document.getElementById('settings-close-btn');
    const settingsDrawer = document.getElementById('settings-drawer');

    if (openSettingsBtn) openSettingsBtn.addEventListener('click', openSettingsDrawer);
    if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeSettingsDrawer);
    if (settingsDrawer) {
      settingsDrawer.addEventListener('click', (e) => {
        if (e.target === settingsDrawer) closeSettingsDrawer();
      });
    }

    // Modal Close
    const closeModalBtn = document.getElementById('modal-close-btn');
    const modalBackdrop = document.getElementById('tile-inspection-modal');
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeInspectionModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) closeInspectionModal();
      });
    }

    // Intervention Modal Close
    const closeInterventionBtn = document.getElementById('intervention-close-btn');
    const interventionBackdrop = document.getElementById('intervention-modal');
    if (closeInterventionBtn) closeInterventionBtn.addEventListener('click', closeInterventionModal);
    if (interventionBackdrop) {
      interventionBackdrop.addEventListener('click', (e) => {
        if (e.target === interventionBackdrop) closeInterventionModal();
      });
    }

    // Quiz Scope Selector (All vs Weakness Sanctuary)
    const modeAllBtn = document.getElementById('btn-quiz-mode-all');
    const modeWeakBtn = document.getElementById('btn-quiz-mode-weak');

    function setQuizPracticeScope(scope) {
      state.quiz.practiceScope = scope;
      if (modeAllBtn) modeAllBtn.classList.toggle('active', scope === 'all');
      if (modeWeakBtn) modeWeakBtn.classList.toggle('active', scope === 'weak');
      saveSettings();

      const poolEl = document.getElementById('quiz-pool-indicator');
      if (poolEl) {
        const { kanjis } = getEligibleItems();
        poolEl.textContent = scope === 'weak' 
          ? `WEAKNESS QUEUE: ${kanjis.length} TARGETS` 
          : `POOL: ${kanjis.length} ELIGIBLE TARGETS`;
      }

      generateNextQuestion();
    }

    if (modeAllBtn) modeAllBtn.addEventListener('click', () => setQuizPracticeScope('all'));
    if (modeWeakBtn) modeWeakBtn.addEventListener('click', () => setQuizPracticeScope('weak'));

    // Threshold Setting Pills in Drawer
    document.querySelectorAll('.threshold-pill-btn').forEach(btn => {
      const val = parseInt(btn.getAttribute('data-threshold'), 10);
      btn.classList.toggle('active', val === state.interventionThreshold);
      btn.addEventListener('click', () => {
        document.querySelectorAll('.threshold-pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.interventionThreshold = val;
        saveSettings();
        showToast(`Writing intervention threshold set to ${val} misses.`);
      });
    });

    // Audio Speed Slider in Settings
    const speedSlider = document.getElementById('setting-tts-speed');
    const speedLabel = document.getElementById('setting-tts-speed-val');
    if (speedSlider && speedLabel) {
      speedSlider.value = state.audioSpeed;
      speedLabel.textContent = `${state.audioSpeed}x`;
      speedSlider.addEventListener('input', (e) => {
        state.audioSpeed = parseFloat(e.target.value);
        speedLabel.textContent = `${state.audioSpeed}x`;
        saveSettings();
      });
    }

    // Export / Import / Reset in Settings
    const exportBtn = document.getElementById('btn-export-backup');
    const importBtn = document.getElementById('btn-trigger-import');
    const importInput = document.getElementById('input-import-backup');
    const resetBtn = document.getElementById('btn-reset-data');

    if (exportBtn) exportBtn.addEventListener('click', exportBackupJSON);
    if (importBtn && importInput) {
      importBtn.addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          importBackupJSON(e.target.files[0]);
        }
      });
    }
    if (resetBtn) resetBtn.addEventListener('click', resetProgress);

    // Quiz Checkboxes Config
    ['readings', 'meanings', 'fillblank', 'sentence'].forEach(mode => {
      const chk = document.getElementById(`mode-chk-${mode}`);
      if (chk) {
        chk.checked = state.quiz.activeModes.includes(mode);
        chk.addEventListener('change', () => {
          if (chk.checked) {
            if (!state.quiz.activeModes.includes(mode)) state.quiz.activeModes.push(mode);
          } else {
            state.quiz.activeModes = state.quiz.activeModes.filter(m => m !== mode);
          }
          saveSettings();
          generateNextQuestion();
        });
      }
    });

    // Quiz Set Filter Buttons
    document.querySelectorAll('.set-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.set-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.quiz.activeSet = btn.getAttribute('data-quiz-set');
        saveSettings();

        // Update pool count indicator
        const poolEl = document.getElementById('quiz-pool-indicator');
        if (poolEl) {
          const { kanjis } = getEligibleItems();
          poolEl.textContent = `POOL: ${kanjis.length} ELIGIBLE TARGETS`;
        }

        generateNextQuestion();
      });
    });

    // Library Controls
    const libSearch = document.getElementById('library-search-input');
    if (libSearch) {
      libSearch.addEventListener('input', (e) => {
        state.library.searchQuery = e.target.value;
        renderLibrary();
      });
    }

    document.querySelectorAll('.library-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.library-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.library.type = btn.getAttribute('data-lib-type');
        renderLibrary();
      });
    });

    const libSetSelect = document.getElementById('library-set-select');
    if (libSetSelect) {
      libSetSelect.addEventListener('change', (e) => {
        state.library.setFilter = e.target.value;
        renderLibrary();
      });
    }

    const libStatusSelect = document.getElementById('library-status-select');
    if (libStatusSelect) {
      libStatusSelect.addEventListener('change', (e) => {
        state.library.statusFilter = e.target.value;
        renderLibrary();
      });
    }
  }

  // ==========================================================================
  // INITIALIZATION
  // ==========================================================================

  function initApp() {
    // 1. Ingest Data from window.JLPT_DATA
    if (!window.JLPT_DATA || !window.JLPT_DATA.sets) {
      console.error('JLPT_DATA not loaded!');
      return;
    }

    state.rawDataset = window.JLPT_DATA;
    const sets = window.JLPT_DATA.sets;

    // Ingest all kanji and vocab across Sets A, B, and C
    ['A', 'B', 'C'].forEach(setKey => {
      const setObj = sets[setKey];
      if (!setObj) return;

      if (Array.isArray(setObj.kanji)) {
        setObj.kanji.forEach(k => {
          state.kanjiList.push(k);
          state.kanjiMap.set(k.id, k);
        });
      }

      if (Array.isArray(setObj.vocabulary)) {
        setObj.vocabulary.forEach(v => {
          state.vocabList.push(v);
          state.vocabMap.set(v.id, v);
        });
      }
    });

    // Build bi-directional relationship maps
    state.vocabList.forEach(v => {
      const matchedIds = v.matchedKanjiIds || [];
      const kanjisForVocab = [];
      matchedIds.forEach(kId => {
        const kanjiObj = state.kanjiMap.get(kId);
        if (kanjiObj) {
          kanjisForVocab.push(kanjiObj);
          if (!state.kanjiToVocab.has(kId)) {
            state.kanjiToVocab.set(kId, []);
          }
          state.kanjiToVocab.get(kId).push(v);
        }
      });
      state.vocabToKanji.set(v.id, kanjisForVocab);
    });

    // 2. Load settings and persistent SRS state
    loadSettings();
    document.documentElement.setAttribute('data-theme', state.theme);
    loadSRSState();

    // 3. Update exam countdown, mastery & weakness counts
    updateCountdown();
    updateMasteryMetrics();
    updateQuizScopeCounts();

    // Set initial practice scope pill
    if (state.quiz.practiceScope === 'weak') {
      const modeAllBtn = document.getElementById('btn-quiz-mode-all');
      const modeWeakBtn = document.getElementById('btn-quiz-mode-weak');
      if (modeAllBtn) modeAllBtn.classList.remove('active');
      if (modeWeakBtn) modeWeakBtn.classList.add('active');
    }

    // 4. Initialize interactions
    initCustomCursor();
    initLiquidCanvas();
    initScrollPolarity();
    initKeyboardShortcuts();
    wireEventListeners();
    initPastPapersData();
    wirePyqEventListeners();
    wireTranslateEventListeners();

    console.log(`lastresort initialized. ${state.kanjiList.length} Kanji, ${state.vocabList.length} Vocabulary loaded.`);
  }

  // DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }

})();
