import React, { Suspense, useMemo, Component, ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF, Center, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GarmentType } from '../../types';

const MODEL_PATHS: Record<GarmentType, string> = {
  'oversized-tee': '/models/oversized_tshirt.glb',
  'classic-tee': '/models/classic_tshirt.glb',
  'heavy-hoodie': '/models/heavy_hoodie.glb',
  'sweatshirt': '/models/sweatshirt.glb',
};

class ModelErrorBoundary extends Component<
  { children: ReactNode; onError?: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onError?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: Error) {
    console.error('3D Catalog preview load error:', err);
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

interface ModelMeshProps {
  garmentId: GarmentType;
  color: string;
}

const GarmentModelMesh: React.FC<ModelMeshProps> = ({ garmentId, color }) => {
  const path = MODEL_PATHS[garmentId] || MODEL_PATHS['oversized-tee'];
  const { scene } = useGLTF(path, false, true, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const orig = mesh.material as THREE.MeshStandardMaterial;
          const mat = orig.clone();
          mat.color = new THREE.Color(color);
          mat.roughness = orig.roughness !== undefined ? Math.max(0.55, orig.roughness) : 0.78;
          mat.metalness = orig.metalness !== undefined ? Math.min(0.1, orig.metalness) : 0.04;
          mat.side = THREE.DoubleSide;
          if (mat.normalMap) mat.normalMap.anisotropy = 8;
          if (mat.map) mat.map.anisotropy = 8;
          if (mat.roughnessMap) mat.roughnessMap.anisotropy = 8;
          mat.needsUpdate = true;
          mesh.material = mat;
        }
      }
    });
    return clone;
  }, [scene, color]);

  // Normalize bounding box to consistent height (~1.48 units)
  // Apply distinct silhouette proportions so Oversized Boxy Tee and Classic Regular Tee are visibly different
  const scaleVec = useMemo<[number, number, number]>(() => {
    const box = new THREE.Box3().setFromObject(clonedScene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const base = 1.48 / maxDim;
    if (garmentId === 'oversized-tee') {
      return [base * 1.18, base * 0.96, base * 1.12];
    }
    if (garmentId === 'classic-tee') {
      return [base * 0.88, base * 1.0, base * 0.9];
    }
    return [base, base, base];
  }, [clonedScene, garmentId]);

  return (
    <Center>
      <primitive object={clonedScene} scale={scaleVec} rotation={[0, 0, 0]} />
    </Center>
  );
};

interface Props {
  garmentId: GarmentType;
  color?: string;
  bgColor?: string;
}

export const GarmentCard3DPreview: React.FC<Props> = ({
  garmentId,
  color = '#FFFFFF',
  bgColor = '#0B0D12',
}) => {
  const [loadFailed, setLoadFailed] = React.useState(false);

  return (
    <div className="w-full h-full relative" style={{ backgroundColor: bgColor }}>
      {loadFailed ? (
        <div className="w-full h-full flex flex-col items-center justify-center text-center px-4">
          <span className="text-xs font-mono font-bold text-red-400">
            3D MODEL UNAVAILABLE
          </span>
          <span className="text-[10px] font-mono text-[#9CA3AF] mt-1">
            Failed to load {MODEL_PATHS[garmentId]}
          </span>
        </div>
      ) : (
        <Canvas
          camera={{ position: [0, 0.08, 2.45], fov: 35 }}
          dpr={[1, 2]}
          gl={{
            antialias: true,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
        >
          <color attach="background" args={[bgColor]} />
          <ambientLight intensity={0.85} />
          <directionalLight position={[2.5, 4, 3]} intensity={1.4} color="#FFFFFF" />
          <directionalLight position={[-3, 1.5, 2]} intensity={0.7} color="#FFFFFF" />
          <directionalLight position={[0, 3, -3]} intensity={0.8} color="#C4B5FD" />

          <ModelErrorBoundary onError={() => setLoadFailed(true)}>
            <Suspense fallback={null}>
              <GarmentModelMesh garmentId={garmentId} color={color} />
            </Suspense>
          </ModelErrorBoundary>

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate
            autoRotateSpeed={1.1}
            minPolarAngle={Math.PI / 2.4}
            maxPolarAngle={Math.PI / 1.85}
          />
        </Canvas>
      )}
    </div>
  );
};
