import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ProjectCard } from '../components/ProjectCard';
import { SeoHead } from '../components/SeoHead';
import { usePortfolio } from '../context/PortfolioContext';

export const ProjectsPage: React.FC = () => {
  const { publishedProjects, categories, loading } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProjects = useMemo(() => {
    return publishedProjects.filter((project) => {
      const matchesCategory =
        selectedCategory === 'all' || project.categoryId === selectedCategory;
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        project.title.toLowerCase().includes(q) ||
        project.categoryName.toLowerCase().includes(q) ||
        (project.client ?? '').toLowerCase().includes(q) ||
        project.shortDescription.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [publishedProjects, selectedCategory, searchTerm]);

  return (
    <main className="max-w-7xl mx-auto px-6 py-16 sm:py-24">
      <SeoHead
        pageKey="projects"
        title="Selected Projects"
        description="Explore curated graphic design, brand identity, packaging, print, and digital design case studies."
      />

      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Selected Projects' }]}
        className="mb-6"
      />

      <header className="max-w-3xl space-y-4 mb-12">
        <p className="text-xs font-mono-tabular tracking-widest uppercase text-[#AA0000] dark:text-[#E84848]">
          01 &middot; Portfolio Archive
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#170000] dark:text-[#F7F2F2]">
          Selected Projects
        </h1>
        <p className="text-base text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed">
          Visual identities, print artifacts, packaging systems, and art-directed digital products.
        </p>
      </header>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 mb-10 border-b border-[#690000]/15 dark:border-[#AA0000]/25">
        <div
          role="tablist"
          aria-label="Filter projects by category"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-[#690000] text-white'
                : 'bg-white dark:bg-[#170000] text-[#4D2D2D] dark:text-[#C5AAAA] hover:text-[#170000] dark:hover:text-[#F7F2F2] border border-[#690000]/15 dark:border-[#AA0000]/25'
            }`}
          >
            All Work
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-[#690000] text-white'
                  : 'bg-white dark:bg-[#170000] text-[#4D2D2D] dark:text-[#C5AAAA] hover:text-[#170000] dark:hover:text-[#F7F2F2] border border-[#690000]/15 dark:border-[#AA0000]/25'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#6E4A4A] dark:text-[#B09494] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search projects or clients..."
            aria-label="Search projects"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-[#AA0000]/30 rounded-lg text-[#170000] dark:text-[#F7F2F2] placeholder:text-[#6E4A4A]/70 dark:placeholder:text-[#B09494]/70 focus:outline-none focus:border-[#AA0000]"
          />
        </div>
      </div>

      {/* Gallery */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 rounded-2xl bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 skeleton-shimmer"
            />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="py-20 text-center bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-2xl p-8">
          <p className="font-display text-xl text-[#170000] dark:text-[#F7F2F2] mb-2">
            No matching projects found
          </p>
          <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA] mb-6">
            Try switching categories or clearing your search query.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchTerm('');
            }}
            className="px-4 py-2 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-6 ${
            filteredProjects.length === 1
              ? 'grid-cols-1 max-w-2xl'
              : filteredProjects.length === 2 || filteredProjects.length === 4
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {filteredProjects.map((project, index) => {
            const usesThreeCols =
              filteredProjects.length === 3 || filteredProjects.length >= 5;
            const spanFeatured =
              usesThreeCols &&
              project.featured &&
              index === 0 &&
              (filteredProjects.length + 1) % 3 === 0;
            return (
              <ProjectCard
                key={project.id}
                project={project}
                featuredSpan={spanFeatured}
              />
            );
          })}
        </div>
      )}
    </main>
  );
};
