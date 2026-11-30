import prisma from '../config/prisma.js';
import { errorConCodigo } from '../utils/errorConCodigo.js';
import { DIAS_TOTAL_CUSTODIA } from './retencionService.js';

// Las fechas de los filtros (AAAA-MM-DD) se interpretan en hora de Chile.
// La diferencia con UTC cambia en el año (-03:00 verano, -04:00 invierno).
function diferenciaChile(fechaTexto) {
  const partes = new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    timeZoneName: 'longOffset',
  }).formatToParts(new Date(`${fechaTexto}T12:00:00Z`));

  return partes.find((p) => p.type === 'timeZoneName').value.replace('GMT', '') || '+00:00';
}

function inicioDiaChile(fechaTexto) {
  return new Date(`${fechaTexto}T00:00:00${diferenciaChile(fechaTexto)}`);
}

function finDiaChile(fechaTexto) {
  return new Date(`${fechaTexto}T23:59:59.999${diferenciaChile(fechaTexto)}`);
}

// Fotos del objeto en el orden en que se registraron (1 a 3)
const SELECT_FOTOGRAFIAS = {
  select: { posicion: true, archivo_url: true },
  orderBy: { posicion: 'asc' },
};

// Categorías cuyas fotos no se publican porque muestran datos personales
// (RUT, nombre, foto del titular). El encargado igual las registra para uso interno.
const CATEGORIAS_SIN_FOTOS_PUBLICAS = ['Documentos y tarjetas'];

// Para el catálogo público: si la categoría es privada se quitan las fotos
// y se marca con fotos_privadas para que el frontend muestre el aviso.
function ocultarFotosPrivadas(objeto) {
  if (!CATEGORIAS_SIN_FOTOS_PUBLICAS.includes(objeto.categoria?.nombre)) {
    return { ...objeto, fotos_privadas: false };
  }
  return { ...objeto, fotografias: [], fotos_privadas: true };
}

// Catalogo publico: solo objetos publicados y que siguen en custodia.
// Los no publicados, entregados, no reclamados o dados de baja no se muestran.
// Si viene "texto", filtra por descripcion o lugar de hallazgo (sin importar mayusculas).
export async function listarCatalogo({ texto, categoria, fechaDesde, fechaHasta, lugar, punto } = {}) {
   const busqueda = texto?.trim();
  const busquedaLugar = lugar?.trim();

  const where = {
    publicado: true,
    estado: 'en_custodia',
    // Solo objetos de puntos visibles y funcionando (igual que el filtro de puntos)
    punto: { publicado: true, habilitado: true },
    ...(categoria && { id_categoria: categoria }),
    ...(punto && { id_punto: punto }),
    ...(fechaDesde && fechaHasta && {
      hallado_en: { gte: inicioDiaChile(fechaDesde), lte: finDiaChile(fechaHasta) },
    }),
    ...(fechaDesde && !fechaHasta && {
      hallado_en: { gte: inicioDiaChile(fechaDesde) },
    }),
    ...(!fechaDesde && fechaHasta && {
      hallado_en: { lte: finDiaChile(fechaHasta) },
    }),
    ...(busqueda && {
      OR: [
        { descripcion: { contains: busqueda, mode: 'insensitive' } },
        { lugar_hallazgo: { contains: busqueda, mode: 'insensitive' } },
      ],
    
    }),
    ...(busquedaLugar && {
      lugar_hallazgo: { contains: busquedaLugar, mode: 'insensitive' },
    }),
  };

  const objetos = await prisma.objeto.findMany({
    where,
    select: {
      id_objeto: true,
      descripcion: true,
      hallado_en: true,
      lugar_hallazgo: true,
      categoria: { select: { id_categoria: true, nombre: true } },
      punto: { select: { id_punto: true, nombre: true, ubicacion: true } },
      fotografias: SELECT_FOTOGRAFIAS,
    },
    orderBy: { hallado_en: 'desc' },
  });

  return objetos.map(ocultarFotosPrivadas);
}

// Detalle publico: mismas reglas que el catalogo (publicado, en custodia y de un punto disponible).
// Si no cumple, se responde 404 para no revelar objetos ocultos.
export async function obtenerDetalleObjeto(idObjeto) {
  const objeto = await prisma.objeto.findFirst({
    where: { id_objeto: idObjeto, publicado: true, estado: 'en_custodia', punto: { publicado: true, habilitado: true } },
    select: {
      id_objeto: true,
      descripcion: true,
      hallado_en: true,
      lugar_hallazgo: true,
      registrado_en: true,
      numero_en_punto: true,
      categoria: { select: { id_categoria: true, nombre: true, metodos_verificacion: true } },
      punto: { select: { id_punto: true, nombre: true, ubicacion: true, codigo: true, latitud: true, longitud: true } },
      fotografias: SELECT_FOTOGRAFIAS,
    },
  });

  if (!objeto) {
    throw errorConCodigo('El objeto no existe', 404);
  }

  // Plazo de retiro: 1 año desde que se registro
  const disponibleHasta = new Date(objeto.registrado_en);
  disponibleHasta.setDate(disponibleHasta.getDate() + DIAS_TOTAL_CUSTODIA);

  return ocultarFotosPrivadas({ ...objeto, disponible_hasta: disponibleHasta });
}

function validarContextoEncargado(encargado) {
  if (
    encargado?.rol !== 'encargado' ||
    !Number.isInteger(encargado.id_usuario) ||
    encargado.id_usuario <= 0 ||
    !Number.isInteger(encargado.id_punto) ||
    encargado.id_punto <= 0
  ) {
    const error = new Error(
      'Se requiere un encargado con un punto de acopio asignado',
    );

    error.statusCode = 403;
    throw error;
  }
}

async function validarCategoriaExistente(idCategoria) {
  const categoria = await prisma.categoria.findUnique({
    where: {
      id_categoria: idCategoria,
    },
    select: {
      id_categoria: true,
    },
  });

  if (!categoria) {
    const error = new Error('La categoría seleccionada no existe');

    error.statusCode = 400;
    throw error;
  }
}

export async function registrarObjeto(datos, encargado) {
  validarContextoEncargado(encargado);

  const fotografias = datos.fotografias;

  if (
    !Array.isArray(fotografias) ||
    fotografias.length < 1 ||
    fotografias.length > 3
  ) {
    const error = new Error(
      'Debes adjuntar entre una y tres fotografías',
    );

    error.statusCode = 400;
    throw error;
  }

  await validarCategoriaExistente(datos.id_categoria);

  // El contador del punto se incrementa en la base de datos y el objeto se crea en la misma
  // transaccion: dos encargados registrando a la vez nunca reciben el mismo numero
  return prisma.$transaction(async (tx) => {
    const punto = await tx.puntoAcopio.update({
      where: { id_punto: encargado.id_punto },
      data: { ultimo_numero: { increment: 1 } },
      select: { ultimo_numero: true },
    });

    return tx.objeto.create({
    data: {
      numero_en_punto: punto.ultimo_numero,
      id_categoria: datos.id_categoria,
      descripcion: datos.descripcion,
      hallado_en: new Date(datos.hallado_en),
      lugar_hallazgo: datos.lugar_hallazgo,
      id_punto: encargado.id_punto,
      registrado_por: encargado.id_usuario,
      estado: 'en_custodia',
      publicado: true,
      fotografias: {
        create: fotografias.map((fotografia, indice) => ({
          posicion: indice + 1,
          archivo_url: fotografia.archivo_url,
        })),
      },
    },
    include: {
      punto: { select: { codigo: true } },
      fotografias: {
        select: {
          posicion: true,
          archivo_url: true,
        },
        orderBy: {
          posicion: 'asc',
        },
      },
    },
    });
  });
}

function validarEncargado(encargado) {
  if (encargado?.rol !== 'encargado' || !encargado.id_punto) {
    throw errorConCodigo('Solo un encargado con oficina asignada puede editar un objeto', 403);
  }
}

const camposEditables = ['id_categoria', 'descripcion', 'lugar_hallazgo', 'hallado_en'];

// Datos que necesita la pantalla de correccion
const SELECT_PARA_EDITAR = {
  id_objeto: true,
  numero_en_punto: true,
  id_categoria: true,
  descripcion: true,
  lugar_hallazgo: true,
  hallado_en: true,
  estado: true,
  id_punto: true,
  punto: { select: { codigo: true } },
};

function sonIguales(a, b) {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  return a === b;
}

export async function obtenerObjetoParaEditar(idObjeto, encargado) {
  validarEncargado(encargado);

  const objeto = await prisma.objeto.findUnique({
    where: { id_objeto: idObjeto },
    select: SELECT_PARA_EDITAR,
  });

  if (!objeto) {
    throw errorConCodigo('El objeto no existe', 404);
  }

  if (objeto.id_punto !== encargado.id_punto) {
    throw errorConCodigo('Solo puedes editar objetos de tu oficina', 403);
  }
  return objeto;
}

// Busca por el numero que el encargado ve en la etiqueta (por ejemplo el 12 de BIB-12).
// Como el numero se repite entre puntos, siempre se busca dentro del punto del encargado.
// Si viene la sigla (BIB de BIB-12) se revisa que sea la del punto del encargado.
export async function obtenerObjetoPorNumero(numero, encargado, codigo) {
  validarEncargado(encargado);

  if (codigo !== undefined) {
    const sigla = String(codigo).trim().toUpperCase();
    const punto = await prisma.puntoAcopio.findUnique({
      where: { id_punto: encargado.id_punto },
      select: { codigo: true },
    });
    if (punto?.codigo !== sigla) {
      throw errorConCodigo(`Ese objeto es de otro punto. Solo puedes corregir objetos de tu punto (${punto?.codigo}).`, 403);
    }
  }

  const objeto = await prisma.objeto.findUnique({
    where: {
      id_punto_numero_en_punto: { id_punto: encargado.id_punto, numero_en_punto: numero },
    },
    select: SELECT_PARA_EDITAR,
  });

  if (!objeto) {
    throw errorConCodigo('Tu punto no tiene un objeto con ese numero', 404);
  }
  return objeto;
}

export async function editarObjeto(idObjeto, datos, encargado) {
  const objeto = await obtenerObjetoParaEditar(idObjeto, encargado);

  if (objeto.estado !== 'en_custodia') {
    throw errorConCodigo('Solo se pueden editar objeos que esten en custodia', 409);
  }
  const nuevos = { ...datos, hallado_en: new Date(datos.hallado_en) };
  const cambios = {};
  const valoresAnteriores = {};

  for (const campo of camposEditables) {
    if (!sonIguales(objeto[campo], nuevos[campo])) {
      cambios[campo] = nuevos[campo];
      valoresAnteriores[campo] = objeto[campo] instanceof Date
        ? objeto[campo].toISOString()
        : objeto[campo];
    }
  }

  if (Object.keys(cambios).length === 0) {
    throw errorConCodigo('No hay cambios que registrar', 400);
  }

  // Si cambia la categoria, validar que exista
  if (cambios.id_categoria !== undefined) {
    const categoria = await prisma.categoria.findUnique({
      where: { id_categoria: cambios.id_categoria },
    });
    if (!categoria) {
      throw errorConCodigo(' La categoria seleccionada no existe', 400);
    }
  }

  // Actualizar el objeto y registrar el historial
  const [objetoEditable] = await prisma.$transaction([
    prisma.objeto.update({
      where: { id_objeto: idObjeto, estado: 'en_custodia', id_punto: encargado.id_punto },
      data: cambios,
    }),
    prisma.historialObjeto.create({
      data: {
        id_objeto: idObjeto,
        modificado_por: encargado.id_usuario,
        motivo: datos.motivo,
        valores_anteriores: valoresAnteriores,
      },
    }),
  ]);

  return objetoEditable;
}
