import L from 'leaflet';

export const CAMPUS = [-36.82318, -73.01199];

// El mapa no deja salir del campus ni alejarse mas de esto
export const LIMITES_CAMPUS = {
  maxBounds: [[-36.8290, -73.0180], [-36.8185, -73.0060]],
  maxBoundsViscosity: 1,
  minZoom: 16,
};

// Marcadores hechos con HTML: asi no se usan las imagenes de Leaflet, que Vite no encuentra
function punto(tamano, clases) {
  return L.divIcon({
    className: '',
    html: `<span class="block rounded-full border-white shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${clases}"></span>`,
    iconSize: [tamano, tamano],
    iconAnchor: [tamano / 2, tamano / 2],
  });
}

export const ICONO = punto(16, 'size-4 border-2 bg-[#014898]');
export const ICONO_ELEGIDO = punto(20, 'size-5 border-[3px] bg-[#f9b214]');
export const ICONO_OTRO = punto(12, 'size-3 border-2 bg-[#8a8f98]');
