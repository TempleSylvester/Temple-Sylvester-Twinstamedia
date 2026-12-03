import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers } from 'lucide-react';
import { sanitizeImageUrl } from '../lib/urlSafety';
import { ProjectItem } from '../types/portfolio';

interface ProjectCardProps {
  project: ProjectItem;
  featuredSpan?: boolean;
  className?: string;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  featuredSpan = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeCoverUrl = sanitizeImageUrl(project.coverImageUrl);

  return (
    <Link
      to={`/projects/${project.slug}`}
      className={`group block bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 hover:border-[#AA0000] dark:hover:border-[#AA0000] rounded-2xl overflow-hidden shadow-sm dark:shadow-none transition-colors duration-200 ${
        featuredSpan ? 'lg:col-span-2' : ''
      } ${className}`}
    >
      <div
        className={`relative overflow-hidden bg-[#F3EAEA] dark:bg-[#240202] ${
          featuredSpan ? 'aspect-[16/9]' : 'aspect-[4/3]'
        }`}
      >
        {safeCoverUrl && !imgFailed ? (
          <img
            src={safeCoverUrl}
            alt={`${project.title} — ${project.categoryName}${project.client ? ` for ${project.client}` : ''}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F3EAEA] to-[#FAF6F6] dark:from-[#240202] dark:to-[#170000]">
            <Layers className="w-8 h-8 text-[#AA0000] dark:text-[#E84848] mb-2" />
            <span className="font-display text-sm text-[#6E4A4A] dark:text-[#B09494]">
              {project.title}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#170000]/55 via-transparent to-transparent opacity-50 group-hover:opacity-30 transition-opacity duration-300"
        />
      </div>

      <div className="p-6 space-y-3">
        {/* Zero-pill clean unboxed metadata */}
        <div className="flex items-center justify-between gap-4 text-xs text-[#6E4A4A] dark:text-[#B09494]">
          <div className="flex items-center gap-2 truncate">
            <span className="text-[#AA0000] dark:text-[#E84848] font-medium">
              {project.categoryName}
            </span>
            <span aria-hidden="true">&middot;</span>
            <span className="font-mono-tabular">{project.year}</span>
            {project.featured && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="text-[#170000] dark:text-[#F7F2F2]">Featured</span>
              </>
            )}
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#6E4A4A] dark:text-[#B09494] group-hover:text-[#AA0000] dark:group-hover:text-[#E84848] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
        </div>

        <h3 className="font-display text-xl font-semibold tracking-tight text-[#170000] dark:text-[#F7F2F2] group-hover:text-[#690000] dark:group-hover:text-white transition-colors">
          {project.title}
        </h3>

        <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA] line-clamp-2 leading-relaxed">
          {project.shortDescription}
        </p>
      </div>
    </Link>
  );
};
