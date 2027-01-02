// Load order for the player, the renderer and the bundler. Add new asset files here once and every episode can use them.
const STUDIO_FILES = [
  'engine/core.js', 'engine/camera.js', 'engine/rig.js', 'engine/actor.js', 'effects/effects.js', 'transitions/transitions.js', 'captions/captions.js', 'audio/lipsync.js',
  'props/props.js', 'environments/navy-room.js', 'environments/sets.js', 'environments/interview-room.js', 'environments/office.js', 'graphics/graphics.js', 'animations/clips.js', 'animations/clips-acting.js', 'graphics/detective.js', 'graphics/conversation.js', 'environments/ristorante.js', 'environments/cities.js', 'graphics/canary.js',
  'characters/_wardrobe.js', 'characters/patrick-jane.js', 'characters/mia.js', 'characters/waiter.js', 'characters/guard.js', 'characters/suspect.js', 'characters/supporting.js', 'engine/compositor.js',
];
if (typeof module !== 'undefined') module.exports = STUDIO_FILES;
