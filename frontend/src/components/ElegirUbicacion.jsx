import { MapContainer, TileLayer, Marker, Tooltip, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { CAMPUS, LIMITES_CAMPUS, ICONO_ELEGIDO, ICONO_OTRO } from './iconosMapa.js';

const redondear = (n) => Math.round(n * 1e6) / 1e6;

function AlHacerClic({ onElegir }) {
  useMapEvents({
    click: (e) => onElegir({ latitud: redondear(e.latlng.lat), longitud: redondear(e.latlng.lng) }),
  });
  return null;
}

// Mapa para marcar donde queda un punto nuevo; los puntos que ya existen se ven en gris
export default function ElegirUbicacion({ valor, onCambiar, otros = [] }) {
  return (
    <div className="grid gap-2">
      <MapContainer
        center={valor ? [valor.latitud, valor.longitud] : CAMPUS}
        zoom={17}
        {...LIMITES_CAMPUS}
        scrollWheelZoom={false}
        className="relative z-0 w-full h-65 rounded-[8px] border border-(--border) cursor-crosshair"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {otros.map((p) => (
          <Marker key={p.id_punto} position={[p.latitud, p.longitud]} icon={ICONO_OTRO} interactive={false}>
            <Tooltip direction="top" offset={[0, -6]}>{p.nombre}</Tooltip>
          </Marker>
        ))}
        {valor && (
          <Marker
            position={[valor.latitud, valor.longitud]}
            icon={ICONO_ELEGIDO}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = e.target.getLatLng();
                onCambiar({ latitud: redondear(lat), longitud: redondear(lng) });
              },
            }}
          />
        )}
        <AlHacerClic onElegir={onCambiar} />
      </MapContainer>

      <span className="text-[14px] text-(--text)">
        {valor
          ? `Marcado en ${valor.latitud}, ${valor.longitud}. Arrástralo o haz clic en otro lugar para cambiarlo.`
          : 'Haz clic en el mapa donde queda el punto.'}
      </span>
    </div>
  );
}
