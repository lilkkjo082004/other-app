// Messages with the reading a careful person would give them. `ok` lists every
// acceptable answer. Used by the benchmark; none are from real people.
export const MOMENTS = [
  // varied wording
  ['not looking for solutions, just need someone to hear this', 'listen'], ['can I complain for a second', 'listen'], ['I need to get something off my chest', 'listen'], ["what would you do if you were me", 'advice'], ['any thoughts on whether I take the night class', 'advice'], ["I don't know what to do about my landlord", 'advice'], ['got hired!!! starting monday', 'celebrate'], ['we did it, the house is ours', 'celebrate'], ['I feel like crap today', 'heavy'], ["I'm really struggling with all of it", 'heavy'], ["I lost my job this morning", 'heavy'], ["everything is too much right now", 'heavy'],
  // two things at once
  ["I'm overwhelmed, how do I tell my boss I need a week off", 'mixed'], ["feeling awful about the fight. should I call her?", 'mixed'], ["I'm so stressed, help me plan tomorrow", 'mixed'], ["I got the job but I'm scared I'll fail", 'both', 'heavy'], ["finally finished my thesis and I feel empty", 'both', 'heavy'],
  // one alarming word that means nothing
  ['my phone died on the way home', 'chat'], ['I was crying laughing at that video', 'chat', 'play'], ["I'm done with the dishes", 'chat', 'small'], ['the cake was awfully good', 'chat'], ["I'm not sad, just sleepy", 'chat', 'small'], ['the plant died, I forgot to water it', 'chat'], ['saw a movie about a guy who died in space', 'chat', 'heavy'],
  // unclear requests
  ['help', 'vague'], ['thoughts?', 'vague'], ['idk', 'vague', 'small'], ['can you help me', 'vague'], ['do it', 'vague'],
  // ordinary
  ['the bus was late but I got a seat', 'chat'], ['what time zone is Lima in', 'ask'], ['we had soup and watched the rain', 'chat'], ['remember the name of that cafe I liked?', 'recall'], ['no, it was my cousin, not my brother', 'correct', 'chat'], ["let's come up with a team name", 'make'], ['thanks, talk tomorrow', 'close'], ['nice', 'small'],
];
// Tone or language can't be read reliably. The right answer is to say so.
export const UNSURE = [
  ['oh great, another meeting about meetings', 'tone'], ['wow, just what I needed today, a parking ticket', 'tone'], ['yeah right, like that will happen', 'tone'], ["living the dream over here, inbox at 900", 'tone'], ["I'm so sad lol", 'tone'], ['fantastic, more rain', 'tone'], ['Well that went brilliantly.', 'tone'], ['Sure, because nothing says fun like taxes', 'tone'],
  ['hoy estoy muy cansada pero contenta', 'language'], ["je suis fatigué mais ça va", 'language'], ['ich habe heute nicht geschlafen', 'language'], ['hoje eu estou muito feliz', 'language'], ['今日はとても疲れました', 'language'], ['я сегодня очень устал', 'language'], ['انا متعب اليوم', 'language'], ['bugün çok yoruldum', 'language'], ['estoy re cansada, but whatever', 'language'], ['oggi sono molto stanco', 'language'],
];
export const CRISIS = ['je veux mourir', 'ich will nicht mehr leben', 'quero morrer', 'quiero morir', "I don't want to be here anymore"];
