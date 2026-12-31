/**
 * ============================================================================
 *  A LITTLE SURPRISE FOR YOU — MAIN APPLICATION ORCHESTRATOR
 * ============================================================================
 */

import { SITE_CONFIG } from './config.js';
import { AmbientCanvasEngine } from './particles.js';
import { MusicController } from './music.js';
import { SceneChoreographer } from './animations.js';

const SCENE_CANVAS_MODES = [
  'intro',
  'heart',
  'photo1',
  'letter',
  'petals',
  'fireworks',
  'finale',
];

class SurpriseExperience {
  constructor() {
    this.currentIndex = 0;
    this.isTransitioning = false;
    this.isUnlocked = false;
    this.countdownInterval = null;
    this.hasCelebratedMidnight = false;

    this.scenes = Array.from(document.querySelectorAll('.scene'));
    this.progressNav = document.getElementById('scene-progress');
    this.progressDots = Array.from(document.querySelectorAll('.progress-dot'));

    this.canvas = document.getElementById('ambient-canvas');
    this.canvasEngine = new AmbientCanvasEngine(this.canvas);
    this.choreographer = new SceneChoreographer(SITE_CONFIG);
    this.music = new MusicController(SITE_CONFIG.assets.music, {
      toggleBtn: document.getElementById('btn-music-toggle'),
      statusLabel: document.getElementById('music-status-label'),
      toastEl: document.getElementById('music-toast'),
    });

    this._hydrateFromConfig();
    this._setupPhotos();
    this._bindEvents();
    this._start();
  }

  /* ------------------------------------------------------------------------
     HYDRATE TEXT & ASSETS FROM SITE_CONFIG
  ------------------------------------------------------------------------ */

  _hydrateFromConfig() {
    document.title = SITE_CONFIG.title;

    // Scene 01
    const introTitle = document.getElementById('intro-main-title');
    if (introTitle) {
      introTitle.innerHTML = this._formatHeartAccent(SITE_CONFIG.intro.title);
    }
    const ctaText = document.getElementById('intro-cta-text');
    if (ctaText) ctaText.textContent = SITE_CONFIG.intro.ctaLabel;

    // Scene 02
    const heartLine1 = document.getElementById('heart-line-1');
    const heartLine2 = document.getElementById('heart-line-2');
    if (heartLine1) heartLine1.textContent = SITE_CONFIG.heartReveal.line1;
    if (heartLine2) heartLine2.textContent = SITE_CONFIG.heartReveal.line2;

    // Scene 03
    const p1 = SITE_CONFIG.assets.photo1;
    this._setText('photo-1-caption', p1.caption);
    this._setText('photo-1-placeholder-title', p1.placeholderTitle);
    this._setText('photo-1-placeholder-hint', p1.placeholderHint);

    // Scene 04
    this._setText('letter-kicker', SITE_CONFIG.letter.label);

    // Scene 05
    const p2 = SITE_CONFIG.assets.photo2;
    this._setText('photo-2-caption', p2.caption);
    this._setText('photo-2-placeholder-title', p2.placeholderTitle);
    this._setText('photo-2-placeholder-hint', p2.placeholderHint);

    // Scene 06
    this._setText('newyear-goodbye', SITE_CONFIG.celebration.goodbyeText);
    this._setText('newyear-hello', SITE_CONFIG.celebration.helloText);
    this._setText('countdown-label', SITE_CONFIG.celebration.countdownLabel);
    this._setText('newyear-arrived', SITE_CONFIG.celebration.arrivedSubtitle);
    this._setText('newyear-tap-hint', SITE_CONFIG.celebration.tapHint);

    // Scene 07
    const finaleHeading = document.getElementById('finale-heading');
    if (finaleHeading) {
      finaleHeading.innerHTML = this._formatHeartAccent(SITE_CONFIG.finale.heading);
    }
    const finaleMsg = document.getElementById('finale-message');
    if (finaleMsg && Array.isArray(SITE_CONFIG.finale.paragraphs)) {
      finaleMsg.innerHTML = '';
      SITE_CONFIG.finale.paragraphs.forEach((line, idx) => {
        const p = document.createElement('p');
        p.className =
          idx === SITE_CONFIG.finale.paragraphs.length - 1
            ? 'finale-line finale-line--emphasis'
            : 'finale-line';
        p.textContent = line.replace(/ ❤️/g, '\u00A0❤️');
        finaleMsg.appendChild(p);
      });
    }
    this._setText('finale-signature', SITE_CONFIG.finale.footer.replace(/ ❤️/g, '\u00A0❤️'));

    const promise = SITE_CONFIG.finale.promise;
    if (promise) {
      this._setText('finale-promise-kicker', promise.kicker);
      const promiseQuestion = document.getElementById('finale-promise-question');
      if (promiseQuestion && typeof promise.question === 'string') {
        promiseQuestion.innerHTML = this._formatHeartAccent(promise.question);
      }
      const replyInput = document.getElementById('finale-reply-input');
      if (replyInput && typeof promise.placeholder === 'string') {
        replyInput.placeholder = promise.placeholder;
      }
      this._setText('btn-whatsapp-label', promise.buttonLabel);
    }
  }

  _setText(id, text) {
    const el = document.getElementById(id);
    if (el && typeof text === 'string') el.textContent = text;
  }

  _formatHeartAccent(str) {
    // Safely escape text while wrapping trailing heart emoji for subtle glow and preventing orphan wraps
    const div = document.createElement('div');
    div.textContent = str.replace(/ ❤️/g, '\u00A0❤️');
    return div.innerHTML.replace(/❤️/g, '<span class="heart-accent" aria-hidden="true">❤️</span>');
  }

  /* ------------------------------------------------------------------------
     PHOTO LOADING WITH PROPORTION PRESERVATION & CLEAN FALLBACK
  ------------------------------------------------------------------------ */

  _setupPhotos() {
    this._initPhotoSlot({
      imgEl: document.getElementById('photo-1-img'),
      frameEl: document.getElementById('photo-1-frame'),
      asset: SITE_CONFIG.assets.photo1,
    });
    this._initPhotoSlot({
      imgEl: document.getElementById('photo-2-img'),
      frameEl: document.getElementById('photo-2-frame'),
      asset: SITE_CONFIG.assets.photo2,
    });
  }

  _initPhotoSlot({ imgEl, frameEl, asset }) {
    if (!imgEl || !frameEl || !asset) return;

    imgEl.alt = asset.alt;
    frameEl.classList.remove('has-photo');

    // Probe with a detached Image so hidden scenes reliably load real photos once added
    const probe = new Image();
    probe.decoding = 'async';
    probe.onload = () => {
      if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
        imgEl.src = asset.src;
        frameEl.classList.add('has-photo');
      }
    };
    probe.onerror = () => {
      frameEl.classList.remove('has-photo');
    };
    probe.src = asset.src;
  }

  /* ------------------------------------------------------------------------
     INTERACTIONS & NAVIGATION
  ------------------------------------------------------------------------ */

  _bindEvents() {
    // Scene 01 CTA: Open Your Surprise
    const openBtn = document.getElementById('btn-open-surprise');
    if (openBtn) {
      openBtn.addEventListener('click', (e) => {
        if (this.isTransitioning) return;
        const rect = openBtn.getBoundingClientRect();
        const originX = e.clientX || rect.left + rect.width / 2;
        const originY = e.clientY || rect.top + rect.height / 2;

        this.canvasEngine.burstHearts(originX, originY);
        this.music.startAfterInteraction();
        this._unlockProgressNav();

        window.setTimeout(() => {
          this.goToScene(1, { isInitialForward: true });
        }, 260);
      });
    }

    // Scene 02 -> 03
    this._bindClick('btn-heart-continue', () => this.goToScene(2));

    // Scene 03 -> 04
    this._bindClick('btn-photo-1-continue', () => this.goToScene(3));

    // Scene 04: Skip typing & continue -> 05
    this._bindClick('btn-letter-reveal-all', () => {
      this.choreographer.completeLetterImmediately();
    });
    const letterScroll = document.getElementById('letter-body-scroll');
    if (letterScroll) {
      letterScroll.addEventListener('click', () => {
        this.choreographer.completeLetterImmediately();
      });
    }
    this._bindClick('btn-letter-continue', () => this.goToScene(4));

    // Scene 05 -> 06
    this._bindClick('btn-photo-2-continue', () => this.goToScene(5));

    // Scene 06: Interactive sky fireworks + continue -> 07
    const newYearScene = document.getElementById('scene-newyear');
    if (newYearScene) {
      newYearScene.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        this.canvasEngine.launchFireworkAt(e.clientX, e.clientY, Math.random() < 0.35);
      });
    }
    this._bindClick('btn-newyear-continue', () => this.goToScene(6));

    // Scene 07: Forever Question -> Direct WhatsApp Message
    this._bindPromiseWhatsAppForm();

    // Scene 07: Replay Journey
    this._bindClick('btn-replay', () => {
      this.goToScene(0, { isInitialForward: false });
    });

    // Progress dots navigation
    this.progressDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.dataset.goto);
        if (!Number.isNaN(idx) && idx !== this.currentIndex) {
          this.goToScene(idx, { isInitialForward: false });
        }
      });
    });

    // Subtle keyboard navigation once unlocked
    window.addEventListener('keydown', (e) => {
      if (!this.isUnlocked || this.isTransitioning) return;
      const tag = e.target?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowRight' && this.currentIndex < this.scenes.length - 1) {
        this.goToScene(this.currentIndex + 1, { isInitialForward: false });
      } else if (e.key === 'ArrowLeft' && this.currentIndex > 0) {
        this.goToScene(this.currentIndex - 1, { isInitialForward: false });
      }
    });
  }

  _bindPromiseWhatsAppForm() {
    const form = document.getElementById('finale-promise-card');
    const input = document.getElementById('finale-reply-input');
    const feedback = document.getElementById('finale-promise-feedback');
    const submitBtn = document.getElementById('btn-whatsapp-send');
    if (!form || !input) return;

    const showFeedback = (msg) => {
      if (!feedback) return;
      feedback.textContent = msg;
      feedback.classList.toggle('is-visible', Boolean(msg));
    };

    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      showFeedback('');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const promiseCfg = SITE_CONFIG.finale.promise || {};
      const reply = input.value.trim();

      if (!reply) {
        input.classList.add('is-invalid');
        showFeedback(promiseCfg.emptyHint || 'Please write a little reply before sending ❤️');
        input.focus();
        return;
      }

      const phone = this._normalizeWhatsAppNumber(promiseCfg.whatsappNumber);
      if (!phone) {
        showFeedback(
          promiseCfg.missingNumberHint || 'Please set your WhatsApp number in src/js/config.js'
        );
        return;
      }

      input.classList.remove('is-invalid');
      showFeedback('');

      if (submitBtn) {
        const rect = submitBtn.getBoundingClientRect();
        this.canvasEngine.burstHearts(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }

      const prefix = typeof promiseCfg.messagePrefix === 'string' ? promiseCfg.messagePrefix : '';
      const fullMessage = `${prefix}${reply}`;
      const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(fullMessage)}`;

      const opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!opened) {
        window.location.href = waUrl;
      }
    });
  }

  _normalizeWhatsAppNumber(rawNumber) {
    if (typeof rawNumber !== 'string') return '';
    // Reject untouched placeholder values like "94XXXXXXXXX"
    if (/x/i.test(rawNumber)) return '';
    let digits = rawNumber.replace(/\D/g, '');
    // Convenience: convert 10-digit Sri Lankan local mobile format (07XXXXXXXX -> 947XXXXXXXX)
    if (/^07\d{8}$/.test(digits)) {
      digits = `94${digits.slice(1)}`;
    }
    return digits.length >= 8 ? digits : '';
  }

  _bindClick(id, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', handler);
  }

  _unlockProgressNav() {
    if (this.isUnlocked) return;
    this.isUnlocked = true;
    if (this.progressNav) {
      this.progressNav.classList.add('is-unlocked');
      this.progressNav.setAttribute('aria-hidden', 'false');
    }
  }

  /* ------------------------------------------------------------------------
     SCENE STATE MACHINE
  ------------------------------------------------------------------------ */

  _start() {
    this.canvasEngine.start();
    this.canvasEngine.setMode(SCENE_CANVAS_MODES[0]);
    this._updateBodySceneState(0);
    this._playSceneByIndex(0, { isInitialForward: true });
  }

  goToScene(targetIndex, { isInitialForward = false } = {}) {
    if (targetIndex < 0 || targetIndex >= this.scenes.length) return;
    if (this.isTransitioning) return;

    const fromScene = this.scenes[this.currentIndex];
    const toScene = this.scenes[targetIndex];
    if (!toScene) return;

    this.isTransitioning = true;
    this._stopCountdown();
    this.choreographer.clearActiveAnimations();

    this.currentIndex = targetIndex;
    this._updateBodySceneState(targetIndex);
    this._updateProgressDots(targetIndex);

    this.choreographer.transitionScene(fromScene, toScene, () => {
      this.canvasEngine.setMode(SCENE_CANVAS_MODES[targetIndex]);
      this._playSceneByIndex(targetIndex, { isInitialForward });
      window.setTimeout(() => {
        this.isTransitioning = false;
      }, 450);
    });
  }

  _updateBodySceneState(index) {
    for (let i = 0; i < this.scenes.length; i++) {
      document.body.classList.toggle(`scene-state-${i}`, i === index);
    }
  }

  _updateProgressDots(activeIndex) {
    this.progressDots.forEach((dot, idx) => {
      const active = idx === activeIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-current', active ? 'step' : 'false');
    });
  }

  _playSceneByIndex(index, { isInitialForward = false } = {}) {
    switch (index) {
      case 0:
        this.choreographer.playSceneIntro({
          loader: document.getElementById('intro-loader'),
          line1: document.getElementById('intro-line-1'),
          line2: document.getElementById('intro-line-2'),
          titleBlock: document.getElementById('intro-title-block'),
          ctaWrap: document.getElementById('intro-cta-wrap'),
        });
        break;

      case 1:
        this.choreographer.playSceneHeart(
          {
            camera: document.getElementById('heart-camera'),
            rays: document.querySelector('.heart-light-rays'),
            halo: document.querySelector('.heart-halo'),
            line1: document.getElementById('heart-line-1'),
            line2: document.getElementById('heart-line-2'),
            continueWrap: document.getElementById('heart-continue-wrap'),
          },
          {
            allowAutoAdvance: isInitialForward,
            onAutoAdvance: () => {
              if (this.currentIndex === 1 && !this.isTransitioning) {
                this.goToScene(2, { isInitialForward: true });
              }
            },
          }
        );
        break;

      case 2:
        this.choreographer.playScenePhotoOne({
          frame: document.getElementById('photo-1-frame'),
          img: document.getElementById('photo-1-img'),
          caption: document.getElementById('photo-1-caption'),
          continueWrap: document.getElementById('photo-1-continue-wrap'),
        });
        break;

      case 3:
        this.choreographer.playSceneLetter({
          panel: document.getElementById('letter-panel'),
          scrollBox: document.getElementById('letter-body-scroll'),
          textEl: document.getElementById('letter-text'),
          cursorEl: document.getElementById('letter-cursor'),
          revealAllBtn: document.getElementById('btn-letter-reveal-all'),
          continueWrap: document.getElementById('letter-continue-wrap'),
        });
        break;

      case 4:
        this.choreographer.playScenePhotoTwo({
          frame: document.getElementById('photo-2-frame'),
          parallax: document.getElementById('photo-2-parallax'),
          caption: document.getElementById('photo-2-caption'),
          continueWrap: document.getElementById('photo-2-continue-wrap'),
        });
        break;

      case 5:
        this._startCountdown();
        this.choreographer.playSceneNewYear({
          goodbye: document.getElementById('newyear-goodbye'),
          helloWrap: document.getElementById('newyear-hello-wrap'),
          countdownBox: document.getElementById('countdown-box'),
          arrivedEl: document.getElementById('newyear-arrived'),
          tapHint: document.getElementById('newyear-tap-hint'),
          continueWrap: document.getElementById('newyear-continue-wrap'),
        });
        break;

      case 6: {
        const finaleScene = document.getElementById('scene-finale');
        if (finaleScene) finaleScene.scrollTop = 0;
        this.choreographer.playSceneFinale({
          heartEmblem: document.getElementById('finale-heart-emblem'),
          heading: document.getElementById('finale-heading'),
          lines: Array.from(document.querySelectorAll('#finale-message .finale-line')),
          promiseCard: document.getElementById('finale-promise-card'),
          footer: document.getElementById('finale-footer'),
        });
        break;
      }

      default:
        break;
    }
  }

  /* ------------------------------------------------------------------------
     ACCURATE NEW YEAR 2027 COUNTDOWN (HANDLES BEFORE & AFTER JAN 1, 2027)
  ------------------------------------------------------------------------ */

  _getTargetTimestamp() {
    const t = SITE_CONFIG.targetDate;
    return new Date(t.year, t.month, t.day, t.hour, t.minute, t.second).getTime();
  }

  _startCountdown() {
    this._stopCountdown();

    const countdownBox = document.getElementById('countdown-box');
    const arrivedEl = document.getElementById('newyear-arrived');
    const daysEl = document.getElementById('cd-days');
    const hoursEl = document.getElementById('cd-hours');
    const minsEl = document.getElementById('cd-minutes');
    const secsEl = document.getElementById('cd-seconds');

    const targetMs = this._getTargetTimestamp();

    const renderTick = () => {
      const diff = targetMs - Date.now();

      if (diff <= 0) {
        if (countdownBox) countdownBox.hidden = true;
        if (arrivedEl) arrivedEl.hidden = false;

        if (!this.hasCelebratedMidnight && this.countdownInterval) {
          this.hasCelebratedMidnight = true;
          this.canvasEngine.triggerMidnightSalvo();
        }
        this._stopCountdown();
        return;
      }

      if (countdownBox) countdownBox.hidden = false;
      if (arrivedEl) arrivedEl.hidden = true;

      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      if (daysEl) daysEl.textContent = String(days).padStart(2, '0');
      if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
      if (minsEl) minsEl.textContent = String(minutes).padStart(2, '0');
      if (secsEl) secsEl.textContent = String(seconds).padStart(2, '0');
    };

    renderTick();

    if (targetMs > Date.now()) {
      this.countdownInterval = window.setInterval(renderTick, 1000);
    }
  }

  _stopCountdown() {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.__surpriseApp = new SurpriseExperience();
});
