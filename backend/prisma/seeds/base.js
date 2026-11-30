// Datos base compartidos: categorias, puntos de acopio y usuarios.
// Devuelve los registros creados para que los otros seeds los usen.

import bcrypt from 'bcryptjs';

// Clave de prueba para todos los usuarios del seed (solo desarrollo local)
export const CLAVE_PRUEBA = 'clave123';

export async function seedBase(prisma) {
  const clave_hash = await bcrypt.hash(CLAVE_PRUEBA, 10);

  const nombresCategorias = [
    'Electronica',
    'Ropa y accesorios',
    'Documentos y tarjetas',
    'Llaves',
    'Mochilas y bolsos',
    'Utiles y libros',
    'Otros',
  ];

  const metodosPorCategoria = {
    'Electronica': ['Numero de serie', 'Boleta de compra', 'Fotografia con el objeto'],
    'Ropa y accesorios': ['Boleta de compra', 'Fotografia con el objeto', 'Marca y talla'],
    'Documentos y tarjetas': ['Nombre del titular', 'Fotografia del documento', 'Numero de documento'],
    'Llaves': ['Descripcion detallada', 'Fotografia con el objeto', 'Numero de llave'],
    'Mochilas y bolsos': ['Boleta de compra', 'Fotografia con el objeto', 'Contenido de la mochila'],
    'Utiles y libros': ['Boleta de compra', 'Fotografia con el objeto', 'Nombre o numero de serie'],
    'Otros': ['Descripcion detallada', 'Fotografia con el objeto', 'Boleta de compra'],
  };

  const categorias = {};
  for (const nombre of nombresCategorias) {
    categorias[nombre] = await prisma.categoria.create({
      data: {
        nombre,
        metodos_verificacion: metodosPorCategoria[nombre] || [],
      },
    });
  }

  const datosPuntos = {
    biblioteca: { nombre: 'Biblioteca Central', codigo: 'BIB', ubicacion: 'Primer piso, mesón de atención', latitud: -36.821582, longitud: -73.011741 },
    face: { nombre: 'FACE', codigo: 'FACE', ubicacion: 'Facultad de Ciencias Empresariales, secretaría', latitud: -36.821797, longitud: -73.01121 },
    salasAC: { nombre: 'Salas AC', codigo: 'SAC', ubicacion: 'Edificio de salas AC, primer piso', latitud: -36.822548, longitud: -73.01114 },
    arquitectura: { nombre: 'Arquitectura', codigo: 'ARQ', ubicacion: 'Facultad de Arquitectura, hall de entrada', latitud: -36.821262, longitud: -73.01331 },
    gantes: { nombre: 'Gantes', codigo: 'GAN', ubicacion: 'Edificio Gantes, primer piso', latitud: -36.821722, longitud: -73.014268 },
    casino: { nombre: 'Casino', codigo: 'CAS', ubicacion: 'Casino, junto a la caja', latitud: -36.823004, longitud: -73.010456 },
    gimnasio: { nombre: 'Gimnasio', codigo: 'GIM', ubicacion: 'Gimnasio, acceso principal', latitud: -36.822048, longitud: -73.015292 },
    // Punto deshabilitado (RF9): no se ve en la app y su encargado quedo sin oficina
    musica: { nombre: 'Sala de Música', codigo: 'MUS', ubicacion: 'Edificio de artes, segundo piso', latitud: -36.822905, longitud: -73.012610, publicado: false, habilitado: false },
  };

  const puntos = {};
  for (const [clave, datos] of Object.entries(datosPuntos)) {
    puntos[clave] = await prisma.puntoAcopio.create({ data: { publicado: true, ...datos } });
  }

  // El orden importa: las pruebas de Postman usan a Ana, Bruno, Carla y Diego (ids 1 a 4).
  // Bruno y Carla deben seguir siendo los unicos encargados de BIB y FACE.
  const datosUsuarios = {
    admin: { correo_institucional: 'admin@ubiobio.cl', rut: '11111111-1', nombres: 'Ana', apellidos: 'Administradora', rol: 'administrador' },
    encargadoBiblioteca: { correo_institucional: 'encargado.biblioteca@ubiobio.cl', rut: '22222222-2', nombres: 'Bruno', apellidos: 'Encargado', rol: 'encargado', id_punto: puntos.biblioteca.id_punto },
    encargadoFace: { correo_institucional: 'encargado.face@ubiobio.cl', rut: '33333333-3', nombres: 'Carla', apellidos: 'Encargada', rol: 'encargado', id_punto: puntos.face.id_punto },
    estudiante: { correo_institucional: 'estudiante@alumnos.ubiobio.cl', rut: '44444444-4', nombres: 'Diego', apellidos: 'Estudiante', rol: 'usuario' },
    encargadoSalas: { correo_institucional: 'encargado.salasac@ubiobio.cl', rut: '55555555-5', nombres: 'Sofia', apellidos: 'Rivas Pino', rol: 'encargado', id_punto: puntos.salasAC.id_punto },
    encargadoArquitectura: { correo_institucional: 'encargado.arquitectura@ubiobio.cl', rut: '66666666-6', nombres: 'Tomas', apellidos: 'Herrera Vidal', rol: 'encargado', id_punto: puntos.arquitectura.id_punto },
    encargadoGantes: { correo_institucional: 'encargado.gantes@ubiobio.cl', rut: '77777777-7', nombres: 'Valentina', apellidos: 'Paredes Lillo', rol: 'encargado', id_punto: puntos.gantes.id_punto },
    encargadoCasino: { correo_institucional: 'encargado.casino@ubiobio.cl', rut: '88888888-8', nombres: 'Matias', apellidos: 'Fuentes Araya', rol: 'encargado', id_punto: puntos.casino.id_punto },
    encargadoGimnasio: { correo_institucional: 'encargado.gimnasio@ubiobio.cl', rut: '99999999-9', nombres: 'Javiera', apellidos: 'Contreras Mella', rol: 'encargado', id_punto: puntos.gimnasio.id_punto },
    encargadoSinPunto: { correo_institucional: 'rodrigo.saez@ubiobio.cl', rut: '15876432-6', nombres: 'Rodrigo', apellidos: 'Saez Ortega', rol: 'encargado' },
    estudiante2: { correo_institucional: 'camila.reyes@alumnos.ubiobio.cl', rut: '20456789-1', nombres: 'Camila', apellidos: 'Reyes Toro', rol: 'usuario' },
  };

  const usuarios = {};
  for (const [clave, datos] of Object.entries(datosUsuarios)) {
    usuarios[clave] = await prisma.usuario.create({ data: { ...datos, clave_hash } });
  }

  console.log(
    `Base: ${nombresCategorias.length} categorias, ${Object.keys(puntos).length} puntos, ${Object.keys(usuarios).length} usuarios`
  );

  return { categorias, puntos, usuarios };
}
