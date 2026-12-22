import { DAY, clamp, smooth, beijingSeconds, worldAt, tourTime, groundY } from './planet-time.mjs';
import { plantLayout, campLayout } from './planet-layout.mjs?v=planet-surface-1';
import { createCrew } from './planet-crew.mjs?v=planet-gloves-1';
import { createScenes } from './planet-scenes.mjs';

const landscape = document.querySelector('.alien-landscape');
const scene = document.querySelector('.planet-scene');
const world = document.querySelector('.daily-world');
const astronaut = document.querySelector('.astronaut-walker');
const dog = document.querySelector('.space-dog');
const drawCrew = createCrew(astronaut, dog);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const preview = document.querySelector('.planet-preview');
const slider = document.querySelector('#planet-time');
const clock = document.querySelector('.planet-clock');
const chapter = document.querySelector('.planet-chapter');
const tourButton = document.querySelector('.planet-tour');
const params = new URLSearchParams(location.search);
preview.hidden = params.get('planetPreview') !== '1';
let mode = 'live', selectedTime = 0, clockStart = performance.now(), visible = false;
let frame = 0, lastFrame = 0, lastWorldKey = '', lastPhase = '', resetActor = true;
let scale = 1, left = 230, right = 920;
let stations = campLayout(left, right, scale);
let scenes;
let stillTime = null, stillPhase = '';

// All artwork shares the existing moon/planet palette and rounded, fine outlines.
world.innerHTML = `
  <g class="outpost" stroke-linecap="round" stroke-linejoin="round">
    <g data-prop="supplies" class="planet-prop">
      <g data-step="0">
        <rect x="-17" y="-17" width="22" height="17" rx="3"/>
        <path class="inset" d="M-16-10H4V-3Q4-1 2-1H-14Q-16-1-16-3Z"/>
        <path d="M-17-11H5"/><rect x="-9" y="-13" width="6" height="4" rx="1" class="lilac"/>
      </g>
      <g data-step=".55" data-from="6 0 0">
        <rect x="0" y="-12" width="17" height="12" rx="2.5" class="lilac"/>
        <path d="M7-11h3v5l-1.5-1L7-6Z" class="inset"/>
      </g>
    </g>
    <g data-prop="solar" class="planet-prop">
      <g data-step="0"><path d="M-14 0l3-4h22l3 4Z" class="lilac"/></g>
      <g data-step=".16" data-from="10 10 90" data-pivot="0 -12"><rect x="-2.5" y="-21" width="5" height="17" rx="1"/></g>
      <g data-step=".33" data-from="22 9 0"><path d="M-12-20L0-11 12-20" fill="none"/><circle cy="-12" r="2.6" class="lilac"/></g>
      <g data-step=".49" data-from="41 13 -6">
        <rect transform="skewX(22)" x="-17" y="-38" width="55" height="23" rx="3"/>
      </g>
      <g data-step=".64"><path class="panel" d="M-28-35h15l7 17h-15Z"/></g>
      <g data-step=".79"><path class="panel" d="M-11-35H4l7 17H-4Z"/></g>
      <g data-step=".94">
        <path class="panel" d="M6-35h15l7 17H13Z"/>
        <path d="M-24-26.5h48" class="glint"/>
      </g>
    </g>
    <g data-prop="antenna" class="planet-prop">
      <g data-step="0"><path d="M-10 0l3-5H7l3 5Z" class="lilac"/></g>
      <g data-step=".24" data-from="7 12 90" data-pivot="0 -16"><path d="M-3-5l1-22h4L3-5Z"/><circle cy="-26" r="3.5" class="lilac"/></g>
      <g data-step=".5" data-from="-12 21 -18">
        <path d="M-16-42C-19-28-4-18 10-26Z"/>
        <path d="M-15-40Q-8-27 8-26Q-12-19-15-40" class="inset"/>
      </g>
      <g data-step=".73" data-from="-8 32 15"><path d="M-5-31l8-12"/><circle cx="3" cy="-43" r="3" class="panel"/></g>
      <g data-step=".94"><circle class="signal-dot" cx="3" cy="-43" r="1.8"/></g>
    </g>
    <g data-prop="bench" class="planet-prop">
      <g data-step="0"><path d="M-21 0v-20h5V0Z"/></g>
      <g data-step=".18" data-from="-5 10 90" data-pivot="19 -10"><path d="M16 0v-20h5V0Z"/></g>
      <g data-step=".36" data-from="0 12 0"><path d="M-16-17h32v5h-32Z" class="lilac"/></g>
      <g data-step=".54" data-from="0 17 0"><rect x="-23" y="-23" width="46" height="6" rx="2"/></g>
      <g data-step=".72" data-from="4 22 -10">
        <rect x="-15" y="-38" width="20" height="15" rx="3"/>
        <rect class="panel" x="-12" y="-35" width="14" height="9" rx="1.4"/>
        <path class="glint" d="M-9-30h2l2-2 2 2h2"/>
      </g>
      <g data-step=".92" data-from="-9 22 0"><path d="M10-30h8v4q0 3-4 3t-4-3Zm8 1q5 1 0 4" class="lilac"/></g>
    </g>
    <g data-prop="bed" class="garden-bed">
      <g data-step="0"><path d="M-45 9Q-43 0 0 0"/></g>
      <g data-step=".25"><path d="M0 0Q43 0 45 9"/></g>
      <g data-step=".5"><path d="M45 9C45 22-45 22-45 9"/></g>
      <g data-step=".73"><path d="M-36 9Q-27 4-8 4M9 4Q29 4 35 9"/></g>
      <g data-step=".92"><path d="M-24 12q20 4 48 0"/></g>
    </g>
    <g data-prop="irrigation" class="planet-prop">
      <g data-step="0"><rect class="lilac" x="-10" y="-4" width="20" height="4" rx="2"/></g>
      <g data-step=".22" data-from="24 5 -90" data-pivot="0 -14"><rect x="-9" y="-29" width="18" height="25" rx="6"/></g>
      <g data-step=".45">
        <rect class="lilac" x="-5" y="-32" width="10" height="3" rx="1"/>
        <path d="M-8-12Q0-9 8-12v3Q8-5 4-5h-8q-4 0-4-4Z" class="inset"/>
      </g>
      <g data-step=".68" data-from="-7 0 0"><path d="M9-11h4q5 0 5 5t5 5h6" fill="none" stroke-width="2.5"/></g>
      <g data-step=".91"><path class="panel" d="M0-24C-13-9 13-9 0-24Z"/></g>
    </g>
    <g class="landing-beacon">
      <path class="lilac" d="M-24-2H24L26 4L-24 0Z"/>
      <path d="M-23-2v-4m46 4v-4"/><circle class="signal-dot" cx="-23" cy="-6" r="1.5"/><circle class="signal-dot" cx="23" cy="-6" r="1.5"/>
    </g>
  </g>
  <g class="planet-garden"></g>
  <use class="first-sprout" href="#planet-shoot"/>
  <g class="rocket-dust" fill="var(--planet-rock)">
    <ellipse cx="-15" rx="16" ry="3"/><ellipse cx="12" cy="1" rx="17" ry="3"/>
  </g>
  <g class="rocket-position">
    <g class="little-rocket" stroke-linejoin="round" stroke-linecap="round">
      <g class="rocket-flame" stroke="none">
        <path d="M-7-6Q-9 4 0 16Q9 4 7-6Z" fill="var(--lilac)"/>
        <path d="M-4-6Q-5 2 0 8Q5 2 4-6Z" fill="var(--pollen)"/>
      </g>
      <path class="rocket-fin" d="M-10-29Q-25-23-22-2L-9-12M10-29Q25-23 22-2L9-12"/>
      <path d="M-8-13L-10-6Q0-4 10-6L8-13Z" class="lilac"/>
      <path d="M-11-11C-18-41-12-63-2-74Q0-76 2-74C12-63 18-41 11-11Q0-8-11-11Z"/>
      <path d="M4-65Q16-39 4-11L10-12Q19-47 4-65Z" class="inset"/>
      <path d="M-10-58Q-8-66-2-74Q0-76 2-74Q8-66 10-58Q0-61-10-58Z" class="rocket-fin"/>
      <path d="M-12-34Q0-31 12-34" fill="none" stroke-width="1.2"/>
      <circle cy="-46" r="9.2" class="lilac"/>
      <circle cy="-46" r="7" fill="url(#visor-indigo)" stroke-width="1.1"/>
      <g class="rocket-passenger" fill="#fff3df" stroke="none">
        <path d="M-4-45q-1-5 4-5t4 6q0 3-4 3t-4-4Z"/>
        <path d="M-3-48q-4-2-2 4t2-4M3-48q4-2 2 4t-2-4" fill="#c38d76"/>
        <circle cy="-44" r="1.1" fill="#514470"/>
      </g>
      <path d="M-4-48q.6-2 3-2.5" class="glint"/>
      <path class="rocket-door" d="M-6-13v-10a6 6 0 0 1 12 0v10Z"/>
      <path d="M-11-12q11 2 22 0" fill="none" stroke-width="2.5"/>
      <path class="rocket-ramp" d="M-6-13H6L-9-1h-14Z"/>
      <g class="hatch-pup" stroke="#574879" stroke-width="1">
        <circle r="8.5" fill="#e7dff8"/>
        <path d="M-6 0Q-5-6 1-5Q7-4 5 2Q3 6-3 4Q-7 3-6 0" fill="#fff3df"/>
        <path d="M2-4Q7-5 6 2Q1 4 2-4" fill="#a86b63"/>
        <circle cx="-2" cy="-1" r="1" fill="#514470"/><ellipse cx="-5" cy="1" rx="1.25" ry=".8" fill="#514470"/>
        <path d="M-6-4Q-4-7 0-7" stroke="white" stroke-linecap="round" fill="none"/>
      </g>
    </g>
  </g>`;

const propNodes = [...world.querySelectorAll('[data-prop]')].map(node => ({
  node, parts: [...node.querySelectorAll('[data-step]')],
}));
const garden = world.querySelector('.planet-garden');
const sprout = world.querySelector('.first-sprout');
let plants = [];
function arrangePlants(plantCount) {
  plants = plantLayout(left, right, scale, plantCount).map(plant => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    const shape = plant.flower ? 'blossom' : plant.size < .9 ? 'tuft' : 'shoot';
    node.setAttribute('href', `#planet-${shape}`);
    node.classList.add(plant.flower ? 'planet-flower' : 'planet-grass');
    return { ...plant, node };
  });
  garden.replaceChildren(...plants.map(plant => plant.node));
}
const rocket = world.querySelector('.rocket-position');
const rocketBody = world.querySelector('.little-rocket');
const hatchPup = world.querySelector('.hatch-pup');
const dust = world.querySelector('.rocket-dust');
const beacon = world.querySelector('.landing-beacon');
function measure() {
  const rect = scene.getBoundingClientRect();
  const bounds = landscape.getBoundingClientRect();
  // Use the target rail width (zero for the top navigation), not each frame
  // of the sidebar transition. Narrow screens crop the SVG on both sides.
  const rail = parseFloat(getComputedStyle(document.body).getPropertyValue('--sidebar-width'));
  const nextLeft = clamp((rail + 24 - rect.left) / rect.width * 1000, 40, 700);
  const nextRight = clamp((bounds.right - 24 - rect.left) / rect.width * 1000, nextLeft + 100, 960);
  const nextScale = Math.min(1, 900 / rect.width);
  if (landscape.dataset.ready && nextLeft === left && nextRight === right && nextScale === scale) return;

  left = nextLeft;
  right = nextRight;
  scale = nextScale;
  stations = campLayout(left, right, scale);
  scenes = createScenes(stations, scale);
  resetActor = true;
  arrangePlants(Math.round(clamp((right - left) * rect.width / 1000 / 21, 15, 58)));
  lastWorldKey = '';
  paint(performance.now(), 0);
  landscape.dataset.ready = 'true';
}
const layoutObserver = new ResizeObserver(measure);
layoutObserver.observe(landscape);
layoutObserver.observe(document.querySelector('.sidebar'));

function currentTime(now) {
  if (mode === 'live') return beijingSeconds();
  if (mode === 'tour') return tourTime((now - clockStart) / 1000);
  return (selectedTime + (now - clockStart) / 1000) % DAY;
}
function clockText(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds) % 60].map(n => String(n).padStart(2, '0')).join(':');
}
function renderWorld(state) {
  world.style.opacity = state.reset;
  for (const { node, parts } of propNodes) {
    const name = node.dataset.prop;
    const x = stations[name];
    node.setAttribute('transform', `translate(${x} ${groundY(x) + (name === 'bed' ? 5 * scale : 0)}) scale(${scale})`);
    const progress = state[name];
    node.style.visibility = progress > 0 ? 'visible' : 'hidden';
    parts.forEach((part, index) => {
      const step = Number(part.dataset.step);
      const installed = progress >= step;
      // Stage loose parts on the ground. Painted details appear only when installed.
      const delivered = installed || (part.hasAttribute('data-from') && progress >= Number(parts[index - 1].dataset.step));
      part.style.visibility = progress > 0 && delivered ? 'visible' : 'hidden';
      const [dx, dy, angle] = (part.dataset.from || '0 0 0').split(' ').map(Number);
      part.style.transformOrigin = (part.dataset.pivot || '0 0').split(' ').map(n => `${n}px`).join(' ');
      part.style.transition = resetActor || reduced.matches ? 'none' : 'transform .8s cubic-bezier(.22,.61,.36,1)';
      part.style.transform = installed ? 'translate(0px, 0px) rotate(0deg)' : `translate(${dx}px, ${dy}px) rotate(${angle}deg)`;
      part.dataset.assembly = installed ? 'installed' : delivered ? 'staged' : 'waiting';
    });
  }
  for (const plant of plants) {
    const growth = smooth((state.growth - plant.birth) / .23);
    plant.node.style.opacity = growth;
    const size = scale * plant.size * (.2 + growth * .8);
    plant.node.setAttribute('transform', `translate(${plant.x} ${plant.y}) scale(${plant.flip ? -size : size} ${size})`);
  }
  const growth = smooth((state.seconds - 64800) / 9);
  sprout.setAttribute('transform', `translate(${stations.bed} ${groundY(stations.bed) + 14 * scale}) scale(${scale * growth})`);
  const rx = stations.rocket, ry = groundY(rx);
  beacon.setAttribute('transform', `translate(${rx} ${ry}) scale(${scale})`);
  beacon.style.opacity = state.seconds >= 41400 ? .65 : 0;
  rocket.style.opacity = state.landing < 0 ? 0 : 1;
  const landing = reduced.matches && state.landing >= 0 ? 1 : state.landing;
  const descent = 1 - smooth(landing / .6);
  rocket.setAttribute('transform', `translate(${rx} ${ry - descent * 165}) scale(${scale})`);
  rocketBody.classList.toggle('landed', landing >= .6);
  rocketBody.classList.toggle('door-open', landing >= .625);
  const peek = smooth((landing - .625) / .045) * (1 - smooth((landing - .7) / .02));
  hatchPup.setAttribute('transform', `translate(${-6 * peek} -22) scale(${peek})`);
  dust.setAttribute('transform', `translate(${rx} ${ry + 1}) scale(${scale * (1 + clamp((landing - .45) * 5))})`);
  dust.style.opacity = landing > .4 && landing < .85 ? Math.sin((landing - .4) / .45 * Math.PI) * .28 : 0;
  const descriptionKey = `${state.phase}:${state.dog}`;
  if (descriptionKey !== lastPhase) {
    document.querySelector('#planet-description').textContent = `${state.title}. A small astronaut ${state.dog ? 'and a helmeted dog tend' : 'tends'} a violet planet. The landscape follows a daily cycle in Beijing time.`;
    lastPhase = descriptionKey;
  }
  if (!preview.hidden) {
    clock.textContent = `${clockText(state.seconds)} · Beijing${mode === 'live' ? ' · live' : ' · preview'}`;
    chapter.textContent = state.title;
    slider.value = Math.floor(state.seconds);
  }
  landscape.dataset.phase = state.phase;
}
function renderActors(state, dt, now) {
  let seconds = state.seconds;
  if (reduced.matches) {
    const phase = `${state.phase}:${state.dog}`;
    if (stillTime === null || resetActor || stillPhase !== phase) {
      stillTime = state.phase === 'arrival' && state.dog ? 43218 : seconds;
      stillPhase = phase;
    }
    seconds = stillTime;
  }
  const tour = mode === 'tour' && !reduced.matches;
  const { human, dog: companion } = tour
    ? scenes.overview(state.phase, seconds, dt, resetActor)
    : scenes.at(seconds);
  dog.style.opacity = companion ? state.reset * smooth((seconds - 43214) / .55) : 0;
  drawCrew(human, companion, tour ? (now - clockStart) / 1000 : seconds, scale);
  resetActor = false;
}
function paint(now, dt) {
  const state = worldAt(currentTime(now));
  const fine = state.phase === 'arrival' || state.seconds > DAY - 2 || (state.seconds >= 64800 && state.seconds < 64810);
  const worldKey = `${fine}:${Math.floor(state.seconds * (fine ? 30 : 2))}:${scale}`;
  if (worldKey !== lastWorldKey) { renderWorld(state); lastWorldKey = worldKey; }
  renderActors(state, dt, now);
  if (mode === 'tour' && now - clockStart >= 60000) {
    mode = 'preview'; selectedTime = 0; clockStart = now;
    tourButton.textContent = 'Watch a day · 60s';
  }
}
function tick(now) {
  frame = 0;
  if (!visible || document.hidden) return;
  if (now - lastFrame >= 1000 / 30 - .5) {
    paint(now, Math.min((now - lastFrame) / 1000, .1));
    lastFrame = now;
  }
  if (!reduced.matches) frame = requestAnimationFrame(tick);
}
function syncVisibility() {
  const active = visible && !document.hidden;
  landscape.dataset.visible = String(active);
  cancelAnimationFrame(frame); frame = 0;
  if (active) {
    lastWorldKey = ''; lastFrame = performance.now();
    paint(lastFrame, 0);
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }
}
new IntersectionObserver(entries => { visible = entries[0].isIntersecting; syncVisibility(); }).observe(landscape);
document.addEventListener('visibilitychange', syncVisibility);
reduced.addEventListener('change', syncVisibility);
// A reduced-motion visit updates its still illustration without a frame loop.
setInterval(() => { if (visible && !document.hidden && reduced.matches) paint(performance.now(), 0); }, 1000);

function chooseTime(time, nextMode = 'preview') {
  selectedTime = clamp(time, 0, DAY - 1); mode = nextMode;
  clockStart = performance.now(); resetActor = true; lastWorldKey = '';
  tourButton.textContent = nextMode === 'tour' ? 'Stop preview' : 'Watch a day · 60s';
  paint(clockStart, 0);
}
slider.addEventListener('input', () => chooseTime(Number(slider.value)));
preview.querySelectorAll('[data-time]').forEach(button => button.addEventListener('click', () => chooseTime(Number(button.dataset.time))));
tourButton.addEventListener('click', () => mode === 'tour' ? chooseTime(currentTime(performance.now())) : chooseTime(0, 'tour'));
preview.querySelector('.planet-live').addEventListener('click', () => chooseTime(0, 'live'));
measure();
if (!preview.hidden && params.has('time')) {
  const time = Number(params.get('time'));
  if (Number.isFinite(time)) chooseTime(time * 3600);
}
