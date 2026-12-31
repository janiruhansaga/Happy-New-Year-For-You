/**
 * ============================================================================
 *  BACKGROUND MUSIC CONTROLLER
 *  - Attempts autoplay on page load and falls back to the first user gesture
 *  - Smoothly fades volume in and out with requestAnimationFrame
 *  - Remembers user's play/pause choice for the current session
 *  - Gracefully degrades when public/audio/background-music.mp3 is absent
 * ============================================================================
 */

const SESSION_PREF_KEY = 'sithmi_ny2027_music_pref';

export class MusicController {
  constructor(config, { toggleBtn, statusLabel, toastEl }) {
    this.src = config.src;
    this.targetVolume = config.targetVolume ?? 0.42;
    this.fadeInMs = config.fadeInDurationMs ?? 2400;
    this.fadeOutMs = config.fadeOutDurationMs ?? 550;

    this.toggleBtn = toggleBtn;
    this.statusLabel = statusLabel;
    this.toastEl = toastEl;

    this.audio = null;
    this.isPlaying = false;
    this.isUnavailable = false;
    this.hasInitialized = false;
    this.fadeRafId = null;
    this.toastTimer = null;
    this._cleanupAutoplayListeners = null;

    this._bindEvents();
    this._renderState();
    this.attemptAutoplay();
  }

  _bindEvents() {
    if (!this.toggleBtn) return;
    this.toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle();
    });
  }

  _getSessionPref() {
    try {
      return window.sessionStorage.getItem(SESSION_PREF_KEY);
    } catch {
      return null;
    }
  }

  _setSessionPref(value) {
    try {
      window.sessionStorage.setItem(SESSION_PREF_KEY, value);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  _ensureAudioElement() {
    if (this.audio) return this.audio;
    const audio = new Audio();
    audio.src = this.src;
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;

    audio.addEventListener('error', () => {
      this._markUnavailable();
    });

    this.audio = audio;
    this.hasInitialized = true;
    return audio;
  }

  _markUnavailable() {
    this.isUnavailable = true;
    this.isPlaying = false;
    this._cancelFade();
    this._removeAutoplayListeners();
    this._renderState();
  }

  _removeAutoplayListeners() {
    if (typeof this._cleanupAutoplayListeners === 'function') {
      this._cleanupAutoplayListeners();
      this._cleanupAutoplayListeners = null;
    }
  }

  /**
   * Tries to play automatically as soon as the page loads.
   * If the browser blocks autoplay with sound, starts immediately
   * on the very first tap, click, or keypress anywhere on the page.
   */
  async attemptAutoplay() {
    if (this.isUnavailable || this.isPlaying) return true;
    if (this._getSessionPref() === 'muted') {
      this._renderState();
      return false;
    }

    const started = await this.play({ silentOnMissing: true });
    if (started) return true;

    this._removeAutoplayListeners();

    let isTrying = false;
    const events = ['pointerdown', 'touchstart', 'click', 'keydown'];

    const unlock = async (e) => {
      if (isTrying) return;
      if (this.toggleBtn && this.toggleBtn.contains(e.target)) {
        this._removeAutoplayListeners();
        return;
      }
      if (this._getSessionPref() === 'muted' || this.isPlaying || this.isUnavailable) {
        this._removeAutoplayListeners();
        return;
      }

      isTrying = true;
      const ok = await this.play({ silentOnMissing: true });
      isTrying = false;

      if (ok) {
        this._removeAutoplayListeners();
      }
    };

    events.forEach((evt) => {
      document.addEventListener(evt, unlock, { capture: true, passive: true });
    });

    this._cleanupAutoplayListeners = () => {
      events.forEach((evt) => {
        document.removeEventListener(evt, unlock, true);
      });
    };

    return false;
  }

  /**
   * Called after the visitor clicks "OPEN YOUR SURPRISE".
   * Starts softly unless the user already muted music in this session.
   */
  async startAfterInteraction() {
    if (this.isUnavailable || this.isPlaying) return;
    if (this._getSessionPref() === 'muted') {
      this._renderState();
      return;
    }
    const ok = await this.play({ silentOnMissing: true });
    if (ok) {
      this._removeAutoplayListeners();
    }
  }

  async toggle() {
    this._removeAutoplayListeners();
    if (this.isUnavailable) {
      this.showToast('Add public/audio/background-music.mp3 to enable background music.');
      return;
    }
    if (this.isPlaying) {
      this._setSessionPref('muted');
      this.pause();
    } else {
      this._setSessionPref('playing');
      await this.play({ silentOnMissing: false });
    }
  }

  async play({ silentOnMissing = false } = {}) {
    if (this.isUnavailable) {
      if (!silentOnMissing) {
        this.showToast('Add public/audio/background-music.mp3 to enable background music.');
      }
      return false;
    }

    const audio = this._ensureAudioElement();
    this._cancelFade();

    try {
      if (audio.paused) {
        audio.volume = 0;
        await audio.play();
      }
      this.isPlaying = true;
      this._renderState();
      this._fadeVolume(audio.volume, this.targetVolume, this.fadeInMs);
      return true;
    } catch (err) {
      // Distinguish between missing/unplayable file vs browser autoplay gesture block
      const isAutoplayBlocked = err?.name === 'NotAllowedError';
      if (
        !isAutoplayBlocked &&
        (audio.error || audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE)
      ) {
        this._markUnavailable();
        if (!silentOnMissing) {
          this.showToast('Add public/audio/background-music.mp3 to enable background music.');
        }
      } else {
        this.isPlaying = false;
        this._renderState();
      }
      return false;
    }
  }

  pause() {
    if (!this.audio || !this.isPlaying) {
      this.isPlaying = false;
      this._renderState();
      return;
    }

    this.isPlaying = false;
    this._renderState();
    this._cancelFade();

    const startVol = this.audio.volume;
    this._fadeVolume(startVol, 0, this.fadeOutMs, () => {
      if (!this.isPlaying && this.audio) {
        this.audio.pause();
      }
    });
  }

  _cancelFade() {
    if (this.fadeRafId) {
      cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = null;
    }
  }

  _fadeVolume(from, to, durationMs, onComplete) {
    if (!this.audio) return;
    const startTime = performance.now();
    const duration = Math.max(durationMs, 1);

    const step = (now) => {
      if (!this.audio) return;
      const progress = Math.min((now - startTime) / duration, 1);
      // Smooth ease-in-out curve
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const value = from + (to - from) * eased;
      this.audio.volume = Math.max(0, Math.min(1, value));

      if (progress < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
        if (typeof onComplete === 'function') onComplete();
      }
    };

    this.fadeRafId = requestAnimationFrame(step);
  }

  _renderState() {
    if (!this.toggleBtn) return;

    this.toggleBtn.classList.toggle('is-playing', this.isPlaying);
    this.toggleBtn.classList.toggle('is-unavailable', this.isUnavailable);
    this.toggleBtn.setAttribute('aria-pressed', String(this.isPlaying));

    if (this.isUnavailable) {
      if (this.statusLabel) this.statusLabel.textContent = 'No Audio';
      this.toggleBtn.setAttribute('aria-label', 'Background music file not found');
    } else if (this.isPlaying) {
      if (this.statusLabel) this.statusLabel.textContent = 'Music On';
      this.toggleBtn.setAttribute('aria-label', 'Pause background music');
    } else {
      if (this.statusLabel) this.statusLabel.textContent = 'Sound Off';
      this.toggleBtn.setAttribute('aria-label', 'Play background music');
    }
  }

  showToast(message) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('is-visible');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
    }, 3600);
  }
}
