// Orthographic riverside diorama. Rotate the world about the tower, then
// project the geometry, the route, and the interactive stops in the same space.
const lap = Math.PI * 2;
function camera(angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (x, y, z) => [200 + x * c + z * s, 154 + (z * c - x * s) * .51 - y * .86];
}

function riverPoint(angle, radius = 151) {
  return [200 + radius * Math.sin(angle), 154 + radius * .51 * Math.cos(angle)];
}

const cream = '#fff0c1', peach = '#ff895d', mint = '#76ffe0';
function pixels(ctx) {
  const dot = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function oval(x, y, rx, ry, color) {
    for (let i = -ry; i <= ry; i++) {
      const span = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2));
      dot(x - span, y + i, 2 * span + 1, 1, color);
    }
  }
  return { dot, oval };
}

// The sky, water and circular base look the same from every angle. Keep
// one 400 × 290 bitmap and rebuild it only after switching light/dark.
let background, daylight;
function paintBackdrop(ctx, light, ink) {
  const { dot, oval } = pixels(ctx);
  const sky = ctx.createLinearGradient(0, 0, 0, 290);
  const colors = light ? ['#87cff4','#ffe4b3','#ffab85','#e5c6b0','#fff5df']
    : ['#101837','#383f86','#e67879','#443569','#161832'];
  [0, .26, .46, .59, 1].forEach((v, i) => sky.addColorStop(v, colors[i]));
  dot(0, 0, 400, 290, sky);
  for (let i = 1; i < 74; i++) {
    const x = i * 167 % 400, y = (i * i * 7 + 13 * i) % 102;
    dot(x, y, 1, 1, '#fff8d6aa');
    if (i % 10 === 0) { dot(x - 2, y, 5, 1, cream); dot(x, y - 2, 1, 5, cream); }
  }
  const moon = light ? '#fffcdb' : '#ffe9ac';
  for (const r of [38,30,25]) oval(293, 47, r, r, '#ffe8c014');
  oval(293, 47, 21, 21, moon);
  if (!light) for (const [x,y,r] of [[281,41,3],[297,57,4],[302,52,2],[285,36,1]]) {
    oval(x,y,r,r,'#f5cd90');
  }
  for (let i = 0; i < 11; i++) {
    const x = (i * 139 + 40) % 425, y = (i * 51 % 75) + 24;
    for (let j = 0; j < 4; j++) {
      dot(x + j * 7 - 22, y - j * 2, 50 - j * 12, 2, light ? '#fff7e1ae' : '#f89ba28a');
    }
    dot(x - 35, y + 2, 42, 1, '#ffe4bb99');
  }
  for (let i = 0; i < 63; i++) {
    const x = i * 7, h = 7 + (i * 17 + i * i) % 26;
    dot(x, 131 - h, 9, h, light ? '#9382a9' : '#674075');
    dot(x + 4, 126 - h, 1, 6, '#905784');
    dot(x - 1, 132 - h * .7, 7, Math.ceil(h * .7), light ? '#65698c' : '#392956');
    dot(x + 1, 134 - h * .7, 3, 1, '#ffcf95');
  }
  for (let i = 0; i < 650; i++) {
    const x = i * 59 % 401, y = 133 + (i * 37 % 157);
    dot(x, y, i % 12 + 1, 1, i % 6 === 0 ? '#ffce9780' : '#abcdef22');
  }
  // A floating cutaway with stepped stone, running track and lane markings.
  oval(200, 184, 157, 79, '#100f293d');
  for (const [r, dy, color] of [[161,20,ink],[160,16,'#2d2851'],[160,12,'#85506d'],
    [160,9,'#f28c67'],[160,7,ink],[161,3,'#373454'],[161,0,cream],[159,0,'#c46359'],
    [157,0,'#ed8963'],[146,0,cream],[144,0,ink],[142,0,light ? '#72ada2' : '#37556a']]) {
    oval(200,154 + dy,r,Math.round(r * .51),color);
  }
}

function paintCity(ctx, angle, light, stopCount, selected) {
  // A slightly oblique view keeps the bridge and its cables visible at stop 1.
  const project = camera(angle - .42);
  const ink = light ? '#654464' : '#14132f';
  const { dot, oval } = pixels(ctx);
  function face(points, color, stroke = false) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(Math.round(x), Math.round(y));
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function line(a, b, color) {
    face([project(...a), project(...b)], color, true);
  }
  if (!background || daylight !== light) {
    background = document.createElement('canvas');
    background.width = 400;
    background.height = 290;
    paintBackdrop(background.getContext('2d'), light, ink);
    daylight = light;
  }
  ctx.drawImage(background, 0, 0);
  for (let i = 0; i < 76; i++) {
    const a = angle + lap * i / 76;
    face([riverPoint(a), riverPoint(a + .039)], cream, true);
  }
  // Cross the track with a pair of timing stripes at each actual stop.
  for (let i = 0; i < stopCount; i++) {
    const a = angle + lap * i / stopCount;
    for (const offset of [-.028, .012]) {
      const at = a + offset;
      face([riverPoint(at,146), riverPoint(at,157), riverPoint(at+.016,157), riverPoint(at+.016,146)],
        i === selected ? mint : cream);
    }
  }

  // River and quay clipped to the circular island.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(200,154,141,72,0,0,lap);
  ctx.clip();
  const strip = (z, w, color) => face([project(-150,0,z),project(150,0,z),
    project(150,0,z+w),project(-150,0,z+w)],color);
  strip(10, 61, ink);
  strip(13, 54, light ? '#458bb0' : '#293e7e');
  strip(14, 2, '#6cd1ca');
  strip(63, 2, '#79bcd6');
  for (let i = 0; i < 215; i++) {
    const x = (i * 37 % 289) - 145, z = (i * 17 % 46) + 17;
    line([x,0,z], [x + 2 + i % 8,0,z], [mint,cream,'#a08ccf','#7293d5',peach][i % 5]);
  }
  strip(-45, 8, ink);
  strip(-42, 1, '#ebb581');
  strip(94, 7, ink);
  strip(97, 1, '#ffdeac');
  ctx.restore();

  // Sort whole objects from far to near, then paint their visible faces.
  const layers = [];
  function place(x, z, draw) { layers.push({ depth:project(x,0,z)[1], draw }); }
  const roof = light ? ['#ffa480','#ffedbc','#97ddce'] : ['#bd7792','#7584ba','#a695ce'];
  function block(x,z,w,d,h,kind) {
    const top = [[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];
    const p = top.map(([a,b]) => project(a,h,b));
    const ground = top.map(([a,b]) => project(a,0,b));
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4;
      const [u,v] = p[i], [u2,v2] = p[j];
      if (u2 >= u) continue;
      const shade = light ? ['#596293','#967497','#517992','#7d6897'] : ['#242952','#473868','#1a2046','#392955'];
      face([p[i],p[j],ground[j],ground[i]], shade[i]);
      face([ground[i],ground[j]],ink,true);
      if (h < 10) continue;
      const cols = Math.max(1,Math.floor((u-u2)/3));
      for (let a = 0; a < cols; a++) {
        const f = (a + .5) / cols;
        for (let k = 4; k < h * .86 - 1; k += 4) {
          const glow = (a * 23 + k * 7 + x + z) % 11;
          dot(u + (u2-u) * f, v + (v2-v) * f + k, 1, 2,
            glow > 5 ? (kind === 2 ? mint : cream) : glow > 2 ? '#f99077' : '#6676af');
        }
      }
    }
    face(p, roof[kind]);
    face([p[0],p[1],p[2]],'#ffffff33');
  }
  const blocks = [
    [-108,-52,11,9,25],[-100,-17,12,12,43],[-70,-66,11,13,57],[-72,-16,11,12,28],
    [-43,-88,10,12,29],[-36,-59,12,10,42],[-36,-12,10,13,20],[0,-86,12,13,51],
    [34,-72,14,11,31],[38,-17,13,10,26],[68,-85,9,10,39],[67,-57,10,9,63],
    [76,-20,13,12,44],[101,-56,9,10,33],[109,-15,9,12,26],
    [-5,83,15,8,13],[25,114,11,8,10],[66,83,14,7,17],[-39,111,12,6,12]
  ];
  blocks.forEach(([x,z,w,d,h],i) => place(x,z,() => {
    block(x,z,w,d,h,i%3);
    const [tx,ty] = project(x,h,z);
    dot(tx-3,ty-3,6,4,ink);
    dot(tx-3,ty-3,6,1,cream);
    if (h > 38) { dot(tx,ty-12,1,11,ink); dot(tx-1,ty-13,3,2,peach); }
  }));
  place(0,0,() => drawRiverTower(ctx,project,light));
  // Suspension bridge, passenger ferry and the trees along the promenade.
  for (let z = 7; z <= 73; z += 3) place(-59,z,() => {
    line([-66,4,z],[-52,4,z],cream);
    line([-66,5,z],[-52,5,z],ink);
    line([-66,6,z],[-52,6,z],ink);
    line([-66,7,z],[-52,7,z],peach);
    for (const x of [-65,-53]) {
      const h = 10 + 22 * ((z-40)/33) ** 2;
      line([x,7,z],[x,h,z],cream);
      line([x,h,z],[x,10+22*((z-37)/33)**2,z+3],cream);
    }
  });
  for (const z of [7,73]) place(-59,z,() => {
    for (const x of [-65,-53]) {
      const [u,v] = project(x,34,z);
      dot(u-1,v,3,30,ink); dot(u,v,1,29,peach); dot(u-1,v,3,2,cream);
    }
    line([-65,30,z],[-53,30,z],cream);
  });
  place(32,42,() => {
    block(32,42,16,5,4,0);
    block(32,42,12,4,9,1);
    const [u,v] = project(32,9,42);
    dot(u-3,v-4,6,4,cream); dot(u-3,v-4,6,2,peach);
  });
  for (let i = 0; i < 36; i++) {
    const a = lap * i / 36;
    const x = Math.sin(a)*130, z = Math.cos(a)*130;
    if (z > 10 && z < 70) continue;
    place(x,z,() => {
      const [u,v] = project(x,0,z);
      dot(u-1,v-6,3,6,ink);
      oval(u,v-9,5,6,ink);
      oval(u,v-10,4,5,light ? '#277871' : '#227674');
      oval(u-1,v-11,3,3,light ? '#83d398' : '#46b7a6');
      dot(u-2,v-14,2,2,'#a6f4ba');
    });
  }
  layers.sort((a,b) => a.depth - b.depth).forEach(item => item.draw());
}
