// The first beta is for adults only (owner, 2027-01-02). Somebody under 18 who is already here, or says so in a chat, gets
// no companion replies, from the cloud or the device. Everything that protects them goes on underneath: the word checks,
// the second AI, the emergency text, the rules for under 18. So do downloading and deleting their data.
import { adultsOnly } from '../config.js';
import { isYoung } from './youth.js';
import { regionNow, whereTo } from './help.js';

export const closedTo = (profile, msgs) => adultsOnly() && isYoung(profile, msgs);
export const CLOSED = 'This beta of Other is only for people 18 and older, and something here says you’re younger, so companions can’t chat with you for now.';
export const closedLine = () => `${CLOSED} Your things are still yours: in Settings you can download or delete them, or correct it if we misread you. If someone is in danger, ${whereTo('danger', regionNow())}.`;
export const isClosedLine = (t) => String(t || '').startsWith(CLOSED);
