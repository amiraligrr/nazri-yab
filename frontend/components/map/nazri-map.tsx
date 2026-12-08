"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, LayerGroup, Marker, TileLayer } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { ReportType } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  href?: string;
  kind?: ReportType;
}

const LIGHT_TILE =
  process.env.NEXT_PUBLIC_MAP_TILE_LIGHT ||
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const DARK_TILE =
  process.env.NEXT_PUBLIC_MAP_TILE_DARK ||
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>';

const EMOJI: Record<string, string> = {
  nazri: "🍲",
  mokeb: "🏕️",
  salavati: "🫖",
  other: "📍",
};

export function NazriMap({
  points,
  lat,
  lng,
  zoom = 11,
  className,
  selectedId,
  onSelect,
  onMoveEnd,
  interactive = true,
  onReady,
  onMapClick,
  picked,
}: {
  points: MapPoint[];
  lat: number;
  lng: number;
  zoom?: number;
  className?: string;
  selectedId?: string | null;
  onSelect?: (point: MapPoint) => void;
  onMoveEnd?: (bounds: { min_lat: number; max_lat: number; min_lng: number; max_lng: number }) => void;
  interactive?: boolean;
  onReady?: () => void;
  onMapClick?: (lat: number, lng: number) => void;
  picked?: { lat: number; lng: number } | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const tileRef = useRef<TileLayer | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const markersRef = useRef<Record<string, Marker>>({});
  const initialRef = useRef({ lat, lng, zoom });
  const selectRef = useRef(onSelect);
  const moveRef = useRef(onMoveEnd);
  const readyRef = useRef(onReady);
  const clickRef = useRef(onMapClick);
  const pickedLayerRef = useRef<LayerGroup | null>(null);
  const pickedMarkerRef = useRef<Marker | null>(null);

  selectRef.current = onSelect;
  moveRef.current = onMoveEnd;
  readyRef.current = onReady;
  clickRef.current = onMapClick;

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!containerRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      leafletRef.current = L;
      const dark = document.documentElement.classList.contains("dark");

      const map = L.map(containerRef.current, {
        center: [initialRef.current.lat, initialRef.current.lng],
        zoom: initialRef.current.zoom,
        zoomControl: interactive,
        scrollWheelZoom: interactive,
        dragging: interactive,
        attributionControl: true,
        minZoom: 4,
        maxZoom: 18,
      });

      mapRef.current = map;
      tileRef.current = L.tileLayer(dark ? DARK_TILE : LIGHT_TILE, {
        attribution: ATTRIBUTION,
        maxZoom: 19,
      }).addTo(map);

      layerRef.current = L.layerGroup().addTo(map);
      pickedLayerRef.current = L.layerGroup().addTo(map);
      map.attributionControl.setPrefix(false);

      map.on("click", (event) => {
        clickRef.current?.(event.latlng.lat, event.latlng.lng);
      });

      map.on("moveend", () => {
        const bounds = map.getBounds();
        moveRef.current?.({
          min_lat: bounds.getSouth(),
          max_lat: bounds.getNorth(),
          min_lng: bounds.getWest(),
          max_lng: bounds.getEast(),
        });
      });

      const resize = new ResizeObserver(() => map.invalidateSize());
      resize.observe(containerRef.current);
      setTimeout(() => {
        map.invalidateSize();
        readyRef.current?.();
      }, 120);
    }

    init();

    return () => {
      cancelled = true;
      tileRef.current = null;
      layerRef.current = null;
      pickedLayerRef.current = null;
      pickedMarkerRef.current = null;
      markersRef.current = {};
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function retheme() {
      const L = leafletRef.current;
      const map = mapRef.current;
      if (!L || !map) return;
      const dark = document.documentElement.classList.contains("dark");
      if (tileRef.current) map.removeLayer(tileRef.current);
      tileRef.current = L.tileLayer(dark ? DARK_TILE : LIGHT_TILE, {
        attribution: ATTRIBUTION,
        maxZoom: 19,
      }).addTo(map);
      tileRef.current.bringToBack();
    }

    window.addEventListener("nazri:theme", retheme);
    const observer = new MutationObserver(retheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      window.removeEventListener("nazri:theme", retheme);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!L || !layer || !map) return;

    layer.clearLayers();
    markersRef.current = {};

    points.forEach((point) => {
      const icon = L.divIcon({
        className: "nz-marker",
        html: `<div class="nz-marker__pin${point.kind === "mokeb" ? " nz-marker--accent" : ""}"><span>${EMOJI[point.kind ?? "nazri"] ?? "📍"}</span></div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 40],
        popupAnchor: [0, -34],
      });

      const marker = L.marker([point.lat, point.lng], { icon, title: point.title, keyboard: true })
        .addTo(layer)
        .on("click", () => selectRef.current?.(point));

      const popup = document.createElement("div");
      popup.dir = "rtl";
      popup.className = "min-w-[170px]";

      const title = document.createElement("p");
      title.textContent = point.title;
      title.style.fontWeight = "700";
      title.style.marginBottom = "3px";
      popup.appendChild(title);

      if (point.subtitle) {
        const subtitle = document.createElement("p");
        subtitle.textContent = point.subtitle;
        subtitle.style.color = "rgb(112 112 104)";
        subtitle.style.fontSize = "11px";
        popup.appendChild(subtitle);
      }

      if (point.href) {
        const link = document.createElement("a");
        link.href = point.href;
        link.textContent = "مشاهده جزئیات ←";
        link.style.display = "inline-block";
        link.style.marginTop = "8px";
        link.style.fontWeight = "700";
        link.style.color = "rgb(17 94 89)";
        link.style.fontSize = "11px";
        popup.appendChild(link);
      }

      marker.bindPopup(popup, { closeButton: false });
      markersRef.current[point.id] = marker;
    });
  }, [points]);

  useEffect(() => {
    if (!selectedId) return;
    const point = points.find((item) => item.id === selectedId);
    const map = mapRef.current;
    if (!point || !map) return;
    map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 14), { duration: 0.7 });
    markersRef.current[selectedId]?.openPopup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const current = map.getCenter();
    if (Math.abs(current.lat - lat) > 0.0001 || Math.abs(current.lng - lng) > 0.0001) {
      map.flyTo([lat, lng], zoom, { duration: 0.8 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, zoom]);

  useEffect(() => {
    const L = leafletRef.current;
    const layer = pickedLayerRef.current;
    if (!L || !layer) return;

    layer.clearLayers();
    pickedMarkerRef.current = null;

    if (!picked) return;

    const icon = L.divIcon({
      className: "nz-marker",
      html: '<div class="nz-marker__pin nz-marker--accent"><span>📍</span></div>',
      iconSize: [38, 38],
      iconAnchor: [19, 40],
    });
    pickedMarkerRef.current = L.marker([picked.lat, picked.lng], { icon }).addTo(layer);
  }, [picked]);

  return (
    <div
      ref={containerRef}
      className={cn("z-0 h-full w-full", onMapClick ? "cursor-crosshair" : "", className)}
      dir="ltr"
      aria-label="نقشه نذری‌ها"
    />
  );
}
