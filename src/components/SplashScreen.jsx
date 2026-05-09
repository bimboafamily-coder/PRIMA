import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronUp } from "lucide-react";
import { siteConfig } from "../config/site";

export default function SplashScreen({ onComplete }) {
  const { brand } = siteConfig;
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Verificar si ya se mostró en esta sesión
    const alreadyShown = sessionStorage.getItem("splashShown");
    if (alreadyShown) {
      setVisible(false);
      onComplete();
      return;
    }

    // Bloquear scroll mientras el splash está activo
    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem("splashShown", "true");
      document.body.style.overflow = "";
      onComplete();
    }, 2000);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "";
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center hero-backdrop"
          initial={{ y: 0 }}
          exit={{ y: "-100vh" }}
          transition={{ duration: 0.8, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(251,146,60,0.1),transparent_55%)]" />
          {/* Nombre de marca */}
          <motion.h1
            className="text-center text-4xl font-extrabold tracking-tight text-slate-900 md:text-6xl lg:text-7xl"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            {brand.name}
          </motion.h1>

          {/* Subtítulo */}
          <motion.p
            className="mt-4 text-sm font-medium tracking-wide text-slate-600 md:text-base"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            {brand.tagline}
          </motion.p>

          {/* Línea decorativa */}
          <motion.div
            className="mt-6 h-[2px] rounded-full bg-gradient-to-l from-orange-400 via-orange-500 to-orange-600"
            initial={{ width: 0 }}
            animate={{ width: 140 }}
            transition={{ duration: 0.7, delay: 0.55 }}
          />

          {/* Indicador de scroll */}
          <motion.div
            className="absolute bottom-10 flex flex-col items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <ChevronUp className="h-6 w-6 text-slate-400" />
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
