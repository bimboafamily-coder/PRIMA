import { motion } from "framer-motion";
import { MessageCircle, ClipboardList, Paintbrush, CheckCircle } from "lucide-react";
import { siteConfig } from "../config/site";
import { localeConfig } from "../config/locale";

const iconMap = {
  MessageCircle,
  ClipboardList,
  Paintbrush,
  CheckCircle,
};

export default function Process() {
  const { processSteps: steps } = siteConfig;

  return (
    <section id="process" className="py-20 md:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-slate-900 text-3xl md:text-4xl font-bold tracking-tight">
            {localeConfig.process.titleStart}{" "}
            <span className="text-orange-500">
              {localeConfig.process.titleHighlight}
            </span>
          </h2>
        </motion.div>

        {/* Desktop: horizontal with line */}
        <div className="hidden md:block relative">
          {/* Connecting line */}
          <div className="absolute top-[60px] left-[12%] right-[12%] h-0.5 bg-gray-200" />

          <motion.div
            className="grid grid-cols-4 gap-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.12 } },
            }}
          >
            {steps.map((step, i) => {
              const Icon = iconMap[step.icon];
              return (
                <motion.div
                  key={step.number}
                  className="text-center relative"
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
                  }}
                >
                  {/* Icon circle */}
                  <div className="w-[120px] h-[120px] mx-auto rounded-full bg-gray-100 flex items-center justify-center relative z-10 border-4 border-white">
                    <Icon className="h-8 w-8 text-orange-500" />
                  </div>
                  <h3 className="mt-6 font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mx-auto mt-2 max-w-[200px] text-sm leading-relaxed text-slate-600">
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* Mobile: timeline */}
        <motion.div
          className="md:hidden space-y-10 ms-7"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.08 } },
          }}
        >
          {steps.map((step, i) => {
            const Icon = iconMap[step.icon];
            return (
              <motion.div
                key={step.number}
                className="relative flex gap-5 text-start"
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-orange-50 ring-1 ring-orange-200">
                    <Icon className="h-5 w-5 text-orange-500" />
                  </div>
                  {i < steps.length - 1 && (
                    <div className="mt-2 w-px flex-1 bg-slate-200" />
                  )}
                </div>
                <div className="pb-8">
                  <span className="text-xs font-bold text-orange-500">
                    {localeConfig.process.stepLabel} {step.number}
                  </span>
                  <h3 className="mt-1 font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
