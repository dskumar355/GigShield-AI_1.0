import { useEffect, useMemo, useRef, useState } from 'react';

import { adminApi, userApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const GOOGLE_MAPS_SCRIPT_ID = 'gigshield-google-maps-script';

const CITY_COORDINATES = {
  delhi: { lat: 28.6139, lng: 77.209 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  pune: { lat: 18.5204, lng: 73.8567 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
};

function normalizeCity(city) {
  return (city || '').trim().toLowerCase();
}

function riskColor(score) {
  if (score >= 80) return '#fb7185';
  if (score >= 60) return '#f59e0b';
  if (score >= 40) return '#facc15';
  return '#4ade80';
}

function riskLabel(score) {
  if (score >= 80) return 'Critical';
  if (score >= 60) return 'High';
  if (score >= 40) return 'Elevated';
  return 'Low';
}

function ensureGoogleMapsLoaded() {
  if (window.google?.maps) return Promise.resolve();
  if (!GOOGLE_MAPS_API_KEY) return Promise.reject(new Error('Missing VITE_GOOGLE_MAPS_API_KEY'));

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_MAPS_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Google Maps SDK failed to load')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = GOOGLE_MAPS_SCRIPT_ID;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Google Maps SDK failed to load'));
    document.body.appendChild(script);
  });
}

export default function RiskMap() {
  const { isAdmin } = useAuth();
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const overlaysRef = useRef([]);
  const infoWindowRef = useRef(null);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mapError, setMapError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        if (isAdmin) {
          const { data } = await adminApi.analytics();
          const mapped = (data.risk_distribution || [])
            .map((item) => ({
              city: item.city || 'Unknown',
              score: Number(item.score) || 0,
            }))
            .filter((item) => CITY_COORDINATES[normalizeCity(item.city)]);
          setRows(mapped);
        } else {
          const { data } = await userApi.weatherAqi();
          const city = data.weather_signal?.city || 'Delhi';
          const score = Number(data.current_risk) || 0;
          setRows([{ city, score }]);
        }
        setError('');
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load risk map');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [isAdmin]);

  const points = useMemo(
    () =>
      rows
        .map((item) => {
          const coord = CITY_COORDINATES[normalizeCity(item.city)];
          if (!coord) return null;
          return {
            ...coord,
            city: item.city,
            score: Math.max(0, Math.min(100, Math.round(Number(item.score) || 0))),
          };
        })
        .filter(Boolean),
    [rows]
  );

  useEffect(() => {
    const initAndRenderMap = async () => {
      if (!mapRef.current || !points.length) return;
      try {
        await ensureGoogleMapsLoaded();
        setMapError('');

        if (!mapInstanceRef.current) {
          mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
            center: { lat: 22.9734, lng: 78.6569 },
            zoom: isAdmin ? 5 : 8,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
          });
          infoWindowRef.current = new window.google.maps.InfoWindow();
        }

        overlaysRef.current.forEach((overlay) => {
          if (overlay.setMap) overlay.setMap(null);
        });
        overlaysRef.current = [];

        const bounds = new window.google.maps.LatLngBounds();
        points.forEach((point) => {
          const radiusMeters = 5000 + point.score * 700;
          const circle = new window.google.maps.Circle({
            strokeColor: riskColor(point.score),
            strokeOpacity: 0.9,
            strokeWeight: 2,
            fillColor: riskColor(point.score),
            fillOpacity: 0.24,
            map: mapInstanceRef.current,
            center: { lat: point.lat, lng: point.lng },
            radius: radiusMeters,
          });

          circle.addListener('click', () => {
            if (!infoWindowRef.current) return;
            infoWindowRef.current.setPosition({ lat: point.lat, lng: point.lng });
            infoWindowRef.current.setContent(
              `<div style="min-width:160px">
                <div style="font-weight:600;">${point.city}</div>
                <div>Risk: ${point.score}/100</div>
                <div>Level: ${riskLabel(point.score)}</div>
              </div>`
            );
            infoWindowRef.current.open({ map: mapInstanceRef.current });
          });

          overlaysRef.current.push(circle);
          bounds.extend({ lat: point.lat, lng: point.lng });
        });

        if (points.length === 1) {
          mapInstanceRef.current.setCenter({ lat: points[0].lat, lng: points[0].lng });
          mapInstanceRef.current.setZoom(9);
        } else {
          mapInstanceRef.current.fitBounds(bounds);
        }
      } catch (err) {
        setMapError(err.message || 'Unable to load Google Maps');
      }
    };

    initAndRenderMap();
  }, [points, isAdmin]);

  if (loading) return <div className="rounded-2xl border border-white/10 bg-white/5 p-6">Loading risk map...</div>;
  if (error) return <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-6 text-rose-200">{error}</div>;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-sky/20 bg-white/5 p-5">
        <h1 className="text-2xl font-semibold">{isAdmin ? 'Platform Risk Map' : 'My Risk Map'}</h1>
        <p className="text-sm text-slate-300">
          {isAdmin ? 'Real Google Maps view of risk by city.' : 'Real Google Maps view of your city risk.'}
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-lg font-semibold">Google Risk Heat View</h2>
        <p className="text-xs text-slate-400">Larger circles represent higher risk levels.</p>

        {mapError ? (
          <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-100">
            {mapError}. Set <code>VITE_GOOGLE_MAPS_API_KEY</code> and rebuild/restart client.
          </div>
        ) : null}

        <div ref={mapRef} className="mt-4 h-96 w-full overflow-hidden rounded-xl border border-white/10" />
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-lg font-semibold">Risk Levels</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-slate-400">
              <tr>
                <th className="pb-2">City</th>
                <th className="pb-2">Risk Score</th>
                <th className="pb-2">Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item, idx) => {
                const score = Math.max(0, Math.min(100, Math.round(Number(item.score) || 0)));
                return (
                  <tr key={`${item.city}-${idx}`} className="border-t border-white/10">
                    <td className="py-2 text-white">{item.city}</td>
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-28 rounded-full bg-white/10">
                          <div
                            className="h-2 rounded-full"
                            style={{ width: `${score}%`, backgroundColor: riskColor(score) }}
                          />
                        </div>
                        <span>{score}/100</span>
                      </div>
                    </td>
                    <td className="py-2">
                      <span
                        className="rounded-full px-2 py-1 text-xs font-semibold"
                        style={{ backgroundColor: `${riskColor(score)}33`, color: riskColor(score) }}
                      >
                        {riskLabel(score)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
