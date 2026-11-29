// SHOREFALL DUEL — entry point and match flow.
// Screens: title (with AI demo behind it) -> fighter/stage select -> fight
// (best of three rounds) -> match end -> rematch or select. Fixed-timestep
// simulation at 60 Hz with hit-stop, screen shake and KO slow-down; rendering
// is canvas-only and the game loads nothing from the network.

import { FEEL, MATCH, TICK, VIEW, clamp } from './config.js';
import { FIGHTERS, fighterById, fighterIndexById } from './fighters.js';
import { STAGES, drawStage, stageById } from './stages.js';
import { P1_KEYS, P2_KEYS, createInput, emptyPad } from './input.js';
import { createFighter, resetFighterForRound, roundWinner, separateBodies, stepFighter, stepProjectile } from './physics.js';
import { createAi } from './ai.js';
import { createParticles } from './particles.js';
import { createAudio } from './audio.js';
import { drawFighter, drawProjectile } from './render.js';
import { drawBanner, drawHelpOverlay, drawHud, drawMatchEnd, drawPauseOverlay, drawSelectScreen, drawTitleScreen } from './hud.js';
import { createDemoDrivers, isShotName, padFromScript, parseShotParams, shotScript } from './shots.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = parseShotParams(window.location.search);
const input = createInput(window);
input.attach();
const audio = createAudio();
const particles = createParticles();
const rng = makeRng(params.seed * 104729 + 7);

const game = {
  screen: 'title',
  tick: 0,
  clock: 0,
  paused: false,
  helpOpen: false,
  muted: false,
  shake: 0,
  hitStop: 0,
  demo: params.demo,
  demoDrivers: null,
  select: { p1: 0, p2: 1, stage: 0, mode: 'ai', aiLevel: 'rival', focusSide: 0 },
  match: null,
  shotFrozen: false,
  shotName: '',
  idleTicks: 0,
};

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startMatch(p1Id, p2Id, stageId, mode, aiLevel = 'rival') {
  const p1 = createFighter(fighterById(p1Id), 0, 380);
  const p2 = createFighter(fighterById(p2Id), 1, 900);
  game.match = {
    fighters: [p1, p2],
    stage: stageById(stageId),
    mode,
    round: 1,
    phase: 'intro',
    phaseTick: 0,
    timeLeftTicks: MATCH.roundSeconds * 60,
    projectiles: [],
    roundWinnerSide: null,
    matchWinner: null,
    ai: mode === 'ai' ? createAi(aiLevel, rng.fork('cpu')) : null,
    cameraX: 0,
  };
  particles.clear();
  game.screen = 'fight';
  game.paused = false;
  announce(`Round 1: ${p1.def.name} versus ${p2.def.name} on ${game.match.stage.name}`);
}

function startDemo() {
  game.demoDrivers = createDemoDrivers(params.seed);
  startMatch(FIGHTERS[0].id, FIGHTERS[1].id, STAGES[game.select.stage].id, 'demo');
  game.screen = 'title';
}

function beginRound() {
  const m = game.match;
  resetFighterForRound(m.fighters[0], 380);
  resetFighterForRound(m.fighters[1], 900);
  m.projectiles = [];
  m.timeLeftTicks = MATCH.roundSeconds * 60;
  m.phase = 'intro';
  m.phaseTick = 0;
  m.roundWinnerSide = null;
  particles.clear();
}

function handleEvents(events) {
  for (const event of events) {
    if (event.type === 'hit') {
      const heavy = event.move.kind === 'heavy' || event.move.kind === 'special';
      particles.hitSparks(event.x, event.y, heavy);
      game.hitStop = heavy ? FEEL.heavyHitStopTicks : FEEL.hitStopTicks;
      game.shake = heavy ? FEEL.shakeOnHeavy : FEEL.shakeOnHit;
      audio.hit(heavy);
    } else if (event.type === 'blocked') {
      particles.blockSparks(event.x, event.y);
      game.hitStop = FEEL.blockStopTicks;
      audio.blocked();
    } else if (event.type === 'moveStart') {
      if (event.move.kind !== 'special') audio.swing(event.move.kind === 'heavy');
    } else if (event.type === 'projectile') {
      audio.projectile();
    } else if (event.type === 'jump') {
      audio.jump();
      particles.dust(event.fighter.x, VIEW.groundY, 4);
    }
  }
}

function stepMatch(pad1, pad2) {
  const m = game.match;
  if (!m) return;
  const events = [];
  m.phaseTick++;

  if (m.phase === 'intro') {
    if (m.phaseTick === 1) audio.roundBell();
    if (m.phaseTick >= MATCH.introTicks) {
      m.phase = 'fight';
      m.phaseTick = 0;
    }
    return;
  }

  if (m.phase === 'roundEnd') {
    stepBodies(emptyPad(), emptyPad(), events);
    if (m.phaseTick >= MATCH.roundEndTicks) {
      if (m.matchWinner !== null) {
        m.phase = 'matchEnd';
        m.phaseTick = 0;
        game.screen = 'matchEnd';
      } else {
        m.round++;
        beginRound();
      }
    }
    handleEvents(events);
    return;
  }

  if (m.phase === 'matchEnd') return;

  m.timeLeftTicks--;
  stepBodies(pad1, pad2, events);
  handleEvents(events);

  const winner = roundWinner(m.fighters[0], m.fighters[1], m.timeLeftTicks);
  if (winner !== null) {
    m.roundWinnerSide = winner;
    if (winner >= 0) {
      m.fighters[winner].wins++;
      if (m.fighters[winner].wins >= MATCH.roundsToWin) m.matchWinner = winner;
    }
    m.phase = 'roundEnd';
    m.phaseTick = 0;
    const loser = winner === 0 ? m.fighters[1] : m.fighters[0];
    if (loser.ko) {
      particles.koBurst(loser.x, loser.y - 110);
      game.shake = FEEL.shakeOnKO;
      game.hitStop = FEEL.koSlowTicks;
      audio.ko();
    }
    announce(winner < 0 ? 'Round drawn' : `${m.fighters[winner].def.name} takes round ${m.round}`);
  }
}

function stepBodies(pad1, pad2, events) {
  const m = game.match;
  stepFighter(m.fighters[0], m.fighters[1], pad1, game.tick, events, m.projectiles);
  stepFighter(m.fighters[1], m.fighters[0], pad2, game.tick, events, m.projectiles);
  separateBodies(m.fighters[0], m.fighters[1]);
  m.projectiles = m.projectiles.filter((proj, i) => {
    const foe = proj.owner === m.fighters[0] ? m.fighters[1] : m.fighters[0];
    const alive = stepProjectile(proj, foe, game.tick, events);
    if (alive) particles.projectileTrail(proj.x, proj.y, proj.owner.def.look.accent);
    return alive;
  });
  const mid = (m.fighters[0].x + m.fighters[1].x) / 2;
  m.cameraX = clamp((mid - VIEW.width / 2) * 0.18, -60, 60);
}

function padsForFight() {
  const m = game.match;
  if (game.demo && game.demoDrivers) {
    return [
      game.demoDrivers.p1.padFor(m.fighters[0], m.fighters[1], game.tick),
      game.demoDrivers.p2.padFor(m.fighters[1], m.fighters[0], game.tick),
    ];
  }
  if (m.mode === 'demo' && game.demoDrivers) {
    return [
      game.demoDrivers.p1.padFor(m.fighters[0], m.fighters[1], game.tick),
      game.demoDrivers.p2.padFor(m.fighters[1], m.fighters[0], game.tick),
    ];
  }
  const pad1 = input.padFor(P1_KEYS);
  let pad2;
  if (m.mode === 'ai' && m.ai) {
    pad2 = m.ai.padFor(m.fighters[1], m.fighters[0], game.tick);
  } else {
    pad2 = input.padFor(P2_KEYS);
  }
  input.consumePadAttacks(P1_KEYS, pad1);
  if (m.mode !== 'ai') input.consumePadAttacks(P2_KEYS, pad2);
  return [pad1, pad2];
}

function stepTitle() {
  if (!game.match) startDemo();
  const [pad1, pad2] = padsForFight();
  stepMatch(pad1, pad2);
  if (game.match && game.match.phase === 'matchEnd') startDemo();
  if (input.menuPressed('confirm')) {
    input.menuConsume('confirm');
    audio.resume();
    audio.uiConfirm();
    game.demo = false;
    game.screen = 'select';
  }
  if (input.anyPressed(['KeyH'])) game.helpOpen = true;
}

function stepSelect() {
  const s = game.select;
  if (input.isHeld('KeyA') && !s._aHeld) { s.p1 = (s.p1 + FIGHTERS.length - 1) % FIGHTERS.length; s.focusSide = 0; audio.uiMove(); }
  if (input.isHeld('KeyD') && !s._dHeld) { s.p1 = (s.p1 + 1) % FIGHTERS.length; s.focusSide = 0; audio.uiMove(); }
  if (input.isHeld('ArrowLeft') && !s._lHeld) { s.p2 = (s.p2 + FIGHTERS.length - 1) % FIGHTERS.length; s.focusSide = 1; audio.uiMove(); }
  if (input.isHeld('ArrowRight') && !s._rHeld) { s.p2 = (s.p2 + 1) % FIGHTERS.length; s.focusSide = 1; audio.uiMove(); }
  s._aHeld = input.isHeld('KeyA');
  s._dHeld = input.isHeld('KeyD');
  s._lHeld = input.isHeld('ArrowLeft');
  s._rHeld = input.isHeld('ArrowRight');
  if (input.anyPressed(['KeyT'])) {
    s.stage = (s.stage + 1) % STAGES.length;
    audio.uiMove();
  }
  if (input.anyPressed(['KeyM'])) {
    s.mode = s.mode === 'ai' ? 'versus' : 'ai';
    audio.uiMove();
  }
  if (input.anyPressed(['KeyC'])) {
    const levels = ['casual', 'rival', 'ace'];
    s.aiLevel = levels[(levels.indexOf(s.aiLevel ?? 'rival') + 1) % levels.length];
    audio.uiMove();
  }
  if (input.menuPressed('back')) {
    input.menuConsume('back');
    game.screen = 'title';
    startDemo();
    return;
  }
  if (input.menuPressed('confirm')) {
    input.menuConsume('confirm');
    audio.resume();
    audio.uiConfirm();
    startMatch(FIGHTERS[s.p1].id, FIGHTERS[s.p2].id, STAGES[s.stage].id, s.mode, s.aiLevel);
  }
}

function stepFightScreen() {
  if (input.menuPressed('pause') && !game.helpOpen) {
    input.menuConsume('pause');
    game.paused = !game.paused;
    return;
  }
  if (game.paused) {
    if (input.anyPressed(['KeyQ'])) {
      game.paused = false;
      game.screen = 'select';
    }
    if (input.anyPressed(['KeyM'])) {
      game.muted = !game.muted;
      audio.setEnabled(!game.muted);
    }
    return;
  }
  const [pad1, pad2] = padsForFight();
  stepMatch(pad1, pad2);
}

function stepMatchEnd() {
  if (input.menuPressed('confirm')) {
    input.menuConsume('confirm');
    const s = game.select;
    startMatch(FIGHTERS[s.p1].id, FIGHTERS[s.p2].id, STAGES[s.stage].id, s.mode, s.aiLevel);
  } else if (input.menuPressed('back')) {
    input.menuConsume('back');
    game.screen = 'select';
  }
}

function stepGame() {
  game.tick++;
  game.clock++;
  input.advanceTick();
  if (game.helpOpen) {
    if (input.menuPressed('back') || input.menuPressed('confirm')) {
      input.menuConsume('back');
      input.menuConsume('confirm');
      game.helpOpen = false;
    }
    return;
  }
  if (game.hitStop > 0) {
    game.hitStop--;
    particles.step();
    return;
  }
  if (game.screen === 'title') stepTitle();
  else if (game.screen === 'select') stepSelect();
  else if (game.screen === 'fight') stepFightScreen();
  else if (game.screen === 'matchEnd') stepMatchEnd();

  particles.step();
  if (game.match && game.tick % 5 === 0) particles.ambient(game.match.stage.ambient, VIEW.width, VIEW.groundY);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - 0.7);
}

function render() {
  ctx.save();
  if (game.shake > 0) {
    const sx = (Math.random() - 0.5) * game.shake * 2;
    const sy = (Math.random() - 0.5) * game.shake * 1.4;
    ctx.translate(sx, sy);
  }
  const m = game.match;
  if (m) {
    drawStage(ctx, m.stage, m.cameraX, game.clock);
    for (const proj of m.projectiles) drawProjectile(ctx, proj, game.clock);
    const order = m.fighters[0].y <= m.fighters[1].y ? [0, 1] : [1, 0];
    for (const i of order) drawFighter(ctx, m.fighters[i], game.clock, m.fighters[1 - i]);
    particles.draw(ctx);
    if (game.screen === 'fight' || game.screen === 'matchEnd') drawHud(ctx, m);
    if (m.phase === 'intro' && game.screen === 'fight') {
      const label = m.phaseTick < 45 ? `ROUND ${m.round}` : 'FIGHT!';
      drawBanner(ctx, label, m.phaseTick < 45 ? `${m.fighters[0].def.name} vs ${m.fighters[1].def.name}` : '', 1);
    }
    if (m.phase === 'roundEnd' && game.screen === 'fight') {
      const w = m.roundWinnerSide;
      const loser = w === 0 ? m.fighters[1] : m.fighters[0];
      drawBanner(ctx, loser.ko ? 'K.O.!' : 'TIME!', w >= 0 ? `${m.fighters[w].def.name} takes the round` : 'Round drawn', 1);
    }
  } else {
    ctx.fillStyle = '#101820';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();

  if (game.screen === 'title') drawTitleScreen(ctx, game.clock, true);
  else if (game.screen === 'select') drawSelectScreen(ctx, game.select, FIGHTERS, STAGES);
  else if (game.screen === 'matchEnd' && m) drawMatchEnd(ctx, m);
  if (game.paused && game.screen === 'fight') drawPauseOverlay(ctx);
  if (game.helpOpen) drawHelpOverlay(ctx);
}

// ---- staged screenshots -------------------------------------------------
function setupShot(name) {
  game.shotName = name;
  const p1Id = params.p1 || FIGHTERS[0].id;
  const p2Id = params.p2 || FIGHTERS[1].id;
  game.select.p1 = fighterIndexById(p1Id);
  game.select.p2 = fighterIndexById(p2Id);
  game.select.stage = params.stage ? Math.max(0, STAGES.findIndex((s) => s.id === params.stage)) : (name === 'special' ? 1 : 0);
  if (name === 'select') {
    game.screen = 'select';
    game.shotFrozen = true;
    return;
  }
  startMatch(p1Id, p2Id, STAGES[game.select.stage].id, 'versus');
  game.match.phase = 'fight';
  game.match.phaseTick = 0;
  // Stage the fighters at fighting distance so scripted attacks connect
  // inside their declared ranges instead of whiffing across the stage.
  if (name === 'cover') {
    // Striking distance: both heavies reach, torsos stay distinct.
    game.match.fighters[0].x = 588;
    game.match.fighters[1].x = 692;
  } else if (name !== 'special') {
    game.match.fighters[0].x = 500;
    game.match.fighters[1].x = 760;
  }
  game.match.timeLeftTicks = 47 * 60;
  game.match.fighters[0].meter = 45;
  game.match.fighters[1].meter = 35;
  const script = shotScript(name);
  if (script.grantMeter) {
    game.match.fighters[0].meter = script.grantMeter;
    game.match.fighters[1].meter = 40;
  }
  if (script.p2Health) game.match.fighters[1].health = script.p2Health;
  if (script.p1Wins) game.match.fighters[0].wins = script.p1Wins;
  for (let t = 0; t < script.ticks; t++) {
    game.tick++;
    game.clock++;
    const events = [];
    stepBodies(padFromScript(script.p1, t), padFromScript(script.p2, t), events);
    handleEvents(events);
    particles.step();
    game.hitStop = 0;
    game.shake = 0;
  }
  if (name === 'winner') {
    const winner = roundWinner(game.match.fighters[0], game.match.fighters[1], game.match.timeLeftTicks);
    if (winner === null) {
      game.match.fighters[1].health = 0;
      game.match.fighters[1].ko = true;
      game.match.fighters[1].state = 'ko';
    }
    game.match.roundWinnerSide = 0;
    game.match.fighters[0].wins = Math.max(game.match.fighters[0].wins, 1);
    game.match.phase = 'roundEnd';
    game.match.phaseTick = 40;
    particles.koBurst(game.match.fighters[1].x, game.match.fighters[1].y - 110);
    for (let i = 0; i < 6; i++) particles.step();
  }
  game.shotFrozen = true;
}

if (isShotName(params.shot)) {
  setupShot(params.shot);
} else if (params.demo) {
  game.demo = true;
  game.demoDrivers = createDemoDrivers(params.seed);
  startMatch(FIGHTERS[0].id, FIGHTERS[2].id, STAGES[0].id, 'demo');
  game.screen = 'fight';
} else {
  startDemo();
}

canvas.addEventListener('pointerdown', () => {
  audio.resume();
  if (game.screen === 'title') {
    game.demo = false;
    game.screen = 'select';
  } else if (game.screen === 'select') {
    const s = game.select;
    startMatch(FIGHTERS[s.p1].id, FIGHTERS[s.p2].id, STAGES[s.stage].id, s.mode, s.aiLevel);
  } else if (game.screen === 'matchEnd') {
    const s = game.select;
    startMatch(FIGHTERS[s.p1].id, FIGHTERS[s.p2].id, STAGES[s.stage].id, s.mode, s.aiLevel);
  }
});

let lastTime = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(now - lastTime, TICK.maxFrameMs);
  lastTime = now;
  if (game.shotFrozen) {
    render();
    return;
  }
  accumulator += elapsed;
  const stepMs = 1000 / TICK.hz;
  while (accumulator >= stepMs) {
    stepGame();
    accumulator -= stepMs;
  }
  render();
}
requestAnimationFrame(frame);

window.__shorefall = { game, startMatch, FIGHTERS, STAGES };
