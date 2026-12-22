import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import L from '@/shared/utils/leaflet';

const PARTIAL_NUMBER = /^-?\d*\.?\d*$/;
const hasValue = value => value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value));

export default function MapInput({ label = '', coordinates, setCoordinates, edit = true, latDefault, lonDefault }) {
  const { t } = useTranslation();
  const container = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const change = useRef(setCoordinates);
  change.current = setCoordinates;

  useEffect(() => {
    const start = [Number(latDefault) || 0, Number(lonDefault) || 0];
    map.current = L.map(container.current).setView(start, hasValue(latDefault) ? 13 : 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' })
      .addTo(map.current);
    marker.current = L.marker(start, { draggable: edit }).addTo(map.current);

    if (edit) {
      const pick = ({ lat, lng }) => change.current({ latitude: lat.toFixed(8), longitude: lng.toFixed(8) });
      marker.current.on('dragend', () => pick(marker.current.getLatLng()));
      map.current.on('click', event => pick(event.latlng));
    }
    return () => map.current.remove();
  }, []);

  useEffect(() => {
    if (!hasValue(coordinates?.latitude) || !hasValue(coordinates?.longitude)) return;
    const position = [Number(coordinates.latitude), Number(coordinates.longitude)];
    marker.current.setLatLng(position);
    map.current.setView(position, Math.max(map.current.getZoom(), 13));
  }, [coordinates?.latitude, coordinates?.longitude]);

  const type = (axis, value) => {
    if (PARTIAL_NUMBER.test(value)) setCoordinates({ ...coordinates, [axis]: value });
  };

  return (
    <div>
      <p className="block text-sm font-medium text-gray-800">{label}</p>
      <div className="flex gap-4">
        {['latitude', 'longitude'].map(axis => (
          <label key={axis} className="flex-1 text-xs font-medium text-gray-600">
            {t(`Component.Map.${axis}`)}
            <input
              type="text"
              inputMode="decimal"
              readOnly={!edit}
              value={coordinates?.[axis] ?? ''}
              onChange={event => type(axis, event.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1 text-sm shadow-sm"
            />
          </label>
        ))}
      </div>
      <div ref={container} className="h-96 w-full mt-4 z-0" />
    </div>
  );
}
