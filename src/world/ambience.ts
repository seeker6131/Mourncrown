// Ambient pixel particles per land, following the camera: fireflies and leaves in the forest and the villages,
// ghost wisps in the haunted woods, embers and ash in the lava lands, snow on the mountain, dust motes in the dungeon.
// Plain pixels (no blur) to match the art; light enough for phones.
import { gfx } from '../core/uiOptions';
import Phaser from 'phaser';

function dot(scene: Phaser.Scene, key: string, w: number, h: number, col: string) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d')!; k.fillStyle = col; k.fillRect(0, 0, w, h);
  scene.textures.addCanvas(key, c);
}
function leaf(scene: Phaser.Scene) {
  if (scene.textures.exists('amb_leaf')) return;
  const c = document.createElement('canvas'); c.width = 3; c.height = 2; const k = c.getContext('2d')!;
  k.fillStyle = '#8a6a2a'; k.fillRect(0, 0, 2, 1); k.fillStyle = '#6a8a32'; k.fillRect(1, 1, 2, 1);
  scene.textures.addCanvas('amb_leaf', c);
}

export type Land = 'forest' | 'haunt' | 'lava' | 'snow' | 'dung' | 'heaven' | 'div1' | 'div2' | 'div3' | 'div4' | 'td1' | 'td2' | 'td3' | 'village' | 'room';
/** start the ambience; it follows the main camera until the scene shuts down */
export function ambience(scene: Phaser.Scene, land: Land) {
  if (land === 'room' || gfx.low) return;   // (low graphics: no weather particles)
  const cam = scene.cameras.main;
  const view = () => cam.worldView;
  const zone = (pad = 40) => ({ type: 'random' as const, source: { getRandomPoint: (p: Phaser.Types.Math.Vector2Like) => { const v = view(); p.x = v.x - pad + Math.random() * (v.width + pad * 2); p.y = v.y - pad + Math.random() * (v.height + pad * 2); return p; } } as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource });
  const top = () => ({ type: 'random' as const, source: { getRandomPoint: (p: Phaser.Types.Math.Vector2Like) => { const v = view(); p.x = v.x - 60 + Math.random() * (v.width + 120); p.y = v.y - 10; return p; } } as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource });
  const bottom = () => ({ type: 'random' as const, source: { getRandomPoint: (p: Phaser.Types.Math.Vector2Like) => { const v = view(); p.x = v.x + Math.random() * v.width; p.y = v.y + v.height + 6; return p; } } as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource });
  const D = 99978;
  if (land.startsWith('div') || land.startsWith('td')) { sky(scene, land as 'div1'); land = land === 'td2' ? 'lava' : 'heaven'; }   // (⚔ the forge: embers)   // (the god lands: their own light, then the heaven motes)
  else if (land === 'heaven') sky(scene, 'heaven');
  if (land === 'forest' || land === 'village') {
    dot(scene, 'amb_fly', 2, 2, '#e8ff8a'); leaf(scene);
    scene.add.particles(0, 0, 'amb_fly', { emitZone: zone(), lifespan: { min: 2600, max: 4200 }, speedX: { min: -8, max: 8 }, speedY: { min: -8, max: 6 }, alpha: { values: [0, 1, 0.2, 1, 0] }, blendMode: 'ADD', frequency: land === 'village' ? 380 : 220, quantity: 1 }).setDepth(D);
    scene.add.particles(0, 0, 'amb_leaf', { emitZone: top(), lifespan: 7000, speedX: { min: 6, max: 16 }, speedY: { min: 14, max: 22 }, rotate: { min: 0, max: 360 }, alpha: { start: 0.9, end: 0.6 }, frequency: land === 'village' ? 1400 : 700, quantity: 1 }).setDepth(D);
  } else if (land === 'haunt') {
    dot(scene, 'amb_wisp', 2, 2, '#c8b8ff');
    scene.add.particles(0, 0, 'amb_wisp', { emitZone: zone(), lifespan: { min: 3000, max: 5000 }, speedX: { min: -6, max: 6 }, speedY: { min: -14, max: -4 }, alpha: { values: [0, 0.9, 0.5, 0] }, scale: { start: 1, end: 2 }, blendMode: 'ADD', frequency: 160, quantity: 1 }).setDepth(D);
    if (scene.textures.exists('td_puff')) scene.add.particles(0, 0, 'td_puff', { emitZone: zone(80), lifespan: 6000, speedX: { min: 4, max: 10 }, scale: { start: 1.6, end: 2.6 }, alpha: { values: [0, 0.14, 0] }, tint: 0x8a7ab8, frequency: 500, quantity: 1 }).setDepth(D - 1);
  } else if (land === 'heaven') {   // 🪽 Fallen Heaven: gold motes drifting up, a few pale feathers falling
    dot(scene, 'amb_mote', 2, 2, '#ffe9a0'); dot(scene, 'amb_feather', 2, 1, '#e8e0ff');
    scene.add.particles(0, 0, 'amb_mote', { emitZone: zone(), lifespan: { min: 3000, max: 5000 }, speedX: { min: -5, max: 5 }, speedY: { min: -16, max: -6 }, alpha: { values: [0, 0.9, 0.4, 0] }, blendMode: 'ADD', frequency: 140, quantity: 1 }).setDepth(D);
    scene.add.particles(0, 0, 'amb_feather', { emitZone: top(), lifespan: 9000, speedX: { min: -6, max: 6 }, speedY: { min: 8, max: 14 }, rotate: { min: 0, max: 360 }, alpha: 0.7, frequency: 700, quantity: 1 }).setDepth(D);
  } else if (land === 'lava') {
    dot(scene, 'amb_ember', 2, 2, '#ffb04a'); dot(scene, 'amb_ash', 1, 1, '#9a8a80');
    scene.add.particles(0, 0, 'amb_ember', { emitZone: bottom(), lifespan: { min: 3000, max: 5200 }, speedX: { min: -10, max: 10 }, speedY: { min: -46, max: -22 }, alpha: { values: [1, 0.8, 0] }, blendMode: 'ADD', frequency: 110, quantity: 1 }).setDepth(D);
    scene.add.particles(0, 0, 'amb_ash', { emitZone: top(), lifespan: 8000, speedX: { min: -4, max: 8 }, speedY: { min: 10, max: 18 }, alpha: 0.7, frequency: 120, quantity: 1 }).setDepth(D);
  } else if (land === 'snow') {
    dot(scene, 'amb_snow', 2, 2, '#ffffff'); dot(scene, 'amb_snow1', 1, 1, '#e8f4ff');
    scene.add.particles(0, 0, 'amb_snow', { emitZone: top(), lifespan: 9000, speedX: { min: -12, max: 4 }, speedY: { min: 20, max: 34 }, accelerationX: { min: -3, max: 3 }, alpha: 0.95, frequency: 60, quantity: 1 }).setDepth(D);
    scene.add.particles(0, 0, 'amb_snow1', { emitZone: top(), lifespan: 12000, speedX: { min: -6, max: 2 }, speedY: { min: 10, max: 18 }, alpha: 0.7, frequency: 50, quantity: 1 }).setDepth(D - 1);
  } else if (land === 'dung') {
    dot(scene, 'amb_dust', 1, 1, '#d8d0b8');
    scene.add.particles(0, 0, 'amb_dust', { emitZone: zone(), lifespan: { min: 4000, max: 6000 }, speedX: { min: -3, max: 3 }, speedY: { min: -3, max: 3 }, alpha: { values: [0, 0.8, 0] }, frequency: 90, quantity: 1 }).setDepth(D);
  }
}

/** 🌤 (director 8 Dec: "prettier heaven / god maps — light and atmosphere") screen light over the lands above: slow light
 *  shafts from the top, a soft coloured vignette, cloud shadows drifting over the ground; the storm land flashes now and
 *  then, the star land twinkles. All see-through (ADD / low alpha) and fixed to the screen; low graphics skips it all. */
const SKY = {
  heaven: { ray: 0xd8c8ff, vig: 0x1a0a3a, va: 0, shade: false },   // (director 8 Dec: "too dark — can players see themselves / skills?" → a light edge, no cloud shadows)
  div1: { ray: 0xffe8a0, vig: 0x5a3a0a, va: 0.28, shade: true },
  div2: { ray: 0xa8d0ff, vig: 0x0a1a3a, va: 0.45, shade: true },
  div3: { ray: 0xc8b0ff, vig: 0x05041a, va: 0.55, shade: false },
  div4: { ray: 0x7ae8ff, vig: 0x02030c, va: 0.62, shade: false },
  td1: { ray: 0x7ae8d0, vig: 0x021a1e, va: 0.5, shade: true },   // (⚔ the team dungeon: sea light under water · forge glow · mirror dark)
  td2: { ray: 0xffa040, vig: 0x1a0802, va: 0.5, shade: true },
  td3: { ray: 0xc89aff, vig: 0x08041a, va: 0.6, shade: false },   // (🌌 the space station: cold cyan light, a deep black edge)
} as const;
function skyTex(scene: Phaser.Scene) {
  if (!scene.textures.exists('amb_ray')) {   // a soft vertical beam: bright at the top, gone at the bottom, soft sides
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const k = c.getContext('2d')!;
    const g = k.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    k.fillStyle = g; k.fillRect(0, 0, 64, 256);
    k.globalCompositeOperation = 'destination-in'; const h = k.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
    k.fillStyle = h; k.fillRect(0, 0, 64, 256); scene.textures.addCanvas('amb_ray', c);
  }
  if (!scene.textures.exists('amb_vig')) {   // clear in the middle, dark at the edges
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const k = c.getContext('2d')!;
    const g = k.createRadialGradient(128, 128, 60, 128, 128, 182); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)');
    k.fillStyle = g; k.fillRect(0, 0, 256, 256); scene.textures.addCanvas('amb_vig', c);
  }
  if (!scene.textures.exists('amb_cloud')) {   // a soft blob for cloud shadows
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const k = c.getContext('2d')!;
    const g = k.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    k.fillStyle = g; k.fillRect(0, 0, 128, 128); scene.textures.addCanvas('amb_cloud', c);
  }
}
function sky(scene: Phaser.Scene, kind: keyof typeof SKY) {
  skyTex(scene); const k = SKY[kind], cam = scene.cameras.main, D = 99977, objs: Phaser.GameObjects.GameObject[] = [];
  const vig = scene.add.image(0, 0, 'amb_vig').setOrigin(0).setScrollFactor(0).setTint(k.vig).setAlpha(k.va).setDepth(D); objs.push(vig);
  const rays = Array.from({ length: 5 }, (_, i) => {
    const r = scene.add.image(0, 0, 'amb_ray').setOrigin(0.5, 0).setScrollFactor(0).setBlendMode(Phaser.BlendModes.ADD).setTint(k.ray).setRotation(-0.35).setAlpha(0).setDepth(D - 0.5);
    scene.tweens.add({ targets: r, alpha: { from: 0.04, to: 0.16 }, duration: 3000 + i * 900, yoyo: true, repeat: -1, delay: i * 600, ease: 'Sine.easeInOut' });
    objs.push(r); return r;
  });
  const fit = () => {
    const w = cam.width, h = cam.height; vig.setDisplaySize(w, h);
    rays.forEach((r, i) => r.setPosition(w * (0.1 + i * 0.22), -20).setDisplaySize(40 + (i % 2) * 50, h * 1.3));
  };
  fit(); scene.scale.on('resize', fit);
  if (k.shade) for (let i = 0; i < 4; i++) {   // ☁ cloud shadows drifting across the ground
    const v = cam.worldView, c = scene.add.image(v.x + Math.random() * v.width, v.y + Math.random() * v.height, 'amb_cloud').setTint(0x000010).setAlpha(0.13).setScale(3 + Math.random() * 2, 1.6 + Math.random()).setDepth(D - 1);
    objs.push(c);
    const mv = () => { const vv = cam.worldView; c.x += 0.25; c.y += 0.08; if (c.x - c.displayWidth / 2 > vv.right + 50 || c.y - c.displayHeight / 2 > vv.bottom + 50 || c.x + c.displayWidth / 2 < vv.x - 400 || c.y + c.displayHeight / 2 < vv.y - 400) { c.x = vv.x - c.displayWidth / 2; c.y = vv.y + Math.random() * vv.height; } };
    scene.events.on('update', mv); scene.events.once('shutdown', () => scene.events.off('update', mv));   // (the scene lives on after a restart: drop the listener)
  }
  if (kind === 'div2') {   // ⚡ a far flash of lightning now and then
    const fl = scene.add.rectangle(0, 0, 10, 10, 0xd8e8ff).setOrigin(0).setScrollFactor(0).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(D); objs.push(fl);
    const go = () => { fl.setSize(cam.width, cam.height); scene.tweens.chain({ targets: fl, tweens: [{ alpha: 0.28, duration: 60 }, { alpha: 0.05, duration: 90 }, { alpha: 0.2, duration: 50 }, { alpha: 0, duration: 400 }] }); scene.time.delayedCall(6000 + Math.random() * 9000, go); };
    scene.time.delayedCall(4000, go);
  }
  if (kind === 'div3' || kind === 'div4') {   // ✨ stars twinkling all over the void
    dot(scene, 'amb_star', 2, 2, '#ffffff');
    const v = () => cam.worldView;
    objs.push(scene.add.particles(0, 0, 'amb_star', { emitZone: { type: 'random', source: { getRandomPoint: (p: Phaser.Types.Math.Vector2Like) => { const w = v(); p.x = w.x + Math.random() * w.width; p.y = w.y + Math.random() * w.height; return p; } } as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource }, lifespan: { min: 1200, max: 2400 }, scale: { values: [0.5, 1.5, 0.5] }, alpha: { values: [0, 1, 0] }, tint: [0xffffff, 0xd8c8ff, 0xffe8a0], blendMode: 'ADD', frequency: 70 }).setDepth(D - 1));
  }
  scene.events.once('shutdown', () => { scene.scale.off('resize', fit); objs.forEach(o => o.destroy()); });
}
