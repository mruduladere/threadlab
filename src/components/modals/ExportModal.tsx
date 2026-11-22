import React, { useState } from 'react';
import { ViewportHandle } from '../viewport/ThreeGarmentViewer';
import { ProjectState, CameraPreset, PrintManifest, PatternPieceConfig } from '../../types';
import { PATTERN_PIECES_BY_GARMENT, GARMENTS } from '../../constants/presets';
import {
  X,
  Download,
  Check,
  Layers,
  Sparkles,
  Camera,
  Printer,
  FileText,
  FileCode,
  Info,
  Package,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  viewportRef: React.RefObject<ViewportHandle>;
  project: ProjectState;
}

export const ExportModal: React.FC<Props> = ({
  isOpen,
  onClose,
  viewportRef,
  project,
}) => {
  // Main Category: '3d-mockup' or 'print-artwork'
  const [activeCategory, setActiveCategory] = useState<'3d-mockup' | 'print-artwork'>('3d-mockup');

  // Category A: 3D Mockup states
  const [viewAngle, setViewAngle] = useState<CameraPreset | 'multi-angle'>('front');
  const [resolution, setResolution] = useState<{
    label: string;
    width: number;
    height: number;
  }>({
    label: '2K Quad HD (2048 × 2048)',
    width: 2048,
    height: 2048,
  });
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [transparent, setTransparent] = useState<boolean>(true);

  // Category B: 2D Print Artwork states
  const [printSubtype, setPrintSubtype] = useState<
    'piece-artwork' | 'pattern-layout' | 'uv-atlas' | 'manifest' | 'svg-vector'
  >('piece-artwork');
  const [selectedPieceId, setSelectedPieceId] = useState<string>(project.activeRegion);
  const [targetDpi, setTargetDpi] = useState<number>(300);

  // Shared export status
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  if (!isOpen) return null;

  const pieces = PATTERN_PIECES_BY_GARMENT[project.garment] || PATTERN_PIECES_BY_GARMENT['oversized-tee'];
  const activePiece = pieces.find((p) => p.id === selectedPieceId) || pieces[0];
  const garmentConfig = GARMENTS.find((g) => g.id === project.garment) || GARMENTS[0];

  // Calculate true 300 DPI resolution from physical centimetres
  // Pixels = (cm / 2.54) * DPI
  const calculatedPrintWidthPx = Math.round((activePiece.widthCm / 2.54) * targetDpi);
  const calculatedPrintHeightPx = Math.round((activePiece.heightCm / 2.54) * targetDpi);

  const resolutionPresets = [
    { label: 'Square Lookbook (1080 × 1080)', width: 1080, height: 1080 },
    { label: '2K Quad HD (2048 × 2048)', width: 2048, height: 2048 },
    { label: '4K Ultra HD (3840 × 3840)', width: 3840, height: 3840 },
    { label: 'Story / E-com Banner (1080 × 1920)', width: 1080, height: 1920 },
  ];

  const handleDownload3DMockup = async () => {
    if (!viewportRef.current) return;
    setIsExporting(true);
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

      if (viewAngle === 'multi-angle') {
        const angles: CameraPreset[] = ['front', 'back', 'left', 'right', 'three-quarter'];
        const results = await viewportRef.current.captureMultiAngle(angles, {
          width: resolution.width,
          height: resolution.height,
          transparent,
        });

        for (const res of results) {
          const filename = `${project.name.toLowerCase().replace(/\s+/g, '_')}_3d_${project.garment}_${res.angle}_${timestamp}.png`;
          const link = document.createElement('a');
          link.download = filename;
          link.href = res.dataUrl;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          await new Promise((r) => setTimeout(r, 200));
        }
      } else {
        const dataUrl = await viewportRef.current.captureMockup({
          width: resolution.width,
          height: resolution.height,
          transparent,
          format,
          cameraAngle: viewAngle,
        });

        const filename = `${project.name.toLowerCase().replace(/\s+/g, '_')}_3d_${project.garment}_${viewAngle}_${timestamp}.${format}`;
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      onClose();
    } catch (e) {
      console.error('Mockup export failed:', e);
      alert('Mockup export failed. Please check permissions.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadPrintArtwork = async () => {
    setIsExporting(true);
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const compositor = viewportRef.current?.getCompositor();

      if (printSubtype === 'piece-artwork') {
        if (!compositor) throw new Error('Compositor not available');
        const dataUrl = await compositor.exportPieceArtwork(activePiece, project.elements, targetDpi);
        const filename = `${project.name.toLowerCase().replace(/\s+/g, '_')}_PRINT_${activePiece.shortCode}_${targetDpi}DPI_${activePiece.widthCm}x${activePiece.heightCm}cm_${timestamp}.png`;

        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (printSubtype === 'uv-atlas') {
        const atlasUrl = viewportRef.current?.getTextureAtlasDataUrl() || '';
        const filename = `${project.name.toLowerCase().replace(/\s+/g, '_')}_UV_ATLAS_2048x2048_${timestamp}.png`;

        const link = document.createElement('a');
        link.download = filename;
        link.href = atlasUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (printSubtype === 'manifest') {
        const manifest: PrintManifest = {
          studio: 'THREADLAB 3D Studio',
          version: '2.0.0',
          exportedAt: new Date().toISOString(),
          project: {
            id: project.id,
            name: project.name,
            garment: project.garment,
            garmentName: garmentConfig.name,
            colorHex: project.garmentColor,
            fabric: project.fabric,
            printFinish: project.printFinish,
          },
          specifications: {
            dpi: targetDpi,
            units: 'centimetres (cm)',
            colorSpace: 'sRGB / Rec.709',
          },
          patternPieces: pieces.map((p) => ({
            pieceId: p.id,
            name: p.name,
            widthCm: p.widthCm,
            heightCm: p.heightCm,
            elements: project.elements
              .filter((el) => el.regionId === p.id)
              .map((el) => ({
                id: el.id,
                type: el.type,
                name: el.name,
                xCm: el.x,
                yCm: el.y,
                widthCm: el.width,
                heightCm: el.height,
                rotationDeg: el.rotation,
                scale: el.scale,
                opacity: el.opacity,
              })),
          })),
        };

        const blob = new Blob([JSON.stringify(manifest, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `${project.name.toLowerCase().replace(/\s+/g, '_')}_PRODUCTION_MANIFEST_${timestamp}.json`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else if (printSubtype === 'svg-vector') {
        // Build standalone SVG export
        const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${activePiece.widthCm * 10} ${activePiece.heightCm * 10}" width="${activePiece.widthCm}cm" height="${activePiece.heightCm}cm">
  <rect width="100%" height="100%" fill="none"/>
  <!-- Pattern Piece Dimensions: ${activePiece.widthCm}cm x ${activePiece.heightCm}cm -->
  <g transform="translate(${activePiece.widthCm * 5}, ${activePiece.heightCm * 5})">
    ${project.elements
      .filter((el) => el.regionId === activePiece.id && el.type === 'text')
      .map(
        (el) =>
          `<text x="${el.x * 10}" y="${el.y * 10}" fill="${el.color || '#000000'}" font-family="${el.fontFamily || 'sans-serif'}" font-size="${(el.fontSize || 28) * el.scale}" font-weight="${el.fontWeight || 'bold'}" text-anchor="middle" dominant-baseline="central" transform="rotate(${el.rotation}, ${el.x * 10}, ${el.y * 10})">${el.text || ''}</text>`
      )
      .join('\n    ')}
  </g>
</svg>`;
        const blob = new Blob([svgContent], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `${project.name.toLowerCase().replace(/\s+/g, '_')}_${activePiece.shortCode}_VECTOR_${timestamp}.svg`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      onClose();
    } catch (e) {
      console.error('Print artwork export failed:', e);
      alert('Print export failed. Please check project elements.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-float w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E4E4E7] flex items-center justify-between bg-[#FAFAFA]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-mono font-bold text-xs">
              EXP
            </div>
            <div>
              <h3 className="font-mono text-sm font-bold text-[#09090B] uppercase tracking-wider">
                THREADLAB Export Studio
              </h3>
              <p className="text-xs text-[#71717A]">
                High-resolution 3D mockups and authentic 300 DPI print-ready artwork.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#E4E4E7] text-[#71717A] hover:text-[#09090B] transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Primary Category Switcher */}
        <div className="flex border-b border-[#E4E4E7] bg-[#F4F4F6] p-1.5">
          <button
            onClick={() => setActiveCategory('3d-mockup')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
              activeCategory === '3d-mockup'
                ? 'bg-white text-black shadow-subtle border border-[#E4E4E7]'
                : 'text-[#71717A] hover:text-[#09090B]'
            }`}
          >
            <Camera size={14} />
            <span>CATEGORY A: 3D MOCKUP EXPORTS</span>
          </button>
          <button
            onClick={() => setActiveCategory('print-artwork')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
              activeCategory === 'print-artwork'
                ? 'bg-white text-black shadow-subtle border border-[#E4E4E7]'
                : 'text-[#71717A] hover:text-[#09090B]'
            }`}
          >
            <Printer size={14} />
            <span>CATEGORY B: 2D PRINT ARTWORK (SHOP)</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex flex-col gap-6">
          {/* ======================================================== */}
          {/* CATEGORY A: 3D GARMENT MOCKUPS */}
          {/* ======================================================== */}
          {activeCategory === '3d-mockup' && (
            <div className="flex flex-col gap-5">
              {/* Camera Angle Selector */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-mono font-bold text-[#71717A] uppercase tracking-wider">
                  View Angle Preset
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {(
                    [
                      { id: 'front', label: 'Front' },
                      { id: 'back', label: 'Back' },
                      { id: 'left', label: 'Left Side' },
                      { id: 'right', label: 'Right Side' },
                      { id: 'three-quarter', label: '3/4 Angle' },
                      { id: 'multi-angle', label: 'All 5 Views' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setViewAngle(opt.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-mono font-semibold border transition-all text-center ${
                        viewAngle === opt.id
                          ? 'border-black bg-black text-white shadow-subtle'
                          : 'border-[#E4E4E7] bg-white text-[#71717A] hover:border-[#D4D4D8] hover:text-[#09090B]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Resolution Preset */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-mono font-bold text-[#71717A] uppercase tracking-wider">
                  Mockup Resolution
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {resolutionPresets.map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => setResolution(preset)}
                      className={`p-3 rounded-xl border text-left flex flex-col gap-0.5 transition-all ${
                        resolution.label === preset.label
                          ? 'border-black bg-black text-white shadow-subtle'
                          : 'border-[#E4E4E7] bg-white text-[#09090B] hover:border-[#D4D4D8]'
                      }`}
                    >
                      <span className="text-xs font-mono font-bold">{preset.label}</span>
                      <span
                        className={`text-[10px] font-mono ${
                          resolution.label === preset.label ? 'text-[#D4D4D8]' : 'text-[#71717A]'
                        }`}
                      >
                        {preset.width} × {preset.height} px
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Background & Format Controls */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-mono font-bold text-[#71717A] uppercase tracking-wider">
                    Background Alpha
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setTransparent(true)}
                      className={`flex-1 py-2 px-3 rounded-xl border text-xs font-mono font-semibold transition-all ${
                        transparent
                          ? 'border-black bg-black text-white shadow-subtle'
                          : 'border-[#E4E4E7] bg-white text-[#71717A]'
                      }`}
                    >
                      Transparent (PNG)
                    </button>
                    <button
                      onClick={() => setTransparent(false)}
                      className={`flex-1 py-2 px-3 rounded-xl border text-xs font-mono font-semibold transition-all ${
                        !transparent
                          ? 'border-black bg-black text-white shadow-subtle'
                          : 'border-[#E4E4E7] bg-white text-[#71717A]'
                      }`}
                    >
                      Studio Floor
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-mono font-bold text-[#71717A] uppercase tracking-wider">
                    Output Format
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setFormat('png')}
                      className={`flex-1 py-2 px-3 rounded-xl border text-xs font-mono font-semibold transition-all ${
                        format === 'png'
                          ? 'border-black bg-black text-white shadow-subtle'
                          : 'border-[#E4E4E7] bg-white text-[#71717A]'
                      }`}
                    >
                      PNG Lossless
                    </button>
                    <button
                      onClick={() => {
                        setFormat('jpeg');
                        setTransparent(false);
                      }}
                      className={`flex-1 py-2 px-3 rounded-xl border text-xs font-mono font-semibold transition-all ${
                        format === 'jpeg'
                          ? 'border-black bg-black text-white shadow-subtle'
                          : 'border-[#E4E4E7] bg-white text-[#71717A]'
                      }`}
                    >
                      JPEG Studio
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* CATEGORY B: 2D PRINT ARTWORK (GARMENT SHOP) */}
          {/* ======================================================== */}
          {activeCategory === 'print-artwork' && (
            <div className="flex flex-col gap-5">
              {/* Print Subtype Tabs */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-mono font-bold text-[#71717A] uppercase tracking-wider">
                  Garment Shop Export Format
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => setPrintSubtype('piece-artwork')}
                    className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all ${
                      printSubtype === 'piece-artwork'
                        ? 'border-black bg-black text-white shadow-subtle'
                        : 'border-[#E4E4E7] bg-white text-[#09090B] hover:border-[#D4D4D8]'
                    }`}
                  >
                    <span className="text-xs font-mono font-bold">Piece Artwork</span>
                    <span
                      className={`text-[10px] font-mono ${
                        printSubtype === 'piece-artwork' ? 'text-[#D4D4D8]' : 'text-[#71717A]'
                      }`}
                    >
                      True 300 DPI PNG
                    </span>
                  </button>

                  <button
                    onClick={() => setPrintSubtype('uv-atlas')}
                    className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all ${
                      printSubtype === 'uv-atlas'
                        ? 'border-black bg-black text-white shadow-subtle'
                        : 'border-[#E4E4E7] bg-white text-[#09090B] hover:border-[#D4D4D8]'
                    }`}
                  >
                    <span className="text-xs font-mono font-bold">UV Texture Atlas</span>
                    <span
                      className={`text-[10px] font-mono ${
                        printSubtype === 'uv-atlas' ? 'text-[#D4D4D8]' : 'text-[#71717A]'
                      }`}
                    >
                      2048 × 2048 Atlas
                    </span>
                  </button>

                  <button
                    onClick={() => setPrintSubtype('manifest')}
                    className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all ${
                      printSubtype === 'manifest'
                        ? 'border-black bg-black text-white shadow-subtle'
                        : 'border-[#E4E4E7] bg-white text-[#09090B] hover:border-[#D4D4D8]'
                    }`}
                  >
                    <span className="text-xs font-mono font-bold">Tech Spec JSON</span>
                    <span
                      className={`text-[10px] font-mono ${
                        printSubtype === 'manifest' ? 'text-[#D4D4D8]' : 'text-[#71717A]'
                      }`}
                    >
                      Production Manifest
                    </span>
                  </button>

                  <button
                    onClick={() => setPrintSubtype('svg-vector')}
                    className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all ${
                      printSubtype === 'svg-vector'
                        ? 'border-black bg-black text-white shadow-subtle'
                        : 'border-[#E4E4E7] bg-white text-[#09090B] hover:border-[#D4D4D8]'
                    }`}
                  >
                    <span className="text-xs font-mono font-bold">SVG Vector Cut</span>
                    <span
                      className={`text-[10px] font-mono ${
                        printSubtype === 'svg-vector' ? 'text-[#D4D4D8]' : 'text-[#71717A]'
                      }`}
                    >
                      Plotter / Vector File
                    </span>
                  </button>
                </div>
              </div>

              {/* Piece Selection if exporting piece artwork or vector */}
              {(printSubtype === 'piece-artwork' || printSubtype === 'svg-vector') && (
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-mono font-bold text-[#71717A] uppercase tracking-wider">
                    Select Garment Pattern Piece
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {pieces.map((p) => {
                      const hasElements = project.elements.some((el) => el.regionId === p.id);

                      return (
                        <button
                          key={p.id}
                          onClick={() => setSelectedPieceId(p.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-semibold flex items-center gap-1.5 transition-all ${
                            selectedPieceId === p.id
                              ? 'border-black bg-black text-white shadow-subtle'
                              : 'border-[#E4E4E7] bg-white text-[#71717A] hover:text-[#09090B]'
                          }`}
                        >
                          <span>{p.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded ${
                              selectedPieceId === p.id ? 'bg-white/20 text-white' : 'bg-[#F4F4F6] text-[#71717A]'
                            }`}
                          >
                            {p.widthCm}×{p.heightCm} cm
                          </span>
                          {hasElements && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* DPI & Physical Math Calculation Card */}
              {printSubtype === 'piece-artwork' && (
                <div className="bg-[#F9F9FA] rounded-xl border border-[#E4E4E7] p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-[#09090B] uppercase">
                      Physical Scale & DPI Calculation
                    </span>
                    <div className="flex items-center gap-1">
                      {[150, 300, 600].map((dpi) => (
                        <button
                          key={dpi}
                          onClick={() => setTargetDpi(dpi)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold transition-all ${
                            targetDpi === dpi
                              ? 'bg-black text-white'
                              : 'bg-white border border-[#E4E4E7] text-[#71717A]'
                          }`}
                        >
                          {dpi} DPI
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                    <div className="flex flex-col gap-0.5 bg-white p-2.5 rounded-lg border border-[#E4E4E7]">
                      <span className="text-[10px] text-[#71717A]">PHYSICAL SIZE</span>
                      <span className="font-bold text-[#09090B]">
                        {activePiece.widthCm} cm × {activePiece.heightCm} cm
                      </span>
                    </div>

                    <div className="flex flex-col gap-0.5 bg-white p-2.5 rounded-lg border border-[#E4E4E7]">
                      <span className="text-[10px] text-[#71717A]">CALCULATED RESOLUTION</span>
                      <span className="font-bold text-emerald-700">
                        {calculatedPrintWidthPx} × {calculatedPrintHeightPx} px
                      </span>
                    </div>

                    <div className="flex flex-col gap-0.5 bg-white p-2.5 rounded-lg border border-[#E4E4E7] col-span-2 sm:col-span-1">
                      <span className="text-[10px] text-[#71717A]">PRINT ARTWORK</span>
                      <span className="font-bold text-[#09090B]">
                        Transparent PNG (No Garment)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-[11px] text-[#71717A] font-mono mt-1">
                    <Info size={14} className="shrink-0 text-black mt-0.5" />
                    <span>
                      Formula: <code>(cm / 2.54) × {targetDpi} DPI</code>. High-resolution raster artwork with alpha channel suitable for Direct-To-Garment (DTG) or screenprinting films.
                    </span>
                  </div>
                </div>
              )}

              {/* Technical Disclaimer Notice */}
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 text-[11px] font-mono flex items-start gap-2">
                <Info size={14} className="shrink-0 text-amber-700 mt-0.5" />
                <span>
                  <strong>Technical Specification:</strong> A UV texture atlas coordinates graphics across the 3D mesh surface. For cut-and-sew manufacturing, ensure pattern pieces match your sewing house production tolerances.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between">
          <div className="text-xs font-mono text-[#71717A]">
            {activeCategory === '3d-mockup'
              ? `${resolution.width} × ${resolution.height} px • ${format.toUpperCase()}`
              : printSubtype === 'piece-artwork'
              ? `${activePiece.name} • ${calculatedPrintWidthPx} × ${calculatedPrintHeightPx} px • ${targetDpi} DPI`
              : `${printSubtype.toUpperCase()}`}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white text-xs font-mono font-medium text-[#71717A] hover:text-[#09090B] transition-colors"
            >
              Cancel
            </button>

            {activeCategory === '3d-mockup' ? (
              <button
                onClick={handleDownload3DMockup}
                disabled={isExporting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black text-white text-xs font-mono font-bold hover:bg-[#27272A] transition-all shadow-subtle disabled:opacity-50"
              >
                <Download size={14} />
                <span>{isExporting ? 'CAPTURING 3D...' : 'DOWNLOAD 3D MOCKUP'}</span>
              </button>
            ) : (
              <button
                onClick={handleDownloadPrintArtwork}
                disabled={isExporting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black text-white text-xs font-mono font-bold hover:bg-[#27272A] transition-all shadow-subtle disabled:opacity-50"
              >
                <Download size={14} />
                <span>{isExporting ? 'GENERATING PRINT FILE...' : 'DOWNLOAD PRINT ARTWORK'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
