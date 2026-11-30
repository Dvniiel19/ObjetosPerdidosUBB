// Compara sin tildes ni mayusculas
export function normalizar(texto) {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

// Busca por nombre, apellidos o correo el rut se compara sin puntos ni guion
export function coincideEncargado(encargado, texto) {
    const buscado = normalizar(texto);
    if (!buscado) return true;
    const datos = normalizar(`${encargado.nombres} ${encargado.apellidos} ${encargado.correo_institucional ?? ''}`);
    const rutBuscado = buscado.replace(/[^0-9k]/g, '');
    const rut = (encargado.rut ?? '').replace(/[^0-9kK]/g, '').toLowerCase();
    return datos.includes(buscado) || (rutBuscado.length >= 3 && rut.includes(rutBuscado));
}
