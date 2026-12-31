/**
 * ============================================================================
 *  GSAP CINEMATIC CHOREOGRAPHY & SCENE TRANSITIONS
 *  Provides coherent easing, pacing, typewriter helpers, and full cleanup.
 * ============================================================================
 */

const EASE_OUT = 'power3.out';
const EASE_IN_OUT = 'power2.inOut';

export class SceneChoreographer {
  constructor(config) {
    this.config = config;
    this.gsap = window.gsap || null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.activeTimelines = [];
    this.activeTimers = [];
    this.letterTypingActive = false;
    this.letterCompleteCallback = null;
    this.parallaxCleanup = null;

    if (this.gsap && window.ScrollTrigger) {
      this.gsap.registerPlugin(window.ScrollTrigger);
    }
  }

  /* ------------------------------------------------------------------------
     LIFECYCLE & CLEANUP HELPERS
  ------------------------------------------------------------------------ */

  registerTimeline(tl) {
    if (tl) this.activeTimelines.push(tl);
    return tl;
  }

  schedule(fn, delayMs) {
    const id = window.setTimeout(fn, delayMs);
    this.activeTimers.push(id);
    return id;
  }

  clearActiveAnimations() {
    while (this.activeTimelines.length > 0) {
      const tl = this.activeTimelines.pop();
      if (tl && typeof tl.kill === 'function') tl.kill();
    }
    while (this.activeTimers.length > 0) {
      clearTimeout(this.activeTimers.pop());
    }
    this.letterTypingActive = false;
    if (this.parallaxCleanup) {
      this.parallaxCleanup();
      this.parallaxCleanup = null;
    }
  }

  /**
   * Smooth cinematic crossfade between outgoing and incoming scenes.
   */
  transitionScene(fromEl, toEl, onMidpoint) {
    const g = this.gsap;

    if (!fromEl || fromEl === toEl) {
      toEl.classList.add('is-active');
      toEl.setAttribute('aria-hidden', 'false');
      if (g) {
        g.set(toEl, { autoAlpha: 1, scale: 1 });
      } else {
        toEl.style.opacity = '1';
        toEl.style.visibility = 'visible';
      }
      if (onMidpoint) onMidpoint();
      return;
    }

    if (!g || this.reducedMotion) {
      fromEl.classList.remove('is-active');
      fromEl.setAttribute('aria-hidden', 'true');
      fromEl.style.opacity = '0';
      fromEl.style.visibility = 'hidden';

      toEl.classList.add('is-active');
      toEl.setAttribute('aria-hidden', 'false');
      toEl.style.opacity = '1';
      toEl.style.visibility = 'visible';
      if (onMidpoint) onMidpoint();
      return;
    }

    const tl = g.timeline();
    tl.to(fromEl, {
      autoAlpha: 0,
      scale: 0.985,
      duration: 0.72,
      ease: EASE_IN_OUT,
      onComplete: () => {
        fromEl.classList.remove('is-active');
        fromEl.setAttribute('aria-hidden', 'true');
        g.set(fromEl, { scale: 1 });

        toEl.classList.add('is-active');
        toEl.setAttribute('aria-hidden', 'false');
        g.set(toEl, { autoAlpha: 0, scale: 1.015 });

        if (onMidpoint) onMidpoint();
      },
    }).to(toEl, {
      autoAlpha: 1,
      scale: 1,
      duration: 0.95,
      ease: EASE_OUT,
    });
  }

  /**
   * Smooth typewriter effect with natural punctuation cadence.
   */
  typeText(el, text, { speedMs = 52, onComplete } = {}) {
    if (!el) {
      if (onComplete) onComplete();
      return;
    }

    if (this.reducedMotion) {
      el.textContent = text;
      el.classList.remove('typing-caret');
      if (onComplete) onComplete();
      return;
    }

    el.textContent = '';
    el.classList.add('typing-caret');
    const chars = Array.from(text);
    let idx = 0;

    const step = () => {
      if (idx >= chars.length) {
        el.classList.remove('typing-caret');
        if (onComplete) onComplete();
        return;
      }

      const ch = chars[idx];
      el.textContent += ch;
      idx += 1;

      let delay = speedMs;
      if (ch === '.' || ch === '!' || ch === '?') delay = speedMs * 4.2;
      else if (ch === ',') delay = speedMs * 2.4;

      this.schedule(step, delay);
    };

    step();
  }

  /* ------------------------------------------------------------------------
     SCENE 01 — MYSTERIOUS INTRO
  ------------------------------------------------------------------------ */

  playSceneIntro(els) {
    this.clearActiveAnimations();
    const g = this.gsap;

    els.line1.textContent = '';
    els.line2.textContent = '';
    els.line1.classList.remove('typing-caret');
    els.line2.classList.remove('typing-caret');

    if (g) {
      g.set(els.loader, { autoAlpha: 1, scale: 1 });
      g.set(els.titleBlock, { autoAlpha: 0, y: 20 });
      g.set(els.ctaWrap, { autoAlpha: 0, y: 18 });
    }

    const revealTitleAndButton = () => {
      if (!g || this.reducedMotion) {
        if (els.loader) els.loader.style.opacity = '0.35';
        els.titleBlock.style.opacity = '1';
        els.titleBlock.style.transform = 'none';
        els.ctaWrap.style.opacity = '1';
        els.ctaWrap.style.transform = 'none';
        return;
      }

      const tl = this.registerTimeline(g.timeline());
      tl.to(els.loader, {
        autoAlpha: 0,
        scale: 0.7,
        duration: 0.65,
        ease: EASE_IN_OUT,
      })
        .to(
          els.titleBlock,
          {
            autoAlpha: 1,
            y: 0,
            duration: 1.15,
            ease: EASE_OUT,
          },
          '-=0.15'
        )
        .to(
          els.ctaWrap,
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.95,
            ease: EASE_OUT,
          },
          '-=0.45'
        );
    };

    if (this.reducedMotion) {
      els.line1.textContent = this.config.intro.line1;
      els.line2.textContent = this.config.intro.line2;
      revealTitleAndButton();
      return;
    }

    this.schedule(() => {
      this.typeText(els.line1, this.config.intro.line1, {
        speedMs: 64,
        onComplete: () => {
          this.schedule(() => {
            this.typeText(els.line2, this.config.intro.line2, {
              speedMs: 46,
              onComplete: () => {
                this.schedule(revealTitleAndButton, 680);
              },
            });
          }, 520);
        },
      });
    }, 650);
  }

  /* ------------------------------------------------------------------------
     SCENE 02 — CINEMATIC HEART REVEAL
  ------------------------------------------------------------------------ */

  playSceneHeart(els, { allowAutoAdvance = false, onAutoAdvance } = {}) {
    this.clearActiveAnimations();
    const g = this.gsap;

    if (!g || this.reducedMotion) {
      els.rays.style.opacity = '0.75';
      els.halo.style.opacity = '0.85';
      els.line1.style.opacity = '1';
      els.line1.style.transform = 'none';
      els.line2.style.opacity = '1';
      els.line2.style.transform = 'none';
      els.continueWrap.style.opacity = '1';
      els.continueWrap.style.transform = 'none';
      return;
    }

    g.set(els.camera, { scale: 0.95 });
    g.set([els.rays, els.halo], { autoAlpha: 0 });
    g.set([els.line1, els.line2, els.continueWrap], { autoAlpha: 0, y: 18 });

    const tl = this.registerTimeline(g.timeline());

    // Slow camera-like push-in
    tl.to(
      els.camera,
      {
        scale: 1.055,
        duration: 8.5,
        ease: 'sine.out',
      },
      0
    )
      .to(
        els.halo,
        {
          autoAlpha: 0.95,
          duration: 1.9,
          ease: EASE_OUT,
        },
        0.2
      )
      .to(
        els.rays,
        {
          autoAlpha: 0.8,
          duration: 2.2,
          ease: EASE_OUT,
        },
        0.35
      )
      .to(
        els.line1,
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.15,
          ease: EASE_OUT,
        },
        1.15
      )
      .to(
        els.line2,
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.25,
          ease: EASE_OUT,
        },
        2.35
      )
      .to(
        els.continueWrap,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.85,
          ease: EASE_OUT,
          onComplete: () => {
            if (allowAutoAdvance && typeof onAutoAdvance === 'function') {
              this.schedule(onAutoAdvance, this.config.heartReveal.autoAdvanceDelayMs);
            }
          },
        },
        3.55
      );
  }

  /* ------------------------------------------------------------------------
     SCENE 03 — FIRST PHOTO REVEAL
  ------------------------------------------------------------------------ */

  playScenePhotoOne(els) {
    this.clearActiveAnimations();
    const g = this.gsap;

    if (!g || this.reducedMotion) {
      els.frame.style.opacity = '1';
      els.caption.style.opacity = '1';
      els.continueWrap.style.opacity = '1';
      els.continueWrap.style.transform = 'none';
      return;
    }

    g.set(els.frame, { autoAlpha: 0, y: 24, scale: 0.95 });
    g.set(els.img, { scale: 1 });
    g.set(els.caption, { autoAlpha: 0, y: 14 });
    g.set(els.continueWrap, { autoAlpha: 0, y: 14 });

    const tl = this.registerTimeline(g.timeline());
    tl.to(els.frame, {
      autoAlpha: 1,
      y: 0,
      scale: 1,
      duration: 1.35,
      ease: EASE_OUT,
    })
      .to(
        els.img,
        {
          scale: 1.06,
          duration: 11,
          ease: 'sine.out',
        },
        0.2
      )
      .to(
        els.caption,
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.05,
          ease: EASE_OUT,
        },
        0.75
      )
      .to(
        els.continueWrap,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: EASE_OUT,
        },
        1.45
      );
  }

  /* ------------------------------------------------------------------------
     SCENE 04 — PERSONAL LOVE LETTER
  ------------------------------------------------------------------------ */

  playSceneLetter(els) {
    this.clearActiveAnimations();
    const g = this.gsap;
    const message = this.config.letter.message;

    els.textEl.textContent = '';
    els.cursorEl.classList.remove('is-hidden');
    els.revealAllBtn.classList.remove('is-done');
    els.scrollBox.scrollTop = 0;

    let letterFinished = false;

    const finishLetter = () => {
      if (letterFinished) return;
      letterFinished = true;
      this.letterTypingActive = false;
      els.textEl.textContent = message;
      els.cursorEl.classList.add('is-hidden');
      els.revealAllBtn.classList.add('is-done');

      if (!g || this.reducedMotion) {
        els.continueWrap.style.opacity = '1';
        els.continueWrap.style.transform = 'none';
      } else {
        this.registerTimeline(
          g.to(els.continueWrap, {
            autoAlpha: 1,
            y: 0,
            duration: 0.85,
            ease: EASE_OUT,
          })
        );
      }
    };

    this.letterTypingActive = true;
    this.letterCompleteCallback = finishLetter;

    if (!g || this.reducedMotion) {
      els.panel.style.opacity = '1';
      finishLetter();
      return;
    }

    g.set(els.panel, { autoAlpha: 0, y: 26, scale: 0.97 });
    g.set(els.continueWrap, { autoAlpha: 0, y: 14 });

    const tl = this.registerTimeline(g.timeline());
    tl.to(els.panel, {
      autoAlpha: 1,
      y: 0,
      scale: 1,
      duration: 1.15,
      ease: EASE_OUT,
      onComplete: () => {
        if (!letterFinished) {
          this._startLetterTypewriter(els, message, finishLetter);
        }
      },
    });
  }

  _startLetterTypewriter(els, message, onComplete) {
    const chars = Array.from(message);
    const baseSpeed = this.config.letter.typingSpeedMs || 32;
    let idx = 0;
    this.letterTypingActive = true;

    const step = () => {
      if (!this.letterTypingActive) return;

      if (idx >= chars.length) {
        onComplete();
        return;
      }

      const ch = chars[idx];
      els.textEl.textContent += ch;
      idx += 1;

      // Gently keep the newly typed line in view
      els.scrollBox.scrollTop = els.scrollBox.scrollHeight;

      let delay = baseSpeed;
      if (ch === '\n') delay = baseSpeed * 5.2;
      else if (ch === '.' || ch === '!' || ch === '?') delay = baseSpeed * 4.5;
      else if (ch === ',') delay = baseSpeed * 2.3;

      this.schedule(step, delay);
    };

    step();
  }

  completeLetterImmediately() {
    if (!this.letterTypingActive || !this.letterCompleteCallback) return;
    while (this.activeTimers.length > 0) {
      clearTimeout(this.activeTimers.pop());
    }
    this.letterCompleteCallback();
  }

  /* ------------------------------------------------------------------------
     SCENE 05 — SECOND PHOTO REVEAL (KEEPSAKE + SLOW PARALLAX)
  ------------------------------------------------------------------------ */

  playScenePhotoTwo(els) {
    this.clearActiveAnimations();
    const g = this.gsap;

    if (!g || this.reducedMotion) {
      els.frame.style.opacity = '1';
      els.caption.style.opacity = '1';
      els.continueWrap.style.opacity = '1';
      els.continueWrap.style.transform = 'none';
      return;
    }

    g.set(els.frame, { autoAlpha: 0, y: 28, scale: 0.94, rotation: -1.4 });
    g.set(els.parallax, { x: 0, y: 0, rotationX: 0, rotationY: 0 });
    g.set(els.caption, { autoAlpha: 0, y: 16 });
    g.set(els.continueWrap, { autoAlpha: 0, y: 14 });

    const tl = this.registerTimeline(g.timeline());
    tl.to(els.frame, {
      autoAlpha: 1,
      y: 0,
      scale: 1,
      rotation: 0,
      duration: 1.4,
      ease: EASE_OUT,
    })
      .to(
        els.caption,
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.05,
          ease: EASE_OUT,
        },
        0.75
      )
      .to(
        els.continueWrap,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: EASE_OUT,
        },
        1.4
      );

    // Subtle slow ambient float + pointer parallax on desktop
    const floatTween = g.to(els.parallax, {
      y: -8,
      duration: 3.8,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
    this.registerTimeline(floatTween);

    const onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      g.to(els.parallax, {
        x: nx * 12,
        rotationY: nx * 3.5,
        rotationX: -ny * 3,
        duration: 1.1,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    };

    if (window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      this.parallaxCleanup = () => {
        window.removeEventListener('pointermove', onPointerMove);
      };
    }
  }

  /* ------------------------------------------------------------------------
     SCENE 06 — NEW YEAR CELEBRATION
  ------------------------------------------------------------------------ */

  playSceneNewYear(els) {
    this.clearActiveAnimations();
    const g = this.gsap;

    if (!g || this.reducedMotion) {
      els.goodbye.style.opacity = '0.85';
      els.helloWrap.style.opacity = '1';
      els.helloWrap.style.transform = 'none';
      els.tapHint.style.opacity = '0.75';
      els.continueWrap.style.opacity = '1';
      els.continueWrap.style.transform = 'none';
      return;
    }

    g.set(els.goodbye, { autoAlpha: 0, y: 16 });
    g.set(els.helloWrap, { autoAlpha: 0, scale: 0.88, y: 14 });
    g.set([els.countdownBox, els.arrivedEl], { autoAlpha: 0, y: 14 });
    g.set(els.tapHint, { autoAlpha: 0 });
    g.set(els.continueWrap, { autoAlpha: 0, y: 16 });

    const tl = this.registerTimeline(g.timeline());
    tl.to(els.goodbye, {
      autoAlpha: 1,
      y: 0,
      duration: 1.05,
      ease: EASE_OUT,
    })
      .to(
        els.goodbye,
        {
          autoAlpha: 0.65,
          y: -4,
          duration: 0.8,
          ease: EASE_IN_OUT,
        },
        '+=0.65'
      )
      .to(
        els.helloWrap,
        {
          autoAlpha: 1,
          scale: 1,
          y: 0,
          duration: 1.25,
          ease: EASE_OUT,
        },
        '-=0.3'
      )
      .to(
        [els.countdownBox, els.arrivedEl],
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.95,
          ease: EASE_OUT,
        },
        '-=0.55'
      )
      .to(
        els.tapHint,
        {
          autoAlpha: 0.72,
          duration: 0.85,
          ease: EASE_OUT,
        },
        '-=0.35'
      )
      .to(
        els.continueWrap,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: EASE_OUT,
        },
        '-=0.25'
      );
  }

  /* ------------------------------------------------------------------------
     SCENE 07 — FINAL ROMANTIC MESSAGE
  ------------------------------------------------------------------------ */

  playSceneFinale(els) {
    this.clearActiveAnimations();
    const g = this.gsap;

    if (!g || this.reducedMotion) {
      els.heartEmblem.style.opacity = '1';
      els.heading.style.opacity = '1';
      els.lines.forEach((line) => {
        line.style.opacity = '1';
        line.style.transform = 'none';
      });
      if (els.promiseCard) {
        els.promiseCard.style.opacity = '1';
        els.promiseCard.style.transform = 'none';
      }
      els.footer.style.opacity = '1';
      els.footer.style.transform = 'none';
      return;
    }

    g.set(els.heartEmblem, { autoAlpha: 0, scale: 0.72 });
    g.set(els.heading, { autoAlpha: 0, y: 20 });
    g.set(els.lines, { autoAlpha: 0, y: 18 });
    if (els.promiseCard) {
      g.set(els.promiseCard, { autoAlpha: 0, y: 20, scale: 0.98 });
    }
    g.set(els.footer, { autoAlpha: 0, y: 16 });

    const tl = this.registerTimeline(g.timeline());
    tl.to(els.heartEmblem, {
      autoAlpha: 1,
      scale: 1,
      duration: 1.15,
      ease: EASE_OUT,
    })
      .to(
        els.heading,
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.2,
          ease: EASE_OUT,
        },
        '-=0.55'
      )
      .to(
        els.lines,
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.1,
          stagger: 0.52,
          ease: EASE_OUT,
        },
        '-=0.35'
      );

    if (els.promiseCard) {
      tl.to(
        els.promiseCard,
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 1.05,
          ease: EASE_OUT,
        },
        '-=0.25'
      );
    }

    tl.to(
      els.footer,
      {
        autoAlpha: 1,
        y: 0,
        duration: 1.05,
        ease: EASE_OUT,
      },
      '-=0.35'
    );
  }
}
