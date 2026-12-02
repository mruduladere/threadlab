import React, { useState, useEffect } from 'react';
import { GarmentType, ProjectState } from '../../types';
import { GARMENTS, PATTERN_PIECES_BY_GARMENT, DEFAULT_PROJECT } from '../../constants/presets';
import { getStoredProjects, deleteProjectFromStorage } from '../../utils/storage';
import { GarmentCard3DPreview } from './GarmentCard3DPreview';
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
  const [previewGarmentColor, setPreviewGarmentColor] = useState<string>('#FFFFFF');
  const [previewBgColor, setPreviewBgColor] = useState<string>('#0B0D12');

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
    <div className="min-h-screen w-full bg-[#0B0D12] text-[#F3F4F6] flex flex-col overflow-y-auto">
      {/* Top Navbar */}
      <header className="h-16 border-b border-[#292E3A] bg-[#171A23] px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#8B5CF6] text-white flex items-center justify-center font-mono font-bold text-base tracking-tighter">
            TL
          </div>
          <span className="font-mono text-base font-bold tracking-widest text-[#F3F4F6]">
            THREADLAB
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#1E222D] text-[10px] font-mono font-semibold text-[#9CA3AF] border border-[#292E3A]">
            3D MOCKUP STUDIO
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onNewBlankProject}
            className="flex items-center gap-2 px-4 py-2 bg-[#8B5CF6] text-white rounded-lg text-xs font-mono font-semibold hover:bg-[#A78BFA] transition-all"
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
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider text-[#9CA3AF] uppercase">
            <Sparkles size={14} className="text-[#8B5CF6]" />
            <span>APPAREL CUSTOMIZATION &amp; 2D-TO-3D PRINT STUDIO</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
            What are we designing today?
          </h1>
          <p className="text-sm md:text-base text-[#9CA3AF] max-w-2xl font-normal leading-relaxed">
            Select a genuine 3D garment silhouette to edit designs on flat 2D pattern pieces with live, UV-accurate 3D preview and 300 DPI print-ready exports.
          </p>

          {/* Independent 3D Garment & Viewport Background Colour Controls */}
          <div className="mt-2 flex flex-wrap items-center gap-4 bg-[#171A23] border border-[#292E3A] rounded-xl p-3">
            {/* A. Garment Colour */}
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono font-bold text-[#9CA3AF] uppercase">Garment:</span>
              <input
                type="color"
                aria-label="Garment Colour Picker"
                value={previewGarmentColor}
                onChange={(e) => setPreviewGarmentColor(e.target.value)}
                className="w-6 h-6 rounded cursor-pointer bg-transparent border border-[#292E3A]"
              />
              <input
                type="text"
                aria-label="Garment Colour Hex"
                value={previewGarmentColor}
                onChange={(e) => setPreviewGarmentColor(e.target.value)}
                className="w-20 px-2 py-1 rounded bg-[#1E222D] border border-[#292E3A] text-[11px] font-mono text-[#F3F4F6]"
              />
              <div className="flex items-center gap-1">
                {[
                  { label: 'White', hex: '#FFFFFF' },
                  { label: 'Black', hex: '#111111' },
                  { label: 'Grey', hex: '#6B7280' },
                  { label: 'Red', hex: '#DC2626' },
                  { label: 'Blue', hex: '#2563EB' },
                  { label: 'Green', hex: '#16A34A' },
                ].map((c) => (
                  <button
                    key={c.hex}
                    title={c.label}
                    onClick={() => setPreviewGarmentColor(c.hex)}
                    className={`w-5 h-5 rounded-full border transition-transform ${
                      previewGarmentColor.toLowerCase() === c.hex.toLowerCase()
                        ? 'border-[#8B5CF6] scale-110 ring-1 ring-[#8B5CF6]'
                        : 'border-[#292E3A]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="h-5 w-[1px] bg-[#292E3A] hidden sm:block" />

            {/* B. 3D Background Colour */}
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono font-bold text-[#9CA3AF] uppercase">3D Background:</span>
              <input
                type="color"
                aria-label="3D Background Colour Picker"
                value={previewBgColor}
                onChange={(e) => setPreviewBgColor(e.target.value)}
                className="w-6 h-6 rounded cursor-pointer bg-transparent border border-[#292E3A]"
              />
              <input
                type="text"
                aria-label="3D Background Colour Hex"
                value={previewBgColor}
                onChange={(e) => setPreviewBgColor(e.target.value)}
                className="w-20 px-2 py-1 rounded bg-[#1E222D] border border-[#292E3A] text-[11px] font-mono text-[#F3F4F6]"
              />
              <div className="flex items-center gap-1">
                {[
                  { label: 'Near-Black', hex: '#0B0D12' },
                  { label: 'Charcoal', hex: '#1E222D' },
                  { label: 'Light Grey', hex: '#E5E7EB' },
                  { label: 'White', hex: '#FFFFFF' },
                ].map((c) => (
                  <button
                    key={c.hex}
                    title={c.label}
                    onClick={() => setPreviewBgColor(c.hex)}
                    className={`w-5 h-5 rounded-full border transition-transform ${
                      previewBgColor.toLowerCase() === c.hex.toLowerCase()
                        ? 'border-[#8B5CF6] scale-110 ring-1 ring-[#8B5CF6]'
                        : 'border-[#292E3A]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
              <button
                onClick={() => {
                  setPreviewGarmentColor('#FFFFFF');
                  setPreviewBgColor('#0B0D12');
                }}
                className="px-2 py-1 rounded bg-[#1E222D] border border-[#292E3A] text-[10px] font-mono text-[#9CA3AF] hover:text-[#F3F4F6] hover:border-[#8B5CF6]"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Search & Category Filter Controls */}
          <div className="mt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            {/* Category Pills */}
            <div className="flex items-center gap-1.5 bg-[#171A23] p-1 rounded-xl border border-[#292E3A] w-fit">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                ALL GARMENTS
              </button>
              <button
                onClick={() => setSelectedCategory('tee')}
                className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                  selectedCategory === 'tee'
                    ? 'bg-[#8B5CF6] text-white shadow-subtle'
                    : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                T-SHIRTS
              </button>
              <button
                onClick={() => setSelectedCategory('fleece')}
                className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                  selectedCategory === 'fleece'
                    ? 'bg-[#8B5CF6] text-white shadow-subtle'
                    : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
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
                className="w-full pl-9 pr-4 py-2 bg-[#171A23] border border-[#292E3A] rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition-all"
              />
            </div>
          </div>
        </div>

        {/* Garment Catalog Grid */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono font-bold tracking-widest text-[#9CA3AF] uppercase">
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
                  className="group bg-[#171A23] rounded-2xl border border-[#292E3A] overflow-hidden flex flex-col justify-between hover:border-black hover:shadow-elevation transition-all duration-300 cursor-pointer"
                >
                  {/* Card Visual Header / Preview */}
                  <div className="relative h-56 bg-[#11141C] flex flex-col items-center justify-center border-b border-[#292E3A] overflow-hidden">
                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 pointer-events-none">
                      <span className="px-2 py-0.5 rounded-full bg-[#171A23]/90 text-[10px] font-mono font-bold border border-[#292E3A] text-[#F3F4F6]">
                        {garment.gsm}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-none">
                      <span className="px-2 py-0.5 rounded-full bg-[#8B5CF6]/15 text-[10px] font-mono font-bold text-[#A78BFA] border border-[#8B5CF6]/40">
                        {garment.badge}
                      </span>
                    </div>

                    {/* Genuine Interactive 3D Garment Model Preview */}
                    <div className="w-full h-full">
                      <GarmentCard3DPreview
                        garmentId={garment.id}
                        color={previewGarmentColor}
                        bgColor={previewBgColor}
                      />
                    </div>

                    <span className="absolute bottom-2.5 left-3 z-10 text-[10px] font-mono font-medium text-[#9CA3AF] bg-[#171A23]/85 px-2 py-0.5 rounded border border-[#292E3A] pointer-events-none">
                      {garment.fit}
                    </span>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 flex flex-col gap-4 flex-1 justify-between">
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-mono text-base font-bold text-[#F3F4F6] tracking-tight group-hover:text-black">
                        {garment.name}
                      </h3>
                      <p className="text-xs text-[#9CA3AF] leading-relaxed">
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
                            className="px-2 py-0.5 rounded-md bg-[#1E222D] text-[10px] font-mono text-[#52525B] border border-[#292E3A]"
                          >
                            {p.shortCode}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => onSelectGarment(garment.id)}
                      className="w-full mt-2 py-2.5 px-4 bg-[#1E222D] group-hover:bg-black text-[#F3F4F6] group-hover:text-white rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-sm"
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
              <FolderOpen size={16} className="text-[#F3F4F6]" />
              <h2 className="text-xs font-mono font-bold tracking-widest text-[#9CA3AF] uppercase">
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
            <div className="bg-[#171A23] rounded-2xl border border-dashed border-[#D4D4D8] p-8 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-10 h-10 rounded-full bg-[#1E222D] flex items-center justify-center text-[#9CA3AF]">
                <Shirt size={20} />
              </div>
              <div className="flex flex-col gap-1">
                <h4 className="font-mono text-sm font-bold text-[#F3F4F6]">No Saved Projects Yet</h4>
                <p className="text-xs text-[#9CA3AF] max-w-sm">
                  Choose a garment above to create your first design. Your work will automatically save locally.
                </p>
              </div>
              <button
                onClick={onNewBlankProject}
                className="mt-2 px-4 py-2 bg-[#8B5CF6] text-white rounded-lg text-xs font-mono font-semibold hover:bg-[#A78BFA] transition-all"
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
                    className="group bg-[#171A23] rounded-xl border border-[#292E3A] p-5 flex items-center justify-between hover:border-black hover:shadow-subtle transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className="w-10 h-10 rounded-lg border border-[#292E3A] flex items-center justify-center shrink-0 shadow-inner"
                        style={{ backgroundColor: p.garmentColor || '#18181B' }}
                      >
                        <Shirt
                          size={18}
                          className={p.garmentColor === '#FFFFFF' ? 'text-black' : 'text-white'}
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <h4 className="font-mono text-xs font-bold text-[#F3F4F6] group-hover:text-black">
                          {p.name || 'Untitled Mockup'}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-[#9CA3AF]">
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
      <footer className="mt-auto border-t border-[#292E3A] bg-[#171A23] py-6 px-8 flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-[#9CA3AF] gap-4">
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
