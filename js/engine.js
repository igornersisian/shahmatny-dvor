/* Обёртка над любым UCI-движком. Поменять движок = поменять файлы в engine/ и список KINDS. */
(function (D) {
  'use strict';
  // при равной оценке движок иногда превращает пешку в ладью; людям показываем ферзя, если это не пат
  function tidy(fen, l) {
    if (l.mate != null || !/[rb]$/.test(l.pv[0]) || l.pv[0].length !== 5) return l;
    const c = new Chess(fen), u = l.pv[0].slice(0, 4) + 'q'; D.mv(c, u);
    return c.isStalemate() ? l : { ...l, pv: [u] };
  }
  class Engine {
    constructor(port) { // port: {post(line), on(fn)}
      this.port = port; this.q = []; this.job = null; this.waiters = [];
      port.on(l => String(l).split('\n').forEach(x => this.line(x.trim())));
    }
    init() {
      return new Promise((ok, no) => {
        const t = setTimeout(() => no(new Error('engine timeout')), this.port.timeout || 30000);
        this.waiters.push([/^uciok/, () => { this.port.post('isready'); }]);
        this.waiters.push([/^readyok/, () => { clearTimeout(t); ok(this); }]);
        if (this.port.onerror) this.port.onerror(e => { clearTimeout(t); no(e); });
        this.port.post('uci');
      });
    }
    line(l) {
      const w = this.waiters.findIndex(([re]) => re.test(l));
      if (w > -1) { const [, f] = this.waiters.splice(w, 1)[0]; f(); return; }
      const j = this.job; if (!j) return;
      if (l.startsWith('info ') && l.includes(' pv ') && !/ (upper|lower)bound/.test(l)) {
        const m = l.match(/ depth (\d+).*? multipv (\d+).*? score (cp|mate) (-?\d+).* pv (.+)$/);
        if (m) {
          j.lines[+m[2] - 1] = { depth: +m[1], cp: m[3] === 'cp' ? +m[4] : null, mate: m[3] === 'mate' ? +m[4] : null, pv: m[5].split(' ') };
        }
      } else if (l.startsWith('bestmove')) {
        this.job = null;
        if (j.requeue) { j.requeue = false; j.lines = []; this.q.push(j); }
        else j.ok({ lines: j.lines.filter(Boolean).map(l => tidy(j.fen, l)), depth: j.lines[0] ? j.lines[0].depth : 0 });
        this.next();
      }
    }
    /* prio: больше = важнее. Важная задача прерывает фоновую, та потом считается заново. */
    analyse(fen, o = {}) {
      return new Promise(ok => {
        this.q.push({ fen, nodes: 120000, multipv: 1, prio: 0, ...o, ok, lines: [] });
        if (this.job && !this.job.requeue && (o.prio || 0) > this.job.prio) { this.job.requeue = true; this.port.post('stop'); }
        this.next();
      });
    }
    next() {
      if (this.job || !this.q.length) return;
      let k = 0; this.q.forEach((x, i) => { if (x.prio > this.q[k].prio) k = i; });
      const j = this.job = this.q.splice(k, 1)[0];
      this.port.post('setoption name MultiPV value ' + j.multipv);
      this.port.post('position fen ' + j.fen);
      this.port.post('go ' + (j.depth ? 'depth ' + j.depth + (j.cap ? ' nodes ' + j.cap : '') : 'nodes ' + j.nodes));
    }
    drop(prio) { // забыть фоновые задачи (новая партия)
      this.q = this.q.filter(x => x.prio !== prio || (x.ok({ lines: [], depth: 0, dropped: true }), false));
    }
  }
  function port(w) {
    const p = { post: l => w.postMessage(l), on: f => { w.onmessage = e => f(e.data); }, onerror: f => { w.onerror = e => { e.preventDefault && e.preventDefault(); f(new Error(e.message || 'worker error')); }; }, kill: () => w.terminate() };
    return p;
  }
  async function blobWorker() { // если обычный воркер в рамке страницы запрещён
    const [js, bin] = await Promise.all([fetch('engine/stockfish.js').then(r => r.text()), D.wasmBytes()]);
    let s = ''; for (let i = 0; i < bin.length; i += 32768) s += String.fromCharCode.apply(null, bin.subarray(i, i + 32768));
    const pre = `{const s=atob("${btoa(s)}"),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);self.fetch=async()=>new Response(u,{headers:{"Content-Type":"application/wasm"}})}\n`;
    return new Worker(URL.createObjectURL(new Blob([pre, js], { type: 'text/javascript' })));
  }
  D.wasmBytes = () => fetch('engine/stockfish.wasm').then(r => { if (!r.ok) throw new Error('wasm ' + r.status); return r.arrayBuffer(); }).then(b => new Uint8Array(b));
  /* Обычный способ, запасной для строгих рамок страницы и медленный без WebAssembly */
  const abs = p => new URL(p, document.baseURI).href;
  const KINDS = [
    async () => new Worker('engine/stockfish.js#' + encodeURIComponent(abs('engine/stockfish.wasm'))),
    blobWorker,
    async () => new Worker('engine/stockfish-asm.js')
  ];
  D.Engine = Engine;
  D.loadEngine = async function () {
    let err;
    for (const make of KINDS) {
      let p;
      try { p = port(await make()); return await new Engine(p).init(); }
      catch (e) { err = e; try { p && p.kill(); } catch (_) {} }
    }
    throw err;
  };
})(globalThis.D = globalThis.D || {});
