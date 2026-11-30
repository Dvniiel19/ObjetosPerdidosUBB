import { useState } from 'react';
import { crearReclamoService } from '../services/reclamosService.js';
import { obtenerObjetoPorNumero } from '../services/objetoService.js';

const FORMULARIO_VACIO = {
  codigo_objeto: '',
  rut_reclamante: '',
  nombre_reclamante: '',
  evidencia_identidad: '',
  evidencia_propiedad: '',
};

// Acepta el codigo de la etiqueta (BIB-12) o solo el numero (12)
function leerCodigo(texto) {
  const partes = texto.trim().toUpperCase().match(/^(?:([A-Z]{2,6})\s*-\s*)?(\d{1,9})$/);
  return partes ? { codigo: partes[1], numero: Number(partes[2]) } : null;
}

// Busca el objeto del punto del encargado y revisa que siga en custodia
async function buscarObjeto(texto) {
  const etiqueta = leerCodigo(texto);
  if (!etiqueta) {
    throw new Error('Escribe el código de la etiqueta así: BIB-12 o 12.');
  }
  try {
    const objeto = await obtenerObjetoPorNumero(etiqueta.numero, etiqueta.codigo);
    if (objeto.estado !== 'en_custodia') {
      throw new Error('Ese objeto ya no está en custodia, por eso no se puede reclamar.');
    }
    return objeto;
  } catch (err) {
    if (err.status === 403) {
      throw new Error('Ese objeto es de otro punto. Solo puedes registrar entregas de tu punto.', { cause: err });
    }
    throw err;
  }
}

// RF10, paso 1: el Encargado registra la solicitud de reclamo presentada en persona.
export default function CrearReclamoPage({ onContinuar }) {
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [creado, setCreado] = useState(null);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  function actualizar(campo, valor) {
    setFormulario((anterior) => ({ ...anterior, [campo]: valor }));
  }

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setCreado(null);
    setEnviando(true);
    try {
      const objeto = await buscarObjeto(formulario.codigo_objeto);
      const resultado = await crearReclamoService({
        id_objeto: objeto.id_objeto,
        rut_reclamante: formulario.rut_reclamante.trim(),
        nombre_reclamante: formulario.nombre_reclamante.trim(),
        evidencia_identidad: formulario.evidencia_identidad.trim(),
        evidencia_propiedad: formulario.evidencia_propiedad.trim(),
      });
      setCreado(resultado);
      setFormulario(FORMULARIO_VACIO);
    } catch (err) {
      setError(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="dos-columnas">
      <form className="tarjeta principal" onSubmit={enviar}>
        <h2>Nueva solicitud</h2>
        <fieldset disabled={enviando}>
          <div className="fila-campos">
            <label>
              Código del objeto
              <input
                required
                value={formulario.codigo_objeto}
                onChange={(e) => actualizar('codigo_objeto', e.target.value)}
                placeholder="Ej: BIB-12"
                autoCapitalize="characters"
              />
              <span className="ayuda">Está en la etiqueta del objeto y en el catálogo.</span>
            </label>
            <label>
              RUT del reclamante
              <input
                required
                value={formulario.rut_reclamante}
                onChange={(e) => actualizar('rut_reclamante', e.target.value)}
                placeholder="12345678-9"
                pattern="[0-9]{7,8}-[0-9kK]"
              />
              <span className="ayuda">Sin puntos y con guion.</span>
            </label>
          </div>
          <label>
            Nombre del reclamante
            <input
              required
              maxLength={200}
              value={formulario.nombre_reclamante}
              onChange={(e) => actualizar('nombre_reclamante', e.target.value)}
              placeholder="Nombre y apellidos"
            />
          </label>
          <label>
            Evidencia de identidad
            <input
              required
              value={formulario.evidencia_identidad}
              onChange={(e) => actualizar('evidencia_identidad', e.target.value)}
              placeholder="Ej: cédula de identidad vigente revisada en persona"
            />
          </label>
          <label>
            Evidencia de propiedad
            <input
              required
              value={formulario.evidencia_propiedad}
              onChange={(e) => actualizar('evidencia_propiedad', e.target.value)}
              placeholder="Ej: describe el contenido, boleta, fotografía"
            />
          </label>
        </fieldset>
        {creado && (
          <section className="aviso exito" role="status">
            <div>
              <strong>Reclamo #{creado.reclamo.id_reclamo} registrado.</strong>
              <br />
              {creado.mensaje}
              <br />
              <button
                type="button"
                className="boton-enlace"
                onClick={() => onContinuar?.(creado.reclamo.id_reclamo)}
              >
                Gestionar esta solicitud
              </button>
            </div>
          </section>
        )}

        {error && (
          <section className="aviso error" role="alert">
            <div>
              <strong>{error.message}</strong>
              {error.detalles?.length > 0 && (
                <ul>
                  {error.detalles.map((detalle, i) => <li key={i}>{detalle.mensaje}</li>)}
                </ul>
              )}
            </div>
          </section>
        )}
        <div className="acciones">
          <button type="submit" disabled={enviando}>{enviando ? 'Registrando…' : 'Registrar solicitud'}</button>
        </div>
      </form>

      <aside className="lateral">
        <section className="tarjeta">
          <h2>Cómo sigue</h2>
          <ol className="lista-simple">
            <li>La solicitud queda <strong>en revisión</strong>.</li>
            <li>En "Aprobar, verificar y entregar" podrás aprobar/rechazar y, si se aprueba, confirmar la entrega.</li>
          </ol>
        </section>

      </aside>
    </div>
  );
}
