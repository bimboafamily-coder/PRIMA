import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Clock, Maximize, Layers } from "lucide-react";
import { useNavigate, useLocation } from "react-router";
import { siteConfig } from "../config/site";
import { localeConfig } from "../config/locale";

function BeforeAfterPair({ pair, index }) {
  return (
    <motion.div
      className="space-y-3"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.08 }}
    >
      {pair.caption && (
        <p className="text-sm font-medium text-slate-500">{pair.caption}</p>
      )}
      <div className="grid grid-cols-2 gap-3">
        {/* Before */}
        <div className="relative overflow-hidden rounded-xl">
          <img
            src={pair.before}
            alt={`Before${pair.caption ? `: ${pair.caption}` : ""}`}
            className="aspect-[4/3] w-full object-cover"
            style={{
              filter: "saturate(0.2) brightness(0.78) sepia(0.25) contrast(0.92)",
            }}
            loading="lazy"
          />
          <span className="absolute bottom-2 left-2 rounded-full bg-slate-900/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
            Before
          </span>
        </div>
        {/* After */}
        <div className="relative overflow-hidden rounded-xl">
          <img
            src={pair.after}
            alt={`After${pair.caption ? `: ${pair.caption}` : ""}`}
            className="aspect-[4/3] w-full object-cover"
            loading="lazy"
          />
          <span className="absolute bottom-2 left-2 rounded-full bg-orange-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            After
          </span>
        </div>
      </div>
    </motion.div>
  );
}

function ProjectSection({ project }) {
  const ref = useRef(null);

  return (
    <article
      ref={ref}
      id={`project-${project.id}`}
      className="scroll-mt-24"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5 lg:gap-12">
        {/* Info column */}
        <motion.div
          className="lg:col-span-2"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-600 ring-1 ring-orange-200/60">
            {project.type}
          </span>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            {project.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            {project.description}
          </p>

          {/* Metadata */}
          <div className="mt-6 flex flex-wrap gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Clock className="h-4 w-4 text-slate-400" />
              {project.days}
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Maximize className="h-4 w-4 text-slate-400" />
              {project.size}
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Layers className="h-4 w-4 text-slate-400" />
              {project.mode}
            </div>
          </div>
        </motion.div>

        {/* Gallery column */}
        <div className="space-y-6 lg:col-span-3">
          {project.gallery && project.gallery.length > 0 ? (
            project.gallery.map((pair, i) => (
              <BeforeAfterPair key={i} pair={pair} index={i} />
            ))
          ) : (
            /* Fallback for projects without gallery data */
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {project.images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={`${project.title} photo ${i + 1}`}
                  className="aspect-[4/3] w-full rounded-xl object-cover"
                  loading="lazy"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { projects } = siteConfig;

  // Scroll to hash anchor on mount
  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 100);
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash]);

  return (
    <div className="min-h-screen bg-white">
      {/* Sticky header */}
      <nav className="fixed left-0 right-0 top-0 z-50 border-b border-slate-200/90 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 md:px-6">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            {localeConfig.projects?.backLabel || "Back"}
          </button>
          <div className="h-5 w-px bg-slate-200" />
          <h1 className="text-sm font-bold text-slate-900">
            {localeConfig.projects?.pageTitle || "Our projects"}
          </h1>
        </div>
      </nav>

      {/* Page header */}
      <header className="pb-8 pt-24 md:pb-12 md:pt-28">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
              {localeConfig.projects?.heading || "Recent painting projects"}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 md:text-lg">
              {localeConfig.projects?.subheading ||
                "Every project includes before and after photos so you can see exactly the kind of results we deliver."}
            </p>
          </motion.div>
        </div>
      </header>

      {/* Projects */}
      <main className="pb-20">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="divide-y divide-slate-100">
            {projects.map((project) => (
              <div key={project.id} className="py-12 first:pt-0 md:py-16">
                <ProjectSection project={project} />
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Simple footer */}
      <footer className="border-t border-slate-100 py-8">
        <div className="mx-auto max-w-7xl px-4 text-center md:px-6">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="text-sm font-medium text-orange-500 transition-colors hover:text-orange-600"
          >
            {localeConfig.projects?.backToHome || "Back to home"}
          </button>
        </div>
      </footer>
    </div>
  );
}
