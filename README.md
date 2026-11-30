# lastresort

An intentional, distraction-free study space created for passing the JLPT N4 examination.

Built entirely with standard web standards (vanilla JavaScript, modern CSS, and semantic HTML5), `lastresort` eliminates gamification traps, cartoon mascots, notification spam, and visual noise in favor of a focused, editorial study environment.

---

## Why this exists

Most modern language learning applications rely heavily on streaks, badges, sound effects, and isolated multiple-choice cards. While they feel rewarding in short bursts, they often fail when preparing for the actual structure of official exams.

`lastresort` was built with a few distinct priorities:

1. **Context Over Isolation**: Real exams do not test kanji in a vacuum. Characters appear inside natural Japanese sentences with grammatical markers and okurigana.
2. **Physical Writing Intervention**: Digital recognition can easily create a false sense of mastery. When an item is missed repeatedly, the app prompts you to pick up a physical pen and write the character by hand before proceeding.
3. **Authentic Exam Practice**: Dedicated practice modes modeled directly after past JLPT N4 papers, covering kanji readings, orthography, sentence composition with star ordering, and multi-paragraph reading comprehension.
4. **Quiet Aesthetics**: An editorial design system inspired by traditional Japanese print and washi textures—warm off-white canvas, subtle sakura accents, sumi ink typography, architectural hairlines, and zero emojis.

---

## Key Features

### 1. Spaced Repetition Core (`QUIZ`)
* **Kanji & Vocabulary Pools**: 293 Kanji and 179 core vocabulary entries categorized into Set A (N5 foundations), Set B (N4 core), and Set C (high-frequency priority).
* **Multi-Mode Selector**: Combine any set of drill types simultaneously:
  * On'yomi and Kun'yomi reading recall
  * English to Japanese & Japanese to English meanings
  * Compound word fill-in-the-blank
  * Contextual sentence questions
* **Weakness Sanctuary**: Dedicated review filter isolating frequently missed characters so you can drill difficult items until retention stabilizes.

### 2. Previous Exam Practice (`EXAM PYQ`)
* **Kanji Practice (問題 1 & 問題 2)**: Practice reading identification and correct orthography within full sentences. Displays immediate feedback and links directly to each character's flashcard.
* **Grammar Practice (問題 1 & 問題 2)**:
  * *Fill-in-the-blank*: Contextual particle and conjugation selection.
  * *Sentence Composition (★ Star Ordering)*: An interactive 4-slot sentence construction interface. Rearrange scrambled fragments and identify which element lands on the star position.
* **Reading Comprehension (読解 問題 3–6)**:
  * Short, medium, and cloze passages alongside information retrieval tables.
  * Side-by-side passage and question view on larger screens, automatically adapting to a stacked layout on mobile devices.

### 3. Click-to-Define Passage Reader
* **Morphological Tokenizer**: Japanese text in reading passages is segmented into clickable word tokens.
* **Instant Definitions**: Clicking any word opens an anchored card (or bottom sheet on mobile) displaying dictionary base form, hiragana reading, part of speech, and English definitions.
* **Save to Study Deck**: Add new or unfamiliar words encountered during reading directly into your personal review queue with one click.
* **Furigana Switch**: Toggle ruby text above kanji on or off to test your reading ability without relying on hints.

### 4. Audio & Local Persistence
* **Speech Synthesis**: Native Japanese pronunciation playback using the Web Speech API with adjustable speed controls.
* **Offline-First Storage**: Progress, intervals, and error metrics are stored locally in your browser via `localStorage`.
* **Data Portability**: Full JSON backup export and import to keep your study data safe or migrate between computers.

---

## Project Structure

```
lastresort/
├── index.html                           # Main application layout and interface
├── styles.css                           # Japanese minimalist design system
├── app.js                               # Core application logic, quiz engine & navigation
├── tokenizer.js                         # Japanese morphological tokenizer & dictionary
├── past_papers.js                       # Structured past paper dataset
├── data.js                              # Canonical kanji & vocabulary dataset
├── jlpt_n4_kanji_vocab_sets_abc.json    # Source JSON for kanji and vocabulary
├── jlpt_n4_past_papers.json             # Source JSON for exam papers
├── .gitignore                           # Git ignore rules
├── .gitattributes                      # Line ending normalization
└── README.md                            # Documentation
```

---

## Getting Started

Because `lastresort` is built without build tools, compilers, or heavy node dependencies, running it is completely straightforward.

### Option 1: Open Directly
Double-click `index.html` or open it inside any modern browser (Chrome, Firefox, Safari, Edge).

### Option 2: Local Static Server
If you prefer running through a local development server:

```bash
# Using Python 3
python -m http.server 8000

# Or using Node.js
npx serve .
```

Then visit `http://localhost:8000` in your browser.

---

## Keyboard Navigation

| Key | Action |
| :--- | :--- |
| `1` – `4` | Select answer options |
| `R` | Replay Japanese audio pronunciation |
| `Space` / `Enter` | Advance to the next question |
| `Escape` | Close inspection modal or token definition |

---

## License

This project is open source and available under the MIT License.
