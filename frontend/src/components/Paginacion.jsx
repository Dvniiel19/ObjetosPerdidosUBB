import { botonFila } from '../styles/clases.js';

// Numeros de pagina a mostrar: todas si son pocas; si no, la primera, la ultima y las vecinas de la actual
function numerosVisibles(pagina, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const lista = [1];
    const desde = Math.max(2, pagina - 1);
    const hasta = Math.min(total - 1, pagina + 1);
    if (desde > 2) lista.push('...');
    for (let n = desde; n <= hasta; n++) lista.push(n);
    if (hasta < total - 1) lista.push('...');
    lista.push(total);
    return lista;
}

export default function Paginacion({ pagina, totalPaginas, onCambiar }) {
    if (totalPaginas <= 1) return null;
    return (
        <nav className="flex flex-wrap items-center justify-end gap-1.5 py-3 px-4 border-t border-(--border)" aria-label="Páginas">
            <button type="button" className={botonFila} disabled={pagina === 1} onClick={() => onCambiar(pagina - 1)} aria-label="Página anterior">
                &lsaquo;
            </button>
            {numerosVisibles(pagina, totalPaginas).map((numero, i) => (numero === '...'
                ? <span key={`salto-${i}`} className="px-1 text-(--text)">&hellip;</span>
                : (
                    <button
                        key={numero}
                        type="button"
                        className={`${botonFila} min-w-10 justify-center aria-[current=page]:bg-[#235dad] aria-[current=page]:text-white aria-[current=page]:border-[#235dad]`}
                        aria-current={numero === pagina ? 'page' : undefined}
                        onClick={() => onCambiar(numero)}
                    >
                        {numero}
                    </button>
                )))}
            <button type="button" className={botonFila} disabled={pagina === totalPaginas} onClick={() => onCambiar(pagina + 1)} aria-label="Página siguiente">
                &rsaquo;
            </button>
        </nav>
    );
}
