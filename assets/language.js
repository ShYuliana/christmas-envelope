const supportedCardLanguages = new Set(['ru', 'en', 'it', 'fr', 'de', 'zh-Hans']);
const messageModelURL = new URL('tinyld-language-model.js', document.currentScript.src);
let messageModelReady;

const commonHolidayGreetings = [
  ['ru', /(?:^| )(?:с новым годом|с рождеством|с праздником)(?: |$)/u],
  ['en', /(?:^| )(?:merry christmas|happy christmas|happy holidays|happy new year|season's greetings)(?: |$)/u],
  ['fr', /(?:^| )(?:joyeux no[eë]l|bonne ann[eé]e|bonnes f[eê]tes)(?: |$)/u],
  ['it', /(?:^| )(?:buon natale|buon anno|buone feste|tanti auguri|felice anno nuovo)(?: |$)/u],
  ['de', /(?:^| )(?:frohe weihnachten|fröhliche weihnachten|frohes neues jahr|schöne feiertage|frohe feiertage|guten rutsch)(?: |$)/u],
  ['zh', /(?:圣诞节?快乐|聖誕節?快樂|新年快乐|新年快樂|节日快乐|節日快樂|春节快乐|春節快樂|新春快乐|新春快樂|新年好)/u]
];

function loadMessageLanguageModel() {
  messageModelReady ??= new Promise(resolve => {
    const script = document.createElement('script');
    script.src = messageModelURL.href;
    script.addEventListener('load', () => resolve(true), {once:true});
    script.addEventListener('error', () => {
      script.remove();
      messageModelReady = undefined;
      resolve(false);
    }, {once:true});
    document.head.append(script);
  });
  return messageModelReady;
}

async function detectMessageLanguage(text) {
  const clean = text.normalize('NFC').toLowerCase()
    .replace(/https?:\/\/\S+|@\S+/gu, ' ')
    .replace(/[’‘]/gu, "'")
    .replace(/[^\p{L}\p{M}']+/gu, ' ')
    .trim();
  const words = clean.split(' ');
  if (words.length < 2 && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{2}/u.test(clean)) return '';

  // Standalone greetings do not need the statistical language model.
  const greetings = words.length <= 9
    ? commonHolidayGreetings.filter(([, phrase]) => phrase.test(clean))
    : [];
  const [greetingLanguage, greetingPattern] = greetings.length === 1 ? greetings[0] : [];
  if (greetingPattern && clean.match(greetingPattern)[0].trim() === clean) return greetingLanguage;
  if (!await loadMessageLanguageModel()) return greetingLanguage || '';
  const [first, second] = rankMessageLanguages(clean);
  const confidence = first?.accuracy ?? 0;
  const margin = confidence - (second?.accuracy ?? 0);
  if (confidence >= .18 && margin >= .05) return first.lang;
  if (greetingLanguage) return greetingLanguage;
  return confidence >= .065 && margin >= .025 ? first.lang : '';
}

function cardInterfaceLanguage(messageLanguage, fallback = 'en') {
  if (!messageLanguage) return fallback;
  const locale = messageLanguage === 'zh' ? 'zh-Hans' : messageLanguage;
  return supportedCardLanguages.has(locale) ? locale : 'en';
}

function applyCardCopy(language, copy) {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll('[data-text], [data-label], [data-tooltip]')) {
    if (element.dataset.text) element.textContent = copy[element.dataset.text];
    if (element.dataset.label) element.setAttribute('aria-label', copy[element.dataset.label]);
    if (element.dataset.tooltip) element.title = copy[element.dataset.tooltip];
  }
}
