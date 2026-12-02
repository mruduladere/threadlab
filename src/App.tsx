import React, { useState, useRef, useEffect } from 'react';
import { ProjectState, CameraPreset, GarmentType, PatternRegionId } from './types';
import { DEFAULT_PROJECT, PATTERN_PIECES_BY_GARMENT } from './constants/presets';
import { saveProjectToStorage } from './utils/storage';
import { TopNav } from './components/navigation/TopNav';
import { ThreeGarmentViewer, ViewportHandle } from './components/viewport/ThreeGarmentViewer';
import { PatternEditor2D } from './components/editor2d/PatternEditor2D';
import { PropertiesPanel } from './components/sidebar/PropertiesPanel';
import { BottomToolbar } from './components/toolbar/BottomToolbar';
import { ExportModal } from './components/modals/ExportModal';
import { ProjectModal } from './components/modals/ProjectModal';
import { GarmentSelectionDashboard } from './components/dashboard/GarmentSelectionDashboard';

export function App() {
  const [viewState, setViewState] = useState<'dashboard' | 'studio'>('dashboard');
  const [project, setProject] = useState<ProjectState>(DEFAULT_PROJECT);
  const [history, setHistory] = useState<ProjectState[]>([DEFAULT_PROJECT]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const [activeCameraPreset, setActiveCameraPreset] = useState<CameraPreset>('front');

  // Modals state
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Split-view adjustable divider state
  const [splitRatio, setSplitRatio] = useState<number>(50);
  const [isDraggingDivider, setIsDraggingDivider] = useState<boolean>(false);
  const workspaceRef = useRef<HTMLElement>(null);

  // Viewport Ref for export and camera triggers
  const viewportRef = useRef<ViewportHandle>(null);

  // Handle split-view divider drag
  useEffect(() => {
    if (!isDraggingDivider) return;
    const handleMouseMove = (e: MouseEvent) => {
      if (!workspaceRef.current) return;
      const rect = workspaceRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitRatio(Math.max(25, Math.min(75, pct)));
    };
    const handleMouseUp = () => setIsDraggingDivider(false);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingDivider]);

  // Update project with undo/redo history tracking
  const handleUpdateProject = (updates: Partial<ProjectState>, recordHistory = true) => {
    setProject((prev) => {
      const updated = {
        ...prev,
        ...updates,
        updatedAt: Date.now(),
      };

      if (recordHistory) {
        const nextHistory = history.slice(0, historyIndex + 1);
        nextHistory.push(updated);
        if (nextHistory.length > 30) nextHistory.shift();
        setHistory(nextHistory);
        setHistoryIndex(nextHistory.length - 1);
      }

      return updated;
    });
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setProject(history[prevIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setProject(history[nextIndex]);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    await saveProjectToStorage(project);
    setTimeout(() => {
      setIsSaving(false);
    }, 400);
  };

  const handleNewProject = () => {
    const newProj: ProjectState = {
      ...DEFAULT_PROJECT,
      id: 'project-' + Date.now(),
      name: 'UNTITLED MOCKUP',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      elements: [],
      selectedElementId: null,
    };
    setProject(newProj);
    setHistory([newProj]);
    setHistoryIndex(0);
    setViewState('studio');
  };

  const handleSelectGarmentFromDashboard = (garmentId: GarmentType) => {
    const pieces = PATTERN_PIECES_BY_GARMENT[garmentId] || PATTERN_PIECES_BY_GARMENT['oversized-tee'];
    const newProj: ProjectState = {
      ...DEFAULT_PROJECT,
      id: 'project-' + Date.now(),
      name: `${garmentId.toUpperCase().replace('-', ' ')} DESIGN`,
      garment: garmentId,
      activeRegion: pieces.some((p) => p.id === 'front') ? 'front' : pieces[0]?.id || 'front',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      elements: DEFAULT_PROJECT.elements.map((el) => ({
        ...el,
        regionId: 'front',
      })),
      selectedElementId: DEFAULT_PROJECT.elements[0]?.id || null,
    };
    setProject(newProj);
    setHistory([newProj]);
    setHistoryIndex(0);
    setViewState('studio');
  };

  const handleChangeGarmentInStudio = (garmentId: GarmentType) => {
    const pieces = PATTERN_PIECES_BY_GARMENT[garmentId] || PATTERN_PIECES_BY_GARMENT['oversized-tee'];
    const validPieceIds = new Set(pieces.map((p) => p.id));

    // Remap any elements on pieces that don't exist on the new garment to 'front'
    const updatedElements = project.elements.map((el) => {
      if (!validPieceIds.has(el.regionId)) {
        return { ...el, regionId: 'front' as PatternRegionId };
      }
      return el;
    });

    handleUpdateProject({
      garment: garmentId,
      activeRegion: validPieceIds.has(project.activeRegion)
        ? project.activeRegion
        : pieces.some((p) => p.id === 'front')
        ? 'front'
        : pieces[0]?.id || 'front',
      elements: updatedElements,
    });
  };

  const handleLoadProject = (loaded: ProjectState) => {
    setProject(loaded);
    setHistory([loaded]);
    setHistoryIndex(0);
    setViewState('studio');
  };

  // Focus 3D camera to correspond with selected 2D pattern piece
  const handleFocusCameraToRegion = (regionId: PatternRegionId) => {
    const pieces =
      PATTERN_PIECES_BY_GARMENT[project.garment] || PATTERN_PIECES_BY_GARMENT['oversized-tee'];
    const piece = pieces.find((p) => p.id === regionId);
    if (piece && viewportRef.current) {
      setActiveCameraPreset(piece.cameraAngle);
      viewportRef.current.setCameraPreset(piece.cameraAngle);
    }
  };

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+S, Delete, Ctrl+D)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewState !== 'studio') return;
      const targetTag = (e.target as HTMLElement).tagName;
      const isInput = targetTag === 'INPUT' || targetTag === 'TEXTAREA';

      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        if (project.selectedElementId) {
          const selected = project.elements.find((el) => el.id === project.selectedElementId);
          if (selected) {
            const duplicated = {
              ...selected,
              id: 'element-' + Date.now(),
              name: selected.name + ' (Copy)',
              x: selected.x + 2,
              y: selected.y + 2,
              zIndex: project.elements.length + 1,
            };
            handleUpdateProject({
              elements: [...project.elements, duplicated],
              selectedElementId: duplicated.id,
            });
          }
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!isInput && project.selectedElementId) {
          e.preventDefault();
          handleUpdateProject({
            elements: project.elements.filter((el) => el.id !== project.selectedElementId),
            selectedElementId: null,
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, history, project, viewState]);

  // If in Dashboard view, render the GarmentSelectionDashboard
  if (viewState === 'dashboard') {
    return (
      <GarmentSelectionDashboard
        onSelectGarment={handleSelectGarmentFromDashboard}
        onOpenProject={handleLoadProject}
        onNewBlankProject={handleNewProject}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0B0D12] text-[#F3F4F6]">
      {/* 1. Top Navigation */}
      <TopNav
        project={project}
        onUpdateProject={(updates) => handleUpdateProject(updates, false)}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSave={handleSave}
        onOpenProjectsModal={() => setIsProjectModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onReturnToDashboard={() => setViewState('dashboard')}
        onChangeGarment={handleChangeGarmentInStudio}
        isSaving={isSaving}
      />

      {/* 2. Main Studio Workspace: 2D Pattern Editor + 3D Viewport + Properties Panel */}
      <main className="flex-1 flex overflow-hidden relative min-h-0">
        {/* Center Workspace Panels */}
        <section ref={workspaceRef} className="flex-1 h-full relative overflow-hidden flex min-w-0">
          {/* A. 2D FLAT GARMENT EDITOR */}
          {(project.viewMode === 'split' || project.viewMode === '2d-only') && (
            <div
              style={project.viewMode === 'split' ? { width: `${splitRatio}%` } : undefined}
              className={`h-full relative overflow-hidden min-w-0 ${
                project.viewMode === 'split' ? 'shrink-0' : 'w-full'
              }`}
            >
              <PatternEditor2D
                project={project}
                onUpdateProject={handleUpdateProject}
                onFocusCameraToRegion={handleFocusCameraToRegion}
              />
            </div>
          )}

          {/* ADJUSTABLE SPLIT-VIEW DIVIDER */}
          {project.viewMode === 'split' && (
            <div
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize 2D & 3D panels"
              onMouseDown={(e) => {
                e.preventDefault();
                setIsDraggingDivider(true);
              }}
              className={`w-1.5 h-full shrink-0 cursor-col-resize flex items-center justify-center transition-colors z-20 border-x border-[#292E3A] ${
                isDraggingDivider
                  ? 'bg-[#8B5CF6]'
                  : 'bg-[#171A23] hover:bg-[#8B5CF6]/60'
              }`}
            >
              <div className="w-0.5 h-8 rounded-full bg-[#626978]" />
            </div>
          )}

          {/* B. REAL-TIME 3D GARMENT PREVIEW */}
          {(project.viewMode === 'split' || project.viewMode === '3d-only') && (
            <div
              style={project.viewMode === 'split' ? { width: `calc(${100 - splitRatio}% - 6px)` } : undefined}
              className={`h-full relative overflow-hidden flex flex-col min-w-0 ${
                project.viewMode === 'split' ? 'flex-1' : 'w-full'
              }`}
            >
              <ThreeGarmentViewer
                ref={viewportRef}
                project={project}
                onUpdateProject={handleUpdateProject}
                activeCameraPreset={activeCameraPreset}
              />
            </div>
          )}
        </section>

        {/* Right Sidebar: Properties & Layer Manager */}
        <PropertiesPanel
          project={project}
          onUpdateProject={handleUpdateProject}
          onFocusCameraToRegion={handleFocusCameraToRegion}
        />
      </main>

      {/* 3. Bottom Toolbar */}
      <BottomToolbar
        activeCameraPreset={activeCameraPreset}
        onSelectCameraPreset={(preset) => {
          setActiveCameraPreset(preset);
          if (viewportRef.current) {
            viewportRef.current.setCameraPreset(preset);
          }
        }}
        onZoom={(delta) => {
          if (viewportRef.current) {
            viewportRef.current.zoom(delta);
          }
        }}
        autoRotate={project.autoRotate}
        onToggleAutoRotate={() =>
          handleUpdateProject({ autoRotate: !project.autoRotate }, false)
        }
        onOpenExportModal={() => setIsExportModalOpen(true)}
      />

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        viewportRef={viewportRef}
        project={project}
      />

      {/* Saved Projects Modal */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onLoadProject={handleLoadProject}
        onNewProject={handleNewProject}
        currentProjectId={project.id}
      />
    </div>
  );
}

export default App;
