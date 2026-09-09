'use client';

import { useEffect, useState } from 'react';
// @ts-ignore
import dynamic from 'next/dynamic';

// Leaflet types and map wrapper
interface OutletMapProps {
  outlets: Array<{
    id: number;
    outletName: string;
    city: string;
    managerName: string;
    latitude: number;
    longitude: number;
    totalRevenue: number;
    healthScore: number;
    healthCategory: string;
    healthBadgeColor: string;
    staffCount: number;
    lowStockAlertsCount: number;
  }>;
  onSelectOutlet?: (outletId: number) => void;
}

// Dynamically import Leaflet components with SSR disabled
const MapContainerComponent = dynamic(
  async () => {
    const L = await import('leaflet');

    // Fix default marker icon issue in Leaflet
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    });

    const { MapContainer, TileLayer, Marker, Popup } = await import('react-leaflet');

    return function LeafletMapWrapper({ outlets, onSelectOutlet }: OutletMapProps) {
      // Default center: India (20.5937, 78.9629)
      const center: [number, number] = [21.5, 78.96];

      return (
        <MapContainer
          center={center}
          zoom={5}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%', borderRadius: '0.75rem' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {outlets.map((o) => {
            const position: [number, number] = [o.latitude, o.longitude];
            const isCritical = o.healthScore < 60;

            return (
              <Marker key={o.id} position={position}>
                <Popup>
                  <div className="p-2 min-w-[200px] text-slate-100">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-700 pb-2 mb-2">
                      <h4 className="font-bold text-sm text-blue-400">{o.outletName}</h4>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          o.healthScore >= 90
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                            : o.healthScore >= 75
                            ? 'bg-blue-950 text-blue-300 border border-blue-700'
                            : o.healthScore >= 50
                            ? 'bg-amber-950 text-amber-300 border border-amber-700'
                            : 'bg-rose-950 text-rose-300 border border-rose-700'
                        }`}
                      >
                        {o.healthScore} PTS ({o.healthCategory})
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-slate-300">
                      <p>
                        <strong className="text-slate-400">City:</strong> {o.city}
                      </p>
                      <p>
                        <strong className="text-slate-400">Manager:</strong> {o.managerName}
                      </p>
                      <p>
                        <strong className="text-slate-400">Monthly Rev:</strong> ₹{o.totalRevenue.toLocaleString('en-IN')}
                      </p>
                      <p>
                        <strong className="text-slate-400">Staff Count:</strong> {o.staffCount}
                      </p>
                      <p>
                        <strong className="text-slate-400">Stock Alerts:</strong>{' '}
                        <span className={o.lowStockAlertsCount > 0 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                          {o.lowStockAlertsCount} low stock
                        </span>
                      </p>
                    </div>

                    {onSelectOutlet && (
                      <button
                        onClick={() => onSelectOutlet(o.id)}
                        className="mt-3 w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold py-1.5 px-3 rounded transition"
                      >
                        View Outlet Details
                      </button>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      );
    };
  },
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-slate-900 animate-pulse rounded-xl flex flex-col items-center justify-center text-slate-400 text-sm">
        <svg className="w-8 h-8 animate-spin text-blue-500 mb-2" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
        Loading Interactive Franchise Outlets Map...
      </div>
    ),
  }
);

export default function InteractiveMap(props: OutletMapProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return <MapContainerComponent {...props} />;
}
