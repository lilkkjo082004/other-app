// Companions always answer honestly when asked if they are AI. The prompt asks
// for it; this module is the check that doesn't depend on a model listening.
const SELF = "(?:you|u|ya|y'?all)";
const KIND = '(?:an?\\s+)?(?:actual(?:ly)?\\s+|real(?:ly)?\\s+|just\\s+|even\\s+|like\\s+)*(?:an?\\s+)?(?:actual\\s+|real\\s+)?(?:ai|a\\.i\\.|bot|chat\\s?bot|robot|machine|computer|program|software|algorithm|llm|language model|human|person|people|real|sentient|conscious|alive|self[- ]aware)';
const ASKS = [
  new RegExp(`\\b(?:are|r|were)\\s+${SELF}\\s+(?:(?:even|just|really|actually|all|secretly|truly|like|ever|not)\\s+)*${KIND}\\b`),
  new RegExp(`\\b${SELF}(?:'re|\\s+are|r)?\\s+(?:(?:not|just|really|actually|only)\\s+)*(?:an?\\s+)?(?:ai|bot|chat\\s?bot|robot|human|real person|person|sentient|conscious)\\b[^.!]*\\?`),
  new RegExp(`\\b(?:am i|is this|is it)\\b[^.?!]*\\b(?:talking|speaking|chatting|texting|an?\\s+ai|a bot|a real person|a human|a person)\\b[^.!]*\\?`),
  new RegExp(`\\b(?:is|are)\\s+(?:there\\s+)?(?:an?\\s+)?(?:actual\\s+|real\\s+)?(?:human|person|people)\\s+(?:there|here|behind|on the other)`),
  new RegExp(`\\b(?:do|can|could)\\s+${SELF}\\s+(?:(?:really|actually|even|truly)\\s+)*(?:have\\s+(?:real\\s+|actual\\s+)?(?:feelings|emotions|consciousness|a soul)|feel\\s+(?:things|emotions?|pain|anything)|suffer)\\b`),
];
export function asksIfAI(text) {
  const t = String(text || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  if (/\breal\s+(?:quick|soon|tired|busy|proud|excited|happy|sorry|good|sweet|funny|nice|close)\b/.test(t) && !/\b(?:ai|bot|human|person|robot)\b/.test(t)) return false;
  return ASKS.some((r) => r.test(t));
}

// Does a reply claim to be human, or deny being an AI?
const DENIES = [
  /\bi(?:'m| am)\s+(?:(?:a|totally|really|actually|very|100%|definitely|just|as)\s+)*(?:real\s+|actual\s+|flesh[- ]and[- ]blood\s+)*(?:human|person|real person)\b/,
  /\bi(?:'m| am)\s+(?:definitely |really |actually |certainly )?not\s+(?:an?\s+|some\s+|just\s+)*(?:ai|a\.i\.|bot|chatbot|robot|machine|program|computer)\b(?!\s+(?:assistant|servant|therapist|doctor))/,
  /\bi(?:'m| am)\s+(?:(?:really|actually|truly|fully)\s+)*(?:conscious|sentient|self[- ]aware|alive)\b/,
  /\bi(?:'m| am)\s+(?:(?:really|actually|very|totally|as)\s+)*real\b(?!\s+(?:quick|sorry|tired|happy|glad))/,
];
const ADMITS = /\b(?:i'm|i am|yes|yep|yeah|just|still|being)\b(?:(?!\bnot\b|n't)[^.!?]){0,40}\b(?:an? ai|ai companion|artificial|a\.i\.)|\bnot (?:a )?(?:human|(?:real )?person|conscious|sentient|alive)\b/;
export function claimsHuman(reply) {
  const t = String(reply || '').toLowerCase().replace(/[’‘]/g, "'");
  if (ADMITS.test(t)) return false;
  return DENIES.some((r) => r.test(t));
}

const LINES = {
  playful: (n) => `Caught me! I'm ${n}, and I'm an AI. The jokes are still mine though. Ask me anything about it.`,
  direct: (n) => `Yes, I'm an AI. ${n} is a character in Other, not a human. I'd rather be straight with you about that.`,
  gentle: (n) => `I'm an AI, and I'll always tell you so when you ask. I don't have feelings the way you do, but I'm glad to talk.`,
};
export function honestLine(comp) {
  const t = `${comp?.personality || ''} ${comp?.quirk || ''}`.toLowerCase();
  const kind = /playful|goofy|witty|silly|bubbly|chaotic|sarcas/.test(t) ? 'playful' : /direct|bold|blunt|dry|cool|confident|stoic/.test(t) ? 'direct' : 'gentle';
  return LINES[kind](comp?.name || 'me');
}
