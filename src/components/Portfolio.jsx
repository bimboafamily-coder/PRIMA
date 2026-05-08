import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router";
import { siteConfig } from "../config/site";
import { localeConfig } from "../config/locale";

export default function Portfolio() {
  const { projects, filters } = siteConfig;
  const [activeFilter, setActiveFilter] = useState("todos");
  const navigate = useNavigate();

  const filtered =
    activeFilter === "todos"
      ? projects
      : projects.filter((p) => p.category === activeFilter || p.typeKey === activeFilter);

  const openProject = (project) => {
    navigate(`/projects#project-${project.id}`);
  };

  return (
    <section id="portfolio" className="py-20 md:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Header */}
        <motion.div
          className="mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-slate-900 text-3xl md:text-4xl font-bold tracking-tight">
            {localeConfig.portfolio.title}
          </h2>
        </motion.div>

        {/* Filters */}
        <motion.div
          className="scrollbar-hide mb-10 flex max-w-full gap-2 overflow-x-auto overflow-y-hidden pb-4 [-webkit-overflow-scrolling:touch] overscroll-x-contain touch-pan-x"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setActiveFilter(f.key)}
              className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                activeFilter === f.key
                  ? "bg-orange-500 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/90"
              }`}
            >
              {f.label}
            </button>
          ))}
        </motion.div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filtered.map((project) => (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4 }}
                className="group cursor-pointer rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-shadow bg-white"
                onClick={() => openProject(project)}
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    src={project.coverImage || project.images[0]}
                    alt={project.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  {/* Badge */}
                  <span
                    className={`absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
                      project.typeKey === "interior"
                        ? "bg-orange-500 text-white"
                        : "bg-slate-900 text-white"
                    }`}
                  >
                    {project.type}
                  </span>
                  {/* Hover overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45 opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="text-white text-sm font-medium">
                      {localeConfig.portfolio.viewProject}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-slate-900">
                    {project.title}
                  </h3>
                  <div className="flex gap-2 mt-2 text-xs text-slate-600">
                    <span>{project.days}</span>
                    <span>·</span>
                    <span>{project.size}</span>
                    <span>·</span>
                    <span>{project.mode}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* View all link */}
        <motion.div
          className="mt-10 text-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <button
            type="button"
            onClick={() => navigate("/projects")}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-slate-900"
          >
            {localeConfig.projects?.viewAllLabel || "View all with before and after photos"}
          </button>
        </motion.div>
      </div>
    </section>
  );
}
