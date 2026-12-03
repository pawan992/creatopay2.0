import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function createSoftGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(220, 200, 255, 0.7)');
  grad.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export default function CosmicCanvas3D({
  variant = 'hero', // 'hero' | 'ambient'
  className = '',
}) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      // Graceful fallback to CSS radial glow if WebGL is disabled
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 540;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.z = variant === 'hero' ? 7.2 : 8.5;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Glowing Starfield / Studio Pigment Dust
    const isHero = variant === 'hero';
    const particleCount = isHero ? 520 : 280;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const palette = [
      new THREE.Color('#8B5CF6'),
      new THREE.Color('#C084FC'),
      new THREE.Color('#EC4899'),
      new THREE.Color('#F5C451'),
      new THREE.Color('#6366F1'),
    ];

    for (let i = 0; i < particleCount; i += 1) {
      const spreadX = isHero ? 16 : 20;
      const spreadY = isHero ? 9 : 12;
      const spreadZ = 10;

      positions[i * 3] = (Math.random() - 0.5) * spreadX;
      positions[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ - 1.5;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const dotTexture = createSoftGlowTexture();
    const particleMat = new THREE.PointsMaterial({
      size: isHero ? 0.16 : 0.12,
      map: dotTexture,
      vertexColors: true,
      transparent: true,
      opacity: isHero ? 0.85 : 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    rootGroup.add(particles);

    // 2. Subtle Floating 3D Geometric Sculptures (Hero Variant)
    let crystalMesh = null;
    let ringMesh = null;
    const geometriesToDispose = [particleGeo];
    const materialsToDispose = [particleMat];

    if (isHero) {
      const crystalGeo = new THREE.IcosahedronGeometry(1.75, 1);
      const crystalMat = new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
        wireframe: true,
        transparent: true,
        opacity: 0.16,
      });
      crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
      crystalMesh.position.set(2.8, 0.2, -1.6);
      rootGroup.add(crystalMesh);
      geometriesToDispose.push(crystalGeo);
      materialsToDispose.push(crystalMat);

      const ringGeo = new THREE.TorusGeometry(2.55, 0.018, 12, 80);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf5c451,
        transparent: true,
        opacity: 0.22,
      });
      ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.set(2.8, 0.2, -1.8);
      ringMesh.rotation.x = Math.PI * 0.36;
      ringMesh.rotation.y = Math.PI * 0.18;
      rootGroup.add(ringMesh);
      geometriesToDispose.push(ringGeo);
      materialsToDispose.push(ringMat);
    }

    // Smooth pointer parallax
    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };

    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetPointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetPointer.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const handleResize = () => {
      if (!container) return;
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || 540;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    let animFrameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animFrameId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      const elapsed = clock.getElapsedTime();

      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.04;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.04;

      particles.rotation.y = elapsed * 0.035 + currentPointer.x * 0.14;
      particles.rotation.x = Math.sin(elapsed * 0.12) * 0.06 + currentPointer.y * 0.08;

      if (crystalMesh) {
        crystalMesh.rotation.x = elapsed * 0.14 + currentPointer.y * 0.2;
        crystalMesh.rotation.y = elapsed * 0.22 + currentPointer.x * 0.25;
        crystalMesh.position.y = 0.2 + Math.sin(elapsed * 0.8) * 0.18;
      }

      if (ringMesh) {
        ringMesh.rotation.z = -elapsed * 0.16;
        ringMesh.rotation.y = Math.PI * 0.18 + currentPointer.x * 0.18;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(animFrameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);

      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      dotTexture.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    />
  );
}