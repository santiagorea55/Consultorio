/* Asistente flotante: avatar 3D que se asoma por encima de una barra fija, con panel de chat.
   - El avatar se puede ocultar: se agacha detrás de la barra (y vuelve a salir saludando).
   - El chat responde con js/asistente.js + red neuronal; la información aparece en la sección "zona" del inicio. */
import { useEffect, useRef, useState } from 'react';
import { I } from './ui.jsx';

const CFG = { respuestas: false, ...(window.CONFIG_ASISTENTE || {}) };
const AVISO = 'Todavía estoy en proceso de entrenamiento, por eso aún no puedo responder tus preguntas. Muy pronto estaré lista; mientras tanto explora nuestros servicios o escríbenos desde Contacto.';
const SALUDO = 'Hola, soy el asistente de la Clínica Dental Dra. Janet. ¿En qué puedo ayudarte?';
const SUGERENCIAS = ['¿Qué servicios ofrecen?', 'Tengo los dientes amarillos', 'Quiero ver casos de ortodoncia', 'Quiero agendar una cita'];

const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const escribir = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const esInicio = () => /^#?\/?(inicio)?\/?$/.test(location.hash);
const movil = () => matchMedia('(max-width: 640px)').matches;
const EXTRA = 100;   // px de lienzo extra arriba del avatar (coincide con el CSS .fl-av-in)


export function AsistenteFlotante() {
  // estado del avatar: oculto → sube → visible → baja → oculto
  const [av, setAv] = useState(() => (movil() ? 'oculto' : 'cargando'));   // 'oculto' = asomada esperando que le hablen
  const [abierto, setAbierto] = useState(false);
  const [hola, setHola] = useState(false);
  const [msgs, setMsgs] = useState([{ de: 'bot', t: SALUDO }]);
  const [q, setQ] = useState('');
  const [pensando, setPensando] = useState(false);
  const [hablando, setHablando] = useState(false);
  const [mudo, setMudo] = useState(!!Avatar.muted);
  const avatarRef = useRef(null), chatRef = useRef(null), tiempo = useRef(0), montado = useRef(false), inputRef = useRef(null);

  useEffect(() => { if (CFG.clasificar === false) return; const k = setTimeout(() => Clasificador.cargar(), 9000); return () => clearTimeout(k); }, []);   // la red neuronal se carga después del saludo, para que la página no se trabe
  useEffect(() => { const c = chatRef.current; if (c) c.scrollTo({ top: c.scrollHeight, behavior: 'smooth' }); }, [msgs, pensando, abierto]);

  // El modelo 3D (10 MB) se monta cuando la página ya cargó, o la primera vez que el avatar sale
  const montar = () => { if (montado.current || !avatarRef.current) return; montado.current = true; avatarRef.current.dataset.extra = EXTRA; Avatar.mount(avatarRef.current); };
  useEffect(() => {
    if (montado.current || av === 'cargando') return;
    const t = setTimeout(montar, movil() ? 2500 : (document.readyState === 'complete' ? 400 : 1500));
    return () => clearTimeout(t);
  }, [av]);

  // primera vez: espera a que la página termine de cargar, monta el modelo, lo "calienta" oculto y entonces sale (con el chat)
  useEffect(() => {
    if (av !== 'cargando') return;
    let vivo = true, k, t1;
    const arrancar = () => {
      t1 = setTimeout(() => {
        montar();
        k = setInterval(() => {
          const t = Avatar.toon; if (!t || !t.carga) return; clearInterval(k);
          t.carga.catch(() => {}).then(() => { if (!vivo) return; if (t.start) t.start(); setTimeout(() => { if (vivo) { setAv('sube'); setTimeout(() => vivo && setAbierto(true), 600); } }, 650); });
        }, 150);
      }, 350);
    };
    if (document.readyState === 'complete') arrancar(); else addEventListener('load', arrancar, { once: true });
    const lim = setTimeout(() => { if (vivo) { setAv('sube'); setTimeout(() => vivo && setAbierto(true), 600); } }, 15000);
    return () => { vivo = false; clearTimeout(t1); clearTimeout(lim); clearInterval(k); removeEventListener('load', arrancar); };
  }, [av]);

  // Saluda al aparecer (la primera vez espera a que el modelo termine de cargar) y muestra el globito
  useEffect(() => {
    if (av !== 'sube') return;
    montar(); if (Avatar.toon && Avatar.toon.start) Avatar.toon.start();
    const t = setTimeout(() => { setAv('visible'); }, 900);
    const s = setTimeout(() => { const p = Avatar.toon && Avatar.toon.carga; (p ? p.catch(() => {}) : Promise.resolve()).then(() => { if (Avatar.toon && Avatar.toon.saludar) Avatar.toon.saludar(); }); }, 450);
    return () => { clearTimeout(t); clearTimeout(s); };
  }, [av]);

  // asomada: sin gestos de brazos (solo se ve la cabeza); al salir, vuelve a gesticular
  useEffect(() => {
    const f = () => {
      const t = Avatar.toon; if (!t || !t.opc) return;
      const asomada = av === 'oculto' || av === 'baja', espera = asomada || av === 'cargando';
      t.opc.autoGestos = !asomada; t.opc.quieta = asomada; t.opc.saludoAuto = !espera; if (espera && t.saludoT >= 0) t.saludoT = -1;
      if (asomada) { if (!(t.gesto && t.gesto.n === 'agarrar')) t.gesticular('agarrar', 1e7); } else if (t.gesto && t.gesto.n === 'agarrar') t.gesto = null;
      t.opc.gestoZoom = asomada ? 0 : ((window.CONFIG_AVATAR && window.CONFIG_AVATAR.vrm && window.CONFIG_AVATAR.vrm.gestoZoom) ?? .5);
    };
    f(); const k = setInterval(f, 400); return () => clearInterval(k);
  }, [av]);
  const ocultar = () => {
    if (av === 'baja' || av === 'oculto') return;
    setHola(false); setAbierto(false); setAv('baja');
    setTimeout(() => setAv('oculto'), 1050);
  };
  const mostrar = () => { setAv('sube'); setTimeout(() => setAbierto(true), 350); setTimeout(() => inputRef.current && inputRef.current.focus({ preventScroll: true }), 700); };   // vuelven juntos: avatar y chat

  // otros botones de la página pueden abrir el chat: window.dispatchEvent(new Event('asistente:abrir'))
  useEffect(() => {
    const f = () => { setAbierto(true); setHola(false); if (av === 'oculto') mostrar(); setTimeout(() => inputRef.current && inputRef.current.focus({ preventScroll: true }), 350); };
    addEventListener('asistente:abrir', f); return () => removeEventListener('asistente:abrir', f);
  });
  useEffect(() => () => { clearTimeout(tiempo.current); if (window.speechSynthesis) speechSynthesis.cancel(); }, []);

  const preguntar = texto => {
    const t = (texto ?? q).trim();
    if (!t || pensando) return;
    setMsgs(m => [...m, { de: 'yo', t }]); setQ(''); setPensando(true);
    Avatar.expr('pensando');
    const pista = CFG.clasificar !== false && Clasificador.listo ? Clasificador.predecir(Asistente.corregir(t)) : null;
    const r = CFG.respuestas ? Asistente.responder(t, pista) : { area: 'otro', texto: AVISO };
    setTimeout(() => {
      setPensando(false);
      setMsgs(m => [...m, { de: 'bot', t: r.texto }]);
      if (r.area !== 'otro') {   // la información aparece en la sección "zona" del inicio
        window.__zonaPend = r;
        if (esInicio()) dispatchEvent(new CustomEvent('asistente:zona', { detail: r })); else location.hash = '#/inicio';
      }
      Avatar.speak(r.texto);
      setHablando(true); clearTimeout(tiempo.current);
      tiempo.current = setTimeout(() => setHablando(false), Math.max(2000, (r.texto.length / 14) * 1000));
    }, 800);
  };
  const dictar = () => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return alert('Tu navegador no soporta dictado por voz (use Chrome o Edge).');
    const r = new R(); r.lang = 'es-MX'; r.onresult = e => preguntar(e.results[0][0].transcript); r.start();
  };
  const silenciar = () => { Avatar.muted = !Avatar.muted; setMudo(Avatar.muted); if (window.speechSynthesis) speechSynthesis.cancel(); };
  const alternar = () => { if (av === 'baja' || av === 'cargando') return; if (abierto && av !== 'oculto') ocultar(); else mostrar(); };   // un solo botón: chat + avatar salen y se esconden juntos
  const clicAvatar = () => { if (Avatar.toon && Avatar.toon.reaccionar) Avatar.toon.reaccionar(); };

  return (
    <aside className={`fl ${abierto ? 'abierto' : ''}`} data-av={av} aria-label="Asistente virtual">
      <div className="fl-av">
        <div className="fl-av-mask"><div className="fl-av-in" onClick={av === 'oculto' ? mostrar : undefined}>
          <div className={`fl-hola ${hola ? 'ver' : ''}`} role="status">¡Hola! Soy tu asistente virtual. ¿Te ayudo?</div>
          <div className={`fl-canvas ${hablando || pensando ? 'activo' : ''}`} onClick={av === 'oculto' ? undefined : clicAvatar}><div id="avatar" ref={avatarRef} /></div>
        </div></div>
      </div>

      <section className="fl-panel" aria-hidden={!abierto} inert={!abierto ? '' : undefined}>
        <div className="fl-cab">
          <button className="icon-btn" onClick={silenciar} title={mudo ? 'Activar voz' : 'Silenciar voz'}><I n={mudo ? 'mute' : 'sound'} s={18} /></button>
          <button className="icon-btn" onClick={ocultar} title="Cerrar el chat" aria-label="Cerrar el chat">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        <div className="chat" ref={chatRef}>
          {msgs.map((m, i) => <div key={i} className={`bubble ${m.de === 'yo' ? 'me' : ''}`}>{m.t}</div>)}
          {pensando && <div className="bubble escribiendo"><i /><i /><i /></div>}
        </div>
        {!msgs.some(m => m.de === 'yo') && (
          <div className="sugerencias" aria-label="Preguntas de ejemplo">{SUGERENCIAS.map(t => <button key={t} className="sug" onClick={() => preguntar(t)}>{t}</button>)}</div>
        )}
        <div className="chat-input">
          <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && preguntar()} placeholder="Escribe tu consulta..." autoComplete="off" />
          <button className="icon-btn primario" onClick={() => preguntar()} title="Enviar"><I n="send" s={20} /></button>
          <button className="icon-btn" onClick={dictar} title="Hablar"><I n="mic" s={20} /></button>
        </div>
      </section>

      <div className="fl-botones">
        <button className="fl-bc" onClick={alternar} aria-expanded={abierto} title={abierto ? 'Cerrar el chat' : 'Abrir el chat'} aria-label={abierto ? 'Cerrar el chat' : 'Abrir el chat'}>
          <I n="chat" s={24} /><i className="vivo" />
        </button>
      </div>
    </aside>
  );
}
