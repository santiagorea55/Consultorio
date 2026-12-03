/* Pantalla de inicio: portada + asistente virtual + zona inteligente */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Marquesina } from './vida.jsx';
import { I, Foto, Reveal, Insignias, CuadriculaServicios, TarjetaCaso, casos } from './ui.jsx';

const ETIQUETA = { servicios: 'SERVICIO', casos: 'CASOS', nosotros: 'NOSOTROS', contacto: 'CONTACTO', legal: 'LEGAL' };

// Zona que cambia según lo que responde el asistente (solo se usa si CONFIG_ASISTENTE.respuestas = true)
function Zona({ r, onRel }) {
  if (!r) return (
    <>
      <div className="zhead"><h2>Servicios / Tratamientos</h2><p>Conoce nuestras principales áreas de atención.</p></div>
      <CuadriculaServicios />
    </>
  );
  if (r.todosServicios) return (<><div className="zhead"><h2>Servicios / Tratamientos</h2><p>Conoce nuestras principales áreas de atención.</p></div><CuadriculaServicios /></>);
  if (r.area === 'ninguno') return <div className="zhead"><h2>No encontré eso</h2><p>Prueba preguntando por un servicio, un caso clínico, la doctora o el contacto.</p></div>;
  if (r.area === 'legal') return (<><div className="zhead"><span className="badge">{ETIQUETA.legal}</span></div><div className="contact-info"><h2>Información legal</h2>{r.item.map(l => <p key={l.id}><a className="btn" href={`#/legal/${l.id}`}>{l.titulo} →</a></p>)}</div></>);
  const it = r.item;
  const rel = ((it && it.relacionados) || []).map(id => Asistente.buscar(id)).filter(Boolean);
  let cuerpo;
  if (r.todos) cuerpo = <div className="grid4">{casos.map((c, i) => <TarjetaCaso key={c.id} c={c} i={i} />)}</div>;
  else if (r.area === 'servicios') cuerpo = (
    <div className="sz-card"><Foto titulo={it.titulo} src={it.imagen} icono={it.icono} />
      <div><h2>{it.titulo}</h2><p>{it.descripcion || it.corta}</p><Insignias lista={it.beneficios || []} />
        <p><a className="btn" href={`#/servicios/${it.id}`}>Ver sección completa →</a></p></div></div>);
  else if (r.area === 'casos') cuerpo = <div className="grid4"><TarjetaCaso c={it} /></div>;
  else if (r.area === 'nosotros' && r.instalaciones) cuerpo = (
    <div><div className="grid4">{[['Interior / recepción', 'recepcion', 'calendar'], ['Consultorio', 'consultorio', 'tools'], ['Equipo', 'equipo', 'users'], ['Instalaciones', 'instalaciones', 'shield']].map(([t, f, i]) => <Foto key={f} titulo={t} src={`assets/img/${f}.jpg`} icono={i} />)}</div>
      <p><a className="btn" href="#/nosotros">Ver la clínica completa →</a></p></div>);
  else if (r.area === 'nosotros') cuerpo = (
    <div className="sz-card"><Foto src="assets/img/dra.jpg" icono="users" />
      <div><h2>{it.titulo}</h2><b>{it.subtitulo}</b><p>{it.descripcion}</p><p><a className="btn" href="#/nosotros">Conocer más →</a></p></div></div>);
  else cuerpo = (
    <div className="contact-info"><h2>{it.titulo}</h2><p><I n="pin" s={20} /> {it.ubicacion}</p><p><I n="phone" s={20} /> {it.telefono}</p><p><I n="mail" s={20} /> {it.correo}</p>
      <p><I n="clock" s={20} /> {it.horarios}</p><p><a className="btn" href="#/contacto">Agendar cita →</a></p></div>);
  return (
    <>
      <div className="zhead"><span className="badge">{ETIQUETA[r.area]}</span></div>
      {cuerpo}
      {rel.length > 0 && <div className="rec"><b>También te puede interesar:</b>{rel.map((x, i) => <button key={i} className="btn chip" onClick={() => onRel(x)}>{x.item.titulo}</button>)}</div>}
    </>
  );
}

// Imagen que cubre todo el recuadro de la portada (assets/img/hero.jpg), semitransparente y con un zoom muy lento
function FondoHero({ src = 'assets/img/hero.jpg' }) {
  const lista = useMemo(() => { const b = src.replace(/\.\w+$/, ''); return ['jpg', 'jpeg', 'png', 'webp'].map(e => `${b}.${e}`); }, [src]);
  const [paso, setPaso] = useState(0); const [ok, setOk] = useState(false);
  const url = lista[paso];
  return (
    <div className="hero-fondo" aria-hidden="true">
      {url && <img key={url} className={ok ? 'ok' : ''} src={encodeURI(url)} alt="" ref={el => { if (el && el.complete && el.naturalWidth > 0) setOk(true); }} onLoad={() => setOk(true)} onError={() => setPaso(p => p + 1)} />}
    </div>
  );
}

export function Inicio() {
  // el asistente flotante avisa a la zona (también si responde estando en otra página: entonces vuelve al inicio)
  const [zona, setZona] = useState(() => { const z = window.__zonaPend; window.__zonaPend = null; return z || null; });
  const irAZona = () => { const el = document.getElementById('zona'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  useEffect(() => {
    const f = e => { setZona(e.detail); window.__zonaPend = null; setTimeout(irAZona, 250); };
    addEventListener('asistente:zona', f);
    if (zona) setTimeout(irAZona, 900);
    return () => removeEventListener('asistente:zona', f);
  }, []);
  return (
    <>
      <section className="hero">
        <FondoHero />
        <span className="orb o1" aria-hidden="true" /><span className="orb o2" aria-hidden="true" /><span className="orb o3" aria-hidden="true" />
        <div className="hero-assistant-grid hero-in">
          <div className="hero-text">
            <span className="pill" style={{ '--i': 0 }}>Odontología Integral Estética</span>
            <h1 style={{ '--i': 1 }} aria-label="Tu sonrisa, nuestra prioridad">
              {[['Tu'], ['sonrisa', 1, 1], [','], ['nuestra'], ['prioridad']].map(([t, em, pegada], k) => (
                <span key={k} className={`pal ${em ? 'acento' : ''}`} aria-hidden="true" style={{ '--w': k }}>{t}{pegada ? '' : ' '}</span>))}
            </h1>
            <p style={{ '--i': 2 }}>Cuidamos tu salud bucal con atención profesional.</p>
            <div className="hero-btns" style={{ '--i': 3 }}><a className="btn claro" href="#/servicios">Conoce nuestros servicios</a>
              <button className="btn fantasma-claro" onClick={() => dispatchEvent(new Event('asistente:abrir'))}><I n="chat" s={20} /> Hablar con el asistente</button></div>
          </div>
        </div>
        <Marquesina />
      </section>
      <Reveal as="section" className="box" id="zona">
        <div key={zona ? (zona.item ? zona.item.id : zona.area) : 'base'} className="zona-contenido"><Zona r={zona} onRel={setZona} /></div>
      </Reveal>
    </>
  );
}
