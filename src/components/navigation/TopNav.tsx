import React, { useState } from 'react';
import { ProjectState, GarmentType } from '../../types';
import { GARMENTS } from '../../constants/presets';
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
  ChevronDown,
  Shirt,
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
  onReturnToDashboard: () => void;
  onChangeGarment: (garment: GarmentType) => void;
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
  onChangeGarment,
  isSaving,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(project.name);
  const [isGarmentMenuOpen, setIsGarmentMenuOpen] = useState(false);

  const activeGarment = GARMENTS.find((g) => g.id === project.garment) || GARMENTS[0];

  const handleSaveTitle = () => {
    if (tempTitle.trim()) {
      onUpdateProject({ name: tempTitle.trim() });
    } else {
      setTempTitle(project.name);
    }
    setIsEditingTitle(false);
  };

  return (
    <header className="h-14 border-b border-[#292E3A] bg-[#171A23] flex items-center justify-between px-5 select-none z-30 shrink-0">
      {/* Left: Brand Wordmark, Back to Dashboard & Change Garment */}
      <div className="flex items-center gap-4">
        {/* Back to Dashboard Button */}
        <button
          onClick={onReturnToDashboard}
          title="Return to Garment Catalog Dashboard"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#292E3A] text-xs font-mono font-semibold text-[#F3F4F6] bg-[#1E222D] hover:bg-[#292E3A] transition-all shadow-subtle"
        >
          <LayoutGrid size={13} />
          <span>← DASHBOARD</span>
        </button>

        <div className="h-4 w-[1px] bg-[#E4E4E7]" />

        {/* Change Garment Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsGarmentMenuOpen(!isGarmentMenuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#292E3A] bg-[#171A23] text-xs font-mono font-semibold text-[#F3F4F6] hover:bg-[#1E222D] transition-all shadow-subtle"
          >
            <Shirt size={13} />
            <span>{activeGarment.name}</span>
            <span className="text-[10px] text-[#9CA3AF] bg-[#1E222D] px-1.5 py-0.5 rounded border border-[#292E3A]">
              {activeGarment.gsm}
            </span>
            <ChevronDown size={12} className="text-[#9CA3AF]" />
          </button>

          {isGarmentMenuOpen && (
            <div className="absolute top-full left-0 mt-1.5 w-64 bg-[#171A23] rounded-xl border border-[#292E3A] shadow-float p-1.5 z-50 flex flex-col gap-1">
              <span className="text-[10px] font-mono uppercase text-[#9CA3AF] px-2.5 py-1 font-bold">
                Switch 3D Garment
              </span>
              {GARMENTS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    onChangeGarment(g.id);
                    setIsGarmentMenuOpen(false);
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-mono text-left transition-all ${
                    g.id === project.garment
                      ? 'bg-[#8B5CF6] text-white font-bold'
                      : 'text-[#F3F4F6] hover:bg-[#1E222D]'
                  }`}
                >
                  <div className="flex flex-col">
                    <span>{g.name}</span>
                    <span
                      className={`text-[10px] ${
                        g.id === project.garment ? 'text-[#D4D4D8]' : 'text-[#9CA3AF]'
                      }`}
                    >
                      {g.fit}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      g.id === project.garment
                        ? 'bg-[#171A23]/20 text-white'
                        : 'bg-[#1E222D] text-[#9CA3AF]'
                    }`}
                  >
                    {g.gsm}
                  </span>
                </button>
              ))}
            </div>
          )}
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
                className="font-mono text-xs font-semibold px-2 py-1 border border-black rounded outline-none w-52 text-[#F3F4F6]"
              />
              <button
                onClick={handleSaveTitle}
                className="p-1 hover:bg-[#1E222D] rounded text-emerald-600"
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
              className="flex items-center gap-2 hover:bg-[#1E222D] px-2 py-1 rounded transition-colors group"
            >
              <span className="font-mono text-xs font-semibold text-[#F3F4F6]">
                {project.name}
              </span>
              <Edit2
                size={11}
                className="text-[#626978] opacity-0 group-hover:opacity-100 transition-opacity"
              />
            </button>
          )}
        </div>
      </div>

      {/* Center: Split View Controls & History Controls */}
      <div className="flex items-center gap-3">
        {/* Undo / Redo */}
        <div className="flex items-center border border-[#292E3A] rounded-lg p-0.5 bg-[#1E222D]">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded hover:bg-[#171A23] text-[#F3F4F6] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <Undo2 size={14} />
          </button>
          <div className="h-3 w-[1px] bg-[#E4E4E7] my-auto" />
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded hover:bg-[#171A23] text-[#F3F4F6] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <Redo2 size={14} />
          </button>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center border border-[#292E3A] rounded-lg p-0.5 bg-[#1E222D]">
          <button
            onClick={() => onUpdateProject({ viewMode: 'split' })}
            title="Split 2D / 3D View"
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono font-medium transition-all ${
              project.viewMode === 'split'
                ? 'bg-[#171A23] shadow-subtle text-[#F3F4F6]'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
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
                ? 'bg-[#171A23] shadow-subtle text-[#F3F4F6]'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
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
                ? 'bg-[#171A23] shadow-subtle text-[#F3F4F6]'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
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
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#292E3A] text-xs font-mono font-medium text-[#F3F4F6] hover:bg-[#1E222D] transition-all shadow-subtle"
        >
          <FolderOpen size={13} />
          <span className="hidden sm:inline">PROJECTS</span>
        </button>

        <button
          onClick={onSave}
          disabled={isSaving}
          title="Save Project (Ctrl+S)"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#292E3A] text-xs font-mono font-medium text-[#F3F4F6] hover:bg-[#1E222D] transition-all shadow-subtle disabled:opacity-50"
        >
          <Save size={13} />
          <span>{isSaving ? 'SAVED' : 'SAVE'}</span>
        </button>

        <button
          onClick={onOpenExportModal}
          title="Open Export Studio"
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#8B5CF6] text-white text-xs font-mono font-semibold hover:bg-[#A78BFA] transition-all shadow-subtle"
        >
          <Download size={13} />
          <span>EXPORT STUDIO</span>
        </button>
      </div>
    </header>
  );
};
