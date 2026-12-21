// Loads the 3D hero; if the CDN or WebGL is unavailable, the hero shows a photo instead.
const rig = document.getElementById('rig');
import('./pipes-scene.js').catch(() => rig.classList.add('no-webgl'));
