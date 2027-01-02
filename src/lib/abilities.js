// What companions may help with, and what they may bring up without being asked.
// Every one is the person's choice, all in one place. Saved in work.can as
// { key: { on, at } }; anything not there is on.
export const ABILITIES = [
  ['tasks', 'Tasks and reminders', 'Add things to your list, set reminders and tick things off when you ask.'],
  ['projects', 'Projects', 'Know the projects you share with them and keep notes and decisions when you ask.'],
  ['calendar', 'Calendar', 'Offer calendar entries, and know the events you chose to share.'],
  ['focus', 'Focus sessions', 'Start a quiet timer when you ask.'],
  ['local', 'Your area and weather', 'Use the area you set and today’s weather in suggestions.'],
  ['summaries', 'Long chats', 'Keep short notes of older parts of a chat, so you don’t have to repeat yourself. You can read and remove them under Memories.'],
];
export const STARTS = [
  ['reminders', 'Reminders you set', 'Tasks, calendar events and habits with a reminder.', 'You set a reminder for this.'],
  ['checkins', 'Daily check-in', 'Once a day, how you’re feeling.', 'This is the daily check-in.'],
  ['goals', 'Goals', 'A word when you finish one, and now and then a question about how it’s going.', 'This is about a goal on your Plan.'],
  ['welcome', 'When you come back', 'A greeting after a few hours, or how something you mentioned went.', 'You opened the app after a while.'],
  ['thoughts', 'Their own thoughts', 'Something they feel like sharing when it’s quiet.', 'It was quiet, and companions may share a thought.'],
  ['occasions', 'Occasions', 'Birthdays, anniversaries, seasons and milestones.', 'It marks an occasion.'],
  ['gifts', 'Letters and small gifts', 'Now and then, a note, a poem or a voice note.', 'Companions make small things now and then.'],
  ['places', 'Saved places', 'When you’re near a place you saved.', 'You’re near a place you saved.'],
];
export const can = (work, key) => work?.can?.[key]?.on !== false;
export const setCan = (work, key, on, now = Date.now()) => ({ ...work, can: { ...(work?.can || {}), [key]: { on, at: now } } });
export const mayBring = (work, key) => can(work, `start:${key}`);
export const whyText = (key) => STARTS.find((s) => s[0] === key)?.[3] || '';
