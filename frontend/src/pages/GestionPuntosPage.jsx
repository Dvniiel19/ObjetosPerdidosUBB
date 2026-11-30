import { useEffect, useState } from 'react';
import { obtenerTodosLosPuntos, listarEncargados, crearPunto, desactivarPunto } from '../services/puntoService.js';
import GestionEncargados from '../components/GestionEncargados.jsx';
import { coincideEncargado } from '../utils/busqueda.js';
import {
    pagina, cabecera, textoCabecera, columnas, tarjetaTablaPrincipal, tarjetaLateral, tabla, cabezaTabla, cuerpoTabla, th, thDerecha, fila, td, tdCorta, tdDerecha,
    nota, notaAcciones, vacio, ayuda, avisoExito, pastillaGris, pastillaVerde, botonFila, botonPeligro, botonPeligroRelleno, pestana,
} from '../styles/clases.js';
import '../styles/tailwind.css';
import '../styles/gestion.css'; // no la usa esta pantalla, pero si otras de la app

const chipEncargado = 'inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-[14px] text-(--text-h) bg-[rgba(1,72,152,0.08)] border border-(--azul-institucional) dark:border-[#8db6ff]';
const opcionEncargado = 'flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 w-full py-2 px-3 text-left text-[15px] bg-(--bg) text-(--text-h) border border-(--border) hover:border-(--azul-institucional)';

// Lee "-36.8216, -73.0117" (como las copia Google Maps); vacio = sin mapa, null = mal escrito
function leerCoordenadas(texto) {
    if (!texto.trim()) return {};
    const partes = texto.split(',').map((parte) => Number(parte.trim()));
    if (partes.length !== 2 || partes.some(Number.isNaN)) return null;
    return { latitud: partes[0], longitud: partes[1] };
}

export default function GestionPuntosPage(){
    const [puntos, setPuntos] = useState([]);
    const [encargados, setEncargados] = useState([]);
    const [nombre, setNombre] = useState('');
    const [codigo, setCodigo] = useState('');
    const [ubicacion, setUbicacion] = useState('');
    const [coordenadas, setCoordenadas] = useState('');
    const [seleccionados, setSeleccionados] = useState([]);
    // id del punto que se esta por desactivar (pide confirmacion antes)
    const [porConfirmar, setPorConfirmar] = useState(null);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    // Aviso del formulario de crear (se muestra junto al boton para que se vea)
    const [avisoFormulario, setAvisoFormulario] = useState(null);
    const [cargando, setCargando] = useState(false);
    const [mostrarTodos, setMostrarTodos] = useState(false);
    const [seccion, setSeccion] = useState('puntos');
    const [buscarEncargado, setBuscarEncargado] = useState('');

    const puntosVisibles = mostrarTodos ? puntos : puntos.slice(0, 5);
    // encargados que se pueden agregar al punto nuevo: primero los que no tienen punto
    const disponibles = encargados
        .filter((enc) => !seleccionados.includes(enc.id_usuario) && coincideEncargado(enc, buscarEncargado))
        .sort((a, b) => Number(Boolean(a.punto)) - Number(Boolean(b.punto)));

    async function cargar(){
        try{
            const [listaPuntos, listaEncargados] = await Promise.all([
                obtenerTodosLosPuntos(),
                listarEncargados(),
            ]);
            setPuntos(listaPuntos);
            setEncargados(listaEncargados);
        } catch (err){
            setError(err.message);
        }
    }
    useEffect(() => {
        cargar();
    }, []);

    //Marcar o desmarcar un encargado para crear un punto
    function alternarEncargado(idUsuario){
        setSeleccionados((actual) =>
        actual.includes(idUsuario)
            ? actual.filter((id) => id !== idUsuario)
            : [...actual, idUsuario]
        );
    }

    // Crear punto
    async function crear(evento){
        evento.preventDefault();
        setError('');
        setMensaje('');
        setAvisoFormulario(null);
        if(seleccionados.length === 0){
            setAvisoFormulario({ tipo: 'error', texto: 'Debes seleccionar al menos un encargado para crear el punto.' });
            return;
        }
        const ubicacionMapa = leerCoordenadas(coordenadas);
        if(!ubicacionMapa){
            setAvisoFormulario({ tipo: 'error', texto: 'Escribe las coordenadas así: -36.8216, -73.0117' });
            return;
        }
        setCargando(true);
        try{
            await crearPunto({nombre, codigo, ubicacion, ...ubicacionMapa, encargados: seleccionados});
            setAvisoFormulario({ tipo: 'exito', texto: 'Punto creado exitosamente.' });
            setNombre('');
            setCodigo('');
            setUbicacion('');
            setCoordenadas('');
            setSeleccionados([]);
            await cargar();
        } catch (err){
            // Si es un error de validacion se muestran los mensajes de cada campo
            setAvisoFormulario({
                tipo: 'error',
                texto: err.detalles?.length ? err.detalles.map((d) => d.mensaje).join('. ') : err.message,
            });
        } finally {
            setCargando(false);
        }
    }

    // Desactivar punto
    async function desactivar(punto){
        setError('');
        setMensaje('');
        setAvisoFormulario(null);
        setCargando(true);
        try{
            await desactivarPunto(punto.id_punto);
            setMensaje(`Punto "${punto.nombre}" desactivado exitosamente.`);
            setPorConfirmar(null);
            await cargar();
        } catch (err){
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }

  return (
    <main className={pagina}>
      <div className={cabecera}>
        <div>
          <h1 className="mb-2">Puntos de acopio</h1>
          <p className={textoCabecera}>Crea puntos nuevos, desactiva los que ya no funcionan y administra a sus encargados.</p>
        </div>
      </div>

      {error && <p role="alert">{error}</p>}

      <div className="flex gap-1 mb-5 border-b border-(--border)" role="tablist" aria-label="Secciones">
        <button type="button" role="tab" className={pestana} aria-selected={seccion === 'puntos'} onClick={() => setSeccion('puntos')}>
          Puntos <span className={pastillaGris}>{puntos.length}</span>
        </button>
        <button type="button" role="tab" className={pestana} aria-selected={seccion === 'encargados'} onClick={() => setSeccion('encargados')}>
          Encargados <span className={pastillaGris}>{encargados.length}</span>
        </button>
      </div>

      {seccion === 'encargados' && <GestionEncargados encargados={encargados} puntos={puntos} onCambio={cargar} />}

      {seccion === 'puntos' && mensaje && <p className={`${avisoExito} mb-4`} role="status">{mensaje}</p>}

      {seccion === 'puntos' && (
        <div className={columnas}>
          <section className={tarjetaTablaPrincipal} aria-label="Puntos registrados">
            <table className={tabla}>
              <thead className={cabezaTabla}>
                <tr>
                  <th className={th}>Punto</th>
                  <th className={th}>Encargados</th>
                  <th className={th}>En custodia</th>
                  <th className={th}>Estado</th>
                  <th className={thDerecha}>Acciones</th>
                </tr>
              </thead>
              <tbody className={cuerpoTabla}>
                {puntosVisibles.map((punto) => {
                  const enCustodia = punto._count.objetos;
                  return (
                    <tr key={punto.id_punto} className={fila}>
                      <td className={td}>
                        <div className="font-semibold">{punto.nombre} <span className={pastillaGris}>{punto.codigo}</span></div>
                        <small className={nota}>{punto.ubicacion}</small>
                        {punto.latitud != null && (
                          <a
                            className="text-[14px] text-(--azul-institucional) underline"
                            href={`https://www.google.com/maps?q=${punto.latitud},${punto.longitud}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Ver en el mapa
                          </a>
                        )}
                      </td>
                      <td className={tdCorta} data-etiqueta="Encargados">
                        {punto.encargados.length > 0
                          ? punto.encargados.map((e) => <div key={e.id_usuario}>{e.nombres} {e.apellidos}</div>)
                          : <span className="text-[14px] text-(--text)">Sin encargado</span>}
                      </td>
                      <td className={tdCorta} data-etiqueta="En custodia">{enCustodia}</td>
                      <td className={td} data-etiqueta="Estado">
                        {punto.habilitado
                          ? <span className={pastillaVerde}>Habilitado</span>
                          : <span className={pastillaGris}>Desactivado</span>}
                      </td>
                      <td className={tdDerecha}>
                        {punto.habilitado && enCustodia > 0 && (
                          <>
                            <button type="button" className={botonPeligro} disabled>Desactivar</button>
                            <small className={notaAcciones}>Tiene objetos en custodia</small>
                          </>
                        )}
                        {punto.habilitado && enCustodia === 0 && porConfirmar !== punto.id_punto && (
                          <button
                            type="button"
                            className={botonPeligro}
                            disabled={cargando}
                            onClick={() => setPorConfirmar(punto.id_punto)}
                          >
                            Desactivar
                          </button>
                        )}
                        {porConfirmar === punto.id_punto && (
                          <>
                            <button
                              type="button"
                              className={botonPeligroRelleno}
                              disabled={cargando}
                              onClick={() => desactivar(punto)}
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
                            <small className={notaAcciones}>Sus encargados quedarán sin oficina.</small>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {puntos.length === 0 && <p className={vacio}>Todavía no hay puntos de acopio.</p>}
            {puntos.length > 5 && (
              <div className="p-4 text-center">
                <button
                  type="button"
                  className={botonFila}
                  aria-expanded={mostrarTodos}
                  onClick={() => setMostrarTodos((actual) => !actual)}
                >
                  {mostrarTodos ? 'Ver menos' : `Ver más (${puntos.length - 5} ocultos)`}
                </button>
              </div>
            )}
          </section>

          <form className={tarjetaLateral} onSubmit={crear}>
            <h2 className="m-0">Crear punto de acopio</h2>
            <fieldset disabled={cargando}>
              <label>
                Nombre
                <input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej: Edificio de Ingeniería"
                  minLength={3}
                  maxLength={25}
                  required
                />
                <span className={ayuda}>No puede repetirse con otro punto.</span>
              </label>
              <label>
                Código
                <input
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                  placeholder="Ej: ING"
                  minLength={2}
                  maxLength={6}
                  pattern="[A-Za-z]{2,6}"
                  required
                />
                <span className={ayuda}>De 2 a 6 letras. Va antes del número de cada objeto (ING-1, ING-2…).</span>
              </label>
              <label>
                Ubicación
                <input
                  value={ubicacion}
                  onChange={(e) => setUbicacion(e.target.value)}
                  placeholder="Edificio, piso y referencia"
                  minLength={5}
                  maxLength={50}
                  required
                />
              </label>
              <label>
                Coordenadas (opcional)
                <input
                  value={coordenadas}
                  onChange={(e) => setCoordenadas(e.target.value)}
                  placeholder="-36.8216, -73.0117"
                />
                <span className={ayuda}>En Google Maps haz clic derecho sobre el lugar y copia las coordenadas. Con ellas el punto aparece en el mapa para externos.</span>
              </label>
              <fieldset className="grid gap-2.5 py-2.5 px-3.5 border border-(--border) rounded-[8px]">
                <legend>Encargados (al menos uno)</legend>
                {seleccionados.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {seleccionados.map((id) => {
                      const enc = encargados.find((e) => e.id_usuario === id);
                      return (
                        <button type="button" key={id} className={chipEncargado} onClick={() => alternarEncargado(id)} title="Quitar">
                          {enc ? `${enc.nombres} ${enc.apellidos}` : `Encargado ${id}`} <span aria-hidden="true">&times;</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  type="search"
                  value={buscarEncargado}
                  onChange={(e) => setBuscarEncargado(e.target.value)}
                  placeholder="Buscar por nombre o RUT"
                  aria-label="Buscar encargado"
                />
                <div className="grid gap-1.5">
                  {disponibles.slice(0, 5).map((enc) => (
                    <button
                      type="button"
                      key={enc.id_usuario}
                      className={opcionEncargado}
                      onClick={() => { alternarEncargado(enc.id_usuario); setBuscarEncargado(''); }}
                    >
                      <span>{enc.nombres} {enc.apellidos}</span>
                      <span className={`${ayuda} text-right`}>{enc.punto ? `hoy en ${enc.punto.nombre}` : 'sin punto'}</span>
                    </button>
                  ))}
                  {disponibles.length > 5 && <span className={ayuda}>Y {disponibles.length - 5} más: escribe para encontrarlos.</span>}
                  {disponibles.length === 0 && (
                    <span className={ayuda}>{buscarEncargado ? 'Nadie coincide con la búsqueda.' : 'No quedan encargados por elegir.'}</span>
                  )}
                </div>
              </fieldset>
              {avisoFormulario?.tipo === 'error' && <p role="alert">{avisoFormulario.texto}</p>}
              {avisoFormulario?.tipo === 'exito' && <p className={avisoExito} role="status">{avisoFormulario.texto}</p>}
              <button type="submit" className="w-full">{cargando ? 'Guardando…' : 'Crear punto'}</button>
            </fieldset>
            <p className={ayuda}>
              Al desactivar un punto, deja de verse para los usuarios y sus encargados quedan sin oficina.
            </p>
          </form>
        </div>
      )}
    </main>
  );
}
