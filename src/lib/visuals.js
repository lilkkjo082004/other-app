// The visual update (isometric Space, new companion shapes) is off unless the
// build asks for it, so other work can be merged and released without it.
//   Try it:   VITE_NEW_VISUALS=1 npm run dev
// Do not set this in release.yml until the owner approves the visual master and
// the gate in docs/SPACE_INTEGRATION_PLAN.md is met; test/space.mjs checks.
export const NEW_VISUALS = ((import.meta.env && import.meta.env.VITE_NEW_VISUALS) || '') === '1';
