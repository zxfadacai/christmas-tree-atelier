import { createScene } from './third_party/card-engine/scene.js';
import { createStage } from './third_party/paint-card/renderer/stage.js';
import { defOf } from './third_party/paint-card/renderer/page.js';

const HAND = 'LetterHand, LetterEnglish, "Kaiti SC", "STKaiti", cursive';
const FONT_STACKS = {
  hand: HAND,
  kai: 'LetterKai, "Kaiti SC", "STKaiti", cursive',
  xiao: 'LetterXiao, "Kaiti SC", "STKaiti", cursive',
  yozai: 'LetterYozai, "Kaiti SC", "STKaiti", cursive',
};
const letterStack = (id) => FONT_STACKS[id] || HAND;

function imageOf(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('这张画没有读出来'));
    image.src = src;
  });
}

// Own one card stage across two card families:
// - paper-cut: the existing 3d-card-master engine (four wintry paper cards)
// - paint: Ann Nguyen's oil-on-paper renderer (four painted cards)
// Only one engine is alive at a time; both use the same card state and gift flow.
export class CardHost {
  constructor(canvas, readState, artData, onFlip, onFailure, paintData) {
    this.canvas = canvas;
    this.stage = canvas.parentElement;
    this.readState = readState;
    this.artData = artData;
    this.paintData = paintData || { cards: {} };
    this.onFlip = onFlip;
    this.onFailure = onFailure;
    this.onOpenState = null;
    this.active = false;
    this.open = false;
    this.pending = false;
    this.failed = new Set();
    this.mode = null;
    this.error = null;
    this._paintReady = false;
    this.paintFont = null;

    this.paperCanvas = canvas;
    this.paperCanvas.dataset.engine = 'paper';
    this.paintCanvas = canvas.cloneNode(false);
    this.paintCanvas.id = 'paint-gl';
    this.paintCanvas.dataset.engine = 'paint';
    this.paintCanvas.setAttribute('aria-label', '油画贺卡，拖动可倾斜，回车打开或合上');
    this.paintCanvas.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      this.onFlip(true);
    });
    this.paintCanvas.style.display = 'none';
    this.stage.append(this.paintCanvas);

    this.bindPaperPointer();
  }

  bindPaperPointer() {
    const canvas = this.paperCanvas;
    canvas.addEventListener('pointermove', (e) => {
      if (this.mode !== 'paper' || !this.engine) return;
      const now = performance.now();
      const last = this.pointer || { x: e.clientX, y: e.clientY, t: now - 16 };
      const dt = Math.max(0.008, (now - last.t) / 1000);
      const vx = (e.clientX - last.x) / dt;
      const vy = (e.clientY - last.y) / dt;
      this.pointer = { x: e.clientX, y: e.clientY, t: now, vx, vy };
      const over = this.engine.hitCard(e.clientX, e.clientY);
      this.engine.setPointer(e.clientX, e.clientY, over, vx, vy);
      if (this.drag) {
        const dx = e.clientX - this.drag.x;
        const dy = e.clientY - this.drag.y;
        if (Math.hypot(dx, dy) > 5) this.drag.moved = true;
        this.engine.setOrbit(this.drag.orbit.x + dy * 0.0025, this.drag.orbit.y + dx * 0.0035, true);
      }
    });
    canvas.addEventListener('pointerleave', () => {
      if (this.mode !== 'paper') return;
      if (!this.drag) {
        this.engine?.setPointer(0, 0, false);
        this.pointer = null;
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'paper') return;
      if (!this.engine?.hitCard(e.clientX, e.clientY)) return;
      this.drag = { x: e.clientX, y: e.clientY, orbit: this.engine.getOrbit(), moved: false };
      canvas.setPointerCapture(e.pointerId);
    });
    const release = (e) => {
      if (this.mode !== 'paper') return;
      const drag = this.drag;
      this.drag = null;
      if (!drag) return;
      if (drag.moved) this.engine?.releaseOrbit(this.pointer?.vx || 0, this.pointer?.vy || 0);
      else if (e.type === 'pointerup') this.onFlip(false);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('keydown', (e) => {
      if (this.mode !== 'paper') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.onFlip(true);
      }
      if (['ArrowLeft', 'ArrowRight'].includes(e.key) && this.engine) {
        e.preventDefault();
        const orbit = this.engine.getOrbit();
        this.engine.setOrbit(orbit.x, orbit.y + (e.key === 'ArrowLeft' ? -0.08 : 0.08), false);
      }
    });
  }

  show(mode) {
    this.paperCanvas.style.display = mode === 'paper' ? 'block' : 'none';
    this.paintCanvas.style.display = mode === 'paint' ? 'block' : 'none';
  }

  dropEngines() {
    clearTimeout(this.textTimer);
    this.engine?.dispose();
    this.drag = null;
    this.pointer = null;
    this.engine = null;
    this.paintStage = null;
    this.key = null;
    this.paintKey = null;
    this.paintTextKey = '';
    this._paintReady = false;
    this.stage.classList.remove('gl-ready');
    this.show(null);
  }

  update() {
    const state = this.readState();
    const wanted = state.cover;
    if (this.wanted !== wanted) { this.error = null; this.failed.delete(wanted); }
    this.wanted = wanted;
    const paper = this.artData.layouts[wanted];
    const paint = this.paintData.cards[wanted];
    if (!paper && !paint) {
      this.dropEngines();
      this.mode = null;
      return;
    }
    const mode = paper ? 'paper' : 'paint';
    if (this.mode !== mode) {
      this.dropEngines();
      // a paint build still in flight must not land on the paper stage
      this.paintToken = (this.paintToken || 0) + 1;
      this.mode = mode;
      this.stage.dataset.engine = mode;
      this.show(mode);
    }
    if (mode === 'paper') this.updatePaper(state, wanted);
    else this.updatePaint(state, wanted);
  }

  updatePaper(state, wanted) {
    if (!this.artData.layouts[wanted]) return;
    if (this.key === wanted && this.engine) {
      const textKey = JSON.stringify([state.recipient, state.title, state.message, state.sender, state.date, state.letterFont]);
      if (this.textKey !== textKey) {
        this.textKey = textKey;
        clearTimeout(this.textTimer);
        this.textTimer = setTimeout(() => this.engine?.updateCard(this.readState()), 40);
      }
      this.engine.setPaperDepth(state.paperDepth);
      this.stage.classList.add('gl-ready');
      this.engine.setActive(this.active);
    } else if (this.active && !this.pending && !this.failed.has(wanted)) {
      this.initializePaper();
    }
  }

  async initializePaper() {
    this.pending = true;
    this.error = null;
    this.stage.classList.remove('gl-ready');
    const key = this.wanted;
    try {
        const layout = this.artData.layouts[key];
        this.engine?.dispose?.();
        this.engine = null;
        this.key = null;
        const engine = await createScene(this.paperCanvas, { ...this.readState() }, {
          layout,
          files: this.artData.files,
          manifest: { entries: layout.materials },
          bakedPrefix: '/assets/cards/' + key + '/baked/',
          titleColor: key === 'gift-atelier' ? '#f5e3c1' : '#355347',
        });
        if (!this.active || key !== this.wanted) {
          engine.dispose();
          return;
        }
        this.engine = engine;
        this.key = key;
        this.textKey = '';
        engine.setOpen(this.open, true);
        engine.setPaperDepth(this.readState().paperDepth);
        engine.setActive(this.active);
        this.stage.classList.add('gl-ready');
    } catch (error) {
      if (!this.active || key !== this.wanted) return;
      this.failed.add(key);
      this.stage.classList.remove('gl-ready');
      this.error = String(error.message);
      this.onFailure?.(error);
    } finally {
      this.pending = false;
      if (this.active) this.update();
    }
  }

  updatePaint(state, wanted) {
    const spec = this.paintData.cards[wanted];
    if (!spec) return;
    const textKey = JSON.stringify([wanted, state.recipient, state.title, state.message, state.sender, state.date, state.letterFont]);
    if (this.failed.has(wanted)) return;
    if (this.paintFont && this.paintFont !== (state.letterFont || 'hand')) {
      this.paintStage?.dispose?.();
      this.paintStage = this.engine = null;
      this.paintKey = null;
      this._paintReady = false;
    }
    this.paintFont = state.letterFont || 'hand';
    if (this.paintStage && this.paintKey === wanted) {
      if (this.paintTextKey !== textKey) {
        if (!this._paintReady) return;
        this.paintStage.setLetter(state);
        this.paintTextKey = textKey;
      }
    } else if (this.active && !this.pending && !this.failed.has(wanted)) {
      this.initializePaint();
    }
  }

  async initializePaint() {
    if (!this.active) return;
    const wanted = this.wanted;
    const spec = this.paintData.cards[wanted];
    if (!spec) return;
    const token = (this.paintToken = (this.paintToken || 0) + 1);
    this.pending = true;
    this.error = null;
    this.stage.classList.remove('gl-ready');
    this._paintReady = false;
    try {
      this.paintStage?.dispose?.();
      this.paintStage = this.engine = null;
      const image = await imageOf(spec.image);
      if (token !== this.paintToken || !this.active || this.mode !== 'paint') return;
      const state = this.readState();
      const card = {
        ...spec,
        shape: 'portrait',
        message: state.message,
        // the same four readings a paper-cut card shows inside: who it's for, its title, the name
        // it's signed with and the date
        greeting: state.recipient ? state.recipient + '：' : '',
        title: state.title,
        sender: state.sender,
        date: state.date,
        alt: spec.alt || spec.name,
        signature: state.sender || undefined,
        back: [spec.name, 'Merry Christmas'],
      };
      const def = defOf(card, 0, image);
      const stage = createStage(this.paintCanvas, {
        cards: [def],
        fonts: { hand: letterStack(state.letterFont) },
        autoplay: false,
        lift: 0.04,
        gallery: true,
        // a hand on the card tilts it and a tap opens it, the way the paper-cut cards behave
        spin: false,
        getPaused: () => false,
        onIndex: () => {},
        onOpen: (open) => {
          this.open = open;
          this.onOpenState?.(open);
        },
        onSide: () => {},
        onReady: () => {
          if (token !== this.paintToken || !this.active || wanted !== this.wanted || this.mode !== 'paint') return;
          this._paintReady = true;
          this.updatePaint(this.readState(), wanted);
          this.stage.classList.add('gl-ready');
          this.show('paint');
          stage.setOpen(this.open, true);
        },
        onProgress: () => {},
        onFail: (error) => {
          if (token !== this.paintToken || !this.active || wanted !== this.wanted) return;
          this.failed.add(wanted);
          this.error = String(error?.message || error || '这张画没有渲染出来');
          this._paintReady = false;
          this.stage.classList.remove('gl-ready');
          this.onFailure?.(error);
        },
      });
      this.paintStage = stage;
      this.paintKey = wanted;
      this.paintTextKey = JSON.stringify([wanted, state.recipient, state.title, state.message, state.sender, state.date, state.letterFont]);
      this.engine = stage;
      stage.setOpen(this.open, true);
    } catch (error) {
      if (!this.active || wanted !== this.wanted) return;
      this.failed.add(wanted);
      this.error = String(error.message || error);
      this.stage.classList.remove('gl-ready');
      this.onFailure?.(error);
    } finally {
      this.pending = false;
      if (this.active && this.wanted !== wanted) this.update();
    }
  }

  setActive(value) {
    this.active = !!value;
    if (!value) {
      this.dropEngines();
      return;
    }
    this.show(this.mode);
    this.update();
    this.engine?.setActive?.(true);
  }

  setOpen(value, instant = false) {
    this.open = value;
    if (this.mode === 'paint') this.paintStage?.setOpen(value, instant);
    else this.engine?.setOpen(value, instant);
  }

  resize() {
    if (this.mode === 'paint') this.paintStage?.resize?.();
    else this.engine?.resize?.();
  }

  capture(w, h) {
    if (!this.ready) return null;
    return this.mode === 'paint' ? this.paintStage?.capture(w, h) : this.engine?.capture(w, h);
  }

  getPresentation() {
    if (this.mode === 'paint') return this.paintStage?.getPresentation?.() || null;
    return this.engine?.getPresentation?.() || null;
  }

  get ready() {
    if (this.mode === 'paper') {
      return Boolean(this.engine && this.key === this.wanted && this.stage.classList.contains('gl-ready'));
    }
    if (this.mode === 'paint') return Boolean(this.paintStage && this.paintKey === this.wanted && this._paintReady);
    return false;
  }

  getStats() {
    return {
      ready: this.ready,
      pending: this.pending,
      mode: this.mode,
      key: this.mode === 'paint' ? this.paintKey : this.key,
      presentation: this.getPresentation(),
      error: this.error || null,
      ...(this.mode === 'paint' ? { engine: 'paint' } : this.engine?.getStats?.()),
    };
  }
}
