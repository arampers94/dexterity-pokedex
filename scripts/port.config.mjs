const own = (file, names) => Object.fromEntries(names.split(/\s+/).map((n) => [n, file]));

/** Which module each top level name of the mockup moves to. */
export const OWNER = {
	...own('api/art.ts', 'PIN CRIES CDN GH fast slow S art'),
	...own('util/dom.ts', '$ still'),
	...own('util/text.ts', 'esc nice idOf cap en'),
	...own('data/dx.ts', 'DX TY'),
	...own('data/names.ts', 'GEN ODD'),
	...own('data/look.ts', 'NEO OWN GL'),
	...own('data/pokemon.ts', 'SN HX pow PCT above aboveT SR EXP ERA VX VNAME VGN PLACE HOW HOW_ BALL'),
	...own('engine/shared/color.ts', 'rgb mixc alp VOID hsl'),
	...own('engine/shared/shape.ts', 'outline trace smooth unhalf flameGrid'),
	...own('engine/shared/bake.ts', 'bakeArt bakeLand'),
	...own('engine/field/atlas.ts', 'FLD'),
	...own('engine/field/search.ts', 'INK search'),
	...own('engine/field/sketcher.ts', 'sketcher'),
	...own('engine/stage/air.ts', 'FOG airOK AIRS air'),
	...own('engine/stage/figure.ts', 'FIGS make trimArt'),
	...own('engine/stage/stage.ts', 'SNAP frame_ GZ stage'),
	...own('engine/landing/cast.ts', 'CAST'),
	...own('engine/landing/scene.ts', 'landing'),
	...own('engine/landing/guess.ts', 'heroSearch'),
	...own('components/plate.ts', 'sym plate ICO ico'),
	...own('components/type-row.ts', 'typeRow glow'),
	...own('components/browse.ts', 'browse'),
	...own('components/detail.ts', 'detail'),
	...own(
		'components/evolution.ts',
		'evo9Esc evo9Slug evo9Words evo9An evo9Game evo9Region evo9Adj evo9MoveType evo9Place evo9Read evo9Fits evo9Pick evo9When evo9Label evo9Name evo9Short evo9Say evo9Tip evo9Id evo9Rnd evo9At evo9G evo9Rep evo9Lin evo9Rad evo9Stops evo9Spark evo9Heart evo9Pad evo9Sym evo9Img evo9Hills evo9Sky evo9Dark evo9Rays evo9Num evo9Scene evo9Disc evo9Hp evo9Svg'
	),
	...own('components/pad/data.ts', 'PADX PAD2 PADT PADV'),
	...own('components/pad/store.ts', 'padDB padStore padSave padHas'),
	...own('components/pad/forms.ts', 'spr padForm padMake padInfo padCol padEff padPx'),
	...own('components/pad/gif.ts', 'padGif padArts padArt padFit padHolo'),
	...own('components/pad/mini.ts', 'padMini padSeen padDock'),
	...own('components/pad/device.ts', 'padFlat device')
};

/** Names that hand written modules supply. */
export const PROVIDED = {
	...own('nav.ts', 'visit hrefOf hrefType visitPath swapPath swapForm moved'),
	...own('theme.ts', 'theme'),
	...own('hooks.ts', 'hooks'),
	...own('files.ts', 'file'),
	...own('api/poke.ts', 'get'),
	...own('components/pad/dialog.ts', 'dlg'),
	...own('engine/shared/job.ts', 'dex job'),
	...own('engine/shared/half.ts', 'half'),
	...own('engine/shared/flames.ts', 'flameWorker'),
	...own('engine/field/eye.ts', 'EYE')
};

/** Left behind on purpose, or rewritten by hand. */
export const SKIP = new Set(
	'T W paint home route API mem get stop run app dlg HALF half job off EYE'.split(' ')
);

/** Loose statements: the module that keeps them, or null to drop. */
export const STATEMENTS = {
	'01#0': 'api/fallback.ts',
	'04#0': null,
	'08#0': 'components/pulse.ts',
	'10#0': 'components/pad/mini.ts',
	'11#0': null,
	'11#1': null
};

export const HEAD = {
	'api/art.ts': `// pinned, so that new art cannot break the silhouettes or the sketch matching
export const PIN = 'sprites@d7b009d97244ac1454f6ef44ed808ad5b9f8edab';
export const CRIES = 'cries@b3a9044bb839b5e3152aaa536c7b463a0fcf0140';`,
	'engine/field/search.ts': `import DEMO from '#lib/data/draw-demo.json';\nlet kept;`,
	'components/browse.ts': 'let kept = null;',
	'components/detail.ts': 'const live_ = { was: 0, st: null };'
};

const GO = `location.hash = '#/pokemon/' + `;

/** [exact text in the formatted part, replacement, how many times it must occur] */
export const EDITS = {
	'01': [
		[
			".replace(CDN + 'sprites@master/', GH + 'sprites/master/')",
			".replace(CDN + PIN, GH + PIN.replace('@', '/'))"
		],
		[
			".replace(CDN + 'cries@main/', GH + 'cries/main/')",
			".replace(CDN + CRIES, GH + CRIES.replace('@', '/'))"
		],
		["CDN + 'sprites@master/", "CDN + PIN + '/", 2],
		["CDN + 'cries@main/", "CDN + CRIES + '/"]
	],
	'02': [
		[
			`          const s = atob($('#wasm-c').textContent),
            b = new Uint8Array(s.length);
          for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
`,
			`          const b = await (await fetch(file('crowd.wasm'))).arrayBuffer();\n`
		],
		['function search(k) {', 'function search(app, k, failed) {'],
		[`    .catch(() => {});\n  // colours are`, `    .catch(() => failed?.());\n  // colours are`],
		['(window.__sx ??= {', '(kept ??= {'],
		[`  document.body.classList.add('home', 'srch');\n  $('header').style.color = '#fff';\n`, ''],
		[`    $('header').style.color = '';\n    document.body.classList.remove('home', 'srch');\n`, ''],
		[`a.href = '#/pokemon/' + (i + 1);`, 'a.href = hrefOf(i + 1);'],
		[`${GO}(best + 1);`, 'visit(best + 1);'],
		[`${GO}(h + 1);`, 'visit(h + 1);'],
		[`JSON.parse($('#match-demo').textContent)`, 'structuredClone(DEMO)'],
		[
			`history.replaceState(null, '', '#/search/' + m)`,
			`swapPath(m === 'name' ? '/search' : '/search/' + m)`
		],
		[
			`      const r = document.documentElement.style;
      r.setProperty('--neon', c[0]);
      r.setProperty('--neon-soft', c[1]);
`,
			'      theme(c[0], c[1]);\n'
		],
		[
			`    const r = document.documentElement.style;
    r.removeProperty('--neon');
    r.removeProperty('--neon-soft');
`,
			'    theme();\n'
		],
		['window.__srch = {', 'hooks.__srch = {']
	],
	'03': [
		['function heroSearch() {', 'function heroSearch(hero) {'],
		[
			'<a href="#/pokemon/${p.id}"><img src="${S + p.id}.png" alt="">',
			'<a data-i="${p.id}" href="${hrefOf(p.id)}"><img src="${S + p.id}.png" alt="">'
		],
		[
			`      const u = a.getAttribute('href');
      if (window.heroGuess?.(+u.split('/').pop())) h.innerHTML = '';
      else location.hash = u;`,
			`      if (hero.guess(+a.dataset.i)) h.innerHTML = '';
      else visit(+a.dataset.i);`
		],
		[`window.heroGuess?.(+a.getAttribute('href').split('/').pop())`, 'hero.guess(+a.dataset.i)'],
		[
			`async function browse(k) {
  const me = run,
    ok = () => me === run,
    types = Object.keys(NEO);
  document.body.classList.add('home', 'dex');
  let io;
  stop = () => {
    io?.disconnect();
    document.body.classList.remove('home', 'dex');
  };
`,
			`function browse(app, k) {
  let dead = false,
    io,
    stop = () => io?.disconnect();
  const ok = () => !dead,
    types = Object.keys(NEO);
  const ready = (async () => {
`
		],
		[`pk.href = '#/pokemon/' + p.id;`, 'pk.href = hrefOf(p.id);\n    pk.dataset.i = p.id;'],
		['data-i="${p.id}" href="#/pokemon/${p.id}"', 'data-i="${p.id}" href="${hrefOf(p.id)}"'],
		[
			`history.replaceState(null, '', '#/browse/' + (on[0] || 'all'))`,
			`(app.dataset.type = on[0] || 'all'), swapPath(on[0] ? '/browse/' + on[0] : '/browse')`
		],
		[`${GO}list[0].id;`, 'visit(list[0].id);'],
		['const keep = window.__dex;', 'const keep = kept;'],
		['  window.__dex = null;', '  kept = null;'],
		['        window.__dex = {', '        kept = {'],
		[`id: +a.hash.split('/').pop(),`, 'id: +a.dataset.i,'],
		[
			`    },
    true,
  );
}`,
			`    },
    true,
  );
  })();
  return {
    ready,
    destroy: () => {
      dead = true;
      stop();
    },
  };
}`
		]
	],
	'05': [['window.__forceGL', 'hooks.__forceGL', 3]],
	'06': [
		[`      for (let i = 0; i < 200 && !window.dex; i++) await new Promise((r) => setTimeout(r, 30));\n`, ''],
		[`    for (let i = 0; i < 200 && !window.dex; i++) await new Promise((r) => setTimeout(r, 30));\n`, ''],
		['window.dex.', 'dex.', 2],
		[`        src = '(' + flameGrid.toString() + ')',\n`, ''],
		[
			`new Worker(
          URL.createObjectURL(
            new Blob([
              \`const g=\${src};onmessage=e=>{for(let n=0;n<\${FN};n++)postMessage(g(e.data,n/\${FN},\${GW}));}\`,
            ]),
          ),
        );`,
			'flameWorker();'
		],
		['w.postMessage(f.D);', 'w.postMessage([f.D, 0]);'],
		['window.__stage = {', 'hooks.__stage = {']
	],
	'09': [
		['href="#/browse/${t}"', 'href="${hrefType(t)}"'],
		['${CDN}sprites@master/', '${CDN}${PIN}/', 4],
		[
			`async function detail(k) {
  const me = run,
    ok = () => me === run;
`,
			`function detail(app, k, opts = {}) {
  let dead = false,
    stop = () => {};
  const ok = () => !dead;
  const ready = (async () => {
`
		],
		[
			`    const d = document.documentElement.style;
      d.setProperty('--neon', c[0]);
      d.setProperty('--neon-soft', c[1]);
      d.setProperty('--ground', c[2]);
      d.setProperty('--mid', c[4] || 'color-mix(in srgb,' + c[2] + ' 58%,' + c[0] + ')');`,
			`    theme(c[0], c[1], c[2], c[4] || 'color-mix(in srgb,' + c[2] + ' 58%,' + c[0] + ')');`
		],
		['const was = window.__was,', 'const was = live_.was,'],
		['near_ = scrollY < innerHeight * 0.5,', 'near_ = opts.near ?? scrollY < innerHeight * 0.5,'],
		['window.__st?.give?.(', 'live_.st?.give?.('],
		[
			`  stop();\n  stop = () => {};\n  document.documentElement.dataset.way`,
			`  opts.taken?.();\n  document.documentElement.dataset.way`
		],
		['window.__was = sp.id;', 'live_.was = sp.id;'],
		// the first arrival is swept in by the layout, so the page must not start a second transition
		['!still.matches && !from?.wipe)', '!still.matches && !from?.wipe && !opts.entering)'],
		['href="#/pokemon/${i}"', 'href="${hrefOf(i)}"', 2],
		['href="#/pokemon/${id}"', 'href="${hrefOf(id)}"'],
		['href="#/pokemon/${idOf(pre.url)}"', 'href="${hrefOf(idOf(pre.url))}"'],
		[`  document.body.classList.add('home', 'deep');\n`, ''],
		[`    document.body.classList.remove('home', 'deep');\n`, ''],
		['  window.__st = st;', '  live_.st = st;'],
		[
			`history.replaceState(null, '', '#/pokemon/' + (P === home ? sp.id : P.id))`,
			'opts.form?.(P === home ? 0 : P.id)'
		],
		['window.__battle = {', 'hooks.__battle = {'],
		[`${GO}nb[j];`, 'opts.go?.(nb[j]);'],
		// its values arrive when Stats is reached, and a picture needs a name before that
		['viewBox="-250 -205 500 410" role="img"', 'viewBox="-250 -205 500 410" role="img" aria-label="Stats"'],
		[
			`          a.setProperty('--n3', c[2]);
        }
      })
      .catch(() => {}),
  );
}`,
			`          a.setProperty('--n3', c[2]);
        }
      })
      .catch(() => {}),
  );
  })();
  return {
    ready,
    destroy: () => {
      dead = true;
      stop();
    },
  };
}`
		]
	],
	10: [
		['${CDN}sprites@master/', '${CDN}${PIN}/', 2],
		[
			`addEventListener('hashchange', () => {
  if (!/^#\\/pokemon\\//.test(location.hash)) padSeen = false;
});`,
			`moved.add((to) => {
  if (!to.startsWith('/pokemon/')) padSeen = false;
});`
		],
		['href="#/pokemon/${W.o.sid}"', 'href="${hrefOf(W.o.sid)}"'],
		['href="#/pokemon/${i}"', 'href="${hrefOf(i)}"'],
		['href="#/pokemon/${o.id}"', 'href="${hrefOf(o.id)}"'],
		[`leave('#/pokemon/' + mx.dataset.i)`, 'leave(hrefOf(+mx.dataset.i))'],
		['location.hash = h;', 'visitPath(h);'],
		[`  addEventListener('hashchange', gone);`, '  moved.add(gone);'],
		[`    removeEventListener('hashchange', gone);`, '    moved.delete(gone);']
	],
	13: [
		['function sketcher(b64) {', 'function sketcher(buf) {'],
		[
			`  var bs = atob(b64),
    L = bs.length,
    u8 = new Uint8Array(L),
    i,
    j;
  for (i = 0; i < L; i++) u8[i] = bs.charCodeAt(i);
  var buf = u8.buffer,
    dv`,
			`  var u8 = new Uint8Array(buf),
    i,
    j;
  var dv`
		]
	],
	12: [
		[
			`let off = () => {};
window.heroStart = async (root) => {
  off();
  let dead = false,`,
			`const landing = (root) => {
  let off = () => {};
  const api = { destroy: () => off(), ready: () => {}, guess: () => false, started: null };
  api.started = start();
  return api;
  async function start() {
  let dead = false,`
		],
		['  window.heroStop = () => off();\n', ''],
		[
			`    url = (i) =>
      [
        'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/',
        'https://raw.githubusercontent.com/PokeAPI/sprites/master/',
      ].map((b) => b + 'sprites/pokemon/other/home/' + i + '.png');`,
			`    url = (i) => [S_ + 'other/home/' + i + '.png', slow(S_ + 'other/home/' + i + '.png')];`
		],
		[`who.href = '#/pokemon/' + c.id;`, 'who.href = hrefOf(c.id);\n    who.dataset.i = c.id;'],
		[
			`    const de = document.documentElement.style;
    de.setProperty('--neon', css(c.k[2]));
    de.setProperty('--neon-soft', css(c.k[3]));`,
			'    theme(css(c.k[2]), css(c.k[3]));'
		],
		[
			`          const e = document.getElementById('land-' + k + i),
            b = atob(e.textContent),
            a = new Uint8Array(b.length);
          for (let j = 0; j < a.length; j++) a[j] = b.charCodeAt(j);
          return new Blob([a], { type: 'image/webp' });`,
			`          const r = await fetch(file(\`landscape-\${k === 'w' ? 'wide' : 'tall'}-\${i}.webp\`));
          if (!r.ok) throw Error('Landscape did not load');
          return r.blob();`
		],
		[
			`new Worker(
            URL.createObjectURL(
              new Blob([
                \`const g=\${flameGrid.toString()};onmessage=e=>{const [D,z]=e.data;let n=0;const f=()=>{postMessage(g(D,n/\${FN},\${GW}));if(++n<\${FN})z?setTimeout(f,z):f()};f()}\`,
              ]),
            ),
          );`,
			'flameWorker();'
		],
		[
			`          const b = atob($('#wasm-' + k).textContent),
            a = Uint8Array.from(b, (c) => c.charCodeAt(0));
          return await WebAssembly.compile(a);`,
			`          return await WebAssembly.compileStreaming(
            fetch(file(k === 's' ? 'landing-simd.wasm' : 'landing-plain.wasm')),
          );`
		],
		[`JSON.parse($('#sky').textContent)`, `await (await fetch(file('sky.json'))).json()`],
		['glow: c.glow?.toString() }', 'glow: c.glow ? i : -1 }'],
		['window.__forceGL', 'hooks.__forceGL', 2],
		['window.__noq', 'hooks.__noq'],
		[`return void (${GO}id);`, 'return void visit(id);'],
		[`        ${GO}id;`, '        visit(id);'],
		[`(${GO}c.id)`, 'visit(c.id)', 2],
		['window.heroReady = () => {', 'api.ready = () => {'],
		['window.heroGuess = (id) => {', 'api.guess = (id) => {'],
		['window.heroGuess = window.heroReady = null;', 'api.guess = () => false;\n      api.ready = () => {};'],
		['window.__act = ', 'hooks.__act = '],
		['window.__hero = {', 'hooks.__hero = {'],
		['<p>Images are blocked here. Open this file in your browser.</p>', '<p>The artwork did not load.</p>'],
		[
			`    flat();
  }
};
if (document.querySelector('#fig')) heroStart(document.querySelector('#fig'));`,
			`    flat();
  }
  }
};`
		],
		[`const half = new Function(HALF + 'return half')();`, ''],
		[
			`window.dex = {
  land: (w) => bakeLand(2048, (x) => x, w),
  bake: (im, flip) => job({ im, flip }, () => bakeArt(im, flip, null, half)),
};
`,
			''
		],
		// `S` is taken inside the scene, so the art address comes in under another name
		['// Hero renderer.', 'const S_ = S;\n// Hero renderer.']
	]
};
OWNER.S_ = 'engine/landing/scene.ts';
