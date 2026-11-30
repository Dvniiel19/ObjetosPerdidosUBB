import { obtenerHistorialObjeto, listarObjetosHistorial } from '../services/historialService.js';

// GET /api/historial/objetos
export async function listarObjetosParaHistorial(req, res, next) {
    try {
        const objetos = await listarObjetosHistorial(req.query.categoria);
        return res.json({ exito: true, datos: objetos });
    } catch (error) {
        return next(error);
    }
}

// GET /api/historial/objetos/:id
export async function verHistorialObjeto(req, res, next) {
    try {
        const historial = await obtenerHistorialObjeto(req.params.id);
        return res.json({ exito: true, datos: historial });
    } catch (error) {
        return next(error);
    }
}
