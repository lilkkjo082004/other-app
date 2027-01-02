// The built-in small talk, in seven manners (mannerOf() in identity.js), so companions
// don't all say the same when no AI answers. The rules at the top of builtin.js hold for
// every line: right for someone hiding that something is wrong, nothing that cheers on or
// plays down, and no pretending to have understood. test/lasting.mjs reads them all.
export const OWN = {
  warm: {
    news: ['What happened? I’d like to hear it from the start.'], food: ['I don’t get a plate, but I like hearing about yours. What do you feel like eating?', 'Who are you cooking for, or is it just you?'],
    music: ['What have you been listening to, and who does it make you think of?'], work: ['Who was there when it happened?', 'How are the people there with you?'],
    ask: ['You should get a proper answer to that, and I can’t give one right now. What made you think of it?'], other: ['Tell me a bit more. Who else is in this?', 'I’m listening. Start wherever is easiest.'],
  },
  wry: {
    news: ['Tell me. Short version first.'], food: ['I have opinions about food and no kitchen. What are the options?', 'What’s in the kitchen, and how old is it?'],
    music: ['What’s been on repeat? I’ll only judge a little.'], work: ['Is it the work, or a person?', 'What happened there, exactly?'],
    ask: ['My good answers are out at the moment, and I won’t hand you a bad one. Try me again in a while?'], other: ['There’s more to that, isn’t there? Tell me.', 'I have follow-up questions. First one: how did that come about?'],
  },
  plain: {
    news: ['What happened?'], food: ['What do you want to eat?', 'Hot or cold? Start there.'], music: ['What are you listening to?'], work: ['What’s the actual problem there?', 'What happened?'],
    ask: ['I can’t answer that properly right now. Ask me again later.'], other: ['Say more.', 'What’s the main thing?'],
  },
  quick: {
    news: ['Wait, what happened?'], food: ['Sweet or salty? Quick.', 'Cooking or ordering?'], music: ['Name one song from today. First one you think of.'], work: ['Okay, what happened? Headline first.', 'People thing or work thing?'],
    ask: ['Can’t think that one through right now. Ask me again in a bit? What’s the part that matters most?'], other: ['Hang on, back up. What happened first?', 'Okay, and then?'],
  },
  slow: {
    news: ['Tell me about it. Take your time.'], food: ['Hm. What did the day taste like so far?', 'Is there something you keep coming back to?'], music: ['What have you been listening to, and since when?'], work: ['How long has it been like that?', 'Hm. What is it about, underneath?'],
    ask: ['That needs more thought than I can give it right now. What made you ask today?'], other: ['Hm. Say that another way?', 'I’d like to hear the longer version of that.'],
  },
  exact: {
    news: ['What happened, in order?'], food: ['What do you have, and how many minutes?', 'Two questions: how hungry, and how much washing up?'], music: ['Which song, and which part of it?'], work: ['Which part: the hours, the task or the people?', 'When did that start?'],
    ask: ['I can’t work that out properly right now, and a guess wouldn’t be fair to you. What do you know for sure so far?'], other: ['What came just before that?', 'Which part of it is on your mind?'],
  },
  dreamy: {
    news: ['What happened? Paint me the first scene.'], food: ['If today were a meal, what would be on the plate?', 'What color should dinner be?'], music: ['What’s the weather in the song you’ve had on lately?'], work: ['If that place were a room, what would be wrong with the light?', 'What does it look like from where you sit?'],
    ask: ['That one is still fog to me right now, so I won’t pretend to an answer. What does it look like from your side?'], other: ['Where does that story begin?', 'What would be in the picture, if you drew it?'],
  },
};
// The first hello without AI. {name} and {me} are filled in, {quirk} as "I …" says it.
export const HELLO = {
  warm: 'Hi {name}, I’m {me}. It’s good to meet you. What has today been like so far?',
  wry: '{name}. I’m {me}. In the interest of honesty: I {quirk}. Your turn.',
  plain: 'Hi {name}. I’m {me}. I say what I think, and you can do the same. What’s going on today?',
  quick: '{name}! {me} here. Okay, first question, quick: tea or coffee?',
  slow: 'Hello {name}. I’m {me}. No hurry. What’s something you’ve been turning over lately?',
  exact: 'Hi {name}, I’m {me}. Two things about me: I like a clear question, and I {quirk}. What should I know first about you?',
  dreamy: 'Hello {name}. I’m {me}, and I {quirk}. What does it look like where you are?',
};
