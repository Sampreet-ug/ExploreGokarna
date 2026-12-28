// ==UserScript==
// @name         SO/Pinball play helper
// @namespace    local.so-pinball-helper
// @version      1.0.0
// @description  A user-controlled keyboard play helper for the SO/FACET pinball table.
// @match        https://sofacet.com/game*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const STEP_MS = 115;
  const LAUNCH_MS = 850;
  const FLIPPERS = [
    { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
    { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  ];
  let running = false;
  let timer = null;
  let phase = 'launch';
  let nextSide = 0;
  let phaseStarted = 0;
  let gameSurface = null;

  const panel = document.createElement('div');
  panel.id = 'so-pinball-helper';
  panel.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#111827;color:white;padding:12px 14px;border-radius:12px;font:13px/1.4 system-ui;box-shadow:0 4px 24px #0005;min-width:190px';
  panel.innerHTML = '<b>SO/Pinball helper</b><div data-status style="margin:5px 0 9px">Stopped</div><button type="button" data-toggle style="padding:6px 10px;cursor:pointer">Start (Alt+B)</button><div style="opacity:.7;margin-top:7px">Stops if verification appears.</div>';
  document.documentElement.append(panel);
  const status = panel.querySelector('[data-status]');
  const toggle = panel.querySelector('[data-toggle]');

  function setStatus(message) {
    status.textContent = message;
    toggle.textContent = running ? 'Stop (Alt+B)' : 'Start (Alt+B)';
  }

  function keyEvent(type, key, code, keyCode) {
    const event = new KeyboardEvent(type, {
      key, code, bubbles: true, cancelable: true,
      which: keyCode, keyCode,
    });
    const target = gameSurface || document.activeElement || document;
    target.dispatchEvent(event);
    if (target !== document) document.dispatchEvent(new KeyboardEvent(type, {
      key, code, bubbles: true, cancelable: true, which: keyCode, keyCode,
    }));
  }

  function stop(message = 'Stopped') {
    running = false;
    if (timer) clearInterval(timer);
    timer = null;
    keyEvent('keyup', ' ', 'Space', 32);
    keyEvent('keyup', 'ArrowLeft', 'ArrowLeft', 37);
    keyEvent('keyup', 'ArrowRight', 'ArrowRight', 39);
    setStatus(message);
  }

  function verificationVisible() {
    return [...document.querySelectorAll('[role="dialog"], dialog, [aria-modal="true"]')]
      .some(el => el.getClientRects().length && /verification|verify you are|captcha/i.test(el.innerText || ''));
  }

  function tick() {
    if (verificationVisible()) {
      stop('Stopped: player verification needs you.');
      return;
    }
    const now = Date.now();
    if (phase === 'launch') {
      if (!phaseStarted) {
        phaseStarted = now;
        keyEvent('keydown', ' ', 'Space', 32);
      } else if (now - phaseStarted >= LAUNCH_MS) {
        keyEvent('keyup', ' ', 'Space', 32);
        phase = 'flippers';
        phaseStarted = now;
      }
      return;
    }

    const current = FLIPPERS[nextSide];
    keyEvent('keydown', current.key, current.code, current.keyCode);
    window.setTimeout(() => keyEvent('keyup', current.key, current.code, current.keyCode), 65);
    nextSide = 1 - nextSide;
  }

  function start() {
    if (running) return;
    // The table loads on an intro card; keyboard input is ignored until PLAY is clicked.
    const playButton = document.querySelector('#start, button[aria-label="Play"]');
    if (playButton && playButton.getClientRects().length) playButton.click();
    gameSurface = document.querySelector('#game, canvas, [role="application"]');
    if (gameSurface) {
      if (!gameSurface.hasAttribute('tabindex')) gameSurface.setAttribute('tabindex', '0');
      gameSurface.focus();
    }
    running = true;
    phase = 'launch';
    // Let the table finish switching from the intro card to active play.
    phaseStarted = 0;
    nextSide = 0;
    setStatus('Starting round…');
    timer = window.setTimeout(() => {
      if (running) {
        setStatus('Charging launch, then alternating flippers');
        timer = setInterval(tick, STEP_MS);
      }
    }, 900);
  }

  toggle.addEventListener('click', () => running ? stop() : start());
  window.addEventListener('keydown', event => {
    if (event.altKey && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      running ? stop() : start();
    }
  });
  window.addEventListener('pagehide', () => stop('Stopped'));
})();
