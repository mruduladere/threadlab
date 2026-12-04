import * as THREE from 'three';
import {
  DesignElement,
  FabricMaterial,
  PrintFinish,
  GarmentType,
  PatternRegionId,
  PatternPieceConfig,
} from '../types';
import { PATTERN_PIECES_BY_GARMENT, PX_PER_CM } from '../constants/presets';

export class GarmentTextureCompositor {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public texture: THREE.CanvasTexture;
  public size: number = 2048;
  private imageCache: Map<string, HTMLImageElement> = new Map();

  constructor(size: number = 2048) {
    this.size = size;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    // CRITICAL: flipY = false ensures canvas Y=0 maps directly to UV V=0,
    // eliminating double vertical inversion bugs on GLTF meshes.
    this.texture.flipY = false;
  }

  public async loadImage(url: string): Promise<HTMLImageElement> {
    if (this.imageCache.has(url)) {
      return this.imageCache.get(url)!;
    }
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.imageCache.set(url, img);
        resolve(img);
      };
      img.onerror = (err) => {
        console.warn('Failed to load image:', url, err);
        reject(err);
      };
      img.src = url;
    });
  }

  private drawFabricWeave(color: string, fabric: FabricMaterial, finish: PrintFinish) {
    const { ctx, size } = this;

    // 1. Fill base solid garment color
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);

    // 2. Add realistic subtle micro-weave noise to simulate authentic knit fabric
    const step = fabric === 'heavyweight' ? 3 : fabric === 'fleece' ? 4 : 2;
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = 'rgba(0,0,0,0.05)';

    for (let i = 0; i < size; i += step * 2) {
      ctx.fillRect(i, 0, 1, size);
      ctx.fillRect(0, i, size, 1);
    }

    if (fabric === 'heavyweight' || fabric === 'fleece') {
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      for (let i = -size; i < size * 2; i += step * 4) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.strokeStyle = 'rgba(0,0,0,0.03)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Draw element on specified piece's calibrated UV mapping
  private async drawElementOnUV(
    el: DesignElement,
    piece: PatternPieceConfig
  ) {
    const { ctx, size } = this;
    const { centerU, centerV, spanU, spanV, flipX, flipY, rotation: rotOffset } = piece.uvMapping;

    // Physical scale ratio: canvas pixels per physical centimetre
    const pxPerCmX = (spanU * size) / piece.widthCm;
    const pxPerCmY = (spanV * size) / piece.heightCm;
    const uniformScale = Math.min(pxPerCmX, pxPerCmY);

    // Coordinate mapping: el.x and el.y are offsets in cm from piece center
    const dirX = flipX ? -1 : 1;
    const dirY = flipY ? -1 : 1;

    const elCanvasX = (centerU + dirX * (el.x / piece.widthCm) * spanU) * size;
    const elCanvasY = (centerV + dirY * (el.y / piece.heightCm) * spanV) * size;

    ctx.save();
    // Clip strictly to this pattern piece's UV island AND its exact 2D polygon boundary (piece.svgPath)
    // so any part of a graphic outside the polygon is invisible and never bleeds onto other pieces.
    const clipX = (centerU - spanU / 2) * size;
    const clipY = (centerV - spanV / 2) * size;
    const clipW = spanU * size;
    const clipH = spanV * size;
    ctx.beginPath();
    ctx.rect(clipX, clipY, clipW, clipH);
    ctx.clip();

    if (piece.svgPath && typeof Path2D !== 'undefined') {
      ctx.save();
      ctx.translate(centerU * size, centerV * size);
      ctx.scale(pxPerCmX / PX_PER_CM, pxPerCmY / PX_PER_CM);
      const poly = new Path2D(piece.svgPath);
      ctx.clip(poly);
      ctx.restore();
    }

    ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity));

    ctx.translate(elCanvasX, elCanvasY);
    const totalRotation = el.rotation + (rotOffset || 0);
    ctx.rotate((totalRotation * Math.PI) / 180);

    const renderW = el.width * el.scale * uniformScale;
    const renderH = el.height * el.scale * uniformScale;

    if (el.type === 'image' && el.dataUrl) {
      try {
        const img = await this.loadImage(el.dataUrl);
        ctx.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
      } catch (err) {
        console.warn('Failed to draw image element on UV:', err);
      }
    } else if (el.type === 'text' && el.text) {
      const fontPx = (el.fontSize || 28) * el.scale * (uniformScale / PX_PER_CM);
      ctx.font = `${el.fontWeight || 'bold'} ${Math.max(12, fontPx)}px ${el.fontFamily || 'Space Grotesk'}, sans-serif`;
      ctx.fillStyle = el.color || '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.text, 0, 0);
    }

    ctx.restore();
  }

  // Composite entire texture atlas across the selected garment's pattern pieces
  public async composite(
    garmentType: GarmentType,
    garmentColor: string,
    fabric: FabricMaterial,
    printFinish: PrintFinish,
    elements: DesignElement[]
  ): Promise<THREE.CanvasTexture> {
    const { ctx } = this;

    // 1. Draw base fabric background & weave
    this.drawFabricWeave(garmentColor, fabric, printFinish);

    const garmentPieces = PATTERN_PIECES_BY_GARMENT[garmentType] || PATTERN_PIECES_BY_GARMENT['oversized-tee'];

    // 2. Group elements by region and sort by zIndex
    const elementsByRegion = new Map<PatternRegionId, DesignElement[]>();

    for (const el of elements) {
      if (!elementsByRegion.has(el.regionId)) {
        elementsByRegion.set(el.regionId, []);
      }
      elementsByRegion.get(el.regionId)!.push(el);
    }

    for (const [, list] of elementsByRegion.entries()) {
      list.sort((a, b) => a.zIndex - b.zIndex);
    }

    // 3. Render elements on each pattern piece's calibrated UV island
    for (const piece of garmentPieces) {
      const regionElements = elementsByRegion.get(piece.id);
      if (!regionElements || regionElements.length === 0) continue;

      for (const el of regionElements) {
        await this.drawElementOnUV(el, piece);
      }
    }

    // Mark Three.js texture as dirty to upload to GPU
    this.texture.needsUpdate = true;
    return this.texture;
  }

  /**
   * Export individual pattern piece artwork at authentic 300 DPI for direct garment printing.
   * Calculates required pixel dimensions: Pixels = (cm / 2.54) * 300 DPI
   */
  public async exportPieceArtwork(
    piece: PatternPieceConfig,
    elements: DesignElement[],
    dpi: number = 300
  ): Promise<string> {
    const pieceElements = elements
      .filter((el) => el.regionId === piece.id)
      .sort((a, b) => a.zIndex - b.zIndex);

    // Calculate true 300 DPI pixel dimensions
    const widthPx = Math.round((piece.widthCm / 2.54) * dpi);
    const heightPx = Math.round((piece.heightCm / 2.54) * dpi);

    const offscreen = document.createElement('canvas');
    offscreen.width = widthPx;
    offscreen.height = heightPx;
    const offCtx = offscreen.getContext('2d')!;

    // Transparent background for true print artwork
    offCtx.clearRect(0, 0, widthPx, heightPx);

    const pxPerCm = widthPx / piece.widthCm;

    for (const el of pieceElements) {
      const elCenterX = widthPx / 2 + el.x * pxPerCm;
      const elCenterY = heightPx / 2 + el.y * pxPerCm;
      const renderW = el.width * el.scale * pxPerCm;
      const renderH = el.height * el.scale * pxPerCm;

      offCtx.save();
      offCtx.globalAlpha = el.opacity;
      offCtx.translate(elCenterX, elCenterY);
      offCtx.rotate((el.rotation * Math.PI) / 180);

      if (el.type === 'image' && el.dataUrl) {
        try {
          const img = await this.loadImage(el.dataUrl);
          offCtx.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
        } catch (err) {
          console.warn('Error rendering image to export piece canvas:', err);
        }
      } else if (el.type === 'text' && el.text) {
        const fontPx = (el.fontSize || 28) * el.scale * (pxPerCm / PX_PER_CM);
        offCtx.font = `${el.fontWeight || 'bold'} ${Math.round(fontPx)}px ${el.fontFamily || 'Space Grotesk'}, sans-serif`;
        offCtx.fillStyle = el.color || '#FFFFFF';
        offCtx.textAlign = 'center';
        offCtx.textBaseline = 'middle';
        offCtx.fillText(el.text, 0, 0);
      }

      offCtx.restore();
    }

    return offscreen.toDataURL('image/png');
  }

  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  public getTextureAtlasDataUrl(): string {
    return this.canvas.toDataURL('image/png', 0.95);
  }

  public dispose() {
    this.texture.dispose();
    this.imageCache.clear();
  }
}
