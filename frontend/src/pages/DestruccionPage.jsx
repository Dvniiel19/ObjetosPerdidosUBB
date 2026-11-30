import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icono from '../components/Icono.jsx';
import ActaDestruccion from '../components/ActaDestruccion.jsx';
import {
  listarCandidatosDestruccion,
  listarActasDestruccion,
  registrarDestruccion,
  actualizarFirmaActa,
} from '../services/cicloVidaService.js';
import { fechaParaMostrar } from '../utils/fechaUtils.js';

function cargarDatos() {
  return Promise.all([listarCandidatosDestruccion(), listarActasDestruccion()]);
}

// RF1: el Administrador registra la destrucción segura de un objeto no reclamado.
export default function DestruccionPage({ usuario, irA }) {
  const [candidatos, setCandidatos] = useState(null);
  const [actas, setActas] = useState([]);
  const [elegido, setElegido] = useState(null);
  const formulario = useRef(null);
  const [archivoUrl, setArchivoUrl] = useState('');
  const [confirmado, setConfirmado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  // Acta que se está imprimiendo (o guardando como PDF) en este momento
  const [actaImprimir, setActaImprimir] = useState(null);
  // Acta que se está visualizando en pantalla en la modal
  const [actaVisualizar, setActaVisualizar] = useState(null);
  // Acta a la que se le está editando la firma electrónica
  const [actaEditarFirma, setActaEditarFirma] = useState(null);
  const [urlFirmaEditar, setUrlFirmaEditar] = useState('');
  const [guardandoFirma, setGuardandoFirma] = useState(false);
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');

  useEffect(() => {
    cargarDatos()
      .then(([listaCandidatos, listaActas]) => {
        setCandidatos(listaCandidatos);
        setActas(listaActas);
      })
      .catch((err) => setError(err.message));
  }, []);

  // Igual que la etiqueta del inventario: primero se dibuja el acta y después se abre
  // el diálogo de impresión. Al cerrarlo se quita, así la próxima lleva solo esa acta.
  useEffect(() => {
    if (!actaImprimir) return undefined;

    function alTerminar() {
      setActaImprimir(null);
    }
    window.addEventListener('afterprint', alTerminar);
    const espera = setTimeout(() => window.print(), 50);

    return () => {
      clearTimeout(espera);
      window.removeEventListener('afterprint', alTerminar);
    };
  }, [actaImprimir]);

  // Sacamos las categorías únicas de los candidatos para armar el filtro
  const categoriasDisponibles = candidatos
    ? ['todas', ...new Set(candidatos.map((c) => c.categoria).filter(Boolean))]
    : ['todas'];

  // Filtramos la lista de candidatos según la categoría seleccionada
  const candidatosFiltrados = candidatos?.filter((candidato) => {
    if (categoriaFiltro === 'todas') return true;
    return candidato.categoria === categoriaFiltro;
  });

  function elegir(candidato) {
    setElegido(candidato);
    setArchivoUrl('');
    setConfirmado(false);
    setError('');
    setMensaje('');
    // En pantallas angostas el formulario queda debajo de las tablas
    if (window.matchMedia('(max-width: 900px)').matches) {
      setTimeout(() => formulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  async function darDeBaja(evento) {
    evento.preventDefault();
    setError('');
    setMensaje('');
    setEnviando(true);
    try {
      const respuesta = await registrarDestruccion(elegido.id_objeto, archivoUrl.trim());
      const nuevaActa = respuesta.datos.acta;
      setMensaje(
        `«${elegido.descripcion}» dado de baja. Acta N° ${nuevaActa.numero_acta}: `
        + 'se abrió para imprimirla o guardarla como PDF, y puedes descargarla de nuevo cuando quieras.',
      );
      setElegido(null);
      const [listaCandidatos, listaActas] = await cargarDatos();
      setCandidatos(listaCandidatos);
      setActas(listaActas);
      // El acta se genera sola con los datos recién guardados
      setActaImprimir(listaActas.find((acta) => acta.id_acta === nuevaActa.id_acta) ?? null);
    } catch (err) {
      setError(err.detalles?.length ? err.detalles.map((d) => d.mensaje).join('. ') : err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function guardarFirmaElectronica(evento) {
    evento.preventDefault();
    setGuardandoFirma(true);
    setError('');
    try {
      const resp = await actualizarFirmaActa(actaEditarFirma.id_acta, urlFirmaEditar.trim());
      const actaActualizada = resp.datos;
      setActas((prev) =>
        prev.map((a) => (a.id_acta === actaActualizada.id_acta ? actaActualizada : a)),
      );
      setMensaje(`Firma electrónica del Acta N° ${actaActualizada.numero_acta} actualizada con éxito.`);
      setActaEditarFirma(null);
    } catch (err) {
      setError(err.message || 'Error al actualizar la firma electrónica');
    } finally {
      setGuardandoFirma(false);
    }
  }

  return (
    <main className="ciclo-vida">
      <div className="cabecera-pagina">
        <div>
          <h1>Destrucción segura</h1>
          <p>
            Objetos que cumplieron un año sin ser retirados. Solo se pueden dar de baja si están
            en estado no reclamado, cumplieron el plazo y no tienen reclamos pendientes.
          </p>
        </div>
      </div>

      {error && <p role="alert">{error}</p>}
      {mensaje && <p className="aviso exito" role="status">{mensaje}</p>}

      <div className="dos-columnas">
        <div className="principal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginTop: '24px', marginBottom: '8px' }}>
            <h2 style={{ margin: 0 }}>Candidatos a baja</h2>
            {candidatos?.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label htmlFor="filtro-categoria" style={{ fontSize: '14px', fontWeight: 'bold' }}>
                  Filtrar por categoría:
                </label>
                <select
                  id="filtro-categoria"
                  value={categoriaFiltro}
                  onChange={(e) => setCategoriaFiltro(e.target.value)}
                  style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}
                >
                  {categoriasDisponibles.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'todas' ? 'Todas las categorías' : cat}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <section className="tarjeta sin-relleno">
            {!candidatos && !error && <p className="vacio" role="status">Cargando candidatos…</p>}
            {candidatos?.length === 0 && <p className="vacio">No hay objetos no reclamados en este momento.</p>}
            {candidatos?.length > 0 && candidatosFiltrados?.length === 0 && (
              <p className="vacio">No hay objetos no reclamados en la categoría «{categoriaFiltro}».</p>
            )}
            {candidatosFiltrados?.length > 0 && (
              <table className="tabla-min">
                <thead>
                  <tr>
                    <th>Objeto</th>
                    <th>Punto</th>
                    <th>Registrado</th>
                    <th>Elegibilidad</th>
                    <th className="celda-acciones">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {candidatosFiltrados.map((candidato) => (
                    <tr key={candidato.id_objeto}>
                      <td>
                        <span className="numero">#{candidato.id_objeto}</span> · {candidato.descripcion}
                        <br />
                        <small>{candidato.categoria}</small>
                      </td>
                      <td className="corta" data-etiqueta="Punto">{candidato.punto_acopio}</td>
                      <td className="corta" data-etiqueta="Registrado">{fechaParaMostrar(candidato.registrado_en)}</td>
                      <td data-etiqueta="Elegibilidad">
                        {candidato.elegible
                          ? <span className="pastilla verde">Elegible</span>
                          : (
                            <>
                              <span className="pastilla rojo">Bloqueado</span>
                              <br />
                              <small>{candidato.motivo_bloqueo}</small>
                            </>
                          )}
                      </td>
                      <td className="celda-acciones">
                        {candidato.elegible && (
                          <button
                            type="button"
                            className="boton-secundario"
                            aria-pressed={elegido?.id_objeto === candidato.id_objeto}
                            onClick={() => elegir(candidato)}
                          >
                            {elegido?.id_objeto === candidato.id_objeto ? 'Seleccionado' : 'Seleccionar'}
                          </button>
                        )}{' '}
                        <button
                          type="button"
                          className="boton-enlace"
                          onClick={() => irA('historial', { idObjeto: candidato.id_objeto })}
                        >
                          Historial
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <h2>Actas registradas</h2>
          <section className="tarjeta sin-relleno">
            {actas.length === 0 ? (
              <p className="vacio">Todavía no se han registrado actas de destrucción.</p>
            ) : (
              <table className="tabla-min">
                <thead>
                  <tr>
                    <th>Acta</th>
                    <th>Objeto</th>
                    <th>Fecha</th>
                    <th>Responsable</th>
                    <th className="celda-acciones">Acta</th>
                  </tr>
                </thead>
                <tbody>
                  {actas.map((acta) => (
                    <tr key={acta.id_acta}>
                      <td className="celda-principal">{acta.numero_acta}</td>
                      <td data-etiqueta="Objeto">
                        {acta.objetos.map((objeto) => (
                          <div key={objeto.id_objeto}>
                            <span className="numero">#{objeto.id_objeto}</span> · {objeto.descripcion}
                          </div>
                        ))}
                      </td>
                      <td className="corta" data-etiqueta="Fecha">{fechaParaMostrar(acta.ejecutada_en)}</td>
                      <td className="corta" data-etiqueta="Responsable">{acta.firmante.nombres} {acta.firmante.apellidos}</td>
                      <td className="celda-acciones">
                        <button type="button" className="boton-secundario" onClick={() => setActaImprimir(acta)}>
                          <Icono nombre="documento" />
                          Descargar acta
                        </button>
                        <button
                          type="button"
                          className="boton-secundario"
                          onClick={() => setActaVisualizar(acta)}
                          title="Ver documento en pantalla"
                        >
                          <Icono nombre="info" />
                          Visualizar archivo
                        </button>
                        <button
                          type="button"
                          className="boton-secundario"
                          onClick={() => {
                            setActaEditarFirma(acta);
                            setUrlFirmaEditar(acta.archivo_url ?? '');
                          }}
                          title="Añadir o editar firma electrónica del acta"
                        >
                          <Icono nombre="documento" />
                          {acta.archivo_url ? 'Editar firma' : 'Añadir firma'}
                        </button>
                        {acta.archivo_url && (
                          <a
                            href={acta.archivo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="boton-enlace"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}
                          >
                            <Icono nombre="buscar" />
                            Copia firmada
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <form className="tarjeta lateral" onSubmit={darDeBaja} ref={formulario}>
          <h2>Registrar destrucción</h2>
          {!elegido && (
            <p className="ayuda">Selecciona un objeto elegible de la lista para registrar su baja.</p>
          )}
          {elegido && (
            <fieldset disabled={enviando}>
              <dl className="rejilla-datos">
                <div>
                  <dt>Objeto</dt>
                  <dd>#{elegido.id_objeto} · {elegido.descripcion}</dd>
                </div>
                <div>
                  <dt>Responsable</dt>
                  <dd>{usuario.nombres} {usuario.apellidos}</dd>
                </div>
                <div>
                  <dt>Fecha</dt>
                  <dd>{fechaParaMostrar(new Date())} (automática)</dd>
                </div>
              </dl>
              <p className="aviso">
                El acta se genera automáticamente al dar de baja el objeto, con estos datos.
                Se abrirá para imprimirla o guardarla como PDF.
              </p>
              <label>
                Enlace a la copia firmada (opcional)
                <input
                  type="url"
                  value={archivoUrl}
                  onChange={(e) => setArchivoUrl(e.target.value)}
                  placeholder="https://…/acta-firmada.pdf"
                  pattern="https?://.+"
                />
                <span className="ayuda">
                  Si ya tienen el acta firmada y escaneada (por ejemplo en Drive), peguen aquí su enlace.
                </span>
              </label>
              <label className="casilla">
                <input
                  type="checkbox"
                  checked={confirmado}
                  onChange={(e) => setConfirmado(e.target.checked)}
                  required
                />
                <span>Confirmo que el objeto fue destruido de forma segura. Esta acción no se puede deshacer.</span>
              </label>
              <button type="submit" className="boton-peligro relleno boton-ancho" disabled={!confirmado || enviando}>
                <Icono nombre="documento" />
                {enviando ? 'Registrando…' : 'Dar de baja el objeto'}
              </button>
            </fieldset>
          )}
        </form>
      </div>

      {/* Modal para visualizar el archivo / acta en pantalla sin mandarlo a imprimir */}
      {actaVisualizar && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '10px',
              maxWidth: '800px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
                borderBottom: '1px solid #ddd',
                paddingBottom: '12px',
              }}
            >
              <h3 style={{ margin: 0, color: '#222' }}>
                Vista previa: Acta N° {actaVisualizar.numero_acta}
              </h3>
              <button
                type="button"
                className="boton-secundario"
                onClick={() => setActaVisualizar(null)}
              >
                ✕ Cerrar
              </button>
            </div>

            <div style={{ border: '1px solid #eee', padding: '16px', borderRadius: '8px', background: '#fafafa' }}>
              <ActaDestruccion acta={actaVisualizar} />
            </div>

            <div
              style={{
                marginTop: '20px',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                borderTop: '1px solid #ddd',
                paddingTop: '14px',
              }}
            >
              <button
                type="button"
                className="boton-secundario"
                onClick={() => setActaVisualizar(null)}
              >
                Cerrar
              </button>
              <button
                type="button"
                className="boton-primario"
                onClick={() => {
                  const acta = actaVisualizar;
                  setActaVisualizar(null);
                  setActaImprimir(acta);
                }}
              >
                <Icono nombre="documento" />
                Descargar / Imprimir PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para editar firma electrónica */}
      {actaEditarFirma && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '10px',
              maxWidth: '520px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            }}
          >
            <h3 style={{ margin: '0 0 8px', color: '#222' }}>
              Firma electrónica del Acta N° {actaEditarFirma.numero_acta}
            </h3>
            <p style={{ fontSize: '14px', color: '#666', marginBottom: '16px' }}>
              Ingresa o actualiza el enlace al documento firmado digitalmente (Drive, nube institucional o certificado de firma).
            </p>

            <form onSubmit={guardarFirmaElectronica}>
              <label style={{ display: 'block', fontWeight: 'bold', fontSize: '14px', marginBottom: '6px' }}>
                Enlace a la copia firmada / firma electrónica:
              </label>
              <input
                type="url"
                value={urlFirmaEditar}
                onChange={(e) => setUrlFirmaEditar(e.target.value)}
                placeholder="https://…/acta-firmada.pdf"
                pattern="https?://.+"
                required
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border)',
                  marginBottom: '16px',
                  boxSizing: 'border-box',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="boton-secundario"
                  disabled={guardandoFirma}
                  onClick={() => setActaEditarFirma(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="boton-primario"
                  disabled={guardandoFirma}
                >
                  {guardandoFirma ? 'Guardando…' : 'Guardar firma'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* El acta se dibuja directo en <body>, fuera de la app, para que al imprimir
          sea lo único en la hoja (ver cicloVida.css). En pantalla no se ve. */}
      {actaImprimir && createPortal(
        <div className="acta-impresion">
          <ActaDestruccion acta={actaImprimir} />
        </div>,
        document.body,
      )}
    </main>
  );
}
