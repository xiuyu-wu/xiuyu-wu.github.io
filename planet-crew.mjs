// Local coordinates are in suit units. Each rig faces right with its feet at y = 0.
// Soles follow the terrain. Gloves turn with the forearm around the wrist.
import { clamp, smooth, groundY } from './planet-time.mjs';

const ink = '#574879';
const violet = '#8972cf';
const ice = '#faf9ff';
const shade = '#d7d1ef';
const light = '#ffdb98';
const badge = `<circle r="3.5" fill="${violet}" stroke="${ink}" stroke-width=".8"/>
  <ellipse rx="4" ry="1.1" transform="rotate(-30)" stroke="white" stroke-width=".8" fill="none"/>
  <circle cy="-.35" r="1.6" stroke="none" fill="${light}"/>`;

function boots(side, fill) {
  return `<g class="suit-leg-${side}" fill="${fill}">
    <g class="thigh"><rect x="-5" y="-4" width="10" height="18" rx="4.5"/>
      <path d="M-4 4h8" stroke="#b4a9d7"/></g>
    <g class="shin"><path d="M-4 0Q-6 4-4 11H5L4 0Z"/>
      <path d="M-4 5h8v3h-8Z" stroke="none" fill="${violet}"/>
      <rect x="-2.6" y="-3.5" width="7.2" height="7" rx="2.8" fill="${shade}" stroke-width="1.1"/></g>
    <g class="boot"><path d="M-5 3v-6q5 1.6 10 0l1 2q6 0 6 5H-5Z"/>
      <path d="M-5 3h17v2H-5Z" fill="#9183b8" stroke-width="1.2"/>
      <path d="M6 1h2" stroke-width="1"/></g>
  </g>`;
}
function arm(side, fill) {
  return `<g class="suit-arm-${side}" fill="${fill}">
    <g class="sleeve"><rect x="-4.7" y="-4.5" width="9.4" height="18.5" rx="4.7"/>
      <path d="M-4 6h8v2h-8Z" stroke="none" fill="#c6bee2"/></g>
    <g class="forearm"><rect x="-4.1" y="-3.6" width="8.2" height="16" rx="4"/>
      <path d="M-3 2h6" stroke-width="1" stroke="#b7abd9"/>
      <rect x="-4.4" y="6.6" width="8.8" height="3.6" rx="1.2" fill="${violet}" stroke-width="1"/></g>
    <g class="mitten" stroke-width="1.38">
      <g class="open-hand">
        <path d="M-3.3-1Q-4.4 1-3.65 4.8Q-3.1 7.4-.4 7.4Q2 7.35 2.9 4.1Q5.5 3.65 5.45 1.5C5.4-.2 4.2-.3 2.8.65L2.6-1Z"/>
        <path d="M3.05 4.1L2.5 2.75M-1.6 6.9l-.05-1.5M.65 6.95l.22-1.45" stroke-width=".9" fill="none"/>
      </g>
      <g class="grip">
        <path d="M-3.3-1Q-4.7 1-3.7 3.8Q-3.1 5.5-.2 5.5Q1.7 5.5 2.8 4.7Q4.4 3.6 3.7.6Q3-1.8 1-1.2Z"/>
        <path d="M-1.8 5l.12-1.5M.4 5.3l.15-1.5" stroke-width=".88" fill="none"/>
        <path d="M2.7-.8Q5 .7 3.2 3.1L2.4 3.6Q.45 4 1 2.1L1.35 1.2" stroke-width="1.18"/>
      </g>
    </g>
  </g>`;
}
// Faced forward at the midpoint of a turn. Keep the circular glass at its
// full diameter while the pack and feet move across the centreline.
const frontHelmet = `<g class="front-helmet" stroke="${ink}" stroke-width="1.6" fill="${ice}">
  <rect x="-23" y="-5" width="46" height="11" rx="4" fill="${shade}"/>
  <circle r="20.6"/><rect x="-17" y="-13.5" width="34" height="29" rx="12" fill="${shade}"/>
  <rect x="-15" y="-11.5" width="30" height="25" rx="10" fill="url(#visor-indigo)"/>
  <path d="M-13 7Q0 1 13 7Q10 13 0 12T-13 7" fill="#b8a7ff" opacity=".7" stroke="none"/>
  <path d="M-10-4q2-4 8-4" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M6-6l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#fff7cb" stroke="none"/>
</g>`;
const suit = `
<defs>
  <linearGradient id="visor-indigo" x2="0" y2="1">
    <stop stop-color="#3f3467"/><stop offset=".6" stop-color="#6856aa"/><stop offset="1" stop-color="#a794e8"/>
  </linearGradient>
</defs>
<ellipse class="shadow" cy="1.7" rx="19" ry="3" fill="#6b5596" opacity=".19" stroke="none"/>
<g class="astronaut-facing" stroke="${ink}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" fill="${ice}">
  <g class="pack">
    <path d="M-7 0v-9" stroke-width="1.4"/><circle cx="-7" cy="-10" r="1.7" fill="${light}" stroke-width="1"/>
    <rect x="-10" y="-4" width="17" height="25" rx="5" fill="${shade}"/>
    <path d="M-9 5h9v12h-9Z" fill="#a899d7" stroke="none"/>
    <rect x="-13" y="-.5" width="8" height="20" rx="4" fill="${ice}"/>
    <path d="M-12 5h6m-6 9h6" stroke="${violet}" stroke-width="2"/>
    <path d="M-8 20q1 9 12 7" stroke-width="3.8" fill="none"/>
    <path d="M-8 20q1 9 12 7" stroke-width="1.3" stroke="#cabfee" fill="none"/>
  </g>
  ${arm('far', '#bab1da')}
  ${boots('far', '#bfb5df')}
  <g class="torso">
    <path d="M-10-20Q0-25 10-20L13-8Q15 2 7 4H-8Q-15 2-12-10Z"/>
    <path d="M-11-19q5 1 6 10t14 11H-8q-6-5-3-21" fill="${shade}" stroke="none"/>
    <path d="M-12-5q12 3 25-.3v3Q1 1-12-2Z" fill="${violet}" stroke-width="1"/>
    <rect x="2" y="-16" width="10.5" height="9" rx="2" fill="#ddd6ff" stroke-width="1"/>
    <rect x="4" y="-14.3" width="6.5" height="3" rx="1" fill="#685d94" stroke="none"/>
    <path d="M5-13h3" stroke="#9ae6da" stroke-width="1.3"/>
    <circle cx="5" cy="-9" r="1" fill="#ef987c" stroke="none"/><path d="M8-9h2" stroke-width=".9"/>
    <path d="M-11-21q10 4 22 .5v3q-9 4-22 0Z" fill="#9787ca"/>
  </g>
  ${boots('near', ice)}
  <g class="helmet">
    <path d="M-18-10C-13-23 9-25 18-12C25-2 22 11 14 17Q5 22-9 18C-21 14-24 1-18-10Z"/>
    <path d="M-19-5q2 17 15 19t22-3q-7 12-26 6Q-21 12-19-5" fill="${shade}" stroke="none"/>
    <path d="M-15-10Q-10-17 1-18" fill="none" stroke="#c5b9e5" stroke-width="1.6"/>
    <path d="M-4-13Q7-18 16-11C24-3 21 11 13 14Q0 18-6 9C-10 3-9-8-4-13Z" fill="#c8baf7"/>
    <path d="M-2.5-11Q8-15 15-9C21-3 19 9 12 12Q2 15-4 8Q-10-3-2.5-11Z" fill="url(#visor-indigo)" stroke-width="1.15"/>
    <g stroke="none">
      <path d="M-4 6Q7 1 17 6Q15 13 6 12Q0 12-4 6Z" fill="#b8a7ff" opacity=".68"/>
      <path d="M-1 9Q8 4 16 7Q7 16-1 9Z" fill="#8b7ad1"/>
      <path d="M11-6l.8 2.5L14-3l-2.2.8L11 0l-.8-2.2L8-3l2.2-.5Z" fill="#fff7cb"/>
      <circle cx="5" cy="1.5" r=".9"/><circle cx="15" cy="1" r=".6"/>
    </g>
    <path d="M-2-5q1-4 7-4" stroke="white" stroke-width="2.4" fill="none"/>
    <circle cx="-12" cy="3" r="6" fill="#e6e0f9"/>
    <g transform="translate(-12 3)">${badge}</g>
    <path d="M-15 10l3 2" stroke-width="1.2"/>
  </g>
  <g class="drill">
    <path d="M0-4V12" stroke-width="3.3"/><path d="M0-4V12" stroke="#c3b6e1" stroke-width="1.3"/>
    <path d="M-4 11h8v3Q4 16 0 17Q-4 16-4 14Z" fill="#b4a5df"/>
    <rect x="-3" y="-6" width="6" height="4.5" rx="1.8" fill="#f1cc9a"/>
  </g>
  <g class="parcel">
    <rect x="-8" y="-8" width="17" height="16" rx="2.3" fill="#ead7c4"/>
    <path d="M-1-8h4V0l-2-1-2 1Z" fill="#bc90ac" stroke="none"/>
    <path d="M3 4h3"/>
  </g>
  <g class="can">
    <path d="M0-1q-1-6 6-6t6 7M2 0Q-7-4-6 3Q-5 9 2 8" fill="none"/>
    <path d="M10 4L23-3l1 3-12 10Z" fill="#c6b5f1"/>
    <path d="M22-1l2-5 3 7-5-1" fill="#9c90d2"/>
    <path d="M-1-1H13V9q0 4-14 2Z" fill="#dbd2f4"/>
    <path d="M6 1q-5 6 0 6t0-6" stroke="none" fill="${violet}"/>
  </g>
  ${arm('near', ice)}
</g>
${frontHelmet}
<g class="droplets" fill="#8979ce">
  <ellipse rx="1" ry="1.7"/><ellipse rx="1" ry="1.7"/><ellipse rx=".9" ry="1.4"/><ellipse rx=".95" ry="1.3"/>
</g>`;

const cream = '#fff3df';
const caramel = '#d59671';
function paw(part, near) {
  const fill = near ? cream : '#b7a5c7';
  return `<g class="${part}-${near ? 'near' : 'far'}" fill="${fill}">
    <path class="haunch" d="M-4-1Q0-6 4-1L3 10Q0 13-3 10Z" fill="${near ? '#e5d9f6' : '#ab9bc7'}"/>
    <path class="hock" d="M-2.6-1Q0-3 2.6-1L2.3 8H-2.3Z"/>
    <path class="paw" d="M-3 2V-1Q0-4 4-2Q7-1 6 2Q1 4-3 2Z"/>
  </g>`;
}
const pup = `
<ellipse class="shadow" cy="1.4" rx="24" ry="3" fill="#745695" opacity=".18"/>
<g class="dog-facing" fill="${cream}" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.45">
  <g class="tail">
    <path d="M2 3Q-11 4-15-6T-10-16Q-8-15-8-12Q-8-5 1-4Z" fill="${caramel}"/>
    <path d="M-15-6Q-19-16-12-17Q-8-17-8-9Q-12-10-15-6Z"/>
    <path d="M-2-1Q-7-2-10-5" stroke="#f9c198" stroke-width="1.2" fill="none"/>
  </g>
  ${paw('hind', false)}${paw('front', false)}
  <g class="dog-body">
    <path d="M-17 0Q-18-10-8-10Q3-8 10-12L17-9Q21 3 12 9Q7 12-1 8Q-16 12-17 0Z" fill="${cream}"/>
    <path d="M-16 1q0-12 12-10l12-1-2 18-8-1Q-12 10-16 1Z" fill="#e6def8" stroke="none"/>
    <path d="M-4-10L-6 7M6-10L5 8" stroke="#8467c0" stroke-width="3"/>
    <g class="cargo"><path d="M-11-14H2" stroke-width="2.7"/><path d="M-10-16v4" stroke-width="2.8"/></g>
    <rect x="-11" y="-13" width="14" height="15" rx="4" fill="#c3b6ee"/>
    <path d="M-9-9H1" stroke="#f8f5ff" stroke-width="1.7"/>
    <g transform="translate(-4 -4) scale(.8)">${badge}</g>
    <path d="M10-8l-1 12 7 1" fill="none" stroke="#836bc3" stroke-width="3.4"/>
    <circle cx="13.5" cy="6.5" r="2.4" fill="${light}" stroke-width="1"/>
  </g>
  ${paw('hind', true)}${paw('front', true)}
  <g class="dog-head">
    <circle r="17.4" fill="var(--helmet-glass)" stroke="#8e80bd" stroke-width="1.65"/>
    <path d="M-14 7Q-6 17 9 12Q-5 22-14 7" stroke="none" fill="#ad9ada" opacity=".55"/>
    <path d="M1-8Q9-13 11-6L9-2Z" fill="#94627a"/>
    <path d="M-9-3Q-7-11 2-10Q9-10 10-3L14-1Q16 5 10 8Q2 12-6 8Q-11 5-9-3Z"/>
    <path d="M-8-3Q-6-11 2-9Q6-9 8-6L6-6Q3-5 5-2T-1 4Q-9 5-8-3" fill="${caramel}" stroke="none"/>
    <path d="M-2 3Q0 1 2 3" stroke="#ecaa99" stroke-width="1.7" fill="none"/>
    <g class="eye">
      <ellipse cx="5" cy="-1.6" rx="1.85" ry="2.3" fill="#352b55" stroke="none"/>
      <circle cx="5.5" cy="-2.3" r=".7" stroke="none" fill="#fff"/>
    </g>
    <path d="M3-5.4l2-.5" stroke-width="1.1"/>
    <path d="M12-1q5-.7 3 2.3Q13 4 11 1Z" fill="#443753" stroke-width="1"/>
    <path class="tongue" d="M7 5q1 6 4 3l.4-4Z" fill="#f09a99" stroke-width="1"/>
    <path d="M6 4q3 3 7-1.6" fill="none" stroke-width="1.15"/>
    <g class="ear">
      <path d="M0 0Q-5-1-8 6Q-11 14-4 15Q-1 15 0 10Q4 4 0 0Z" fill="#985f65"/>
      <path d="M-1 1Q-6 2-7 9Q-5 8-3 4Z" fill="#ca8970" stroke="none"/>
    </g>
    <path d="M-13-8Q-9-14-3-14.5M1-14.5l2 .4" stroke="#fff" stroke-width="2.2" fill="none"/>
    <path d="M15 5q-1 4-5 6" stroke="white" stroke-width="1.3" fill="none"/>
    <circle cx="-13" cy="9" r="3.1" fill="#dbd4f6" stroke-width="1.15"/>
    <circle cx="-13" cy="9" r="1.4" fill="${violet}" stroke="none"/>
  </g>
</g>
<g class="front-pup" stroke="${ink}" stroke-width="1.4">
  <circle r="17.4" fill="var(--helmet-glass)" stroke="#8e80bd"/>
  <path fill="#985f65" d="M-6-6C-16-13-17 8-11 7L-6 2M6-6C16-13 17 8 11 7L6 2"/>
  <path fill="${cream}" d="M-10 1Q-11-10 0-10T10 1Q10 10 0 10T-10 1"/>
  <path fill="${caramel}" stroke="none" d="M-9 1Q-10-9 0-9Q-2 6-9 1"/>
  <g fill="#392e51" stroke="none"><circle cx="-5" r="1.7"/><circle cx="5" r="1.7"/><ellipse cy="3" rx="2.3" ry="1.5"/></g>
  <path d="M-3 5Q0 8 3 5" fill="none"/><path d="M-12-8Q-8-14-2-14" fill="none" stroke="white" stroke-width="2"/>
</g>
<g class="soil" fill="#ac92cb"><circle r="1.25"/><circle r=".9"/><circle r="1.5"/></g>`;

const turn = 2 * Math.PI;
const degrees = 360 / turn;
const mix = (a, b, t) => a + (b - a) * t;
const round = (v) => Math.round(v * 100) / 100;
function place(node, x, y, angle = 0) {
  node.setAttribute('transform', `translate(${round(x)} ${round(y)}) rotate(${round(angle)})`);
}
function rotatePoint(x, y, angle) {
  const a = angle / degrees;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

// Two-link inverse kinematics. In the drawn rig both bones point down at rest.
// Keep the end effector at its target, even as the body rides over a slope.
export function bend(x, y, u, v, sign) {
  const d = Math.max(0.001, Math.hypot(x, y));
  const along = clamp((d * d + u * u - v * v) / (2 * d), 0, d);
  const normal = sign * Math.sqrt(Math.max(0, u * u - along * along));
  return [(x * along + y * normal) / d, (y * along - x * normal) / d];
}
function limb(group, parts, u, v, sign, orient = (angle) => angle) {
  const [first, second, end] = parts.map((name) => group.querySelector('.' + name));
  return (x, y, tx, ty, pose) => {
    const [mx, my] = bend(tx - x, ty - y, u, v, sign);
    const lowerAngle = -Math.atan2(tx - x - mx, ty - y - my) * degrees;
    place(first, x, y, -Math.atan2(mx, my) * degrees);
    place(second, x + mx, y + my, lowerAngle);
    place(end, tx, ty, orient(pose, lowerAngle));
  };
}

// Limit wrist flexion while the elbow moves into and out of a gesture.
export function wristAngle({ action, weight, dwell }, forearm) {
  const relaxed = forearm + 9;
  let target;
  if (action === 'wave') target = -163 + 18 * Math.sin(dwell * 5.5);
  else if (action === 'pet') target = -96;
  else if (action === 'grip') target = forearm + 6;
  else return relaxed;
  return forearm + clamp(mix(relaxed, target, weight) - forearm, -26, 26);
}

function makeArm(group) {
  const open = group.querySelector('.open-hand');
  const grip = group.querySelector('.grip');
  return limb(group, ['sleeve', 'forearm', 'mitten'], 11, 11, -1, (pose, forearm) => {
    const closed = pose.action === 'grip' && pose.weight >= 0.5;
    show(open, !closed);
    show(grip, closed);
    return wristAngle(pose, forearm);
  });
}

// A supporting foot travels backwards relative to the body by the distance
// travelled. During swing it returns along a raised arc. Opposing feet alternate.
export function stride(distance, length, offset, support, lift) {
  const p = (((distance / length + offset) % 1) + 1) % 1;
  const swing = clamp((p - support) / (1 - support));
  const arc = Math.sin(Math.PI * swing);
  return { x: length * (support / 2 - p + smooth(swing)), y: -lift * arc * arc, swing: arc };
}
function ground(actor, scale) {
  const y = groundY(actor.x);
  return (dx) => (groundY(actor.x + actor.direction * dx * scale) - y) / scale;
}
function nodeMap(parent, names) {
  return Object.fromEntries(names.map((key) => [key, parent.querySelector('.' + key)]));
}
function show(node, on) {
  if (node.style.display !== (on ? '' : 'none')) node.style.display = on ? '' : 'none';
}
function startPose(root, face, a, scale) {
  root.dataset.action = a.action;
  root.setAttribute('transform', `translate(${round(a.x)} ${round(groundY(a.x))}) scale(${scale})`);
  // Tuck in the profile during a change of facing, turning the head first.
  face.setAttribute('transform', `scale(${round(a.direction * (1 - 0.12 * a.turn))} 1)`);
}

function makeAstronaut(root) {
  root.innerHTML = suit;
  const n = nodeMap(root, [
    'pack',
    'torso',
    'helmet',
    'front-helmet',
    'astronaut-facing',
    'shadow',
    'can',
    'drill',
    'parcel',
    'droplets',
  ]);
  const legs = ['near', 'far'].map((side) =>
    limb(root.querySelector('.suit-leg-' + side), ['thigh', 'shin', 'boot'], 10.5, 11, 1),
  );
  const arms = ['near', 'far'].map((side) => makeArm(root.querySelector('.suit-arm-' + side)));
  const drops = [...n.droplets.children];

  return (a, time, scale) => {
    startPose(root, n['astronaut-facing'], a, scale);
    const floor = ground(a, scale);
    const { action, weight: w, travel, speed, dwell: t } = a;
    const work = ['sample', 'dig', 'build'].includes(action);
    const reach = action === 'pet' ? w : 0;
    const sit = action === 'sit' ? w : 0;
    const pour = action === 'water' ? w : 0;
    const carry = action === 'carry' || action === 'carry-walk';
    const wave = action === 'wave' ? w : 0;
    const watch = action === 'inspect' ? w : 0;
    const kneel = Math.max(work && action !== 'build' ? w : 0, reach, watch * 0.64);
    const breathe = Math.sin(time * 2.18) * 0.52 + Math.sin(time * 3.2) * 0.13;
    const step = (travel / 27) * turn;
    const hit = work ? w * smooth((0.5 - 0.5 * Math.cos(4.1 * t)) * 1.28) : 0;
    const hip = -25 + 1.1 * speed * Math.cos(step * 2 + 0.1) + 10 * kneel + 15 * sit + 1.6 * hit + 3 * pour;
    const lean =
      4 * speed + kneel * 21 - 11 * reach + hit * 6 + pour * 14 - sit * 12 - (carry ? 5 * w : 0) + a.turn * 4;
    const point = (x, y) => {
      const [dx, dy] = rotatePoint(x, y, lean);
      return [dx, hip + dy + breathe];
    };
    place(n.torso, 0, hip + breathe, lean);
    place(n.pack, ...point(-12, -18), lean - 2 * speed * Math.sin(step));
    const look =
      Math.sin(time * 1.19) * 2.2 + (action === 'look' ? w * (a.gaze ?? -16 + 10 * Math.sin(t * 0.9)) : 0);
    const head = lean * 0.48 + look + 12 * kneel + 6 * hit + 10 * pour - 7 * wave - 6 * sit;
    const [hx, hy] = point(1, -40);
    const headY = hy + 0.42 * Math.sin(time * 2.15 - 0.5);
    place(n.helmet, hx - 3 * a.turn - 4 * wave, headY, head);
    show(n.helmet, a.turn < 0.5);
    show(n['front-helmet'], a.turn >= 0.5);
    if (a.turn >= 0.5) place(n['front-helmet'], 0, headY);
    n.shadow.setAttribute('rx', round(17 + 6 * sit + 3 * kneel));

    legs.forEach((pose, i) => {
      const stridePose = stride(travel, 27, i * 0.5, 0.58, 5.4);
      const dx = i ? -3 : 2;
      const x = dx + stridePose.x * speed + (i ? -10 : 9) * kneel + (i ? 10 : 15) * sit;
      const y = floor(x) - 5 + stridePose.y * speed - (i ? 4 : 0) * kneel;
      const slope = Math.atan2(floor(x + 6) - floor(x - 6), 12) * degrees;
      pose(dx, hip, x, y, slope + speed * stridePose.swing * 12 + (i ? 27 : 0) * kneel - 10 * sit);
    });
    const [sx, sy] = point(-4 + 10 * wave + 8 * reach + 4 * Number(work) * w, -14);
    const swing = -Math.sin(step - 0.25) * speed;
    let x = sx + 6 + 10 * swing,
      y = sy + 19 - 4 * Math.abs(swing);
    let backX = 7 - 10 * swing,
      backY = hip + 3 - 3 * Math.abs(swing);
    const target = (tx, ty, b) => {
      x = mix(x, tx, b);
      y = mix(y, ty, b);
    };
    if (wave) {
      const sway = Math.sin(t * 5.5);
      target(24 + 2.5 * sway, sy - 9 + 3 * sway, wave);
    } else if (work) {
      const build = action === 'build';
      const tipX = 21 + 2 * hit;
      const angle = mix(-43, -7, hit);
      const [ox, oy] = rotatePoint(0, 17, angle);
      target(tipX - ox, (build ? -15 : floor(tipX)) - oy - 10 * (1 - hit), w);
      place(n.drill, x, y, angle);
    } else if (reach) {
      // The seated pup stands 57 units ahead, with its helmet 14 units closer.
      target(24, floor(43) - 40.5 + 1.25 * Math.sin(t * 5), reach);
    } else if (pour) {
      target(16, hip - 5, pour);
      const angle = 43 + 4 * Math.sin(t * 3);
      place(n.can, x, y, angle);
      const [spoutX, spoutY] = rotatePoint(26, -2, angle);
      drops.forEach((drop, i) => {
        const p = (t * 1.6 + i / drops.length) % 1;
        const dx = x + spoutX + 9 * p;
        place(drop, dx, mix(y + spoutY, floor(dx), p * p), -32 + 20 * p);
        drop.setAttribute('opacity', round(Math.sin(p * Math.PI) * w));
      });
    } else if (carry) {
      target(14, hip - 7, w);
      backX = mix(backX, 22, w);
      backY = mix(backY, hip - 6, w);
      place(n.parcel, x + 4, y - 2, lean * 0.55);
    } else if (sit) {
      target(-14, floor(-14) - 7.4, sit);
      backX = 11;
      backY = -8;
    } else if (watch) target(10, hip + 1, watch);
    show(n.drill, work);
    show(n.can, action === 'water');
    show(n.droplets, pour > 0.8);
    show(n.parcel, carry);
    for (const item of [n.drill, n.can, n.parcel])
      if (item.style.display !== 'none') item.setAttribute('opacity', round(w));
    const grip = { action: 'grip', weight: w };
    arms[0](sx, sy, x, y, work || carry || pour ? grip : a);
    arms[1](...point(6, -15), backX, backY, carry ? grip : { action: 'rest' });
  };
}

function makePup(root) {
  root.innerHTML = pup;
  const n = nodeMap(root, [
    'dog-facing',
    'dog-body',
    'dog-head',
    'front-pup',
    'tail',
    'ear',
    'eye',
    'tongue',
    'shadow',
    'cargo',
    'soil',
  ]);
  const soil = [...n.soil.children];
  const legs = ['hind-far', 'front-far', 'hind-near', 'front-near'].map((key, i) =>
    limb(root.querySelector('.' + key), ['haunch', 'hock', 'paw'], 8.5, 8.2, i % 2 ? -1 : 1),
  );
  return (a, time, scale) => {
    startPose(root, n['dog-facing'], a, scale);
    const floor = ground(a, scale);
    const { action, weight: w, travel, speed, dwell: t } = a;
    const run = action === 'run';
    const length = run ? 23 : 19;
    const p = (travel / length) * turn;
    const sleep = action === 'sleep' ? w : 0;
    const sit = action === 'sit' ? w : 0;
    const dig = action === 'dig' ? w : 0;
    const sniff = action === 'sniff' ? w : 0;
    const hop = action === 'hop' ? Math.sin(Math.PI * clamp((t - 0.18) / 0.68)) : 0;
    const jump = a.jump || 0;
    const bounce = speed * (run ? 2.25 : 1.05) * Math.sin(p * 2 - 0.7);
    const breath = 0.52 * mix(Math.sin(time * 3.5), Math.sin(time * 2.5), sleep);
    const lift = 7 * hop + jump;
    const y = -17 + bounce + breath + 7 * sleep + 3 * sit + 2 * sniff - lift;
    const tilt = -18 * sit + 14 * sniff + 6 * dig + 3 * speed * Math.cos(p) - 6 * hop;
    place(n['dog-body'], 0, y, tilt);
    const wag = (12 + 12 * speed + 7 * sit) * (1 - sleep);
    place(n.tail, -14 + 10 * a.turn, y + 1 - tilt * 0.21, Math.sin(time * 7.6) * wag - 68 * sleep + 6 * sniff);
    n.shadow.setAttribute('rx', round(21 + 6 * sleep - lift * 0.43));
    show(n.cargo, action === 'carry');

    legs.forEach((pose, i) => {
      const front = i % 2 === 1;
      const far = i < 2;
      const offset = (run ? [0, 0.5, 0.5, 0] : [0, 0.24, 0.5, 0.74])[i];
      const step = stride(travel, length, offset, run ? 0.47 : 0.63, run ? 5.6 : 3.8);
      const hipX = (front ? 11 : -10) + (far ? 2 : -1);
      const rake = front ? dig * Math.sin(11 * t + (far ? 0 : Math.PI)) : 0;
      const x =
        hipX +
        step.x * speed +
        5 * rake +
        (front ? 2 : -3) * sniff +
        (front ? 5 : 7) * sit +
        (front ? 8 : 6) * sleep +
        (front ? 2 : -2) * hop;
      const py = floor(x) - 2.6 + step.y * speed - 3.5 * Math.max(0, rake) - lift;
      pose(hipX, y + (tilt * hipX) / 58 + 1, x, py, step.swing * speed * 14 - 17 * rake);
    });

    const curious = action === 'sit' ? Math.sin(1.9 * t) * 4 * w : 0;
    const hx = (17 + 3 * sniff - 3 * sit - 6 * sleep + 1.4 * speed * Math.sin(p - 0.6)) * (1 - a.turn);
    const hy = Math.min(
      floor(hx) - 17.6 - lift,
      y - 15 + 10 * sniff + 4 * dig + 8 * sleep - 3 * sit + 0.65 * Math.sin(time * 4.1),
    );
    const angle =
      -11 * sit +
      28 * sniff +
      19 * dig +
      12 * sleep +
      3 * speed * Math.cos(2 * p - 0.8) +
      curious +
      (1 - sleep) * 3 * Math.sin(time * 2.6);
    place(n['dog-head'], hx, hy, angle);
    show(n['dog-head'], a.turn < 0.5);
    show(n['front-pup'], a.turn >= 0.5);
    if (a.turn >= 0.5) place(n['front-pup'], hx * a.direction, hy);
    place(
      n.ear,
      -4,
      -8,
      speed * (12 + 10 * Math.cos(2 * p - 1)) + 7 * hop + (1 - sleep) * 3 * Math.sin(time * 3.3),
    );
    const blink = Math.max(sleep, smooth((Math.cos(time * 1.69 + Math.sin(time * 0.85)) - 0.976) / 0.024));
    n.eye.setAttribute('transform', `translate(0 -1.6) scale(1 ${round(1 - 0.91 * blink)}) translate(0 1.6)`);
    show(n.tongue, run || (sit > 0.6 && Math.sin(t * 1.2) > 0.25));
    show(n.soil, dig > 0);
    if (dig)
      soil.forEach((grain, i) => {
        const f = (t * 2.1 + i * 0.33) % 1;
        const x = 12 - (20 + 5 * i) * f;
        place(grain, x * a.direction, floor(x) - Math.sin(f * Math.PI) * (5 + i));
        grain.setAttribute('opacity', round(dig * Math.sin(Math.PI * f)));
      });
  };
}

export function createCrew(astronaut, dog) {
  const paintHuman = makeAstronaut(astronaut);
  const paintDog = makePup(dog);
  return (human, pup, time, scale) => {
    paintHuman(human, time, scale);
    if (pup) paintDog(pup, time, scale);
  };
}
