// Las fechas del seed se calculan desde hoy, asi los plazos (por vencer, un año en custodia)
// siempre calzan sin importar el dia en que se corra.

export const UN_DIA_MS = 24 * 60 * 60 * 1000;

// Mismos plazos que retencionService: aviso a los 335 dias, no reclamado a los 365
export const DIAS_PARA_ALERTA = 335;
export const DIAS_TOTAL_CUSTODIA = 365;

export function hace(dias, hora = '10:00') {
  const [h, m] = hora.split(':').map(Number);
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - dias);
  fecha.setHours(h, m, 0, 0);
  return fecha;
}

export function sumarDias(fecha, dias) {
  const resultado = new Date(fecha);
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
}

export function sumarMinutos(fecha, minutos) {
  return new Date(fecha.getTime() + minutos * 60 * 1000);
}

export const soloFecha = (fecha) => fecha.toISOString().slice(0, 10);
