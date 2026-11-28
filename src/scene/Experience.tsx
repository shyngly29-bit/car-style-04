import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PerformanceMonitor, AdaptiveDpr } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping, DepthOfField } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import Car, { type CarAnchors } from './Car'
import Studio, { Gallery, StudioEnv, panelPose } from './Studio'
import { S, ui, device, useUI } from '../store'

export const anchorsRef: { current: CarAnchors | null } = { current: null }
export const zoomRef = { current: (_d: number) => {} }

function Rig() {
  const { camera } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const look = useMemo(() => new THREE.Vector3(0, 0.75, 0), [])
  const goal = useMemo(() => new THREE.Vector3(), [])
  const goalT = useMemo(() => new THREE.Vector3(), [])
  const ctl = useRef<any>(null)
  const mode = useUI((s) => s.mode)
  const userOrbit = useRef(false)

  useEffect(() => {
    zoomRef.current = (d: number) => {
      if (!ctl.current) return
      if (!userOrbit.current) { ctl.current.target.copy(look); userOrbit.current = true }
      const off = cam.position.clone().sub(ctl.current.target)
      off.setLength(THREE.MathUtils.clamp(off.length() * d, 3.2, 12))
      cam.position.copy(ctl.current.target).add(off)
      ctl.current.update()
    }
  }, [cam])

  useFrame((_, dt) => {
    const u = ui.get()
    if (u.mode === 'config' && ctl.current && userOrbit.current) {
      ctl.current.update()
      look.copy(ctl.current.target)
      return
    }
    if (u.mode !== 'config') userOrbit.current = false
    if (u.mode === 'gallery' && u.focus >= 0) {
      const p = panelPose(u.focus)
      goal.copy(p.view)
      goalT.copy(p.pos)
    } else {
      goal.set(S.px, S.py, S.pz)
      goalT.set(S.tx, S.ty, S.tz)
    }
    const k = device.reduced ? 30 : 7
    cam.position.x = THREE.MathUtils.damp(cam.position.x, goal.x, k, dt)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, goal.y, k, dt)
    cam.position.z = THREE.MathUtils.damp(cam.position.z, goal.z, k, dt)
    look.x = THREE.MathUtils.damp(look.x, goalT.x, k, dt)
    look.y = THREE.MathUtils.damp(look.y, goalT.y, k, dt)
    look.z = THREE.MathUtils.damp(look.z, goalT.z, k, dt)
    cam.lookAt(look)
    if (ctl.current && !userOrbit.current) ctl.current.target.copy(look)
    // на вертикальных экранах расширяем угол, чтобы авто помещалось по ширине
    const fov = S.fov * (cam.aspect < 0.8 ? Math.min(1.7, 0.95 / cam.aspect) : 1)
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = THREE.MathUtils.damp(cam.fov, fov, k, dt)
      cam.updateProjectionMatrix()
    }
  })

  return (
    <OrbitControls
      ref={ctl}
      enabled={mode === 'config'}
      enablePan={false}
      enableZoom={false}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0.35}
      maxPolarAngle={1.5}
      rotateSpeed={0.6}
      onStart={() => {
        if (!userOrbit.current) { ctl.current.target.copy(look); userOrbit.current = true }
      }}
    />
  )
}

/* разрешаем вертикальный скролл пальцем поверх canvas */
function TouchFix() {
  const { gl } = useThree()
  useFrame(() => {
    if (gl.domElement.style.touchAction !== 'pan-y') gl.domElement.style.touchAction = 'pan-y'
  })
  return null
}

const Q = new URLSearchParams(location.search)
function Effects({ hi }: { hi: boolean }) {
  if (Q.has('nofx')) return null
  if (Q.has('nodof')) hi = false
  const target = useMemo(() => new THREE.Vector3(0, 0.7, 0), [])
  if (device.mobile || device.weak)
    return (
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={2.2} intensity={0.3} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <Vignette darkness={0.55} offset={0.3} />
      </EffectComposer>
    )
  return (
    <EffectComposer multisampling={hi ? 4 : 0}>
      {hi ? <DepthOfField target={target} focalLength={0.03} bokehScale={1.6} height={540} /> : <></>}
      <Bloom mipmapBlur luminanceThreshold={1.6} luminanceSmoothing={0.3} intensity={0.45} radius={0.6} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette darkness={0.6} offset={0.28} />
    </EffectComposer>
  )
}

export default function Experience({ onReady }: { onReady: () => void }) {
  const [dpr, setDpr] = useState(device.mobile ? 1.25 : 1.75)
  const [hi, setHi] = useState(!device.mobile && !device.weak)
  const onAnchors = useCallback(
    (a: CarAnchors) => {
      anchorsRef.current = a
      onReady()
    },
    [onReady],
  )
  return (
    <Canvas
      className="gl"
      dpr={[1, dpr]}
      flat
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ position: [S.px, S.py, S.pz], fov: S.fov, near: 0.05, far: 80 }}
      onPointerMissed={() => ui.get().mode === 'gallery' && ui.set({ focus: -1 })}
    >
      <PerformanceMonitor
        onDecline={() => { setDpr(1); setHi(false) }}
        onIncline={() => setDpr(device.mobile ? 1.5 : 2)}
      />
      <AdaptiveDpr pixelated={false} />
      <TouchFix />
      <Suspense fallback={null}>
        <StudioEnv />
        <Studio />
        <Car onAnchors={onAnchors} />
        <Gallery />
        <Effects hi={hi} />
      </Suspense>
      <Rig />
    </Canvas>
  )
}
