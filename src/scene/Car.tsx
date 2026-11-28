import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { S, cfg, ui, device } from '../store'
import { PAINTS } from '../content'

/*
  Модель: «Car Concept» — Eric Chadwick / Darmstadt Graphics Group, CC-BY 4.0
  https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept
  Логотипы Khronos (номерной знак) заменены на собственную текстуру CAR STYLE 04.
*/
export const CAR_URL = `${import.meta.env.BASE_URL}models/car.glb`

/* Общие uniforms краски: цветовая волна + защитная плёнка */
export const paintU = {
  uColA: { value: new THREE.Color('#aa0000') },
  uColB: { value: new THREE.Color(PAINTS['gloss-black'].color) },
  uRA: { value: 0.2 }, uRB: { value: 0.12 },
  uMA: { value: 0.3 }, uMB: { value: 0.25 },
  uCA: { value: 1 }, uCB: { value: 1 },
  uWave: { value: 0 },
  uClick: { value: 1 },
  uCarZ: { value: 0 },
  uFilm: { value: 0 },
  uStock: { value: 0 },
  uStockCol: { value: new THREE.Color('#aa0000') },
}

function patchPaint(mat: THREE.MeshPhysicalMaterial) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, paintU)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        uniform vec3 uColA, uColB, uStockCol;
        uniform float uRA, uRB, uMA, uMB, uCA, uCB, uWave, uClick, uCarZ, uFilm, uStock;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float cT = clamp((2.45 - (vWPos.z - uCarZ)) / 4.9, 0.0, 1.0); // 0 — нос, 1 — корма
        float wv = min(uWave, uClick);
        float wEdge = wv * 1.25 - 0.12;
        float wM = 1.0 - smoothstep(wEdge - 0.018, wEdge + 0.018, cT);
        float fEdge = uFilm * 1.22 - 0.11;
        float fM = 1.0 - smoothstep(fEdge - 0.008, fEdge + 0.008, cT);
        diffuseColor.rgb = mix(mix(uColA, uColB, wM), uStockCol, uStock);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(uRA, uRB, wM), 0.2, uStock);
        roughnessFactor = mix(roughnessFactor, max(0.04, roughnessFactor * 0.45), fM * (1.0 - uStock));`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(mix(uMA, uMB, wM), 0.3, uStock);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float wLine = (1.0 - smoothstep(0.0, 0.014, abs(cT - wEdge))) * step(0.002, wv) * step(wv, 0.998);
        float fLine = (1.0 - smoothstep(0.0, 0.009, abs(cT - fEdge))) * step(0.002, uFilm) * step(uFilm, 0.998);
        float fGlow = fM * exp(-max(fEdge - cT, 0.0) * 22.0) * step(uFilm, 0.998);
        float cells = step(0.92, fract(vWPos.x * 9.0)) + step(0.92, fract(vWPos.z * 9.0));
        totalEmissiveRadiance += vec3(1.0, 0.1, 0.18) * wLine * 7.0
          + vec3(0.7, 0.85, 1.0) * (fLine * 6.0 + fGlow * (0.06 + cells * 0.25)) * (1.0 - uStock);`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat = max(mix(mix(uCA, uCB, wM), 1.0, uStock), fM * (1.0 - uStock));
          material.clearcoatRoughness = 0.03;
        #endif`,
      )
  }
  mat.customProgramCacheKey = () => 'cs04-paint'
  mat.needsUpdate = true
}

/* Бронеплёнка для салона: световая линия проходит по панели слева направо */
export const ifilmU = { uIFilm: { value: 0 } }
function patchInteriorFilm(mat: THREE.MeshStandardMaterial) {
  if (mat.userData.ifilm) return // модель кешируется — не патчим дважды
  mat.userData.ifilm = true
  const prev = mat.onBeforeCompile
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r)
    Object.assign(sh.uniforms, ifilmU)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvIPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIPos;\nuniform float uIFilm;')
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float iT = clamp((vIPos.x + 0.95) / 1.9, 0.0, 1.0);
        float iEdge = uIFilm * 1.2 - 0.1;
        float iM = 1.0 - smoothstep(iEdge - 0.01, iEdge + 0.01, iT);
        roughnessFactor = mix(roughnessFactor, max(0.05, roughnessFactor * 0.3), iM);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float iLine = (1.0 - smoothstep(0.0, 0.012, abs(iT - iEdge))) * step(0.002, uIFilm) * step(uIFilm, 0.998);
        float iCells = step(0.94, fract(vIPos.x * 14.0)) + step(0.94, fract(vIPos.y * 14.0));
        float iGlow = iM * exp(-max(iEdge - iT, 0.0) * 18.0) * step(uIFilm, 0.998);
        totalEmissiveRadiance += vec3(0.7, 0.85, 1.0) * (iLine * 5.0 + iGlow * (0.05 + iCells * 0.3));`,
      )
  }
  mat.customProgramCacheKey = () => 'cs04-ifilm-' + mat.name
  mat.needsUpdate = true
}

function plateTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#f2f2f2'
  g.fillRect(0, 0, 512, 128)
  g.strokeStyle = '#111'
  g.lineWidth = 6
  g.strokeRect(6, 6, 500, 116)
  g.fillStyle = '#111'
  g.font = '800 64px Unbounded, Arial'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('CS 04 KZ', 256, 68)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false
  return t
}

export type CarAnchors = { steering: THREE.Vector3; doorL: THREE.Vector3; headL: THREE.Vector3; headR: THREE.Vector3 }

export default function Car({ onAnchors }: { onAnchors: (a: CarAnchors) => void }) {
  const { scene } = useGLTF(CAR_URL, false, true)
  const group = useRef<THREE.Group>(null!)

  const parts = useMemo(() => {
    const mats: Record<string, THREE.MeshStandardMaterial> = {}
    const wheels: THREE.Object3D[] = []
    let door: THREE.Object3D | null = null
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#1a1e24', transparent: true, opacity: 0.25, roughness: 0.03, metalness: 0,
      envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide,
    })
    const windshield = glass.clone()

    // центрируем авто: середина по X/Z в нуле, колёса на полу
    scene.position.set(0, 0, 0)
    scene.updateMatrixWorld(true)
    const bb = new THREE.Box3().setFromObject(scene)
    const cc = bb.getCenter(new THREE.Vector3())
    scene.position.set(-cc.x, -bb.min.y, -cc.z)
    scene.updateMatrixWorld(true)

    scene.traverse((o: any) => {
      if (o.name === 'BodyDoorLColor1') door = o
      if (/^Wheel(Front|Rear)(L|R)$/.test(o.name)) wheels.push(o)
      if (!o.isMesh) return
      o.castShadow = false
      o.receiveShadow = false
      const m = o.material as THREE.MeshStandardMaterial
      if (!m) return
      if (m.name === 'Glass') {
        const isWs = o.name === 'BodyWindshield' || o.parent?.name === 'BodyWindshield'
        o.material = isWs ? windshield : glass
        o.renderOrder = 2
        return
      }
      mats[m.name] = m
    })

    const paint = mats['Paint 1 Carmine'] as THREE.MeshPhysicalMaterial
    if (paint) {
      paintU.uStockCol.value.copy(paint.color)
      paintU.uColA.value.copy(paint.color)
      patchPaint(paint)
    }
    const accent = mats['Paint 2 Carmine'] as THREE.MeshPhysicalMaterial
    if (accent) { accent.color.set('#0b0c0e'); accent.roughness = 0.3 }
    for (const k of ['Interior 1', 'Dashboard', 'Interior 2']) if (mats[k]) patchInteriorFilm(mats[k])
    const lic = mats['License']
    if (lic) { lic.map = plateTexture(); lic.needsUpdate = true }
    for (const k of ['Headlight', 'Brakelight', 'Signallight', 'Dashboard']) {
      const m = mats[k]
      if (m) { m.emissive = m.emissive || new THREE.Color(); m.toneMapped = false }
    }
    if (mats['Headlight']) mats['Headlight'].emissive.set('#dfe9ff')
    if (mats['Brakelight']) mats['Brakelight'].emissive.set('#ff1a2a')
    if (mats['Signallight']) mats['Signallight'].emissive.set('#ff6a00')
    const doorQ = door ? (door as THREE.Object3D).quaternion.clone() : null
    return { mats, wheels, door: door as THREE.Object3D | null, doorQ, glass, windshield }
  }, [scene])

  // якоря для камеры
  useEffect(() => {
    group.current.updateMatrixWorld(true)
    const inv = group.current.matrixWorld.clone().invert()
    const get = (n: string) => {
      const o = scene.getObjectByName(n)
      const v = new THREE.Vector3()
      if (o) new THREE.Box3().setFromObject(o).getCenter(v).applyMatrix4(inv)
      return v
    }
    const hb = new THREE.Box3().setFromObject(scene.getObjectByName('BodyHeadlights') || scene).applyMatrix4(inv)
    onAnchors({
      steering: get('InteriorSteeringCylinder'),
      doorL: get('BodyDoorLColor1'),
      headL: new THREE.Vector3(hb.max.x - 0.12, (hb.min.y + hb.max.y) / 2, hb.max.z),
      headR: new THREE.Vector3(hb.min.x + 0.12, (hb.min.y + hb.max.y) / 2, hb.max.z),
    })
  }, [scene, onAnchors])

  const tmpC = useMemo(() => new THREE.Color(), [])
  const axis = useMemo(() => new THREE.Vector3(0, 0, 1), [])
  const q = useMemo(() => new THREE.Quaternion(), [])

  useFrame((_, dt) => {
    const c = cfg.get()
    const u = ui.get()
    group.current.position.z = S.carZ
    paintU.uCarZ.value = S.carZ
    paintU.uWave.value = S.wave
    paintU.uFilm.value = 0 // плёнка на кузов не делается — только салон
    ifilmU.uIFilm.value = S.ifilm
    // «до/после»
    paintU.uStock.value = THREE.MathUtils.damp(paintU.uStock.value, c.compare ? 1 : 0, 6, dt)
    const stock = paintU.uStock.value

    // колёса крутятся от перемещения
    for (const w of parts.wheels) w.rotation.x = S.carZ / 0.36

    // дверь водителя
    if (parts.door && parts.doorQ) {
      q.setFromAxisAngle(axis, -S.door * 1.15)
      parts.door.quaternion.copy(parts.doorQ).multiply(q)
    }

    // тонировка
    const tint = (u.mode === 'config' ? c.tint : c.tint * S.tintP) * (1 - stock)
    parts.glass.opacity = 0.2 + tint * 0.74
    parts.glass.color.setRGB(0.1 * (1 - tint), 0.12 * (1 - tint), 0.14 * (1 - tint))
    parts.windshield.opacity = 0.14 + tint * 0.22

    // свет
    const lightsOn = c.lights ? 1 : 0
    const hl = parts.mats['Headlight']
    if (hl) hl.emissiveIntensity = (S.drl * 2.2 + S.head * 9) * lightsOn
    const bl = parts.mats['Brakelight']
    if (bl) bl.emissiveIntensity = S.tail * 7 + S.drl * 0.6
    const dash = parts.mats['Dashboard']
    if (dash) { dash.emissive.set(c.ambient); dash.emissiveIntensity = 0.4 + S.cabin * 2.5 }

    // продукты студии: поликы и чехлы
    const fm = parts.mats['Floormat']
    if (fm) {
      fm.color.lerp(tmpC.set(c.mat), 0.15)
      fm.emissive.set(c.mat)
      fm.emissiveIntensity = S.mats * 0.45
    }
    const seat = parts.mats['Interior 3 Carmine']
    if (seat) seat.color.lerp(tmpC.set(c.seat), 0.15)
  })

  return (
    <group ref={group}>
      <primitive object={scene} />
      <HeadBeams />
      <CabinLight />
      {/* мягкая тень-подложка */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0.15]} renderOrder={-1}>
        <planeGeometry args={[2.9, 5.6]} />
        <meshBasicMaterial map={shadowTex()} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

let _sh: THREE.Texture | null = null
function shadowTex() {
  if (_sh) return _sh
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128)
  gr.addColorStop(0, 'rgba(0,0,0,0.92)')
  gr.addColorStop(0.55, 'rgba(0,0,0,0.6)')
  gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 256, 256)
  _sh = new THREE.CanvasTexture(c)
  return _sh
}

/* Мягкое пятно света: эллипс (pool) или вытянутый блик-отражение (streak) */
function glowTex(w: number, h: number, streak: boolean) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.save()
  g.translate(w / 2, streak ? 0 : h * 0.4)
  g.scale(1, streak ? (h / w) * 2 : (h / w) * 0.95)
  const r = w / 2
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r)
  gr.addColorStop(0, 'rgba(255,255,255,1)')
  gr.addColorStop(0.35, 'rgba(255,255,255,0.45)')
  gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr
  g.beginPath()
  g.arc(0, 0, r, 0, Math.PI * 2)
  g.fill()
  g.restore()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/* Лучи фар на полу */
function HeadBeams() {
  const l = useRef<THREE.SpotLight>(null!)
  const r = useRef<THREE.SpotLight>(null!)
  const tgt = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(0, 0, 9)
    return o
  }, [])
  const mats = useMemo(() => {
    const mk = (map: THREE.Texture, color: string) =>
      new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    return { pool: mk(glowTex(256, 512, false), '#dfe8ff'), streak: mk(glowTex(64, 512, true), '#f2f6ff') }
  }, [])
  useFrame(() => {
    const on = cfg.get().lights ? 1 : 0
    const i = (S.head * (device.mobile ? 30 : 40) + S.drl * 5) * on
    l.current.intensity = i
    r.current.intensity = i
    // световые пятна и блики фар на асфальте (аддитивно, видны на любом устройстве)
    const k = (S.head * 0.9 + S.drl * 0.15) * on * (1 - S.exit)
    mats.pool.opacity = k * 0.26
    mats.streak.opacity = k * 0.55
  })
  return (
    <>
      <primitive object={tgt} />
      {[0.66, -0.66].map((x) => (
        <group key={x}>
          <mesh rotation-x={-Math.PI / 2} position={[x * 1.1, 0.02, 4.7]} renderOrder={1}>
            <planeGeometry args={[2.2, 5.4]} />
            <primitive object={mats.pool} attach="material" />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[x, 0.025, 3.6]} renderOrder={1}>
            <planeGeometry args={[0.32, 3]} />
            <primitive object={mats.streak} attach="material" />
          </mesh>
        </group>
      ))}
      <spotLight ref={l} position={[0.66, 0.8, 2.15]} target={tgt} angle={0.42} penumbra={0.7} distance={18} decay={1.6} color="#e6eeff" />
      <spotLight ref={r} position={[-0.66, 0.8, 2.15]} target={tgt} angle={0.42} penumbra={0.7} distance={18} decay={1.6} color="#e6eeff" />
    </>
  )
}

/* Подсветка салона */
function CabinLight() {
  const a = useRef<THREE.PointLight>(null!)
  const b = useRef<THREE.PointLight>(null!)
  useFrame(() => {
    const c = cfg.get()
    for (const p of [a.current, b.current]) {
      p.color.set(c.ambient)
      p.intensity = S.cabin * (device.mobile ? 1.2 : 1.6) + 0.05
    }
  })
  return (
    <>
      <pointLight ref={a} position={[0.35, 0.75, 0.4]} distance={1.8} decay={2} />
      <pointLight ref={b} position={[-0.35, 0.75, 0.4]} distance={1.8} decay={2} />
    </>
  )
}

useGLTF.preload(CAR_URL, false, true)
