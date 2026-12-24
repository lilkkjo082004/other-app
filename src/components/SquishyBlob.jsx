import React from 'react';
import OriginalBlob from './OriginalBlob.jsx';
import JellyBlob from './JellyBlob.jsx';
import { NEW_VISUALS } from '../lib/visuals.js';
import { wearsNew } from '../lib/space/look.js';

// Every companion is drawn through here. They keep their original round body
// unless they were created with, or switched to, the new personality-based one.
export default function SquishyBlob({ originalPad, ...props }) {
  return NEW_VISUALS && wearsNew(props.comp) ? <JellyBlob {...props} /> : <OriginalBlob {...props} fixedPad={originalPad} />;
}
