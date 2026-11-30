import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { CAMPUS, LIMITES_CAMPUS, ICONO, ICONO_ELEGIDO } from './iconosMapa.js';

// Muestra todos los puntos cuando llegan y lleva el mapa al punto elegido
function Encuadre({ puntos, elegido }) {
  const mapa = useMap();

  // Si la tarjeta cambia de tamano despues de crear el mapa, Leaflet queda descentrado
  useEffect(() => {
    const observador = new ResizeObserver(() => mapa.invalidateSize());
    observador.observe(mapa.getContainer());
    return () => observador.disconnect();
  }, [mapa]);

  useEffect(() => {
    if (puntos.length > 1) mapa.fitBounds(puntos.map((p) => [p.latitud, p.longitud]), { padding: [32, 32] });
    else if (puntos.length === 1) mapa.setView([puntos[0].latitud, puntos[0].longitud], 18);
  }, [puntos, mapa]);

  useEffect(() => {
    if (elegido) mapa.panTo([elegido.latitud, elegido.longitud]);
  }, [elegido, mapa]);

  return null;
}

export default function MapaPuntos({ puntos, elegido, onElegir, compacto = false }) {
  return (
    <MapContainer
      center={CAMPUS}
      zoom={17}
      {...LIMITES_CAMPUS}
      scrollWheelZoom={false}
      className={`relative z-0 w-full rounded-[10px] ${compacto ? 'h-44' : 'h-75 md:h-110'}`}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      {puntos.map((punto) => (
        <Marker
          key={punto.id_punto}
          position={[punto.latitud, punto.longitud]}
          icon={elegido?.id_punto === punto.id_punto ? ICONO_ELEGIDO : ICONO}
          title={punto.nombre}
          eventHandlers={onElegir ? { click: () => onElegir(punto) } : undefined}
        />
      ))}
      <Encuadre puntos={puntos} elegido={elegido} />
    </MapContainer>
  );
}
