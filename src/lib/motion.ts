/**
 * Every duration (ms) and easing on the site. Engines read these when a motion starts, so the tuner can
 * change them live. Two things keep their own clocks, because they are part of a drawing: the evolution
 * scenes, and the lengths of one-off CSS keyframes.
 */
export const motion = {
	ease: {
		out: 'cubic-bezier(.2,.8,.2,1)',
		in: 'cubic-bezier(.6,0,.9,.4)',
		tuck: 'cubic-bezier(.3,0,.3,1)',
		tuckIn: 'cubic-bezier(.5,0,.9,.6)',
		narrow: 'cubic-bezier(.3,0,.2,1)',
		padOpen: 'cubic-bezier(.2,.75,.2,1)',
		padShut: 'cubic-bezier(.5,0,.8,.4)',
		caught: 'cubic-bezier(.2,.8,.3,1)'
	},
	/** The curves and lengths the stylesheets share. tokens.css repeats them, and a test keeps the two equal. */
	css: {
		'--fast': '.2s',
		'--slow': '.9s',
		'--ease': 'cubic-bezier(.2,.8,.2,1)',
		'--ease-leave': 'cubic-bezier(.5,0,.7,.4)',
		'--ease-sweep': 'cubic-bezier(.7,0,.2,1)',
		/** The logo's ring. SNAP in the stage is the same curve, solved by hand. */
		'--ease-snap': 'cubic-bezier(.09,.48,1,.27)',
		'--ease-even': 'cubic-bezier(.5,0,.5,1)',
		'--ease-settle': 'cubic-bezier(.5,0,.3,1)',
		'--ease-land': 'cubic-bezier(.5,0,.2,1)',
		'--ease-stop': 'cubic-bezier(.5,0,.1,1)',
		'--ease-spring': 'cubic-bezier(.2,1.4,.4,1)',
		'--ease-give': 'cubic-bezier(.2,1.1,.3,1)'
	},
	/** Blur of the neon, in px. */
	glow: { near: 5, middle: 16, far: 44, bigNear: 10, bigMiddle: 36, bigFar: 90 },
	press: { squash: 320, ring: 460 },
	landing: { hold: 7000, change: 900, guess: 2200, open: 800 },
	/** `zoom` is how far the camera pulls back for a giant. */
	stage: { morph: 800, ring: 400, pull: 1300, wipe: 760, gather: 760, zoom: 0.55 },
	types: { fill: 520, hold: 140, scatter: 760, apart: 400, narrow: 260 },
	stats: { count: 950 },
	arena: { hit: 700, faint: 1300 },
	search: {
		fly: 1400,
		gather: 820,
		part: 1050,
		ground: 600,
		appear: 320,
		groupIn: 340,
		groupGlow: 640,
		groupOut: 300,
		groupMove: 380,
		labelWait: 800,
		labelFade: 600
	},
	dock: { tuck: 460, out: 380, drop: 520, ring: 620 },
	pad: {
		open: 400,
		shut: 230,
		app: 320,
		ring: 1650,
		rise: 520,
		riseFirst: 700,
		leave: 260,
		word: 1150,
		intoBall: 330,
		shake: 460,
		appear: 420,
		caught: 520,
		ballFade: 260,
		count: 500,
		swap: 200,
		foe: 480,
		hit: 180,
		team: 480
	}
};

/** The glow as the custom properties tokens.css declares. */
export const glowVars = () =>
	Object.fromEntries(
		Object.entries(motion.glow).map(([k, v]) => [
			'--glow-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()),
			v + 'px'
		])
	);
