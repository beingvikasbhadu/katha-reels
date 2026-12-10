// v6 world preview: ?t=i shows background i with two figures standing in it (camera like a wide stage shot).
import { initTextures, GL } from './lib6.js';
import { sceneWorld, WR, SC, LAND6 } from './world6.js';
import { buildCharacter, drawPuppet, STAND, kOf } from './fig6.js';
const W = 1080, H = 1920, data = await (await fetch('/reel.json')).json(), g = document.getElementById('c').getContext('2d');
initTextures(); window.DUR = 1;
const LIST = [['river', 'day'], ['palace', 'dawn'], ['forest', 'day'], ['kailash', 'day'], ['devlok', 'divine'], ['battlefield', 'sunset'], ['night', 'night'], ['ashram', 'day'], ['lanka', 'day'], ['yamlok', 'blood'], ['ocean', 'day'], ['village', 'dawn']];
const cast = ['ram', 'sita', 'hanuman', 'ravana', 'krishna', 'shiva', 'vishnu', 'lakshman'];
window.render = t => {
  const [bg, tod] = LIST[Math.floor(t) % LIST.length], z = +(new URLSearchParams(location.search).get('z') ?? 1.0), cx = 960, cy = 905 - 540 / z - 40;
  const Cm = [z, 0, 0, z, W / 2 - cx * z, H / 2 - cy * z];
  const sw = sceneWorld(bg, tod, 1); g.setTransform(Cm[0] / SC, 0, 0, Cm[3] / SC, Cm[4] + WR[0] * Cm[0], Cm[5] + WR[1] * Cm[3]); g.drawImage(sw.c, 0, 0);
  const a = cast[(Math.floor(t) * 2) % cast.length], b = cast[(Math.floor(t) * 2 + 1) % cast.length];
  for (const [id, x, f] of [[a, 800, 1], [b, 1120, -1]]) { if (!data.cast[id].__b) { buildCharacter(id, data.cast[id]); data.cast[id].__b = 1; }
    drawPuppet(g, Cm, id, { x, y: 905 - STAND * kOf(id), face: f, handF: f > 0 ? [76, 30] : [8, 100], t }); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.font = '30px sans-serif'; g.fillText(bg + ' / ' + tod, 30, 50);
};
window.render(+(new URLSearchParams(location.search).get('t') ?? 0)); window.READY = true;
