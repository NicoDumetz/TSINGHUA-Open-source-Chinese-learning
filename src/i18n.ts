export type Language = "fr" | "en";

const STORAGE_KEY = "hanzi-language";
const THEME_STORAGE_KEY = "qimeng-theme";

export type Theme = "light" | "dark";

export const getTheme = (): Theme => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
};

export const setTheme = (theme: Theme) => {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The theme still switches for this session when storage is unavailable.
  }
};

export const getLanguage = (): Language => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "fr";
  } catch {
    return "fr";
  }
};

export const setLanguage = (language: Language) => {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // The interface still switches when storage is unavailable.
  }
};

export const localize = (
  language: Language,
  french: string,
  english: string,
) => (language === "fr" ? french : english);

export const lessonText = (lesson: { title: string; titleEn?: string; subtitle: string; subtitleEn?: string }, language: Language) =>
  language === "fr"
    ? { title: lesson.title, subtitle: lesson.subtitle }
    : { title: lesson.titleEn || lesson.title, subtitle: lesson.subtitleEn || lesson.subtitle };

const englishWords: Record<string, { meaning: string; note: string; example: string }> = {
  "你好": { meaning: "hello", note: "A common greeting. Two third tones occur together: in speech, 你 is pronounced ní in 你好. The written pinyin remains nǐ hǎo.", example: "Hello!" },
  "好": { meaning: "good, well", note: "好 expresses a positive quality. In 你好, it helps form the greeting “hello”. Notice its two parts: 女 on the left and 子 on the right.", example: "Hello!" },
  "你": { meaning: "you", note: "The pronoun used to address someone. Chinese uses the same form for “you” as subject or object. For a polite form, use 您.", example: "Are you a teacher?" },
  "是": { meaning: "to be; yes", note: "It links a person to an identity: 我是学生. It can also confirm a question with 是: “yes”. It is not used automatically before an adjective.", example: "I am a student." },
  "老师": { meaning: "teacher", note: "A two-character word to learn as a unit. It can also be used to address your teacher.", example: "Hello, teacher!" },
  "吗": { meaning: "question particle", note: "At the end of a statement, 吗 turns it into a yes/no question. Its tone is neutral. Do not add it to a question that already contains 什么.", example: "Are you a student?" },
  "不": { meaning: "not; no", note: "Negation comes before the verb: 不是, “not to be”. Before a fourth tone, bù is pronounced bú: bú shì, bú kèqi.", example: "I am not a teacher." },
  "我": { meaning: "I; me", note: "The first-person pronoun. The verb does not change with the subject: 我是 and 你是 both use 是.", example: "I am an international student." },
  "学生": { meaning: "student", note: "学 refers to learning. In this word, 生 has a neutral tone, as shown in this lesson’s pinyin.", example: "She is a student." },
  "他": { meaning: "he", note: "他 (he) and 她 (she) are both pronounced tā. In writing, 他 has the person radical 亻 on the left, while 她 has 女.", example: "He is a student." },
  "她": { meaning: "she", note: "她 (she) and 他 (he) are both pronounced tā, with a high, steady first tone. The 女 radical on the left helps identify the feminine pronoun.", example: "She is a teacher." },
  "谢谢": { meaning: "thank you", note: "The character 谢 appears twice. The second syllable has a neutral tone, so it is lighter.", example: "Thank you!" },
  "不客气": { meaning: "you’re welcome", note: "A response to 谢谢. 不 is pronounced bú here because it comes before kè, a fourth tone. The final syllable qi is neutral.", example: "You’re welcome!" },
  "您": { meaning: "you (polite)", note: "A respectful way to say “you” to one person. Here, 您 does not refer to several people.", example: "Are you a teacher?" },
  "留学生": { meaning: "international student", note: "Someone studying abroad. Notice the two characters from 学生 at the end of this three-character word.", example: "She is an international student." },
  "叫": { meaning: "to be called", note: "To give your name, use 我叫 followed by your name. The fourth tone in jiào falls clearly.", example: "What is your name?" },
  "什么": { meaning: "what; which", note: "The question word stays where the missing information would be. In 什么名字, it means “which name”. Do not use 吗 in this question.", example: "What is your name?" },
  "名字": { meaning: "name", note: "The full word asks for someone’s name. 子 has a neutral tone here, although it can be read zǐ on its own.", example: "What is your name?" },
  "同学": { meaning: "classmate", note: "同学 refers to someone who studies in the same class as you.", example: "She is my classmate." },
  "们": { meaning: "plural suffix for people", note: "Add 们 after a pronoun or a person noun to talk about several people.", example: "We are classmates." },
  "来": { meaning: "to come", note: "来 expresses movement towards the speaker or a reference place.", example: "Are you coming?" },
  "介绍": { meaning: "to introduce", note: "介绍 is used to introduce a person or make introductions.", example: "Let me introduce someone briefly." },
  "一下儿": { meaning: "a little; a moment", note: "一下儿 often softens a request and indicates a short action.", example: "Introduce yourself briefly." },
  "姓": { meaning: "to have the family name", note: "Use 姓 to ask for or state a family name.", example: "What is your family name?" },
  "的": { meaning: "possessive particle: of; ’s", note: "的 commonly connects a possessor to what belongs to them.", example: "I am Chinese." },
  "哪": { meaning: "which", note: "哪 lets you ask for a choice or an origin.", example: "Which country are you from?" },
  "国": { meaning: "country", note: "国 means country and appears in many country names.", example: "China." },
  "人": { meaning: "person; people", note: "人 means person; after a country, it indicates nationality.", example: "I am American." },
  "认识": { meaning: "to know; to meet", note: "认识 is used to say that you know someone or are getting acquainted.", example: "Nice to meet you." },
  "很": { meaning: "very", note: "很 often links a subject with an adjective, even when it does not literally mean “very”.", example: "I am very happy." },
  "高兴": { meaning: "happy; glad", note: "高兴 expresses happiness or pleasure, especially when meeting someone.", example: "I am glad to meet you." },
  "也": { meaning: "also; too", note: "也 generally comes before the verb or adjective it relates to.", example: "I am very happy too." },
  "呢": { meaning: "question particle: “and...?”", note: "呢 often returns a question, as in “and you?”.", example: "And you?" },
  "美国": { meaning: "United States", note: "美国 is the Chinese name for the United States.", example: "He is American." },
  "加拿大": { meaning: "Canada", note: "加拿大 is the Chinese name for Canada.", example: "She is Canadian." },
  "法国": { meaning: "France", note: "法国 is the Chinese name for France.", example: "I am French." },
  "中国": { meaning: "China", note: "中国 literally means “middle country”.", example: "I am Chinese." },
  "那": { meaning: "that; that one", note: "那 refers to someone or something at a distance. Before a noun, it can mean “that ... over there”.", example: "What is that over there?" },
  "谁": { meaning: "who", note: "谁 asks who a person is. Both shéi and shuí are accepted pronunciations; shéi is common in speech.", example: "Who is that?" },
  "书": { meaning: "book", note: "书 means book. With the measure word 本, 一本书 means “one book”.", example: "This is a book." },
  "同屋": { meaning: "roommate", note: "同屋 is someone who shares a room or a home with you.", example: "He is my roommate." },
  "汉语": { meaning: "Chinese language; Mandarin", note: "汉语 refers to the Chinese language. 汉 refers to the Han people and 语 means language.", example: "I study Chinese." },
  "课本": { meaning: "textbook", note: "课本 is a book used for a class or as a textbook.", example: "This is a Chinese textbook." },
  "词典": { meaning: "dictionary", note: "词典 is a dictionary of words. A common measure word is 本: 一本词典.", example: "This is a Chinese dictionary." },
  "就是": { meaning: "exactly; that is", note: "就是 can confirm or clarify an identification: “that is exactly ...” or “that means ...”.", example: "This is exactly the textbook." },
  "日语": { meaning: "Japanese language", note: "日语 means the Japanese language.", example: "She studies Japanese." },
  "这": { meaning: "this; this one", note: "这 refers to something or someone nearby. Before a noun, it is often followed by a measure word: 这本书.", example: "What is this?" },
  "杂志": { meaning: "magazine", note: "杂志 means magazine. It is often counted with 本: 一本杂志.", example: "This is a magazine." },
  "音乐": { meaning: "music", note: "音乐 means music. Note the fourth tone yuè for 乐 in this word.", example: "I like music." },
  "朋友": { meaning: "friend", note: "朋友 is someone with whom you have a friendly relationship.", example: "He is my friend." },
  "日本": { meaning: "Japan", note: "日本 is the Chinese name for Japan. The characters literally mean “origin of the sun”.", example: "She is Japanese." },
  "请问": { meaning: "Excuse me; may I ask…", note: "请问 is a polite way to approach someone before asking a question.", example: "Excuse me, where is the library?" },
  "图书馆": { meaning: "library", note: "图书馆 combines 图书, “books”, and 馆, “establishment”.", example: "The school library is here." },
  "在": { meaning: "to be; to be located", note: "To say where someone or something is, put 在 before the location: 图书馆在学校.", example: "The library is north of the school." },
  "哪儿": { meaning: "where", note: "哪儿 asks about a location and goes where the answer would normally appear.", example: "Where is the library?" },
  "对不起": { meaning: "sorry; excuse me", note: "对不起 is used to apologize or politely get someone’s attention.", example: "Sorry, I don’t know." },
  "个": { meaning: "general measure word", note: "个 is the most common measure word. It comes between a number or 这/那 and a noun: 一个学校, 这个学校.", example: "There is a library here." },
  "学校": { meaning: "school", note: "学校 means a school or educational institution.", example: "The library is inside the school." },
  "知道": { meaning: "to know", note: "知道 means to know a piece of information or a fact.", example: "I know where the library is." },
  "没关系": { meaning: "it’s all right; no problem", note: "没关系 is a common reassuring reply after someone apologizes.", example: "It’s all right." },
  "这儿": { meaning: "here", note: "这儿 refers to a place near the speaker. In northern Mandarin, 儿 often blends into the preceding syllable.", example: "The library is here." },
  "办公楼": { meaning: "office building; administration building", note: "办公楼 is a building with offices or administrative services.", example: "The administration building is north of the school." },
  "教学楼": { meaning: "teaching building; classroom building", note: "教学楼 is the building where classes take place.", example: "The classroom building is to the left of the administration building." },
  "那儿": { meaning: "there; over there", note: "那儿 refers to a place away from the speaker.", example: "The dormitory is over there." },
  "宿舍": { meaning: "dormitory; student residence", note: "宿舍 means a dormitory or shared accommodation, especially on campus.", example: "The dormitory is north of the school." },
  "北边": { meaning: "north side; to the north", note: "北边 means “north side”. The reference place comes first: 学校北边, north of the school.", example: "The library is north of the school." },
  "左边": { meaning: "left side; to the left", note: "左边 indicates the left side of a reference point, usually named just before it.", example: "The classroom building is to the left of the administration building." },
  "右边": { meaning: "right side; to the right", note: "右边 indicates the right side of a reference point.", example: "The dormitory is to the right of the library." },
  "不用谢": { meaning: "you’re welcome; no need to thank me", note: "不用谢 replies to 谢谢. 不 is pronounced bú before the fourth tone of 用.", example: "Thanks! — You’re welcome." },
  "专业": { meaning: "major; field of study", note: "专业 is the subject or field a person studies or specializes in.", example: "What is your major?" },
  "国际": { meaning: "international", note: "国际 describes something involving several countries or the world.", example: "I am an international student." },
  "关系": { meaning: "relationship", note: "关系 means a connection or relationship between people or things.", example: "We have a good relationship." },
  "中文": { meaning: "Chinese language; Chinese", note: "中文 is a common way to say the Chinese language or Chinese.", example: "I study Chinese." },
  "系": { meaning: "university department", note: "At a university, 系 can mean an academic department.", example: "I study in the Chinese department." },
  "研究生": { meaning: "graduate student", note: "研究生 is someone studying after an undergraduate degree, at master’s or doctoral level.", example: "She is a graduate student." },
  "现代": { meaning: "modern; contemporary", note: "现代 refers to the present era or to something modern.", example: "I like modern literature." },
  "文学": { meaning: "literature", note: "文学 means literature, especially written works.", example: "He studies literature." },
  "东边": { meaning: "east side; to the east", note: "东边 indicates the east side of a place or a direction toward the east.", example: "The library is east of the school." },
  "有": { meaning: "to have; there is/are", note: "有 expresses possession or existence: 学校有图书馆 means “There is a library at the school.”", example: "There is a library at the school." },
  "空儿": { meaning: "free time", note: "空儿 means a free moment. 儿 is pronounced as an r-colored ending here.", example: "Are you free for a moment?" },
  "时候": { meaning: "time; moment", note: "时候 means a time or moment and often appears in 什么时候, “when”.", example: "When are you free?" },
  "欢迎": { meaning: "to welcome", note: "欢迎 is used to welcome someone or make them feel welcome.", example: "Welcome to Beijing." },
  "去": { meaning: "to go", note: "去 describes movement toward a place, unlike 来, “to come”.", example: "We are going to the library." },
  "玩儿": { meaning: "to play; have fun; go out", note: "玩儿 means to have fun or spend time pleasantly. 儿 blends into the syllable’s pronunciation.", example: "We go out for fun on the weekend." },
  "卫生间": { meaning: "restroom; bathroom", note: "卫生间 is a common, polite term for a restroom.", example: "Excuse me, where is the restroom?" },
  "教室": { meaning: "classroom", note: "教室 is the room where a class takes place.", example: "The classroom is in the teaching building." },
  "旁边": { meaning: "beside; next to", note: "旁边 means “beside”. Put the reference place first: 学校旁边, next to the school.", example: "The restroom is next to the classroom." },
  "西边": { meaning: "west side; to the west", note: "西边 indicates the west side of a place or a direction toward the west.", example: "Tsinghua University is west of Beijing." },
  "对": { meaning: "correct; right", note: "对 means “correct” or “right”. It can also confirm information.", example: "Yes, I am a graduate student." },
  "北京大学": { meaning: "Peking University", note: "北京大学 is the Chinese name of Peking University, often shortened to 北大.", example: "Peking University is in Beijing." },
  "清华大学": { meaning: "Tsinghua University", note: "清华大学 is the Chinese name of Tsinghua University, located in Beijing.", example: "Tsinghua University is in Beijing." },
  "大学": { meaning: "university", note: "大学 means a university or institution of higher education.", example: "I study at university." },
  "早上": { meaning: "morning", note: "早上 means the morning, usually the time before noon.", example: "We have class in the morning." },
  "几": { meaning: "how many; what (time)", note: "几 asks about a small number or amount: 几点 means “what time?”.", example: "What time is it?" },
  "点": { meaning: "o’clock; hour", note: "After a number, 点 marks the hour: 九点 means nine o’clock.", example: "It is nine o’clock." },
  "上课": { meaning: "to have class; to start class", note: "上课 means to attend a class or for classes to begin.", example: "We have class at eight." },
  "大部分": { meaning: "most; the majority", note: "大部分 means most or the largest part of a group. The second syllable of 部分 is often neutral in this word.", example: "Most students have class in the morning." },
  "部分": { meaning: "part; portion", note: "部分 means a part or portion of a whole.", example: "This is part of the course." },
  "九": { meaning: "nine", note: "九 is the number nine.", example: "It is nine o’clock." },
  "我们": { meaning: "we; us", note: "我们 means “we” or “us”. The suffix 们 marks 我, “I”, as plural here.", example: "We have class in the morning." },
  "八": { meaning: "eight", note: "八 is the number eight.", example: "We have class at eight." },
  "五十": { meaning: "fifty", note: "五十 combines 五, five, and 十, ten: five tens.", example: "It is eight fifty." },
  "分": { meaning: "minute", note: "After the hour, 分 marks the minutes: 八点十分 means ten past eight.", example: "It is eight ten." },
  "下课": { meaning: "for class to end; finish class", note: "下课 means a class is over or that someone is leaving class.", example: "We finish class at ten." },
  "十": { meaning: "ten", note: "十 is the number ten and forms multiples of ten, such as 五十, fifty.", example: "We finish class at ten." },
  "半": { meaning: "half; half past", note: "After the hour, 半 means “half past”: 八点半 is 8:30.", example: "It is half past seven." },
  "早": { meaning: "early", note: "早 means “early” and can also be used as a morning greeting.", example: "I arrived very early today." },
  "讲座": { meaning: "lecture; talk", note: "讲座 is a lecture or talk given to an audience.", example: "What time does the lecture start?" },
  "开始": { meaning: "to begin; start", note: "开始 means to begin or start.", example: "The lecture starts at seven." },
  "七": { meaning: "seven", note: "七 is the number seven.", example: "The lecture starts at seven." },
  "现在": { meaning: "now; at present", note: "现在 places an action at the present moment.", example: "What time is it?" },
  "差": { meaning: "to be short of; to (time)", note: "When telling the time, 差 gives the amount remaining before the next hour: 差五分九点 is five to nine.", example: "It is ten to nine." },
  "一": { meaning: "one", note: "一 is the number one. Its spoken tone often changes depending on the tone that follows.", example: "It is one o’clock." },
  "刻": { meaning: "quarter of an hour", note: "In time expressions, 一刻 is fifteen minutes and 三刻 is forty-five minutes.", example: "It is a quarter past seven." },
  "六": { meaning: "six", note: "六 is the number six.", example: "I get up at six in the morning." },
  "一会儿": { meaning: "a little while; in a moment", note: "一会儿 means a short period or a time soon. 一 is pronounced yí before the fourth tone of 会.", example: "See you in a little while." },
  "见": { meaning: "to see; meet", note: "见 means to see or meet. 再见, “goodbye”, literally means “see you again”.", example: "See you in a little while." },
  "零": { meaning: "zero", note: "零 is the digit zero, used in numbers and time expressions.", example: "It is five past nine." },
  "二": { meaning: "two", note: "二 is the digit two. When counting objects, 两 is commonly used before a measure word.", example: "It is two o’clock." },
  "三": { meaning: "three", note: "三 is the digit three.", example: "It is three o’clock." },
  "四": { meaning: "four", note: "四 is the digit four.", example: "It is four o’clock." },
  "五": { meaning: "five", note: "五 is the digit five.", example: "It is five o’clock." },
};

export const wordText = (
  word: { hanzi: string; meaning: string; note: string; example: { french: string } },
  language: Language,
) => {
  const english = englishWords[word.hanzi];
  return language === "en" && english
    ? english
    : { meaning: word.meaning, note: word.note, example: word.example.french };
};
