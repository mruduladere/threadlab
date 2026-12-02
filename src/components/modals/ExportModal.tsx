import React, { useState } from 'react';
import JSZip from 'jszip';
import { ViewportHandle } from '../viewport/ThreeGarmentViewer';
import { ProjectState, CameraPreset, PrintManifest } from '../../types';
import { PATTERN_PIECES_BY_GARMENT, GARMENTS } from '../../constants/presets';
import {
  X,
  Download,
  Camera,
  Printer,
  Info,
  Archive,
  CheckSquare,
  Square,
  FileCheck,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  viewportRef: React.RefObject<ViewportHandle>;
  project: ProjectState;
}

interface AngleOption {
  id: CameraPreset;
  label: string;
  filenameKey: string;
}

const ALL_MOCKUP_ANGLES: AngleOption[] = [
  { id: 'front', label: 'Front View', filenameKey: 'Front' },
  { id: 'back', label: 'Back View', filenameKey: 'Back' },
  { id: 'left', label: 'Left Sleeve / Left Side', filenameKey: 'Left_Sleeve' },
  { id: 'right', label: 'Right Sleeve / Right Side', filenameKey: 'Right_Sleeve' },
  { id: 'three-quarter', label: 'Front-Left 3/4', filenameKey: 'Front_Left_3_4' },
  { id: 'front-right-three-quarter', label: 'Front-Right 3/4', filenameKey: 'Front_Right_3_4' },
  { id: 'back-three-quarter', label: 'Back 3/4 View', filenameKey: 'Back_3_4' },
];

export const ExportModal: React.FC<Props> = ({
  isOpen,
  onClose,
  viewportRef,
  project,
}) => {
  // Main Category: '3d-mockup' or 'print-artwork'
  const [activeCategory, setActiveCategory] = useState<'3d-mockup' | 'print-artwork'>('3d-mockup');

  // Category A: 3D Mockup states
  const [selectedAngles, setSelectedAngles] = useState<CameraPreset[]>(['front', 'back', 'left', 'right']);
  const [include2DPattern, setInclude2DPattern] = useState<boolean>(true);
  const [exportError, setExportError] = useState<string | null>(null);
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
  const [exportProgressText, setExportProgressText] = useState<string>('');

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

  const toggleAngle = (angle: CameraPreset) => {
    setSelectedAngles((prev) =>
      prev.includes(angle) ? prev.filter((a) => a !== angle) : [...prev, angle]
    );
  };

  const selectAllOutputs = () => {
    setSelectedAngles(ALL_MOCKUP_ANGLES.map((a) => a.id));
    setInclude2DPattern(true);
  };

  const clearAllOutputs = () => {
    setSelectedAngles([]);
    setInclude2DPattern(false);
  };

  const build2DPatternSVG = (): string => {
    const pxPerCm = 10; // 1 cm = 10px (10mm) in SVG user units, physical mm units on root
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pieces) {
      const hw = (p.widthCm * pxPerCm) / 2;
      const hh = (p.heightCm * pxPerCm) / 2;
      minX = Math.min(minX, p.canvasX * 2 - hw);
      maxX = Math.max(maxX, p.canvasX * 2 + hw);
      minY = Math.min(minY, p.canvasY * 2 - hh);
      maxY = Math.max(maxY, p.canvasY * 2 + hh);
    }
    const pad = 80;
    const vbX = Math.floor(minX - pad);
    const vbY = Math.floor(minY - pad);
    const vbW = Math.ceil(maxX - minX + pad * 2);
    const vbH = Math.ceil(maxY - minY + pad * 2);
    const widthMm = (vbW / pxPerCm) * 10;
    const heightMm = (vbH / pxPerCm) * 10;

    const piecesMarkup = pieces
      .map((p) => {
        const cx = p.canvasX * 2;
        const cy = p.canvasY * 2;
        const w = p.widthCm * pxPerCm;
        const h = p.heightCm * pxPerCm;
        return `
  <g transform="translate(${cx}, ${cy})">
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="none" stroke="#111827" stroke-width="2" />
    <line x1="0" y1="${-h / 2}" x2="0" y2="${h / 2}" stroke="#9CA3AF" stroke-width="1" stroke-dasharray="6,4" />
    <text x="0" y="${-h / 2 - 14}" text-anchor="middle" font-family="monospace" font-size="18" font-weight="bold" fill="#111827">${p.name} (${p.widthCm} × ${p.heightCm} cm)</text>
  </g>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="${vbX} ${vbY} ${vbW} ${vbH}">
  <rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="#FFFFFF" />
  <text x="${vbX + 20}" y="${vbY + 32}" font-family="monospace" font-size="20" font-weight="bold" fill="#111827">${garmentConfig.name} — 2D Pattern Layout (Scale 1:1, Units: cm)</text>
  <g transform="translate(${vbX + 20}, ${vbY + 52})">
    <line x1="0" y1="0" x2="${10 * pxPerCm}" y2="0" stroke="#8B5CF6" stroke-width="4" />
    <text x="${10 * pxPerCm + 10}" y="5" font-family="monospace" font-size="14" fill="#374151">10 cm Reference Scale</text>
  </g>
  ${piecesMarkup}
</svg>`;
  };

  // Export Unified Checklist (3D Views + 2D Pattern Layout)
  const handleDownload3DMockups = async (asZip = false) => {
    const totalCount = selectedAngles.length + (include2DPattern ? 1 : 0);
    if (totalCount === 0) return;
    if (selectedAngles.length > 0 && !viewportRef.current) {
      setExportError('3D Viewport is not ready. Please switch to Split or 3D view and try again.');
      return;
    }
    setExportError(null);
    setIsExporting(true);
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const garmentBaseName = garmentConfig.name.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');

      if (asZip || totalCount > 1) {
        setExportProgressText('Initializing ZIP archive...');
        const zip = new JSZip();

        for (let i = 0; i < selectedAngles.length; i++) {
          const angleId = selectedAngles[i];
          const angleMeta = ALL_MOCKUP_ANGLES.find((a) => a.id === angleId);
          setExportProgressText(`Rendering ${angleMeta?.label} (${i + 1}/${selectedAngles.length})...`);

          const dataUrl = await viewportRef.current!.captureMockup({
            width: resolution.width,
            height: resolution.height,
            transparent,
            format: 'png',
            cameraAngle: angleId,
          });

          const base64Data = dataUrl.split(',')[1];
          const filename = `${garmentBaseName}_${angleMeta?.filenameKey || angleId}.png`;
          zip.file(filename, base64Data, { base64: true });
        }

        if (include2DPattern) {
          setExportProgressText('Generating 2D Pattern Layout (SVG)...');
          const svgContent = build2DPatternSVG();
          zip.file(`${garmentBaseName}_2D_Pattern.svg`, svgContent);
        }

        setExportProgressText('Compressing ZIP archive...');
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const downloadUrl = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.download = `${garmentBaseName}_Export_Pack_${timestamp}.zip`;
        link.href = downloadUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(downloadUrl);
      } else if (include2DPattern && selectedAngles.length === 0) {
        setExportProgressText('Generating 2D Pattern Layout (SVG)...');
        const svgContent = build2DPatternSVG();
        const blob = new Blob([svgContent], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `${garmentBaseName}_2D_Pattern.svg`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        const angleId = selectedAngles[0];
        const angleMeta = ALL_MOCKUP_ANGLES.find((a) => a.id === angleId);
        setExportProgressText(`Rendering ${angleMeta?.label}...`);

        const dataUrl = await viewportRef.current!.captureMockup({
          width: resolution.width,
          height: resolution.height,
          transparent,
          format,
          cameraAngle: angleId,
        });

        const filename = `${garmentBaseName}_${angleMeta?.filenameKey || angleId}.${format}`;
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      onClose();
    } catch (e) {
      console.error('Export failed:', e);
      setExportError('Export failed. Please ensure the 3D model is loaded and try again.');
    } finally {
      setIsExporting(false);
      setExportProgressText('');
    }
  };

  // Export 2D Print Artwork (Piece PNG, SVG, Atlas, Manifest)
  const handleDownloadPrintArtwork = async () => {
    setIsExporting(true);
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const compositor = viewportRef.current?.getCompositor();
      const garmentBaseName = project.garment.replace('-', '_');

      if (printSubtype === 'piece-artwork') {
        if (!compositor) throw new Error('Compositor not available');
        setExportProgressText(`Rendering ${activePiece.name} at ${targetDpi} DPI (${calculatedPrintWidthPx}×${calculatedPrintHeightPx}px)...`);

        const dataUrl = await compositor.exportPieceArtwork(activePiece, project.elements, targetDpi);
        const filename = `${garmentBaseName}_${activePiece.shortCode.toLowerCase()}_print_artwork_${targetDpi}dpi_${activePiece.widthCm}x${activePiece.heightCm}cm.png`;

        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (printSubtype === 'uv-atlas') {
        setExportProgressText('Extracting full UV texture atlas...');
        const atlasUrl = viewportRef.current?.getTextureAtlasDataUrl() || '';
        const filename = `${garmentBaseName}_uv_texture_atlas_2048x2048.png`;

        const link = document.createElement('a');
        link.download = filename;
        link.href = atlasUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (printSubtype === 'manifest') {
        setExportProgressText('Generating production manifest JSON...');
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
        link.download = `${garmentBaseName}_production_manifest.json`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else if (printSubtype === 'svg-vector') {
        setExportProgressText('Generating vector SVG file...');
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
        link.download = `${garmentBaseName}_${activePiece.shortCode.toLowerCase()}_vector.svg`;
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
      setExportProgressText('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-[#171A23] rounded-2xl border border-[#292E3A] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] text-[#F3F4F6]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#292E3A] flex items-center justify-between bg-[#11141C]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#8B5CF6] text-white flex items-center justify-center font-mono font-bold text-xs">
              EXP
            </div>
            <div>
              <h3 className="font-mono text-sm font-bold text-[#F3F4F6] uppercase tracking-wider">
                THREADLAB Export Studio
              </h3>
              <p className="text-xs text-[#9CA3AF]">
                Multi-select 3D garment views &amp; dimension-preserving 2D pattern exports.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#1E222D] text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Primary Category Switcher */}
        <div className="flex border-b border-[#292E3A] bg-[#11141C] p-1.5 gap-1.5">
          <button
            onClick={() => setActiveCategory('3d-mockup')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
              activeCategory === '3d-mockup'
                ? 'bg-[#8B5CF6] text-white'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#1E222D]'
            }`}
          >
            <Camera size={14} />
            <span>A. MULTI-SELECT EXPORT CHECKLIST</span>
          </button>
          <button
            onClick={() => setActiveCategory('print-artwork')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
              activeCategory === 'print-artwork'
                ? 'bg-[#8B5CF6] text-white'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#1E222D]'
            }`}
          >
            <Printer size={14} />
            <span>B. 300 DPI PIECE &amp; MANIFEST</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex flex-col gap-6">
          {/* ======================================================== */}
          {/* CATEGORY A: UNIFIED MULTI-SELECT EXPORT CHECKLIST */}
          {/* ======================================================== */}
          {activeCategory === '3d-mockup' && (
            <div className="flex flex-col gap-5">
              {/* Camera Angles Selection */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] uppercase tracking-wider">
                    1. 3D Garment Views ({selectedAngles.length} Selected)
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={selectAllOutputs}
                      className="text-[11px] font-mono font-semibold text-[#A78BFA] hover:text-[#8B5CF6] underline"
                    >
                      Select All
                    </button>
                    <button
                      onClick={clearAllOutputs}
                      className="text-[11px] font-mono font-semibold text-[#9CA3AF] hover:text-[#F3F4F6] underline"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ALL_MOCKUP_ANGLES.map((angle) => {
                    const isSelected = selectedAngles.includes(angle.id);
                    return (
                      <button
                        key={angle.id}
                        onClick={() => toggleAngle(angle.id)}
                        className={`p-2.5 rounded-xl border text-xs font-mono font-semibold flex items-center gap-2 transition-all ${
                          isSelected
                            ? 'border-black bg-black text-white shadow-subtle'
                            : 'border-[#E4E4E7] bg-white text-[#71717A] hover:border-[#D4D4D8] hover:text-[#09090B]'
                        }`}
                      >
                        {isSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                        <span className="truncate">{angle.label}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="text-[10px] font-mono text-[#71717A]">
                  When multiple angles are selected, THREADLAB packages them into a clean <code>.zip</code> archive.
                </span>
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
                    Background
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

              {/* 2. 2D Pattern Layout Checklist Option */}
              <div className="flex flex-col gap-2 pt-2 border-t border-[#292E3A]">
                <label className="text-xs font-mono font-bold text-[#9CA3AF] uppercase tracking-wider">
                  2. 2D Pattern Layout (Measurement &amp; Printing)
                </label>
                <button
                  onClick={() => setInclude2DPattern((v) => !v)}
                  className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                    include2DPattern
                      ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#F3F4F6]'
                      : 'border-[#292E3A] bg-[#1E222D] text-[#9CA3AF] hover:border-[#626978]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {include2DPattern ? (
                      <CheckSquare size={16} className="text-[#8B5CF6]" />
                    ) : (
                      <Square size={16} className="text-[#626978]" />
                    )}
                    <div>
                      <div className="text-xs font-mono font-bold">
                        2D Pattern Layout ({pieces.length} pieces, 1:1 cm scale, SVG)
                      </div>
                      <div className="text-[10px] text-[#9CA3AF]">
                        Includes piece outlines, labels, physical cm dimensions, and 10 cm calibration bar.
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#11141C] border border-[#292E3A] text-[#A78BFA]">
                    SVG
                  </span>
                </button>
              </div>

              {/* Export Error Banner */}
              {exportError && (
                <div className="p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs font-mono">
                  {exportError}
                </div>
              )}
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
                  Production Format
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
                    Select Pattern Piece ({activePiece.name})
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
                      <span className="text-[10px] text-[#71717A]">TRANSPARENCY</span>
                      <span className="font-bold text-[#09090B]">
                        Pure Artwork Only (No Garment)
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
        <div className="px-6 py-4 border-t border-[#292E3A] bg-[#11141C] flex items-center justify-between">
          <div className="text-xs font-mono text-[#9CA3AF]">
            {isExporting ? (
              <span className="font-bold text-[#A78BFA] animate-pulse">{exportProgressText}</span>
            ) : activeCategory === '3d-mockup' ? (
              `${selectedAngles.length} 3D view(s)${include2DPattern ? ' + 2D Pattern' : ''} selected • ${resolution.width} × ${resolution.height} px`
            ) : printSubtype === 'piece-artwork' ? (
              `${activePiece.name} • ${calculatedPrintWidthPx} × ${calculatedPrintHeightPx} px • ${targetDpi} DPI`
            ) : (
              `${printSubtype.toUpperCase()}`
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={isExporting}
              className="px-4 py-2 rounded-xl border border-[#292E3A] bg-[#1E222D] text-xs font-mono font-medium text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>

            {activeCategory === '3d-mockup' ? (
              <button
                onClick={() => handleDownload3DMockups(selectedAngles.length + (include2DPattern ? 1 : 0) > 1)}
                disabled={isExporting || (selectedAngles.length === 0 && !include2DPattern)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8B5CF6] text-white text-xs font-mono font-bold hover:bg-[#A78BFA] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {selectedAngles.length + (include2DPattern ? 1 : 0) > 1 ? <Archive size={14} /> : <Download size={14} />}
                <span>
                  {isExporting
                    ? 'PROCESSING...'
                    : selectedAngles.length + (include2DPattern ? 1 : 0) === 0
                    ? 'SELECT AN EXPORT'
                    : selectedAngles.length + (include2DPattern ? 1 : 0) > 1
                    ? `EXPORT ${selectedAngles.length + (include2DPattern ? 1 : 0)} FILES (ZIP)`
                    : include2DPattern
                    ? 'EXPORT 2D PATTERN (SVG)'
                    : 'EXPORT 3D VIEW'}
                </span>
              </button>
            ) : (
              <button
                onClick={handleDownloadPrintArtwork}
                disabled={isExporting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8B5CF6] text-white text-xs font-mono font-bold hover:bg-[#A78BFA] transition-all disabled:opacity-40"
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
