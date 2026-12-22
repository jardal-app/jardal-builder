import { useEffect, useRef } from 'react';
import { IonInput, IonItem, IonLabel } from '@ionic/react';
import L from '@/shared/utils/leaflet';

const PARTIAL_NUMBER = /^-?\d*\.?\d*$/;
const hasValue = value => value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value));

export default function MapInput({ label = '', coordinates, setCoordinates, latDefault, lonDefault }) {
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
    marker.current = L.marker(start, { draggable: true }).addTo(map.current);
    const pick = ({ lat, lng }) => change.current({ latitude: lat.toFixed(8), longitude: lng.toFixed(8) });
    marker.current.on('dragend', () => pick(marker.current.getLatLng()));
    map.current.on('click', event => pick(event.latlng));
    // Ionic animates pages in, so the map is measured again once it is visible.
    const timer = setTimeout(() => map.current.invalidateSize(), 400);
    return () => {
      clearTimeout(timer);
      map.current.remove();
    };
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
    <>
      <IonItem lines="none">
        <IonLabel className="font-semibold">{label}</IonLabel>
      </IonItem>
      <IonItem>
        <IonInput label="__T_latitude__" inputmode="decimal" value={coordinates?.latitude ?? ''} onIonInput={e => type('latitude', e.target.value ?? '')} />
        <IonInput label="__T_longitude__" inputmode="decimal" value={coordinates?.longitude ?? ''} onIonInput={e => type('longitude', e.target.value ?? '')} />
      </IonItem>
      <div ref={container} className="h-72 w-full" />
    </>
  );
}
