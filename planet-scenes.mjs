import { chapters, astronautRoutine, smooth, clamp } from './planet-time.mjs';
import { actorStops, compileActorTimeline, createActor, travelLeg, moveActor } from './planet-motion.mjs?v=crew-1';

// A shared beat starts once both actors can reach their marks. Travelling the
// same fraction of the way preserves clearance, even on a very small planet.
function passage(from, to, scale) {
  const dx = to.x - from.x,
    dp = to.paw - from.paw;
  const run = Math.abs(dp) > 55 * scale;
  const rate = Math.max(Math.abs(dx) / 22, Math.abs(dp) / (run ? 43 : 30)) / scale;
  const ramp = Math.max(Math.abs(dx) / 40, Math.abs(dp) / 65) / scale;
  const move = rate ? travelLeg(0, { x: 1, wait: 0 }, 1 / rate, 1 / ramp) : null;
  const duration = move?.duration || 0;
  return {
    duration: duration + to.wait,
    at(elapsed) {
      const leg = elapsed < duration ? move.at(elapsed) : null;
      const k = leg?.x ?? 1;
      function actor(start, delta, action, travel, direction) {
        const moving = leg && delta !== 0;
        const facing = moving ? Math.sign(delta) : direction;
        const dwell = delta === 0 ? elapsed : Math.max(0, elapsed - duration);
        const remaining = duration + to.wait - elapsed;
        return {
          x: start + delta * k,
          direction: facing,
          velocity: delta * (leg?.velocity || 0),
          action: moving ? travel : action,
          dwell,
          remaining,
          arrived: !moving,
        };
      }
      const human = actor(from.x, dx, to.action, to.travel, to.face);
      const dog = actor(from.paw, dp, to.dog, to.fetch ? 'carry' : run ? 'run' : 'walk', to.look);
      if (human.action === 'look' && (dog.action === 'dig' || dog.action === 'sniff')) {
        human.gaze = 17 + 3 * Math.sin(human.dwell * 2);
      }
      return { human, dog };
    },
  };
}

function schedule(start, marks, scale) {
  let from = start;
  const legs = marks.map((mark) => {
    const segment = passage(from, mark, scale);
    from = mark;
    return segment;
  });
  const duration = legs.reduce((s, leg) => s + leg.duration, 0);
  return {
    duration,
    at(time) {
      for (const leg of legs) {
        if (time < leg.duration) return leg.at(time);
        time -= leg.duration;
      }
      return legs.at(-1).at(legs.at(-1).duration);
    },
  };
}
function pairChapter(entry, marks, scale) {
  const intro = schedule(entry, marks, scale);
  const loop = schedule(marks.at(-1), marks, scale);
  return {
    at(time) {
      return time < intro.duration ? intro.at(time) : loop.at((time - intro.duration) % loop.duration);
    },
  };
}

function pose(actor, scale, topSpeed) {
  const { x, action, velocity, dwell, remaining, direction } = actor;
  const settle = action === 'sleep' ? 1.4 : action === 'sit' ? 0.95 : 0.52;
  const speed = clamp(Math.abs(velocity) / (scale * topSpeed * 0.25));
  const weight = actor.arrived
    ? smooth(dwell / settle) * smooth(remaining / 0.5)
    : action === 'carry-walk'
      ? speed
      : 0;
  return { ...actor, speed, weight, turn: actor.turn || 0, travel: (x * direction) / scale };
}

export function createScenes(stations, scale) {
  const s = actorStops(stations, scale);
  const bed = Math.min(s.garden, stations.rocket - 152 * scale);
  const camp = Math.min(s.camp, bed - 46 * scale);
  const tap = Math.min(s.irrigation, bed - 28 * scale);
  const left = Math.min(s.bench, bed - 54 * scale);
  const route = (phase) =>
    astronautRoutine(phase).map(({ station, action }) => ({
      x: station === 'camp' ? camp : s[station],
      action,
      wait: action === 'rest' ? 14 : 9,
      travel: action === 'carry' ? 'carry-walk' : 'walk',
    }));
  const solo = compileActorTimeline(
    chapters
      .filter(([hour]) => hour < 12)
      .map(([hour, , phase]) => ({
        start: hour * 3600,
        phase,
      })),
    route,
    createActor(camp),
    () => 22 * scale,
    40 * scale,
  );
  const mark = (x, action, paw, dog, wait, options = {}) => ({
    x,
    action,
    paw,
    dog,
    wait,
    face: 1,
    look: -1,
    travel: 'walk',
    ...options,
  });
  const garden = (action, dog, wait, gap = 82) => mark(bed, action, bed + gap * scale, dog, wait);
  const together = (action, dog, wait) => mark(camp, action, camp + 64 * scale, dog, wait);
  const welcome = mark(s.welcome, 'pet', s.welcome + 57 * scale, 'sit', 4);
  const entry = { ...welcome, paw: stations.rocket - 4 * scale };
  const landing = passage(entry, welcome, scale);
  const rest = together('sit', 'sleep', 86400);
  const programmes = [
    [
      43220,
      [
        mark(left, 'build', left + 80 * scale, 'sit', 6, { face: -1 }),
        mark(s.supplies, 'carry', camp + 66 * scale, 'sniff', 4, { face: -1 }),
        { ...garden('dig', 'sniff', 7), travel: 'carry-walk', fetch: true },
        together('inspect', 'sit', 5),
      ],
    ],
    [
      54000,
      [
        garden('look', 'dig', 5, 60),
        garden('sample', 'sit', 5),
        mark(tap, 'carry', bed + 60 * scale, 'sniff', 4, { face: -1 }),
        garden('water', 'sit', 7, 91),
        together('rest', 'sniff', 4),
      ],
    ],
    [
      64800,
      [
        mark(camp, 'look', bed + 38 * scale, 'sniff', 3),
        garden('inspect', 'hop', 4, 69),
        garden('water', 'sit', 6, 92),
        mark(left, 'inspect', left + 71 * scale, 'sit', 5, { face: -1 }),
        together('rest', 'sniff', 5),
      ],
    ],
    [
      75600,
      [
        garden('inspect', 'sniff', 6),
        together('rest', 'sit', 6),
        mark(tap, 'carry', bed + 57 * scale, 'sniff', 4, { face: -1 }),
        garden('water', 'sit', 7, 91),
      ],
    ],
    [85800, [together('look', 'sit', 3), rest]],
  ];
  const pairs = [];
  let last = welcome;
  for (const [start, marks] of programmes) {
    const previous = pairs.at(-1);
    if (previous) {
      const { human, dog } = previous.scene.at(start - previous.start);
      last = { x: human.x, paw: dog.x };
    }
    pairs.push({ start, scene: pairChapter(last, marks, scale) });
  }

  function sample(seconds) {
    let human, dog;
    if (seconds < 43200) {
      human = solo.at(seconds);
      if (human.arrived) {
        if (human.phase === 'wait' || human.action === 'dig' || human.action === 'sample') human.direction = 1;
        else if (human.action === 'build') human.direction = -1;
      }
    } else if (seconds < 43220) {
      const sinceExit = seconds - 43214;
      const greet = seconds >= 43216;
      human = {
        x: s.welcome,
        action: greet ? 'pet' : 'wave',
        direction: 1,
        velocity: 0,
        arrived: true,
        dwell: seconds - (greet ? 43216 : 43200),
        remaining: (greet ? 43220 : 43216) - seconds,
      };
      if (sinceExit >= 0) {
        dog = landing.at(sinceExit).dog;
        dog.jump = 9 * Math.sin(Math.PI * clamp(sinceExit / 0.95));
      }
    } else {
      const chapter = pairs.findLast((p) => seconds >= p.start);
      ({ human, dog } = chapter.scene.at(seconds - chapter.start));
    }
    return { human, dog };
  }

  // Look ahead as well as behind so a reload during a turn gives the same
  // pose. The half-turned pose straddles the instant direction changes.
  function at(seconds) {
    const { human, dog } = sample(seconds);
    const before = sample(Math.max(0, seconds - 0.24));
    const after = sample(Math.min(86399.999, seconds + 0.24));
    function turn(actor, key, limit) {
      const left = before[key]?.direction ?? actor.direction;
      const right = after[key]?.direction ?? actor.direction;
      if (left !== right) {
        let low = -0.24,
          high = 0.24;
        for (let i = 0; i < 5; i++) {
          const mid = (low + high) / 2;
          if (sample(Math.max(0, seconds + mid))[key]?.direction === left) low = mid;
          else high = mid;
        }
        actor.turn = 1 - smooth(Math.abs((low + high) / 0.48));
      }
      return pose(actor, scale, limit);
    }
    return { human: turn(human, 'human', 22), dog: dog ? turn(dog, 'dog', 43) : null };
  }

  // In the accelerated overview only the scenery fast-forwards. Actors ease
  // towards a representative destination at their regular walking speeds.
  // Limit the preview's walking distance on ultrawide monitors. At full
  // scale a single trip from camp to the rocket can exceed the entire tour.
  const start = Math.max(camp, s.welcome - 340 * scale);
  const previewBed = Math.max(bed, s.welcome - 128 * scale);
  const previewCamp = Math.max(camp, previewBed - 90 * scale);
  let walker, friend;
  function overview(phase, seconds, dt, reset) {
    if (reset || !walker) {
      walker = createActor(start);
      friend = null;
    }
    const greeting = seconds >= 43214 && seconds < 48900;
    const goal = {
      explore: start + (s.welcome - start) * 0.24,
      survey: start + (s.welcome - start) * 0.5,
      build: start + (s.welcome - start) * 0.75,
      prepare: s.welcome,
      wait: s.welcome,
      arrival: s.welcome,
      together: greeting ? s.welcome : previewBed,
      plant: previewBed,
      sprout: previewBed,
      bloom: previewCamp,
      rest: previewCamp,
    }[phase];
    function follow(actor, x, action, face, limit, accel) {
      moveActor(actor, x, dt, limit * scale, accel * scale);
      actor.arrived = Math.abs(actor.x - x) < 0.1 && Math.abs(actor.velocity) < 0.1;
      if (actor.action !== action) actor.dwell = 0;
      actor.action = action;
      actor.dwell = actor.arrived ? actor.dwell + dt : 0;
      const job = actor.arrived ? action : limit === 43 ? 'run' : 'walk';
      return pose(
        { ...actor, remaining: Infinity, action: job, direction: actor.arrived ? face : actor.direction },
        scale,
        limit,
      );
    }
    const action = {
      explore: 'sample',
      survey: 'carry',
      build: 'build',
      plant: 'dig',
      sprout: 'water',
      bloom: 'sit',
      rest: 'sit',
    };
    const greetAction = seconds < 43220 ? 'wave' : 'pet';
    const human = follow(
      walker,
      goal,
      greeting || phase === 'arrival' ? greetAction : action[phase] || 'look',
      1,
      22,
      40,
    );
    let dog = null;
    if (seconds >= 43214) {
      if (!friend) friend = createActor(entry.paw);
      const sleep = phase === 'rest' || phase === 'bloom';
      const target = greeting ? welcome.paw : Math.max(goal + (sleep ? 64 : 85) * scale, walker.x + 61 * scale);
      dog = follow(friend, target, sleep ? 'sleep' : phase === 'plant' ? 'dig' : 'sit', -1, 43, 65);
    }
    return { human, dog };
  }
  return { at, overview };
}
