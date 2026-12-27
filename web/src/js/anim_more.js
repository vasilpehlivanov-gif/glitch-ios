'use strict';
/* The second animation set. Same one-line format as anim.js; new ids only, so old projects are untouched. */
const MORE_TEXT = {
'Lyric video': `
Lyric Float Up|i|w s=.8 d=1.1 e=out|a y.9 b.45
Lyric Float Down|i|w s=.8 d=1.1 e=out|a y-.9 b.45
Lyric Breathe In|i|w s=.7 d=1.3 e=inout|a s1.35 b.6
Lyric Word Snap|i|w s=.85 e=s2 d=.9|a s1.3
Lyric Word Slam|i|w s=.85 e=expo d=1|a:.15 s3.4 b.3
Lyric Karaoke Fill|i|w s=.95 e=lin d=1.8|col:#ffe14d a:.25
Lyric Ink Spread|i|w s=.7 d=1.2 e=inout|m:circ b.25
Lyric Line Wipe|i|n s=.8 d=1.4 e=lin|m:r edge
Lyric Lift and Glow|i|w s=.75 d=1|a y.5 g3
Lyric Soft Echo|i|W d=1.2|a echo3,0,.35 b.2
Lyric Bounce Words|i|w s=.8 e=bounce d=1.3|a:.2 y-.9 sq.12
Lyric Elastic Line|i|n s=.6 e=elastic d=1.2|a:.1 sx1.7 sy.5
Lyric Tracking Breathe|i|n s=.5 d=1.5 e=out|a tr.3 b.35
Lyric Tilt Words|i|w s=.7 e=back|a:.3 r.45 y.6
Lyric Side by Side|i|w o=alt s=.6 e=expo d=.8|a alt2.2,0
Lyric Up and Down|i|w o=alt s=.6 e=expo d=.8|a alt0,1.6
Lyric Fade Upward Out|o|w s=.8 d=1|a y-.8 b.4
Lyric Fall Apart Out|o|w s=.75 d=1|a y1.6 r.5
Lyric Zoom Past Out|o|w s=.8 e=in d=.8|a s3.2 b.8
Lyric Wipe Away Line|o|n s=.6 e=inout|m:l edge
Lyric Smoke Out|o|c o=rand s=.7 d=1.4|a y-.7 b1.6 s1.3
Lyric Gentle Sway|l|w|r~sin,.035,.45,.3 y~sin,.05,.45,.3
Lyric Word Ripple|l|w|y~pulse,-.22,.9,-.16
Lyric Active Glow|l|w|g~pulse,2.6,.8,-.22 s~pulse,.08,.8,-.22`,
'Kinetic type': `
Kinetic Stack Down|i|n s=.7 e=back d=.8|a:.1 y-2.6 sy1.5
Kinetic Stack Up|i|n s=.7 e=back d=.8|a:.1 y2.6 sy1.5
Kinetic Side Slam|i|n o=alt s=.55 e=expo d=.65|alt7,0 kx-.9 b.3
Kinetic Spin Words|i|w s=.6 e=back d=.9|a:.2 r3.1416 s.2
Kinetic Zoom Words|i|w o=center s=.6 e=expo d=.7|a s4 b.6
Kinetic Letter Hinge|i|c s=.6 e=back d=.9|w:hinge:1 a:5
Kinetic Domino|i|c s=.85 e=bounce d=1.2|r-1.5708 y-.5 a:8
Kinetic Accordion|i|c o=center s=.2 e=elastic d=1.1|a:.1 sx3.4
Kinetic Skew Race|i|w s=.55 e=expo d=.7|a x5 kx-1.8
Kinetic Cross In|i|w o=alt s=.3 e=out d=.9|alt3,1.8 r.5 a
Kinetic Scale Rain|i|c o=rand s=.7 e=in d=.9|a:.15 s3 y-1.6
Kinetic Pinch Open|i|W e=back d=.7|sx.02 sy1.9 a:5
Kinetic Flat Open|i|W e=back d=.7|sy.02 sx1.6 a:5
Kinetic Roll Across|i|c s=.65 e=out d=1|x3.4 r6.2832 a:4
Kinetic Jack In Box|i|c o=center s=.5 e=elastic d=1.3|y2 sy.1 a:6
Kinetic Push Through|i|w s=.8 e=in d=1|a:.15 s0 b.5
Kinetic Half Turn|i|c s=.55 e=out d=.8|fx.5 a:.2 y.5
Kinetic Split Lines|i|n o=alt s=.1 e=inout d=1|alt5,0 a
Kinetic Stretch Run|i|w s=.6 e=expo d=.8|x-4 sx2.6 sy.6 a:3
Kinetic Vertical Blinds|i|c s=.7 e=inout d=1|m:center a:6
Kinetic Scatter Out|o|c o=rand s=.3 e=in d=.8|scat6 a s1.6
Kinetic Stack Collapse|o|n s=.5 e=back d=.8|y2.8 sy.1 a:3
Kinetic Spin Away|o|w s=.5 e=in d=.8|r-4 s.1 a
Kinetic Side Exit|o|n o=alt s=.3 e=in d=.7|alt7,0 kx.9
Kinetic Domino Out|o|c s=.85 e=in d=1|r1.5708 y.8 a:3
Kinetic Blow Up|o|W e=in d=.6|a s7 tr.5
Kinetic Zip Up|o|c s=.6 e=back d=.7|y-4 sy2.4 sx.4 a:4
Kinetic Punch Loop|l|w|s^.3,10,1,stag r^.1,10,1,alt
Kinetic Seesaw|l|w|r~sin,.16,.9,3.1416
Kinetic Ticktock|l|c|r~sq,.24,1.2,.5
Kinetic Stepper|l|c|y~sq,-.2,1.4,.5`,
'Street and hype': `
Hype Stamp|i|w s=.7 e=in d=.6|a:.2 s4.6 r-.5 imp.22
Hype Sticker Slap|i|W e=back d=.35|a:.2 s2.6 r.28 sh.8
Hype Siren|i|W e=lin d=.7|col:#ff1030 strobe6 s1.25
Hype Money Drop|i|c o=rand s=.6 e=bounce d=1.1|y-3 col:#39e06a a:8
Hype Gold Flex|i|W d=1.1 e=out|col:#ffc933 g3.2 s1.5 sweep1 a:4
Hype Block Party|i|w s=.8 e=expo d=.9|bar imp.08
Hype Spray On|i|W d=1|m:brush col:#ff3df0 aura1.4
Hype Tag Draw|i|W e=inout d=1.3|outline m:r
Hype Alarm Pop|i|c o=rand s=.5 e=s3 d=.7|wh1 s2.4 blink
Hype Bass Drop In|i|W e=in d=.65|y-5 sy2.8 sx.5 imp.3
Hype Freight Train|i|W e=expo d=.55|x9 kx-2.2 b.7 echo4,.5,0
Hype Speed Stack|i|n s=.6 e=expo d=.7|x-6 echo3,-.4,0 kx.8
Hype Triple Hit|i|w s=.9 e=s3 d=.7|wh1 s2.8 a:10
Hype Crown Drop|i|c o=center s=.7 e=back d=1|a:.1 y-2.2 g3 col:#ffd21f
Hype Boom|i|W e=expo d=.5|a s0 aura1.6 imp.2
Hype Shockwave Text|i|W e=out d=.8|w:ripple:.7 s1.6 a:4
Hype Chain Swing|i|W e=elastic d=1.6|r.9 y-.8 a:8
Hype Neon Drip|i|W d=1.3 e=inout|w:melt:.7 col:#38ff7a g2.6 a:5
Hype Police Exit|o|W e=lin d=.8|col:#2b63ff strobe7 x1.5
Hype Bounce Out|o|c s=.6 e=back d=.8|y3 sq.2 a:3
Hype Burnout|o|W e=in d=1|col:#ff5a1f g4 b1 y-.4 a
Hype Rip Out|o|w o=alt s=.2 e=in d=.55|alt2.4,3 r.8
Hype Beat Stamp|l|W|s^.4,14 r^.07,14,1,alt
Hype Color Siren|l|w|col:#ff1030 col~sq,1,2,.5 g~const,1.5,1
Hype Bounce Hard|l|c|y^-.8,5,1,stag sy^.2,9,1,stag
Hype Shake Loud|l|W|x~noise,.12,28 y~noise,.09,28,4 r~noise,.05,20
Hype Gold Shine|l|W|col:#ffc933 col~const,1 sweep~saw01,1,.7 g~const,1,1`,
'Elegant and clean': `
Elegant Unveil|i|W d=2 e=inout|m:softl tr.08 a:3
Elegant Letter Rise|i|c s=.8 d=1.8 e=out|a y.5
Elegant Letter Sink|i|c s=.8 d=1.8 e=out|a y-.5
Elegant Blur Letters|i|c o=rand s=.7 d=2 e=inout|a b.9
Elegant Center Spread|i|c o=center s=.6 d=1.6 e=inout|a y.3 b.3
Elegant Edge Meet|i|c o=edges s=.6 d=1.6 e=inout|a x.0 b.7
Elegant Thin Open|i|W d=1.5 e=inout|sy.0 a:2 tr.1
Elegant Wide Settle|i|W d=2 e=out|a tr.24 b.15
Elegant Tight Settle|i|W d=2 e=out|a tr-.12 s1.06
Elegant Rise Under Line|i|n s=.4 d=1.3 e=expo|m:win y1.1
Elegant Quiet Zoom|i|W d=2.2 e=out|a s1.18
Elegant Light Pass|i|W d=1.8 e=inout|m:diag sweep1 a:4
Elegant Soft Iris|i|W d=1.5 e=inout|m:iris b.25
Elegant Curtain|i|W d=1.6 e=inout|m:doors
Elegant Horizon|i|W d=1.6 e=inout|m:center a:3
Elegant Unveil Out|o|W d=1.5 e=inout|m:softr tr.1
Elegant Letter Lift Out|o|c s=.8 d=1.4 e=in|a y-.5
Elegant Blur Letters Out|o|c o=rand s=.7 d=1.4 e=in|a b.9
Elegant Curtain Out|o|W d=1.3 e=inout|m:doors
Elegant Slow Recede|o|W d=1.8 e=in|a s.86 b.2
Elegant Slow Drift|l|W|x~sin,.07,.14 g~sin01,.6,.2
Elegant Shimmer|l|c|g~pulse,1.6,.3,.05
Elegant Air|l|c|y~sin,.035,.35,.06`,
'Retro and arcade': `
Arcade Insert|i|W e=s5 d=.8|blink y1.4 col:#ffe14d
Arcade High Score|i|c s=.9 e=lin d=1.2|type cur col:#38ff7a g1.4
Arcade Level Up|i|c s=.7 e=s4 d=1|y1.6 col:#ff3df0 a:6
Arcade Power Down|o|c s=.7 e=s4 d=.9|y1.6 col:#ff3df0 a:4
Arcade Pixel Boot|i|W e=s7 d=1|pix.3 a:3
Arcade Pixel Quit|o|W e=s7 d=.9|pix.3 a:2
Arcade Coin Flip|i|c s=.6 d=.9 e=out|fx1.5 y-.8 a:4
Arcade Warp Pipe|i|W e=s8 d=1|m:u y2 echo3,0,.3
Arcade Scan Load|i|W e=s12 d=1.2|m:d col:#22d8ff
Retro Neon Script|i|W d=1.4 e=lin|outline g2.8 col:#ff3d9a a:6
Retro Chrome Sweep|i|W d=1.3 e=inout|col:#bfe4ff sweep1 m:diag g1.2
Retro Sunset Rise|i|W d=1.6 e=out|col:#ff8a3d y1.3 m:u g1.6
Retro Disco Spin|i|W d=1.2 e=out|r6.2832 s.1 col:#ff3df0 a:4
Retro Funk Wiggle|l|c|r~sin,.2,1.3,.14 y~sin,.07,1.3,.14
Retro Rainbow Cycle|l|c|col:#ff3355 col~const,1 hue~saw,1,.4,.06
Retro Marquee|l|c|g~sq,2.4,1.6,.25 col:#ffd21f col~const,1
Retro Groovy Wave|l|c|y~sin,.2,.7,.12 sx~sin,.14,.7,.12
Retro Typewriter Keys|i|c s=.97 e=lin d=1.6|type imp.05
Retro Teletype Out|o|c o=rev s=.95 e=lin d=1.2|type cur
Retro VCR Skip|i|W e=s6 d=.7|jx1.2 sl1 rgb.3
Retro Antenna|l|W|sl~noise,.5,8 rgb~noise,.08,8`,
'Horror and dark': `
Horror Creep In|i|W d=2.6 e=inout|a s.7 b.9 col:#8a0010
Horror Blood Drip|i|W d=1.8 e=inout|w:melt:1.3 col:#c4001a a:4
Horror Jumpscare|i|W e=in d=.3|a:.1 s8 wh1 jx1
Horror Flicker Alive|i|W e=lin d=1.6|blink b.3 col:#d8e6d0
Horror Possessed Letters|i|c o=rand s=.6 d=1.3|a jy.9 r1.4 scr:sym
Horror Shadow Rise|i|c s=.6 d=1.6 e=out|a y1.2 sy2.6 col:#000000
Horror Ghost Appear|i|W d=2 e=inout|a echo4,.3,-.15 b1.1
Horror Claw Tear|i|W e=expo d=.6|sl4.5 kx1.6 col:#ff1030
Horror Melt Away|o|c o=rand s=.6 d=1.6 e=in|y2.2 sy2 sx.6 col:#8a0010 a:3
Horror Vanish Scream|o|W d=.7 e=in|w:turb:1.6 s1.8 wh.4 a
Horror Swallowed|o|W d=1.2 e=in|s.2 b1.4 col:#000000 a
Horror Tremble|l|c|x~noise,.05,34 y~noise,.05,34,8 r~noise,.06,22
Horror Heartbeat Red|l|W|col:#c4001a col~heart,1,.9 s~heart,.12,.9
Horror Dying Bulb|l|W|a~noise,.7,9 b~noise,.12,9
Horror Breathing Dark|l|W|s~sin,.09,.22 aura~sin01,.9,.22`,
'Dreamy and soft': `
Dream Bloom|i|W d=1.9 e=inout|a b1.4 g3 s1.14
Dream Letter Feathers|i|c o=rand s=.75 d=1.8 e=out|a y-1.1 r.8 b.4
Dream Cloud Drift|i|w s=.6 d=1.8 e=out|a x-1.2 y.4 b1.2
Dream Bubble Up|i|c o=rand s=.7 d=1.6 e=back|a:.3 y1.6 s.3
Dream Underwater|i|W d=1.8 e=inout|w:liquid:.7 a b.35
Dream Pink Haze|i|W d=1.6 e=out|a col:#ff9ad5 aura1.2 b.4
Dream Starlight|i|c o=rand s=.85 d=1.8 e=out|a s2 g3.4 col:#fff2a8
Dream Petal Fall|i|c s=.7 d=1.6 e=out|a y-1.8 x.5 r-1.6
Dream Fade to Sky|o|c o=rand s=.75 d=1.6|a y-1.6 r-.6 b.6
Dream Dissolve Haze|o|W d=1.6|a b1.6 g2.5 s1.12
Dream Underwater Out|o|W d=1.4|w:liquid:.8 a y.4
Dream Float Loop|l|c|y~sin,.09,.3,.07 r~sin,.04,.22,.11 g~sin01,1.2,.3,.07
Dream Glow Waves|l|c|g~sin01,2.8,.55,.09 col:#b9a5ff col~const,1
Dream Soft Focus|l|W|b~sin01,.55,.22 g~sin01,1.5,.22
Dream Liquid Drift|l|W|w:liquid:.055 x~sin,.05,.2`,
'Tech and HUD': `
Tech Boot Sequence|i|n s=.85 e=s10 d=1.4|type cur col:#22d8ff
Tech Scan Lock|i|W e=inout d=1.1|m:r edge frame col:#22d8ff a:6
Tech Box Build|i|W e=expo d=.8|bar line col:#22d8ff
Tech Underline Grow|i|W e=expo d=.9|line m:u y.7
Tech Frame Snap|i|W e=back d=.6|frame s1.5 a:4
Tech Binary Resolve|i|c o=rand s=.7 e=lin d=1.2|scr:bin a:12 col:#38ff7a g1.2
Tech Hex Cascade|i|c s=.85 e=lin d=1.2|scr:hex a:10 y-.4
Tech Symbol Lock|i|c o=edges s=.6 e=lin d=1.3|scr:sym a:8 col:#ff2a3d
Tech Grid Assemble|i|W d=1|pt:sq:collapse:1.6 m:r
Tech Radar Reveal|i|W e=lin d=1.2|m:radial col:#38ff7a g1.8
Tech Data Stream|i|c o=rand s=.5 e=expo d=.8|y-3 sy3 sx.3 col:#7fd4ff a:3
Tech Hologram In|i|W d=1.2 e=out|a sl1.4 col:#66f7ff g2 sy.6
Tech Hologram Out|o|W d=1|a sl1.8 col:#66f7ff g2 sy1.6
Tech Shutdown|o|W e=expo d=.5|sy.01 sx1.8 wh1 a:2
Tech Delete Back|o|c o=rev s=.95 e=lin d=.9|type cur col:#ff2a3d
Tech Hologram Loop|l|W|col:#66f7ff col~const,.85 a~noise,.2,14 sl~pulse,.5,.8 g~const,1.2,1
Tech Status Blink|l|W|a~sq,-.75,1.1
Tech Scan Pass|l|W|sweep~saw01,1,1.1 col:#22d8ff col~const,.6`,
'Cinematic extras': `
Epic Title Fall|i|W e=expo d=1|a s3.6 y-.2 b1 aura1.2
Epic Trailer Push|i|W d=3 e=out|a s.82 tr.12 g1.4
Epic Metal Sweep|i|W d=2 e=inout|col:#c9d3df sweep1 m:softl tr.06
Epic Ember Rise|i|W d=1.8 e=out|pt:dot:rise:2.2 col:#ff8a1f a:4
Epic Stone Break|i|W d=1.3 e=in|pt:wedge:rain:2.6 imp.2
Epic Black to White|i|W d=2 e=inout|col:#1a1a22 a:2 tr.1
Epic Split Light|i|W d=1.6 e=inout|m:doors edge g3.4
Epic End Card|o|W d=2.4 e=inout|a tr.3 g2.4
Epic Ash Away|o|c o=rand s=.7 d=2|pt:dot:drift:2.6 col:#9a9aa4 a
Epic Hold Drift|l|W|s~clip,.14 tr~clip,.05`};

const MORE_CLIP = {
'Beat moves': `
Beat Shake Hard|l|W|x^.07,9,1,noise y^.05,9,1,noise
Beat Tilt Swap|l|W|r^.09,7,1,alt s^.08,7
Beat Side Step|l|W|x^.12,7,1,alt
Beat Hop|l|W|y^-.09,6,1,arc
Beat Squash|l|W|sy^-.14,9 sx^.14,9
Beat Stretch Up|l|W|sy^.2,8 sx^-.07,8
Beat Blur Pop|l|W|b^1.2,9 s^.1,9
Beat Split Colors|l|W|rgb^.6,9
Beat Pixel Hit|l|W|pix^.3,8
Beat Slice Hit|l|W|sl^1.6,9
Beat White Out|l|W|wh^.85,11
Beat Hue Hit|l|W|hue^.5,2.5,1
Beat Dark Pulse|l|W|a^-.6,7
Beat Skew Whip|l|W|kx^.25,10,1,alt x^.06,10,1,alt
Half Beat Twitch|l|W|s^.09,18,.5 r^.03,18,.5,noise
Every Second Zoom|l|W|s^.34,5,2
Every Fourth Smash|l|W|s^.6,6,4 rgb^.8,6,4 wh^.6,9,4
Beat Echo Burst|l|W|echo~pulse,3,2 s^.06,9`,
'Cinematic camera': `
Handheld Calm|l|W|x~smooth,.012,.8 y~smooth,.01,.7,3 r~smooth,.008,.6 s~const,.05,1
Handheld Nervous|l|W|x~smooth,.02,3 y~smooth,.018,2.6,5 r~smooth,.014,2.2 s~const,.08,1
Ground Quake|l|W|x~noise,.06,26 y~noise,.06,26,9 r~noise,.04,18 s~const,.16,1
Slow Orbit Sway|l|W|x~sin,.04,.14 r~sin,.035,.14,.25 s~const,.12,1
Drift Left Across|l|W|x~clipc,-.14 s~const,.18,1
Drift Right Across|l|W|x~clipc,.14 s~const,.18,1
Crane Up|l|W|y~clipc,.14 s~const,.2,1
Crane Down|l|W|y~clipc,-.14 s~const,.2,1
Slow Dutch Turn|l|W|r~clipc,.14 s~const,.16,1
Push and Turn|l|W|s~clip,.3 r~clip,.07
Pull and Turn|l|W|s~clipinv,.3 r~clipinv,-.07
Rising Push|l|W|s~clip,.24 y~clip,.07
Floating Dream|l|W|y~sin,.025,.2 x~sin,.015,.13 s~sin01,.07,.1 b~sin01,.05,.1
Vertigo Breathe|l|W|sx~sin,.08,.2 sy~sin,-.05,.2 s~const,.1,1
Whip Settle|i|W e=expo d=.7|x.6 b.8 r.05
Crane Reveal|i|W e=inout d=2|y.35 s1.3 a:3
Dolly Start|i|W e=out d=2|s1.45 b.15
Letter Box Open|i|W e=inout d=1.6|m:center
Rack In Slow|i|W e=inout d=1.8|b2.4 s1.08
Fade Through Black Slow|i|W e=inout d=2|a
Slow Sink Out|o|W e=inout d=2|y.25 a s1.1
Rack Out Slow|o|W e=inout d=1.8|b2.4 a:2
Letter Box Close|o|W e=inout d=1.6|m:center`,
'Trippy': `
Liquid Sway|l|W|sx~sin,.07,.6 sy~sin,-.07,.6 kx~sin,.06,.45
Hypno Spin|l|W|r~saw,6.2832,.12 s~const,.9,1
Hypno Breathe Spin|l|W|r~sin,.25,.25 s~sin01,.3,.5
Rainbow Drift|l|W|hue~saw,1,.15 s~sin01,.05,.4
Acid Wobble|l|W|kx~sin,.12,1.7 x~sin,.02,1.7,.25 hue~sin01,.25,.3
Double Vision Sway|l|W|echo~sin01,2.6,.45
Ghost Orbit|l|W|echo~const,3,1 x~sin,.03,.5 y~sin,.03,.5,.25
Color Split Breathe|l|W|rgb~sin01,.5,.55 s~sin01,.04,.55
Mirror Flip Pulse|l|W|sx~sq,-2,.5
Upside Pulse|l|W|sy~sq,-2,.5
Jelly Screen|l|W|sx~heart,.12,1.1 sy~heart,-.12,1.1
Elastic Lean|l|W|kx~sin,.22,.8 s~const,.14,1
Swinging Sign|l|W|r~sin,.13,.5 y~abs,.03,1
Pixel Breathing|l|W|pix~sin01,.12,.4
Signal Sickness|l|W|sl~sin01,1,.7 rgb~sin01,.18,.7
Strobe Hue|l|W|hue~sq,.5,4 wh~pulse,.45,4`,
'Wild entrances': `
Corner Fly In|i|W e=expo d=.7|x-1.2 y-1.1 r-.7 b.5
Corner Fly In Right|i|W e=expo d=.7|x1.2 y1.1 r.7 b.5
Barrel Roll In|i|W e=out d=.9|r6.2832 s.15 a:4
Flip Card In|i|W e=back d=.8|fx.5 a:4
Flip Down In|i|W e=back d=.8|fy.5 a:4
Coin Spin In|i|W e=out d=1|fx2.5 s.4 a:3
Sling In|i|W e=elastic d=1.2|x-1.4 r-.25 kx.6
Bounce Drop In|i|W e=bounce d=1.2|y-1.3
Bounce Side In|i|W e=bounce d=1.2|x-1.3
Rubber Zoom|i|W e=elastic d=1.3|s.1 r.4 a:6
Glitch Teleport|i|W e=lin d=.6|jx.35 jy.2 blink sl2 rgb.6
Pixel Materialize|i|W e=out d=1|pix.6 a:2
Burn In White|i|W e=expo d=.8|wh1 b.6 s1.2
Echo Arrive|i|W e=expo d=.9|x-1.2 echo5,-.16,0 a:3
Zoom Echo|i|W e=expo d=.9|s2.4 echo4,0,.05 rgb.3 a:3
Door Swing In|i|W e=back d=.9|sx.02 x-.5 a:4
Slam Down|i|W e=in d=.45|y-1.2 sy1.4 imp.05
Skid Stop In|i|W e=expo d=.8|x1.3 kx-.8 sq.1
Vortex In|i|W e=out d=1|r-9 s0 b1
Diagonal Wipe In|i|W e=inout d=.8|m:diag s1.14
Iris Zoom In|i|W e=inout d=1|m:iris s1.3
Circle Burst In|i|W e=expo d=.8|m:circ s1.5 b.4
Noise Appear|i|W e=lin d=1|m:noise
Brush Paint In|i|W e=inout d=1.1|m:brush
Dot Screen In|i|W e=lin d=1|m:dots
Venetian In|i|W e=inout d=.9|m:blinds x.05
Clock Wipe In|i|W e=lin d=1|m:radial`,
'Wild exits': `
Corner Fly Out|o|W e=in d=.6|x-1.2 y-1.1 r-.7 b.5
Barrel Roll Out|o|W e=in d=.8|r6.2832 s.05 a:3
Flip Card Out|o|W e=in d=.6|fx.5 a:4
Flip Down Out|o|W e=in d=.6|fy.5 y.5 a:4
Sling Out|o|W e=back d=.7|x1.4 r.25 kx-.6
Drop Off Screen|o|W e=in d=.6|y1.4 r.2
Fly Up and Away|o|W e=back d=.7|y-1.4 s.5
Glitch Teleport Out|o|W e=lin d=.5|jx.35 jy.2 blink sl2 rgb.6 a:5
Pixel Vanish|o|W e=in d=.9|pix.6 a:2
Burn Out White|o|W e=in d=.7|wh1 b.6 s1.2 a:3
Vortex Out|o|W e=in d=.9|r9 s0 b1
Door Swing Out|o|W e=in d=.7|sx.02 x.5 a:4
TV Collapse|o|W e=expo d=.45|sy.008 wh.8 a:2
Diagonal Wipe Out|o|W e=inout d=.8|m:diag
Iris Zoom Out|o|W e=inout d=1|m:iris s1.3
Circle Swallow|o|W e=in d=.8|m:circ r.6
Noise Vanish|o|W e=lin d=1|m:noise
Clock Wipe Out|o|W e=lin d=1|m:radial
Venetian Out|o|W e=inout d=.9|m:blinds x.05
Echo Leave|o|W e=in d=.8|x1.2 echo5,.16,0 a:3`};

for (const [src, cats, list, prefix] of [[MORE_TEXT, CAT_TEXT, TEXT_ANIMS, 't_'], [MORE_CLIP, CAT_CLIP, CLIP_ANIMS, 'c_']]) {
  Object.assign(cats, src);
  for (const a of build(src, prefix)) {
    if (ANIM_BY_ID.has(a.id)) throw new Error('Two animations share the id ' + a.id);
    ANIM_BY_ID.set(a.id, a); list.push(a);
  }
}
