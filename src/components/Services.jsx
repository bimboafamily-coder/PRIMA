import { motion } from "framer-motion";
import { Check, MessageCircle } from "lucide-react";
import { siteConfig } from "../config/site";
import { localeConfig } from "../config/locale";

export default function Services() {
  const { services, brand } = siteConfig;

  const handleQuote = (serviceTitle) => {
    const text = encodeURIComponent(
      `Hi! I'd like a free quote for ${serviceTitle}. Can you help?`
    );
    window.open(`${brand.whatsapp}?text=${text}`, "_blank", "noopener,noreferrer");
  };

  return (
    <section id="services" className="bg-slate-50 py-20 md:py-28">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-slate-900 text-3xl md:text-4xl font-bold tracking-tight">
            {localeConfig.services.titleStart}{" "}
            <span className="text-orange-500">
              {localeConfig.services.titleHighlight}
            </span>
          </h2>
        </motion.div>

        {/* Featured service (popular) */}
        {services.filter(s => s.popular).map((service) => (
          <motion.div
            key={service.title}
            className="mb-8 rounded-2xl border border-orange-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg md:p-8"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex-1">
                <span className="mb-3 inline-block rounded-full bg-orange-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  {service.fromPrice === "FREE"
                    ? localeConfig.services.freeBadge || "Start here"
                    : localeConfig.services.popularBadge}
                </span>
                <h3 className="text-xl font-bold text-slate-900 md:text-2xl">
                  {service.title}
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-600 md:text-base">
                  {service.description}
                </p>
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                  {service.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2 text-sm text-slate-700">
                      <Check className="h-4 w-4 flex-shrink-0 text-orange-500" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col items-start gap-3 md:items-end md:text-right">
                {service.fromPrice !== "FREE" && (
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      {localeConfig.services.fromLabel}
                    </span>
                    <p className="text-3xl font-extrabold text-slate-900">
                      {service.fromPrice}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => handleQuote(service.title)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white shadow-[0_14px_40px_-18px_rgba(37,211,102,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-18px_rgba(37,211,102,0.78)] active:translate-y-0"
                >
                  <MessageCircle className="h-4 w-4" />
                  {service.fromPrice === "FREE"
                    ? localeConfig.services.consultationCta || "Book free consultation"
                    : localeConfig.services.ctaLabel}
                </button>
              </div>
            </div>
          </motion.div>
        ))}

        {/* Other services */}
        <motion.div
          className="grid grid-cols-1 gap-6 sm:grid-cols-3"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1 } },
          }}
        >
          {services.filter(s => !s.popular).map((service, i) => (
            <motion.div
              key={service.title}
              className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg"
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
              }}
            >
              <h3 className="text-lg font-bold text-slate-900">
                {service.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-600 flex-1">
                {service.description}
              </p>

              <div className="mt-4 mb-4">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {localeConfig.services.fromLabel}
                </span>
                <p className="text-2xl font-extrabold text-slate-900">
                  {service.fromPrice}
                </p>
              </div>

              <ul className="mb-6 space-y-2">
                {service.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-sm text-slate-700">
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-orange-500" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => handleQuote(service.title)}
                className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50 hover:text-slate-900 active:translate-y-0"
              >
                <MessageCircle className="h-4 w-4" />
                {localeConfig.services.ctaLabel}
              </button>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
