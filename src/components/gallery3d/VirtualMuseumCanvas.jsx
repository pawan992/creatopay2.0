import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getThumbnailUrl } from '../../utils/cloudinaryOptimize';

function createMarbleFloorTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0B0914';
  ctx.fillRect(0, 0, size, size);

  // Subtle tile grid lines
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.14)';
  ctx.lineWidth = 2;
  const step = 128;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Soft marble veining
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1.5;
  for (let v = 0; v < 18; v += 1) {
    ctx.beginPath();
    const startX = Math.random() * size;
    const startY = Math.random() * size;
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(
      startX + 60,
      startY - 30,
      startX + 110,
      startY + 50,
      startX + 180,
      startY + 10
    );
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createWallSpotlightGlowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.25,
    size * 0.04,
    size * 0.5,
    size * 0.45,
    size * 0.52
  );
  grad.addColorStop(0, 'rgba(255, 244, 214, 0.42)');
  grad.addColorStop(0.45, 'rgba(167, 139, 250, 0.15)');
  grad.addColorStop(1, 'rgba(139, 92, 246, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPlaceholderArtTexture(title = 'Artwork') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, '#1B1535');
  grad.addColorStop(1, '#0F0B1E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 344);

  ctx.fillStyle = '#F5C451';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.slice(0, 26), 256, 198);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function VirtualMuseumCanvas({
  artworks = [],
  focusedIndex = 0,
  autoTour = false,
  onSelectArtwork,
}) {
  const mountRef = useRef(null);
  const targetFocusRef = useRef(focusedIndex);
  const autoTourRef = useRef(autoTour);
  const onSelectRef = useRef(onSelectArtwork);
  const glideTriggerRef = useRef(0);

  useEffect(() => {
    onSelectRef.current = onSelectArtwork;
  }, [onSelectArtwork]);

  useEffect(() => {
    autoTourRef.current = autoTour;
  }, [autoTour]);

  useEffect(() => {
    targetFocusRef.current = focusedIndex;
    glideTriggerRef.current += 1;
  }, [focusedIndex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined' || artworks.length === 0) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 600;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07060D');
    scene.fog = new THREE.Fog('#07060D', 14, 52);

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 100);
    camera.rotation.order = 'YXZ';

    // Track disposable GPU resources
    const geometries = [];
    const materials = [];
    const textures = [];

    const trackGeo = (g) => {
      geometries.push(g);
      return g;
    };
    const trackMat = (m) => {
      materials.push(m);
      return m;
    };
    const trackTex = (t) => {
      textures.push(t);
      return t;
    };

    // Museum corridor dimensions
    const wallHalfWidth = 5.4;
    const wallHeight = 5.2;
    const pairCount = Math.ceil(artworks.length / 2);
    const spacingZ = 5.8;
    const corridorStartZ = 4.5;
    const corridorEndZ = -(pairCount * spacingZ + 3.5);
    const corridorLength = corridorStartZ - corridorEndZ;
    const corridorCenterZ = (corridorStartZ + corridorEndZ) / 2;

    // 1. Lighting
    const hemiLight = new THREE.HemisphereLight(0xd8c8ff, 0x161224, 1.15);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 0.85);
    dirLight.position.set(2, 8, 5);
    scene.add(dirLight);

    // 2. Floor & Ceiling
    const floorTex = trackTex(createMarbleFloorTexture());
    floorTex.repeat.set(4, Math.max(6, Math.round(corridorLength / 3)));

    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.28,
        metalness: 0.35,
      })
    );
    const floorMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(wallHalfWidth * 2, corridorLength)),
      floorMat
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, corridorCenterZ);
    scene.add(floorMesh);

    const ceilingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#0B0915',
        roughness: 0.9,
      })
    );
    const ceilingMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(wallHalfWidth * 2, corridorLength)),
      ceilingMat
    );
    ceilingMesh.rotation.x = Math.PI / 2;
    ceilingMesh.position.set(0, wallHeight, corridorCenterZ);
    scene.add(ceilingMesh);

    // 3. Left, Right, Back & Entry Walls
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#131022',
        roughness: 0.82,
        metalness: 0.08,
      })
    );

    const sideWallGeo = trackGeo(new THREE.PlaneGeometry(corridorLength, wallHeight));

    const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-wallHalfWidth, wallHeight / 2, corridorCenterZ);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(wallHalfWidth, wallHeight / 2, corridorCenterZ);
    scene.add(rightWall);

    const endWallGeo = trackGeo(new THREE.PlaneGeometry(wallHalfWidth * 2, wallHeight));

    const backWall = new THREE.Mesh(endWallGeo, wallMat);
    backWall.position.set(0, wallHeight / 2, corridorEndZ);
    scene.add(backWall);

    const frontWall = new THREE.Mesh(endWallGeo, wallMat);
    frontWall.rotation.y = Math.PI;
    frontWall.position.set(0, wallHeight / 2, corridorStartZ);
    scene.add(frontWall);

    // 4. Neon Violet Baseboard Trim & Glowing Ceiling Light Strips
    const neonVioletMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0x8b5cf6 })
    );
    const neonGoldMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf5c451 })
    );

    const trimGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.08, corridorLength));
    [-wallHalfWidth + 0.04, wallHalfWidth - 0.04].forEach((xPos) => {
      const baseTrim = new THREE.Mesh(trimGeo, neonVioletMat);
      baseTrim.position.set(xPos, 0.05, corridorCenterZ);
      scene.add(baseTrim);
    });

    const ceilingStripGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.04, corridorLength - 2));
    [-2.4, 2.4].forEach((xPos) => {
      const strip = new THREE.Mesh(ceilingStripGeo, neonVioletMat);
      strip.position.set(xPos, wallHeight - 0.04, corridorCenterZ);
      scene.add(strip);
    });

    // Center museum seating bench accents every 12 units
    const benchMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#19162B',
        roughness: 0.45,
        metalness: 0.25,
      })
    );
    const benchGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.45, 2.8));
    for (let bz = -4.5; bz > corridorEndZ + 4; bz -= 11.6) {
      const bench = new THREE.Mesh(benchGeo, benchMat);
      bench.position.set(0, 0.225, bz);
      scene.add(bench);

      const benchGlow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.14, 0.03, 2.84)),
        neonGoldMat
      );
      benchGlow.position.set(0, 0.46, bz);
      scene.add(benchGlow);
    }

    // 5. Mount Artworks on Left & Right Walls
    const spotGlowTex = trackTex(createWallSpotlightGlowTexture());
    const spotGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: spotGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const spotGlowGeo = trackGeo(new THREE.PlaneGeometry(4.4, 4.1));

    const goldFrameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#D4A53B',
        roughness: 0.34,
        metalness: 0.72,
      })
    );
    const matBoardMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#F3EFE6',
        roughness: 0.9,
      })
    );

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');

    const clickableMeshes = [];
    const artworkStops = [];

    artworks.forEach((art, index) => {
      const isLeft = index % 2 === 0;
      const pairIdx = Math.floor(index / 2);
      const posZ = -(3.2 + pairIdx * spacingZ);
      const posX = isLeft ? -wallHalfWidth + 0.14 : wallHalfWidth - 0.14;
      const rotY = isLeft ? Math.PI / 2 : -Math.PI / 2;

      // Record ideal camera viewing spot for this artwork
      artworkStops.push({
        camPos: new THREE.Vector3(isLeft ? -1.45 : 1.45, 2.05, posZ),
        yaw: isLeft ? Math.PI / 2 : -Math.PI / 2,
        pitch: 0.03,
      });

      const artGroup = new THREE.Group();
      artGroup.position.set(posX, 2.25, posZ);
      artGroup.rotation.y = rotY;
      scene.add(artGroup);

      // Soft wall spotlight glow behind frame
      const glowPlane = new THREE.Mesh(spotGlowGeo, spotGlowMat);
      glowPlane.position.set(0, 0.2, -0.09);
      artGroup.add(glowPlane);

      // Default 4:3 dimensions; auto-adjusted on texture load
      const frameMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1, 1, 0.12)), goldFrameMat);
      frameMesh.scale.set(2.75, 2.15, 1);
      artGroup.add(frameMesh);

      const matMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1, 1, 0.135)), matBoardMat);
      matMesh.scale.set(2.55, 1.95, 1);
      artGroup.add(matMesh);

      const placeholderTex = trackTex(createPlaceholderArtTexture(art.title));
      const canvasMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: placeholderTex,
        })
      );
      const canvasMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1, 1)), canvasMat);
      canvasMesh.scale.set(2.3, 1.72, 1);
      canvasMesh.position.z = 0.075;
      canvasMesh.userData = { artworkIndex: index };
      artGroup.add(canvasMesh);
      clickableMeshes.push(canvasMesh);

      // Load real Cloudinary optimized artwork
      if (art.imageUrl) {
        const src = getThumbnailUrl(art.imageUrl, 900);
        textureLoader.load(
          src,
          (loadedTex) => {
            loadedTex.colorSpace = THREE.SRGBColorSpace;
            loadedTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
            trackTex(loadedTex);

            canvasMat.map = loadedTex;
            canvasMat.needsUpdate = true;

            const img = loadedTex.image;
            if (img && img.width && img.height) {
              const aspect = img.width / img.height;
              const maxW = 2.85;
              const maxH = 2.15;
              let drawW = maxW;
              let drawH = drawW / aspect;
              if (drawH > maxH) {
                drawH = maxH;
                drawW = drawH * aspect;
              }
              canvasMesh.scale.set(drawW, drawH, 1);
              matMesh.scale.set(drawW + 0.22, drawH + 0.22, 1);
              frameMesh.scale.set(drawW + 0.38, drawH + 0.38, 1);
            }
          },
          undefined,
          () => {
            // Keep clean placeholder texture if network fails
          }
        );
      }
    });

    // 6. Floating Ambient Stardust Particles in Corridor
    const dustCount = 180;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      dustPositions[i * 3] = (Math.random() - 0.5) * (wallHalfWidth * 1.6);
      dustPositions[i * 3 + 1] = 0.6 + Math.random() * (wallHeight - 1.2);
      dustPositions[i * 3 + 2] = corridorEndZ + Math.random() * corridorLength;
    }
    const dustGeo = trackGeo(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = trackMat(
      new THREE.PointsMaterial({
        color: 0xc084fc,
        size: 0.045,
        transparent: true,
        opacity: 0.55,
      })
    );
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // 7. Camera State & Smooth Navigation
    const initialStop = artworkStops[targetFocusRef.current] || {
      camPos: new THREE.Vector3(0, 2.05, 1.5),
      yaw: 0,
      pitch: 0,
    };
    camera.position.copy(initialStop.camPos);

    let yaw = initialStop.yaw;
    let pitch = initialStop.pitch;
    let isGliding = true;
    let lastHandledTrigger = glideTriggerRef.current;

    const keys = { w: false, a: false, s: false, d: false };
    let isPointerDown = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointer = { x: 0, y: 0 };
    let pointerMovedDistance = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const clampCameraPosition = () => {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -3.5, 3.5);
      camera.position.z = THREE.MathUtils.clamp(
        camera.position.z,
        corridorEndZ + 1.8,
        corridorStartZ - 1.4
      );
      camera.position.y = 2.05;
    };

    const onPointerDown = (e) => {
      isPointerDown = true;
      pointerMovedDistance = 0;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastPointer = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e) => {
      if (!isPointerDown) return;
      const dx = e.clientX - lastPointer.x;
      const dy = e.clientY - lastPointer.y;
      lastPointer = { x: e.clientX, y: e.clientY };
      pointerMovedDistance += Math.hypot(dx, dy);

      if (pointerMovedDistance > 4) {
        isGliding = false;
      }

      yaw += dx * 0.0042;
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.0032, -0.45, 0.45);
    };

    const onPointerUp = (e) => {
      if (!isPointerDown) return;
      isPointerDown = false;

      // Treat short taps/clicks as artwork selection
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 7) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const hitIndex = hits[0].object.userData?.artworkIndex;
          if (typeof hitIndex === 'number') {
            targetFocusRef.current = hitIndex;
            isGliding = true;
            if (onSelectRef.current) onSelectRef.current(hitIndex);
          }
        }
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      isGliding = false;
      const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      camera.position.addScaledVector(forward, -e.deltaY * 0.005);
      clampCameraPosition();
    };

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') {
        keys.w = true;
        isGliding = false;
      } else if (k === 's' || k === 'arrowdown') {
        keys.s = true;
        isGliding = false;
      } else if (k === 'a' || k === 'arrowleft') {
        keys.a = true;
        isGliding = false;
      } else if (k === 'd' || k === 'arrowright') {
        keys.d = true;
        isGliding = false;
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') keys.w = false;
      else if (k === 's' || k === 'arrowdown') keys.s = false;
      else if (k === 'a' || k === 'arrowleft') keys.a = false;
      else if (k === 'd' || k === 'arrowright') keys.d = false;
    };

    const onResize = () => {
      if (!container) return;
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || 600;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };

    const domEl = renderer.domElement;
    domEl.style.touchAction = 'none';
    domEl.style.cursor = 'grab';

    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let autoTourTimer = 0;
    let animFrameId = 0;

    // Shortest angle interpolation helper
    const lerpAngle = (current, target, alpha) => {
      let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      return current + diff * alpha;
    };

    const animate = () => {
      animFrameId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      const dt = Math.min(clock.getDelta(), 0.05);

      // Respond immediately to external Prev/Next focus change
      if (glideTriggerRef.current !== lastHandledTrigger) {
        lastHandledTrigger = glideTriggerRef.current;
        isGliding = true;
        autoTourTimer = 0;
      }

      // Auto-Tour advances every 4.5s
      if (autoTourRef.current && artworkStops.length > 1) {
        autoTourTimer += dt;
        if (autoTourTimer >= 4.5) {
          autoTourTimer = 0;
          const nextIdx = (targetFocusRef.current + 1) % artworkStops.length;
          targetFocusRef.current = nextIdx;
          isGliding = true;
          if (onSelectRef.current) onSelectRef.current(nextIdx);
        }
      } else {
        autoTourTimer = 0;
      }

      if (isGliding && artworkStops[targetFocusRef.current]) {
        const stop = artworkStops[targetFocusRef.current];
        const alpha = 1 - Math.exp(-3.4 * dt);
        camera.position.lerp(stop.camPos, alpha);
        yaw = lerpAngle(yaw, stop.yaw, alpha);
        pitch = THREE.MathUtils.lerp(pitch, stop.pitch, alpha);
      } else {
        const moveSpeed = 5.2 * dt;
        const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

        if (keys.w) camera.position.addScaledVector(forward, moveSpeed);
        if (keys.s) camera.position.addScaledVector(forward, -moveSpeed);
        if (keys.d) camera.position.addScaledVector(right, moveSpeed);
        if (keys.a) camera.position.addScaledVector(right, -moveSpeed);
        clampCameraPosition();
      }

      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      dustPoints.rotation.y += dt * 0.012;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(animFrameId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();

      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [artworks]);

  return <div ref={mountRef} className="h-full w-full select-none" />;
}