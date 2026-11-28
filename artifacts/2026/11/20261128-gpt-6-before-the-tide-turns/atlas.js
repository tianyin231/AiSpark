const tideSpan = 720;
const tideAt = minute => 1.55 * Math.cos(2 * Math.PI * minute / tideSpan);
const tideLabel = level => `${level < -.005 ? '−' : '+'}${Math.abs(level).toFixed(2)}`;
const tideClock = minute => `${String(6 + Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
const fraction = value => Math.max(0, Math.min(1, value));

const tideAtlas = (() => {
  const coast = document.querySelector('#coast');
  const chart = document.querySelector('#tide-chart');
  const coastContext = coast.getContext('2d');
  const chartContext = chart.getContext('2d');
  const width = coast.width;
  const height = coast.height;
  const field = Uint8Array.from(atob(shoreElevations), char => char.charCodeAt(0));
  const tideSurface = coastContext.createImageData(width, height);
  const cells = [];

  // 经纬图层覆盖航拍图。潮线两侧保留一层薄薄的水光。
  for (let i = 0; i < field.length; i++) {
    const elevation = field[i] / 24 - 4;
    if (elevation < -1.83 || elevation > 1.66) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    const ripple = 3 * Math.sin(x * .29 + y * .55 + 1.7 * Math.sin(x * .042));
    cells.push({ offset: 4 * i, elevation, ripple, fringe: fraction((elevation + 1.83) * 5) });
  }

  function drawCoast(level) {
    const pixels = tideSurface.data;
    for (const { offset, elevation, ripple, fringe } of cells) {
      const depth = level - elevation;
      if (depth < -.053) {
        pixels[offset + 3] = 0;
        continue;
      }
      const shallow = 1 - fraction(depth / 1.25);
      const rim = fraction(1 - Math.abs(depth) / .052);
      const water = fraction(depth * 9 + .08) * (.65 + fraction(depth / 1.8) * .29);
      pixels[offset] = 7 + 23 * shallow + 127 * rim + ripple;
      pixels[offset + 1] = 42 + 41 * shallow + 100 * rim + ripple;
      pixels[offset + 2] = 51 + 37 * shallow + 80 * rim + ripple;
      pixels[offset + 3] = 255 * fringe * Math.max(water, rim * .67);
    }
    coastContext.putImageData(tideSurface, 0, 0);
  }

  function drawChart(minute) {
    const w = chart.clientWidth;
    const h = chart.clientHeight;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const bitmapWidth = Math.round(w * density);
    const bitmapHeight = Math.round(h * density);
    if (chart.width !== bitmapWidth || chart.height !== bitmapHeight) {
      chart.width = bitmapWidth;
      chart.height = bitmapHeight;
    }
    const ctx = chartContext;
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const x = t => 9 + (w - 18) * t / tideSpan;
    const y = t => h * .48 - tideAt(t) / 1.55 * (h * .32);

    ctx.strokeStyle = '#305059';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(9, h * .48);
    ctx.lineTo(w - 9, h * .48);
    for (let t = 0; t <= tideSpan; t += 180) {
      ctx.moveTo(x(t), 3);
      ctx.lineTo(x(t), h - 1);
    }
    ctx.stroke();

    function curve(until) {
      ctx.beginPath();
      ctx.moveTo(x(0), y(0));
      for (let t = 6; t < until; t += 6) ctx.lineTo(x(t), y(t));
      ctx.lineTo(x(until), y(until));
    }

    curve(tideSpan);
    ctx.strokeStyle = '#79a79d';
    ctx.lineWidth = 1.35;
    ctx.stroke();
    ctx.lineTo(x(tideSpan), h);
    ctx.lineTo(x(0), h);
    ctx.closePath();
    const wash = ctx.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#6bb6a54f');
    wash.addColorStop(1, '#6bb6a508');
    ctx.fillStyle = wash;
    ctx.fill();

    curve(minute);
    ctx.strokeStyle = '#f2c47e';
    ctx.lineWidth = 1.65;
    ctx.stroke();
    const head = x(minute);
    ctx.beginPath();
    ctx.moveTo(head, 2);
    ctx.lineTo(head, h);
    ctx.strokeStyle = '#f2c47e82';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(head, y(minute), 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c47e';
    ctx.fill();
    ctx.strokeStyle = '#0a2029';
    ctx.stroke();
  }

  function drawPrintMap(ctx, x, y, w, h, readings) {
    const raster = document.createElement('canvas');
    raster.width = width;
    raster.height = height;
    const texture = raster.getContext('2d');
    const image = texture.createImageData(width, height);
    for (let i = 0; i < field.length; i++) {
      const z = field[i] / 24 - 4;
      const shoal = fraction((z + 3.45) / 2.32);
      const sand = fraction((z + 1.57) / .49);
      const ridge = fraction((z + .55) / 3.4);
      const line = z > -3.4 && field[i] % 13 <= 1 ? 9 : 0;
      const [r, g, b] = z < -1.57
        ? [15 + 31 * shoal, 44 + 49 * shoal, 53 + 46 * shoal]
        : [92 + 78 * sand - 83 * ridge, 130 + 39 * sand - 46 * ridge, 117 + 11 * sand - 34 * ridge];
      image.data.set([r + line, g + line, b + line, 255], 4 * i);
    }
    texture.putImageData(image, 0, 0);
    ctx.drawImage(raster, x, y, w, h);
    ctx.strokeStyle = '#f1ebd13b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let tick = 1; tick < 6; tick++) {
      const gx = x + w * tick / 6;
      const gy = y + h * tick / 6;
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
    }
    ctx.stroke();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = '#ffe1a0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    readings.forEach(({ signal }, order) => {
      const px = x + signal.x * w;
      const py = y + signal.y * h;
      if (order === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    for (const { signal } of readings) {
      const px = x + signal.x * w;
      const py = y + signal.y * h;
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c47e';
      ctx.fill();
      ctx.strokeStyle = '#173d43';
      ctx.stroke();
      ctx.fillStyle = '#163238';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(signal.number, px, py + 4);
    }
    ctx.textAlign = 'start';
  }

  function print(readings) {
    const poster = document.createElement('canvas');
    poster.width = 1280;
    poster.height = 840;
    const ctx = poster.getContext('2d');
    const serif = (size, style = '') => `${style} ${size}px "Tide Ink", "Songti SC", SimSun, serif`.trim();
    const mono = size => `${size}px monospace`;
    const text = (str, x, y, font, color = '#19363c') => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.fillText(str, x, y);
    };
    const rule = (y, start = 56, end = 1224) => {
      ctx.strokeStyle = '#a49b7e';
      ctx.beginPath();
      ctx.moveTo(start, y + .5);
      ctx.lineTo(end, y + .5);
      ctx.stroke();
    };

    ctx.fillStyle = '#eae4ce';
    ctx.fillRect(0, 0, poster.width, poster.height);
    ctx.fillStyle = '#8f80671c';
    for (let y = 0; y < poster.height; y += 5) ctx.fillRect(0, y, poster.width, 1);
    text('回潮岛水文站', 56, 67, serif(25));
    text('30°46′ N / 122°18′ E', 1002, 66, mono(17));
    rule(92);
    text('潮落以前', 52, 202, serif(86));
    text('Before the Tide Turns', 59, 250, serif(30, 'italic'), '#745324');
    text('船已经走了。', 57, 341, serif(35));
    text('潮水还记得回来的路。', 57, 393, serif(35));
    text('采录航迹', 660, 290, serif(23));
    drawPrintMap(ctx, 659, 314, 565, 377, readings);
    text(readings.map(({ signal }) => signal.number).join('  →  '), 660, 731, mono(20), '#455e56');

    text('采录点', 58, 458, serif(19));
    text('时刻', 366, 458, serif(19));
    text('潮位', 485, 458, serif(19));
    for (const [order, { signal, minute, level }] of readings.entries()) {
      const y = 512 + 61 * order;
      rule(y - 32, 56, 610);
      text(signal.number, 58, y, mono(20), '#705c31');
      text(signal.name, 111, y, serif(25));
      text(tideClock(minute), 366, y, mono(19));
      text(`${tideLabel(level)} m`, 485, y, mono(19));
    }
    rule(768);
    text('一次观测，四段留声', 57, 804, serif(18), '#455e56');
    text('GPT-6 / Codex / AiSpark', 966, 804, mono(18), '#455e56');
    return poster.toDataURL('image/png');
  }

  return { drawCoast, drawChart, print };
})();
