import React, { useState } from 'react';
import { ProjectState } from '../../types';
import {
  Undo2,
  Redo2,
  Save,
  Download,
  FolderOpen,
  Edit2,
  Check,
  Columns,
  Square,
  Box,
  LayoutGrid,
} from 'lucide-react';

interface Props {
  project: ProjectState;
  onUpdateProject: (updates: Partial<ProjectState>) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onOpenProjectsModal: () => void;
  onOpenExportModal: () => void;
  onReturnToDashboard?: () => void;
  isSaving: boolean;
}

export const TopNav: React.FC<Props> = ({
  project,
  onUpdateProject,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  onOpenProjectsModal,
  onOpenExportModal,
  onReturnToDashboard,
  isSaving,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(project.name);

  const handleSaveTitle = () => {
    if (tempTitle.trim()) {
      onUpdateProject({ name: tempTitle.trim() });
    } else {
      setTempTitle(project.name);
    }
    setIsEditingTitle(false);
  };

  return (
    <header className="h-14 border-b border-[#E4E4E7] bg-white flex items-center justify-between px-5 select-none z-30 shrink-0">
      {/* Left: Brand Wordmark, Dashboard return & Editable Title */}
      <div className="flex items-center gap-5">
        {onReturnToDashboard && (
          <button
            onClick={onReturnToDashboard}
            title="Return to Garment Catalog Dashboard"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-mono font-semibold text-[#71717A] hover:text-[#09090B] hover:bg-[#F4F4F6] transition-all"
          >
            <LayoutGrid size={13} />
            <span>CATALOG</span>
          </button>
        )}

        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-black text-white flex items-center justify-center rounded-sm font-black text-sm tracking-tighter">
            TL
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-[15px] tracking-[0.22em] text-[#09090B] font-mono leading-none">
              THREADLAB
            </span>
            <span className="text-[9px] font-mono tracking-widest text-[#71717A] mt-0.5">
              3D STUDIO
            </span>
          </div>
        </div>

        <div className="h-4 w-[1px] bg-[#E4E4E7]" />

        {/* Project Name editable */}
        <div className="flex items-center gap-2">
          {isEditingTitle ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTitle();
                  if (e.key === 'Escape') {
                    setTempTitle(project.name);
                    setIsEditingTitle(false);
                  }
                }}
                autoFocus
                className="font-mono text-xs font-semibold px-2 py-1 border border-black rounded outline-none w-52 text-[#09090B]"
              />
              <button
                onClick={handleSaveTitle}
                className="p-1 hover:bg-[#F4F4F6] rounded text-emerald-600"
              >
                <Check size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setTempTitle(project.name);
                setIsEditingTitle(true);
              }}
              className="flex items-center gap-2 hover:bg-[#F4F4F6] px-2 py-1 rounded transition-colors group"
            >
              <span className="font-mono text-xs font-semibold text-[#09090B]">
                {project.name}
              </span>
              <Edit2
                size={11}
                className="text-[#A1A1AA] opacity-0 group-hover:opacity-100 transition-opacity"
              />
            </button>
          )}
        </div>
      </div>

      {/* Center: Split View Controls & History Controls */}
      <div className="flex items-center gap-3">
        {/* Undo / Redo */}
        <div className="flex items-center border border-[#E4E4E7] rounded-lg p-0.5 bg-[#F4F4F6]">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded hover:bg-white text-[#09090B] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <Undo2 size={14} />
          </button>
          <div className="h-3 w-[1px] bg-[#E4E4E7] my-auto" />
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded hover:bg-white text-[#09090B] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <Redo2 size={14} />
          </button>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center border border-[#E4E4E7] rounded-lg p-0.5 bg-[#F4F4F6]">
          <button
            onClick={() => onUpdateProject({ viewMode: 'split' })}
            title="Split 2D / 3D View"
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono font-medium transition-all ${
              project.viewMode === 'split'
                ? 'bg-white shadow-subtle text-[#09090B]'
                : 'text-[#71717A] hover:text-[#09090B]'
            }`}
          >
            <Columns size={12} />
            <span className="hidden md:inline">SPLIT</span>
          </button>

          <button
            onClick={() => onUpdateProject({ viewMode: '2d-only' })}
            title="2D Pattern Only"
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono font-medium transition-all ${
              project.viewMode === '2d-only'
                ? 'bg-white shadow-subtle text-[#09090B]'
                : 'text-[#71717A] hover:text-[#09090B]'
            }`}
          >
            <Square size={12} />
            <span className="hidden md:inline">2D PATTERN</span>
          </button>

          <button
            onClick={() => onUpdateProject({ viewMode: '3d-only' })}
            title="3D Viewport Only"
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono font-medium transition-all ${
              project.viewMode === '3d-only'
                ? 'bg-white shadow-subtle text-[#09090B]'
                : 'text-[#71717A] hover:text-[#09090B]'
            }`}
          >
            <Box size={12} />
            <span className="hidden md:inline">3D VIEW</span>
          </button>
        </div>
      </div>

      {/* Right: Project Management & Export Studio */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenProjectsModal}
          title="Open Saved Projects"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-mono font-medium text-[#09090B] hover:bg-[#F4F4F6] transition-all shadow-subtle"
        >
          <FolderOpen size={13} />
          <span className="hidden sm:inline">PROJECTS</span>
        </button>

        <button
          onClick={onSave}
          disabled={isSaving}
          title="Save Project (Ctrl+S)"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-mono font-medium text-[#09090B] hover:bg-[#F4F4F6] transition-all shadow-subtle disabled:opacity-50"
        >
          <Save size={13} />
          <span>{isSaving ? 'SAVED' : 'SAVE'}</span>
        </button>

        <button
          onClick={onOpenExportModal}
          title="Open Export Studio"
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-black text-white text-xs font-mono font-semibold hover:bg-[#27272A] transition-all shadow-subtle"
        >
          <Download size={13} />
          <span>EXPORT STUDIO</span>
        </button>
      </div>
    </header>
  );
};
