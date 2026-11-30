import { useEffect, useRef, useState } from 'react';
import Logo from './Logo.jsx';
import { listarPuntos } from '../services/catalogoService.js';
import '../styles/encabezado.css';

// Encabezado de la aplicación: marca, menú según el rol y datos de la sesión.
// - vistas: opciones del menú que el usuario puede ver ({ id, etiqueta, ayuda })
// - vistaActual: id de la pantalla abierta
// - onCambiarVista(id): se llama al elegir una opción
// - onSalir(): cierra la sesión
export default function Encabezado({ usuario, vistas, vistaActual, onCambiarVista, onSalir }) {
  const [nombrePunto, setNombrePunto] = useState('');
  const menu = useRef(null);

  // El token solo trae el número del punto; el nombre se busca en la lista de puntos
  const idPunto = usuario.id_punto;
  useEffect(() => {
    if (!idPunto) return;
    listarPuntos()
      .then((puntos) => setNombrePunto(puntos.find((p) => p.id_punto === idPunto)?.nombre ?? ''))
      .catch(() => setNombrePunto(''));
  }, [idPunto]);

  // En el celular el menu se desliza de lado: se centra la pestana abierta
  useEffect(() => {
    const nav = menu.current;
    const activa = nav?.querySelector('[aria-current="page"]');
    if (activa && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = activa.offsetLeft - (nav.clientWidth - activa.offsetWidth) / 2;
    }
  }, [vistaActual]);

  return (
    <header className="encabezado">
      <div className="encabezado-marca">
        <Logo />
        <span>Objetos Perdidos UBB</span>
      </div>

      <nav className="encabezado-menu" aria-label="Principal" ref={menu}>
        {vistas.length > 1 && vistas.map((vista) => (
          <button
            key={vista.id}
            type="button"
            aria-current={vista.id === vistaActual ? 'page' : undefined}
            title={vista.ayuda}
            onClick={() => onCambiarVista(vista.id)}
          >
            {vista.etiqueta}
          </button>
        ))}
      </nav>

      <div className="encabezado-sesion">
        {usuario.rol !== 'usuario' && <span className={`encabezado-rol ${usuario.rol}`}>{usuario.rol}</span>}
        <span className="encabezado-nombre">
          {usuario.nombres} {usuario.apellidos}
          {idPunto && ` · ${nombrePunto || `Punto ${idPunto}`}`}
        </span>
        <button type="button" className="encabezado-salir" onClick={onSalir}>
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
