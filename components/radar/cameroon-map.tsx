"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet"
import L from "leaflet"
import { StatusBadge } from "@/components/shared/status-badge"
import { MapResize } from "@/components/radar/map-resize"
import { RadarLoadingShell } from "@/components/radar/radar-loading-shell"
import { RADAR_PANEL_HEIGHT } from "@/lib/radar/constants"
import { useTheme } from "@/lib/hooks/useTheme"
import {
  LOGISTICS_ROUTES,
  type WarehouseGeo,
} from "@/lib/radar/warehouses-geo"
import { cn } from "@/lib/utils"

interface CameroonMapProps {
  warehouses: WarehouseGeo[]
  selectedId: number | null
  onSelect: (id: number) => void
}

function createWarehouseIcon(color: string, selected: boolean): L.DivIcon {
  const size = selected ? 52 : 38
  const duration = selected ? "1s" : "2s"
  return L.divIcon({
    className: "radar-marker-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div class="radar-marker" style="width:${size}px;height:${size}px;">
        <div class="radar-marker-pulse" style="
          width:${size}px;height:${size}px;
          background:${color}28;border-color:${color}99;
          animation-duration:${duration};
        "></div>
        <div class="radar-marker-dot" style="
          background:${color};
          box-shadow:0 0 10px ${color},0 0 20px ${color}aa;
        "></div>
      </div>
    `,
  })
}

function MapFlyTo({
  selectedId,
  warehouses,
}: {
  selectedId: number | null
  warehouses: WarehouseGeo[]
}) {
  const map = useMap()

  useEffect(() => {
    if (selectedId == null) return
    const wh = warehouses.find((w) => w.id === selectedId)
    if (!wh) return
    map.flyTo([wh.lat, wh.lng], 8, { duration: 0.85 })
  }, [selectedId, warehouses, map])

  return null
}

function FitCameroonBounds({ warehouses }: { warehouses: WarehouseGeo[] }) {
  const map = useMap()

  useEffect(() => {
    if (warehouses.length === 0) return

    const fit = () => {
      const bounds = L.latLngBounds(
        warehouses.map((w) => [w.lat, w.lng] as [number, number])
      )
      map.fitBounds(bounds.pad(0.12), { animate: false })
      map.invalidateSize({ animate: false })
    }

    fit()
    const t1 = window.setTimeout(fit, 100)
    const t2 = window.setTimeout(fit, 400)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [map, warehouses])

  return null
}

function MapLoadNotifier({ onReady }: { onReady: () => void }) {
  const map = useMap()
  const done = useRef(false)

  const notify = useCallback(() => {
    if (done.current) return
    done.current = true
    onReady()
  }, [onReady])

  useMapEvents({ load: notify })

  useEffect(() => {
    map.whenReady(notify)
    const fallback = window.setTimeout(notify, 1500)
    return () => window.clearTimeout(fallback)
  }, [map, notify])

  return null
}

function PopupContent({ warehouse }: { warehouse: WarehouseGeo }) {
  return (
    <div className="min-w-[200px] space-y-2 text-sm">
      <p className="font-bold">{warehouse.name}</p>
      <StatusBadge variant={warehouse.status} />
      <p>
        Stock : {warehouse.currentStock.toLocaleString("fr-FR")} /{" "}
        {warehouse.capacity.toLocaleString("fr-FR")}
      </p>
      <p>Remplissage : {warehouse.fillRate}%</p>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-700/40">
        <div
          className="h-full rounded-full"
          style={{
            width: `${warehouse.fillRate}%`,
            backgroundColor: warehouse.color,
          }}
        />
      </div>
      <p>Alertes : {warehouse.criticalAlerts}</p>
    </div>
  )
}

export function CameroonMap({
  warehouses,
  selectedId,
  onSelect,
}: CameroonMapProps) {
  const { isDark } = useTheme()
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const [showLoader, setShowLoader] = useState(true)
  const [fading, setFading] = useState(false)

  const hideLoader = useCallback(() => {
    setFading(true)
    window.setTimeout(() => setShowLoader(false), 400)
  }, [])

  const tileUrl = isDark
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"

  const routes = useMemo(() => {
    const byId = new Map(warehouses.map((w) => [w.id, w]))
    return LOGISTICS_ROUTES.map(([from, to]) => {
      const a = byId.get(from)
      const b = byId.get(to)
      if (!a || !b) return null
      return [
        [a.lat, a.lng] as [number, number],
        [b.lat, b.lng] as [number, number],
      ]
    }).filter(Boolean) as [number, number][][]
  }, [warehouses])

  const popupClass = isDark ? "radar-popup-dark" : "radar-popup-light"

  return (
    <div
      className={cn(
        "relative w-full min-w-0 overflow-hidden rounded-2xl ring-1 ring-primary/25",
        RADAR_PANEL_HEIGHT,
        isDark ? "bg-[#0c0a12]" : "bg-muted"
      )}
    >
      {showLoader ? (
        <RadarLoadingShell label="Carte Cameroun…" fading={fading} />
      ) : null}

      {mounted ? (
        <MapContainer
          center={[5.5, 11.5]}
          zoom={6}
          className="radar-leaflet-map z-0 h-full w-full"
          style={{ height: "100%", width: "100%", minHeight: 520 }}
          zoomControl={false}
          scrollWheelZoom
        >
          <TileLayer
            key={tileUrl}
            url={tileUrl}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
            maxZoom={19}
          />
          <ZoomControl position="bottomright" />
          <MapResize />
          <MapLoadNotifier onReady={hideLoader} />
          <FitCameroonBounds warehouses={warehouses} />
          <MapFlyTo selectedId={selectedId} warehouses={warehouses} />

          {routes.map((positions, i) => (
            <Polyline
              key={i}
              positions={positions}
              pathOptions={{
                color: "#8B5CF6",
                opacity: 0.65,
                weight: 2.5,
                dashArray: "7, 9",
              }}
            />
          ))}

          {warehouses.map((wh) => (
            <Marker
              key={wh.id}
              position={[wh.lat, wh.lng]}
              icon={createWarehouseIcon(wh.color, selectedId === wh.id)}
              eventHandlers={{
                click: () => onSelect(wh.id),
              }}
            >
              <Popup className={popupClass}>
                <PopupContent warehouse={wh} />
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      ) : (
        <div className="h-full min-h-[520px] w-full bg-[#0c0a12]" aria-hidden />
      )}

      <div
        className="pointer-events-none absolute inset-0 z-[5] rounded-2xl ring-1 ring-inset ring-primary/15"
        aria-hidden
      />
    </div>
  )
}
