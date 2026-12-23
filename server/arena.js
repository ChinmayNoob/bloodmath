// The 1v1 server. It pairs players, deals the questions' seed, checks every answer with the same Blood
// code the game runs, and keeps the score. Nothing is stored: a player exists while their socket is open.
import { DurableObject } from 'cloudflare:workers';
import core from './bloodmath.wasm';

const COUNTDOWN = 4000, LENGTH = 60000, GRACE = 1500, READY = 2500;
const FASTEST = 250;                 // nobody keeps up more than four answers a second; short bursts are just the network
const HOSTS = /^(bloodmath\.chinmay\.fyi|bloodmath\.chinmaypvt04\.workers\.dev|chinmaynoob\.github\.io|localhost|127\.0\.0\.1)$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/trailer.mp4') return part(request, env);
    if (url.pathname !== '/arena') return env.ASSETS.fetch(request);
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('This address is for the game.', { status: 426 });
    let from = '';
    try { from = new URL(request.headers.get('Origin')).hostname; } catch {}
    if (!HOSTS.test(from)) return new Response('Not from here.', { status: 403 });
    return env.ARENA.get(env.ARENA.idFromName('arena')).fetch(request);
  },
};

// Safari plays a video only from a server that can send part of a file, and Cloudflare's static files cannot.
async function part(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const whole = await env.ASSETS.fetch(new Request(request.url)), headers = new Headers(whole.headers), head = request.method === 'HEAD';
  if (whole.status !== 200) return whole;
  headers.set('Accept-Ranges', 'bytes');
  const want = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? ''), same = request.headers.get('If-Range');
  if (!want || (!want[1] && !want[2]) || (same && same !== headers.get('ETag'))) return new Response(head ? null : whole.body, { headers });
  const file = await whole.arrayBuffer(), size = file.byteLength;
  const from = want[1] ? +want[1] : Math.max(0, size - want[2]), to = want[1] && want[2] ? Math.min(+want[2], size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  headers.set('Content-Range', `bytes ${from}-${to}/${size}`);
  headers.set('Content-Length', to - from + 1);
  return new Response(head ? null : file.slice(from, to + 1), { status: 206, headers });
}

const clean = s => String(s ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 16) || 'Player';

export class Arena extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const e = this.core = new WebAssembly.Instance(core, {}).exports;
    e.__wasm_call_ctors?.();
    this.q = e.blood_alloc(16, 16) >>> 0;
    this.countTimer = null;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  // Each socket carries its own player, so the server can sleep between messages without forgetting anyone.
  sockets() { return this.ctx.getWebSockets().filter(w => w.readyState === 1); }
  get(ws) { return ws.deserializeAttachment(); }
  set(ws, p) { ws.serializeAttachment(p); }
  tell(ws, m) { try { ws.send(JSON.stringify(m)); } catch {} }
  other(ws, p) { return p.duel && this.sockets().find(w => w !== ws && this.get(w)?.duel?.id === p.duel.id); }

  async fetch(request) {
    const ip = request.headers.get('CF-Connecting-IP') ?? '', all = this.sockets();
    if (all.length >= 2000 || all.filter(w => this.get(w)?.ip === ip).length >= 12) return new Response('Full', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    this.set(server, { ip, st: 'idle', nick: 'Player', since: 0, at: Date.now(), burst: 0, duel: null });
    this.count();
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, raw) {
    const p = this.get(ws), now = Date.now();
    if (!p) return;
    // A steady trickle is play; a flood is not.
    p.burst = Math.max(0, p.burst - (now - p.at) / 100) + 1; p.at = now;
    if (typeof raw !== 'string' || raw.length > 400 || p.burst > 60) return ws.close(1008, 'too much');
    let m; try { m = JSON.parse(raw); } catch { m = null; }
    if (m && typeof m === 'object') {
      if (m.t === 'seek') { this.leave(ws, p); p.st = 'seek'; p.nick = clean(m.nick); p.code = /^[a-z0-9]{4,12}$/.test(m.code) ? m.code : ''; p.since = now; this.set(ws, p); this.pair(); this.count(); return; }
      if (m.t === 'idle') { this.leave(ws, p); p.st = 'idle'; this.set(ws, p); this.count(); return; }
      if (m.t === 'ready' && p.duel && !p.duel.start) { p.duel.ready = true; this.set(ws, p); this.begin(ws, p); return; }
      if (m.t === 'play' && p.duel?.start) { this.play(ws, p, m, now); return; }
      if (m.t === 'done' && p.duel?.start && now > p.duel.start + LENGTH - GRACE) { p.duel.done = true; this.set(ws, p); this.settle(p.duel.id, false); return; }
    }
    this.set(ws, p);
  }

  /** Longest waiting first, and friends who share a link's code only with each other. Both must say they are ready, so nobody is matched with a dead tab. */
  pair() {
    const line = this.sockets().map(ws => ({ ws, p: this.get(ws) })).filter(x => x.p?.st === 'seek').sort((a, b) => a.p.since - b.p.since);
    const seats = new Map();
    for (const x of line) {
      const code = x.p.code ?? '', first = seats.get(code);
      if (!first) { seats.set(code, x); continue; }
      seats.delete(code);
      const two = [first, x], id = crypto.randomUUID(), seed = crypto.getRandomValues(new Uint32Array(1))[0];
      for (const x of two) {
        x.p.st = 'duel';
        x.p.duel = { id, seed, start: 0, ready: false, i: 0, last: null, s: 0, done: false };
        this.set(x.ws, x.p); this.tell(x.ws, { t: 'match', id });
      }
      setTimeout(() => this.expire(id), READY);
    }
  }
  expire(id) {
    const both = this.sockets().map(ws => ({ ws, p: this.get(ws) })).filter(x => x.p?.duel?.id === id);
    if (!both.length || both.some(x => x.p.duel.start)) return;
    for (const { ws, p } of both) { p.st = p.duel.ready ? 'seek' : 'idle'; p.duel = null; this.set(ws, p); this.tell(ws, { t: p.st === 'seek' ? 'again' : 'asleep' }); }
    this.pair(); this.count();
  }
  begin(ws, p) {
    const o = this.other(ws, p), op = o && this.get(o);
    if (!op?.duel.ready) return;
    const start = Date.now() + COUNTDOWN;
    for (const [w, me, them] of [[ws, p, op], [o, op, p]]) { me.duel.start = start; this.set(w, me); this.tell(w, { t: 'go', id: me.duel.id, seed: me.duel.seed, name: them.nick }); }
    setTimeout(() => this.settle(p.duel.id, true), COUNTDOWN + LENGTH + GRACE * 2);
  }

  deal(d) {
    const v = new Int32Array(this.core.memory.buffer, this.q, 4), l = d.last ?? [0, 0, 0, 0];
    v.set(l);
    this.core.bloodmath_problem(d.seed, d.i, 15, this.q, 4);
    return [...new Int32Array(this.core.memory.buffer, this.q, 4)];
  }
  play(ws, p, m, now) {
    const d = p.duel, t = now - d.start;
    if ('v' in m && !d.done && t > -GRACE && t < LENGTH + GRACE && d.s < (t + GRACE) / FASTEST + 4) {
      const q = this.deal(d);
      if (m.i === d.i && m.v === q[3]) { d.s++; d.i++; d.last = q; }
      else this.tell(ws, { t: 'wrong', i: d.i, s: d.s });
    }
    this.set(ws, p);
    const o = this.other(ws, p);
    if (o) this.tell(o, { t: 'them', s: d.s });
  }
  settle(id, force) {
    const both = this.sockets().map(ws => ({ ws, p: this.get(ws) })).filter(x => x.p?.duel?.id === id);
    if (both.length < 2 || !force && !both.every(x => x.p.duel.done)) return;
    const [a, b] = both;
    this.tell(a.ws, { t: 'end', you: a.p.duel.s, them: b.p.duel.s }); this.tell(b.ws, { t: 'end', you: b.p.duel.s, them: a.p.duel.s });
    for (const { ws, p } of both) { p.st = 'idle'; p.duel = null; this.set(ws, p); }
    this.count();
  }

  leave(ws, p) {
    const o = this.other(ws, p);
    if (o) { const op = this.get(o), started = op.duel.start; op.duel = null; op.st = started ? 'idle' : 'seek'; this.set(o, op); this.tell(o, { t: started ? 'left' : 'again' }); if (!started) setTimeout(() => this.pair(), 0); }
    p.duel = null;
  }
  webSocketClose(ws) { const p = this.get(ws); if (p) { this.leave(ws, p); this.set(ws, { ...p, st: 'gone', duel: null }); } this.count(); }
  webSocketError(ws) { this.webSocketClose(ws); }

  /** Tells everyone how busy it is, at most four times a second. */
  count() {
    this.countTimer ??= setTimeout(() => {
      this.countTimer = null;
      const all = this.sockets(), open = w => this.get(w)?.st === 'seek' && !this.get(w).code, waiting = all.filter(open).length;
      for (const ws of all) this.tell(ws, { t: 'count', here: all.length, waiting: waiting - (open(ws) ? 1 : 0) });
    }, 250);
  }
}
