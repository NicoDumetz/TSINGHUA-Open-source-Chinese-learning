import HanziWriter, { type CharacterJson } from "hanzi-writer";
import { characterKey, type LessonVocabulary, type WritingMode } from "./domain";
import { progress, recordWriting } from "./progress";
import { getLanguage, wordText } from "./i18n";
import { allVocabulary, lessonById } from "./lessons";

const cache = new Map<string, CharacterJson>();
const FINAL_EXAM_SELECTION_KEY = "tsinghua-final-exam-selected-words-v1";
const target = document.createElement("div");
target.className = "writing-target";
target.setAttribute("aria-label", "Zone de tracé du caractère");
let writer: HanziWriter | undefined;
let activeContainer: HTMLElement | null = null;
let generation = 0;
let wordIndex = 0;
let characterIndex = 0;
let words: readonly LessonVocabulary[] = [];
let selectedWordIds = new Set<string>();
let finalExamMode = false;
let mode: "observe" | WritingMode = "observe";
let hidePinyinInMemory = false;
let showFinalCharacters = false;
let showFinalPinyin = false;
let typedPinyin = "";
let pinyinFeedback: "correct" | "incorrect" | null = null;
let resizeObserver: ResizeObserver | undefined;

function randomCharacterTarget() {
  const pool = practicePool();
  const choices =
    pool.length > 1
      ? pool.filter(
          (item) =>
            item.wordIndex !== wordIndex ||
            item.characterIndex !== characterIndex,
        )
      : pool;
  return choices[Math.floor(Math.random() * choices.length)];
}

function writingWordId(word: LessonVocabulary) {
  return `${word.lessonId}:${word.hanzi}`;
}

function writingCharacters(word: LessonVocabulary) {
  return [...word.hanzi].filter((character) => /[\u3400-\u9fff]/u.test(character));
}

function saveFinalExamSelection() {
  try {
    localStorage.setItem(FINAL_EXAM_SELECTION_KEY, JSON.stringify([...selectedWordIds]));
  } catch {
    // Keep the practice usable when browser storage is unavailable or full.
  }
}

function loadFinalExamSelection(allWords: readonly LessonVocabulary[]) {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(FINAL_EXAM_SELECTION_KEY) || "null");
    if (!Array.isArray(stored)) return new Set(allWords.map(writingWordId));
    const available = new Set(allWords.map(writingWordId));
    const valid = stored.filter((id): id is string => typeof id === "string" && available.has(id));
    return valid.length ? new Set(valid) : new Set(allWords.map(writingWordId));
  } catch {
    return new Set(allWords.map(writingWordId));
  }
}

function selectedWordCountLabel() {
  return selectedWordIds.size === 1
    ? "1 mot sélectionné"
    : `${selectedWordIds.size} mots sélectionnés`;
}

function practicePool() {
  return words.flatMap((word, wordIndex) =>
    writingCharacters(word).flatMap((char, characterIndex) =>
      selectedWordIds.has(writingWordId(word)) ? [{ wordIndex, characterIndex }] : [],
    ),
  );
}

const tonedVowels: Record<string, string[]> = {
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

function convertToneNumbers(value: string) {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/([a-züv]+)([1-5])/g, (_match, rawSyllable: string, rawTone: string) => {
      const syllable = rawSyllable.replace(/v/g, "ü");
      const tone = Number(rawTone);
      if (tone === 5) return syllable;
      let vowelIndex = syllable.indexOf("a");
      if (vowelIndex < 0) vowelIndex = syllable.indexOf("e");
      if (vowelIndex < 0 && syllable.includes("ou")) vowelIndex = syllable.indexOf("o");
      if (vowelIndex < 0) {
        for (let index = syllable.length - 1; index >= 0; index--) {
          if ("aeiouü".includes(syllable[index])) { vowelIndex = index; break; }
        }
      }
      if (vowelIndex < 0) return syllable;
      const vowel = syllable[vowelIndex];
      const marked = tonedVowels[vowel]?.[tone - 1];
      return marked ? `${syllable.slice(0, vowelIndex)}${marked}${syllable.slice(vowelIndex + 1)}` : syllable;
    })
    .replace(/v/g, "ü");
}

function normalizeTypedPinyin(value: string) {
  return convertToneNumbers(value)
    .replace(/\s*\/\s*/g, "/")
    .replace(/[()（）\-…⋯]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesPinyin(input: string, expected: string) {
  const normalizedInput = normalizeTypedPinyin(input);
  return expected.split("/").some((candidate) =>
    normalizeTypedPinyin(candidate).replace(/\s/g, "") === normalizedInput.replace(/\s/g, ""),
  );
}

function resetPinyinAttempt() {
  typedPinyin = "";
  pinyinFeedback = null;
}

function escapeAttribute(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

function wordOptionLabel(word: LessonVocabulary) {
  const meaning = wordText(word, getLanguage()).meaning;
  if (mode === "memory") return hidePinyinInMemory ? meaning : `${word.pinyin} — ${meaning}`;
  return `${word.hanzi} · ${word.pinyin} — ${meaning}`;
}

export function unmountWriting() {
  generation++;
  activeContainer = null;
  writer?.cancelQuiz();
  void writer?.pauseAnimation();
  resizeObserver?.disconnect();
  target.remove();
}

export function mountWriting(
  container: HTMLElement,
  selectedWords: readonly LessonVocabulary[],
  initialWord = 0,
  examMode = false,
) {
  activeContainer = container;
  words = selectedWords;
  finalExamMode = examMode;
  selectedWordIds = examMode
    ? loadFinalExamSelection(selectedWords)
    : new Set(selectedWords.map(writingWordId));
  hidePinyinInMemory = examMode;
  showFinalCharacters = false;
  showFinalPinyin = false;
  typedPinyin = "";
  pinyinFeedback = null;
  wordIndex = Math.min(initialWord, Math.max(0, words.length - 1));
  characterIndex = 0;
  mode = examMode ? "memory" : "observe";
  draw();
}

function draw() {
  const container = activeContainer;
  if (!container) return;
  const token = ++generation;
  writer?.cancelQuiz();
  void writer?.pauseAnimation();
  resizeObserver?.disconnect();
  target.remove();
  target.style.visibility = "hidden";
  const pool = practicePool();
  if (pool.length) {
    const currentIsSelected = selectedWordIds.has(writingWordId(words[wordIndex]));
    if (!currentIsSelected) {
      wordIndex = pool[0].wordIndex;
      characterIndex = pool[0].characterIndex;
    }
  }
  const word = words[wordIndex];
  const localizedWord = wordText(word, getLanguage());
  const letters = writingCharacters(word);
  const char = letters[characterIndex];
  const wordsByLesson = new Map<string, LessonVocabulary[]>();
  for (const item of words) {
    const group = wordsByLesson.get(item.lessonId) || [];
    group.push(item);
    wordsByLesson.set(item.lessonId, group);
  }
  const finalWordsByLesson = new Map<string, LessonVocabulary[]>();
  const finalWordsByTopic = new Map<string, LessonVocabulary[]>();
  const finalWordsByPersonalList = new Map<string, LessonVocabulary[]>();
  if (finalExamMode) {
    const personalReviewWords = new Set(["学校", "教学", "专业", "国际", "关系", "研究生", "现代", "文学", "卫生间", "电影院", "车棚", "南边", "西边", "旁边", "楼上", "就是", "请问", "对不起", "知道", "没关系", "不用谢", "欢迎", "玩儿", "见", "可是", "没问题", "听说", "有名", "当然", "来", "太……了", "名字", "姓", "杂志", "时候", "一会儿", "事", "钥匙", "桌子", "第", "朋友"]);
    const supplementalReviewWords = new Set(["前边", "外边", "小时", "分钟", "昨天", "中午"]);
    const topicDefinitions: readonly [string, ReadonlySet<string>][] = [
      ["1. Positions et directions", new Set(["北边", "南边", "东边", "西边", "左边", "右边", "上边", "下边", "后边", "前边", "外边", "里边", "外", "前", "后", "里", "上", "下", "旁边", "这儿", "那儿"])],
      ["2. Lieux et bâtiments", new Set(["图书馆", "学校", "办公楼", "教学楼", "教室", "宿舍", "卫生间", "大学", "电影院", "车棚", "楼", "楼上", "楼下"])],
      ["3. Temps et horaires", new Set(["今天", "明天", "昨天", "现在", "时候", "时间", "早上", "上午", "中午", "下午", "晚上", "早", "点", "分", "分钟", "小时", "半", "刻", "一会儿", "星期", "月", "号", "年", "空儿", "差"])],
      ["4. Nombres et quantités", new Set(["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "两", "几", "百", "千", "万", "五十", "大部分", "部分", "第", "第一", "个", "本"])],
      ["5. Études et spécialités", new Set(["专业", "国际", "关系", "中文", "汉语", "日语", "系", "现代", "文学", "教学", "课", "讲座"])],
      ["6. Personnes et relations", new Set(["老师", "学生", "留学生", "研究生", "同学", "同屋", "朋友", "人", "国", "名字", "姓"])],
      ["7. Verbes et activités", new Set(["是", "有", "没有", "在", "去", "来", "玩儿", "见", "开始", "上课", "下课", "知道", "认识", "听说", "介绍", "叫"])],
      ["8. Objets et loisirs", new Set(["自行车", "车", "钥匙", "桌子", "书", "课本", "词典", "杂志", "音乐", "电影", "事"])],
      ["9. Questions et démonstratifs", new Set(["什么", "谁", "哪", "哪儿", "那", "这", "吗", "呢"])],
      ["10. Adjectifs et connecteurs", new Set(["好", "高兴", "对", "有名", "很", "也", "可是", "当然", "不", "太……了", "就是", "不用"])],
      ["11. Expressions courantes", new Set(["你好", "谢谢", "不客气", "请问", "对不起", "没关系", "不用谢", "没问题", "欢迎", "一下儿"])],
      ["12. Pronoms et particules", new Set(["我", "你", "他", "她", "您", "们", "我们", "的", "吧"])],
    ];
    for (const [topic] of topicDefinitions) finalWordsByTopic.set(topic, []);
    finalWordsByTopic.set("Other", []);
    finalWordsByPersonalList.set("Mots à retravailler", []);
    finalWordsByPersonalList.set("Vocabulaire supplémentaire", []);
    for (const item of words) {
      const sourceLessonId = allVocabulary.find((source) => source.hanzi === item.hanzi)?.lessonId || "other";
      const group = finalWordsByLesson.get(sourceLessonId) || [];
      group.push(item);
      finalWordsByLesson.set(sourceLessonId, group);
      const topic = topicDefinitions.find(([, characters]) => characters.has(item.hanzi))?.[0] || "Other";
      const topicGroup = finalWordsByTopic.get(topic) || [];
      topicGroup.push(item);
      finalWordsByTopic.set(topic, topicGroup);
      const personalGroupName = personalReviewWords.has(item.hanzi) ? "Mots à retravailler"
        : supplementalReviewWords.has(item.hanzi) ? "Vocabulaire supplémentaire" : null;
      if (personalGroupName) {
        finalWordsByPersonalList.get(personalGroupName)!.push(item);
      }
    }
  }
  let selectionAtModalOpen = new Set(selectedWordIds);
  const poolIndex = pool.findIndex((item) => item.wordIndex === wordIndex && item.characterIndex === characterIndex);
  const nextPoolTarget = pool[(poolIndex + 1) % pool.length];
  const renderFinalWordGroups = (groups: Map<string, LessonVocabulary[]>, grouping: "lesson" | "topic" | "personal") => [...groups].filter(([, groupWords]) => groupWords.length > 0).map(([groupId, groupWords]) => {
    const lesson = grouping === "lesson" ? lessonById.get(groupId) : undefined;
    const title = grouping === "topic" || grouping === "personal" ? groupId : lesson ? `Leçon ${lesson.number} — ${lesson.title}` : "Other";
    const selectedCount = groupWords.filter((item) => selectedWordIds.has(writingWordId(item))).length;
    const groupAttribute = grouping === "lesson" ? "data-final-lesson" : grouping === "topic" ? "data-final-topic" : "data-final-personal";
    const countAttribute = grouping === "lesson" ? "data-final-lesson-count" : grouping === "topic" ? "data-final-topic-count" : "data-final-personal-count";
    return `<details class="final-word-group" open><summary class="final-word-collapse"><span class="final-word-chevron" aria-hidden="true">⌄</span><span class="final-word-group-title"><strong>${title}</strong><small ${countAttribute}="${escapeAttribute(groupId)}">${selectedCount} / ${groupWords.length} mots</small></span><label class="final-word-group-select" title="Sélectionner ou désélectionner tous les mots de ce groupe"><input type="checkbox" ${groupAttribute}="${escapeAttribute(groupId)}" ${selectedCount === groupWords.length ? "checked" : ""}><span>Tout le groupe</span></label></summary><div class="final-word-items">${groupWords.map((item) => `<label class="final-word-option"><input type="checkbox" data-final-word="${escapeAttribute(writingWordId(item))}" ${selectedWordIds.has(writingWordId(item)) ? "checked" : ""}><span class="final-word-number">${words.indexOf(item) + 1}.</span><span class="final-word-hanzi" lang="zh-CN">${item.hanzi}</span><span class="final-word-meaning">${wordText(item, getLanguage()).meaning}</span></label>`).join("")}</div></details>`;
  }).join("");
  container.innerHTML = `
    <div class="writing-layout">
      <aside class="writing-sidebar">
        ${finalExamMode ? `<div class="final-exam-position"><span class="eyebrow muted">MOT ${wordIndex + 1} / ${words.length}</span><strong>Indice en anglais</strong></div><label for="writing-word">Choisir un mot à réviser</label><select id="writing-word">${words.map((item, i) => selectedWordIds.has(writingWordId(item)) ? `<option value="${i}" ${i === wordIndex ? "selected" : ""}>${i + 1}. ${wordText(item, getLanguage()).meaning}</option>` : "").join("")}</select><div class="final-word-picker"><p class="subtle final-word-count">${selectedWordCountLabel()}</p><button class="secondary" id="open-final-word-picker" type="button">Choisir certains mots</button></div>` : `<label for="writing-word">Le mot à travailler</label><select id="writing-word">${words.map((v, i) => selectedWordIds.has(writingWordId(v)) ? `<option value="${i}" ${i === wordIndex ? "selected" : ""}>${wordOptionLabel(v)}</option>` : "").join("")}</select><button class="secondary writing-random" id="writing-random" type="button">Choisir un caractère aléatoire</button>`}
        <div class="writing-word-summary">
          <strong class="${mode === "memory" ? `memory-word${hidePinyinInMemory ? " memory-meaning" : ""}` : ""}">${mode === "memory" ? hidePinyinInMemory ? localizedWord.meaning : word.pinyin : word.hanzi}</strong>
          ${mode !== "memory" ? `<span class="pinyin">${word.pinyin}</span>` : ""}
          ${mode === "memory" && hidePinyinInMemory ? "" : `<p>${localizedWord.meaning}</p>`}
        </div>
        ${finalExamMode ? `<div class="final-answer-reveals"><button class="secondary" id="toggle-final-characters" type="button" aria-expanded="${showFinalCharacters}">${showFinalCharacters ? "Masquer les caractères" : "Voir les caractères"}</button><button class="secondary" id="toggle-final-pinyin" type="button" aria-expanded="${showFinalPinyin}">${showFinalPinyin ? "Masquer le pinyin" : "Voir le pinyin"}</button><p class="final-answer-reveal" id="final-characters-answer" lang="zh-CN" ${showFinalCharacters ? "" : "hidden"}>${word.hanzi}</p><p class="final-answer-reveal final-answer-pinyin" id="final-pinyin-answer" ${showFinalPinyin ? "" : "hidden"}>${word.pinyin}</p></div>` : ""}
        ${mode === "memory" ? `${finalExamMode ? "" : `<label class="writing-hide-pinyin"><input type="checkbox" id="writing-hide-pinyin" ${hidePinyinInMemory ? "checked" : ""}>Cacher le pinyin et garder le sens ${getLanguage() === "fr" ? "français" : "anglais"}</label>`}${hidePinyinInMemory ? `<div class="writing-pinyin-entry"><label for="writing-pinyin-answer">${finalExamMode ? "Retrouve le pinyin avec les tons" : "Écris le pinyin du mot"}</label><div><input id="writing-pinyin-answer" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ex. e4, ni3 hao3" value="${escapeAttribute(typedPinyin)}"><button class="secondary" id="check-writing-pinyin" type="button">Vérifier</button></div><small>Les numéros deviennent des accents en direct : e4 → è, ni3 hao3 → nǐ hǎo. Le ton neutre peut s’écrire 5.</small><p id="writing-pinyin-feedback" class="writing-pinyin-feedback ${pinyinFeedback || ""}" role="status" ${pinyinFeedback ? "" : "hidden"}>${pinyinFeedback === "correct" ? "Pinyin correct !" : pinyinFeedback === "incorrect" ? `À revoir. Réponse : ${word.pinyin}` : ""}</p></div>` : ""}` : ""}
        <span class="eyebrow muted">${letters.length === 1 ? "UN CARACTÈRE" : "UN CARACTÈRE APRÈS L’AUTRE"}</span>
        <div class="writing-characters">${letters.map((c, i) => `<button class="${i === characterIndex ? "selected" : ""}" data-writing-character="${i}" aria-label="Caractère ${i + 1}" aria-pressed="${i === characterIndex}">${mode === "memory" ? i + 1 : c}<small>${progress.writing[characterKey(word.lessonId, c)]?.memory ? "✓" : i + 1}</small></button>`).join("")}</div>
        <p class="subtle">Les mots s’écrivent de gauche à droite. Travaille chaque caractère, puis recopie le mot entier sur papier.</p>
        ${finalExamMode ? "" : `<div class="writing-word-picker"><strong>Entraînement personnalisé</strong><p class="subtle writing-word-selection-count">${selectedWordCountLabel()}</p><button class="secondary" id="open-writing-word-picker" type="button">Choisir les mots</button></div>`}
        <div class="writing-record"><strong>Ton entraînement sur ce caractère</strong><p>${progress.writing[characterKey(word.lessonId, char)]?.guided || 0} tracé(s) guidé(s) réussi(s)<br>${progress.writing[characterKey(word.lessonId, char)]?.memory || 0} tracé(s) sans modèle réussi(s)</p></div>
      </aside>
      <section class="writing-workspace" aria-label="Atelier de tracé">
        ${finalExamMode ? `<div class="final-exam-memory-badge">ÉCRITURE DE MÉMOIRE</div>` : `<div class="writing-modes" role="group" aria-label="Mode d’écriture">${[
          ["observe", "1. Observer"],
          ["guided", "2. Tracer"],
          ["memory", "3. De mémoire"],
        ]
          .map(
            ([id, label]) =>
              `<button data-writing-mode="${id}" class="${mode === id ? "selected" : ""}" aria-pressed="${mode === id}">${label}</button>`,
          )
          .join("")}</div>`}
        <p class="writing-instruction">${mode === "observe" ? "Regarde l’ordre et le sens des traits, puis passe au tracé." : mode === "guided" ? "Suis le modèle avec ton doigt, ton stylet ou ta souris, dans l’ordre des traits." : `Écris le caractère ${characterIndex + 1} de « ${hidePinyinInMemory ? localizedWord.meaning : word.pinyin} », sans modèle ni indice automatique.`}</p>
        <div class="writing-board"><div class="writing-grid" aria-hidden="true"></div><div id="writer-mount"></div></div>
        <p id="writing-status" class="writing-status" role="status">Chargement du modèle…</p>
        <div class="writing-actions"><button class="primary" id="writing-restart" disabled>${mode === "observe" ? "▶ Voir l’ordre des traits" : "Recommencer le tracé"}</button><button class="secondary" id="writing-next">${finalExamMode && nextPoolTarget?.wordIndex !== wordIndex ? "Mot suivant →" : pool.length > 1 ? "Caractère suivant →" : "Recommencer ce caractère"}</button>${finalExamMode ? `<button class="secondary" id="writing-random-word">Mot aléatoire</button>` : ""}</div>
        <p class="subtle">${mode === "memory" ? "Un tracé sans erreur est enregistré comme réussi. Besoin d’aide ? Reviens à « Tracer »." : "La forme, la direction et l’ordre des traits sont vérifiés pendant le tracé."}</p>
      </section>
    </div>
    ${finalExamMode ? "" : `<div class="writing-word-modal-backdrop" id="writing-word-modal" hidden>
      <section class="writing-word-modal" role="dialog" aria-modal="true" aria-labelledby="writing-word-modal-title">
        <header><div><span class="eyebrow muted">ENTRAÎNEMENT PERSONNALISÉ</span><h2 id="writing-word-modal-title">Choisis les mots à travailler</h2></div><button class="icon-button" id="close-writing-word-picker" type="button" aria-label="Fermer">×</button></header>
        <p class="subtle">Sélectionne un ou plusieurs mots. L’exercice travaillera tous les caractères de chaque mot choisi.</p>
        <div class="writing-word-modal-actions"><div><button class="text-link" id="select-all-writing-words" type="button">Tout sélectionner</button><button class="text-link" id="deselect-all-writing-words" type="button">Tout désélectionner</button></div><span class="writing-word-selection-count">${selectedWordCountLabel()}</span></div>
        <div class="writing-word-modal-list">${[...wordsByLesson].map(([lessonId, lessonWords]) => {
          const lesson = lessonById.get(lessonId);
          const selectedCount = lessonWords.filter((item) => selectedWordIds.has(writingWordId(item))).length;
          const groupTitle = lessonId === "final-exam" ? "Final exam · vocabulaire complet" : `Leçon ${lesson?.number ?? ""} — ${lesson?.title ?? lessonId}`;
          return `<section class="writing-word-lesson-group"><label class="writing-word-lesson-heading"><input type="checkbox" data-practice-lesson="${escapeAttribute(lessonId)}" ${selectedCount === lessonWords.length ? "checked" : ""}><span><strong>${groupTitle}</strong><small data-lesson-selection-count="${escapeAttribute(lessonId)}">${selectedCount} / ${lessonWords.length} mots</small></span></label><div class="writing-word-lesson-words">${lessonWords.map((item) => `<label class="writing-word-option"><input type="checkbox" data-practice-word="${escapeAttribute(writingWordId(item))}" ${selectedWordIds.has(writingWordId(item)) ? "checked" : ""}><span class="writing-word-option-hanzi" lang="zh-CN">${item.hanzi}</span><span class="writing-word-option-details"><strong>${item.pinyin}</strong><small>${wordText(item, getLanguage()).meaning}</small></span></label>`).join("")}</div></section>`;
        }).join("")}</div>
        <p class="writing-word-picker-hint subtle">Sélectionne au moins un mot pour commencer l’entraînement.</p>
        <footer><button class="primary" id="finish-writing-word-picker" type="button">Terminé</button></footer>
      </section>
    </div>`}
    ${finalExamMode ? `<div class="writing-word-modal-backdrop" id="final-word-modal" hidden><section class="writing-word-modal final-word-modal" role="dialog" aria-modal="true" aria-labelledby="final-word-modal-title"><header><div><span class="eyebrow muted">FINAL EXAM · VOCABULAIRE</span><h2 id="final-word-modal-title">Choisis les mots à travailler</h2></div><button class="icon-button" id="close-final-word-picker" type="button" aria-label="Fermer">×</button></header><p class="subtle">Choisis des mots individuellement ou active un groupe entier. Les mots sans leçon ou thème ciblé apparaissent dans « Other ».</p><div class="final-word-tabs" role="tablist" aria-label="Organisation des mots"><button class="selected" id="final-tab-lessons" role="tab" aria-selected="true" aria-controls="final-panel-lessons" type="button">Par leçon</button><button id="final-tab-topics" role="tab" aria-selected="false" aria-controls="final-panel-topics" type="button">Par thème</button><button id="final-tab-personal" role="tab" aria-selected="false" aria-controls="final-panel-personal" type="button">Ma liste</button></div><div class="writing-word-modal-actions"><div><button class="text-link" id="select-all-final-words" type="button">Tout sélectionner</button><button class="text-link" id="deselect-all-final-words" type="button">Tout désélectionner</button></div><span class="final-word-modal-count">${selectedWordCountLabel()}</span></div><div id="final-panel-lessons" class="final-word-list final-word-panel" role="tabpanel" aria-labelledby="final-tab-lessons">${renderFinalWordGroups(finalWordsByLesson, "lesson")}</div><div id="final-panel-topics" class="final-word-list final-word-panel" role="tabpanel" aria-labelledby="final-tab-topics" hidden>${renderFinalWordGroups(finalWordsByTopic, "topic")}</div><div id="final-panel-personal" class="final-word-list final-word-panel" role="tabpanel" aria-labelledby="final-tab-personal" hidden>${renderFinalWordGroups(finalWordsByPersonalList, "personal")}</div><p class="subtle">Garde au moins un mot dans ta sélection.</p><footer><button class="primary" id="finish-final-word-picker" type="button">Terminé</button></footer></section></div>` : ""}
    <aside class="tip"><span class="tip-character">字</span><div><strong>Observer → tracer → retrouver de mémoire.</strong><p>Commence par regarder l’animation. Trace ensuite avec le guide, puis essaie sans modèle. La validation aide à apprendre les traits ; elle ne remplace pas la pratique sur papier.</p></div></aside>
    <p class="writing-credit">Animation et vérification : <a href="https://hanziwriter.org/" target="_blank" rel="noreferrer">Hanzi Writer</a> · Données : <a href="https://github.com/skishore/makemeahanzi" target="_blank" rel="noreferrer">Make Me a Hanzi / Arphic</a> · <a href="./strokes/ARPHICPL.TXT" target="_blank">Licence</a></p>`;
  container.querySelector("#writer-mount")!.append(target);
  const randomButton = container.querySelector<HTMLButtonElement>("#writing-random");
  if (randomButton) randomButton.onclick = () => {
    const next = randomCharacterTarget();
    if (!next) return;
    wordIndex = next.wordIndex;
    characterIndex = next.characterIndex;
    resetPinyinAttempt();
    draw();
  };
  const randomWordButton = container.querySelector<HTMLButtonElement>("#writing-random-word");
  if (randomWordButton) randomWordButton.onclick = () => {
    const selectedWordIndexes = [...new Set(practicePool().map((item) => item.wordIndex))];
    const alternatives = selectedWordIndexes.length > 1
      ? selectedWordIndexes.filter((selectedIndex) => selectedIndex !== wordIndex)
      : selectedWordIndexes;
    if (!alternatives.length) return;
    wordIndex = alternatives[Math.floor(Math.random() * alternatives.length)];
    characterIndex = 0;
    resetPinyinAttempt();
    draw();
  };
  const wordSelect = container.querySelector<HTMLSelectElement>("#writing-word");
  if (wordSelect) wordSelect.onchange = (e) => {
    wordIndex = Number((e.target as HTMLSelectElement).value);
    characterIndex = 0;
    resetPinyinAttempt();
    draw();
  };
  const finalCharactersToggle = container.querySelector<HTMLButtonElement>("#toggle-final-characters");
  if (finalCharactersToggle) finalCharactersToggle.onclick = () => {
    showFinalCharacters = !showFinalCharacters;
    const answer = container.querySelector<HTMLElement>("#final-characters-answer");
    finalCharactersToggle.textContent = showFinalCharacters ? "Masquer les caractères" : "Voir les caractères";
    finalCharactersToggle.setAttribute("aria-expanded", String(showFinalCharacters));
    if (answer) answer.hidden = !showFinalCharacters;
  };
  const finalPinyinToggle = container.querySelector<HTMLButtonElement>("#toggle-final-pinyin");
  if (finalPinyinToggle) finalPinyinToggle.onclick = () => {
    showFinalPinyin = !showFinalPinyin;
    const answer = container.querySelector<HTMLElement>("#final-pinyin-answer");
    finalPinyinToggle.textContent = showFinalPinyin ? "Masquer le pinyin" : "Voir le pinyin";
    finalPinyinToggle.setAttribute("aria-expanded", String(showFinalPinyin));
    if (answer) answer.hidden = !showFinalPinyin;
  };
  const finalWordModal = container.querySelector<HTMLDivElement>("#final-word-modal");
  if (finalWordModal) {
    const updateFinalWordCount = () => {
      container.querySelectorAll<HTMLElement>(".final-word-count, .final-word-modal-count").forEach((element) => {
        element.textContent = selectedWordCountLabel();
      });
      finalWordModal.querySelectorAll<HTMLInputElement>("[data-final-word]").forEach((checkbox) => {
        checkbox.checked = selectedWordIds.has(checkbox.dataset.finalWord!);
      });
      const updateGroup = (groups: Map<string, LessonVocabulary[]>, groupAttribute: string, countAttribute: string) => {
        for (const [groupId, groupWords] of groups) {
          const selectedCount = groupWords.filter((item) => selectedWordIds.has(writingWordId(item))).length;
          const groupCheckbox = finalWordModal.querySelector<HTMLInputElement>(`[${groupAttribute}="${CSS.escape(groupId)}"]`);
          if (groupCheckbox) {
            groupCheckbox.checked = selectedCount === groupWords.length;
            groupCheckbox.indeterminate = selectedCount > 0 && selectedCount < groupWords.length;
          }
          const count = finalWordModal.querySelector<HTMLElement>(`[${countAttribute}="${CSS.escape(groupId)}"]`);
          if (count) count.textContent = `${selectedCount} / ${groupWords.length} mots`;
        }
      };
      updateGroup(finalWordsByLesson, "data-final-lesson", "data-final-lesson-count");
      updateGroup(finalWordsByTopic, "data-final-topic", "data-final-topic-count");
      updateGroup(finalWordsByPersonalList, "data-final-personal", "data-final-personal-count");
      const finish = container.querySelector<HTMLButtonElement>("#finish-final-word-picker");
      if (finish) finish.disabled = selectedWordIds.size === 0;
    };
    const closeFinalWordPicker = () => {
      finalWordModal.hidden = true;
      if (selectedWordIds.size === 0) {
        selectedWordIds = new Set(selectionAtModalOpen);
        saveFinalExamSelection();
      }
      if (!selectedWordIds.has(writingWordId(words[wordIndex]))) {
        const next = practicePool()[0];
        wordIndex = next.wordIndex;
        characterIndex = next.characterIndex;
        resetPinyinAttempt();
      }
      draw();
      container.querySelector<HTMLButtonElement>("#open-final-word-picker")?.focus();
    };
    container.querySelector<HTMLButtonElement>("#open-final-word-picker")!.onclick = () => {
      selectionAtModalOpen = new Set(selectedWordIds);
      finalWordModal.hidden = false;
      finalWordModal.querySelector<HTMLInputElement>("[data-final-word]")?.focus();
    };
    container.querySelector<HTMLButtonElement>("#close-final-word-picker")!.onclick = closeFinalWordPicker;
    container.querySelector<HTMLButtonElement>("#finish-final-word-picker")!.onclick = closeFinalWordPicker;
    const setFinalWordView = (view: "lessons" | "topics" | "personal") => {
      for (const panel of ["lessons", "topics", "personal"] as const) {
        finalWordModal.querySelector<HTMLElement>(`#final-panel-${panel}`)!.hidden = panel !== view;
      }
      const lessonsTab = finalWordModal.querySelector<HTMLButtonElement>("#final-tab-lessons")!;
      const topicsTab = finalWordModal.querySelector<HTMLButtonElement>("#final-tab-topics")!;
      const personalTab = finalWordModal.querySelector<HTMLButtonElement>("#final-tab-personal")!;
      for (const [tab, tabView] of [[lessonsTab, "lessons"], [topicsTab, "topics"], [personalTab, "personal"]] as const) {
        const selected = tabView === view;
        tab.classList.toggle("selected", selected);
        tab.setAttribute("aria-selected", String(selected));
      }
    };
    finalWordModal.querySelector<HTMLButtonElement>("#final-tab-lessons")!.onclick = () => setFinalWordView("lessons");
    finalWordModal.querySelector<HTMLButtonElement>("#final-tab-topics")!.onclick = () => setFinalWordView("topics");
    finalWordModal.querySelector<HTMLButtonElement>("#final-tab-personal")!.onclick = () => setFinalWordView("personal");
    finalWordModal.querySelectorAll<HTMLLabelElement>(".final-word-group-select").forEach((label) => {
      label.onclick = (event) => event.stopPropagation();
    });
    finalWordModal.onclick = (event) => {
      if (event.target === finalWordModal) closeFinalWordPicker();
    };
    finalWordModal.onkeydown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeFinalWordPicker();
      }
    };
    container.querySelectorAll<HTMLInputElement>("[data-final-word]").forEach((checkbox) => {
      checkbox.onchange = () => {
        const wordId = checkbox.dataset.finalWord!;
        if (checkbox.checked) selectedWordIds.add(wordId);
        else selectedWordIds.delete(wordId);
        saveFinalExamSelection();
        updateFinalWordCount();
      };
    });
    finalWordModal.querySelectorAll<HTMLInputElement>("[data-final-lesson]").forEach((checkbox) => {
      checkbox.onchange = () => {
        const lessonId = checkbox.dataset.finalLesson!;
        const lessonWords = finalWordsByLesson.get(lessonId) || [];
        for (const item of lessonWords) {
          const wordId = writingWordId(item);
          if (checkbox.checked) selectedWordIds.add(wordId);
          else selectedWordIds.delete(wordId);
        }
        saveFinalExamSelection();
        updateFinalWordCount();
      };
    });
    finalWordModal.querySelectorAll<HTMLInputElement>("[data-final-topic]").forEach((checkbox) => {
      checkbox.onchange = () => {
        const topic = checkbox.dataset.finalTopic!;
        const topicWords = finalWordsByTopic.get(topic) || [];
        for (const item of topicWords) {
          const wordId = writingWordId(item);
          if (checkbox.checked) selectedWordIds.add(wordId);
          else selectedWordIds.delete(wordId);
        }
        saveFinalExamSelection();
        updateFinalWordCount();
      };
    });
    finalWordModal.querySelectorAll<HTMLInputElement>("[data-final-personal]").forEach((checkbox) => {
      checkbox.onchange = () => {
        const personalGroup = checkbox.dataset.finalPersonal!;
        const personalWords = finalWordsByPersonalList.get(personalGroup) || [];
        for (const item of personalWords) {
          const wordId = writingWordId(item);
          if (checkbox.checked) selectedWordIds.add(wordId);
          else selectedWordIds.delete(wordId);
        }
        saveFinalExamSelection();
        updateFinalWordCount();
      };
    });
    container.querySelector<HTMLButtonElement>("#select-all-final-words")!.onclick = () => {
      selectedWordIds = new Set(words.map(writingWordId));
      saveFinalExamSelection();
      container.querySelectorAll<HTMLInputElement>("[data-final-word]").forEach((checkbox) => {
        checkbox.checked = true;
      });
      updateFinalWordCount();
    };
    container.querySelector<HTMLButtonElement>("#deselect-all-final-words")!.onclick = () => {
      selectedWordIds.clear();
      saveFinalExamSelection();
      container.querySelectorAll<HTMLInputElement>("[data-final-word]").forEach((checkbox) => {
        checkbox.checked = false;
      });
      updateFinalWordCount();
    };
    updateFinalWordCount();
  }
  const wordModal = container.querySelector<HTMLDivElement>("#writing-word-modal");
  if (wordModal) {
  const updateLessonSelectionControls = () => {
    for (const [lessonId, lessonWords] of wordsByLesson) {
      const selectedCount = lessonWords.filter((item) => selectedWordIds.has(writingWordId(item))).length;
      const checkbox = container.querySelector<HTMLInputElement>(`[data-practice-lesson="${CSS.escape(lessonId)}"]`);
      if (checkbox) {
        checkbox.checked = selectedCount === lessonWords.length;
        checkbox.indeterminate = selectedCount > 0 && selectedCount < lessonWords.length;
      }
      const count = container.querySelector<HTMLElement>(`[data-lesson-selection-count="${CSS.escape(lessonId)}"]`);
      if (count) count.textContent = `${selectedCount} / ${lessonWords.length} mots`;
    }
  };
  const updateWordSelectionCount = () => {
    container.querySelectorAll<HTMLElement>(".writing-word-selection-count").forEach((element) => {
      element.textContent = selectedWordCountLabel();
    });
    const finishButton = container.querySelector<HTMLButtonElement>("#finish-writing-word-picker");
    if (finishButton) finishButton.disabled = selectedWordIds.size === 0;
    updateLessonSelectionControls();
  };
  const closeWordPicker = () => {
    wordModal.hidden = true;
    if (selectedWordIds.size === 0) selectedWordIds = new Set(selectionAtModalOpen);
    const next = practicePool()[0];
    if (!selectedWordIds.has(writingWordId(words[wordIndex]))) {
      wordIndex = next.wordIndex;
      characterIndex = next.characterIndex;
      resetPinyinAttempt();
    }
    draw();
    container.querySelector<HTMLButtonElement>("#open-writing-word-picker")?.focus();
  };
  container.querySelector<HTMLButtonElement>("#open-writing-word-picker")!.onclick = () => {
    selectionAtModalOpen = new Set(selectedWordIds);
    wordModal.hidden = false;
    wordModal.querySelector<HTMLInputElement>("[data-practice-word]")?.focus();
  };
  container.querySelector<HTMLButtonElement>("#close-writing-word-picker")!.onclick = closeWordPicker;
  container.querySelector<HTMLButtonElement>("#finish-writing-word-picker")!.onclick = closeWordPicker;
  wordModal.onclick = (event) => {
    if (event.target === wordModal) closeWordPicker();
  };
  wordModal.onkeydown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeWordPicker();
    }
  };
  container.querySelectorAll<HTMLInputElement>("[data-practice-word]").forEach((checkbox) => {
    checkbox.onchange = () => {
      const wordId = checkbox.dataset.practiceWord!;
      if (checkbox.checked) selectedWordIds.add(wordId);
      else selectedWordIds.delete(wordId);
      updateWordSelectionCount();
    };
  });
  container.querySelectorAll<HTMLInputElement>("[data-practice-lesson]").forEach((checkbox) => {
    checkbox.onchange = () => {
      const lessonId = checkbox.dataset.practiceLesson!;
      for (const item of wordsByLesson.get(lessonId) || []) {
        const wordId = writingWordId(item);
        if (checkbox.checked) selectedWordIds.add(wordId);
        else selectedWordIds.delete(wordId);
        const wordCheckbox = container.querySelector<HTMLInputElement>(`[data-practice-word="${CSS.escape(wordId)}"]`);
        if (wordCheckbox) wordCheckbox.checked = checkbox.checked;
      }
      updateWordSelectionCount();
    };
  });
  container.querySelector<HTMLButtonElement>("#select-all-writing-words")!.onclick = () => {
    selectedWordIds = new Set(words.map(writingWordId));
    container.querySelectorAll<HTMLInputElement>("[data-practice-word]").forEach((checkbox) => {
      checkbox.checked = true;
    });
    updateWordSelectionCount();
  };
  container.querySelector<HTMLButtonElement>("#deselect-all-writing-words")!.onclick = () => {
    selectedWordIds.clear();
    container.querySelectorAll<HTMLInputElement>("[data-practice-word]").forEach((checkbox) => {
      checkbox.checked = false;
    });
    updateWordSelectionCount();
  };
  updateWordSelectionCount();
  }
  const hidePinyinToggle = container.querySelector<HTMLInputElement>("#writing-hide-pinyin");
  if (hidePinyinToggle) hidePinyinToggle.onchange = () => {
    hidePinyinInMemory = hidePinyinToggle.checked;
    resetPinyinAttempt();
    draw();
  };
  const pinyinInput = container.querySelector<HTMLInputElement>("#writing-pinyin-answer");
  const pinyinStatus = container.querySelector<HTMLParagraphElement>("#writing-pinyin-feedback");
  if (pinyinInput && pinyinStatus) {
    pinyinInput.oninput = () => {
      const rawValue = pinyinInput.value;
      const cursor = pinyinInput.selectionStart ?? rawValue.length;
      typedPinyin = convertToneNumbers(rawValue);
      if (typedPinyin !== rawValue) {
        pinyinInput.value = typedPinyin;
        const nextCursor = convertToneNumbers(rawValue.slice(0, cursor)).length;
        pinyinInput.setSelectionRange(nextCursor, nextCursor);
      }
      pinyinFeedback = null;
      pinyinStatus.hidden = true;
    };
    container.querySelector<HTMLButtonElement>("#check-writing-pinyin")!.onclick = () => {
      typedPinyin = pinyinInput.value;
      pinyinFeedback = matchesPinyin(typedPinyin, word.pinyin) ? "correct" : "incorrect";
      pinyinStatus.className = `writing-pinyin-feedback ${pinyinFeedback}`;
      pinyinStatus.textContent = pinyinFeedback === "correct" ? "Pinyin correct !" : `À revoir. Réponse : ${word.pinyin}`;
      pinyinStatus.hidden = false;
    };
  }
  container
    .querySelectorAll<HTMLButtonElement>("[data-writing-character]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          characterIndex = Number(b.dataset.writingCharacter);
          if (!finalExamMode) resetPinyinAttempt();
          draw();
        }),
    );
  container.querySelectorAll<HTMLButtonElement>("[data-writing-mode]").forEach(
    (b) =>
      (b.onclick = () => {
        mode = b.dataset.writingMode as typeof mode;
          resetPinyinAttempt();
        draw();
      }),
  );
  container.querySelector<HTMLButtonElement>("#writing-next")!.onclick = () => {
    const available = practicePool();
    const current = available.findIndex((item) => item.wordIndex === wordIndex && item.characterIndex === characterIndex);
    const next = available[(current + 1) % available.length];
    const previousWordIndex = wordIndex;
    wordIndex = next.wordIndex;
    characterIndex = next.characterIndex;
    if (!finalExamMode || wordIndex !== previousWordIndex) resetPinyinAttempt();
    draw();
  };
  void initialize();

  function status(message: string) {
    if (token === generation)
      container!.querySelector("#writing-status")!.textContent = message;
  }
  async function initialize() {
    const restart =
      container!.querySelector<HTMLButtonElement>("#writing-restart")!;
    try {
      if (!cache.has(char)) {
        const response = await fetch(
          new URL(`strokes/${encodeURIComponent(char)}.json`, document.baseURI),
        );
        if (!response.ok) throw new Error("Données indisponibles");
        const data: CharacterJson = await response.json();
        if (!Array.isArray(data.strokes) || !Array.isArray(data.medians))
          throw new Error("Données invalides");
        cache.set(char, data);
      }
      if (token !== generation) return;
      if (!writer) {
        writer = HanziWriter.create(target, char, {
          width: 280,
          height: 280,
          padding: 20,
          strokeColor: "#294f3c",
          outlineColor: "#dce4d5",
          drawingColor: "#ce774c",
          highlightColor: "#88a56e",
          strokeAnimationSpeed: 0.8,
          delayBetweenStrokes: 450,
          charDataLoader: (c) => cache.get(c)!,
          showCharacter: false,
          showOutline: false,
        });
      } else await writer.setCharacter(char);
      if (token !== generation) return;
      resizeObserver = new ResizeObserver(() => {
        const width = container!.querySelector(".writing-board")!.clientWidth;
        writer?.updateDimensions({ width, height: width, padding: 20 });
      });
      resizeObserver.observe(container!.querySelector(".writing-board")!);
      restart.disabled = false;
      restart.onclick = () => {
        void start();
      };
      await start(mode === "observe");
      if (token === generation) target.style.visibility = "visible";
    } catch {
      if (token !== generation) return;
      status("Impossible de charger les traits. Réessaie le chargement.");
      restart.textContent = "Réessayer";
      restart.disabled = false;
      restart.onclick = () => {
        draw();
      };
    }
  }
  async function start(showStatic = false) {
    const currentWriter = writer!;
    currentWriter.cancelQuiz();
    if (mode === "observe") {
      await currentWriter.showOutline({ duration: 0 });
      if (token !== generation) return;
      if (showStatic) {
        await currentWriter.showCharacter({ duration: 0 });
        status(
          `${cache.get(char)!.strokes.length} traits. Lance l’animation pour découvrir leur ordre.`,
        );
      } else {
        const restart =
          container!.querySelector<HTMLButtonElement>("#writing-restart")!;
        restart.disabled = true;
        status("Observe le mouvement de chaque trait…");
        await currentWriter.animateCharacter();
        status("À toi ! Passe à « Tracer » pour t’entraîner.");
        if (token === generation) restart.disabled = false;
      }
      return;
    }
    const practiceMode: WritingMode = mode;
    await currentWriter.hideCharacter({ duration: 0 });
    if (token !== generation) return;
    if (practiceMode === "guided")
      await currentWriter.showOutline({ duration: 0 });
    else await currentWriter.hideOutline({ duration: 0 });
    if (token !== generation) return;
    status(
      `À toi de tracer le premier trait. ${cache.get(char)!.strokes.length} traits au total.`,
    );
    void currentWriter.quiz({
      showHintAfterMisses: practiceMode === "guided" ? 1 : false,
      acceptBackwardsStrokes: false,
      onMistake: (data) =>
        status(
          `Ce trait ne correspond pas. Vérifie sa forme, son sens et sa position. ${data.totalMistakes} erreur(s).`,
        ),
      onCorrectStroke: (data) =>
        status(
          `Trait ${data.strokeNum + 1} validé · ${data.strokesRemaining} restant(s).`,
        ),
      onComplete: (result) => {
        if (token !== generation) return;
        const success = practiceMode === "guided" || result.totalMistakes === 0;
        const progressKey = characterKey(word.lessonId, char);
        const saved = success ? recordWriting(progressKey, practiceMode) : true;
        status(
          success
            ? `Bravo ! Tracé ${practiceMode === "guided" ? "guidé" : "sans modèle"} réussi · ${result.totalMistakes} erreur(s).${saved ? "" : " Sauvegarde indisponible : progression conservée pour cette session."}`
            : `Caractère terminé avec ${result.totalMistakes} erreur(s). Recommence sans erreur pour valider le tracé de mémoire.`,
        );
        container!.querySelector(".writing-record p")!.innerHTML =
          `${progress.writing[progressKey]?.guided || 0} tracé(s) guidé(s) réussi(s)<br>${progress.writing[progressKey]?.memory || 0} tracé(s) sans modèle réussi(s)`;
        if (success && practiceMode === "memory")
          container!.querySelector(
            `[data-writing-character="${characterIndex}"] small`,
          )!.textContent = "✓";
      },
    });
  }
}
