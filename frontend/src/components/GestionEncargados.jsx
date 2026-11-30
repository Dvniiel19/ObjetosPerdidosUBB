import { useState } from 'react';
import { crearEncargado, cambiarPuntoEncargado, desactivarEncargado } from '../services/puntoService.js';
import { formatearRut } from '../services/authService.js';
import { coincideEncargado } from '../utils/busqueda.js';
import Paginacion from './Paginacion.jsx';
import {
    tarjeta, tarjetaTabla, tabla, cabezaTabla, cuerpoTabla, th, thDerecha, fila, td, tdCorta, tdDerecha, nota, notaAcciones, vacio, ayuda, avisoExito,
    botonFila, botonPrincipal, botonPeligro, botonPeligroRelleno,
} from '../styles/clases.js';

const POR_PAGINA = 10;
const celda = td.replace('align-top', 'align-middle');
const celdaCorta = tdCorta.replace('align-top', 'align-middle');
const celdaDerecha = tdDerecha.replace('align-top', 'align-middle');

export default function GestionEncargados({ encargados, puntos, onCambio }){
    const [rut, setRut] = useState('');
    const [nombres, setNombres] = useState('');
    const [apellidos, setApellidos] = useState('');
    const [correo, setCorreo] = useState('');
    const [idPunto, setIdPunto] = useState('');
    const [claveNueva, setClaveNueva] = useState(null);
    const [destinos, setDestinos] = useState({});
    const [porConfirmar, setPorConfirmar] = useState(null);
    const [errorFormulario, setErrorFormulario] = useState('');
    const [avisoTabla, setAvisoTabla] = useState(null);
    const [cargando, setCargando] = useState(false);
    const [mostrarFormulario, setMostrarFormulario] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    // '' = todos, 'sin' = sin punto, o el id de un punto
    const [filtroPunto, setFiltroPunto] = useState('');
    const [paginaActual, setPaginaActual] = useState(1);

    const puntosHabilitados = puntos.filter((p) => p.habilitado);
    const filtrados = encargados.filter((enc) => coincideEncargado(enc, busqueda) && (
        filtroPunto === '' || (filtroPunto === 'sin' ? !enc.punto : enc.punto?.id_punto === Number(filtroPunto))
    ));
    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
    const pagina = Math.min(paginaActual, totalPaginas);
    const visibles = filtrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

    function esUnico(encargado){
        const punto = puntos.find((p) => p.id_punto === encargado.punto?.id_punto);
        return Boolean(punto?.habilitado) && punto.encargados.length === 1;
    }

    function textoError(err){
        return err.detalles?.length ? err.detalles.map((d) => d.mensaje).join('. ') : err.message;
    }

    // '' es la opcion "Sin punto"
    function elegirDestino(idUsuario, valor){
        setDestinos({ ...destinos, [idUsuario]: valor === '' ? '' : Number(valor) });
    }

    function cerrarFormulario(){
        setMostrarFormulario(false);
        setErrorFormulario('');
    }

    async function crear(evento){
        evento.preventDefault();
        setErrorFormulario('');
        setClaveNueva(null);
        setCargando(true);
        try{
            const { encargado, clave_temporal } = await crearEncargado({
                rut,
                nombres,
                apellidos,
                correo,
                id_punto: Number(idPunto),
            });
            setClaveNueva({ nombre: `${encargado.nombres} ${encargado.apellidos}`, clave: clave_temporal });
            setRut('');
            setNombres('');
            setApellidos('');
            setCorreo('');
            setIdPunto('');
            setMostrarFormulario(false);
            await onCambio();
        } catch (err){
            setErrorFormulario(textoError(err));
        } finally {
            setCargando(false);
        }
    }

    async function mover(encargado){
        setAvisoTabla(null);
        setPorConfirmar(null);
        setCargando(true);
        try{
            const actualizado = await cambiarPuntoEncargado(destinos[encargado.id_usuario], encargado.id_usuario);
            setAvisoTabla({ tipo: 'exito', texto: `${encargado.nombres} ${encargado.apellidos} ahora está en ${actualizado.punto.nombre}.` });
            setDestinos({});
            await onCambio();
        } catch (err){
            setAvisoTabla({ tipo: 'error', texto: textoError(err) });
        } finally {
            setCargando(false);
        }
    }

    async function desactivar(encargado){
        setAvisoTabla(null);
        setCargando(true);
        try{
            await desactivarEncargado(encargado.id_usuario);
            setAvisoTabla({ tipo: 'exito', texto: `La cuenta de ${encargado.nombres} ${encargado.apellidos} fue desactivada.` });
            setPorConfirmar(null);
            await onCambio();
        } catch (err){
            setAvisoTabla({ tipo: 'error', texto: textoError(err) });
        } finally {
            setCargando(false);
        }
    }

  return (
    <div className="grid gap-4">
      {avisoTabla?.tipo === 'error' && <p className="m-0" role="alert">{avisoTabla.texto}</p>}
      {avisoTabla?.tipo === 'exito' && <p className={avisoExito} role="status">{avisoTabla.texto}</p>}

      {claveNueva && (
        <div className={avisoExito} role="status">
          <p>Cuenta creada para <strong>{claveNueva.nombre}</strong>. Su clave temporal es:</p>
          <p className="my-2 font-[monospace] text-[22px] font-bold tracking-[0.12em]">{claveNueva.clave}</p>
          <p>Entrégasela ahora: por seguridad no se vuelve a mostrar.</p>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              className={botonFila}
              onClick={() => navigator.clipboard?.writeText(claveNueva.clave).catch(() => {})}
            >
              Copiar
            </button>
            <button type="button" className={botonFila} onClick={() => setClaveNueva(null)}>
              Ya la anoté
            </button>
          </div>
        </div>
      )}

      {mostrarFormulario && (
        <form className={tarjeta} onSubmit={crear}>
          <h2 className="m-0">Nuevo encargado</h2>
          <fieldset disabled={cargando} className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
            <label className="content-start">
              Nombres
              <input
                value={nombres}
                onChange={(e) => setNombres(e.target.value)}
                placeholder="Ej: Elena"
                minLength={2}
                maxLength={60}
                required
              />
            </label>
            <label className="content-start">
              Apellidos
              <input
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
                placeholder="Ej: Rojas Soto"
                minLength={2}
                maxLength={60}
                required
              />
            </label>
            <label className="content-start">
              RUT
              <input
                value={rut}
                onChange={(e) => setRut(formatearRut(e.target.value))}
                placeholder="12.345.678-9"
                maxLength={12}
                required
              />
              <span className={ayuda}>Con este RUT va a iniciar sesión.</span>
            </label>
            <label className="content-start">
              Correo institucional
              <input
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="nombre@ubiobio.cl"
                required
              />
              <span className={ayuda}>Debe terminar en @ubiobio.cl o @ubb.cl.</span>
            </label>
            <label className="content-start">
              Punto de acopio
              <select value={idPunto} onChange={(e) => setIdPunto(e.target.value)} required>
                <option value="">Elige un punto</option>
                {puntosHabilitados.map((p) => (
                  <option key={p.id_punto} value={p.id_punto}>{p.nombre}</option>
                ))}
              </select>
            </label>
          </fieldset>
          {errorFormulario && <p className="m-0" role="alert">{errorFormulario}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={botonFila} disabled={cargando} onClick={cerrarFormulario}>
              Cancelar
            </button>
            <button type="submit" disabled={cargando}>{cargando ? 'Guardando…' : 'Crear encargado'}</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex-[3_1_260px]">
          Buscar
          <input
            type="search"
            value={busqueda}
            onChange={(e) => { setBusqueda(e.target.value); setPaginaActual(1); }}
            placeholder="Nombre, RUT o correo"
          />
        </label>
        <label className="flex-[1_1_200px]">
          Punto
          <select className="h-12" value={filtroPunto} onChange={(e) => { setFiltroPunto(e.target.value); setPaginaActual(1); }}>
            <option value="">Todos</option>
            <option value="sin">Sin punto</option>
            {puntosHabilitados.map((p) => (
              <option key={p.id_punto} value={p.id_punto}>{p.nombre}</option>
            ))}
          </select>
        </label>
        {!mostrarFormulario && (
          <button type="button" className={`${botonPrincipal} ml-auto`} onClick={() => setMostrarFormulario(true)}>
            + Nuevo encargado
          </button>
        )}
      </div>

      <section className={tarjetaTabla} aria-label="Encargados">
        <table className={tabla}>
          <thead className={cabezaTabla}>
            <tr>
              <th className={th}>Encargado</th>
              <th className={th}>RUT</th>
              <th className={th}>Punto</th>
              <th className={thDerecha}>Acciones</th>
            </tr>
          </thead>
          <tbody className={cuerpoTabla}>
            {visibles.map((enc) => {
              const unico = esUnico(enc);
              const actual = enc.punto?.id_punto ?? '';
              const destino = destinos[enc.id_usuario] ?? actual;
              const [usuarioCorreo, dominioCorreo] = enc.correo_institucional.split('@');
              return (
                <tr key={enc.id_usuario} className={fila}>
                  <td className={celda}>
                    <div className="font-semibold">{enc.nombres} {enc.apellidos}</div>
                    <small className={nota}>{usuarioCorreo}@<wbr />{dominioCorreo}</small>
                  </td>
                  <td className={`${celdaCorta} whitespace-nowrap`} data-etiqueta="RUT">{formatearRut(enc.rut)}</td>
                  <td className={celda} data-etiqueta="Punto">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        className="w-auto min-w-[180px] max-sm:flex-1"
                        aria-label={`Punto de ${enc.nombres} ${enc.apellidos}`}
                        value={destino}
                        disabled={cargando || unico}
                        onChange={(e) => elegirDestino(enc.id_usuario, e.target.value)}
                      >
                        {!enc.punto && <option value="">Sin punto</option>}
                        {puntosHabilitados.map((p) => (
                          <option key={p.id_punto} value={p.id_punto}>{p.nombre}</option>
                        ))}
                      </select>
                      {destino !== actual && (
                        <button type="button" className={botonFila} disabled={cargando} onClick={() => mover(enc)}>
                          Mover
                        </button>
                      )}
                    </div>
                    {unico && <small className={`${nota} mt-1.5`}>Es el único encargado de este punto.</small>}
                  </td>
                  <td className={celdaDerecha}>
                    {porConfirmar !== enc.id_usuario && (
                      <button
                        type="button"
                        className={botonPeligro}
                        disabled={cargando || unico}
                        title={unico ? 'Asigna otro encargado a su punto antes de desactivarlo' : undefined}
                        onClick={() => setPorConfirmar(enc.id_usuario)}
                      >
                        Desactivar
                      </button>
                    )}
                    {porConfirmar === enc.id_usuario && (
                      <>
                        <button
                          type="button"
                          className={botonPeligroRelleno}
                          disabled={cargando}
                          onClick={() => desactivar(enc)}
                        >
                          Sí, desactivar
                        </button>{' '}
                        <button
                          type="button"
                          className={botonFila}
                          disabled={cargando}
                          onClick={() => setPorConfirmar(null)}
                        >
                          Cancelar
                        </button>
                        <small className={notaAcciones}>Ya no podrá iniciar sesión.</small>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtrados.length === 0 && (
          <p className={vacio}>{encargados.length === 0 ? 'No hay encargados activos.' : 'Ningún encargado coincide con la búsqueda.'}</p>
        )}
        <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiar={setPaginaActual} />
      </section>
      <p className={`${ayuda} m-0`}>
        Un punto habilitado nunca puede quedar sin encargado: para mover o desactivar al único de un punto, primero asigna otro.
      </p>
    </div>
  );
}
