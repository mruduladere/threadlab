import {
  GarmentType,
  GarmentConfig,
  FabricPreset,
  LightingPreset,
  PatternPieceConfig,
  ProjectState,
} from '../types';

export const PX_PER_CM = 5.0; // Calibrated scale: 1 centimetre = 5.0 SVG canvas pixels

export const GARMENTS: GarmentConfig[] = [
  {
    id: 'oversized-tee',
    name: 'Oversized Boxy Tee',
    subtitle: 'Drop-shoulder silhouette, wide boxy body & heavy ribbed collar',
    badge: '3D GLB',
    gsm: '280 GSM',
    fit: 'Boxy Oversized',
    category: 'tee',
    modelUrl: '/models/oversized_tshirt.glb',
    modelAvailable: true,
    notes: 'Genuine 3D mesh with drop-shoulders and collar ribbing',
    pieces: ['front', 'back', 'left-sleeve', 'right-sleeve', 'collar'],
  },
  {
    id: 'classic-tee',
    name: 'Classic Regular Tee',
    subtitle: 'Standard tailored fit with clean crewneck neckline',
    badge: '3D GLB',
    gsm: '200 GSM',
    fit: 'Regular / Classic',
    category: 'tee',
    modelUrl: '/models/classic_tshirt.glb',
    modelAvailable: true,
    notes: 'Genuine 3D tailored fit model with natural sleeves',
    pieces: ['front', 'back', 'left-sleeve', 'right-sleeve', 'collar'],
  },
  {
    id: 'heavy-hoodie',
    name: 'Heavyweight Street Hoodie',
    subtitle: 'Anatomical hood, kangaroo pouch pocket & ribbed cuffs',
    badge: '3D GLB',
    gsm: '450 GSM',
    fit: 'Heavyweight Boxy',
    category: 'fleece',
    modelUrl: '/models/heavy_hoodie.glb',
    modelAvailable: true,
    notes: 'Genuine 3D hoodie with real hood volume, pocket & natural folds',
    pieces: ['front', 'pocket', 'back', 'left-sleeve', 'right-sleeve', 'hood', 'waistband'],
  },
  {
    id: 'sweatshirt',
    name: 'Crewneck Sweatshirt',
    subtitle: 'Long sleeves with ribbed cuffs, collar & bottom waistband',
    badge: '3D GLB',
    gsm: '380 GSM',
    fit: 'Relaxed Athletic',
    category: 'fleece',
    modelUrl: '/models/sweatshirt.glb',
    modelAvailable: true,
    notes: 'Genuine 3D crewneck pullover with rib-knit trims',
    pieces: ['front', 'back', 'left-sleeve', 'right-sleeve', 'collar', 'waistband'],
  },
];

// Helper to generate realistic garment pattern paths based on dimensions in cm
function generateTorsoPath(wCm: number, hCm: number, neckDropCm: number, isOversized = false): string {
  const w = (wCm * PX_PER_CM) / 2;
  const h = (hCm * PX_PER_CM) / 2;
  const neckDrop = neckDropCm * PX_PER_CM;
  const neckWidth = (wCm * 0.38 * PX_PER_CM) / 2;
  const shoulderDrop = (isOversized ? 6.5 : 5.0) * PX_PER_CM;
  const armholeDepth = (isOversized ? 26 : 22) * PX_PER_CM;

  return `
    M ${-neckWidth} ${-h}
    Q 0 ${-h + neckDrop} ${neckWidth} ${-h}
    L ${w} ${-h + shoulderDrop}
    Q ${w - 18} ${-h + shoulderDrop + armholeDepth * 0.6} ${w - 12} ${-h + armholeDepth}
    L ${w * 0.96} ${h}
    L ${-w * 0.96} ${h}
    L ${-(w - 12)} ${-h + armholeDepth}
    Q ${-(w - 18)} ${-h + shoulderDrop + armholeDepth * 0.6} ${-w} ${-h + shoulderDrop}
    Z
  `.replace(/\s+/g, ' ').trim();
}

function generateSleevePath(wCm: number, hCm: number, isLong = false): string {
  const w = (wCm * PX_PER_CM) / 2;
  const h = (hCm * PX_PER_CM) / 2;
  const capH = (isLong ? 14 : 10) * PX_PER_CM;
  const cuffW = isLong ? w * 0.65 : w * 0.85;

  return `
    M ${-w} ${-h + capH}
    Q 0 ${-h - capH * 0.3} ${w} ${-h + capH}
    L ${cuffW} ${h}
    L ${-cuffW} ${h}
    Z
  `.replace(/\s+/g, ' ').trim();
}

function generatePocketPath(wCm: number, hCm: number): string {
  const w = (wCm * PX_PER_CM) / 2;
  const h = (hCm * PX_PER_CM) / 2;
  const topW = w * 0.65;
  const angleH = h * 0.45;

  return `
    M ${-topW} ${-h}
    L ${topW} ${-h}
    L ${w} ${-h + angleH}
    L ${w * 0.95} ${h}
    L ${-w * 0.95} ${h}
    L ${-w} ${-h + angleH}
    Z
  `.replace(/\s+/g, ' ').trim();
}

function generateHoodPath(wCm: number, hCm: number): string {
  const w = (wCm * PX_PER_CM) / 2;
  const h = (hCm * PX_PER_CM) / 2;
  return `
    M ${-w * 0.8} ${h}
    L ${w * 0.8} ${h}
    Q ${w} ${h * 0.3} ${w * 0.9} ${-h * 0.4}
    Q ${w * 0.7} ${-h} 0 ${-h}
    Q ${-w * 0.9} ${-h * 0.7} ${-w} 0
    L ${-w * 0.8} ${h}
    Z
  `.replace(/\s+/g, ' ').trim();
}

export const PATTERN_PIECES_BY_GARMENT: Record<GarmentType, PatternPieceConfig[]> = {
  // 1. OVERSIZED T-SHIRT (Drop Shoulder Boxy Cut)
  'oversized-tee': [
    {
      id: 'collar',
      garmentId: 'oversized-tee',
      name: 'Collar Rib',
      shortCode: 'COLLAR',
      description: 'Heavy 3.5 cm ribbed neckband strip',
      widthCm: 48,
      heightCm: 4,
      canvasX: 620,
      canvasY: 70,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.15, uMax: 0.38, vMin: 0.10, vMax: 0.18 },
      uvMapping: {
        centerU: 0.260,
        centerV: 0.136,
        spanU: 0.250,
        spanV: 0.060,
      },
      svgPath: `M -120 -10 L 120 -10 L 120 10 L -120 10 Z`,
    },
    {
      id: 'front',
      garmentId: 'oversized-tee',
      name: 'Front Body',
      shortCode: 'FRONT',
      description: 'Relaxed drop-shoulder chest & torso panel',
      widthCm: 64,
      heightCm: 76,
      canvasX: 420,
      canvasY: 340,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.06, uMax: 0.48, vMin: 0.09, vMax: 0.98 },
      uvMapping: {
        centerU: 0.260,
        centerV: 0.380,
        spanU: 0.380,
        spanV: 0.520,
      },
      svgPath: generateTorsoPath(64, 76, 12, true),
    },
    {
      id: 'back',
      garmentId: 'oversized-tee',
      name: 'Back Body',
      shortCode: 'BACK',
      description: 'Oversized back panel with higher crewneck collar',
      widthCm: 64,
      heightCm: 78,
      canvasX: 820,
      canvasY: 340,
      cameraAngle: 'back',
      uvBounds: { uMin: 0.53, uMax: 0.96, vMin: 0.05, vMax: 0.94 },
      uvMapping: {
        centerU: 0.746,
        centerV: 0.380,
        spanU: 0.380,
        spanV: 0.520,
      },
      svgPath: generateTorsoPath(64, 78, 4.5, true),
    },
    {
      id: 'left-sleeve',
      garmentId: 'oversized-tee',
      name: 'Left Sleeve',
      shortCode: 'L-SLEEVE',
      description: 'Wide dropped bicep with elbow cuff hem',
      widthCm: 44,
      heightCm: 28,
      canvasX: 130,
      canvasY: 260,
      cameraAngle: 'left',
      uvBounds: { uMin: 0.08, uMax: 0.30, vMin: 0.72, vMax: 0.96 },
      uvMapping: {
        centerU: 0.140,
        centerV: 0.880,
        spanU: 0.220,
        spanV: 0.180,
      },
      svgPath: generateSleevePath(44, 28, false),
    },
    {
      id: 'right-sleeve',
      garmentId: 'oversized-tee',
      name: 'Right Sleeve',
      shortCode: 'R-SLEEVE',
      description: 'Wide dropped bicep with elbow cuff hem',
      widthCm: 44,
      heightCm: 28,
      canvasX: 1110,
      canvasY: 260,
      cameraAngle: 'right',
      uvBounds: { uMin: 0.44, uMax: 0.68, vMin: 0.06, vMax: 0.94 },
      uvMapping: {
        centerU: 0.510,
        centerV: 0.880,
        spanU: 0.220,
        spanV: 0.180,
      },
      svgPath: generateSleevePath(44, 28, false),
    },
  ],

  // 2. CLASSIC REGULAR T-SHIRT (Tailored Fit)
  'classic-tee': [
    {
      id: 'collar',
      garmentId: 'classic-tee',
      name: 'Collar Rib',
      shortCode: 'COLLAR',
      description: 'Standard 3 cm crewneck rib trim',
      widthCm: 46,
      heightCm: 3,
      canvasX: 610,
      canvasY: 70,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.18, uMax: 0.40, vMin: 0.08, vMax: 0.16 },
      uvMapping: {
        centerU: 0.290,
        centerV: 0.100,
        spanU: 0.240,
        spanV: 0.050,
      },
      svgPath: `M -115 -8 L 115 -8 L 115 8 L -115 8 Z`,
    },
    {
      id: 'front',
      garmentId: 'classic-tee',
      name: 'Front Body',
      shortCode: 'FRONT',
      description: 'Regular tailored chest & torso panel',
      widthCm: 54,
      heightCm: 72,
      canvasX: 420,
      canvasY: 340,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.08, uMax: 0.48, vMin: 0.10, vMax: 0.90 },
      uvMapping: {
        centerU: 0.290,
        centerV: 0.270,
        spanU: 0.340,
        spanV: 0.460,
      },
      svgPath: generateTorsoPath(54, 72, 10, false),
    },
    {
      id: 'back',
      garmentId: 'classic-tee',
      name: 'Back Body',
      shortCode: 'BACK',
      description: 'Regular tailored back panel',
      widthCm: 54,
      heightCm: 74,
      canvasX: 800,
      canvasY: 340,
      cameraAngle: 'back',
      uvBounds: { uMin: 0.54, uMax: 0.94, vMin: 0.10, vMax: 0.90 },
      uvMapping: {
        centerU: 0.742,
        centerV: 0.290,
        spanU: 0.340,
        spanV: 0.460,
      },
      svgPath: generateTorsoPath(54, 74, 3.5, false),
    },
    {
      id: 'left-sleeve',
      garmentId: 'classic-tee',
      name: 'Left Sleeve',
      shortCode: 'L-SLEEVE',
      description: 'Standard short sleeve curve',
      widthCm: 38,
      heightCm: 24,
      canvasX: 140,
      canvasY: 260,
      cameraAngle: 'left',
      uvBounds: { uMin: 0.08, uMax: 0.28, vMin: 0.72, vMax: 0.96 },
      uvMapping: {
        centerU: 0.140,
        centerV: 0.880,
        spanU: 0.220,
        spanV: 0.180,
      },
      svgPath: generateSleevePath(38, 24, false),
    },
    {
      id: 'right-sleeve',
      garmentId: 'classic-tee',
      name: 'Right Sleeve',
      shortCode: 'R-SLEEVE',
      description: 'Standard short sleeve curve',
      widthCm: 38,
      heightCm: 24,
      canvasX: 1080,
      canvasY: 260,
      cameraAngle: 'right',
      uvBounds: { uMin: 0.44, uMax: 0.66, vMin: 0.06, vMax: 0.94 },
      uvMapping: {
        centerU: 0.510,
        centerV: 0.880,
        spanU: 0.220,
        spanV: 0.180,
      },
      svgPath: generateSleevePath(38, 24, false),
    },
  ],

  // 3. HEAVYWEIGHT HOODIE (Hood, Kangaroo Pocket, Long Sleeves, Waistband)
  'heavy-hoodie': [
    {
      id: 'hood',
      garmentId: 'heavy-hoodie',
      name: 'Hood Panel',
      shortCode: 'HOOD',
      description: 'Anatomical double-layer hood outer panel',
      widthCm: 38,
      heightCm: 44,
      canvasX: 590,
      canvasY: 90,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.40, uMax: 0.60, vMin: 0.36, vMax: 0.56 },
      uvMapping: {
        centerU: 0.490,
        centerV: 0.480,
        spanU: 0.200,
        spanV: 0.240,
      },
      svgPath: generateHoodPath(38, 44),
    },
    {
      id: 'front',
      garmentId: 'heavy-hoodie',
      name: 'Front Body',
      shortCode: 'FRONT',
      description: 'Heavy fleece chest and torso panel',
      widthCm: 64,
      heightCm: 72,
      canvasX: 390,
      canvasY: 340,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.54, uMax: 0.78, vMin: 0.45, vMax: 0.70 },
      uvMapping: {
        centerU: 0.663,
        centerV: 0.574,
        spanU: 0.260,
        spanV: 0.260,
      },
      svgPath: generateTorsoPath(64, 72, 8, true),
    },
    {
      id: 'pocket',
      garmentId: 'heavy-hoodie',
      name: 'Kangaroo Pocket',
      shortCode: 'POCKET',
      description: 'Front kangaroo pouch pocket with angled hand entries',
      widthCm: 44,
      heightCm: 26,
      canvasX: 390,
      canvasY: 420,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.55, uMax: 0.77, vMin: 0.25, vMax: 0.40 },
      uvMapping: {
        centerU: 0.660,
        centerV: 0.326,
        spanU: 0.220,
        spanV: 0.140,
      },
      svgPath: generatePocketPath(44, 26),
    },
    {
      id: 'back',
      garmentId: 'heavy-hoodie',
      name: 'Back Body',
      shortCode: 'BACK',
      description: 'Full heavyweight back torso panel',
      widthCm: 64,
      heightCm: 74,
      canvasX: 790,
      canvasY: 340,
      cameraAngle: 'back',
      uvBounds: { uMin: 0.54, uMax: 0.78, vMin: 0.52, vMax: 0.78 },
      uvMapping: {
        centerU: 0.658,
        centerV: 0.650,
        spanU: 0.260,
        spanV: 0.260,
      },
      svgPath: generateTorsoPath(64, 74, 4, true),
    },
    {
      id: 'left-sleeve',
      garmentId: 'heavy-hoodie',
      name: 'Left Sleeve',
      shortCode: 'L-SLEEVE',
      description: 'Full length sleeve with ribbed cuff',
      widthCm: 46,
      heightCm: 64,
      canvasX: 120,
      canvasY: 340,
      cameraAngle: 'left',
      uvBounds: { uMin: 0.45, uMax: 0.65, vMin: 0.24, vMax: 0.46 },
      uvMapping: {
        centerU: 0.552,
        centerV: 0.346,
        spanU: 0.200,
        spanV: 0.220,
      },
      svgPath: generateSleevePath(46, 64, true),
    },
    {
      id: 'right-sleeve',
      garmentId: 'heavy-hoodie',
      name: 'Right Sleeve',
      shortCode: 'R-SLEEVE',
      description: 'Full length sleeve with ribbed cuff',
      widthCm: 46,
      heightCm: 64,
      canvasX: 1060,
      canvasY: 340,
      cameraAngle: 'right',
      uvBounds: { uMin: 0.45, uMax: 0.65, vMin: 0.22, vMax: 0.44 },
      uvMapping: {
        centerU: 0.556,
        centerV: 0.330,
        spanU: 0.200,
        spanV: 0.220,
      },
      svgPath: generateSleevePath(46, 64, true),
    },
    {
      id: 'waistband',
      garmentId: 'heavy-hoodie',
      name: 'Rib Waistband',
      shortCode: 'WAIST',
      description: 'Bottom 2x2 rib elasticated waistband strip',
      widthCm: 56,
      heightCm: 8,
      canvasX: 590,
      canvasY: 570,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.53, uMax: 0.77, vMin: 0.36, vMax: 0.45 },
      uvMapping: {
        centerU: 0.650,
        centerV: 0.408,
        spanU: 0.240,
        spanV: 0.080,
      },
      svgPath: `M -140 -20 L 140 -20 L 140 20 L -140 20 Z`,
    },
  ],

  // 4. CREWNECK SWEATSHIRT (Raglan Sleeves, Rib Collar, Rib Waistband)
  'sweatshirt': [
    {
      id: 'collar',
      garmentId: 'sweatshirt',
      name: 'Collar Rib',
      shortCode: 'COLLAR',
      description: 'Heavy ribbed crewneck band',
      widthCm: 46,
      heightCm: 3.5,
      canvasX: 590,
      canvasY: 70,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.18, uMax: 0.42, vMin: 0.09, vMax: 0.16 },
      uvMapping: {
        centerU: 0.300,
        centerV: 0.120,
        spanU: 0.240,
        spanV: 0.050,
      },
      svgPath: `M -115 -9 L 115 -9 L 115 9 L -115 9 Z`,
    },
    {
      id: 'front',
      garmentId: 'sweatshirt',
      name: 'Front Body',
      shortCode: 'FRONT',
      description: 'Relaxed athletic chest and torso panel',
      widthCm: 60,
      heightCm: 70,
      canvasX: 400,
      canvasY: 340,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.10, uMax: 0.50, vMin: 0.15, vMax: 0.85 },
      uvMapping: {
        centerU: 0.300,
        centerV: 0.350,
        spanU: 0.340,
        spanV: 0.460,
      },
      svgPath: generateTorsoPath(60, 70, 9, false),
    },
    {
      id: 'back',
      garmentId: 'sweatshirt',
      name: 'Back Body',
      shortCode: 'BACK',
      description: 'Relaxed athletic back panel',
      widthCm: 60,
      heightCm: 72,
      canvasX: 790,
      canvasY: 340,
      cameraAngle: 'back',
      uvBounds: { uMin: 0.55, uMax: 0.95, vMin: 0.15, vMax: 0.85 },
      uvMapping: {
        centerU: 0.750,
        centerV: 0.350,
        spanU: 0.340,
        spanV: 0.460,
      },
      svgPath: generateTorsoPath(60, 72, 4, false),
    },
    {
      id: 'left-sleeve',
      garmentId: 'sweatshirt',
      name: 'Left Sleeve',
      shortCode: 'L-SLEEVE',
      description: 'Long athletic sleeve with ribbed cuff',
      widthCm: 44,
      heightCm: 64,
      canvasX: 130,
      canvasY: 340,
      cameraAngle: 'left',
      uvBounds: { uMin: 0.05, uMax: 0.28, vMin: 0.65, vMax: 0.95 },
      uvMapping: {
        centerU: 0.150,
        centerV: 0.800,
        spanU: 0.220,
        spanV: 0.240,
      },
      svgPath: generateSleevePath(44, 64, true),
    },
    {
      id: 'right-sleeve',
      garmentId: 'sweatshirt',
      name: 'Right Sleeve',
      shortCode: 'R-SLEEVE',
      description: 'Long athletic sleeve with ribbed cuff',
      widthCm: 44,
      heightCm: 64,
      canvasX: 1060,
      canvasY: 340,
      cameraAngle: 'right',
      uvBounds: { uMin: 0.42, uMax: 0.65, vMin: 0.65, vMax: 0.95 },
      uvMapping: {
        centerU: 0.520,
        centerV: 0.800,
        spanU: 0.220,
        spanV: 0.240,
      },
      svgPath: generateSleevePath(44, 64, true),
    },
    {
      id: 'waistband',
      garmentId: 'sweatshirt',
      name: 'Rib Waistband',
      shortCode: 'WAIST',
      description: 'Bottom athletic rib-knit waistband',
      widthCm: 54,
      heightCm: 7,
      canvasX: 590,
      canvasY: 570,
      cameraAngle: 'front',
      uvBounds: { uMin: 0.35, uMax: 0.65, vMin: 0.90, vMax: 0.98 },
      uvMapping: {
        centerU: 0.500,
        centerV: 0.950,
        spanU: 0.300,
        spanV: 0.060,
      },
      svgPath: `M -135 -18 L 135 -18 L 135 18 L -135 18 Z`,
    },
  ],
};

export const FABRICS: FabricPreset[] = [
  {
    id: 'cotton-jersey',
    name: 'Combed Cotton Jersey',
    description: 'Smooth, breathable 100% ring-spun cotton with fine yarn knit',
    weight: '200-240 GSM',
    roughness: 0.72,
    metalness: 0.02,
    weaveDetail: 'Fine 30s single jersey',
  },
  {
    id: 'heavyweight',
    name: 'Heavyweight Raw Cotton',
    description: 'Thick, structural dry-hand feel with substantial drape & durability',
    weight: '280-320 GSM',
    roughness: 0.88,
    metalness: 0.01,
    weaveDetail: 'Dense 16s open-end yarn',
  },
  {
    id: 'fleece',
    name: 'Brushed French Terry Fleece',
    description: 'Ultra-plush fleece interior with clean, pill-resistant face',
    weight: '400-480 GSM',
    roughness: 0.82,
    metalness: 0.01,
    weaveDetail: '3-end diagonal loop terry',
  },
  {
    id: 'poly-blend',
    name: 'Tech Poly-Cotton Blend',
    description: 'Durable streetwear blend with soft luster and shape retention',
    weight: '260-300 GSM',
    roughness: 0.58,
    metalness: 0.06,
    weaveDetail: 'Interlock knit weave',
  },
];

export const PRINT_FINISHES = [
  {
    id: 'standard',
    name: 'Standard Screenprint',
    description: 'Classic plastisol ink deposit with soft sheen and sharp lines',
    roughnessOffset: 0.0,
  },
  {
    id: 'matte-dtg',
    name: 'Matte DTG Ink',
    description: 'Water-based digital inks absorbed directly into fiber matrix',
    roughnessOffset: 0.15,
  },
  {
    id: 'rubberized',
    name: 'High-Density Puff / Rubber',
    description: 'Raised tactile print with dimensional thickness and satin luster',
    roughnessOffset: -0.22,
  },
];

export const LIGHTING_PRESETS: LightingPreset[] = [
  {
    id: 'clean-studio',
    name: 'Clean Studio',
    description: 'Neutral 5500K daylight balanced balanced high-key key/fill rig',
    ambientIntensity: 0.85,
    mainLightIntensity: 1.5,
    rimLightIntensity: 0.8,
    colorTemp: '#FFFFFF',
  },
  {
    id: 'dramatic-street',
    name: 'Dramatic Street',
    description: 'High-contrast edge lighting with deep streetwear shadows',
    ambientIntensity: 0.4,
    mainLightIntensity: 2.2,
    rimLightIntensity: 1.6,
    colorTemp: '#F4F4F5',
  },
  {
    id: 'soft-ambient',
    name: 'Soft Ambient Diffuse',
    description: 'Gentle overcast cloudbox with minimal shadows for artwork inspection',
    ambientIntensity: 1.2,
    mainLightIntensity: 0.8,
    rimLightIntensity: 0.4,
    colorTemp: '#FAFAFA',
  },
  {
    id: 'editorial-warm',
    name: 'Editorial Warm Sun',
    description: 'Golden hour directional warmth for lookbook presentation',
    ambientIntensity: 0.7,
    mainLightIntensity: 1.8,
    rimLightIntensity: 1.1,
    colorTemp: '#FFFBEB',
  },
];

export const COLOR_PALETTE = [
  { name: 'Vintage Black', hex: '#18181B' },
  { name: 'Washed Charcoal', hex: '#27272A' },
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Off-White Cream', hex: '#F4F4F5' },
  { name: 'Bone Oat', hex: '#E4E4E7' },
  { name: 'Military Olive', hex: '#3F4436' },
  { name: 'Navy Deep', hex: '#1E293B' },
  { name: 'Espresso Brown', hex: '#3E2723' },
  { name: 'Rust Terracotta', hex: '#9A3412' },
  { name: 'Cobalt Street', hex: '#1D4ED8' },
  { name: 'Forest Evergreen', hex: '#14532D' },
  { name: 'Signal Orange', hex: '#EA580C' },
];

export const DEFAULT_PROJECT: ProjectState = {
  id: 'threadlab-default',
  name: 'THREADLAB SIGNATURE TEE',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  garment: 'oversized-tee',
  garmentColor: '#18181B',
  fabric: 'heavyweight',
  printFinish: 'matte-dtg',
  activeRegion: 'front',
  elements: [
    {
      id: 'default-brand-mark',
      regionId: 'front',
      type: 'image',
      name: 'ThreadLab White',
      dataUrl: '/artwork/threadlab_white.svg',
      x: 0,
      y: -6,
      width: 26,
      height: 12,
      rotation: 0,
      scale: 1.0,
      opacity: 1.0,
      locked: false,
      zIndex: 1,
    },
    {
      id: 'default-brand-subtitle',
      regionId: 'front',
      type: 'text',
      name: 'Subtitle',
      text: 'HEAVYWEIGHT STUDIO MOCKUP',
      fontFamily: 'Space Grotesk',
      fontSize: 16,
      fontWeight: 'bold',
      color: '#A1A1AA',
      x: 0,
      y: 4,
      width: 32,
      height: 4,
      rotation: 0,
      scale: 1.0,
      opacity: 0.85,
      locked: false,
      zIndex: 2,
    },
  ],
  selectedElementId: 'default-brand-mark',
  lighting: 'clean-studio',
  roughness: 0.8,
  backgroundColor: '#E4E4E7',
  autoRotate: false,
  viewMode: 'split',
};
