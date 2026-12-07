"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useStore } from "@/lib/store";
import { Hotel } from "@/lib/types";

// Fix default icon issue with Leaflet in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

const customMarkerIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const selectedMarkerIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapController({ hotels, selectedHotel }: { hotels: Hotel[]; selectedHotel: Hotel | null }) {
  const map = useMap();
  const { drawerOpen, detailOpen } = useStore();

  useEffect(() => {
    // When drawer state changes, container size changes. Wait for CSS transition then invalidate size.
    const timeout = setTimeout(() => {
      map.invalidateSize(true);
      if (selectedHotel) {
        map.setView([selectedHotel.lat, selectedHotel.lng], 15, { animate: true });
      } else if (hotels.length > 0) {
        const bounds = L.latLngBounds(hotels.map((h) => [h.lat, h.lng]));
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    }, 250); // wait for framer-motion transition

    return () => clearTimeout(timeout);
  }, [hotels, selectedHotel, map, drawerOpen, detailOpen]);

  return null;
}

export default function Map() {
  const { hotels, selectedHotel, selectHotel } = useStore();

  return (
    <div className="absolute inset-0 z-0">
      <MapContainer center={[35.6892, 51.389]} zoom={12} className="w-full h-full" zoomControl={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController hotels={hotels} selectedHotel={selectedHotel} />
        {hotels.map((hotel) => (
          <Marker
            key={hotel.id}
            position={[hotel.lat, hotel.lng]}
            icon={selectedHotel?.id === hotel.id ? selectedMarkerIcon : customMarkerIcon}
            eventHandlers={{
              click: () => selectHotel(hotel),
            }}
          >
            <Popup>
              <strong className="font-sans text-sm">{hotel.name}</strong>
              <br />
              <span className="font-sans text-xs">{hotel.min_price ? `${Number(hotel.min_price).toLocaleString("fa-IR")} ریال` : ''}</span>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
