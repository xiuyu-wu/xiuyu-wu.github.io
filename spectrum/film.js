// Inline the two shaders so this preview also works when opened directly
// from disk. No renderer or font assets are fetched from a third party.
const vertexSource = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
}`;

const fragmentSource = /* glsl */ `#version 300 es
precision highp float;

uniform vec2 resolution, origin;
uniform float phase, angle, night, mode, narrow, density, focus, typeEnd;
out vec4 frag;
const float tau = 6.2831853;

float spot(float t, float center, float width) {
    float s = (t - center) / width;
    return exp(-s*s);
}

float span(float t, float start, float end, float width) {
    return smoothstep(start-width,start+width,t) * (1.-smoothstep(end-width,end+width,t));
}

// A continuous band of ink, from the cool edge through a near-black centre
// to the warm edge. The clear ends let the surface below show through.
vec3 spectrum(float b, vec3 surface) {
    vec3 c = mix(surface, vec3(.27,.88,1.), smoothstep(-1.40,-.73,b));
    c = mix(c, vec3(.05,.14,.98), smoothstep(-.91,-.46,b));
    c = mix(c, vec3(.105,.018,.54), smoothstep(-.56,-.23,b));
    c = mix(c, vec3(.026,.027,.043), smoothstep(-.34,-.055,b));
    c = mix(c, vec3(.31,.008,.095), smoothstep(.19,.34,b));
    c = mix(c, vec3(.99,.10,.024), smoothstep(.27,.52,b));
    c = mix(c, vec3(1.,.69,.018), smoothstep(.51,.8,b));
    c = mix(c, vec3(1.,.95,.26), smoothstep(.658,.93,b));
    return mix(c, surface, smoothstep(.9,1.25,b));
}

// All three views use the same continuous image. Coordinates are relative
// to the fold in the spectrum. One unit is a half-width or half-height.
uniform float seconds, pixelRatio, develop, synthesis, separation, tracking, probe, pointerX;

vec2 seed(vec2 p) {
    vec3 v = fract(p.xyx * vec3(.1031,.1030,.0973));
    v += dot(v,v.yzx+33.33);
    return fract((v.xx+v.yz)*v.zy);
}

float dotScreen(vec2 grid, float r, float edge) {
    float d = length(fract(grid)-.5);
    return 1.-smoothstep(r-edge, r+edge, d);
}

// The node is both the narrowest part of the band and the detail we sample.
vec2 node(float tilt) {
    float x = -.074*tilt;
    return vec2(x, .034+.046*tilt-.68*x-.188*sin(-.41));
}

// The centreline and its width are shared by the grain and the finished print.
vec2 band(vec2 xy) {
    float axis = xy.y+.68*xy.x+.188*(sin(3.04*xy.x-.41)-sin(-.41));
    float width = .082+.37*length(vec2(xy.x,.11));
    axis += .119*synthesis*sin(4.52*xy.x);
    return vec2(axis,width*(1.+.30*synthesis));
}

vec3 plate(vec2 p, vec2 unit, vec3 paper, float scale, float tilt, float incidence) {
    vec2 px = p*unit;
    float ridge = fract((px.x-.09*px.y)/(11.*scale)+tilt*.1)-.5;
    float slope = ridge * inversesqrt(1.-3.77*ridge*ridge);
    float glass = .88*spot(p.x,-.08,.61)*spot(p.y,.08,1.1);
    glass = mix(glass,.98,incidence*.62);
    vec2 ray = p + glass*vec2(.022*slope,.005*sin(tau*ridge));
    vec2 offset = ray-node(tilt);
    vec2 film = band(offset);
    float axis = film.x, width = film.y;
    float b = axis/width;

    // On one side, halftone islands. On the other, curved ink lines.
    vec2 q = vec2(offset.x,ray.y+.68*ray.x-.046*tilt);
    float l = length((q+vec2(.055,-.03))*vec2(1.,.56));
    float z = l+.22*ray.x-.06*ray.y;
    float h = z*unit.x/(12.8*scale);
    float r = .196+.142*cos(11.4*l+3.4*q.x-.6*tilt);
    float arcs = 1.-smoothstep(r-.077,r+.077,abs(fract(h)-.5));
    float lower = span(b,1.04,4.18,.27)*span(z,.14,1.16,.29);
    vec2 grid = (px*mat2(.956,-.292,.292,.956))/(9.*scale);
    float radius = .416*spot(z,.442,.188)*(1.-smoothstep(-.46,.39,q.y));
    float upper = smoothstep(1.52,1.96,-b);
    float dots = dotScreen(grid,radius,.052);
    float gray = 1.-.971*arcs*lower-.93*dots*upper;
    gray *= 1.-.17*spot(b,-1.85,.5)-.64*spot(b,-1.84,.13)-.33*spot(b,-2.15,.071);
    vec3 base = mix(vec3(.982,.989,1.)*gray,paper+.65*(1.-gray),night);
    vec3 c = spectrum(b,base);

    // Split the optical print into bands of different wavelengths.
    if (separation > .002) {
        float delta = separation*(.128+.054*sin(3.5*q.x+.5*tilt));
        vec3 plates = vec3(dotScreen(grid+delta,radius,.052), dots, dotScreen(grid-delta,radius,.052));
        vec3 screen = mix(paper-plates*.9,paper+.75*plates,night);
        vec3 analysis = mix(base,screen,upper);
        float shift = (.115+.65*width)*separation;
        float a = (axis+shift)/(width*.61);
        float d = (axis-shift)/(width*.61);
        analysis = mix(analysis,vec3(.04,.014,.28),span(a,-1.18,.92,.28));
        analysis = mix(analysis,vec3(.06,.29,1.),span(a,-.83,.17,.38));
        analysis = mix(analysis,vec3(.09,.91,1.),span(a,-1.04,-.43,.31));
        analysis = mix(analysis,vec3(.69,.003,.081),span(d,-.95,1.,.28));
        analysis = mix(analysis,vec3(1.,.24,.02),span(d,-.75,.19,.44));
        analysis = mix(analysis,vec3(1.,.86,.01),span(d,.06,.76,.32));
        analysis = mix(analysis,mix(vec3(.028,.019,.065),vec3(.72,.84,.97),night),span(axis,-.028,.028,.018));
        c = mix(c,analysis,separation);
    }

    float shadow = .36*spot(ridge,-.42,.098)+.14*spot(ridge,-.32,.14);
    float gleam = .64*spot(ridge,.439,.038)+.18*spot(ridge,.28,.133);
    c = c*(1.-glass*shadow)+glass*gleam*vec3(.92,.96,1.)*(1.-night*.58);
    return clamp(c+incidence*vec3(.058,.071,.09),0.,1.);
}

// A leader and two registration marks isolate the point being inspected.
float lineSegment(vec2 p, vec2 end) {
    return length(p-end*clamp(dot(p,end)/dot(end,end),0.,1.));
}

float boxEdge(vec2 p, float halfSize) {
    vec2 v = abs(p)-halfSize;
    return max(v.x,v.y);
}

vec3 detail(vec2 p, vec2 unit, vec3 paper, float scale, float tilt, vec3 imageColor, float margin) {
    vec2 target = node(tilt);
    vec2 xy = (p-target)*unit;
    float side = max(19.5,min(.2*unit.x,.334*unit.y));
    float halfSize = side*(.8+.2*tracking);
    float ratio = mix(3.55,3.1,narrow);
    float small = halfSize/ratio+side*.31*(1.-tracking);
    vec2 lens = unit*vec2(-.492,-.485);
    lens *= .84+.16*tracking;
    lens.x = max(lens.x,margin+side-target.x*unit.x);
    float rect = boxEdge(xy,small);
    float windowEdge = boxEdge(xy-lens,halfSize);
    float aa = .65/pixelRatio;
    float luminance = dot(imageColor,vec3(.22,.71,.07));
    vec3 image = mix(imageColor,vec3(luminance),.87*smoothstep(-.3,.3,rect));
    vec3 ink = mix(vec3(.045,.046,.08),vec3(.94),night);
    float leader = lineSegment(xy,lens);
    float connector = (1.-smoothstep(.38-aa,.38+aa,leader))*step(0.,rect);
    image = mix(image,paper,.58*(1.-smoothstep(.42,1.5,leader))*step(0.,rect));
    image = mix(image,ink,connector*.93);
    if (windowEdge<1.6) {
        vec2 pos = target+(xy-lens)/(ratio*unit);
        vec3 enlarged = plate(pos,unit,paper,scale,tilt,0.);
        image = mix(image,enlarged,1.-smoothstep(-aa,aa,windowEdge));
        image = mix(image,paper,1.-smoothstep(.68,1.5,abs(windowEdge)));
        image = mix(image,ink,1.-smoothstep(.38-aa,.38+aa,abs(windowEdge)));
    }
    vec2 corner = abs(xy)-small;
    float ends = smoothstep(-small*.47-aa,-small*.47+aa,min(corner.x,corner.y));
    image = mix(image,vec3(.02),.65*ends*(1.-smoothstep(1.,1.85,abs(rect))));
    image = mix(image,vec3(.99),ends*(1.-smoothstep(.65-aa,.65+aa,abs(rect))));
    return image;
}

vec3 optics(vec2 uv, vec3 paper) {
    vec2 pivot = mix(vec2(.737,.539),vec2(.834,.49),narrow);
    vec2 extent = mix(vec2(.275,.38),vec2(.242,.293),narrow);
    vec2 p = (uv-pivot)/extent;
    vec2 unit = resolution*extent/pixelRatio;
    float mask = smoothstep(-1.06,-.27,p.x+.16*p.y)*smoothstep(-1.06,-.44,p.y);
    // Fade out above the single line of credentials on narrow screens.
    mask *= 1.-smoothstep(.37,1.02-.17*narrow,p.y);
    mask *= smoothstep(typeEnd+.001,typeEnd+.098,uv.x);
    if (mask < .001 && (tracking<=.002 || uv.x<=typeEnd)) return paper;
    float scale = mix(1.,.62,narrow);
    float tilt = .39*sin(seconds*.36)+.14*cos(seconds*.21)+.36*angle+.21*phase+.32*synthesis;
    float incidence = probe*spot(uv.x-.023*p.y,pointerX,.066);
    vec3 c = plate(p,unit,paper,scale,tilt,incidence);

    // Scatter ink on a tilted screen, then converge toward the same curve.
    // Site positions are seeded once so the grain never flashes or crawls.
    float resolve = smoothstep(.91+.32*p.x,1.86+.32*p.x,develop);
    float grain = smoothstep(0.,.45,develop)*(1.-resolve);
    if (grain>.001) {
        float pitch = scale*6.85;
        mat2 lattice = mat2(.956,.292,-.292,.956);
        vec2 cell = lattice*(p*unit)/pitch;
        vec2 random = seed(floor(cell))-.5;
        float radius = .267+.217*random.x;
        vec2 site = floor(cell)+.5+random*(.93-2.*radius)*grain;
        vec2 samplePos = (site*lattice)*pitch/unit+vec2(.24,.86)*random*grain;
        vec2 field = band(samplePos-node(tilt));
        float b = field.x/field.y;
        vec3 ink = mix(vec3(.054,.058,.087),vec3(.92),night);
        vec3 base = mix(paper,ink,(.37+.48*random.y)*spot(b,0.,3.48));
        vec3 printColor = spectrum(b,base);
        float coverage = 1.-smoothstep(radius-.054,radius+.054,length(cell-site));
        c = mix(c,mix(paper,printColor,coverage),grain*.86);
    }

    c = mix(paper,c,mask);
    if (tracking>.002) {
        float margin = (typeEnd+.021-pivot.x)*resolution.x/pixelRatio;
        c = mix(c,detail(p,unit,paper,scale,tilt,c,margin),tracking);
    }
    return c;
}

void main() {
    vec2 uv = (gl_FragCoord.xy-origin)/resolution;
    uv.y = 1.-uv.y;
    vec3 paper = mix(vec3(247.,248.,250.),vec3(18.,19.,23.),night)/255.;
    if (mode < .5) {
        frag=vec4(optics(uv,paper),1.);
        return;
    }
    bool study = mode < 1.5;
    vec2 p = uv;
    float mask = .85;
    if (study && narrow < .5) {
        p = vec2(uv.y*.55,uv.x);
        mask = (1.-smoothstep(.02,.37,uv.x))*span(uv.y,.43,.88,.13);
    } else if (study) {
        mask = smoothstep(.43,.84,uv.x)*span(uv.y,.24,.70,.24);
    }
    if (mask < .001) {
        frag = vec4(paper,1.);
        return;
    }

    // Lenticular cross section. Horizontal light changes direction at every
    // rib. The adjacent straight lines stay crisp as the viewing angle moves.
    float count = max(40.,density);
    float glass = study ? .43 : .58;
    float groove = fract(p.x*count + .062*angle)-.5;
    float slope = groove * inversesqrt(1.-3.7*groove*groove);
    float x = p.x + .020*slope*glass;
    float y = p.y + .004*sin(tau*groove)*glass;
    float b;
    float axis = p.x-.3*(1.-p.y);
    if (study && narrow < .5) {
        b = 16.*(x-.419+.49*y+.046*sin(9.1*y+angle*.36)+.009*phase-.069*focus);
    } else if (study) {
        b = 10.*(x-.829+.35*(y-.42)-.014*phase-.043*focus);
    } else {
        b = ((x-.54-focus)+.091*(y-.5)+.031*cos(x*10.+angle*.51)+phase*.025)*9.6;
    }

    float gray = .983-.065*spot(b,-2.08,.45)-.20*spot(b,1.45,.34);
    gray -= .38*spot(b,-1.725,.092)+.60*spot(b,-1.64,.047);
    gray -= .205*spot(b,-1.565,.036)+.081*spot(b,-1.37,.03);
    gray += .18*spot(b,-1.535,.095)-.086*spot(b,-2.65,.26);
    gray -= .69*spot(b,1.89,.17)+.41*spot(b,2.13,.31);
    vec2 q = uv * vec2(1.,resolution.y/resolution.x);
    float d = length(fract(q*count*1.14)-.5);
    float v = .26+.195*cos(.35*phase+axis*19.+2.6*p.y);
    float dots = 1.-smoothstep(v-.063,v+.063,d);
    float lines, comb;
    if (study) {
        lines = 1.-.94*dots;
        comb = max(span(b,1.22,4.1,.52),.48*span(-b,2.1,3.5,.75));
    } else {
        float a = (q.y-.24*q.x*q.x+.003*sin(q.x*43.+.7*angle))*.96;
        float weight = .24+.23*cos(b*3.9+.84)+.125*cos(axis*29.+.15);
        float scan = 1.-smoothstep(-.55,.55,sin(tau*a*count*1.2)+weight*2.-.21);
        lines = mix(scan,1.-dots,smoothstep(.35,.68,uv.x));
        comb = span(abs(b),1.39,5.5,.47);
    }
    gray = mix(gray,.135+.865*lines,comb);
    gray -= .07*spot(b,1.11,.068);

    vec3 base = mix(vec3(gray)*vec3(.982,.989,1.),vec3(.075 + .54*(1.-gray)), night);
    vec3 c = spectrum(b,base);
    float shadow = .38*spot(groove,-.42,.08)+.12*spot(groove,-.33,.14);
    float gleam = .61*spot(groove,.42,.044)+.24*spot(groove,.28,.115);
    c = c*(1.-glass*shadow)+glass*gleam*vec3(.89,.965,1.)*(1.-night*.48);
    frag = vec4(mix(paper,c,mask),1.);
}`;

function link(gl, fragmentSource) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join(' ') + gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);
  const locations = {};
  for (const key of ['resolution', 'origin', 'phase', 'angle', 'night', 'mode', 'narrow', 'density', 'focus', 'typeEnd',
    'pixelRatio', 'seconds', 'probe', 'pointerX', 'develop', 'synthesis', 'separation', 'tracking']) {
    locations[key] = gl.getUniformLocation(program, key);
  }
  return locations;
}

const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

function startFilm() {
  const root = document.documentElement;
  const canvas = document.querySelector('.light');
  const button = document.querySelector('.motion');
  const header = document.querySelector('header');
  const layers = [...document.querySelectorAll('[data-film]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 740px)');
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, depth: false, powerPreference: 'low-power'});
  if (!gl) return;
  let loc = link(gl, fragmentSource);

  const ink = document.querySelectorAll('.ink');
  const name = document.querySelector('.latin');
  const affiliation = document.querySelector('.affiliation');
  const terms = [...document.querySelectorAll('.bio [data-view]')];
  let playing = !reduced.matches;
  let hint = playing && terms.length ? {at: null, index: 0} : null;
  let lightY = window.scrollY;
  let raf = 0, last = 0, time = 0;
  let dirty = true, lost = false, blending = false, coverVisible = false;
  let rects = [];
  let targetX = 0, targetY = 0, targetFocus = 0;
  let x = 0, y = 0, focus = 0;
  let angle = 0, phase = 0;
  let probe = 0, targetProbe = 0, study = 0, targetStudy = 0;
  let develop = playing ? 1.18 : 3, synthesis = 0, separation = 0, tracking = 0;
  let previewTerm = null, release;

  // Each light pass is positioned by its own piece of typesetting. Share the
  // same drawing buffer, and skip the parts of the page outside the viewport.
  function measure() {
    const w = root.clientWidth;
    const h = innerHeight;
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(3000000 / (w*h)));
    const width = Math.round(w*scale), height = Math.round(h*scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.uniform1f(loc.pixelRatio, scale);
    // On narrow layouts the affiliation runs below the image.
    const right = Math.max(name.getBoundingClientRect().right,
      narrow.matches ? 0 : affiliation.getBoundingClientRect().right);
    gl.uniform1f(loc.typeEnd, right/w);
    rects = layers.map((element, index) => {
      const r = element.getBoundingClientRect();
      return {
        index, top: r.top, bottom: r.bottom, pageY: r.top + window.scrollY,
        height: Math.round(r.height*scale),
        origin: height-Math.round(r.bottom*scale),
        density: clamp(w/10.8, 42, 178)
      };
    }).filter(r => r.bottom > 0 && r.top < h);
    // The fixed navigation bar can hide the last sliver of the cover.
    coverVisible = rects.some(r => r.index === 0 && r.bottom > header.offsetHeight);
    // Trace the three underlines once, when the reader can see both ends
    // of the interaction. On small screens this may be after a scroll.
    if (hint?.at === null && coverVisible && terms[terms.length-1].getBoundingClientRect().bottom <= h) {
      hint.at = time + .65;
    }
    dirty = false;
  }

  function paint() {
    const target = root.dataset.theme === 'dark' ? 1 : 0;
    const night = blending ? Number(getComputedStyle(root).getPropertyValue('--night')) : target;
    blending = night !== target;
    gl.clearColor((247-229*night)/255, (248-229*night)/255, (250-227*night)/255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(loc.narrow, narrow.matches ? 1 : 0);
    gl.uniform1f(loc.night, night);
    gl.uniform1f(loc.angle, angle);
    gl.uniform1f(loc.seconds, time);
    gl.uniform1f(loc.pointerX, .5 + .5*x);
    gl.uniform1f(loc.probe, probe);
    gl.uniform1f(loc.develop, develop);
    gl.uniform1f(loc.synthesis, synthesis);
    gl.uniform1f(loc.separation, separation);
    gl.uniform1f(loc.tracking, tracking);
    for (const r of rects) {
      gl.viewport(0, r.origin, canvas.width, r.height);
      gl.uniform2f(loc.resolution, canvas.width, r.height);
      gl.uniform2f(loc.origin, 0, r.origin);
      gl.uniform1f(loc.mode, r.index);
      gl.uniform1f(loc.focus, r.index === 1 ? study : focus);
      gl.uniform1f(loc.density, r.density);
      const travel = clamp((lightY - r.pageY) / innerHeight, -1, 1);
      gl.uniform1f(loc.phase, phase + 1.45*travel);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (canvas.hidden) {
      canvas.hidden = false;
      root.classList.add('lit');
      button.hidden = false;
    }
  }

  function schedule() {
    if (!raf && !lost && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    if (lost || document.hidden) return;
    const dt = last ? (now-last)/1000 : 0;
    // Idle motion is slow. Scroll and immediate input still track the display.
    const view = previewTerm?.dataset.view;
    const revealing = coverVisible && (develop < 2.2 ||
      Math.abs(Number(view === 'generate') - synthesis) +
      Math.abs(Number(view === 'spectral') - separation) +
      Math.abs(Number(view === 'detect') - tracking) > .01);
    const active = revealing || Math.abs(window.scrollY-lightY) > 1 ||
      Math.abs(targetFocus-focus) + Math.abs(targetStudy-study) +
      Math.abs(targetX-x) + Math.abs(targetY-y) + Math.abs(targetProbe-probe) > .005;
    if (!dirty && !active && !blending && dt && dt < .032) {
      schedule();
      return;
    }
    last = now;
    if (dirty) measure();
    if (playing) {
      const step = Math.min(dt,.08);
      const ease = 1 - Math.exp(-5*step);
      lightY += (window.scrollY-lightY)*(1-Math.exp(-step*9));
      x += (targetX-x)*ease;
      y += (targetY-y)*ease;
      focus += (targetFocus-focus)*ease;
      study += (targetStudy-study)*ease;
      probe += (targetProbe-probe)*ease;
      if (coverVisible) {
        synthesis += (Number(view === 'generate')-synthesis)*ease;
        separation += (Number(view === 'spectral')-separation)*ease;
        tracking += (Number(view === 'detect')-tracking)*ease;
        // Reverse an interrupted fade-in. An exposure that's already fully
        // granular can resolve into the next view without a hard cut.
        if (view !== 'generate' && develop < .45) {
          develop -= step;
          if (develop <= 0) develop = 3;
        } else {
          develop = Math.min(3, develop + step*(view && view !== 'generate' ? 4 : 1));
        }
        time += step;
        if (hint && hint.at !== null && time >= hint.at) advanceHint();
      }
      angle = .88*x + .39*y;
      phase = .47*x - .32*y;
      const shine = (77+8*phase+4*angle).toFixed(2)+'%';
      for (const title of ink) {
        if (title.style.getPropertyValue('--shine') !== shine) title.style.setProperty('--shine', shine);
      }
    }
    paint();
    // Only the cover drifts at rest. Other sections settle after interaction.
    if (blending || (playing && (coverVisible || active))) schedule();
    else last = 0;
  }

  function invalidate() {
    dirty = true;
    schedule();
  }

  const descriptions = {
    generate: 'Watch scattered points resolve into a spectrum of light.',
    spectral: 'Separate the image into spectral bands.',
    detect: 'Locate and magnify the narrowest part of the spectrum.'
  };
  function enablePreviews(enable) {
    if (!enable) clearPreview();
    for (const term of terms) {
      if (enable) {
        term.tabIndex = 0;
        term.setAttribute('role', 'button');
        term.setAttribute('aria-description', descriptions[term.dataset.view]);
      } else {
        term.removeAttribute('tabindex');
        term.removeAttribute('role');
        term.removeAttribute('aria-description');
      }
    }
  }
  function playback(enable) {
    playing = enable;
    last = 0;
    enablePreviews(playing && !lost);
    button.classList.toggle('stopped', !playing);
    button.title = playing ? 'Pause motion' : 'Play motion';
    button.setAttribute('aria-label', button.title);
    invalidate();
  }

  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !playing) return;
    targetX = 2*e.clientX/innerWidth - 1;
    targetY = 2*e.clientY/innerHeight - 1;
    schedule();
  }, {passive:true});
  root.addEventListener('pointerleave', () => {
    targetX = targetY = targetProbe = 0;
    if (playing) schedule();
  });
  const cover = document.querySelector('.cover');
  cover.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch' && playing) targetProbe = Number(e.clientX > innerWidth * (narrow.matches ? .59 : .48));
  }, {passive: true});
  cover.addEventListener('pointerleave', () => { targetProbe = 0; });

  // Each research term changes how the same optical field is seen.
  // Use the cover clock and the same CSS transition as a real preview,
  // so input can take over mid-stroke without jumping or replaying it.
  function advanceHint() {
    hint.term?.classList.remove('hinting');
    hint.term = terms[hint.index++];
    if (!hint.term) {
      hint = null;
      return;
    }
    hint.term.classList.add('hinting');
    hint.at = time + .4;
  }
  function preview(term) {
    if (!playing || lost) return;
    clearPreview();
    previewTerm = term;
    term.classList.add('previewing');
    if (term.dataset.view === 'generate' && develop >= 2.4) develop = 0;
  }
  function clearPreview() {
    hint?.term?.classList.remove('hinting');
    hint = null;
    previewTerm?.classList.remove('previewing');
    previewTerm = null;
    clearTimeout(release);
  }
  for (const term of terms) {
    let dwell;
    const show = () => {
      clearTimeout(dwell);
      preview(term);
    };
    const clear = () => {
      clearTimeout(dwell);
      if (term === previewTerm) clearPreview();
    };
    // Let the pointer cross the paragraph without firing each preview.
    term.addEventListener('pointerenter', e => {
      if (playing && e.pointerType !== 'touch' && term !== previewTerm) dwell = setTimeout(show, 115);
    });
    term.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') clear(); });
    term.addEventListener('focus', () => { if (term.matches(':focus-visible')) show(); });
    term.addEventListener('blur', clear);
    term.addEventListener('keydown', e => {
      if (!playing || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      if (!e.repeat) show();
    });
    term.addEventListener('click', e => {
      if (!playing || lost) return;
      show();
      if (e.pointerType === 'touch' || matchMedia('(hover: none)').matches) {
        release = setTimeout(clear, 2500);
      }
    });
  }

  function follow(element, update) {
    const set = on => {
      update(on);
      if (playing) schedule();
    };
    element.addEventListener('pointerenter', () => set(true));
    element.addEventListener('pointerleave', () => set(false));
    element.addEventListener('focusin', () => set(true));
    element.addEventListener('focusout', () => set(false));
  }
  const schools = [...document.querySelectorAll('.education li')];
  schools.forEach((school, i) => follow(school, on => {
    targetStudy = on && schools.length > 1 ? 2*i/(schools.length-1)-1 : 0;
  }));
  const projects = [...document.querySelectorAll('.toys li a')];
  projects.forEach((link, i) => follow(link, on => {
    if (!on) {
      targetFocus = 0;
      return;
    }
    const rect = link.getBoundingClientRect();
    const center = rect.width > innerWidth/2
      ? (i + .5)/projects.length
      : (rect.x + .5*rect.width)/innerWidth;
    targetFocus = center - .54;
  }));
  button.addEventListener('click', () => playback(!playing));
  reduced.addEventListener('change', () => playback(!reduced.matches));
  window.addEventListener('scroll', invalidate, {passive:true});
  window.addEventListener('resize', invalidate);
  document.addEventListener('visibilitychange', () => { last = 0; invalidate(); });
  const observer = new ResizeObserver(invalidate);
  observer.observe(document.body);
  observer.observe(name);
  observer.observe(affiliation);
  layers.forEach(layer => observer.observe(layer));
  // Draw the new exposure before the browser captures it, even when paused.
  new MutationObserver(() => {
    if (lost || document.hidden) return invalidate();
    blending = root.classList.contains('crossfade');
    if (dirty) measure();
    paint();
    if (blending) schedule();
  }).observe(root, {attributes:true, attributeFilter:['data-theme']});

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    lost = true;
    enablePreviews(false);
    root.classList.remove('lit');
    canvas.hidden = button.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    loc = link(gl, fragmentSource);
    lost = false;
    enablePreviews(playing);
    last = 0;
    invalidate();
  });
  playback(playing);
  // Render before the browser chooses between the live and the static sheet.
  measure();
  paint();
}

try {
  startFilm();
} catch (error) {
  console.warn('Using the static spectrum.', error);
}
