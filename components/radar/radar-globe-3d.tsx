"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import * as THREE from "three"
import {
  LOGISTICS_ROUTES,
  WAREHOUSE_RADAR_POSITIONS,
  type WarehouseGeo,
} from "@/lib/radar/warehouses-geo"
import { RadarLabelsOverlay } from "@/components/radar/radar-labels-overlay"
import { RadarLoadingShell } from "@/components/radar/radar-loading-shell"
import { RADAR_PANEL_HEIGHT } from "@/lib/radar/constants"
import { cn } from "@/lib/utils"

const RADAR_TILT = -0.6
const RING_RADII = [3, 5, 7] as const
const SWEEP_ANGLE = (25 * Math.PI) / 180
const SWEEP_COLOR = new THREE.Color("#84CC16")

interface RadarGlobe3DProps {
  warehouses: WarehouseGeo[]
  selectedId: number | null
  onSelect: (id: number) => void
}

function SweepSector({
  opacity,
  offsetAngle = 0,
}: {
  opacity: number
  offsetAngle?: number
}) {
  const geometry = useMemo(() => {
    const segments = 28
    const radius = 7.5
    const verts: number[] = [0, 0, 0]
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * SWEEP_ANGLE
      verts.push(Math.cos(t) * radius, 0, Math.sin(t) * radius)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(verts, 3)
    )
    return geo
  }, [])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: SWEEP_COLOR },
          uOpacity: { value: opacity },
        },
        vertexShader: `
          varying float vDist;
          void main() {
            vDist = length(position.xz) / 7.5;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vDist;
          void main() {
            float fade = mix(1.0, 0.15, vDist);
            gl_FragColor = vec4(uColor, uOpacity * fade);
          }
        `,
      }),
    [opacity]
  )

  return (
    <mesh geometry={geometry} material={material} rotation={[0, offsetAngle, 0]} />
  )
}

function RadarSweep() {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(() => {
    if (groupRef.current) groupRef.current.rotation.y += 0.014
  })

  return (
    <group ref={groupRef}>
      <SweepSector opacity={0.7} />
      <SweepSector opacity={0.42} offsetAngle={-0.26} />
      <SweepSector opacity={0.22} offsetAngle={-0.52} />
      <SweepSector opacity={0.09} offsetAngle={-0.78} />
    </group>
  )
}

function RadialLines() {
  const geometry = useMemo(() => {
    const verts: number[] = []
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2
      verts.push(0, 0, 0, Math.cos(angle) * 7.5, 0, Math.sin(angle) * 7.5)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3))
    return geo
  }, [])

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#0EA5E9" transparent opacity={0.35} />
    </lineSegments>
  )
}

function CenterPulse() {
  const ref = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!ref.current) return
    const s = 1 + Math.sin(clock.elapsedTime * 2.5) * 0.12
    ref.current.scale.setScalar(s)
    ;(ref.current.material as THREE.MeshBasicMaterial).opacity =
      0.35 + Math.sin(clock.elapsedTime * 2.5) * 0.15
  })

  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.08, 0.22, 32]} />
      <meshBasicMaterial
        color="#22D3EE"
        transparent
        opacity={0.4}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function RadarPlatform() {
  return (
    <group rotation={[RADAR_TILT, 0, 0]}>
      {RING_RADII.map((radius) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius, radius + 0.035, 56]} />
          <meshBasicMaterial
            color="#0A4A6E"
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {RING_RADII.map((radius) => (
        <mesh key={`glow-${radius}`} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius - 0.02, radius + 0.06, 56]} />
          <meshBasicMaterial
            color="#0EA5E9"
            transparent
            opacity={0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
      <RadialLines />
      <CenterPulse />
      <RadarSweep />
    </group>
  )
}

function WarehousePoint({
  warehouse,
  position,
  selected,
  index,
  onSelect,
}: {
  warehouse: WarehouseGeo
  position: [number, number, number]
  selected: boolean
  index: number
  onSelect: (id: number) => void
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const outerHaloRef = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)
  const color = useMemo(() => new THREE.Color(warehouse.color), [warehouse.color])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 2 + index
    const pulse = 0.9 + Math.sin(t) * 0.22
    if (haloRef.current) {
      haloRef.current.scale.setScalar(pulse)
      ;(haloRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.15 + (Math.sin(t) + 1) * 0.2
    }
    if (outerHaloRef.current) {
      outerHaloRef.current.scale.setScalar(pulse * 1.35)
      ;(outerHaloRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.06 + (Math.sin(t) + 1) * 0.08
    }
    if (meshRef.current) {
      meshRef.current.scale.setScalar(selected ? 1.5 : hovered ? 1.22 : 1)
    }
  })

  const setPointer = useCallback((active: boolean) => {
    setHovered(active)
    document.body.style.cursor = active ? "pointer" : "default"
  }, [])

  const pointerHandlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      onSelect(warehouse.id)
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      setPointer(true)
    },
    onPointerOut: () => setPointer(false),
  }

  return (
    <group position={position}>
      <mesh ref={outerHaloRef} rotation={[-Math.PI / 2, 0, 0]} {...pointerHandlers}>
        <ringGeometry args={[0.35, 0.55, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={haloRef} rotation={[-Math.PI / 2, 0, 0]} {...pointerHandlers}>
        <ringGeometry args={[0.22, 0.38, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={meshRef} {...pointerHandlers}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={selected ? 1.4 : hovered ? 1.1 : 0.85}
          roughness={0.35}
          metalness={0.2}
        />
      </mesh>
      {selected ? (
        <pointLight color={color} intensity={2.5} distance={3} decay={2} />
      ) : null}
    </group>
  )
}

function WarehouseMarkers({
  warehouses,
  selectedId,
  onSelect,
}: {
  warehouses: WarehouseGeo[]
  selectedId: number | null
  onSelect: (id: number) => void
}) {
  return (
    <group rotation={[RADAR_TILT, 0, 0]}>
      {warehouses.map((wh, index) => {
        const pos = WAREHOUSE_RADAR_POSITIONS[wh.id]
        if (!pos) return null
        return (
          <WarehousePoint
            key={wh.id}
            warehouse={wh}
            position={[pos.x, pos.y, pos.z]}
            selected={selectedId === wh.id}
            index={index}
            onSelect={onSelect}
          />
        )
      })}
    </group>
  )
}

function LogisticsLines() {
  const lineRef = useRef<THREE.LineSegments>(null)
  const geometry = useMemo(() => {
    const verts: number[] = []
    for (const [from, to] of LOGISTICS_ROUTES) {
      const a = WAREHOUSE_RADAR_POSITIONS[from]
      const b = WAREHOUSE_RADAR_POSITIONS[to]
      if (!a || !b) continue
      verts.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3))
    return geo
  }, [])

  useFrame(({ clock }) => {
    if (!lineRef.current) return
    ;(lineRef.current.material as THREE.LineBasicMaterial).opacity =
      0.4 + Math.sin(clock.elapsedTime * 1.2) * 0.15
  })

  return (
    <group rotation={[RADAR_TILT, 0, 0]}>
      <lineSegments ref={lineRef} geometry={geometry}>
        <lineBasicMaterial color="#84CC16" transparent opacity={0.55} />
      </lineSegments>
    </group>
  )
}

function RadarScene({
  warehouses,
  selectedId,
  onSelect,
}: RadarGlobe3DProps) {
  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight position={[0, 8, 0]} intensity={0.6} color="#0EA5E9" />
      <pointLight position={[6, 4, 4]} intensity={0.35} color="#10B981" />
      <RadarPlatform />
      <LogisticsLines />
      <WarehouseMarkers
        warehouses={warehouses}
        selectedId={selectedId}
        onSelect={onSelect}
      />
      <OrbitControls
        enableZoom
        enableRotate
        enablePan={false}
        minDistance={6.5}
        maxDistance={20}
        maxPolarAngle={Math.PI / 2.05}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </>
  )
}

export function RadarGlobe3D({
  warehouses,
  selectedId,
  onSelect,
}: RadarGlobe3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [showLoader, setShowLoader] = useState(true)
  const [fading, setFading] = useState(false)

  const markReady = useCallback(() => {
    setFading(true)
    window.setTimeout(() => setShowLoader(false), 520)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => undefined)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full min-w-0 overflow-hidden rounded-2xl",
        RADAR_PANEL_HEIGHT,
        "radar-stars-panel bg-[#020B18] ring-1 ring-cyan-900/40"
      )}
    >
      {showLoader ? (
        <RadarLoadingShell label="Radar 3D…" fading={fading} />
      ) : null}

      <Canvas
        className={cn(
          "radar-canvas-fade absolute inset-0 h-full w-full",
          (fading || !showLoader) && "radar-canvas-visible"
        )}
        camera={{ position: [0, 6.5, 12.5], fov: 50, near: 0.1, far: 100 }}
        dpr={[1, 2]}
        frameloop="always"
        gl={{
          alpha: false,
          antialias: true,
          powerPreference: "high-performance",
          stencil: false,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor("#020B18", 1)
          requestAnimationFrame(() => {
            requestAnimationFrame(markReady)
          })
        }}
      >
        <RadarScene
          warehouses={warehouses}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      </Canvas>

      <RadarLabelsOverlay
        warehouses={warehouses}
        selectedId={selectedId}
        onSelect={onSelect}
      />

      <div
        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-cyan-500/10"
        aria-hidden
      />
    </div>
  )
}
