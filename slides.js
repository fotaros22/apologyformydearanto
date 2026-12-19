/* ---------------------------------------------------------------
   Slideshow: click / tap / key / swipe to move through 5 slides.
   --------------------------------------------------------------- */
(function () {
  'use strict';

  var deck = document.getElementById('deck');
  if (!deck) return;

  var slides = Array.prototype.slice.call(deck.querySelectorAll('.slide'));
  var counter = document.getElementById('position');
  var total = slides.length;
  var index = 0;
  var startX = null;
  var lastSwipe = 0;

  if (!total) return;

  function show(next) {
    next = ((next % total) + total) % total;
    if (next === index) return;

    slides[index].classList.remove('is-active');
    slides[index].setAttribute('aria-hidden', 'true');

    slides[next].classList.add('is-active');
    slides[next].removeAttribute('aria-hidden');

    index = next;

    if (counter) counter.textContent = String(index + 1);
    deck.setAttribute('aria-label', 'Slideshow, slide ' + (index + 1) + ' of ' + total);
  }

  deck.addEventListener('click', function (event) {
    if (Date.now() - lastSwipe < 400) return;
    if (event.target.closest('a, button, summary, input')) return;
    deck.focus({ preventScroll: true });
    show(index + 1);
  });

  document.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest && event.target.closest('button, a, input, summary')) return;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
      case 'PageDown':
      case ' ':
      case 'Spacebar':
      case 'Enter':
        event.preventDefault();
        show(index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp':
        event.preventDefault();
        show(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        show(0);
        break;
      case 'End':
        event.preventDefault();
        show(total - 1);
        break;
    }
  });

  deck.addEventListener('pointerdown', function (event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    startX = event.clientX;
  });

  deck.addEventListener('pointerup', function (event) {
    if (startX === null) return;

    var dx = event.clientX - startX;
    startX = null;

    if (Math.abs(dx) > 48) {
      lastSwipe = Date.now();
      show(index + (dx < 0 ? 1 : -1));
    }
  });

  deck.addEventListener('pointercancel', function () {
    startX = null;
  });
})();
