import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ProjectState,
  DesignElement,
  PatternRegionId,
  PatternPieceConfig,
} from '../../types';
import { PATTERN_PIECES_BY_GARMENT, PX_PER_CM } from '../../constants/presets';
import {
  Upload,
  Type,
  Copy,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Ruler,
  Layers,
  Sparkles,
  ArrowRightLeft,
  Move,
} from 'lucide-react';

interface Props {
  project: ProjectState;
  onUpdateProject: (updates: Partial<ProjectState>) => void;
  onFocusCameraToRegion: (regionId: PatternRegionId) => void;
}

export const PatternEditor2D: React.FC<Props> = ({
  project,
  onUpdateProject,
  onFocusCameraToRegion,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active garment pattern pieces
  const pieces = useMemo(() => {
    return PATTERN_PIECES_BY_GARMENT[project.garment] || PATTERN_PIECES_BY_GARMENT['oversized-tee'];
  }, [project.garment]);

  // Ensure activeRegion is valid for this garment
  useEffect(() => {
    const isValid = pieces.some((p) => p.id === project.activeRegion);
    if (!isValid && pieces.length > 0) {
      onUpdateProject({ activeRegion: pieces[0].id });
    }
  }, [pieces, project.activeRegion]);

  // Canvas Viewport Transform (Zoom & Pan)
  const [zoom, setZoom] = useState<number>(0.75);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 30 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [startPan, setStartPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [boardSize, setBoardSize] = useState<{ width: number; height: number }>({ width: 800, height: 600 });
  const [snapToGrid, setSnapToGrid] = useState<boolean>(false);
  const [pieceOffsets, setPieceOffsets] = useState<Record<string, { dx: number; dy: number }>>({});
  const [draggingPiece, setDraggingPiece] = useState<{
    id: PatternRegionId;
    startMouseX: number;
    startMouseY: number;
    initialDx: number;
    initialDy: number;
  } | null>(null);

  // Track board container size so SVG viewBox always matches 1:1 CSS pixels
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const updateSize = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setBoardSize({ width: el.clientWidth, height: el.clientHeight });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Destination piece hover state during cross-piece dragging
  const [hoveredDestPieceId, setHoveredDestPieceId] = useState<PatternRegionId | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Transform interaction state
  const [dragMode, setDragMode] = useState<
    'none' | 'move' | 'scale-se' | 'scale-sw' | 'scale-ne' | 'scale-nw' | 'rotate'
  >('none');
  const [dragStart, setDragStart] = useState<{
    mouseX: number;
    mouseY: number;
    initialX: number;
    initialY: number;
    initialWorldX: number;
    initialWorldY: number;
    initialW: number;
    initialH: number;
    initialRot: number;
    aspectRatio: number;
    sourcePieceId: PatternRegionId;
  }>({
    mouseX: 0,
    mouseY: 0,
    initialX: 0,
    initialY: 0,
    initialWorldX: 0,
    initialWorldY: 0,
    initialW: 0,
    initialH: 0,
    initialRot: 0,
    aspectRatio: 1,
    sourcePieceId: 'front',
  });

  const selectedElement = project.elements.find(
    (el) => el.id === project.selectedElementId
  );

  // Fit All Pattern Pieces into Viewport with Generous Margins
  const fitToView = () => {
    if (!boardRef.current) return;
    const containerW = boardRef.current.clientWidth;
    const containerH = boardRef.current.clientHeight;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const piece of pieces) {
      const halfW = (piece.widthCm * PX_PER_CM) / 2;
      const halfH = (piece.heightCm * PX_PER_CM) / 2;
      minX = Math.min(minX, piece.canvasX - halfW);
      maxX = Math.max(maxX, piece.canvasX + halfW);
      minY = Math.min(minY, piece.canvasY - halfH);
      maxY = Math.max(maxY, piece.canvasY + halfH);
    }

    const padding = 70;
    const totalW = maxX - minX + padding * 2;
    const totalH = maxY - minY + padding * 2;

    const scaleX = (containerW - 40) / totalW;
    const scaleY = (containerH - 50) / totalH;
    const newZoom = Math.max(0.3, Math.min(1.1, Math.min(scaleX, scaleY)));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    setZoom(newZoom);
    setPan({
      x: containerW / 2 - centerX * newZoom,
      y: containerH / 2 - centerY * newZoom + 10,
    });
  };

  // Auto fit on garment change
  useEffect(() => {
    const timer = setTimeout(() => {
      fitToView();
    }, 120);
    return () => clearTimeout(timer);
  }, [project.garment]);

  // Smooth mouse-wheel zooming
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.06 : 0.94;
      setZoom((z) => Math.max(0.25, Math.min(2.5, z * zoomFactor)));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  // Clipboard Paste Support (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (!file) continue;

          const reader = new FileReader();
          reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            const img = new Image();
            img.onload = () => {
              const aspect = img.width / img.height;
              let wCm = 24;
              let hCm = wCm / aspect;
              if (hCm > 32) {
                hCm = 32;
                wCm = hCm * aspect;
              }

              const newElement: DesignElement = {
                id: 'element-' + Date.now(),
                regionId: project.activeRegion,
                type: 'image',
                name: 'Pasted Image',
                dataUrl,
                x: 0,
                y: 0,
                width: Math.round(wCm),
                height: Math.round(hCm),
                rotation: 0,
                scale: 1.0,
                opacity: 1.0,
                locked: false,
                zIndex: project.elements.length + 1,
              };

              onUpdateProject({
                elements: [...project.elements, newElement],
                selectedElementId: newElement.id,
              });
            };
            img.src = dataUrl;
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [project.activeRegion, project.elements]);

  // Helper to convert screen mouse event to SVG board coordinates
  const getSVGPoint = (e: React.MouseEvent | MouseEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgP = pt.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
    return {
      x: (svgP.x - pan.x) / zoom,
      y: (svgP.y - pan.y) / zoom,
    };
  };

  // Select pattern piece
  const handleSelectPiece = (pieceId: PatternRegionId) => {
    onUpdateProject({ activeRegion: pieceId });
    onFocusCameraToRegion(pieceId);
  };

  // Add Image Element to Active Region
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    const isImageMime = file.type && file.type.toLowerCase().startsWith('image/');
    const isImageExt = /\.(png|jpe?g|webp|svg|gif|bmp|avif)$/i.test(file.name);
    if (!isImageMime && !isImageExt) {
      setUploadError('Unsupported file format. Please upload a PNG, JPG, JPEG, WebP, or SVG image.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setUploadError('Failed to read image file. Please try another file.');
    };
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new Image();
      img.onerror = () => {
        setUploadError('Invalid or corrupted image file. Please try another file.');
      };
      img.onload = () => {
        // Downscale oversized camera/phone photos (>1600px) so 2D/3D rendering and storage remain fast and reliable
        let finalDataUrl = rawDataUrl;
        const maxDim = 1600;
        if (img.width > maxDim || img.height > maxDim) {
          const ratio = Math.min(maxDim / img.width, maxDim / img.height);
          const off = document.createElement('canvas');
          off.width = Math.round(img.width * ratio);
          off.height = Math.round(img.height * ratio);
          const octx = off.getContext('2d');
          if (octx) {
            octx.drawImage(img, 0, 0, off.width, off.height);
            const isJpeg = /jpe?g$/i.test(file.name) || file.type === 'image/jpeg';
            finalDataUrl = off.toDataURL(isJpeg ? 'image/jpeg' : 'image/png', 0.92);
          }
        }

        const activePiece = pieces.find((p) => p.id === project.activeRegion) || pieces[0];
        const maxW = Math.max(3, Math.min(18, activePiece.widthCm * 0.45));
        const maxH = Math.max(2, Math.min(20, activePiece.heightCm * 0.45));
        const aspect = img.width / (img.height || 1);
        let wCm = maxW;
        let hCm = wCm / aspect;
        if (hCm > maxH) {
          hCm = maxH;
          wCm = hCm * aspect;
        }

        const newElement: DesignElement = {
          id: 'element-' + Date.now(),
          regionId: project.activeRegion,
          type: 'image',
          name: file.name.slice(0, 16),
          dataUrl: finalDataUrl,
          x: 0,
          y: 0,
          width: Math.round(wCm),
          height: Math.round(hCm),
          rotation: 0,
          scale: 1.0,
          opacity: 1.0,
          locked: false,
          zIndex: project.elements.length + 1,
        };

        onUpdateProject({
          elements: [...project.elements, newElement],
          selectedElementId: newElement.id,
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Add Text Element
  const handleAddText = () => {
    const newElement: DesignElement = {
      id: 'text-' + Date.now(),
      regionId: project.activeRegion,
      type: 'text',
      name: 'Custom Text',
      text: 'THREADLAB',
      fontFamily: 'Space Grotesk',
      fontSize: 28,
      fontWeight: 'bold',
      color: project.garmentColor === '#18181B' ? '#FFFFFF' : '#09090B',
      x: 0,
      y: 0,
      width: 28,
      height: 8,
      rotation: 0,
      scale: 1.0,
      opacity: 1.0,
      locked: false,
      zIndex: project.elements.length + 1,
    };

    onUpdateProject({
      elements: [...project.elements, newElement],
      selectedElementId: newElement.id,
    });
  };

  const handleDuplicate = () => {
    if (!selectedElement) return;
    const duplicated: DesignElement = {
      ...selectedElement,
      id: 'element-' + Date.now(),
      name: selectedElement.name + ' (Copy)',
      x: selectedElement.x + 2,
      y: selectedElement.y + 2,
      zIndex: project.elements.length + 1,
    };
    onUpdateProject({
      elements: [...project.elements, duplicated],
      selectedElementId: duplicated.id,
    });
  };

  const handleDelete = () => {
    if (!selectedElement) return;
    onUpdateProject({
      elements: project.elements.filter((el) => el.id !== selectedElement.id),
      selectedElementId: null,
    });
  };

  const updateSelectedElement = (updates: Partial<DesignElement>) => {
    if (!selectedElement) return;
    onUpdateProject({
      elements: project.elements.map((el) =>
        el.id === selectedElement.id ? { ...el, ...updates } : el
      ),
    });
  };

  // Mouse Handlers for Dragging, Scaling, and Rotating
  const handleMouseDownOnElement = (
    e: React.MouseEvent,
    el: DesignElement,
    mode: 'move' | 'scale-se' | 'scale-sw' | 'scale-ne' | 'scale-nw' | 'rotate'
  ) => {
    e.stopPropagation();
    if (el.locked && mode !== 'move') return;

    onUpdateProject({
      selectedElementId: el.id,
      activeRegion: el.regionId,
    });
    onFocusCameraToRegion(el.regionId);

    if (el.locked) return;

    const pt = getSVGPoint(e);
    const sourcePiece = pieces.find((p) => p.id === el.regionId) || pieces[0];
    const initialWorldX = sourcePiece.canvasX + el.x * PX_PER_CM;
    const initialWorldY = sourcePiece.canvasY + el.y * PX_PER_CM;

    setDragMode(mode);
    setDragStart({
      mouseX: pt.x,
      mouseY: pt.y,
      initialX: el.x,
      initialY: el.y,
      initialWorldX,
      initialWorldY,
      initialW: el.width,
      initialH: el.height,
      initialRot: el.rotation,
      aspectRatio: el.width / el.height,
      sourcePieceId: el.regionId,
    });
  };

  // Global Mouse Move and Mouse Up for fluid transforms & cross-piece dragging
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isPanning) {
        setPan((prev) => ({
          x: prev.x + (e.clientX - startPan.x),
          y: prev.y + (e.clientY - startPan.y),
        }));
        setStartPan({ x: e.clientX, y: e.clientY });
        return;
      }

      if (dragMode === 'none' || !selectedElement) return;

      const pt = getSVGPoint(e);
      const sourcePiece = pieces.find((p) => p.id === selectedElement.regionId);
      if (!sourcePiece) return;

      if (dragMode === 'move') {
        const deltaWorldX = pt.x - dragStart.mouseX;
        const deltaWorldY = pt.y - dragStart.mouseY;
        const currentWorldX = dragStart.initialWorldX + deltaWorldX;
        const currentWorldY = dragStart.initialWorldY + deltaWorldY;

        // Check if cursor/element is hovered over any other pattern piece
        let targetPiece: PatternPieceConfig | null = null;
        for (const p of pieces) {
          const halfW = (p.widthCm * PX_PER_CM) / 2;
          const halfH = (p.heightCm * PX_PER_CM) / 2;
          if (
            currentWorldX >= p.canvasX - halfW &&
            currentWorldX <= p.canvasX + halfW &&
            currentWorldY >= p.canvasY - halfH &&
            currentWorldY <= p.canvasY + halfH
          ) {
            targetPiece = p;
            break;
          }
        }

        if (targetPiece && targetPiece.id !== selectedElement.regionId) {
          setHoveredDestPieceId(targetPiece.id);
        } else {
          setHoveredDestPieceId(null);
        }

        // Update local position relative to source piece while moving
        const dx = deltaWorldX / PX_PER_CM;
        const dy = deltaWorldY / PX_PER_CM;
        updateSelectedElement({
          x: Math.round(dragStart.initialX + dx),
          y: Math.round(dragStart.initialY + dy),
        });
      } else if (dragMode === 'scale-se' || dragMode === 'scale-nw') {
        const dx = (pt.x - dragStart.mouseX) / PX_PER_CM;
        const sign = dragMode === 'scale-se' ? 1 : -1;
        const newW = Math.max(6, dragStart.initialW + dx * sign * 2);
        const newH = newW / dragStart.aspectRatio;
        updateSelectedElement({
          width: Math.round(newW),
          height: Math.round(newH),
        });
      } else if (dragMode === 'rotate') {
        const centerWorldX = sourcePiece.canvasX + selectedElement.x * PX_PER_CM;
        const centerWorldY = sourcePiece.canvasY + selectedElement.y * PX_PER_CM;
        const angleRad = Math.atan2(pt.y - centerWorldY, pt.x - centerWorldX);
        const angleDeg = Math.round((angleRad * 180) / Math.PI) + 90;
        const normalized = ((angleDeg + 180) % 360) - 180;
        updateSelectedElement({ rotation: normalized });
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (dragMode === 'move' && selectedElement) {
        const pt = getSVGPoint(e);
        const deltaWorldX = pt.x - dragStart.mouseX;
        const deltaWorldY = pt.y - dragStart.mouseY;
        const finalWorldX = dragStart.initialWorldX + deltaWorldX;
        const finalWorldY = dragStart.initialWorldY + deltaWorldY;

        // Determine destination piece on release
        let targetPiece: PatternPieceConfig | null = null;
        for (const p of pieces) {
          const halfW = (p.widthCm * PX_PER_CM) / 2;
          const halfH = (p.heightCm * PX_PER_CM) / 2;
          if (
            finalWorldX >= p.canvasX - halfW &&
            finalWorldX <= p.canvasX + halfW &&
            finalWorldY >= p.canvasY - halfH &&
            finalWorldY <= p.canvasY + halfH
          ) {
            targetPiece = p;
            break;
          }
        }

        // If released over another piece, transfer element cleanly!
        if (targetPiece && targetPiece.id !== selectedElement.regionId) {
          const newLocalX = Math.round((finalWorldX - targetPiece.canvasX) / PX_PER_CM);
          const newLocalY = Math.round((finalWorldY - targetPiece.canvasY) / PX_PER_CM);

          const updatedElements = project.elements.map((el) =>
            el.id === selectedElement.id
              ? {
                  ...el,
                  regionId: targetPiece!.id,
                  x: newLocalX,
                  y: newLocalY,
                }
              : el
          );

          onUpdateProject({
            elements: updatedElements,
            activeRegion: targetPiece.id,
            selectedElementId: selectedElement.id,
          });
          onFocusCameraToRegion(targetPiece.id);
        }
      }

      setHoveredDestPieceId(null);
      setDragMode('none');
      setIsPanning(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragMode, dragStart, isPanning, startPan, selectedElement, pan, zoom, pieces, project.elements]);

  const handleMouseDownBackground = (e: React.MouseEvent) => {
    if (e.target === svgRef.current || (e.target as any).id === 'editor-bg') {
      onUpdateProject({ selectedElementId: null });
      setIsPanning(true);
      setStartPan({ x: e.clientX, y: e.clientY });
    }
  };

  // Generate Centimetre Ruler Ticks along X and Y axes
  const cmRulerTicksX = useMemo(() => {
    const ticks = [];
    for (let cm = 0; cm <= 300; cm += 5) {
      ticks.push(cm);
    }
    return ticks;
  }, []);

  const cmRulerTicksY = useMemo(() => {
    const ticks = [];
    for (let cm = 0; cm <= 200; cm += 5) {
      ticks.push(cm);
    }
    return ticks;
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex flex-col bg-[#11141C] text-[#F3F4F6] select-none overflow-hidden"
    >
      {/* 2D Canvas Toolbar */}
      <div className="h-11 border-b border-[#292E3A] bg-[#171A23] px-3 flex items-center justify-between gap-2 z-10 shrink-0">
        {/* Left: Active Region Indicator & Garment Pieces */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-mono text-[#9CA3AF] uppercase mr-1 font-bold shrink-0">
            Pieces:
          </span>
          <div className="flex items-center gap-1 bg-[#11141C] p-0.5 rounded-lg border border-[#292E3A]">
            {pieces.map((piece) => {
              const isActive = piece.id === project.activeRegion;
              const hasArtwork = project.elements.some((el) => el.regionId === piece.id);

              return (
                <button
                  key={piece.id}
                  onClick={() => handleSelectPiece(piece.id)}
                  className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono rounded-md transition-all ${
                    isActive
                      ? 'bg-[#8B5CF6] text-white font-bold'
                      : 'text-[#9CA3AF] hover:text-[#F3F4F6] font-medium'
                  }`}
                >
                  <span>{piece.shortCode}</span>
                  {hasArtwork && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? 'bg-emerald-300' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Element Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-medium bg-[#8B5CF6] text-white hover:bg-[#A78BFA] transition-colors"
          >
            <Upload size={13} />
            <span>Add Graphic</span>
          </button>

          <button
            onClick={handleAddText}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-medium border border-[#292E3A] bg-[#1E222D] text-[#F3F4F6] hover:border-[#8B5CF6] transition-colors"
          >
            <Type size={13} />
            <span>Add Text</span>
          </button>

          <button
            onClick={() => setSnapToGrid((s) => !s)}
            title="Optional: Snap elements & pieces to 1 cm grid"
            className={`px-2 py-1 rounded text-[10px] font-mono font-semibold border transition-colors ${
              snapToGrid
                ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-[#A78BFA]'
                : 'bg-[#1E222D] border-[#292E3A] text-[#9CA3AF] hover:text-[#F3F4F6]'
            }`}
          >
            SNAP: {snapToGrid ? 'ON' : 'OFF'}
          </button>

          {selectedElement && (
            <>
              <div className="h-4 w-[1px] bg-[#292E3A] mx-1" />

              <button
                onClick={handleDuplicate}
                title="Duplicate Element (Ctrl+D)"
                className="p-1.5 rounded hover:bg-[#1E222D] text-[#F3F4F6] border border-[#292E3A]"
              >
                <Copy size={13} />
              </button>

              <button
                onClick={handleDelete}
                title="Delete Element (Delete)"
                className="p-1.5 rounded hover:bg-red-950/50 text-red-400 border border-red-900/60"
              >
                <Trash2 size={13} />
              </button>
            </>
          )}
        </div>

        {/* Right: Zoom & Calibrated Fit-to-View */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center border border-[#292E3A] rounded bg-[#1E222D]">
            <button
              onClick={() => setZoom((z) => Math.max(0.3, z - 0.1))}
              className="p-1.5 text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#292E3A]"
            >
              <ZoomOut size={13} />
            </button>
            <span className="px-2 font-mono text-[10px] text-[#F3F4F6] min-w-[42px] text-center font-bold">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.0, z + 0.1))}
              className="p-1.5 text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#292E3A]"
            >
              <ZoomIn size={13} />
            </button>
          </div>

          <button
            onClick={fitToView}
            title="Fit All Pattern Pieces to View"
            className="flex items-center gap-1.5 px-3 py-1 rounded border border-[#292E3A] bg-[#1E222D] text-xs font-mono font-bold text-[#F3F4F6] hover:border-[#8B5CF6] transition-colors"
          >
            <Maximize2 size={12} />
            <span>FIT ALL PIECES</span>
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.png,.jpg,.jpeg,.webp,.svg"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* 2D Interactive Pattern Workspace (Calibrated Centimetre SVG Board) */}
      <div
        ref={boardRef}
        className="flex-1 w-full h-full relative cursor-default overflow-hidden bg-[#11141C]"
        onMouseDown={handleMouseDownBackground}
      >
        {/* Upload Error Banner */}
        {uploadError && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-red-950/95 border border-red-700 text-red-200 px-4 py-1.5 rounded-lg shadow-lg flex items-center gap-3 text-xs font-mono">
            <span>{uploadError}</span>
            <button
              onClick={() => setUploadError(null)}
              className="text-red-400 hover:text-white font-bold"
            >
              ✕
            </button>
          </div>
        )}
        {/* Drag Transfer Notification Banner */}
        {hoveredDestPieceId && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-[#8B5CF6] text-white px-4 py-1.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-mono font-bold pointer-events-none">
            <ArrowRightLeft size={14} />
            <span>RELEASE TO TRANSFER ARTWORK TO {hoveredDestPieceId.toUpperCase().replace('-', ' ')}</span>
          </div>
        )}

        <svg
          ref={svgRef}
          className="w-full h-full block"
          viewBox={`0 0 ${boardSize.width} ${boardSize.height}`}
        >
          {/* Background capture plane */}
          <rect id="editor-bg" x="-2000" y="-2000" width="6000" height="6000" fill="#11141C" />

          {/* Calibrated Transform Layer */}
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* 1. CALIBRATED CENTIMETRE GRID (Dark Subtle Low-Contrast Reference Layer) */}
            <defs>
              {/* Minor grid pattern: 1 cm = 5px */}
              <pattern
                id="cm-minor-grid"
                width={PX_PER_CM}
                height={PX_PER_CM}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${PX_PER_CM} 0 L 0 0 0 ${PX_PER_CM}`}
                  fill="none"
                  stroke="#1E222D"
                  strokeWidth="0.75"
                />
              </pattern>

              {/* Major grid pattern: 5 cm = 25px */}
              <pattern
                id="cm-major-grid"
                width={PX_PER_CM * 5}
                height={PX_PER_CM * 5}
                patternUnits="userSpaceOnUse"
              >
                <rect width={PX_PER_CM * 5} height={PX_PER_CM * 5} fill="url(#cm-minor-grid)" />
                <path
                  d={`M ${PX_PER_CM * 5} 0 L 0 0 0 ${PX_PER_CM * 5}`}
                  fill="none"
                  stroke="#292E3A"
                  strokeWidth="1.1"
                />
              </pattern>
            </defs>

            {/* Grid surface - strictly non-interactive */}
            <rect
              x="-2000"
              y="-2000"
              width="6000"
              height="6000"
              fill="url(#cm-major-grid)"
              pointerEvents="none"
            />

            {/* Top Horizontal Centimetre Ruler Markings */}
            <g opacity="0.85" pointerEvents="none">
              {cmRulerTicksX.map((cm) => (
                <g key={`cm-tick-x-${cm}`} transform={`translate(${cm * PX_PER_CM}, 0)`}>
                  <line x1="0" y1="-10" x2="0" y2="10" stroke="#626978" strokeWidth="1.25" />
                  <text
                    x="2"
                    y="14"
                    fill="#9CA3AF"
                    fontFamily="'JetBrains Mono', monospace"
                    fontSize="9"
                    fontWeight="600"
                  >
                    {cm} cm
                  </text>
                </g>
              ))}
            </g>

            {/* Left Vertical Centimetre Ruler Markings */}
            <g opacity="0.85" pointerEvents="none">
              {cmRulerTicksY.map((cm) => (
                <g key={`cm-tick-y-${cm}`} transform={`translate(0, ${cm * PX_PER_CM})`}>
                  <line x1="-10" y1="0" x2="10" y2="0" stroke="#626978" strokeWidth="1.25" />
                  <text
                    x="12"
                    y="3"
                    fill="#9CA3AF"
                    fontFamily="'JetBrains Mono', monospace"
                    fontSize="9"
                    fontWeight="600"
                  >
                    {cm} cm
                  </text>
                </g>
              ))}
            </g>

            {/* 2. RENDER THE CURRENT GARMENT'S PATTERN PIECES */}
            {pieces.map((piece) => {
              const isSelectedPiece = piece.id === project.activeRegion;
              const isDropTarget = piece.id === hoveredDestPieceId;
              const pieceElements = project.elements
                .filter((el) => el.regionId === piece.id)
                .sort((a, b) => a.zIndex - b.zIndex);

              const widthPx = piece.widthCm * PX_PER_CM;
              const heightPx = piece.heightCm * PX_PER_CM;

              return (
                <g
                  key={piece.id}
                  transform={`translate(${piece.canvasX}, ${piece.canvasY})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectPiece(piece.id);
                  }}
                  className="cursor-pointer"
                >
                  {/* Pattern Piece Header Badge with Real Physical Dimensions in CM */}
                  <g transform={`translate(0, ${-heightPx / 2 - 28})`}>
                    <rect
                      x="-105"
                      y="-13"
                      width="210"
                      height="26"
                      rx="13"
                      fill={isDropTarget ? '#2563EB' : isSelectedPiece ? '#09090B' : '#FFFFFF'}
                      stroke={isDropTarget ? '#2563EB' : isSelectedPiece ? '#09090B' : '#CBD5E1'}
                      strokeWidth="1.5"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill={isDropTarget || isSelectedPiece ? '#FFFFFF' : '#09090B'}
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="10"
                      fontWeight="700"
                      letterSpacing="0.5"
                    >
                      {piece.name.toUpperCase()} ({piece.widthCm}×{piece.heightCm} CM)
                    </text>
                  </g>

                  {/* Pattern Piece Fabric Fill with Authentic Seam Cut */}
                  <path
                    d={piece.svgPath}
                    fill={project.garmentColor}
                    stroke={
                      isDropTarget
                        ? '#2563EB'
                        : isSelectedPiece
                        ? '#09090B'
                        : '#94A3B8'
                    }
                    strokeWidth={isDropTarget ? 3.5 : isSelectedPiece ? 3 : 1.5}
                    filter="drop-shadow(0 6px 16px rgba(0,0,0,0.08))"
                  />

                  {/* Drop Destination Highlight Animation */}
                  {isDropTarget && (
                    <path
                      d={piece.svgPath}
                      fill="rgba(37,99,235,0.12)"
                      stroke="#2563EB"
                      strokeWidth="3.5"
                      strokeDasharray="8 6"
                    />
                  )}

                  {/* Inner Printable Area Dashed Guide (Seam Allowance) */}
                  <path
                    d={piece.svgPath}
                    fill="none"
                    stroke={isSelectedPiece ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.12)'}
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    transform="scale(0.88)"
                  />

                  {/* Center Origin Mark (0, 0) */}
                  <g opacity="0.35" pointerEvents="none">
                    <line x1="-12" y1="0" x2="12" y2="0" stroke="#000000" strokeWidth="1" />
                    <line x1="0" y1="-12" x2="0" y2="12" stroke="#000000" strokeWidth="1" />
                    <circle cx="0" cy="0" r="3" fill="none" stroke="#000000" strokeWidth="1" />
                  </g>

                  {/* Vertical Centerline Alignment Mark */}
                  {(piece.id === 'front' || piece.id === 'back') && (
                    <line
                      x1="0"
                      y1={-heightPx / 2 + 20}
                      x2="0"
                      y2={heightPx / 2 - 20}
                      stroke="rgba(0,0,0,0.25)"
                      strokeWidth="1"
                      strokeDasharray="3 5"
                    />
                  )}

                  {/* Horizontal Chest Print Line Guide on Front Torso */}
                  {piece.id === 'front' && (
                    <line
                      x1={-widthPx * 0.35}
                      y1={-heightPx * 0.15}
                      x2={widthPx * 0.35}
                      y2={-heightPx * 0.15}
                      stroke="rgba(0,0,0,0.2)"
                      strokeWidth="1"
                      strokeDasharray="3 5"
                    />
                  )}

                  {/* RENDER DESIGN ELEMENTS ON THIS PATTERN PIECE */}
                  {pieceElements.map((el) => {
                    const isElementSelected = el.id === project.selectedElementId;
                    const elWidthPx = el.width * PX_PER_CM * el.scale;
                    const elHeightPx = el.height * PX_PER_CM * el.scale;
                    const halfW = elWidthPx / 2;
                    const halfH = elHeightPx / 2;

                    return (
                      <g
                        key={el.id}
                        transform={`translate(${el.x * PX_PER_CM}, ${el.y * PX_PER_CM}) rotate(${el.rotation})`}
                        onMouseDown={(e) => handleMouseDownOnElement(e, el, 'move')}
                        className={el.locked ? 'cursor-not-allowed' : 'cursor-move'}
                      >
                        {/* Image Content (Transparent PNG Preserved) */}
                        {el.type === 'image' && el.dataUrl && (
                          <image
                            href={el.dataUrl}
                            x={-halfW}
                            y={-halfH}
                            width={elWidthPx}
                            height={elHeightPx}
                            opacity={el.opacity}
                            preserveAspectRatio="xMidYMid meet"
                          />
                        )}

                        {/* Typography Content */}
                        {el.type === 'text' && el.text && (
                          <text
                            x="0"
                            y="0"
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={el.color || '#FFFFFF'}
                            fontFamily={el.fontFamily || 'Space Grotesk'}
                            fontSize={(el.fontSize || 28) * el.scale}
                            fontWeight={el.fontWeight || 'bold'}
                            opacity={el.opacity}
                          >
                            {el.text}
                          </text>
                        )}

                        {/* TRANSFORM HANDLES & BOUNDING BOX */}
                        {isElementSelected && (
                          <g>
                            <rect
                              x={-halfW - 3}
                              y={-halfH - 3}
                              width={halfW * 2 + 6}
                              height={halfH * 2 + 6}
                              fill="none"
                              stroke="#2563EB"
                              strokeWidth="1.5"
                              strokeDasharray="4 4"
                            />

                            {/* Rotation Handle Stalk and Knob */}
                            <line
                              x1="0"
                              y1={-halfH - 3}
                              x2="0"
                              y2={-halfH - 22}
                              stroke="#2563EB"
                              strokeWidth="1.5"
                            />
                            <circle
                              cx="0"
                              cy={-halfH - 22}
                              r="5"
                              fill="#2563EB"
                              stroke="#FFFFFF"
                              strokeWidth="2"
                              className="cursor-grab active:cursor-grabbing"
                              onMouseDown={(e) =>
                                handleMouseDownOnElement(e, el, 'rotate')
                              }
                            />

                            {/* 4 Corner Scale Handles */}
                            <rect
                              x={-halfW - 6}
                              y={-halfH - 6}
                              width="6"
                              height="6"
                              fill="#FFFFFF"
                              stroke="#2563EB"
                              strokeWidth="1.5"
                              className="cursor-nwse-resize"
                              onMouseDown={(e) =>
                                handleMouseDownOnElement(e, el, 'scale-nw')
                              }
                            />
                            <rect
                              x={halfW}
                              y={-halfH - 6}
                              width="6"
                              height="6"
                              fill="#FFFFFF"
                              stroke="#2563EB"
                              strokeWidth="1.5"
                              className="cursor-nesw-resize"
                              onMouseDown={(e) =>
                                handleMouseDownOnElement(e, el, 'scale-ne')
                              }
                            />
                            <rect
                              x={halfW}
                              y={halfH}
                              width="6"
                              height="6"
                              fill="#FFFFFF"
                              stroke="#2563EB"
                              strokeWidth="1.5"
                              className="cursor-nwse-resize"
                              onMouseDown={(e) =>
                                handleMouseDownOnElement(e, el, 'scale-se')
                              }
                            />
                            <rect
                              x={-halfW - 6}
                              y={halfH}
                              width="6"
                              height="6"
                              fill="#FFFFFF"
                              stroke="#2563EB"
                              strokeWidth="1.5"
                              className="cursor-nesw-resize"
                              onMouseDown={(e) =>
                                handleMouseDownOnElement(e, el, 'scale-sw')
                              }
                            />
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Floating Quick Inspector with Real Centimetre Units & Piece Reassignment */}
        {selectedElement && (
          <div className="absolute bottom-4 left-4 bg-[#171A23]/95 backdrop-blur-md px-4 py-2.5 rounded-xl border border-[#292E3A] shadow-float z-20 flex flex-wrap items-center gap-3 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="text-[#9CA3AF]">Element:</span>
              <span className="font-bold text-[#F3F4F6]">{selectedElement.name}</span>
            </div>

            <div className="h-4 w-[1px] bg-[#292E3A]" />

            {/* Target Pattern Piece Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-[#9CA3AF]">Piece:</span>
              <select
                value={selectedElement.regionId}
                onChange={(e) => {
                  const targetPiece = e.target.value as PatternRegionId;
                  updateSelectedElement({ regionId: targetPiece, x: 0, y: 0 });
                  onUpdateProject({ activeRegion: targetPiece });
                  onFocusCameraToRegion(targetPiece);
                }}
                className="px-2 py-0.5 border border-[#292E3A] rounded text-xs font-mono font-bold bg-[#1E222D] text-[#F3F4F6]"
              >
                {pieces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="h-4 w-[1px] bg-[#292E3A]" />

            <div className="flex items-center gap-1">
              <span className="text-[#9CA3AF]">X:</span>
              <input
                type="number"
                value={selectedElement.x}
                onChange={(e) =>
                  updateSelectedElement({ x: parseFloat(e.target.value) || 0 })
                }
                className="w-12 px-1 py-0.5 bg-[#1E222D] text-[#F3F4F6] border border-[#292E3A] rounded text-center font-bold"
              />
              <span className="text-[#A1A1AA]">cm</span>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[#9CA3AF]">Y:</span>
              <input
                type="number"
                value={selectedElement.y}
                onChange={(e) =>
                  updateSelectedElement({ y: parseFloat(e.target.value) || 0 })
                }
                className="w-12 px-1 py-0.5 bg-[#1E222D] text-[#F3F4F6] border border-[#292E3A] rounded text-center font-bold"
              />
              <span className="text-[#A1A1AA]">cm</span>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[#9CA3AF]">W:</span>
              <span className="font-bold">
                {Math.round(selectedElement.width * selectedElement.scale)} cm
              </span>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[#9CA3AF]">Rot:</span>
              <span className="font-bold">{selectedElement.rotation}°</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
