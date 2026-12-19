import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Tag, Compass, RotateCcw } from 'lucide-react';
import historicalRoutesRaw from '../data/historicalRoutes.json';
import type { HistoricalEvent, Language } from '../types/archive';
import {
  CONFIDENCE_LABELS,
  formatCasualtyRange,
  getMarkerRadius,
  getRegionLabel,
} from '../lib/constants';
import {
  createSouthAsiaProjection,
  generateSouthAsiaRelief,
  MAP_LABELS,
  southAsiaRaw,
} from '../lib/southAsiaGeo';
import { filterHistoricalRoutes, type HistoricalRoute, type RouteCategory } from '../lib/visualStories';
import { UI_STRINGS } from '../lib/i18n';

const historicalRoutes = historicalRoutesRaw as HistoricalRoute[];

export interface FlyoverFocusTarget {
  lng: number;
  lat: number;
  dist: number;
  seq: number;
}

interface HistoricalMap3DProps {
  events: HistoricalEvent[];
  lang: Language;
  yearCeiling: number;
  filterByYear: boolean;
  showRoutes: boolean;
  routeCategory: 'all' | RouteCategory;
  vizMode: 'markers' | 'heatmap';
  showAncientGeography: boolean;
  selectedEventId: string | null;
  flyoverFocus?: FlyoverFocusTarget | null;
  onSelectEvent: (event: HistoricalEvent) => void;
  onSelectEventById?: (eventId: string) => void;
}

const WORLD_W = 14.0;
const WORLD_D = 10.0;
const TEX_W = 980;
const TEX_H = 700;
const MAX_TERRAIN_Y = 1.48;

interface CameraPreset {
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'overview', label: 'Overview', pos: [0.3, 10.6, 10.4], target: [0.0, 0.15, 0.2] },
  { id: 'nw', label: 'NW Passes', pos: [-5.1, 4.9, 2.3], target: [-2.6, 0.45, -2.5] },
  { id: 'gangetic', label: 'Gangetic', pos: [1.4, 5.1, 4.4], target: [0.35, 0.2, -1.1] },
  { id: 'deccan', label: 'Deccan', pos: [-2.6, 5.2, 6.8], target: [-0.8, 0.15, 2.1] },
  { id: 'bengal', label: 'Bengal', pos: [5.4, 5.2, 4.2], target: [3.2, 0.15, -0.3] },
];

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(renderer);
  } catch {
    return false;
  }
}

export function HistoricalMap3D({
  events,
  lang,
  yearCeiling,
  filterByYear,
  showRoutes,
  routeCategory,
  vizMode,
  showAncientGeography,
  selectedEventId,
  flyoverFocus,
  onSelectEvent,
  onSelectEventById,
}: HistoricalMap3DProps) {
  const t = UI_STRINGS[lang];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const [hoveredEvent, setHoveredEvent] = useState<HistoricalEvent | null>(null);
  const [hoveredRoute, setHoveredRoute] = useState<HistoricalRoute | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [activePreset, setActivePreset] = useState('overview');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Refs holding mutable scene data for zero-rebuild reactive updates
  const targetCamRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const markerGroupRef = useRef<THREE.Group | null>(null);
  const routeGroupRef = useRef<THREE.Group | null>(null);
  const heatGroupRef = useRef<THREE.Group | null>(null);
  const pickTargetsRef = useRef<THREE.Object3D[]>([]);
  const routeAnimatorsRef = useRef<
    {
      curve: THREE.CatmullRomCurve3;
      beacon: THREE.Mesh;
      speed: number;
      phase: number;
    }[]
  >([]);
  const selectionRingRef = useRef<THREE.Mesh | null>(null);
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const onSelectEventRef = useRef(onSelectEvent);
  onSelectEventRef.current = onSelectEvent;
  const onSelectEventByIdRef = useRef(onSelectEventById);
  onSelectEventByIdRef.current = onSelectEventById;

  const projection = useMemo(() => createSouthAsiaProjection(TEX_W, TEX_H), []);

  // Precompute lon/lat -> 3D world (x, z) + ground height sampler
  const reliefRef = useRef<ReturnType<typeof generateSouthAsiaRelief> | null>(null);

  const projectToWorld = (lon: number, lat: number): [number, number] | null => {
    const pt = projection([lon, lat]);
    if (!pt) return null;
    const x = (pt[0] / TEX_W - 0.5) * WORLD_W;
    const z = (pt[1] / TEX_H - 0.5) * WORLD_D;
    return [x, z];
  };

  const sampleWorldHeight = (wx: number, wz: number): number => {
    const relief = reliefRef.current;
    if (!relief) return 0.04;
    const u = Math.max(0, Math.min(1, wx / WORLD_W + 0.5));
    const v = Math.max(0, Math.min(1, wz / WORLD_D + 0.5));
    const px = Math.min(relief.gridWidth - 1, Math.round(u * (relief.gridWidth - 1)));
    const py = Math.min(relief.gridHeight - 1, Math.round(v * (relief.gridHeight - 1)));
    const idx = py * relief.gridWidth + px;
    if (!relief.landMask[idx]) return 0.008;
    const meters = relief.heightGrid[idx];
    // Compress extreme Himalayan peaks gently with power curve for balanced museum relief
    const normalized = Math.pow(Math.min(1, meters / 6400), 0.86);
    return 0.032 + normalized * MAX_TERRAIN_Y;
  };

  const activeRoutes = useMemo(() => {
    if (!showRoutes) return [];
    return filterHistoricalRoutes(historicalRoutes, yearCeiling, filterByYear, routeCategory);
  }, [showRoutes, yearCeiling, filterByYear, routeCategory]);

  // Display subset of crisp geographical region labels in 3D
  const labels3D = useMemo(() => {
    const wanted = new Set([
      'HIMAVAT · HIMALAYAS',
      'HINDU KUSH',
      'GANDHARA',
      'KASHMIRA',
      'SAPTA-SINDHU',
      'ARYAVARTA',
      'SAURASHTRA',
      'AVANTI / MALWA',
      'MAGADHA',
      'VANGA / GAUDA',
      'KAMARUPA',
      'DAKSHINAPATHA',
      'KARNATA',
      'TAMILAKAM',
      'SIMHALADVIPA',
      'ARABIAN SEA',
      'BAY OF BENGAL',
    ]);
    return MAP_LABELS.filter((l) => wanted.has(l.label))
      .map((l) => {
        const pt = projectToWorld(l.coords[0], l.coords[1]);
        if (!pt) return null;
        return { ...l, wx: pt[0], wz: pt[1] };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projection]);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareGl(gl);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 420);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.5 : 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context was interrupted. Switch to 2D Atlas or reload.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const fogColor = new THREE.Color('#DCE4EE');
    scene.background = fogColor;
    scene.fog = new THREE.Fog(fogColor, 18, 38);

    // Subtle procedural studio environment for metallic brass/beacon highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.42;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 80);
    const initialPreset = CAMERA_PRESETS[0];
    camera.position.set(...initialPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(...initialPreset.target);
    controls.minDistance = 4.2;
    controls.maxDistance = 21.0;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.14;
    controls.maxAzimuthAngle = Math.PI * 0.65;
    controls.minAzimuthAngle = -Math.PI * 0.65;
    controls.screenSpacePanning = false;
    controls.update();

    const onControlStart = () => {
      targetCamRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // 3-point Museum Exhibition Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#D4E6F6', '#7A6853', 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF5E2', 1.65);
    keyLight.position.set(-9, 13, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 34;
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#BBD3EA', 0.55);
    rimLight.position.set(10, 7, -9);
    scene.add(rimLight);

    // Generate authentic Natural Earth 1:50m + shaded-relief + bathymetry data
    const relief = generateSouthAsiaRelief(TEX_W, TEX_H, {
      includeRiversInAlbedo: true,
      includeGraticuleInAlbedo: true,
    });
    reliefRef.current = relief;

    const albedoTex = new THREE.CanvasTexture(relief.albedoCanvas);
    albedoTex.colorSpace = THREE.SRGBColorSpace;
    albedoTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    albedoTex.wrapS = THREE.ClampToEdgeWrapping;
    albedoTex.wrapT = THREE.ClampToEdgeWrapping;

    // 3D Sculpted Topographic Relief Terrain Mesh
    const segX = isSoftwareGl ? 140 : 210;
    const segZ = isSoftwareGl ? 100 : 150;
    const terrainGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_D, segX, segZ);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const u = Math.max(0, Math.min(1, vx / WORLD_W + 0.5));
      const v = Math.max(0, Math.min(1, vz / WORLD_D + 0.5));
      const px = Math.min(relief.gridWidth - 1, Math.round(u * (relief.gridWidth - 1)));
      const py = Math.min(relief.gridHeight - 1, Math.round(v * (relief.gridHeight - 1)));
      const idx = py * relief.gridWidth + px;
      if (!relief.landMask[idx]) {
        posAttr.setY(i, -0.025);
      } else {
        const meters = relief.heightGrid[idx];
        const norm = Math.pow(Math.min(1, meters / 6400), 0.86);
        posAttr.setY(i, 0.032 + norm * MAX_TERRAIN_Y);
      }
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: albedoTex,
      roughness: 0.88,
      metalness: 0.02,
      bumpScale: 0.02,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = !isSoftwareGl;
    terrainMesh.castShadow = !isSoftwareGl;
    scene.add(terrainMesh);

    // Subtle glossy Indian Ocean sheen plane seated at sea-level y = 0
    const oceanGeo = new THREE.PlaneGeometry(WORLD_W - 0.04, WORLD_D - 0.04);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshPhysicalMaterial({
      color: '#C9D8E7',
      roughness: 0.24,
      metalness: 0.06,
      transparent: true,
      opacity: 0.34,
      clearcoat: 0.5,
      clearcoatRoughness: 0.18,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = 0.0;
    oceanMesh.receiveShadow = !isSoftwareGl;
    scene.add(oceanMesh);

    // Grounded museum exhibition plinth frame (walnut wood + thin brushed brass trim)
    const frameGroup = new THREE.Group();
    const walnutMat = new THREE.MeshStandardMaterial({
      color: '#3B2F26',
      roughness: 0.62,
      metalness: 0.05,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#B89763',
      roughness: 0.34,
      metalness: 0.78,
    });

    const baseSlabGeo = new THREE.BoxGeometry(WORLD_W + 0.64, 0.42, WORLD_D + 0.64);
    const baseSlab = new THREE.Mesh(baseSlabGeo, walnutMat);
    baseSlab.position.y = -0.23;
    baseSlab.receiveShadow = !isSoftwareGl;
    frameGroup.add(baseSlab);

    const sideThick = 0.22;
    const lipH = 0.14;
    const northLipGeo = new THREE.BoxGeometry(WORLD_W + 0.48, lipH, sideThick);
    const southLipGeo = new THREE.BoxGeometry(WORLD_W + 0.48, lipH, sideThick);
    const eastLipGeo = new THREE.BoxGeometry(sideThick, lipH, WORLD_D + 0.04);
    const westLipGeo = new THREE.BoxGeometry(sideThick, lipH, WORLD_D + 0.04);

    const northLip = new THREE.Mesh(northLipGeo, walnutMat);
    northLip.position.set(0, 0.03, -(WORLD_D / 2 + sideThick / 2));
    const southLip = new THREE.Mesh(southLipGeo, walnutMat);
    southLip.position.set(0, 0.03, WORLD_D / 2 + sideThick / 2);
    const eastLip = new THREE.Mesh(eastLipGeo, walnutMat);
    eastLip.position.set(WORLD_W / 2 + sideThick / 2, 0.03, 0);
    const westLip = new THREE.Mesh(westLipGeo, walnutMat);
    westLip.position.set(-(WORLD_W / 2 + sideThick / 2), 0.03, 0);
    frameGroup.add(northLip, southLip, eastLip, westLip);

    // Thin brushed brass inner bezel line
    const bezelTrimGeoH = new THREE.BoxGeometry(WORLD_W + 0.06, 0.035, 0.03);
    const bezelTrimGeoV = new THREE.BoxGeometry(0.03, 0.035, WORLD_D + 0.06);
    const trimN = new THREE.Mesh(bezelTrimGeoH, brassMat);
    trimN.position.set(0, 0.105, -WORLD_D / 2 - 0.01);
    const trimS = new THREE.Mesh(bezelTrimGeoH, brassMat);
    trimS.position.set(0, 0.105, WORLD_D / 2 + 0.01);
    const trimE = new THREE.Mesh(bezelTrimGeoV, brassMat);
    trimE.position.set(WORLD_W / 2 + 0.01, 0.105, 0);
    const trimW = new THREE.Mesh(bezelTrimGeoV, brassMat);
    trimW.position.set(-WORLD_W / 2 - 0.01, 0.105, 0);
    frameGroup.add(trimN, trimS, trimE, trimW);
    scene.add(frameGroup);

    // Distant quiet gallery floor plane extending into horizon fog
    const floorGeo = new THREE.PlaneGeometry(90, 90);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#CFD8E3',
      roughness: 0.94,
      metalness: 0.0,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.445;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    // Crisp 3D Survey of India raised outline line hugging the terrain
    const borderGroup = new THREE.Group();
    const indiaFeature = southAsiaRaw.features.find((f) => f.properties.id === 'india_soi');
    const borderMat = new THREE.LineBasicMaterial({ color: '#3E2B1E', transparent: true, opacity: 0.72 });
    if (indiaFeature && indiaFeature.geometry.type === 'MultiPolygon') {
      const rings = indiaFeature.geometry.coordinates as number[][][][];
      // Main mainland ring + major Andaman/Nicobar silhouette
      for (let rIdx = 0; rIdx < rings.length; rIdx++) {
        const ring = rings[rIdx][0];
        if (!ring || ring.length < 10) continue;
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i < ring.length; i += 1) {
          const wp = projectToWorld(ring[i][0], ring[i][1]);
          if (!wp) continue;
          const h = sampleWorldHeight(wp[0], wp[1]) + 0.018;
          pts.push(new THREE.Vector3(wp[0], h, wp[1]));
        }
        if (pts.length > 2) {
          const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
          borderGroup.add(new THREE.Line(lineGeo, borderMat));
        }
      }
    }
    scene.add(borderGroup);

    // Dynamic groups for markers, heatmap domes & animated routes
    const heatGroup = new THREE.Group();
    const markerGroup = new THREE.Group();
    const routeGroup = new THREE.Group();
    scene.add(heatGroup, markerGroup, routeGroup);
    heatGroupRef.current = heatGroup;
    markerGroupRef.current = markerGroup;
    routeGroupRef.current = routeGroup;

    // Crisp selection halo ring
    const selGeo = new THREE.RingGeometry(0.18, 0.25, 32);
    selGeo.rotateX(-Math.PI / 2);
    const selMat = new THREE.MeshBasicMaterial({
      color: '#7C2D12',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const selRing = new THREE.Mesh(selGeo, selMat);
    selRing.visible = false;
    scene.add(selRing);
    selectionRingRef.current = selRing;

    // Pointer picking (throttled hover, instant click distinguishing drag vs click)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickTargetsRef.current, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        renderer.domElement.style.cursor = 'pointer';
        if (data.kind === 'event') {
          setHoveredRoute(null);
          setHoveredEvent(data.event as HistoricalEvent);
        } else if (data.kind === 'route') {
          setHoveredEvent(null);
          setHoveredRoute(data.route as HistoricalRoute);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredEvent(null);
        setHoveredRoute(null);
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      if (moved > 6) return; // User was orbiting/panning, not clicking
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickTargetsRef.current, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        if (data.kind === 'event') {
          onSelectEventRef.current(data.event as HistoricalEvent);
        } else if (data.kind === 'route') {
          const r = data.route as HistoricalRoute;
          if (onSelectEventByIdRef.current) onSelectEventByIdRef.current(r.linked_event_id);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for seamless responsive framing
    const resizeObs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObs.observe(container);

    // Reusable scratch vectors (ZERO allocations inside animation loop)
    const tmpPos = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
    const tmpProj = new THREE.Vector3();
    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpQuat = new THREE.Quaternion();

    let animId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let elapsedSec = 0;
    let frameTimer: number | null = null;

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        // Gentle pacing on software WebGL so UI stays snappy
        frameTimer = window.setTimeout(() => {
          animId = requestAnimationFrame(tick);
        }, 48);
      } else {
        animId = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      if (!reducedMotion) {
        elapsedSec += dt;
      }

      // Smooth damped camera preset glide
      const target = targetCamRef.current;
      if (target) {
        const lambda = 4.6;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, target.pos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, target.pos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, target.pos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, target.target.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, target.target.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, target.target.z, lambda, dt);
        if (
          camera.position.distanceTo(target.pos) < 0.04 &&
          controls.target.distanceTo(target.target) < 0.03
        ) {
          targetCamRef.current = null;
        }
      }

      controls.update();

      // Advance traveling directional beacons along 3D parabolic routes
      const anims = routeAnimatorsRef.current;
      for (let i = 0; i < anims.length; i++) {
        const item = anims[i];
        const t = reducedMotion ? 0.62 : (elapsedSec * item.speed + item.phase) % 1;
        item.curve.getPointAt(t, tmpPos);
        item.curve.getTangentAt(t, tmpTan);
        item.beacon.position.copy(tmpPos);
        tmpQuat.setFromUnitVectors(upAxis, tmpTan.normalize());
        item.beacon.quaternion.copy(tmpQuat);
      }

      // Update projected HTML labels directly via transform (zero React re-renders)
      if (showLabelsRef.current) {
        const cw = renderer.domElement.clientWidth;
        const ch = renderer.domElement.clientHeight;
        labelNodesRef.current.forEach((el) => {
          const wx = Number(el.dataset.wx);
          const wz = Number(el.dataset.wz);
          const wy = Number(el.dataset.wy);
          tmpProj.set(wx, wy, wz);
          tmpProj.project(camera);
          const inFront = tmpProj.z > -1 && tmpProj.z < 1;
          const sx = (tmpProj.x * 0.5 + 0.5) * cw;
          const sy = (-tmpProj.y * 0.5 + 0.5) * ch;
          const inside = inFront && sx > 28 && sx < cw - 28 && sy > 24 && sy < ch - 24;
          el.style.opacity = inside ? '1' : '0';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        });
      }

      renderer.render(scene, camera);
      scheduleNext();
    };

    setIsReady(true);
    animId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      if (frameTimer !== null) window.clearTimeout(frameTimer);
      resizeObs.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      albedoTex.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Populate/update 3D Event Markers, Heatmap Plumes, and Animated 3D Routes whenever filters change
  useEffect(() => {
    const markerGroup = markerGroupRef.current;
    const routeGroup = routeGroupRef.current;
    const heatGroup = heatGroupRef.current;
    const selRing = selectionRingRef.current;
    if (!markerGroup || !routeGroup || !heatGroup || !isReady) return;

    const clearGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
        child.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry?.dispose();
            if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
            else o.material?.dispose();
          }
        });
      }
    };

    clearGroup(markerGroup);
    clearGroup(routeGroup);
    clearGroup(heatGroup);
    routeAnimatorsRef.current = [];
    const pickTargets: THREE.Object3D[] = [];

    // Shared materials (kept per batch so disposal is simple)
    const targetedMat = new THREE.MeshStandardMaterial({
      color: '#9A3412',
      roughness: 0.36,
      metalness: 0.14,
      emissive: '#5C1808',
      emissiveIntensity: 0.14,
    });
    const broadOuterMat = new THREE.MeshStandardMaterial({
      color: '#78350F',
      roughness: 0.42,
      metalness: 0.22,
    });
    const broadCoreMat = new THREE.MeshStandardMaterial({
      color: '#C28A52',
      roughness: 0.32,
      metalness: 0.35,
    });
    const contextualMat = new THREE.MeshStandardMaterial({
      color: '#1E3A8A',
      roughness: 0.28,
      metalness: 0.32,
      emissive: '#102154',
      emissiveIntensity: 0.16,
    });
    const brassCollarMat = new THREE.MeshStandardMaterial({
      color: '#D4B982',
      roughness: 0.28,
      metalness: 0.82,
    });

    const placed: { x: number; z: number; ev: HistoricalEvent }[] = [];
    let selectedWorld: { x: number; y: number; z: number; r: number; isCtx: boolean } | null = null;

    for (const ev of events) {
      const wp = projectToWorld(ev.lng, ev.lat);
      if (!wp) continue;
      let [wx, wz] = wp;

      // Gentle radial decluttering so stacked sites (e.g. Delhi/Mathura/Kashmir) remain individually clickable
      let collisions = 0;
      for (const prev of placed) {
        if (Math.hypot(prev.x - wx, prev.z - wz) < 0.22) collisions += 1;
      }
      if (collisions > 0) {
        const ang = collisions * 2.15;
        const off = 0.14 + collisions * 0.055;
        wx += Math.cos(ang) * off;
        wz += Math.sin(ang) * off;
      }
      placed.push({ x: wx, z: wz, ev });

      const wy = sampleWorldHeight(wx, wz);
      const pxRadius = getMarkerRadius(ev.casualty_range.high, ev.is_contextual);
      const scale = Math.max(0.085, Math.min(0.24, pxRadius * 0.0125));
      const isContextual = Boolean(ev.is_contextual);
      const isTargeted = ev.target_scope === 'Hindus specifically targeted';
      const displayScale = vizMode === 'heatmap' ? scale * 0.72 : scale;

      const unit = new THREE.Group();
      unit.position.set(wx, wy, wz);

      if (isContextual) {
        // Stepped museum plinth + faceted indigo octahedron diamond
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(displayScale * 0.78, displayScale * 0.96, 0.045, 16),
          brassCollarMat
        );
        base.position.y = 0.022;
        const diamond = new THREE.Mesh(
          new THREE.OctahedronGeometry(displayScale * 0.95, 0),
          contextualMat
        );
        diamond.position.y = 0.045 + displayScale * 1.15;
        diamond.scale.set(0.85, 1.25, 0.85);
        unit.add(base, diamond);
      } else if (isTargeted) {
        // Stepped terracotta beacon pedestal + sphere pin
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(displayScale * 0.66, displayScale * 0.95, 0.05, 18),
          brassCollarMat
        );
        base.position.y = 0.025;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(displayScale * 0.24, displayScale * 0.34, displayScale * 1.05, 12),
          targetedMat
        );
        stem.position.y = 0.05 + displayScale * 0.52;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(displayScale * 0.78, 18, 14),
          targetedMat
        );
        head.position.y = 0.05 + displayScale * 1.3;
        unit.add(base, stem, head);
      } else {
        // Grounded bronze-umber torus collar + domed core for broad population records
        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(displayScale * 0.85, displayScale * 0.22, 10, 24),
          broadOuterMat
        );
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.032;
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(displayScale * 0.52, 16, 12),
          broadCoreMat
        );
        core.position.y = 0.04 + displayScale * 0.34;
        unit.add(collar, core);
      }

      // Dedicated invisible proxy hit cylinder for snappy reliable picking
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(displayScale * 1.25, displayScale * 1.25, displayScale * 2.4 + 0.14, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = (displayScale * 2.4 + 0.14) / 2;
      hitMesh.userData = { kind: 'event', event: ev };
      unit.add(hitMesh);
      pickTargets.push(hitMesh);

      markerGroup.add(unit);

      if (selectedEventId === ev.id) {
        selectedWorld = { x: wx, y: wy + 0.035, z: wz, r: displayScale, isCtx: isContextual };
      }

      // Optional translucent heatmap discs layered snugly above terrain
      if (vizMode === 'heatmap' && !isContextual) {
        const heatR = displayScale * 4.4;
        const discGeo = new THREE.CircleGeometry(heatR, 28);
        discGeo.rotateX(-Math.PI / 2);
        const discMat = new THREE.MeshBasicMaterial({
          color: isTargeted ? '#9A3412' : '#92400E',
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        });
        const disc = new THREE.Mesh(discGeo, discMat);
        disc.position.set(wx, wy + 0.025, wz);
        heatGroup.add(disc);
      }
    }

    // Update selection ring
    if (selRing) {
      if (selectedWorld) {
        selRing.visible = true;
        selRing.position.set(selectedWorld.x, selectedWorld.y, selectedWorld.z);
        const ringScale = (selectedWorld.r * 1.45) / 0.18;
        selRing.scale.set(ringScale, ringScale, ringScale);
        (selRing.material as THREE.MeshBasicMaterial).color.set(
          selectedWorld.isCtx ? '#1E3A8A' : '#7C2D12'
        );
      } else {
        selRing.visible = false;
      }
    }

    // Build Elevated Parabolic 3D Campaign & Exodus Arcs + Animated Beacons
    const campaignTubeMat = new THREE.MeshStandardMaterial({
      color: '#9A3412',
      roughness: 0.45,
      metalness: 0.18,
      emissive: '#6C2208',
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.88,
    });
    const exodusTubeMat = new THREE.MeshStandardMaterial({
      color: '#1E3A8A',
      roughness: 0.45,
      metalness: 0.2,
      emissive: '#112257',
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.88,
    });
    const campaignBeaconMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });
    const exodusBeaconMat = new THREE.MeshBasicMaterial({ color: '#BFDBFE' });

    activeRoutes.forEach((route, rIdx) => {
      const pts3D: THREE.Vector3[] = [];
      for (let i = 0; i < route.waypoints.length; i++) {
        const wp = projectToWorld(route.waypoints[i][0], route.waypoints[i][1]);
        if (!wp) continue;
        const groundY = sampleWorldHeight(wp[0], wp[1]);
        const frac = route.waypoints.length > 1 ? i / (route.waypoints.length - 1) : 0.5;
        // Graceful arch lifting highest over mid-corridor (clears mountain ridges naturally)
        const lift = 0.22 + Math.sin(frac * Math.PI) * 0.72;
        pts3D.push(new THREE.Vector3(wp[0], groundY + lift, wp[1]));
      }
      if (pts3D.length < 2) return;

      const curve = new THREE.CatmullRomCurve3(pts3D, false, 'catmullrom', 0.45);
      const isCampaign = route.category === 'campaign';
      const tubeGeo = new THREE.TubeGeometry(curve, 52, isCampaign ? 0.026 : 0.022, 8, false);
      const tubeMesh = new THREE.Mesh(tubeGeo, isCampaign ? campaignTubeMat : exodusTubeMat);
      tubeMesh.userData = { kind: 'route', route };
      routeGroup.add(tubeMesh);
      pickTargets.push(tubeMesh);

      // Origin & terminal endpoint pins
      const startPin = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 10, 8),
        isCampaign ? campaignTubeMat : exodusTubeMat
      );
      startPin.position.copy(pts3D[0]);
      routeGroup.add(startPin);

      const endTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.21, 10),
        isCampaign ? campaignTubeMat : exodusTubeMat
      );
      const endTan = curve.getTangentAt(1).normalize();
      endTip.position.copy(pts3D[pts3D.length - 1]);
      endTip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTan);
      routeGroup.add(endTip);

      // Animated traveling directional chevron beacon
      const beacon = new THREE.Mesh(
        new THREE.ConeGeometry(0.058, 0.16, 8),
        isCampaign ? campaignBeaconMat : exodusBeaconMat
      );
      routeGroup.add(beacon);
      routeAnimatorsRef.current.push({
        curve,
        beacon,
        speed: isCampaign ? 0.16 : 0.13,
        phase: (rIdx * 0.27) % 1,
      });
    });

    pickTargetsRef.current = pickTargets;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, activeRoutes, vizMode, selectedEventId, isReady]);

  const triggerPreset = (preset: CameraPreset) => {
    setActivePreset(preset.id);
    targetCamRef.current = {
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
    };
  };

  // Smoothly glide 3D camera directly to active Story Flyover stop
  useEffect(() => {
    if (!flyoverFocus || !isReady) return;
    const wp = projectToWorld(flyoverFocus.lng, flyoverFocus.lat);
    if (!wp) return;
    const groundY = sampleWorldHeight(wp[0], wp[1]);
    const dist = Math.max(4.4, Math.min(11.5, flyoverFocus.dist));
    setActivePreset('');
    targetCamRef.current = {
      target: new THREE.Vector3(wp[0], groundY + 0.14, wp[1]),
      pos: new THREE.Vector3(wp[0] + dist * 0.18, groundY + dist * 0.68, wp[1] + dist * 0.72),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyoverFocus?.seq, flyoverFocus?.lng, flyoverFocus?.lat, flyoverFocus?.dist, isReady]);

  if (webglError) {
    return (
      <div className="w-full h-[460px] sm:h-[550px] lg:h-[590px] bg-[#E2E7EE] flex items-center justify-center p-6 text-center">
        <div className="max-w-sm bg-white border border-[#DDD7CB] p-5 rounded-sm space-y-2">
          <p className="font-serif text-lg font-semibold text-[#1C1917]">3D Relief View Unavailable</p>
          <p className="text-xs text-[#57534E] leading-relaxed">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="historical-map-3d"
      className="relative w-full h-[460px] sm:h-[550px] lg:h-[590px] bg-[#DCE4EE] overflow-hidden select-none"
    >
      {/* Isolated WebGL canvas host */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Projected semantic HTML geographical labels (moved directly by rAF transform, zero React churn) */}
      {showLabels && showAncientGeography && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
          {labels3D.map((lbl) => (
            <div
              key={lbl.label}
              ref={(node) => {
                if (node) labelNodesRef.current.set(lbl.label, node);
                else labelNodesRef.current.delete(lbl.label);
              }}
              data-wx={lbl.wx}
              data-wz={lbl.wz}
              data-wy={
                lbl.style === 'sea'
                  ? 0.08
                  : lbl.style === 'mountain'
                    ? sampleWorldHeight(lbl.wx, lbl.wz) + 0.16
                    : sampleWorldHeight(lbl.wx, lbl.wz) + 0.12
              }
              style={{ opacity: 0, left: 0, top: 0 }}
              className={`absolute will-change-transform whitespace-nowrap transition-opacity duration-150 ${
                lbl.style === 'sea'
                  ? 'text-[10px] font-serif italic tracking-[0.22em] text-[#475569]'
                  : lbl.style === 'mountain'
                    ? 'text-[9px] font-sans font-semibold tracking-[0.2em] text-[#5C4E3C]'
                    : 'text-[9.5px] font-serif font-semibold tracking-[0.14em] text-[#3B3026]'
              }`}
            >
              <span
                style={{
                  textShadow:
                    '0 1px 0 rgba(250,247,240,0.92), 0 -1px 0 rgba(250,247,240,0.92), 1px 0 0 rgba(250,247,240,0.92), -1px 0 0 rgba(250,247,240,0.92)',
                }}
              >
                {lbl.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Top-Right Compact Camera Preset Strip (solid parchment backing — zero backdrop-filter over WebGL) */}
      <div className="absolute top-3 right-3 z-10 flex flex-wrap items-center justify-end gap-1 max-w-[calc(100%-24px)]">
        <div
          role="group"
          aria-label="3D camera viewpoints"
          className="inline-flex items-center gap-0.5 p-0.5 bg-[#FAF8F4] border border-[#C9C1B1] rounded-xs shadow-xs"
        >
          {CAMERA_PRESETS.map((p) => {
            const presetLabel =
              p.id === 'overview'
                ? t.presetOverview
                : p.id === 'nw'
                  ? t.presetNw
                  : p.id === 'gangetic'
                    ? t.presetGangetic
                    : p.id === 'deccan'
                      ? t.presetDeccan
                      : t.presetBengal;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => triggerPreset(p)}
                className={`px-2 py-1 text-[10.5px] font-medium rounded-xs transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === p.id
                    ? 'bg-[#1C1917] text-[#F8F6F1]'
                    : 'text-[#44403C] hover:bg-[#EFECE4]'
                }`}
              >
                {presetLabel}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          aria-pressed={showLabels}
          title="Toggle 3D region labels"
          className={`inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-medium border rounded-xs shadow-xs transition-colors whitespace-nowrap shrink-0 ${
            showLabels
              ? 'bg-[#FAF8F4] border-[#C9C1B1] text-[#1C1917]'
              : 'bg-[#FAF8F4] border-[#DDD7CB] text-[#78716C]'
          }`}
        >
          <Tag className="w-3 h-3" aria-hidden="true" />
          {t.labels3d}
        </button>

        <button
          type="button"
          onClick={() => triggerPreset(CAMERA_PRESETS[0])}
          aria-label="Reset 3D camera"
          className="p-1.5 bg-[#FAF8F4] border border-[#C9C1B1] rounded-xs text-[#1C1917] hover:bg-[#EFECE4] shadow-xs transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Subtle bottom-right navigation hint */}
      <div className="pointer-events-none absolute bottom-2.5 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF8F4]/95 border border-[#D4CCC0] rounded-xs text-[10px] font-mono text-[#57534E]">
        <Compass className="w-3 h-3 text-[#7C2D12]" aria-hidden="true" />
        {t.hint3d}
      </div>

      {/* Floating Hover Readout (Solid surface, no backdrop-filter over WebGL) */}
      {(hoveredEvent || hoveredRoute) && (
        <div
          role="status"
          className="pointer-events-none absolute top-3 left-3 z-20 max-w-xs bg-[#FAF8F4] border border-[#C9C1B1] p-3 shadow-md rounded-xs"
        >
          {hoveredEvent ? (
            <>
              <div className="text-[10.5px] font-mono text-[#78716C] flex items-center gap-1.5 flex-wrap">
                <span>{hoveredEvent.date_display}</span>
                <span aria-hidden="true">·</span>
                <span>{getRegionLabel(hoveredEvent.region, lang)}</span>
              </div>
              <p className="font-serif text-[15px] font-semibold text-[#1C1917] mt-0.5 leading-snug">
                {lang === 'hi' ? hoveredEvent.title_hi : hoveredEvent.title}
              </p>
              <div className="mt-1.5 pt-1.5 border-t border-[#E5DFD3] text-[11px] text-[#57534E] space-y-0.5">
                <div>
                  <span className="text-[#78716C]">{t.scopeLabelShort} </span>
                  <span className="font-medium text-[#1C1917]">{hoveredEvent.target_scope}</span>
                </div>
                <div>
                  <span className="text-[#78716C]">{t.scaleLabelShort} </span>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {formatCasualtyRange(
                      hoveredEvent.casualty_range.low,
                      hoveredEvent.casualty_range.high
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-[#78716C]">{t.confidenceLabelShort} </span>
                  <span>{CONFIDENCE_LABELS[hoveredEvent.confidence][lang]}</span>
                </div>
              </div>
            </>
          ) : (
            hoveredRoute && (
              <>
                <div className="text-[10.5px] font-mono text-[#78716C] flex items-center gap-1.5 flex-wrap">
                  <span
                    className={
                      hoveredRoute.category === 'campaign'
                        ? 'text-[#9A3412] font-semibold'
                        : 'text-[#1E3A8A] font-semibold'
                    }
                  >
                    {hoveredRoute.category === 'campaign'
                      ? 'Campaign Corridor'
                      : 'Exodus / Displacement Flow'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {hoveredRoute.start_year}–{hoveredRoute.end_year} CE
                  </span>
                </div>
                <p className="font-serif text-[15px] font-semibold text-[#1C1917] mt-0.5 leading-snug">
                  {lang === 'hi' ? hoveredRoute.name_hi : hoveredRoute.name}
                </p>
                <p className="text-[11px] text-[#44403C] mt-1 leading-relaxed">
                  {hoveredRoute.summary}
                </p>
              </>
            )
          )}
        </div>
      )}
    </div>
  );
}
