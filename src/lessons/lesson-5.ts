import type { Lesson, Vocabulary } from "../domain";

const vocabulary: readonly Vocabulary[] = [
  { hanzi: "专业", pinyin: "zhuānyè", meaning: "spécialité, domaine d’études", note: "专业 désigne le domaine dans lequel une personne étudie ou se spécialise.", example: { chinese: "你的专业是什么？", pinyin: "Nǐ de zhuānyè shì shénme?", french: "Quelle est ta spécialité ?" } },
  { hanzi: "国际", pinyin: "guójì", meaning: "international", note: "国际 qualifie ce qui concerne plusieurs pays ou le monde entier.", example: { chinese: "我是国际学生。", pinyin: "Wǒ shì guójì xuésheng.", french: "Je suis un étudiant international." } },
  { hanzi: "关系", pinyin: "guānxi", meaning: "relation", note: "关系 désigne un lien ou une relation entre des personnes ou des choses.", example: { chinese: "我们的关系很好。", pinyin: "Wǒmen de guānxi hěn hǎo.", french: "Nous avons de bonnes relations." } },
  { hanzi: "中文", pinyin: "Zhōngwén", meaning: "langue chinoise, chinois", note: "中文 est une façon courante de dire « langue chinoise » ou « chinois ».", example: { chinese: "我学中文。", pinyin: "Wǒ xué Zhōngwén.", french: "J’apprends le chinois." } },
  { hanzi: "系", pinyin: "xì", meaning: "département universitaire", note: "À l’université, 系 peut désigner un département ou une section d’enseignement.", example: { chinese: "我在中文系学习。", pinyin: "Wǒ zài Zhōngwén xì xuéxí.", french: "J’étudie au département de chinois." } },
  { hanzi: "研究生", pinyin: "yánjiūshēng", meaning: "étudiant en master ou doctorat", note: "研究生 désigne une personne qui poursuit des études après la licence, en master ou en doctorat.", example: { chinese: "她是研究生。", pinyin: "Tā shì yánjiūshēng.", french: "Elle est étudiante en master ou en doctorat." } },
  { hanzi: "现代", pinyin: "xiàndài", meaning: "moderne, contemporain", note: "现代 renvoie à l’époque actuelle ou à ce qui est moderne.", example: { chinese: "我喜欢现代文学。", pinyin: "Wǒ xǐhuan xiàndài wénxué.", french: "J’aime la littérature moderne." } },
  { hanzi: "文学", pinyin: "wénxué", meaning: "littérature", note: "文学 désigne la littérature, notamment les œuvres écrites.", example: { chinese: "他学习文学。", pinyin: "Tā xuéxí wénxué.", french: "Il étudie la littérature." } },
  { hanzi: "东边", pinyin: "dōngbian", meaning: "côté est, à l’est", note: "东边 indique le côté est d’un lieu ou une direction vers l’est.", example: { chinese: "图书馆在学校东边。", pinyin: "Túshūguǎn zài xuéxiào dōngbian.", french: "La bibliothèque est à l’est de l’école." } },
  { hanzi: "有", pinyin: "yǒu", meaning: "avoir, il y a", note: "有 exprime la possession ou l’existence : 学校有图书馆, « il y a une bibliothèque à l’école ».", example: { chinese: "学校有图书馆。", pinyin: "Xuéxiào yǒu túshūguǎn.", french: "Il y a une bibliothèque à l’école." } },
  { hanzi: "空儿", pinyin: "kòngr", meaning: "temps libre", note: "空儿 désigne un moment disponible. 儿 se prononce ici comme une finale r.", example: { chinese: "你有空儿吗？", pinyin: "Nǐ yǒu kòngr ma?", french: "As-tu un moment de libre ?" } },
  { hanzi: "时候", pinyin: "shíhou", meaning: "moment", note: "时候 signifie « moment » ou « période » et apparaît souvent dans 什么时候, « quand ».", example: { chinese: "你什么时候有空儿？", pinyin: "Nǐ shénme shíhou yǒu kòngr?", french: "Quand es-tu libre ?" } },
  { hanzi: "欢迎", pinyin: "huānyíng", meaning: "accueillir, souhaiter la bienvenue", note: "欢迎 sert à accueillir quelqu’un ou à lui souhaiter la bienvenue.", example: { chinese: "欢迎你来北京。", pinyin: "Huānyíng nǐ lái Běijīng.", french: "Bienvenue à Pékin." } },
  { hanzi: "去", pinyin: "qù", meaning: "aller", note: "去 exprime un déplacement vers un lieu, par opposition à 来, « venir ».", example: { chinese: "我们去图书馆。", pinyin: "Wǒmen qù túshūguǎn.", french: "Nous allons à la bibliothèque." } },
  { hanzi: "玩儿", pinyin: "wánr", meaning: "jouer, s’amuser, sortir", note: "玩儿 signifie s’amuser ou passer du temps agréablement. 儿 se fond dans la prononciation de la syllabe.", example: { chinese: "周末我们去玩儿。", pinyin: "Zhōumò wǒmen qù wánr.", french: "Le week-end, nous sortons nous amuser." } },
  { hanzi: "卫生间", pinyin: "wèishēngjiān", meaning: "toilettes", note: "卫生间 est un terme courant et poli pour désigner les toilettes.", example: { chinese: "请问，卫生间在哪儿？", pinyin: "Qǐngwèn, wèishēngjiān zài nǎr?", french: "Excusez-moi, où sont les toilettes ?" } },
  { hanzi: "教室", pinyin: "jiàoshì", meaning: "salle de classe", note: "教室 désigne la salle où se déroule un cours.", example: { chinese: "教室在教学楼里。", pinyin: "Jiàoshì zài jiàoxuélóu lǐ.", french: "La salle de classe est dans le bâtiment d’enseignement." } },
  { hanzi: "旁边", pinyin: "pángbian", meaning: "à côté, côté proche", note: "旁边 signifie « à côté ». Le lieu de référence se place avant : 学校旁边, à côté de l’école.", example: { chinese: "卫生间在教室旁边。", pinyin: "Wèishēngjiān zài jiàoshì pángbian.", french: "Les toilettes sont à côté de la salle de classe." } },
  { hanzi: "西边", pinyin: "xībian", meaning: "côté ouest, à l’ouest", note: "西边 indique le côté ouest d’un lieu ou une direction vers l’ouest.", example: { chinese: "清华大学在北京西边。", pinyin: "Qīnghuá Dàxué zài Běijīng xībian.", french: "L’Université Tsinghua se trouve à l’ouest de Pékin." } },
  { hanzi: "对", pinyin: "duì", meaning: "correct, juste", note: "对 signifie « correct » ou « juste ». Il peut aussi servir à confirmer une information.", example: { chinese: "对，我是研究生。", pinyin: "Duì, wǒ shì yánjiūshēng.", french: "Oui, je suis étudiant en master ou en doctorat." } },
  { hanzi: "北京大学", pinyin: "Běijīng Dàxué", meaning: "Université de Pékin", note: "北京大学 est le nom chinois de l’Université de Pékin, souvent abrégé en 北大.", example: { chinese: "北京大学在北京。", pinyin: "Běijīng Dàxué zài Běijīng.", french: "L’Université de Pékin est à Pékin." } },
  { hanzi: "清华大学", pinyin: "Qīnghuá Dàxué", meaning: "Université Tsinghua", note: "清华大学 est le nom chinois de l’Université Tsinghua, située à Pékin.", example: { chinese: "清华大学在北京。", pinyin: "Qīnghuá Dàxué zài Běijīng.", french: "L’Université Tsinghua est à Pékin." } },
];

export const lesson5: Lesson = {
  id: "lesson-5",
  number: 5,
  title: "Études et campus",
  titleEn: "Studies and campus",
  subtitle: "Parler de ses études et se retrouver",
  subtitleEn: "Talking about studies and meeting up",
  level: "Débutant",
  vocabulary,
};
