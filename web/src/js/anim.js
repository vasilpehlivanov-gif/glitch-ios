'use strict';
/* Animation catalogue. One line per preset:  Name|kind|unit [o=order] [s=stagger] [e=ease] [d=seconds]|ops
   kind: i = entrance, o = exit, l = loop.  unit: c letter, w word, n line, W whole.
   Entrance/exit ops describe the state AWAY from rest; k runs 1→0 (in) or 0→1 (out).
   Loop ops: prop~wave,amp,freq,phase (continuous) and prop^amp,decay,every,mode (beat). */
const CAT_TEXT = {
'Soft entrances': `
Fade In|i|W|a
Soft Rise|i|W|a y.45
Soft Drop|i|W|a y-.45
Gentle Slide Left|i|W|a x1.1
Gentle Slide Right|i|W|a x-1.1
Gentle Slide Up|i|n s=.35|a y1.1
Gentle Slide Down|i|n s=.35|a y-1.1
Slow Scale Up|i|W d=1.6 e=inout|a s.8
Slow Scale Down|i|W d=1.6 e=inout|a s1.25
Blur In|i|W|a b.7
Focus In|i|W d=1.2|a:.3 b1.1 s1.08
Opacity Lift|i|n s=.4 e=lin|a y.15
Soft Reveal|i|W e=inout|m:softl
Light Sweep In|i|W d=1.1 e=inout|m:softl sweep1
Mask Reveal Left|i|W e=inout|m:r
Mask Reveal Right|i|W e=inout|m:l
Mask Reveal Up|i|n s=.3 e=inout|m:u
Mask Reveal Down|i|n s=.3 e=inout|m:d
Gentle Rotate In|i|W|a r-.25 s.94
Float In|i|w s=.4 d=1.3 e=inout|a y.6 r.08
Drift In|i|W d=1.6 e=inout|a x-.8 y.25 b.2
Fade and Rise|i|w s=.45|a y.7
Fade and Slide In|i|w s=.45|a x.9
Soft Bounce In|i|W e=back|a y.6 sq.08
Smooth Pop In|i|W e=back|a:.4 s.72`,
'Impact entrances': `
Smash In|i|W e=in d=.45|a:.3 s4.2 b.25
Punch In|i|W e=back d=.4|a:.3 s2.1 wh.6
Snap Scale In|i|W e=s3 d=.3|a s2.6
Hard Pop|i|w s=.3 e=back d=.45|a:.2 s.15
Impact Drop|i|W e=in d=.45|a:.2 y-3 imp.14
Impact Rise|i|W e=in d=.45|a:.2 y3 sy1.6 imp.1
Fast Whip In|i|W e=expo d=.4|x5 kx-1.4 b.35
Quick Slide In|i|n s=.25 e=expo d=.45|a x-3
Jolt In|i|W e=lin d=.35|jx1.1 jy.4 blink
Stomp In|i|w s=.6 e=in d=.8|a:.15 s2.8 y-.6 imp.2
Hard Flash In|i|W e=s4 d=.35|wh1 g2 s1.12 blink
Stagger Smash|i|c s=.7 e=in d=.8|a:.3 s3.4 r-.3
Overshoot Pop|i|c s=.45 e=back|a:.2 s0
Elastic Punch|i|W e=elastic d=.9|a:.1 s2.4
Fast Rotate In|i|W e=expo d=.45|a r-3.4 s.4
Crash Zoom In|i|W e=in d=.5|a:.2 s9 b.6 rgb.2
Heavy Drop In|i|c o=rand s=.45 e=bounce d=.95|a:.1 y-3.2
Spring In|i|w s=.35 e=elastic d=1|a:.1 y1.3
Quick Blur Smash|i|W e=expo d=.4|a s2.2 b1.2
Glitch Impact In|i|W e=in d=.5|sl1.4 rgb.4 jx.5 s1.3 blink
Type Slam|i|c s=.85 e=in d=1|a:.1 s2.6 y-.5 imp.12
Block Reveal In|i|w s=.6 e=inout d=.9|bar
Shatter Reveal In|i|W e=out d=.8|pt:tri:boom:2.2
Split Impact In|i|c o=alt s=.15 e=expo d=.5|alt0,2.4 a
Burst In|i|c o=center s=.3 e=back d=.6|a:.2 burst2.2 s.2`,
'Minimal exits': `
Fade Out|o|W|a
Soft Drop Out|o|W|a y.45
Soft Rise Out|o|W|a y-.45
Slide Left Out|o|W|a x-1.3
Slide Right Out|o|W|a x1.3
Slide Up Out|o|n s=.35|a y-1.2
Slide Down Out|o|n s=.35|a y1.2
Scale Down Out|o|W|a s.6
Scale Up Out|o|W|a s1.45
Blur Out|o|W|a b.8
Focus Drift Out|o|W d=1.3 e=inout|a:2 b1.2 x.35
Soft Mask Out|o|W e=inout|m:softr
Light Sweep Out|o|W d=1.1 e=inout|m:softl sweep1
Gentle Rotate Out|o|W|a r.25 s.94
Float Away|o|w s=.5 d=1.4|a y-1.4 r-.12
Drift Away|o|c o=rand s=.5 d=1.5|a x.9 y-.5 r.3
Fade and Drop|o|w s=.45|a y.8
Fade and Slide Out|o|w s=.45|a x-.9
Dissolve Out|o|W e=lin|m:noise
Soft Shrink|o|c o=center s=.3|a s.55
Fold Away|o|W|w:hinge:1
Wipe Away|o|W e=inout|m:r
Smooth Pull Out|o|W e=inout d=1.1|a s.35
Feather Fade Out|o|c o=rand s=.75 e=lin d=1.2|a b.25
Quiet Vanish|o|n s=.55 d=1.5 e=inout|a tr.12`,
'Impact exits': `
Smash Out|o|W e=in d=.45|a s4.5 b.3
Fast Shrink Out|o|W e=back d=.4|a:.4 s0
Crash Drop Out|o|W e=back d=.55|y4 r.35
Whip Away|o|W e=expo d=.4|x-6 kx1.5 b.4
Hard Jolt Out|o|W e=lin d=.35|jx1.4 jy.7 blink
Flash Cut Out|o|W e=s3 d=.3|wh1 g2.5 s1.2 a:4
Glitch Burst Out|o|W e=in d=.5|sl2.2 rgb.5 blink s1.15
Shatter Out|o|W d=.9|pt:tri:fall:2.4
Split Apart|o|c o=alt s=0 e=in|alt2.6,0 a r.3
Burn Away|o|W e=lin d=1|m:noise col:#ff5a1f g2 y-.15
Pixel Break Out|o|W d=.9|pt:sq:boom:2.6
Block Drop Out|o|c o=rand s=.6 e=in d=.9|y3.5 a:3
Type Slam Exit|o|c s=.85 e=in d=.9|a s.05 y.6
Fast Rotate Out|o|W e=in d=.45|a r4 s.2
Hard Blur Exit|o|W e=in d=.35|a:3 b2.2 sx1.8
Snap Slide Out|o|n o=alt s=.2 e=expo d=.4|alt4,0 kx-.8
Punch Away|o|w s=.35 e=back d=.55|a s2.6
Elastic Snap Out|o|W e=back d=.6|a:2 sx2.2 sy.1
Stagger Break Out|o|c s=.65 e=in|y1.8 r1.6 a
Digital Tear Out|o|W e=lin d=.55|sl3.5 a:2 kx.4
Quick Collapse|o|W e=expo d=.35|sy0 sx1.4 wh.5 a:6
Impact Fade Out|o|W d=.8|a:2 s1.6 imp.2
Strobe Cut Out|o|W e=lin d=.6|strobe8
Warp Away|o|W e=in d=.8|w:twist:1.4 a s.7
Burst Disappear|o|c o=center s=.15 e=out|burst4 a s1.8`,
'Loops and idle': `
Soft Pulse|l|W|s~sin,.04,.65
Hard Pulse|l|W|s~pulse,.16,1.4
Breathing Scale|l|W|s~sin,.08,.25
Gentle Float|l|c|y~sin,.07,.35,.04
Vertical Float|l|W|y~sin,.18,.45
Horizontal Float|l|W|x~sin,.22,.35
Slow Rock|l|W|r~sin,.06,.3
Small Bounce|l|W|y~abs,-.16,1
Continuous Jitter|l|c|x~noise,.07,24 y~noise,.07,24,7
Micro Shake|l|W|x~noise,.035,30 y~noise,.02,30,5
Slow Rotation|l|c|r~saw,6.2832,.18
Pendulum Swing|l|W|r~sin,.12,.55 x~sin,.12,.55
Side-to-Side Drift|l|w|x~sin,.14,.3,2.2
Up-and-Down Drift|l|w|y~sin,.14,.4,1.7
Glow Breath|l|W|g~sin01,2,.45
Opacity Breath|l|W|a~sin01,-.6,.4
Tracking Breath|l|W|tr~sin01,.14,.35
Color Breath|l|W|col:#ff2a3d col~sin01,1,.4
Blur Breath|l|W|b~sin01,.3,.4
Wave Float|l|c|y~sin,.14,.8,.09 r~sin,.05,.8,.09
Elastic Hover|l|W|sx~sin,.05,1.1 sy~sin,-.05,1.1 y~sin,.07,.55
Soft Flicker|l|W|a~noise,.22,11
Rhythmic Pop|l|w|s~pulse,.14,2,.25
Looping Tilt|l|w|kx~sin,.3,.5,.5
Heartbeat Pulse|l|W|s~heart,.14,1.1 g~heart,1,1.1`,
'Letter reveals': `
Typewriter|i|c s=.96 e=lin d=1.4|type cur
Reverse Typewriter|i|c o=rev s=.96 e=lin d=1.4|type cur
Letter Drop|i|c s=.65|a y-1.5
Letter Rise|i|c s=.65|a y1.5
Letter Pop|i|c s=.65 e=back|a:.3 s.1
Letter Fade|i|c s=.8 e=lin|a
Letter Blur Reveal|i|c s=.7 d=1.1|a b1.1
Letter Slide Up|i|c s=.55 e=expo|m:win y1
Letter Slide Down|i|c s=.55 e=expo|m:win y-1
Letter Slide Left|i|c s=.55|a x1.6
Letter Slide Right|i|c o=rev s=.55|a x-1.6
Letter Rotate In|i|c s=.6 e=back|a:.3 r-1.8
Letter Flip In|i|c s=.65|fy.5 a:.2
Letter Bounce In|i|c s=.55 e=bounce d=1.1|a:.1 y-1.8
Letter Stagger Fade|i|c o=edges s=.7|a
Letter Stagger Scale|i|c o=center s=.65|a s2.2
Letter Scatter In|i|c o=rand s=.35|scat4 a
Letter Gather In|i|c o=edges s=.2 e=inout d=1|a tr.9
Letter Scramble In|i|c s=.75 e=lin d=1.2|scr:sym a:8
Letter Decode In|i|c o=rand s=.8 e=lin d=1.3|scr:num col:#38ff7a a:8
Letter Wave Reveal|i|c s=.7 e=lin d=1.2|a:.5 arc-1.1 y.2
Letter Color Sweep|i|c s=.8 e=lin|col:#ff2a3d g1.6 a:6
Letter Mask Reveal|i|c s=.7 e=inout|m:r
Letter Stretch In|i|c s=.55 e=expo|a:.4 sy4 sx.3
Letter Spring In|i|c s=.55 e=elastic d=1.3|a:.08 y1.2 sy.4`,
'Word reveals': `
Word Typewriter|i|w s=.92 e=lin d=1.3|type cur
Word Fade Stagger|i|w s=.7 e=lin|a
Word Rise Stagger|i|w s=.65|a y1.3
Word Drop Stagger|i|w s=.65|a y-1.3
Word Pop Stagger|i|w s=.65 e=back|a:.3 s.2
Word Slide Left|i|w s=.55 e=expo|a x2.4
Word Slide Right|i|w s=.55 e=expo|a x-2.4
Word Slide Up|i|w s=.55 e=expo|m:win y1
Word Slide Down|i|w s=.55 e=expo|m:win y-1
Word Blur Reveal|i|w s=.65 d=1.1|a b1.2
Word Rotate Reveal|i|w s=.6|a r-.7 y.5
Word Bounce Reveal|i|w s=.55 e=bounce d=1.1|a:.1 y-2
Word Elastic Reveal|i|w s=.5 e=elastic d=1.2|a:.08 sx0
Word Scramble|i|w s=.65 e=lin d=1.1|scr:sym a:8
Word Decode|i|w s=.7 e=lin d=1.2|scr:bin col:#38ff7a a:8
Word Flip|i|w s=.6|fy.5 a:.2
Word Mask Reveal|i|w s=.6 e=inout|m:center
Word Wipe Reveal|i|w s=.8 e=inout|m:r
Word Scale Reveal|i|w s=.55|a s2.8 b.2
Word Color Reveal|i|w s=.7 e=lin|col:#22d8ff a:4
Word Flash Reveal|i|w s=.75 e=s4|wh1 g2.2 a:10
Word Tracking Reveal|i|w s=.4 d=1.1|a tr.5
Word Scatter|i|w o=rand s=.3|a scat3.2
Word Gather|i|w o=edges s=.15 e=inout d=1|a burst3
Word Wave|i|w s=.6 e=lin d=1.2|a:.5 arc-1.6`,
'Glitch and digital': `
Digital Glitch In|i|W e=lin d=.7|jx.7 jy.15 rgb.35 sl.8 blink
Digital Glitch Out|o|W e=lin d=.7|jx.7 jy.15 rgb.35 sl.8 blink a:5
RGB Split In|i|W e=expo|rgb1.1 a:.4
RGB Split Out|o|W e=in|rgb1.1 a:2
Signal Tear Reveal|i|W e=out d=.8|sl4 a:5
Data Decode|i|c o=rand s=.6 e=lin d=1.4|scr:hex a:10 col:#7fd4ff
Terminal Boot|i|n s=.7 e=s9 d=1.5|m:r col:#38ff7a cur
ASCII Assemble|i|W d=1.1|pt:glyph:scat:2
Pixel Assemble|i|W d=1|pt:sq:scat:2
Pixel Disassemble|o|W d=1|pt:sq:drift:2.5
Block Corruption In|i|W e=lin d=.8|w:turb:1.2 pix.22 a:6
Block Corruption Out|o|W e=lin d=.8|w:turb:1.2 pix.22 a:6
Scanline Reveal|i|W e=lin d=1|m:blinds
Code Rain Reveal|i|c o=rand s=.6 e=lin d=1.5|scr:kata y-2.5 col:#38ff7a a:6
Frame Stutter In|i|W e=s5 d=.6|x-1.4 echo3,-.35,0 a:4
Frame Stutter Out|o|W e=s5 d=.6|x1.4 echo3,.35,0 a:4
Chromatic Jitter|l|W|rgb~noise,.14,14 x~noise,.025,18
Channel Slide|l|W|rgb~saw,.22,.6 kx~pulse,.12,1.2
Terminal Flicker|l|n|a~noise,.45,16 col:#38ff7a col~const,1
Digital Ghost In|i|W d=.9|a echo4,.4,.12
Digital Ghost Out|o|W d=.9|a echo4,-.4,-.12
Broken Signal Loop|l|W|sl~pulse,1.6,.9 rgb~pulse,.2,.9
Pixel Flicker Loop|l|W|pix~noise,.16,7
Data Scramble Loop|l|c|scr~pulse,1,.7,.21
Error Flash|l|W|col:#ff1030 col~sq,1,2.4 x~pulse,.1,2.4 rgb~pulse,.1,2.4`,
'Beat synced': `
Beat Pop|l|W|s^.28,9
Beat Scale Hit|l|w|s^.45,14
Beat Shake|l|c|x^.35,7,1,noise y^.25,7,1,noise
Beat Flash|l|W|wh^1,9 g^1.8,9
Beat Opacity Hit|l|W|a^-.75,6,1,inv
Beat Color Hit|l|W|col:#ff2a3d col^1,6
Beat Rotation Hit|l|w|r^.22,8,1,alt
Beat Blur Hit|l|W|b^.55,9 s^.08,9
Beat Tracking Hit|l|W|tr^.22,7
Beat Bounce|l|c|y^-.55,6,1,arc
Beat Drop|l|W|y^.4,8 sy^-.2,8
Beat Rise|l|W|y^-.4,8 sy^.25,8
Every-Second-Beat Pulse|l|W|s^.34,7,2
Half-Time Pulse|l|W|s^.2,2.5,2 g^1.2,2.5,2
Double-Time Jitter|l|c|x^.2,16,.5,noise y^.2,16,.5,noise
Kick Drum Punch|l|W|s^.32,16 y^.12,16
Snare Snap|l|W|kx^.55,18,1,off x^.18,18,1,off
Hi-Hat Flicker|l|c|a^-.65,22,.25,rand
Bass Wave|l|c|y^.4,4,1,wave
Beat Stagger|l|w|s^.45,8,1,stag y^-.2,8,1,stag
Bar-End Smash|l|W|s^1.1,10,4 wh^1,10,4
Hook Entry Hit|i|W e=in d=.4|s5 rgb.5 wh1 imp.25 a:5
Drop Reveal|i|W e=in d=.7|y-4 s1.6 echo4,0,-.35 imp.2
Verse Drift|l|W|x^.12,1.2,4,alt y~sin,.05,.2
Outro Fade on Beat|o|W e=s4 d=1.6|a s1.12 g1.5`,
'Mask and reveal': `
Linear Wipe Reveal|i|W e=lin|m:r edge
Radial Wipe Reveal|i|W e=inout d=1|m:radial
Circle Open|i|W e=inout|m:circ
Circle Close|i|W e=inout|m:circin
Rectangle Open|i|W e=inout|m:rect
Rectangle Close|i|W e=inout|m:rectin
Diagonal Wipe|i|W e=inout|m:diag
Split Door Reveal|i|W e=inout d=.9|m:doors edge
Center Split Reveal|i|n s=.2 e=inout|m:center edge
Center Collapse Reveal|i|W e=inout|m:collapse
Iris Open|i|W e=inout d=.9|m:iris
Iris Close|o|W e=inout d=.9|m:iris
Soft Edge Reveal|i|W e=lin d=1.3|m:softr
Hard Edge Reveal|i|W e=s6|m:r
Masked Slide Reveal|i|n s=.3 e=expo|m:r x-1.5
Masked Scale Reveal|i|W e=out d=.9|m:rect s1.6
Wave Mask Reveal|i|W e=inout d=1.1|m:wave
Noise Mask Reveal|i|W e=lin d=1|m:noise
Textured Mask Reveal|i|W e=lin d=1.1|m:dots
Brush Reveal|i|W e=inout d=1.2|m:brush
Light Leak Reveal|i|W e=inout d=1.2|m:softd col:#ffb347 g2.4
Shadow Reveal|i|W e=out d=1.2|col:#000000 aura1.3 y.5 a:6
Line Draw Reveal|i|W e=inout d=1.3|outline a:8
Corner Peel Reveal|i|W e=inout|m:corner w:curl:-.8
Frame Sweep Reveal|i|W e=inout d=1|m:r frame`,
'Perspective and depth': `
Tilt Forward|i|W|a:.3 w:tiltF:.9
Tilt Back|i|W|a:.3 w:tiltB:.9
Tilt Left|i|W|a:.3 w:tiltL:.9
Tilt Right|i|W|a:.3 w:tiltR:.9
Perspective Push|i|W e=inout d=1.2|a s.4 w:tiltF:.6
Perspective Pull|i|W e=inout d=1.2|a s2.2 w:tiltB:.6
3D Flip X|i|W e=back|w:flipX:1 a:8
3D Flip Y|i|W e=back|w:flipY:1 a:8
Card Flip In|i|w s=.5|w:flipY:1 y.4 a:4
Card Flip Out|o|w s=.5|w:flipY:-1 y-.4 a:4
Depth Pop|i|c o=center s=.45 e=back|a s.3 sh.35 b.3
Z-Axis Push|i|W e=expo|a s0 b.6
Z-Axis Pull|o|W e=in|a s0 b.6
Parallax Drift|l|n|x~sin,.25,.22,3.1416
Perspective Swing|l|W|w:tiltL:.35 w~sin,1,.45
Corner Pin Reveal|i|W|a:.4 w:corner:1.2
3D Spin In|i|W e=out d=1|w:spin:2 a:.3
3D Spin Out|o|W e=in d=1|w:spin:2 a:2
Orbit In|i|c s=.4 d=1.1|orbit2.2 a
Orbit Out|o|c s=.4 d=1.1|orbit2.2 a
Layered Depth Rise|i|n s=.45|a y1.4 s.7 sh.4
Layered Depth Drop|i|n o=rev s=.45|a y-1.4 s1.35 sh.4
Hinge Open|i|n s=.3 e=back|w:hinge:1 a:5
Hinge Close|o|n s=.3 e=in|w:hinge:-1 a:5
Perspective Bounce|i|W e=bounce d=1.2|w:tiltF:1 y-1.6 a:6`,
'Type distortion': `
Letter Stretch|l|c|sy~sin01,.55,.8,.11
Word Stretch|l|w|sx~sin01,.3,.6,.33
Vertical Squeeze|l|W|sy~sin01,-.45,.7 sx~sin01,.1,.7
Horizontal Squeeze|l|W|sx~sin01,-.4,.7 sy~sin01,.14,.7
Wave Distortion|l|W|w:wave:.14
Liquid Warp|l|W|w:liquid:.12
Melt In|i|W e=inout d=1.2|w:melt:1 a:4
Melt Out|o|W e=in d=1.2|w:melt:1 a:4
Rubber Text|l|c|sx~heart,.28,1,.07 sy~heart,-.22,1,.07
Jelly Text|l|c|sx~sin,.11,1.1,.13 sy~sin,-.11,1.1,.13
Wobble Text|l|W|w:jello:.3
Ripple Through|l|W|w:ripple:.13
Turbulent Text|l|W|w:turb:.14
Pinch Pulse|l|W|w:pinch:.6 w~pulse,1,1
Bulge Pulse|l|W|w:bulge:.6 w~pulse,1,1
Twist Through|l|W|w:twist:.8 w~saw01,1,.45
Shear Slide|l|n|kx~sin,.45,.4 x~sin,.1,.4
Tracking Snap|i|W e=expo d=.5|tr1.3 a:3
Tracking Scatter|o|W e=in|tr1.5 a b.3
Tracking Gather|i|W e=inout d=1.2|tr-.22 a b.2
Baseline Wave|l|c|y~sin,.16,1,.1
Character Shake|l|c|r~noise,.3,14
Text Smear|l|W|echo~pulse,5,.8 x~pulse,.1,.8
Echo Trail Text|l|W|echo~const,4,1 x~sin,.4,.55
Ghost Double Text|l|W|echo~sin01,1.4,.5 y~sin,.08,.5`,
'Analog and film': `
VHS Tracking Reveal|i|W e=lin d=1.1|w:tape:1 rgb.12 a:4
Tape Roll In|i|W d=.9|w:roll:1 y1.6 a:3
Tape Roll Out|o|W d=.9|w:roll:1 y-1.6 a:3
Analog Chroma Drift|l|W|rgb~sin01,.12,.3 x~sin,.03,.3
Film Gate Jitter|l|W|y~noise,.06,12 x~noise,.012,12,3
Projector Flicker|l|W|a~noise,.3,18 g~noise,.6,9
Photocopy Pop|i|W e=s4 d=.5|s1.5 pix.14 col:#d8d4c8 a:6
Print Misregister In|i|w s=.35 e=s6 d=.8|rgb.7 x.3 y.2 a:4
Newsprint Reveal|i|W e=lin d=1.1|m:dots col:#c9b98f
Halftone Assemble|i|W d=1|pt:dot:rise:1.2
Dust Fade In|i|W e=lin d=1.3|pt:dot:drift:1.6
Scratch Wipe|i|W e=s9 d=.8|m:brush x.15 jx.1
Film Burn Reveal|i|W e=inout d=1.1|m:circ col:#ff6a00 g3 wh.5
Light Leak Roll|i|W e=inout d=1.4|m:softr col:#ff3d7f g2 x-.3
Camcorder Stamp In|i|c s=.9 e=lin d=1.1|col:#ffb000 type cur
CRT Boot Up|i|W e=expo d=.7|sy0 sx1.5 g2.5 wh1 a:8
CRT Flicker Loop|l|W|a~noise,.14,30 sy~pulse,-.12,1.3 g~const,.5,1
Scanline Roll In|i|W e=lin d=1|m:blinds y.8
Tape Stop Text|o|W e=in d=1|sx.7 y.9 kx.6 a:3
Tape Rewind Out|o|W e=in d=.8|x-4 echo5,.3,0 sl1.2 a:4
Frame Advance Reveal|i|w s=.85 e=s2 d=1.2|x.5 b.3 a
Old Film Shake|l|W|x~noise,.04,16 y~noise,.07,16,4 r~noise,.02,8 a~noise,.12,10
Photostat Stamp|i|W e=in d=.35|s2 r-.12 pix.08 a:6 imp.1
Analog Ghost In|i|W d=1.2|a echo3,.55,0 rgb.15
Analog Ghost Out|o|W d=1.2|a echo3,-.55,0 rgb.15`,
'Light and glow': `
Neon Sign On|i|c o=rand s=.6 e=lin d=1.3|blink g2.2 a:3
Neon Sign Flicker|l|c|a^-.3,4,2,rand a~noise,.6,9,3 g~const,1.4,1
Glow Pulse|l|W|g~pulse,3,1
Glow Sweep|l|c|g~pulse,3,.7,.07
Bright Flash In|i|W e=out d=.6|wh1 g3.5 s1.25 b.35
Flash Fade Out|o|W e=in d=.6|wh1 g3.5 a:2
Highlight Sweep|l|W|sweep~saw01,1,.55
Glow Outline Draw|i|W e=inout d=1.6|outline g1.6 a:8
Shadow Rise|i|W d=.9|y.5 sh.9 a
Bloom In|i|W e=inout d=1.2|g4 b.5 a
Bloom Out|o|W e=inout d=1.2|g4 b.5 a
Halation Pulse|l|W|g~sin01,2.6,.5 b~sin01,.08,.5 col:#ff7a5c col~sin01,.6,.5
Light Beam Sweep|i|W e=lin d=1.3|m:diag sweep1 g1.4
Color Glow Cycle|l|W|hue~saw,1,.25 g~const,1.6,1
Soft Aura Pulse|l|W|aura~sin01,.5,.4
Hard Aura Pulse|l|W|aura~pulse,1,1.6
Glow Jitter|l|c|g~noise,2.5,15
Flicker Reveal|i|W e=lin d=.9|blink g1
Spark Flash|i|c o=rand s=.8 e=out d=1|wh1 g3 s1.7 a:8
Edge Light Reveal|i|W e=inout d=1.2|outline m:r g2.5
Backlight Fade|i|W d=1.5|col:#000000 aura.9 a:3
Spotlight Reveal|i|W e=inout d=1.4|m:spot
Spotlight Exit|o|W e=inout d=1.4|m:spot
Exposure Pulse|l|W|wh~pulse,1,.8 g~pulse,3,.8 s~pulse,.03,.8
Bright-to-Dark Drop|o|W e=inout d=1|col:#14060a y.5 a:4`,
'Particles and fragments': `
Particle Assemble|i|W d=1.1|pt:dot:scat:2.6
Particle Scatter|o|W d=1.1|pt:dot:scat:2.6
Pixel Dust Assemble|i|w s=.4 d=1.2|pt:sq:rise:1.8
Pixel Dust Scatter|o|w s=.4 d=1.2|pt:sq:rise:1.8
Shard Assemble|i|c s=.35 d=1.1|pt:tri:scat:2
Shard Break|o|c s=.35 d=1|pt:tri:boom:1.6
Paper Fragment In|i|W d=1.1|pt:paper:rain:2.4
Paper Fragment Out|o|W d=1.2|pt:paper:drift:3
Word Debris|o|w o=rand s=.4 e=in|y3 r1.2 x.6 a:3 pt:hs:scat:.5
Letter Debris|o|c o=rand s=.5 e=in|y3.4 r3 a:4
Digital Dust In|i|W e=lin d=1|pt:vs:rain:1.6
Digital Dust Out|o|W e=lin d=1|pt:vs:fall:1.6
Confetti Burst|i|W d=1.2|pt:conf:boom:3
Micro-Square Burst|o|W d=.7 e=out|pt:sq:boom:4 wh.5
Line Fragment Assemble|i|W e=expo|pt:hs:drift:3
Line Fragment Scatter|o|W e=in|pt:hs:scat:3
Ring Burst|i|c s=.3 d=1|pt:ring:boom:1.1
Radial Shards|i|c o=center s=.4 d=1|pt:wedge:boom:1.8
Fragment Drift|o|W d=1.8 e=lin|pt:paper:rise:2
Fragment Orbit|i|W d=1.4|pt:sq:orbit:1.8
Fragment Collapse|o|W d=1|pt:sq:collapse:1
Fragment Explosion|o|W d=.8 e=out|pt:tri:boom:5
Noise Particle Reveal|i|W e=lin d=1|pt:dot:collapse:.8 m:noise
Glyph Particle Assemble|i|c s=.4 d=1.2|pt:glyph:rain:2
Glyph Particle Scatter|o|c s=.4 d=1.2|pt:glyph:boom:2`,
'Cinematic': `
Slow Cinematic Rise|i|W d=2.4 e=inout|a y.35 tr.04
Slow Cinematic Drop|i|W d=2.4 e=inout|a y-.35 tr.04
Dramatic Hold Reveal|i|W d=1.8 h=.55 e=expo|a s1.12 b.4
Suspense Fade|i|c o=rand s=.7 d=2.4 e=inout|a b.3
Emotional Drift|i|w s=.6 d=2 e=inout|a x-.45 b.45
Quiet Float|l|n|y~sin,.045,.17,.8 a~sin01,-.14,.17
Bold Center Lock|i|c o=edges s=.2 d=.9 e=expo|tr1.1 s1.5 a:4
Title Card Lift|i|n s=.3 d=1.2 e=inout|m:win y.9 line
Title Card Push|i|W d=1.6 e=out|a s.86 line
Subtitle Slide|i|n s=.3 d=.6|a x-.35
Lyric Line Reveal|i|n s=.55 d=1 e=inout|m:r
Lyric Line Fade|i|n s=.6 d=1.2 e=lin|a y.2
Chorus Expansion|i|W d=1.4 e=out|a:.5 s.55 tr-.12 g2
Verse Understated Pulse|l|W|s^.05,4,1 a^.001,4
Bridge Slow Blur|l|W|b~sin01,.16,.2 x~sin,.06,.2
Final Word Hold|i|w s=.8 h=.3 d=1.8|a s1.35
End Card Settle|i|W d=2 e=out|a s1.18 y-.2 line
Artist Name Hero Reveal|i|c o=center s=.5 d=1.5 e=expo|a sy2.4 tr.4 g2
Track Title Hero Reveal|i|w s=.45 d=1.4 e=expo|m:center s1.45 line
Date Stamp Reveal|i|c s=.9 d=1 e=lin|a:20 s1.3 col:#ffb000
Credit Roll Rise|i|n s=.6 d=2.6 e=lin|a:5 y4
Wide Tracking Open|i|W d=2.2 e=inout|a tr-.3
Tight Tracking Close|i|W d=2.2 e=inout|a tr.55
Slow Focus Pull|i|W d=2.6 e=inout|b1.6 s1.06 a:.25
Cinematic Fade to Black|o|W d=2.2 e=inout|col:#000000 a:3`
};

/* Animations for video, picture and overlay layers. Same notation; x/y are fractions of the frame. */
const CAT_CLIP = {
'Zoom and push': `
Zoom In|i|W|s.6 a
Zoom Out|i|W|s1.6 a
Crash Zoom|i|W e=expo d=.35|s3.2 b.6
Elastic Zoom|i|W e=elastic d=1|s1.5
Pop Up|i|W e=back d=.5|s.2 a:3
Zoom Away|o|W e=in|s3 a b.4
Shrink Away|o|W e=in|s0 a:2
Slow Push In|l|W|s~clip,.18
Slow Pull Out|l|W|s~clipinv,.18
Breathe|l|W|s~sin,.035,.3
Beat Punch|l|W|s^.14,10
Beat Zoom Hold|l|W|s^.3,3,4
Zoom Through|o|W e=in d=.45|s5 b1 a:2
Zoom From Far|i|W e=expo|s.05 a:4
Punch Zoom|i|W e=back d=.35|s1.7 b.3
Double Punch|i|W e=elastic d=.8|s1.35 r.06
Fall Into Frame|i|W e=expo d=.55|s2.6 r.5 b.8 a:3
Sink Away|o|W e=in|s.4 r-.3 a
Squash In|i|W e=back d=.55|sy.1 sx1.8 a:3
Stretch Out|o|W e=in d=.45|sx3 sy.05 a:3
Tall Stretch In|i|W e=expo d=.5|sy3 sx.6 b.4 a:3
Squeeze Pop|i|W e=elastic d=.9|sx.5 sy1.5
Fast Creep In|l|W|s~clip,.45
Pulse Zoom|l|W|s~sin,.06,1.2
Heartbeat|l|W|s^.1,9 s^.07,14,.5`,
'Slides and whips': `
Slide In Left|i|W e=expo|x-1
Slide In Right|i|W e=expo|x1
Slide In Top|i|W e=expo|y-1
Slide In Bottom|i|W e=expo|y1
Slide Out Left|o|W e=in|x-1
Slide Out Right|o|W e=in|x1
Slide Out Top|o|W e=in|y-1
Slide Out Bottom|o|W e=in|y1
Whip In|i|W e=expo d=.3|x1.3 b1 kx-.5
Whip Out|o|W e=in d=.3|x-1.3 b1 kx.5
Drop Bounce|i|W e=bounce d=1|y-1
Drift Left|l|W|s~const,.1,1 x~clipc,-.08
Drift Right|l|W|s~const,.1,1 x~clipc,.08
Drift Up|l|W|s~const,.1,1 y~clipc,-.08
Drift Down|l|W|s~const,.1,1 y~clipc,.08
Slide In Corner Left|i|W e=expo|x-1 y-1
Slide In Corner Right|i|W e=expo|x1 y1
Slide Out Corner|o|W e=in|x1 y-1
Overshoot Left|i|W e=back d=.6|x-1 kx.3
Overshoot Right|i|W e=back d=.6|x1 kx-.3
Overshoot Up|i|W e=back d=.6|y1
Elastic Drop|i|W e=elastic d=1.1|y-.8
Lift Off|o|W e=back d=.5|y-1.2 sy1.3
Gravity Fall|o|W e=in d=.55|y1.4 r.4
Whip Up|i|W e=expo d=.3|y1.3 b1 sy1.6
Whip Down|i|W e=expo d=.3|y-1.3 b1 sy1.6
Whip Out Right|o|W e=in d=.3|x1.3 b1 kx-.5
Skid In|i|W e=back d=.55|x1.2 kx.8 b.3
Smear In|i|W e=expo d=.45|x-.6 sx2.4 b.7 a:3
Sway|l|W|s~const,.1,1 x~sin,.04,.35
Float|l|W|s~const,.08,1 y~sin,.03,.3
Figure Eight|l|W|s~const,.1,1 x~sin,.035,.4 y~sin,.025,.8
Beat Slide|l|W|s~const,.12,1 x^.06,6,1,alt
Beat Bounce|l|W|s~const,.1,1 y^-.06,7`,
'Spins and flips': `
Spin In|i|W e=expo|r-6.28 s.1 a:3
Spin Out|o|W e=in|r6.28 s.1 a:3
Tilt In|i|W e=back|r-.35 s.7 a
Flip In X|i|W|fx.5 a:4
Flip In Y|i|W|fy.5 a:4
Flip Out Y|o|W|fy.5 a:4
Slow Roll|l|W|s~const,.2,1 r~clipc,.14
Rock|l|W|s~const,.08,1 r~sin,.03,.4
Spin Zoom In|i|W e=expo d=.6|r6.28 s3 b1 a:3
Spin Zoom Out|o|W e=in d=.6|r-6.28 s3 b1 a:3
Half Turn In|i|W e=expo d=.55|r-3.14 s.6 a:3
Swing In|i|W e=elastic d=1.1|r-.7 y-.2
Swing Out|o|W e=in|r.9 y.8 a:2
Card Flip In|i|W e=back d=.65|fx1 s.8 a:5
Card Flip Out|o|W e=in d=.55|fx1 s.8 a:5
Tumble In|i|W e=out d=.7|r2.4 x-.7 y-.5 s.3 a:3
Tumble Out|o|W e=in d=.7|r-2.4 x.7 y.6 s.3 a:3
Fold Down|i|W e=back d=.55|sy0 y-.5
Fold Sideways|i|W e=back d=.55|sx0 x-.5
Pendulum|l|W|s~const,.16,1 r~sin,.09,.5
Spin Forever|l|W|s~const,.9,1 r~clip,6.283
Beat Spin Kick|l|W|s~const,.2,1 r^.18,7,2`,
'Shake and glitch': `
Impact Shake|i|W e=out d=.5|jx.12 jy.12 s1.15
Glitch In|i|W e=lin d=.45|jx.2 blink sx1.3
Glitch Out|o|W e=lin d=.45|jx.2 blink sx1.3
Handheld|l|W|s~const,.07,1 x~smooth,.014,3 y~smooth,.018,2.6,9 r~smooth,.012,2,4
Nervous|l|W|s~const,.08,1 x~noise,.012,20 y~noise,.012,20,5
Beat Shake|l|W|s~const,.08,1 x^.03,7,1,noise y^.03,7,1,noise
Beat Tilt|l|W|s^.08,6 r^.06,7,1,alt
Beat Blink|l|W|a^-.7,10,1,inv
Strobe In|i|W e=lin d=.6|strobe7
RGB Split In|i|W e=out d=.55|rgb.06 a:4
RGB Split Out|o|W e=in d=.55|rgb.06 a:4
Slice In|i|W e=out d=.55|sl.35 a:4
Slice Out|o|W e=in d=.55|sl.35 a:4
Pixel In|i|W e=lin d=.6|pix.09 a:5
Pixel Out|o|W e=lin d=.6|pix.09 a:5
Datamosh In|i|W e=lin d=.6|sl.12 pix.035 rgb.03 jy.05
Signal Lost|o|W e=lin d=.6|sl.3 rgb.04 sy.02 a:3
CRT Off|o|W e=in d=.4|sy.005 sx1.1 wh.9 a:6
CRT On|i|W e=expo d=.45|sy.005 sx1.1 wh.9 a:6
Ghost Trail In|i|W e=expo d=.8|x.5 echo4,.12,0 a:3
Ghost Trail Out|o|W e=in d=.8|x-.5 echo4,-.12,0 a:3
Shutter Shake|i|W e=out d=.45|jy.18 sl.08 s1.1
Beat RGB|l|W|rgb^.035,8
Beat Slice|l|W|sl^.14,11
Beat Pixel|l|W|pix^.045,9
Constant Split|l|W|rgb~sin,.01,1.7
Glitch Stutter|l|W|sl~noise,.04,8 rgb~noise,.012,8,4
Ghost Echo|l|W|echo~sin,.6,.5
Earthquake|l|W|s~const,.14,1 x~noise,.03,28 y~noise,.03,28,7`,
'Reveals': `
Fade In|i|W|a
Fade Out|o|W|a
Blur In|i|W|b2 a:.4
Blur Out|o|W|b2 a:2
Wipe In|i|W e=inout|m:r
Wipe Out|o|W e=inout|m:l
Circle Reveal|i|W e=inout|m:circ
Circle Exit|o|W e=inout|m:circ
Iris Reveal|i|W e=inout|m:iris
Clock Reveal|i|W e=inout|m:radial
Blinds Reveal|i|W e=inout|m:blinds
Block Reveal|i|W e=lin|m:noise
Door Reveal|i|W e=inout|m:doors
Door Close|o|W e=inout|m:doors
Diagonal Reveal|i|W e=inout|m:diag
Wipe Down In|i|W e=inout|m:d
Wipe Up In|i|W e=inout|m:u
Wipe Left In|i|W e=inout|m:l
Box Open|i|W e=inout|m:rect
Box Close|o|W e=inout|m:rect
Slit Open|i|W e=inout|m:center
Slit Close|o|W e=inout|m:center
Halves Meet|i|W e=inout|m:collapse
Brush Reveal|i|W e=inout|m:brush
Brush Wipe Out|o|W e=inout|m:brush
Wave Reveal|i|W e=inout|m:wave
Dot Reveal|i|W e=lin|m:dots
Dot Exit|o|W e=lin|m:dots
Corner Reveal|i|W e=inout|m:corner
Spotlight Reveal|i|W e=inout|m:spot
Blinds Close|o|W e=inout|m:blinds
Clock Exit|o|W e=inout|m:radial
Block Exit|o|W e=lin|m:noise`,
'Flash and color': `
Flash In|i|W e=out d=.5|wh1
Flash Out|o|W e=in d=.5|wh1
Burn In|i|W e=out d=.9|wh1 s1.15 b.4
Flash Zoom|i|W e=expo d=.45|wh.9 s1.8 rgb.02
Blink In|i|W e=lin d=.7|blink
Blink Out|o|W e=lin d=.7|blink
Beat Flash|l|W|wh^.55,12
Every Other Flash|l|W|wh^.7,11,2
Hue Cycle|l|W|hue~clip,1
Beat Hue|l|W|hue^.35,3`
};

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
function parseAnim(line, cat, prefix) {
  const [name, kind, head, body] = line.split('|');
  const h = head.split(' '), a = { id: prefix + slug(name), name, cat, kind, unit: h[0], order: 'fwd', stagger: null, ease: kind === 'o' ? 'in' : 'out', dur: kind === 'o' ? .6 : .8, hold: 0, ops: [] };
  for (const t of h.slice(1)) { const [k, v] = t.split('='); if (k === 'o') a.order = v; if (k === 's') a.stagger = +v; if (k === 'e') a.ease = v; if (k === 'd') a.dur = +v; if (k === 'h') a.hold = +v; }
  for (const t of body.split(' ')) {
    let m;
    if ((m = t.match(/^([a-z]+)([~^])(.*)$/))) { const q = m[3].split(','); a.ops.push(m[2] === '~' ? { t: 'osc', p: m[1], wave: q[0], amp: +q[1], f: +q[2] || 0, ph: +q[3] || 0 } : { t: 'beat', p: m[1], amp: +q[0], decay: +q[1] || 8, every: +q[2] || 1, mode: q[3] || 'all' }); }
    else if (t.includes(':')) { const q = t.split(':'); if (q[0] === 'm' || q[0] === 'scr') a.ops.push({ t: q[0], v: q[1] }); else if (q[0] === 'w') a.ops.push({ t: 'w', v: q[1], amt: +q[2] }); else if (q[0] === 'pt') a.ops.push({ t: 'pt', shape: q[1], motion: q[2], amt: +q[3] }); else if (q[0] === 'col') a.ops.push({ t: 'col', v: q[1] }); else a.ops.push({ t: q[0], n: +q[1] }); }
    else if ((m = t.match(/^([a-z]+)(-?[\d.]+)?(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?$/))) a.ops.push({ t: m[1], n: m[2] === undefined ? null : +m[2], n2: +m[3] || 0, n3: +m[4] || 0 });
    else throw new Error('Bad animation op ' + t + ' in ' + name);
  }
  return a;
}
const build = (src, prefix) => Object.entries(src).flatMap(([cat, text]) => text.trim().split('\n').map(l => parseAnim(l, cat, prefix)));
const TEXT_ANIMS = build(CAT_TEXT, 't_');
const CLIP_ANIMS = build(CAT_CLIP, 'c_');
const ANIM_BY_ID = new Map([...TEXT_ANIMS, ...CLIP_ANIMS].map(a => [a.id, a]));
const EASES = { auto: 'Preset default', lin: 'Even speed', in: 'Starts slowly', out: 'Ends gently', inout: 'Gentle both ends', back: 'Overshoots a little', elastic: 'Springy', bounce: 'Bounces', expo: 'Very snappy' };

const Ease = (p, e) => {
  if (p <= 0) return 0; if (p >= 1) return 1;
  if (e === 'lin') return p;
  if (e === 'expo') return 1 - Math.pow(2, -10 * p);
  if (e === 'back') { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
  if (e[0] === 's' && e.length === 2) return Math.floor(p * +e[1]) / +e[1];
  return Core.ease(p, e);
};
const hash = x => { const v = Math.sin(x * 12.9898 + 4.1414) * 43758.5453; return v - Math.floor(v); };
const WAVE = {
  sin: x => Math.sin(x * 6.2832), sin01: x => .5 - .5 * Math.cos(x * 6.2832), abs: x => Math.abs(Math.sin(x * 3.1416)),
  saw: x => x - Math.floor(x), saw01: x => x - Math.floor(x), sq: x => (x - Math.floor(x)) < .5 ? 1 : 0,
  pulse: x => Math.pow(Math.max(0, Math.sin(x * 6.2832)), 8), heart: x => { const q = x - Math.floor(x); return Math.exp(-Math.pow((q - .1) * 16, 2)) + .7 * Math.exp(-Math.pow((q - .34) * 16, 2)); },
  const: () => 1
};
