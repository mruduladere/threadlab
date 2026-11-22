import React, { useState, useEffect } from 'react';
import { GarmentType, ProjectState } from '../../types';
import { GARMENTS, PATTERN_PIECES_BY_GARMENT, DEFAULT_PROJECT } from '../../constants/presets';
import { getStoredProjects, deleteProjectFromStorage } from '../../utils/storage';
import {
  Sparkles,
  Search,
  ArrowRight,
  FolderOpen,
  Clock,
  Layers,
  Trash2,
  Plus,
  Shirt,
} from 'lucide-react';

interface Props {
  onSelectGarment: (garmentId: GarmentType) => void;
  onOpenProject: (project: ProjectState) => void;
  onNewBlankProject: () => void;
}

export const GarmentSelectionDashboard: React.FC<Props> = ({
  onSelectGarment,
  onOpenProject,
  onNewBlankProject,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'tee' | 'fleece'>('all');
  const [recentProjects, setRecentProjects] = useState<ProjectState[]>([]);

  // Load recent projects from local storage
  const loadRecent = async () => {
    try {
      const stored = await getStoredProjects();
      setRecentProjects(stored.sort((a: ProjectState, b: ProjectState) => (b.updatedAt || 0) - (a.updatedAt || 0)));
    } catch (err) {
      console.warn('Failed to load recent projects:', err);
    }
  };

  useEffect(() => {
    loadRecent();
  }, []);

  const handleDeleteProject = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this saved project?')) {
      await deleteProjectFromStorage(id);
      loadRecent();
    }
  };

  // Filter garments
  const filteredGarments = GARMENTS.filter((g) => {
    const matchesCat = selectedCategory === 'all' || g.category === selectedCategory;
    const matchesSearch =
      g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.fit.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-screen w-full bg-[#F6F6F7] text-[#09090B] flex flex-col overflow-y-auto">
      {/* Top Navbar */}
      <header className="h-16 border-b border-[#E4E4E7] bg-white px-8 flex items-center justify-between sticky top-0 z-30 shadow-subtle">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-mono font-bold text-base tracking-tighter">
            TL
          </div>
          <span className="font-mono text-base font-bold tracking-widest text-[#09090B]">
            THREADLAB
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#F4F4F6] text-[10px] font-mono font-semibold text-[#71717A] border border-[#E4E4E7]">
            3D MOCKUP STUDIO
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onNewBlankProject}
            className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg text-xs font-mono font-semibold hover:bg-[#27272A] transition-all shadow-subtle"
          >
            <Plus size={14} />
            <span>NEW DESIGN</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 flex flex-col gap-12">
        {/* Hero Section */}
        <div className="flex flex-col gap-4 text-left">
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider text-[#71717A] uppercase">
            <Sparkles size={14} className="text-black" />
            <span>APPAREL CUSTOMIZATION & 2D-TO-3D PRINT STUDIO</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#09090B]">
            What are we designing today?
          </h1>
          <p className="text-sm md:text-base text-[#71717A] max-w-2xl font-normal leading-relaxed">
            Select a genuine 3D garment silhouette to edit designs on flat 2D pattern pieces with live, UV-accurate 3D preview and 300 DPI print-ready exports.
          </p>

          {/* Search & Category Filter Controls */}
          <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            {/* Category Pills */}
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#E4E4E7] shadow-subtle w-fit">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-black text-white shadow-subtle'
                    : 'text-[#71717A] hover:text-[#09090B]'
                }`}
              >
                ALL GARMENTS
              </button>
              <button
                onClick={() => setSelectedCategory('tee')}
                className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                  selectedCategory === 'tee'
                    ? 'bg-black text-white shadow-subtle'
                    : 'text-[#71717A] hover:text-[#09090B]'
                }`}
              >
                T-SHIRTS
              </button>
              <button
                onClick={() => setSelectedCategory('fleece')}
                className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                  selectedCategory === 'fleece'
                    ? 'bg-black text-white shadow-subtle'
                    : 'text-[#71717A] hover:text-[#09090B]'
                }`}
              >
                HOODIES & SWEATS
              </button>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[280px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
              <input
                type="text"
                placeholder="Search silhouettes, fits, GSM..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-[#E4E4E7] rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition-all"
              />
            </div>
          </div>
        </div>

        {/* Garment Catalog Grid */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono font-bold tracking-widest text-[#71717A] uppercase">
              GARMENT CATALOG ({filteredGarments.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredGarments.map((garment) => {
              const pieces = PATTERN_PIECES_BY_GARMENT[garment.id] || [];

              return (
                <div
                  key={garment.id}
                  onClick={() => onSelectGarment(garment.id)}
                  className="group bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden flex flex-col justify-between hover:border-black hover:shadow-elevation transition-all duration-300 cursor-pointer"
                >
                  {/* Card Visual Header / Preview */}
                  <div className="relative h-56 bg-[#F9F9FA] flex flex-col items-center justify-center p-6 border-b border-[#E4E4E7] group-hover:bg-[#F4F4F6] transition-colors">
                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-white text-[10px] font-mono font-bold border border-[#E4E4E7] text-[#09090B]">
                        {garment.gsm}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[10px] font-mono font-bold text-emerald-700 border border-emerald-200">
                        {garment.badge}
                      </span>
                    </div>

                    {/* Garment Vector Silhouette Representation */}
                    <div className="w-28 h-32 flex items-center justify-center text-[#27272A] group-hover:scale-105 transition-transform duration-300">
                      {garment.id.includes('hoodie') ? (
                        <svg viewBox="0 0 100 120" className="w-full h-full fill-current opacity-85">
                          {/* Hood */}
                          <path d="M 38 12 Q 50 2 62 12 Q 68 24 64 36 L 36 36 Q 32 24 38 12 Z" fill="#18181B" />
                          {/* Torso */}
                          <path d="M 32 36 L 68 36 L 78 52 L 68 54 L 66 100 L 34 100 L 32 54 L 22 52 Z" fill="#27272A" />
                          {/* Kangaroo Pocket */}
                          <path d="M 40 76 L 60 76 L 64 88 L 36 88 Z" fill="#3F3F46" />
                          {/* Long Sleeves */}
                          <path d="M 22 52 L 10 90 L 18 92 L 32 54 Z" fill="#18181B" />
                          <path d="M 78 52 L 90 90 L 82 92 L 68 54 Z" fill="#18181B" />
                        </svg>
                      ) : garment.id.includes('sweat') ? (
                        <svg viewBox="0 0 100 120" className="w-full h-full fill-current opacity-85">
                          {/* Collar */}
                          <ellipse cx="50" cy="28" rx="14" ry="6" fill="#18181B" />
                          {/* Torso */}
                          <path d="M 34 32 L 66 32 L 78 48 L 68 50 L 66 98 L 34 98 L 32 50 L 22 48 Z" fill="#27272A" />
                          {/* Long Sleeves */}
                          <path d="M 22 48 L 10 86 L 18 88 L 32 50 Z" fill="#18181B" />
                          <path d="M 78 48 L 90 86 L 82 88 L 68 50 Z" fill="#18181B" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 100 120" className="w-full h-full fill-current opacity-85">
                          {/* Collar */}
                          <path d="M 38 24 Q 50 32 62 24 L 60 22 Q 50 28 40 22 Z" fill="#18181B" />
                          {/* T-Shirt Body */}
                          <path d="M 36 24 L 64 24 L 84 40 L 74 48 L 66 44 L 65 98 L 35 98 L 34 44 L 26 48 L 16 40 Z" fill="#27272A" />
                        </svg>
                      )}
                    </div>

                    <span className="text-[11px] font-mono font-medium text-[#71717A] mt-2">
                      {garment.fit}
                    </span>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 flex flex-col gap-4 flex-1 justify-between">
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-mono text-base font-bold text-[#09090B] tracking-tight group-hover:text-black">
                        {garment.name}
                      </h3>
                      <p className="text-xs text-[#71717A] leading-relaxed">
                        {garment.subtitle}
                      </p>
                    </div>

                    {/* Customizable Pattern Regions */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-mono uppercase text-[#A1A1AA] font-semibold">
                        Customizable Pieces ({pieces.length})
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {pieces.map((p) => (
                          <span
                            key={p.id}
                            className="px-2 py-0.5 rounded-md bg-[#F4F4F6] text-[10px] font-mono text-[#52525B] border border-[#E4E4E7]"
                          >
                            {p.shortCode}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => onSelectGarment(garment.id)}
                      className="w-full mt-2 py-2.5 px-4 bg-[#F4F4F6] group-hover:bg-black text-[#09090B] group-hover:text-white rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-sm"
                    >
                      <span>START DESIGNING</span>
                      <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Projects Section */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderOpen size={16} className="text-[#09090B]" />
              <h2 className="text-xs font-mono font-bold tracking-widest text-[#71717A] uppercase">
                SAVED PROJECTS ({recentProjects.length})
              </h2>
            </div>
            {recentProjects.length > 0 && (
              <span className="text-xs font-mono text-[#A1A1AA]">
                Stored locally in browser
              </span>
            )}
          </div>

          {recentProjects.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#D4D4D8] p-8 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-10 h-10 rounded-full bg-[#F4F4F6] flex items-center justify-center text-[#71717A]">
                <Shirt size={20} />
              </div>
              <div className="flex flex-col gap-1">
                <h4 className="font-mono text-sm font-bold text-[#09090B]">No Saved Projects Yet</h4>
                <p className="text-xs text-[#71717A] max-w-sm">
                  Choose a garment above to create your first design. Your work will automatically save locally.
                </p>
              </div>
              <button
                onClick={onNewBlankProject}
                className="mt-2 px-4 py-2 bg-black text-white rounded-lg text-xs font-mono font-semibold hover:bg-[#27272A] transition-all"
              >
                Create First Design
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentProjects.map((p) => {
                const garmentConfig = GARMENTS.find((g) => g.id === p.garment);
                const dateStr = new Date(p.updatedAt || p.createdAt || Date.now()).toLocaleDateString(
                  undefined,
                  { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                );

                return (
                  <div
                    key={p.id}
                    onClick={() => onOpenProject(p)}
                    className="group bg-white rounded-xl border border-[#E4E4E7] p-5 flex items-center justify-between hover:border-black hover:shadow-subtle transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className="w-10 h-10 rounded-lg border border-[#E4E4E7] flex items-center justify-center shrink-0 shadow-inner"
                        style={{ backgroundColor: p.garmentColor || '#18181B' }}
                      >
                        <Shirt
                          size={18}
                          className={p.garmentColor === '#FFFFFF' ? 'text-black' : 'text-white'}
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <h4 className="font-mono text-xs font-bold text-[#09090B] group-hover:text-black">
                          {p.name || 'Untitled Mockup'}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-[#71717A]">
                          <span>{garmentConfig?.name || p.garment}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Layers size={10} />
                            {p.elements?.length || 0} layers
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[#A1A1AA] hidden sm:inline">
                        {dateStr}
                      </span>
                      <button
                        onClick={(e) => handleDeleteProject(e, p.id)}
                        title="Delete project"
                        className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#E4E4E7] bg-white py-6 px-8 flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-[#71717A] gap-4">
        <div>THREADLAB v2.0 • Genuine 3D Apparel Mockup Studio</div>
        <div className="flex items-center gap-4">
          <span>Zero Paid Dependencies</span>
          <span>•</span>
          <span>Authentic 300 DPI Exports</span>
        </div>
      </footer>
    </div>
  );
};
