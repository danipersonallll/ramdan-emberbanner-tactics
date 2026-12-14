// Hand-drawn unit figures on canvas: every class has its own silhouette —
// Bram's tower shield and plume, Sella's hood and bow, Corin's bent hat,
// Mira's sun staff, Ghor's horns and axe, Rusk the four-legged hound — so the
// board reads at a glance. Origin is the feet, `s` scales a ~58px figure.

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function circ(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}
function line(ctx, x1, y1, x2, y2, colour, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}

const SKIN = '#eec39a';
const SKIN_DARK = '#c98d5f';

function head(ctx, y, skin = SKIN) {
  circ(ctx, 0, y, 8.5, skin);
  circ(ctx, -3, y + 0.5, 1.25, '#2a2118');
  circ(ctx, 3, y + 0.5, 1.25, '#2a2118');
}
function robe(ctx, colour, dark, w = 13) {
  poly(ctx, [[-w, 0], [-w + 3, -26], [-6, -34], [6, -34], [w - 3, -26], [w, 0]], colour);
  poly(ctx, [[0, -34], [6, -34], [w - 3, -26], [w, 0], [2, 0]], dark);
  line(ctx, -w + 2, -1.5, w - 2, -1.5, dark, 3);
}
function legs(ctx, colour) {
  poly(ctx, [[-8, 0], [-7, -14], [-2, -14], [-2, 0]], colour);
  poly(ctx, [[8, 0], [7, -14], [2, -14], [2, 0]], colour);
  ellipse(ctx, -5, -0.5, 5, 2.4, '#3a2c1e');
  ellipse(ctx, 5, -0.5, 5, 2.4, '#3a2c1e');
}
function torso(ctx, colour, dark) {
  poly(ctx, [[-10, -14], [-11, -32], [-6, -36], [6, -36], [11, -32], [10, -14]], colour);
  poly(ctx, [[0, -36], [6, -36], [11, -32], [10, -14], [0, -14]], dark);
  line(ctx, -10, -16, 10, -16, '#4a3823', 3.5); // belt
}
function arm(ctx, x1, y1, x2, y2, colour) {
  line(ctx, x1, y1, x2, y2, colour, 6.5);
  circ(ctx, x2, y2, 3.4, SKIN);
}

const DRAW = {
  knight(ctx) {
    poly(ctx, [[-13, 0], [-15, -34], [-6, -38], [-4, 0]], '#7c2a20'); // cape
    legs(ctx, '#5a6b84');
    torso(ctx, '#7f97b5', '#5a708f');
    circ(ctx, 0, -27, 4.5, '#e8b64c'); // chest emblem
    arm(ctx, 9, -32, 17, -22, '#7f97b5');
    line(ctx, 17, -22, 24, -40, '#dfe6ee', 4); // sword
    line(ctx, 14.5, -26, 19.5, -20, '#8a6a2f', 3.5);
    // tower shield
    poly(ctx, [[-22, -36], [-8, -36], [-8, -14], [-15, -6], [-22, -14]], '#2c5f8f');
    poly(ctx, [[-20.5, -34.5], [-9.5, -34.5], [-9.5, -15], [-15, -8.5], [-20.5, -15]], '#3d7ab3');
    poly(ctx, [[-15, -32], [-11, -24], [-15, -16], [-19, -24]], '#e8b64c');
    head(ctx, -43);
    ctx.beginPath(); ctx.arc(0, -44, 9.5, Math.PI, 0); ctx.fillStyle = '#9db4cc'; ctx.fill(); // helm dome
    line(ctx, -9.5, -44, 9.5, -44, '#9db4cc', 3);
    poly(ctx, [[-2, -53], [3, -60], [6, -52], [1, -50]], '#c33f31'); // plume
  },
  archer(ctx) {
    poly(ctx, [[-11, 0], [-13, -30], [-5, -36], [-3, 0]], '#2e5233'); // cloak
    legs(ctx, '#4c5b3a');
    torso(ctx, '#4a7a4d', '#38603c');
    line(ctx, -7, -35, 7, -18, '#6b4a26', 4); // strap
    arm(ctx, -9, -31, -16, -24, '#4a7a4d');
    arm(ctx, 9, -31, 14, -26, '#4a7a4d');
    // bow
    ctx.beginPath(); ctx.arc(-19, -26, 17, -1.25, 1.25); ctx.strokeStyle = '#7a5326'; ctx.lineWidth = 3.5; ctx.stroke();
    line(ctx, -24.5, -41.5, -24.5, -10.5, '#e8e0cc', 1.4);
    line(ctx, -24.5, -26, -6, -26, '#c9a86a', 2.4); // nocked arrow
    poly(ctx, [[-6, -28.5], [-1, -26], [-6, -23.5]], '#dfe6ee');
    head(ctx, -42);
    poly(ctx, [[-10, -40], [-6, -54], [2, -57], [9, -50], [10, -40], [5, -46], [-5, -46]], '#38603c'); // hood
  },
  mage(ctx) {
    robe(ctx, '#5b4390', '#44306e', 14);
    circ(ctx, -5, -12, 1.8, '#ffd97a'); circ(ctx, 4, -20, 1.5, '#ffd97a'); circ(ctx, 6, -7, 1.4, '#ffd97a');
    arm(ctx, 8, -30, 15, -24, '#5b4390');
    line(ctx, 16, -2, 18, -48, '#6b4a26', 3.6); // staff
    circ(ctx, 18, -52, 6, '#ffb347');
    circ(ctx, 18, -52, 3.2, '#ffe3a3');
    arm(ctx, -8, -30, -14, -20, '#5b4390');
    head(ctx, -41);
    poly(ctx, [[-4, -50], [6, -50], [6, -40], [-4, -40]], '#e8e0cc'); // beard
    ellipse(ctx, 0, -48, 13, 3.6, '#44306e'); // hat brim
    poly(ctx, [[-8, -48], [0, -70], [7, -63], [12, -66], [6, -56], [8, -48]], '#5b4390'); // bent hat
    circ(ctx, 12, -66, 2.6, '#ffd97a');
  },
  healer(ctx) {
    robe(ctx, '#efe3c8', '#d9c9a3', 13);
    line(ctx, 0, -34, 0, -4, '#c99b3f', 3);
    arm(ctx, 8, -30, 15, -23, '#efe3c8');
    line(ctx, 16, -2, 17, -46, '#8a6a2f', 3.4); // sun staff
    circ(ctx, 17, -52, 5.5, '#ffd97a');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(ctx, 17 + Math.cos(a) * 7, -52 + Math.sin(a) * 7, 17 + Math.cos(a) * 10.5, -52 + Math.sin(a) * 10.5, '#e8b64c', 2.2);
    }
    arm(ctx, -8, -30, -13, -19, '#efe3c8');
    head(ctx, -42);
    ctx.beginPath(); ctx.arc(0, -44, 9.5, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 6; ctx.stroke(); // hair
    line(ctx, -8, -48, 8, -48, '#e8b64c', 2.6); // circlet
    circ(ctx, 0, -48, 2.4, '#63e6a4');
  },
  brute(ctx) {
    legs(ctx, '#5c4632');
    poly(ctx, [[-14, -12], [-15, -34], [-8, -40], [8, -40], [15, -34], [14, -12]], '#8a4a34'); // bare bulk
    poly(ctx, [[0, -40], [8, -40], [15, -34], [14, -12], [0, -12]], '#6e3a28');
    line(ctx, -14, -15, 14, -15, '#3a2c1e', 5);
    circ(ctx, 0, -15, 3.6, '#c9c9c9');
    arm(ctx, -13, -34, -20, -20, SKIN_DARK);
    arm(ctx, 13, -34, 19, -26, SKIN_DARK);
    line(ctx, 19, -26, 26, -48, '#6b4a26', 4.5); // axe haft
    poly(ctx, [[24, -52], [36, -46], [34, -32], [25, -38]], '#b9c4cf'); // axe head
    poly(ctx, [[24, -52], [29, -49], [27, -38], [25, -38]], '#8d9aa8');
    head(ctx, -47, SKIN_DARK);
    ctx.beginPath(); ctx.arc(0, -48, 10, Math.PI, 0); ctx.fillStyle = '#6e3a28'; ctx.fill();
    poly(ctx, [[-9, -52], [-19, -58], [-16, -47], [-9, -46]], '#e8e0cc'); // horns
    poly(ctx, [[9, -52], [19, -58], [16, -47], [9, -46]], '#e8e0cc');
    poly(ctx, [[-5, -40], [5, -40], [3, -33], [-3, -33]], '#3a2c1e'); // beard
  },
  skirmisher(ctx) {
    legs(ctx, '#3d3d4a');
    torso(ctx, '#4a4a5c', '#353544');
    poly(ctx, [[-6, -38], [8, -38], [16, -30], [20, -34], [10, -26], [-4, -30]], '#e07b39'); // scarf
    arm(ctx, -9, -31, -17, -20, '#4a4a5c');
    arm(ctx, 9, -31, 17, -22, '#4a4a5c');
    line(ctx, -17, -20, -24, -30, '#dfe6ee', 3.2); // daggers
    line(ctx, 17, -22, 24, -32, '#dfe6ee', 3.2);
    head(ctx, -43);
    poly(ctx, [[-9, -46], [9, -46], [9, -38], [-9, -38]], '#2c2c38'); // mask band
    circ(ctx, -3.5, -42, 1.6, '#ffd97a'); circ(ctx, 3.5, -42, 1.6, '#ffd97a');
    poly(ctx, [[-8, -48], [0, -56], [8, -48], [4, -46], [-4, -46]], '#353544');
  },
  hound(ctx) {
    // Four-legged war hound, body in profile, head toward facing.
    ellipse(ctx, -2, -16, 19, 10.5, '#6e5138');
    ellipse(ctx, -4, -19, 15, 8, '#82644a');
    for (const lx of [-15, -8, 8, 14]) {
      line(ctx, lx, -12, lx + (lx < 0 ? -2 : 2), 0, '#5c4632', 5);
      ellipse(ctx, lx + (lx < 0 ? -1 : 3), -0.5, 4, 2, '#3a2c1e');
    }
    poly(ctx, [[-19, -22], [-30, -32], [-26, -16], [-18, -14]], '#82644a'); // tail
    circ(ctx, 17, -24, 9.5, '#82644a'); // head
    poly(ctx, [[22, -28], [33, -22], [32, -16], [21, -17]], '#6e5138'); // snout
    circ(ctx, 32, -20, 2.4, '#241a12');
    poly(ctx, [[24, -17], [27, -17], [25.5, -12.5]], '#ffffff'); // fang
    poly(ctx, [[10, -31], [13, -42], [18, -32]], '#5c4632'); // ears
    poly(ctx, [[17, -32], [21, -41], [24, -30]], '#5c4632');
    circ(ctx, 19, -26, 1.7, '#ffcf5c');
    line(ctx, 8, -30, 12, -15, '#a33327', 5); // spiked collar
    circ(ctx, 9, -26, 1.8, '#c9c9c9'); circ(ctx, 10.5, -20, 1.8, '#c9c9c9');
  },
  arbalist(ctx) {
    legs(ctx, '#54432e');
    torso(ctx, '#7a5c38', '#5f4729');
    arm(ctx, -9, -31, -13, -24, '#7a5c38');
    arm(ctx, 9, -31, 13, -24, '#7a5c38');
    // crossbow held across the body
    line(ctx, -20, -30, 20, -30, '#8a6a3f', 4.5);
    line(ctx, -20, -30, -24, -22, '#8a6a3f', 3.5);
    line(ctx, 20, -30, 24, -22, '#8a6a3f', 3.5);
    line(ctx, -23, -23, 0, -26, '#e8e0cc', 1.4);
    line(ctx, 23, -23, 0, -26, '#e8e0cc', 1.4);
    poly(ctx, [[-3.5, -34], [3.5, -34], [2.5, -18], [-2.5, -18]], '#6b4a26');
    line(ctx, 0, -34, 0, -40, '#c9a86a', 2.6); // bolt
    poly(ctx, [[-2.5, -40], [2.5, -40], [0, -45]], '#dfe6ee');
    head(ctx, -44);
    ctx.beginPath(); ctx.arc(0, -45, 9.5, Math.PI, 0); ctx.fillStyle = '#8d9aa8'; ctx.fill(); // kettle helm
    ellipse(ctx, 0, -45, 12.5, 2.6, '#6e7c8c');
  },
  hexer(ctx) {
    robe(ctx, '#2e4a4a', '#1f3535', 14);
    poly(ctx, [[-13, 0], [-9, -8], [-5, 0], [-1, -7], [3, 0], [7, -8], [12, 0]], '#1f3535'); // tatters
    arm(ctx, 8, -30, 15, -24, '#2e4a4a');
    ctx.beginPath(); ctx.arc(19, -48, 8, Math.PI * 0.9, Math.PI * 2.15); // curved staff
    ctx.strokeStyle = '#4a3823'; ctx.lineWidth = 3.6; ctx.stroke();
    line(ctx, 16, -2, 13, -44, '#4a3823', 3.6);
    circ(ctx, 21, -50, 5, '#7fe08a');
    circ(ctx, 21, -50, 2.6, '#d8ffd8');
    arm(ctx, -8, -30, -14, -19, '#2e4a4a');
    head(ctx, -42, '#d9c8a8');
    poly(ctx, [[-11, -38], [-8, -55], [3, -58], [11, -49], [11, -38], [5, -45], [-6, -45]], '#1f3535'); // deep hood
    circ(ctx, -3, -41, 1.5, '#7fe08a'); circ(ctx, 3, -41, 1.5, '#7fe08a');
  },
  spearman(ctx) {
    legs(ctx, '#4a4038');
    torso(ctx, '#8a6a4a', '#6e5439');
    circ(ctx, -14, -24, 11, '#a33327'); // round shield
    circ(ctx, -14, -24, 8.5, '#c0453a');
    circ(ctx, -14, -24, 3.4, '#c9c9c9');
    arm(ctx, 9, -32, 16, -26, '#8a6a4a');
    line(ctx, 17, -2, 19, -62, '#7a5326', 3.4); // spear
    poly(ctx, [[15.5, -62], [22.5, -62], [19, -74]], '#dfe6ee');
    line(ctx, 17.5, -58, 14, -50, '#c33f31', 3); // pennant
    head(ctx, -43);
    ctx.beginPath(); ctx.arc(0, -44, 9.5, Math.PI, 0); ctx.fillStyle = '#a8b4c0'; ctx.fill();
    poly(ctx, [[-2, -53], [0, -62], [4, -53]], '#c33f31'); // crest
  },
};

/**
 * Draw a figure with feet at (x, y). `bob` is a small vertical idle offset,
 * `flash` 0..1 whitens the figure after a hit, `dim` greys it (already acted).
 */
export function drawFigure(ctx, cls, x, y, s, { facing = 1, bob = 0, flash = 0, dim = false, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ellipse(ctx, x, y + 2 * s, 17 * s, 5 * s, 'rgba(0,0,0,0.35)');
  ctx.translate(x, y + bob * s);
  ctx.scale(s * facing, s);
  if (dim) ctx.filter = 'saturate(0.35) brightness(0.75)';
  DRAW[cls](ctx);
  ctx.filter = 'none';
  if (flash > 0) {
    ctx.globalAlpha = alpha * flash * 0.45;
    ellipse(ctx, 0, -30, 20, 32, '#ffffff');
    ctx.globalAlpha = alpha;
  }
  ctx.restore();
}
