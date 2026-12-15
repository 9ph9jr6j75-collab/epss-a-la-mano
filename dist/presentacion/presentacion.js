(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const deck = $('#deck'), scenes = $$('.scene', deck), nav = $$('.bar nav button');
  const ant = $('#ant'), sig = $('#sig'), cuenta = $('#cuenta');
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  let idx = 0, pintando = false, relojHash = 0;

  // Canto del teléfono: doce capas apiladas en Z dan grosor desde cualquier ángulo.
  $$('.tel').forEach(t => {
    for (let k = 11; k >= 0; k--) {
      const i = document.createElement('i');
      i.style.setProperty('--k', k);
      i.setAttribute('aria-hidden', 'true');
      t.prepend(i);
    }
  });

  // Recorrido de pantallas dentro de cada teléfono.
  const demos = scenes.map(sc => {
    const btns = $$('.pasos button, .tramite button', sc);
    if (btns.length < 2) return null;
    const fotos = $$('.caps > img', sc), imgs = fotos.length === btns.length ? fotos : [];
    let i = 0, reloj = 0, manual = false;
    const ver = (n, auto) => {
      i = (n + btns.length) % btns.length;
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
      btns.forEach((b, k) => {
        b.classList.toggle('on', k === i);
        b.classList.remove('run');
        b.setAttribute('aria-pressed', k === i ? 'true' : 'false');
      });
      if (auto) { void btns[i].offsetWidth; btns[i].classList.add('run'); }
    };
    const parar = () => { clearInterval(reloj); reloj = 0; btns.forEach(b => b.classList.remove('run')); };
    const andar = () => {
      parar();
      if (calma.matches || manual) return;
      ver(i, true);
      reloj = setInterval(() => ver(i + 1, true), 3400);
    };
    btns.forEach((b, k) => b.addEventListener('click', () => { manual = true; parar(); ver(k, false); }));
    const tel = $('.tel', sc);
    if (tel && imgs.length) {
      tel.classList.add('toca');
      tel.addEventListener('click', () => { manual = true; parar(); ver(i + 1, false); });
    }
    return { andar, parar, soltar() { manual = false; } };
  });

  function fijar(n) {
    idx = n;
    scenes.forEach((s, k) => s.classList.toggle('on', k === n));
    nav.forEach((b, k) => b.setAttribute('aria-current', k === n ? 'true' : 'false'));
    ant.disabled = n === 0;
    sig.disabled = n === scenes.length - 1;
    cuenta.textContent = (n + 1) + ' de ' + scenes.length;
    demos.forEach((d, k) => { if (!d) return; if (k === n) { d.soltar(); d.andar(); } else d.parar(); });
    clearTimeout(relojHash);
    relojHash = setTimeout(() => {
      const h = scenes[n].dataset.hash, ahora = location.hash.slice(1);
      if (ahora !== h && (n > 0 || ahora)) { try { location.hash = h; } catch (e) {} }
    }, 400);
  }

  function pintar() {
    pintando = false;
    const w = deck.clientWidth || 1, x = deck.scrollLeft;
    for (const s of scenes) {
      const d = Math.max(-1, Math.min(1, (s.offsetLeft - x) / w));
      s.style.setProperty('--turn', calma.matches ? 0 : (d * 62).toFixed(2));
    }
    const n = Math.max(0, Math.min(scenes.length - 1, Math.round(x / w)));
    if (n !== idx) fijar(n);
  }
  deck.addEventListener('scroll', () => { if (!pintando) { pintando = true; requestAnimationFrame(pintar); } }, { passive: true });

  function ir(n, suave = true) {
    n = Math.max(0, Math.min(scenes.length - 1, n));
    deck.scrollTo({ left: scenes[n].offsetLeft, behavior: suave && !calma.matches ? 'smooth' : 'auto' });
  }

  // Portada: la pila baja, las hojas vuelan al teléfono y el teléfono pasa al frente.
  const portal = $('#portal'), pasar = $('#pasar'), repetir = $('#repetir');
  let abierta = false, relojes = [], abrir = () => {};
  if (portal && pasar && repetir) {
    function volar() {
      const u = portal.getBoundingClientRect().width / 45.5;
      for (let i = 0; i < 18; i++) {
        const h = document.createElement('span');
        h.className = 'hoja';
        h.setAttribute('aria-hidden', 'true');
        portal.append(h);
        const sx = (9 + Math.random() * 9) * u, sy = (9.5 + Math.random() * 5) * u;
        const tx = 35.1 * u, ty = 31.2 * u;
        const ax = (sx + tx) / 2 + (Math.random() * 4 - 2) * u, ay = Math.min(sy, ty) - (6 + Math.random() * 6) * u;
        const r = Math.random() * 50 - 25;
        const a = h.animate([
          { transform: `translate(${sx}px,${sy}px) rotate(${r}deg) scale(1)`, opacity: 0 },
          { opacity: 1, offset: .12 },
          { transform: `translate(${ax}px,${ay}px) rotate(${-r}deg) scale(.72)`, opacity: 1, offset: .55 },
          { transform: `translate(${tx}px,${ty}px) rotate(0deg) scale(.1)`, opacity: .25 }
        ], { duration: 760, delay: 120 + i * 52, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
        a.onfinish = () => h.remove();
      }
    }
    abrir = function () {
      if (abierta) return;
      abierta = true;
      pasar.textContent = 'Ver la primera app';
      if (calma.matches) {
        portal.classList.add('baja', 'viva', 'heroe', 'lista');
        repetir.hidden = false;
        return;
      }
      const sc = scenes[0], rp = portal.getBoundingClientRect(), rs = sc.getBoundingClientRect();
      const fuera = rp.bottom > rs.bottom + 4 || rp.top < rs.top - 4;
      if (fuera) sc.scrollTo({ top: sc.scrollTop + rp.top - rs.top - Math.max(0, (rs.height - rp.height) / 2), behavior: 'smooth' });
      const t0 = fuera ? 450 : 0;
      relojes = [
        setTimeout(() => { portal.classList.add('baja'); volar(); }, t0),
        setTimeout(() => portal.classList.add('viva'), t0 + 950),
        setTimeout(() => portal.classList.add('heroe'), t0 + 1400),
        setTimeout(() => { portal.classList.add('lista'); repetir.hidden = false; }, t0 + 2400)
      ];
    }
    function cerrar() {
      relojes.forEach(clearTimeout);
      abierta = false;
      portal.classList.remove('baja', 'viva', 'heroe', 'lista');
      pasar.textContent = 'Pasarlas al teléfono';
      repetir.hidden = true;
      pasar.focus();
    }
    pasar.addEventListener('click', () => abierta ? ir(1) : abrir());
    repetir.addEventListener('click', cerrar);
  }
  const adelante = () => { if (portal && idx === 0 && !abierta) abrir(); else ir(idx + 1); };

  $$('[data-ir]').forEach(b => b.addEventListener('click', () => ir(+b.dataset.ir)));
  ant.addEventListener('click', () => ir(idx - 1));
  sig.addEventListener('click', adelante);

  // Código QR ampliado para que alcance a toda la sala.
  const zoom = $('#zoom'), zuse = $('#zuse'), ztit = $('#ztit'), zurl = $('#zurl');
  let vuelta = null;
  const cerrarZoom = () => { zoom.hidden = true; if (vuelta) vuelta.focus(); };
  $$('[data-qr]').forEach(b => b.addEventListener('click', () => {
    vuelta = b;
    zuse.setAttribute('href', '#qr-' + b.dataset.qr);
    $('#zsvg').setAttribute('viewBox', $('svg', b).getAttribute('viewBox'));
    ztit.textContent = b.dataset.nombre;
    zurl.textContent = b.dataset.url;
    zoom.hidden = false;
    $('.cerrar', zoom).focus();
  }));
  zoom.addEventListener('click', e => { if (e.target === zoom || e.target.closest('.cerrar')) cerrarZoom(); });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!zoom.hidden) { if (e.key === 'Escape') cerrarZoom(); return; }
    const enControl = e.target.closest && e.target.closest('button,a,input,select,textarea');
    if ((e.key === ' ' || e.key === 'Enter') && enControl) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': e.preventDefault(); adelante(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); ir(idx - 1); break;
      case 'Home': e.preventDefault(); ir(0); break;
      case 'End': e.preventDefault(); ir(scenes.length - 1); break;
    }
  });

  // Pantalla completa: solo si el visor la permite.
  const pc = $('#pc');
  if (!document.documentElement.requestFullscreen) pc.hidden = true;
  pc.addEventListener('click', () => {
    try {
      const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      if (p && p.catch) p.catch(() => { pc.hidden = true; });
    } catch (e) { pc.hidden = true; }
  });
  document.addEventListener('fullscreenchange', () => {
    $('span', pc).textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  });

  // El teléfono sigue levemente al puntero.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calma.matches) {
    deck.addEventListener('pointermove', e => {
      const s = scenes[idx], r = s.getBoundingClientRect();
      s.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
      s.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
    }, { passive: true });
  }

  const porHash = () => scenes.findIndex(s => s.dataset.hash === location.hash.slice(1));
  addEventListener('hashchange', () => { const k = porHash(); if (k >= 0 && k !== idx) ir(k); });
  if (window.ResizeObserver) new ResizeObserver(() => { deck.scrollLeft = scenes[idx].offsetLeft; pintar(); }).observe(deck);

  const k0 = porHash();
  if (k0 > 0) { deck.scrollLeft = scenes[k0].offsetLeft; fijar(k0); }
  else fijar(0);
  pintar();
})();
