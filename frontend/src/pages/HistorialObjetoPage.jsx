import { useEffect, useState } from 'react';
import Icono from '../components/Icono.jsx';
import { obtenerHistorialObjeto, listarObjetosHistorial } from '../services/cicloVidaService.js';
import { fechaParaMostrar } from '../utils/fechaUtils.js';

const ESTADOS = {
  en_custodia: { texto: 'En custodia', color: 'verde' },
  no_reclamado: { texto: 'No reclamado', color: 'ambar' },
  entregado: { texto: 'Entregado', color: 'azul' },
  dado_de_baja: { texto: 'Dado de baja', color: '' },
};

// Cómo se muestra cada tipo de evento de la línea de tiempo
const EVENTOS = {
  registro: { titulo: 'Objeto registrado', color: '' },
  correccion: { titulo: 'Corrección de datos', color: '' },
  crear_reclamo: { titulo: 'Reclamo registrado', color: 'ambar' },
  aprobar_reclamo: { titulo: 'Reclamo aprobado', color: 'verde' },
  rechazar_reclamo: { titulo: 'Reclamo rechazado', color: 'ambar' },
  confirmar_entrega: { titulo: 'Objeto entregado', color: 'verde' },
  entregar_objeto: { titulo: 'Objeto entregado', color: 'verde' },
  alerta_retencion: { titulo: 'Aviso de retención', color: 'ambar' },
  marcar_no_reclamado: { titulo: 'Marcado como no reclamado', color: 'rojo' },
  registrar_destruccion: { titulo: 'Dado de baja', color: 'negro' },
};

const CAMPOS = {
  id_categoria: 'categoría',
  descripcion: 'descripción',
  lugar_hallazgo: 'lugar del hallazgo',
  hallado_en: 'fecha del hallazgo',
};

function fechaYHora(valor) {
  const hora = new Date(valor).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  return `${fechaParaMostrar(valor)} ${hora}`;
}

// Convierte un evento de la API en lo que se muestra en pantalla
function presentar(evento) {
  const base = EVENTOS[evento.tipo] ?? { titulo: evento.tipo.replaceAll('_', ' '), color: '' };
  const rechazado = evento.resultado !== 'permitido';
  const autor = evento.usuario ? `${evento.usuario.nombres} ${evento.usuario.apellidos}` : 'Sistema';

  let detalle = evento.descripcion ?? '';
  if (evento.tipo === 'registro') {
    detalle = `Ingresado al inventario. Hallado en ${evento.detalle.lugar_hallazgo}.`;
  }
  if (evento.tipo === 'correccion') {
    const campos = Object.keys(evento.detalle.valores_anteriores ?? {}).map((campo) => CAMPOS[campo] ?? campo);
    // Se quita el punto final del motivo para no repetirlo
    const motivo = (evento.descripcion ?? '').replace(/\.+$/, '');
    detalle = `Motivo: ${motivo}.${campos.length ? ` Se corrigió: ${campos.join(', ')}.` : ''}`;
  }

  return {
    titulo: rechazado ? `Intento rechazado: ${base.titulo.toLowerCase()}` : base.titulo,
    color: rechazado ? 'rojo' : base.color,
    autor,
    detalle,
  };
}

// RF1: trazabilidad completa de un objeto. Acceso exclusivo del Administrador.
export default function HistorialObjetoPage({ parametros }) {
  const [listaObjetos, setListaObjetos] = useState([]);
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [numero, setNumero] = useState(parametros?.idObjeto ? String(parametros.idObjeto) : '');
  const [historial, setHistorial] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [verTabla, setVerTabla] = useState(false);

  async function cargarHistorial(id) {
    if (!id) return;
    setCargando(true);
    setError('');
    try {
      const datos = await obtenerHistorialObjeto(Number(id));
      setHistorial(datos);
      setNumero(String(id));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  // Al abrir la pantalla cargamos la lista de objetos para que nunca se vea vacía
  useEffect(() => {
    listarObjetosHistorial()
      .then((objs) => {
        setListaObjetos(objs);
        const inicial = parametros?.idObjeto ?? objs[0]?.id_objeto;
        if (inicial) {
          cargarHistorial(inicial);
        } else {
          setCargando(false);
        }
      })
      .catch((err) => {
        setError(err.message);
        setCargando(false);
      });
  }, [parametros?.idObjeto]);

  const categoriasDisponibles = ['todas', ...new Set(listaObjetos.map((o) => o.categoria?.nombre).filter(Boolean))];

  const objetosFiltrados = listaObjetos.filter((o) => {
    if (categoriaFiltro === 'todas') return true;
    return o.categoria?.nombre === categoriaFiltro;
  });

  const objeto = historial?.objeto;
  const estado = objeto ? ESTADOS[objeto.estado] ?? { texto: objeto.estado, color: '' } : null;

  return (
    <main className="ciclo-vida">
      <div className="cabecera-pagina">
        <div>
          <h1>Historial del objeto</h1>
          <p>Trazabilidad completa. Acceso exclusivo del Administrador.</p>
        </div>

        <div className="buscar-numero" style={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
          <label>
            Filtrar por categoría:
            <select
              value={categoriaFiltro}
              onChange={(e) => {
                const cat = e.target.value;
                setCategoriaFiltro(cat);
                const filtrados = listaObjetos.filter((o) => cat === 'todas' || o.categoria?.nombre === cat);
                if (filtrados.length > 0) {
                  cargarHistorial(filtrados[0].id_objeto);
                }
              }}
              style={{ display: 'block', padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border)', marginTop: '4px' }}
            >
              {categoriasDisponibles.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'todas' ? 'Todas las categorías' : cat}
                </option>
              ))}
            </select>
          </label>

          <label>
            Seleccionar objeto:
            <select
              value={numero}
              onChange={(e) => cargarHistorial(e.target.value)}
              style={{ display: 'block', padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border)', marginTop: '4px', maxWidth: '300px' }}
            >
              {objetosFiltrados.map((obj) => (
                <option key={obj.id_objeto} value={obj.id_objeto}>
                  #{obj.id_objeto} · {obj.descripcion} ({obj.estado})
                </option>
              ))}
            </select>
          </label>

          <label>
            N° de objeto:
            <input
              type="text"
              value={numero ? `#${numero}` : ''}
              readOnly
              title="El número de objeto se selecciona desde la lista y no es editable"
              style={{
                display: 'block',
                marginTop: '4px',
                background: 'var(--code-bg, #eee)',
                cursor: 'not-allowed',
                fontWeight: 'bold',
                width: '100px',
              }}
            />
          </label>

          <button
            type="button"
            className="boton-secundario"
            onClick={() => setVerTabla(!verTabla)}
            title="Ver listado de objetos para seleccionar"
          >
            {verTabla ? 'Ocultar listado' : 'Ver listado'}
          </button>
        </div>
      </div>

      {verTabla && (
        <section className="tarjeta sin-relleno" style={{ marginBottom: '20px' }}>
          <table className="tabla-min">
            <thead>
              <tr>
                <th>N°</th>
                <th>Descripción</th>
                <th>Categoría</th>
                <th>Punto</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {objetosFiltrados.map((obj) => (
                <tr key={obj.id_objeto} style={{ background: Number(numero) === obj.id_objeto ? 'rgba(35, 93, 173, 0.08)' : undefined }}>
                  <td><span className="numero">#{obj.id_objeto}</span></td>
                  <td>{obj.descripcion}</td>
                  <td>{obj.categoria?.nombre}</td>
                  <td>{obj.punto?.nombre}</td>
                  <td><span className={`pastilla ${ESTADOS[obj.estado]?.color ?? ''}`}>{ESTADOS[obj.estado]?.texto ?? obj.estado}</span></td>
                  <td>
                    <button
                      type="button"
                      className="boton-secundario"
                      onClick={() => {
                        cargarHistorial(obj.id_objeto);
                        setVerTabla(false);
                      }}
                    >
                      {Number(numero) === obj.id_objeto ? 'Seleccionado' : 'Ver historial'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {error && <p role="alert">{error}</p>}
      {cargando && <p className="vacio" role="status">Cargando historial…</p>}

      {!historial && !error && !cargando && (
        <p className="tarjeta vacio">No se encontraron objetos para mostrar su historial.</p>
      )}

      {objeto && !cargando && (
        <>
          <section className="tarjeta resumen-objeto">
            <div>
              <small>Objeto #{objeto.id_objeto}</small>
              <h2>{objeto.descripcion}</h2>
            </div>
            <dl>
              <div>
                <dt>Estado</dt>
                <dd><span className={`pastilla ${estado.color}`}>{estado.texto}</span></dd>
              </div>
              <div>
                <dt>Punto</dt>
                <dd>{objeto.punto.nombre}</dd>
              </div>
              <div>
                <dt>Categoría</dt>
                <dd>{objeto.categoria.nombre}</dd>
              </div>
              {objeto.acta && (
                <div>
                  <dt>Acta</dt>
                  <dd>
                    {objeto.acta.numero_acta}
                    {objeto.acta.archivo_url && (
                      <>
                        {' · '}
                        <a href={objeto.acta.archivo_url} target="_blank" rel="noreferrer">Copia firmada</a>
                      </>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="tarjeta">
            <h2>Línea de tiempo</h2>
            <ol className="linea-tiempo">
              {historial.linea_de_tiempo.map((evento, i) => {
                const vista = presentar(evento);
                return (
                  <li key={i}>
                    <div className="marca-evento" aria-hidden="true">
                      <span className={`punto ${vista.color}`} />
                      <span className="hilo" />
                    </div>
                    <div className="evento">
                      <div>
                        <span className="evento-titulo">{vista.titulo}</span>{' '}
                        <span className="evento-meta">· {fechaYHora(evento.fecha)} · {vista.autor}</span>
                      </div>
                      {vista.detalle && <p>{vista.detalle}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
