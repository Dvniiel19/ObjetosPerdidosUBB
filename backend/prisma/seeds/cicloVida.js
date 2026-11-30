import { hace, sumarDias, soloFecha, DIAS_TOTAL_CUSTODIA } from './fechas.js';

const comprobante = (fecha, idReclamo) => `ENT-${soloFecha(fecha).replaceAll('-', '')}-${idReclamo}`;

// Reclamos en todos sus estados, correcciones (RF8), actas de destruccion y la bitacora
// que habrian dejado los services al hacer cada paso.
export async function seedCicloVida(prisma, { usuarios }, objetos) {
  const eventos = [];

  const reclamos = [
    // Entregas pendientes: Bruno (BIB), Carla (FACE) y Sofia (SAC) tienen algo que revisar o entregar
    { objeto: 'b7', estado: 'en_revision', rut: '19876543-0', nombre: 'Martina Lagos Fuentes', creado: hace(1, '12:15'),
      identidad: 'Cédula de identidad vigente revisada en el mesón', propiedad: 'Dice que tiene una foto en su celular con el notebook y los stickers' },
    { objeto: 'f6', estado: 'en_revision', rut: '20123456-5', nombre: 'Felipe Navarro Rojas', creado: hace(2, '11:40'),
      identidad: 'Cédula de identidad vigente', propiedad: 'Indica el número de serie que aparece en la caja de la tablet' },
    { objeto: 'b8', estado: 'aprobado', rut: '18234567-9', nombre: 'Josefa Vergara Soto', creado: hace(3, '15:30'),
      identidad: 'Cédula de identidad vigente', propiedad: 'Describió el estuche café y la graduación coincide con su receta',
      decision: { fecha: hace(3, '16:00'), motivo: 'La descripción del estuche y la receta coinciden con el objeto' } },
    { objeto: 's3', estado: 'aprobado', rut: '21345678-4', nombre: 'Benjamin Castro Leal', creado: hace(2, '10:05'),
      identidad: 'Cédula de identidad vigente', propiedad: 'Muestra una foto en su galería usando el termo',
      decision: { fecha: hace(2, '10:30'), motivo: 'La fotografía muestra el mismo termo con la abolladura de la base' } },

    // Ya resueltos
    { objeto: 'b9', estado: 'rechazado', rut: '17111222-2', nombre: 'Ignacio Bravo Pinto', creado: hace(10, '13:00'),
      identidad: 'Cédula de identidad vigente', propiedad: 'Dice que el cuaderno es suyo pero no recuerda la asignatura',
      decision: { fecha: hace(10, '13:20'), motivo: 'No supo indicar de qué asignatura eran los apuntes' } },
    { objeto: 'f1', estado: 'rechazado', rut: '20987654-K', nombre: 'Antonia Silva Mora', creado: hace(20, '17:10'),
      identidad: 'Cédula de identidad vigente', propiedad: 'Describe una mochila negra, sin detalles del contenido',
      decision: { fecha: hace(20, '17:30'), motivo: 'No pudo describir el contenido de la mochila' } },
    { objeto: 'b10', estado: 'entregado', rut: '19555333-5', nombre: 'Vicente Morales Diaz', creado: hace(60, '11:00'),
      identidad: 'Cédula de identidad vigente', propiedad: 'Nombró los archivos de su tesis guardados en el pendrive',
      decision: { fecha: hace(60, '11:20'), motivo: 'Los archivos que nombró están en el pendrive' }, entregado: hace(59, '09:40') },
    { objeto: 'f5', estado: 'entregado', rut: '18777999-5', nombre: 'Catalina Fuentes Ruiz', creado: hace(93, '12:00'),
      identidad: 'Cédula de identidad vigente', propiedad: 'Desbloqueó el celular frente al encargado',
      decision: { fecha: hace(93, '12:10'), motivo: 'Desbloqueó el celular con su huella' }, entregado: hace(92, '10:15') },
    { objeto: 'z2', estado: 'entregado', rut: '21002003-9', nombre: 'Tomas Vega Saavedra', creado: hace(2, '18:30'),
      identidad: 'Cédula de identidad vigente', propiedad: 'Describió las franjas y el bordado con sus iniciales',
      decision: { fecha: hace(2, '18:40'), motivo: 'El bordado con sus iniciales coincide' }, entregado: hace(1, '09:00') },
  ];

  for (const r of reclamos) {
    const objeto = objetos[r.objeto];
    const encargado = objeto.registrado_por;

    const reclamo = await prisma.reclamo.create({
      data: {
        id_objeto: objeto.id_objeto,
        atendido_por: encargado,
        rut_reclamante: r.rut,
        nombre_reclamante: r.nombre,
        evidencia_identidad: r.identidad,
        evidencia_propiedad: r.propiedad,
        estado: r.estado,
        motivo_decision: r.decision?.motivo ?? null,
        creado_en: r.creado,
        entregado_en: r.entregado ?? null,
      },
    });
    const recurso = `RECLAMO:${reclamo.id_reclamo}`;

    eventos.push({ id_usuario: encargado, accion: 'crear_reclamo', recurso, registrado_en: r.creado });

    if (r.decision) {
      const aprobado = r.estado !== 'rechazado';
      eventos.push({
        id_usuario: encargado,
        accion: aprobado ? 'aprobar_reclamo' : 'rechazar_reclamo',
        recurso,
        motivo: r.decision.motivo,
        registrado_en: r.decision.fecha,
      });
    }

    if (r.entregado) {
      const numero = comprobante(r.entregado, reclamo.id_reclamo);
      await prisma.reclamo.update({ where: { id_reclamo: reclamo.id_reclamo }, data: { numero_comprobante: numero } });
      eventos.push({
        id_usuario: encargado,
        accion: 'confirmar_entrega',
        recurso: `${recurso};OBJETO:${objeto.id_objeto};COMPROBANTE:${numero}`,
        registrado_en: r.entregado,
      });
    }
  }

  // RF8: correcciones con los valores anteriores
  const correcciones = [
    { objeto: 'b9', fecha: hace(19, '09:00'), motivo: 'Se agrega la asignatura de los apuntes para identificarlo mejor',
      anteriores: { descripcion: 'Cuaderno universitario rojo' } },
    { objeto: 'f3', fecha: hace(25, '15:30'), motivo: 'Se agrega que tiene capucha para distinguirlo de otros polerones',
      anteriores: { descripcion: 'Polerón gris talla M' } },
    { objeto: 's2', fecha: hace(16, '10:10'), motivo: 'El lugar del hallazgo quedó mal escrito al registrarlo',
      anteriores: { lugar_hallazgo: 'Salas AC, segundo piso' } },
  ];

  for (const c of correcciones) {
    const objeto = objetos[c.objeto];
    await prisma.historialObjeto.create({
      data: {
        id_objeto: objeto.id_objeto,
        modificado_por: objeto.registrado_por,
        motivo: c.motivo,
        valores_anteriores: c.anteriores,
        modificado_en: c.fecha,
      },
    });
  }

  // Retencion: lo que habria hecho el cron (aviso a los 335 dias y no reclamado a los 365)
  for (const objeto of Object.values(objetos)) {
    if (!objeto.alerta_enviada_en) continue;

    const vence = sumarDias(objeto.registrado_en, DIAS_TOTAL_CUSTODIA);
    const recurso = `OBJETO:${objeto.id_objeto}`;
    eventos.push({
      id_usuario: null,
      accion: 'alerta_retencion',
      recurso,
      motivo: `Aviso de retencion: si no se retira, pasara a no_reclamado el ${soloFecha(vence)}`,
      registrado_en: objeto.alerta_enviada_en,
    });

    if (objeto.estado !== 'en_custodia') {
      eventos.push({
        id_usuario: null,
        accion: 'marcar_no_reclamado',
        recurso,
        motivo: `Cumplio un año en custodia sin ser retirado. Aviso enviado el ${soloFecha(objeto.alerta_enviada_en)}`,
        registrado_en: vence,
      });
    }
  }

  // Actas de los objetos dados de baja
  const bajas = [
    { objeto: 'b13', fecha: hace(60, '12:00') },
    { objeto: 'f10', fecha: hace(30, '12:30') },
  ];

  for (const b of bajas) {
    const objeto = objetos[b.objeto];
    const numeroActa = `ACTA-${objeto.id_objeto}`;
    const acta = await prisma.actaDestruccion.create({
      data: { numero_acta: numeroActa, responsable: usuarios.admin.id_usuario, ejecutada_en: b.fecha },
    });
    await prisma.objeto.update({ where: { id_objeto: objeto.id_objeto }, data: { id_acta: acta.id_acta } });
    eventos.push({
      id_usuario: usuarios.admin.id_usuario,
      accion: 'registrar_destruccion',
      recurso: `OBJETO:${objeto.id_objeto}`,
      motivo: `Objeto dado de baja. Acta emitida: ${numeroActa}`,
      registrado_en: b.fecha,
    });
  }

  // Gestion de encargados: Rodrigo quedo sin oficina cuando se deshabilito la Sala de Musica
  eventos.push({
    id_usuario: usuarios.admin.id_usuario,
    accion: 'crear_encargado',
    recurso: `USUARIO:${usuarios.encargadoSinPunto.id_usuario}`,
    registrado_en: hace(200, '09:30'),
  });

  // En orden de fecha, para que los ids de la bitacora sigan la linea de tiempo
  eventos.sort((a, b) => a.registrado_en - b.registrado_en);
  await prisma.bitacora.createMany({ data: eventos.map((e) => ({ resultado: 'permitido', motivo: null, ...e })) });

  console.log(
    `Ciclo de vida: ${reclamos.length} reclamos, ${correcciones.length} correcciones, ${bajas.length} actas, ${eventos.length} eventos en la bitacora`
  );
}
