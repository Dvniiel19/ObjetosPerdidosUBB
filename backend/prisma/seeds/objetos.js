import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARPETA_FOTOS_OBJETOS, RUTA_PUBLICA_FOTOS_OBJETOS } from '../../src/config/almacenamiento.js';
import { hace, sumarDias, sumarMinutos, DIAS_PARA_ALERTA } from './fechas.js';

// Fotos de ejemplo (ilustraciones) guardadas junto al seed.
// Al correr el seed se copian a la carpeta de subidas (uploads/objetos, que no se sube a git).
const CARPETA_FOTOS_SEED = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fotos');

// Objetos de todos los puntos y en todos los estados del ciclo de vida.
// "dias" es hace cuantos dias se encontro. La clave (b1 = BIB-1) la usan los otros seeds.
// Las pruebas de Postman necesitan: BIB-1 celular en custodia, BIB-3 tarjeta, BIB-6 no reclamado,
// FACE-1 y una sola "calculadora" en custodia en BIB.
export async function seedObjetos(prisma, { categorias, puntos, usuarios }) {
  const bib = { punto: puntos.biblioteca, registrador: usuarios.encargadoBiblioteca };
  const face = { punto: puntos.face, registrador: usuarios.encargadoFace };
  const sac = { punto: puntos.salasAC, registrador: usuarios.encargadoSalas };
  const arq = { punto: puntos.arquitectura, registrador: usuarios.encargadoArquitectura };
  const gan = { punto: puntos.gantes, registrador: usuarios.encargadoGantes };
  const cas = { punto: puntos.casino, registrador: usuarios.encargadoCasino };
  const gim = { punto: puntos.gimnasio, registrador: usuarios.encargadoGimnasio };

  const objetos = [
    // Biblioteca Central
    { clave: 'b1', ...bib, categoria: 'Electronica', descripcion: 'Celular iPhone negro con funda azul', foto: 'seed-celular.png', dias: 40, hora: '10:30', lugar: 'Sala de estudio, segundo piso biblioteca' },
    { clave: 'b2', ...bib, categoria: 'Electronica', descripcion: 'Audífonos inalámbricos blancos en estuche', foto: 'seed-audifonos.png', dias: 36, hora: '15:00', lugar: 'Biblioteca, mesas del primer piso' },
    { clave: 'b3', ...bib, categoria: 'Documentos y tarjetas', descripcion: 'Tarjeta TNE a nombre de Fernanda Soto Leiva', foto: 'seed-tarjeta.png', dias: 31, hora: '09:15', lugar: 'Entrada de la biblioteca' },
    { clave: 'b4', ...bib, categoria: 'Utiles y libros', descripcion: 'Calculadora científica Casio gris', foto: 'seed-calculadora.png', dias: 29, hora: '11:45', lugar: 'Sala de computación' },
    { clave: 'b5', ...bib, categoria: 'Documentos y tarjetas', descripcion: 'Billetera café con cédula de identidad a nombre de Cristobal Pino Araya', dias: 1, hora: '10:00', lugar: 'Biblioteca, baño primer piso', publicado: false },
    { clave: 'b6', ...bib, categoria: 'Ropa y accesorios', descripcion: 'Bufanda roja de lana', dias: 480, hora: '09:00', lugar: 'Biblioteca, perchero', estado: 'no_reclamado' },
    { clave: 'b7', ...bib, categoria: 'Electronica', descripcion: 'Notebook HP gris con stickers en la tapa', foto: 'seed-notebook.png', dias: 6, hora: '18:20', lugar: 'Biblioteca, cubículo 4 del tercer piso' },
    { clave: 'b8', ...bib, categoria: 'Otros', descripcion: 'Lentes ópticos de marco negro en estuche café', foto: 'seed-lentes.png', dias: 15, hora: '12:40', lugar: 'Biblioteca, mesón de préstamo' },
    { clave: 'b9', ...bib, categoria: 'Utiles y libros', descripcion: 'Cuaderno universitario rojo con apuntes de Cálculo', foto: 'seed-cuaderno.png', dias: 20, hora: '16:10', lugar: 'Biblioteca, sala de estudio grupal' },
    { clave: 'b10', ...bib, categoria: 'Electronica', descripcion: 'Pendrive Kingston de 32 GB con llavero', dias: 70, hora: '13:00', lugar: 'Biblioteca, sala de computación', estado: 'entregado' },
    { clave: 'b11', ...bib, categoria: 'Ropa y accesorios', descripcion: 'Chaqueta impermeable azul talla L', foto: 'seed-chaqueta.png', dias: 350, hora: '17:30', lugar: 'Biblioteca, perchero de la entrada' },
    { clave: 'b12', ...bib, categoria: 'Utiles y libros', descripcion: 'Libro "Cálculo de una variable" de Stewart', foto: 'seed-libro.png', dias: 360, hora: '11:00', lugar: 'Biblioteca, carro de devolución' },
    { clave: 'b13', ...bib, categoria: 'Otros', descripcion: 'Reloj Casio digital negro', dias: 520, hora: '10:20', lugar: 'Biblioteca, baño segundo piso', estado: 'dado_de_baja' },
    { clave: 'b14', ...bib, categoria: 'Ropa y accesorios', descripcion: 'Gorro de lana gris con pompón', foto: 'seed-gorro.png', dias: 400, hora: '08:50', lugar: 'Biblioteca, sala de lectura', estado: 'no_reclamado' },

    // FACE
    { clave: 'f1', ...face, categoria: 'Mochilas y bolsos', descripcion: 'Mochila negra marca Totto con cuadernos', foto: 'seed-mochila.png', dias: 38, hora: '13:20', lugar: 'FACE, sala de estudio' },
    { clave: 'f2', ...face, categoria: 'Llaves', descripcion: 'Llavero con tres llaves y un peluche rojo', foto: 'seed-llavero.png', dias: 33, hora: '14:00', lugar: 'FACE, pasillo segundo piso' },
    { clave: 'f3', ...face, categoria: 'Ropa y accesorios', descripcion: 'Polerón gris con capucha talla M', foto: 'seed-poleron.png', dias: 26, hora: '12:30', lugar: 'FACE, auditorio' },
    { clave: 'f4', ...face, categoria: 'Otros', descripcion: 'Botella metálica azul con stickers', foto: 'seed-botella.png', dias: 23, hora: '13:00', lugar: 'FACE, patio central' },
    { clave: 'f5', ...face, categoria: 'Electronica', descripcion: 'Celular Samsung con pantalla trizada', dias: 100, hora: '13:30', lugar: 'FACE, laboratorio de computación', estado: 'entregado' },
    { clave: 'f6', ...face, categoria: 'Electronica', descripcion: 'Tablet Samsung Galaxy Tab con funda negra', foto: 'seed-tablet.png', dias: 8, hora: '10:50', lugar: 'FACE, sala 201' },
    { clave: 'f7', ...face, categoria: 'Documentos y tarjetas', descripcion: 'Credencial universitaria UBB a nombre de Martin Gallardo Rios', dias: 4, hora: '09:30', lugar: 'FACE, casino del primer piso' },
    { clave: 'f8', ...face, categoria: 'Utiles y libros', descripcion: 'Estuche morado con lápices de colores', foto: 'seed-estuche.png', dias: 345, hora: '15:40', lugar: 'FACE, sala 105' },
    { clave: 'f9', ...face, categoria: 'Electronica', descripcion: 'Audífonos Sony con cable negro', dias: 420, hora: '11:10', lugar: 'FACE, biblioteca de la facultad', estado: 'no_reclamado' },
    { clave: 'f10', ...face, categoria: 'Otros', descripcion: 'Paraguas azul de mango curvo', dias: 470, hora: '08:40', lugar: 'FACE, entrada principal', estado: 'dado_de_baja' },

    // Salas AC
    { clave: 's1', ...sac, categoria: 'Otros', descripcion: 'Paraguas negro plegable', foto: 'seed-paraguas.png', dias: 18, hora: '08:10', lugar: 'Salas AC, sala AC-12' },
    { clave: 's2', ...sac, categoria: 'Electronica', descripcion: 'Cargador de notebook Lenovo', foto: 'seed-cargador.png', dias: 17, hora: '17:40', lugar: 'Salas AC, pasillo primer piso' },
    { clave: 's3', ...sac, categoria: 'Otros', descripcion: 'Termo verde marca Stanley', foto: 'seed-termo.png', dias: 12, hora: '09:50', lugar: 'Salas AC, sala AC-21' },
    { clave: 's4', ...sac, categoria: 'Ropa y accesorios', descripcion: 'Polera deportiva blanca con franjas rojas', foto: 'seed-polera.png', dias: 7, hora: '14:30', lugar: 'Salas AC, escalera norte' },

    // Arquitectura, Gantes, Casino y Gimnasio
    { clave: 'a1', ...arq, categoria: 'Utiles y libros', descripcion: 'Escalímetro triangular de madera', foto: 'seed-regla.png', dias: 14, hora: '11:20', lugar: 'Arquitectura, taller 3' },
    { clave: 'a2', ...arq, categoria: 'Utiles y libros', descripcion: 'Croquera A4 con dibujos a lápiz', foto: 'seed-croquera.png', dias: 5, hora: '16:00', lugar: 'Arquitectura, patio de maquetas' },
    { clave: 'g1', ...gan, categoria: 'Otros', descripcion: 'Casco de bicicleta naranja', foto: 'seed-casco.png', dias: 11, hora: '08:30', lugar: 'Edificio Gantes, estacionamiento de bicicletas' },
    { clave: 'g2', ...gan, categoria: 'Llaves', descripcion: 'Llaves de auto con control remoto negro', foto: 'seed-llaves-auto.png', dias: 3, hora: '19:10', lugar: 'Edificio Gantes, sala G-104' },
    { clave: 'c1', ...cas, categoria: 'Mochilas y bolsos', descripcion: 'Lonchera térmica roja', foto: 'seed-lonchera.png', dias: 2, hora: '13:45', lugar: 'Casino, mesas del fondo' },
    { clave: 'z1', ...gim, categoria: 'Ropa y accesorios', descripcion: 'Zapatillas blancas talla 42', foto: 'seed-zapatillas.png', dias: 9, hora: '18:00', lugar: 'Gimnasio, camarín de hombres' },
    { clave: 'z2', ...gim, categoria: 'Otros', descripcion: 'Toalla verde con franjas blancas', foto: 'seed-toalla.png', dias: 4, hora: '17:15', lugar: 'Gimnasio, galería', estado: 'entregado' },
  ];

  fs.mkdirSync(CARPETA_FOTOS_OBJETOS, { recursive: true });
  const creados = {};
  const contadores = {};
  let conFoto = 0;

  for (const obj of objetos) {
    const idPunto = obj.punto.id_punto;
    contadores[idPunto] = (contadores[idPunto] ?? 0) + 1;

    const estado = obj.estado ?? 'en_custodia';
    const hallado = hace(obj.dias, obj.hora);
    const registrado = sumarMinutos(hallado, 90);
    // Todo objeto que llego a los 335 dias recibio el aviso de retencion
    const alerta = obj.dias >= DIAS_PARA_ALERTA ? sumarDias(registrado, DIAS_PARA_ALERTA) : null;
    const oculto = estado === 'no_reclamado' || estado === 'dado_de_baja';

    const creado = await prisma.objeto.create({
      data: {
        numero_en_punto: contadores[idPunto],
        descripcion: obj.descripcion,
        hallado_en: hallado,
        lugar_hallazgo: obj.lugar,
        registrado_en: registrado,
        alerta_enviada_en: alerta,
        estado,
        publicado: obj.publicado ?? !oculto,
        id_categoria: categorias[obj.categoria].id_categoria,
        id_punto: idPunto,
        registrado_por: obj.registrador.id_usuario,
      },
    });

    if (obj.foto) {
      fs.copyFileSync(path.join(CARPETA_FOTOS_SEED, obj.foto), path.join(CARPETA_FOTOS_OBJETOS, obj.foto));
      await prisma.fotografia.create({
        data: { id_objeto: creado.id_objeto, posicion: 1, archivo_url: `${RUTA_PUBLICA_FOTOS_OBJETOS}/${obj.foto}` },
      });
      conFoto++;
    }

    creados[obj.clave] = creado;
  }

  // Cada punto queda con su contador al dia, para que el proximo objeto siga la numeracion
  for (const [idPunto, ultimo] of Object.entries(contadores)) {
    await prisma.puntoAcopio.update({
      where: { id_punto: Number(idPunto) },
      data: { ultimo_numero: ultimo },
    });
  }

  console.log(`Objetos: ${objetos.length} creados (${conFoto} con foto de ejemplo)`);
  return creados;
}
