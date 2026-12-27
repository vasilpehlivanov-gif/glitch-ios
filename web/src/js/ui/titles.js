'use strict';
/* More title templates. T(name, font, style, arrives, leaves, repeats, height) with animations named as in the list. */
(() => {
  TITLE_PRESETS.forEach(p => p[2] = 'Classics');
  let group = '';
  const anim = (name, kind) => {
    if (!name) return null;
    const a = ANIM_BY_ID.get('t_' + slug(name));
    if (!a || a.kind !== kind) throw new Error('No title animation called ' + name);
    return { id: a.id, dur: a.dur };
  };
  const T = (name, font, content, style, inn, out, loop, y) => TITLE_PRESETS.push([name, { text: { font, content, ...style }, anim: { in: anim(inn, 'i'), out: anim(out, 'o'), loop: loop ? anim(loop, 'l').id : '' }, ...(y ? { y } : {}) }, group]);

  group = 'Releases';
  T('Out Friday', 'Bebas Neue', 'OUT FRIDAY', { size: 230, tracking: 8 }, 'Kinetic Stack Up', 'Slide Up Out', '');
  T('New Single', 'Archivo Black', 'NEW SINGLE', { size: 134, color: '#000000', bg: '#ffe14d' }, 'Hype Block Party', 'Wipe Away', '');
  T('Official Video', 'Oswald', 'OFFICIAL MUSIC VIDEO', { size: 70, tracking: 14 }, 'Elegant Wide Settle', 'Fade Out', '', .34);
  T('Album Cover', 'Cinzel', 'THE ALBUM', { size: 140, color: '#f2d58a', color2: '#9a6a18', tracking: 8 }, 'Epic Metal Sweep', 'Blur Out', '');
  T('Stream Now', 'Anton', 'STREAM\nNOW', { size: 260, italic: true }, 'Hype Triple Hit', 'Smash Out', 'Beat Pop') ;
  T('Featuring', 'Montserrat', 'feat. SOMEONE', { size: 76, bold: true, color: '#ff4d8d' }, 'Gentle Slide Left', 'Slide Right Out', '', .12);
  T('Drop Date', 'Space Grotesk', '01.01.2027', { size: 150, bold: true, stroke: 4 }, 'Tech Binary Resolve', 'Tech Delete Back', '');
  T('Tour Dates', 'Barlow Condensed', 'SOFIA   12 MAR\nPLOVDIV   19 MAR\nVARNA   26 MAR', { size: 90, leading: 1.25, bold: true }, 'Kinetic Side Slam', 'Kinetic Side Exit', '');

  group = 'Lyrics';
  T('Clean Lyric', 'Inter', 'say it one more time', { size: 74, bold: true, shadow: 6 }, 'Lyric Float Up', 'Lyric Fade Upward Out', '', .3);
  T('Karaoke', 'Poppins', 'sing it with me', { size: 80, bold: true, stroke: 5 }, 'Lyric Karaoke Fill', 'Fade Out', '', .3);
  T('Big Words', 'Anton', 'I CAN\'T\nSTOP NOW', { size: 210, leading: 1 }, 'Lyric Word Slam', 'Lyric Zoom Past Out', '');
  T('Handwritten', 'Caveat', 'thinking about you', { size: 130, shadow: 5 }, 'Word Wipe Reveal', 'Lyric Smoke Out', 'Lyric Gentle Sway', .24);
  T('Marker Scrawl', 'Permanent Marker', 'no more waiting', { size: 110, color: '#fff36b', stroke: 6 }, 'Lyric Bounce Words', 'Lyric Fall Apart Out', '', .26);
  T('Serif Whisper', 'Instrument Serif', 'stay a little longer', { size: 110, italic: true }, 'Lyric Breathe In', 'Elegant Blur Letters Out', '', .2);
  T('Script Glow', 'Dancing Script', 'midnight feeling', { size: 150, glow: 26, glowColor: '#ff5fc4' }, 'Retro Neon Script', 'Bloom Out', 'Dream Soft Focus', .2);
  T('Active Word', 'Montserrat', 'we run the night', { size: 92, bold: true, upper: true }, 'Lyric Line Wipe', 'Lyric Wipe Away Line', 'Lyric Active Glow', .3);

  group = 'Hype';
  T('Sticker Slap', 'Luckiest Guy', 'SHEESH!', { size: 270, color: '#ffd21f', stroke: 12 }, 'Hype Sticker Slap', 'Hype Bounce Out', '');
  T('Money', 'Bungee', 'GET PAID', { size: 190, color: '#39e06a', stroke: 8 }, 'Hype Money Drop', 'Hype Rip Out', 'Beat Pop');
  T('Gold Flex', 'Alfa Slab One', 'ON TOP', { size: 234, color: '#ffc933', color2: '#a86b00', stroke: 6, strokeColor: '#3d2600' }, 'Hype Gold Flex', 'Hype Burnout', 'Hype Gold Shine');
  T('Warning', 'Black Ops One', 'WARNING', { size: 182, color: '#000000', bg: '#ffd400' }, 'Hype Siren', 'Flash Fade Out', 'Tech Status Blink', -.28);
  T('Bass Drop', 'Rubik Mono One', 'DROP', { size: 270, glow: 20 }, 'Hype Bass Drop In', 'Impact Fade Out', 'Hype Shake Loud');
  T('Spray Tag', 'Rubik Spray Paint', 'TAGGED', { size: 236, color: '#ff3df0' }, 'Hype Spray On', 'Burn Away', '');
  T('Freight', 'Racing Sans One', 'FULL SPEED', { size: 180, italic: true, color: '#ff3b30', stroke: 6, strokeColor: '#ffffff' }, 'Hype Freight Train', 'Fast Rotate Out', '');
  T('Comic Boom', 'Bangers', 'BOOM!', { size: 320, color: '#ff6a00', stroke: 14 }, 'Hype Boom', 'Kinetic Blow Up', '');

  group = 'Retro';
  T('Insert Coin', 'Press Start 2P', 'INSERT COIN', { size: 78, color: '#ffe14d', shadow: 8 }, 'Arcade Insert', 'Arcade Power Down', 'Tech Status Blink', .3);
  T('High Score', 'VT323', 'HIGH SCORE\n999999', { size: 150, color: '#38ff7a', glow: 14, glowColor: '#1aff55' }, 'Arcade High Score', 'Tech Delete Back', '');
  T('Sunset Drive', 'Monoton', 'SUNSET', { size: 220, color: '#ff8a3d', color2: '#ff2f92', glow: 18, glowColor: '#ff2f92' }, 'Retro Sunset Rise', 'Soft Drop Out', '');
  T('Disco Night', 'Righteous', 'DISCO NIGHT', { size: 160, color: '#ff3df0', stroke: 5, strokeColor: '#ffffff' }, 'Retro Disco Spin', '3D Spin Out', 'Retro Funk Wiggle');
  T('Groovy', 'Shrikhand', 'good vibes', { size: 172, color: '#ffb23d', stroke: 8, strokeColor: '#5a1d0a' }, 'Letter Spring In', 'Elastic Snap Out', 'Retro Groovy Wave');
  T('VHS Tape', 'VT323', 'PLAY ▶ 1997', { size: 120, shadow: 5 }, 'Retro VCR Skip', 'Tape Stop Text', 'Retro Antenna', -.36);
  T('Old Cinema', 'Limelight', 'THE END', { size: 210, color: '#f4ecd8' }, 'Elegant Soft Iris', 'Iris Close', 'Projector Flicker');
  T('Chrome 80s', 'Audiowide', 'OVERDRIVE', { size: 152, color: '#e8f6ff', color2: '#4a7dff', stroke: 5, strokeColor: '#101a55' }, 'Retro Chrome Sweep', 'Tape Rewind Out', 'Highlight Sweep');

  group = 'Dark and horror';
  T('Blood Title', 'Creepster', 'NIGHTMARE', { size: 220, color: '#c4001a' }, 'Horror Blood Drip', 'Horror Melt Away', 'Horror Breathing Dark');
  T('Jumpscare', 'Nosifer', 'BOO', { size: 300, color: '#d8001e' }, 'Horror Jumpscare', 'Horror Vanish Scream', 'Horror Tremble');
  T('Creep', 'Butcherman', 'don\'t look back', { size: 110, color: '#d8e6d0' }, 'Horror Creep In', 'Horror Swallowed', 'Horror Dying Bulb');
  T('Metal', 'Metal Mania', 'NO MERCY', { size: 230, color: '#d9dde2', color2: '#6c7178', stroke: 5 }, 'Epic Stone Break', 'Epic Ash Away', '');
  T('Gothic', 'UnifrakturMaguntia', 'Forever', { size: 260, color: '#ffffff', glow: 14, glowColor: '#8a0010' }, 'Horror Ghost Appear', 'Dissolve Out', '');

  group = 'Soft and elegant';
  T('Film Title', 'Playfair Display', 'a short film', { size: 130, italic: true }, 'Elegant Unveil', 'Elegant Unveil Out', '');
  T('Fashion', 'Italiana', 'MAISON', { size: 220, tracking: 18 }, 'Elegant Center Spread', 'Elegant Letter Lift Out', 'Elegant Shimmer');
  T('Dreaming', 'Cormorant Unicase', 'dreaming', { size: 190 }, 'Dream Letter Feathers', 'Dream Fade to Sky', 'Dream Float Loop');
  T('Starlight', 'Great Vibes', 'starlight', { size: 230, color: '#fff2c4' }, 'Dream Starlight', 'Dream Dissolve Haze', 'Dream Glow Waves');
  T('Minimal Chapter', 'Jost', 'CHAPTER ONE', { size: 70, tracking: 20 }, 'Elegant Rise Under Line', 'Elegant Curtain Out', '');

  group = 'Tech';
  T('System Boot', 'Share Tech Mono', '> loading track...\n> signal found', { size: 62, color: '#22d8ff', align: 'left' }, 'Tech Boot Sequence', 'Tech Shutdown', '', -.3);
  T('Hologram', 'Orbitron', 'HOLOGRAM', { size: 140, color: '#66f7ff', glow: 20, glowColor: '#22d8ff' }, 'Tech Hologram In', 'Tech Hologram Out', 'Tech Hologram Loop');
  T('Target', 'Chakra Petch', 'TARGET LOCKED', { size: 96, bold: true, color: '#ff2a3d' }, 'Tech Scan Lock', 'Tech Delete Back', 'Tech Status Blink', .3);
  T('Data Feed', 'Major Mono Display', 'transmission', { size: 100 }, 'Tech Data Stream', 'Glitch Burst Out', 'Tech Scan Pass');

  group = 'Social';
  T('Follow Me', 'Poppins', '@yourname', { size: 76, bold: true, color: '#000000', bg: '#ffffff' }, 'Soft Bounce In', 'Fade and Slide Out', 'Soft Pulse', .38);
  T('Link In Bio', 'Outfit', 'LINK IN BIO', { size: 96, bold: true, bg: '#ff2e4d' }, 'Overshoot Pop', 'Scale Down Out', 'Rhythmic Pop', .32);
  T('Wait For It', 'Archivo Black', 'WAIT FOR IT...', { size: 110, stroke: 8 }, 'Word Pop Stagger', 'Fade Out', 'Heartbeat Pulse', -.34);
  T('Part Two', 'Bebas Neue', 'PART 2', { size: 170, color: '#000000', bg: '#ffffff' }, 'Kinetic Flat Open', 'Tech Shutdown', '', -.36);
  T('Sound On', 'Fredoka', '🔊 SOUND ON', { size: 100, stroke: 6 }, 'Smooth Pop In', 'Soft Shrink', 'Small Bounce', -.34);
})();
