import React from 'react';
import { NEW_VISUALS } from '../lib/visuals.js';
import ClassicSpace from './ClassicSpace.jsx';
import RoomSpace from './RoomSpace.jsx';

// One Space, two versions while the isometric room awaits release. ClassicSpace
// is removed in the step that turns the new visuals on for good.
export default function CompanionSpace(props) { return NEW_VISUALS ? <RoomSpace {...props} /> : <ClassicSpace {...props} />; }
