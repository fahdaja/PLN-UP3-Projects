import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';

export interface PoleMarker {
    id: string;
    name: string;
    network_type: string | null;
    std: string;
    lat: number | null;
    lng: number | null;
}

interface GeotagMapProps {
    centerLat: number;
    centerLng: number;
    poles: PoleMarker[];
    onSelectCoord?: (lat: number, lng: number) => void;
}

export function GeotagMap({ centerLat, centerLng, poles, onSelectCoord }: GeotagMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const layerGroupRef = useRef<L.LayerGroup | null>(null);

    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current).setView([centerLat, centerLng], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
        }).addTo(map);

        const group = L.layerGroup().addTo(map);
        mapRef.current = map;
        layerGroupRef.current = group;

        return () => {
            map.remove();
            mapRef.current = null;
            layerGroupRef.current = null;
        };
    }, [centerLat, centerLng]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map || !onSelectCoord) return;

        const handler = (e: L.LeafletMouseEvent) => {
            onSelectCoord(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
        };

        map.on('click', handler);
        return () => {
            map.off('click', handler);
        };
    }, [onSelectCoord]);

    useEffect(() => {
        const map = mapRef.current;
        const group = layerGroupRef.current;
        if (!map || !group) return;

        group.clearLayers();
        const coords: [number, number][] = [];

        poles.forEach((pole) => {
            if (pole.lat === null || pole.lng === null) return;
            const pos: [number, number] = [pole.lat, pole.lng];
            coords.push(pos);

            const color = pole.network_type === 'JTR' ? '#3B82F6' : '#0B4F9E';
            L.circleMarker(pos, {
                radius: 7,
                fillColor: color,
                color: '#FFFFFF',
                weight: 2,
                fillOpacity: 0.95,
            })
                .bindPopup(`<strong>${pole.id}</strong> (${pole.network_type ?? 'JTM'})<br/>${pole.std}`)
                .addTo(group);
        });

        if (coords.length > 1) {
            L.polyline(coords, { color: '#0B4F9E', weight: 3, dashArray: '6 4' }).addTo(group);
        }

        if (coords.length > 0) {
            map.fitBounds(L.latLngBounds(coords), { padding: [32, 32], maxZoom: 16 });
        } else {
            map.setView([centerLat, centerLng], 14);
        }
    }, [poles, centerLat, centerLng]);

    return (
        <div
            ref={containerRef}
            className="w-full h-64 rounded-lg border border-outline-variant overflow-hidden z-0"
        />
    );
}
