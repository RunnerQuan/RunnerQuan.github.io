// Canton Tower. The cylindrical decks stay level as the viewer orbits the
// island. Only the near half of each set of twisting ribs is visible.
function drawRiverTower(ctx, project, light) {
  const [cx, ground] = project(0, 0, 0);
  const [x, a] = project(13, 0, 0);
  const [z, b] = project(0, 0, 13);
  const scale = Math.hypot(x - cx, z - cx) / 13;
  const depth = Math.hypot(a - ground, b - ground) / 13;
  const rise = (ground - project(0, 118, 0)[1]) / 118;
  const phase = Math.atan2(x - cx, z - cx);
  const ink = light ? '#47385c' : '#191834';
  const glass = light ? '#744575' : '#363570';
  const sun = light ? '#fff8e0' : '#ffdf90';
  const coral = light ? '#f7673c' : '#ff8569';
  const row = h => Math.round(ground - h * rise);

  ctx.save();
  ctx.translate(Math.round(cx), 0);
  const glow = ctx.createLinearGradient(0, row(81), 0, row(3));
  glow.addColorStop(0, coral);
  glow.addColorStop(.34, light ? '#ff9e74' : '#ff82bc');
  glow.addColorStop(.66, light ? '#ff93a4' : '#bc95ff');
  glow.addColorStop(1, light ? '#cdaafe' : '#6dcbff');
  const bar = (left, y, width, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(left, y, width, 1);
  };

  deck(4, 14, 4);
  // One horizontal slice per canvas pixel. Farther up the shaft the
  // viewing platform flares out again above the narrow waist.
  for (let y = row(82); y <= row(0); y++) {
    const h = (ground - y) / rise;
    const r = Math.round(scale * Math.hypot(6, (h - 47) * .244));
    bar(-r, y, 2 * r + 1, ink);
    bar(1 - r, y, r, glass);
    bar(1 - r, y, 1, glow);
    bar(r - 1, y, 1, glow);
    if (Math.round(h) % 9 === 0) bar(2 - r, y, 2 * r - 3, glass);
    for (const side of [-1, 1]) {
      const twist = side * (Math.atan((h - 47) / 24) + .32);
      for (let i = 0; i < 6; i++) {
        const angle = phase + twist + i * Math.PI / 3;
        if (Math.cos(angle) < .3) continue;
        const u = Math.round((r - 1) * Math.sin(angle));
        bar(u, y, 1, side > 0 ? glow : light ? '#ffbf97' : '#8d81cf');
      }
    }
  }

  // Exposed roof, dark window band and a continuous strip of light.
  function deck(h, radius, height) {
    const width = Math.round(radius * scale);
    for (let u = -width; u <= width; u++) {
      const edge = Math.round(depth * radius * Math.sqrt(1 - (u / width) ** 2));
      const y = row(h) + edge;
      ctx.fillStyle = ink;
      ctx.fillRect(u, row(h) - edge, 1, edge * 2 + height);
      if (edge > 0) {
        ctx.fillStyle = glass;
        ctx.fillRect(u, row(h) - edge + 1, 1, edge * 2 - 1);
      }
      bar(u, y, 1, u < 0 ? sun : coral);
      if (u % 3 === 0) bar(u, y + 2, 1, glow);
    }
  }
  deck(79, 10, 4);
  deck(85, 12, 5);
  deck(87, 7, 3);
  for (let y = row(118); y <= row(87); y++) {
    const band = Math.floor((y - row(118)) / (rise * 3));
    const w = band < 2 ? 0 : band < 7 ? 1 : 2;
    bar(-w, y, 2 * w + 1, band % 2 ? coral : ink);
    if (w) bar(-w, y, 1, band % 2 ? sun : glass);
  }
  bar(-1, row(118), 3, '#ff5f46');
  bar(0, row(118), 1, sun);
  ctx.restore();
}
