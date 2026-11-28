import { useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { S, ui, device } from '../store'
import { WORKS } from '../content'

const BG = '#08090B'

/* Асфальт: текстура Poly Haven «asphalt_02» (CC0) — цвет, нормали, шероховатость */
const TEX = `${import.meta.env.BASE_URL}textures/`
function useAsphalt() {
  const [map, normalMap, roughnessMap] = useTexture([`${TEX}asphalt_diff.webp`, `${TEX}asphalt_nor_gl.webp`, `${TEX}asphalt_rough.webp`])
  useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace
    for (const t of [map, normalMap, roughnessMap]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(26, 26) // ~3 м на тайл
      t.anisotropy = 8
    }
  }, [map, normalMap, roughnessMap])
  return { map, normalMap, roughnessMap }
}

function Floor() {
  const t = useAsphalt()
  const ns = useMemo(() => new THREE.Vector2(1.4, 1.4), [])
  if (device.mobile || device.weak)
    return (
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial {...t} normalScale={ns} color="#ffffff" roughness={0.85} metalness={0} envMapIntensity={0.5} />
      </mesh>
    )
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[80, 80]} />
      <MeshReflectorMaterial
        {...t}
        normalScale={ns}
        resolution={1024}
        blur={[220, 60]}
        mixBlur={0.6}
        mixStrength={3}
        mixContrast={1.1}
        mirror={0.15}
        depthScale={0}
        distortion={0.15}
        distortionMap={t.roughnessMap}
        color="#ffffff"
        roughness={0.9}
        metalness={0}
        envMapIntensity={0.35}
      />
    </mesh>
  )
}

/* Потолочные LED-линии — включаются последовательно (S.leds) */
const STRIPS = [-6, -3.6, -1.2, 1.2, 3.6, 6]
function CeilingLEDs() {
  const mats = useRef<THREE.MeshBasicMaterial[]>([])
  const side = useRef<THREE.MeshBasicMaterial[]>([])
  useFrame(() => {
    mats.current.forEach((m, i) => {
      const order = [2, 3, 1, 4, 0, 5].indexOf(i)
      const k = THREE.MathUtils.clamp(S.leds * 7 - order, 0, 1)
      m.color.setScalar(k * 3.2 * (1 - S.exit * 0.85))
    })
    side.current.forEach((m) => m.color.setRGB(1.3 * S.leds * (1 - S.exit * 0.7), 0.12 * S.leds, 0.2 * S.leds))
  })
  return (
    <group>
      {STRIPS.map((x, i) => (
        <mesh key={x} position={[x, 5.2, -1]}>
          <boxGeometry args={[0.07, 0.04, 22]} />
          <meshBasicMaterial ref={(m) => m && (mats.current[i] = m)} toneMapped={false} color="black" />
        </mesh>
      ))}
      {/* красные архитектурные линии у пола */}
      {[-9, 9].map((x, i) => (
        <mesh key={x} position={[x, 0.04, -1]}>
          <boxGeometry args={[0.05, 0.05, 26]} />
          <meshBasicMaterial ref={(m) => m && (side.current[i] = m)} toneMapped={false} color="black" />
        </mesh>
      ))}
      {/* вертикальные колонны-светильники */}
      {[-9, 9].flatMap((x) => [-8, -2, 4].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 2.6, z]}>
          <boxGeometry args={[0.04, 5.2, 0.04]} />
          <meshBasicMaterial ref={(m) => m && side.current.push(m)} toneMapped={false} color="black" />
        </mesh>
      )))}
    </group>
  )
}

/* Студийное окружение для отражений на кузове */
export function StudioEnv() {
  return (
    <Environment resolution={device.mobile ? 128 : 256} frames={1} background={false}>
      <color attach="background" args={['#050507']} />
      {STRIPS.map((x) => (
        <Lightformer key={x} form="rect" intensity={2.2} position={[x, 5, -1]} rotation-x={Math.PI / 2} scale={[0.25, 22, 1]} />
      ))}
      <Lightformer form="rect" intensity={2.6} position={[-8, 2, 0]} rotation-y={Math.PI / 2} scale={[14, 1.6, 1]} />
      <Lightformer form="rect" intensity={2.6} position={[8, 2, 0]} rotation-y={-Math.PI / 2} scale={[14, 1.6, 1]} />
      <Lightformer form="rect" color="#d71932" intensity={1.6} position={[0, 0.6, -9]} scale={[16, 0.3, 1]} />
      <Lightformer form="ring" intensity={1.2} position={[4, 4, 8]} scale={3} target={[0, 0, 0]} />
    </Environment>
  )
}

/* Галерея: светящиеся панели по дуге */
export const PANEL_R = 7.6
export function panelPose(i: number) {
  const th = Math.PI + (i - (WORKS.length - 1) / 2) * 0.285
  const pos = new THREE.Vector3(PANEL_R * Math.cos(th), 1.95, PANEL_R * Math.sin(th))
  const dir = pos.clone().setY(0).normalize().negate()
  return { pos, rotY: Math.atan2(dir.x, dir.z), view: pos.clone().addScaledVector(dir, 3.1).setY(1.85) }
}

function Panel({ i }: { i: number }) {
  const w = WORKS[i]
  const tex = useTexture(`${import.meta.env.BASE_URL}${w.img}`)
  tex.colorSpace = THREE.SRGBColorSpace
  const { pos, rotY } = useMemo(() => panelPose(i), [i])
  const img = useRef<THREE.MeshBasicMaterial>(null!)
  const frame = useRef<THREE.MeshBasicMaterial>(null!)
  const hover = useRef(false)
  const aspect = tex.image ? (tex.image as HTMLImageElement).width / (tex.image as HTMLImageElement).height : 0.75
  const h = 2.45
  const wd = h * aspect
  useFrame((_, dt) => {
    const u = ui.get()
    const sel = u.focus === i
    const g = S.gallery
    img.current.color.setScalar(THREE.MathUtils.damp(img.current.color.r, g * (sel || hover.current ? 1.15 : 0.82), 6, dt))
    frame.current.color.setRGB(2.6 * g * (sel ? 1.6 : 1), 0.18 * g, 0.28 * g)
  })
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (ui.get().mode !== 'gallery') return
    ui.set({ focus: i })
  }
  return (
    <group position={pos} rotation-y={rotY}>
      <mesh position-z={-0.03}>
        <planeGeometry args={[wd + 0.12, h + 0.12]} />
        <meshBasicMaterial ref={frame} toneMapped={false} color="black" />
      </mesh>
      <mesh
        onClick={click}
        onPointerOver={() => { hover.current = true; if (ui.get().mode === 'gallery') document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { hover.current = false; document.body.style.cursor = '' }}
      >
        <planeGeometry args={[wd, h]} />
        <meshBasicMaterial ref={img} map={tex} toneMapped={false} color="black" />
      </mesh>
      {/* стойка */}
      <mesh position={[0, -h / 2 - 0.5, -0.05]}>
        <boxGeometry args={[0.05, 1, 0.05]} />
        <meshStandardMaterial color="#20232a" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  )
}

export function Gallery() {
  const g = useRef<THREE.Group>(null!)
  useFrame(() => { g.current.visible = S.gallery > 0.01 })
  return (
    <group ref={g}>
      {WORKS.map((_, i) => <Panel key={i} i={i} />)}
    </group>
  )
}

export default function Studio() {
  const { scene } = useThree()
  useFrame(() => {
    ;(scene as any).environmentIntensity = Math.max(0.015, S.env * S.reveal)
  })
  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 11, 34]} />
      <Floor />
      <CeilingLEDs />
      <KeyLights />
    </>
  )
}

function KeyLights() {
  const a = useRef<THREE.SpotLight>(null!)
  const b = useRef<THREE.DirectionalLight>(null!)
  useFrame(() => {
    a.current.intensity = 40 * S.leds * S.reveal * (1 - S.exit * 0.6)
    b.current.intensity = 0.22 * S.reveal * (0.3 + S.leds)
  })
  return (
    <>
      <spotLight ref={a} position={[0, 7, 1]} angle={0.7} penumbra={1} distance={20} decay={1.5} color="#ffffff" />
      <directionalLight ref={b} position={[-4, 6, 6]} color="#dfe6f0" />
    </>
  )
}
