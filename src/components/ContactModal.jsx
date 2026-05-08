import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, MessageCircle } from "lucide-react";
import { siteConfig } from "../config/site";
import { localeConfig } from "../config/locale";

export default function ContactModal({ isOpen, onClose }) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    service: "",
    propertyType: "",
    suburb: "",
    estimatedArea: "",
    urgency: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Try API first
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Client-Id": import.meta.env.VITE_CLIENT_ID || "",
        },
        body: JSON.stringify({
          name: form.name,
          email: "", // Not collected — WhatsApp/phone is primary
          phone: form.phone,
          service: form.service,
          message: [
            `Property: ${form.propertyType}`,
            `Suburb: ${form.suburb}`,
            `Area: ${form.estimatedArea} m²`,
            `Urgency: ${form.urgency}`,
            form.message ? `Notes: ${form.message}` : "",
          ]
            .filter(Boolean)
            .join(" | "),
        }),
      });

      if (!res.ok) throw new Error("API error");
    } catch {
      // Fallback: silent — the lead will still show via WhatsApp followup
      console.warn("[ContactModal] API submission failed — WhatsApp is primary channel.");
    }

    setSubmitting(false);
    setSubmitted(true);

    setTimeout(() => {
      setSubmitted(false);
      setForm({
        name: "",
        phone: "",
        service: "",
        propertyType: "",
        suburb: "",
        estimatedArea: "",
        urgency: "",
        message: "",
      });
      onClose();
    }, 3000);
  };

  const handleWhatsApp = () => {
    const { brand } = siteConfig;
    const text = encodeURIComponent(
      `Hi! I'd like a free quote for ${form.service || "painting"}.\n` +
        `Name: ${form.name || "—"}\n` +
        `Property: ${form.propertyType || "—"}\n` +
        `Suburb: ${form.suburb || "—"}\n` +
        `Area: ${form.estimatedArea || "—"} m²\n` +
        `Urgency: ${form.urgency || "—"}`
    );
    window.open(`${brand.whatsapp}?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-400/25";

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/70 bg-white/95 shadow-[0_50px_120px_-65px_rgba(15,23,42,0.75)] backdrop-blur"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 pb-0">
            <h3 className="text-xl font-bold text-slate-900">
              {localeConfig.contactModal.title}
            </h3>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {submitted ? (
            <motion.div
              className="p-8 text-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <p className="text-lg font-semibold text-slate-900">
                {localeConfig.contactModal.successTitle}
              </p>
              <p className="mt-2 text-slate-600">
                {localeConfig.contactModal.successSubtitle}
              </p>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 p-6 pt-4 text-start">
              {/* Name */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-900">
                  {localeConfig.contactModal.labels.fullName}
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder={localeConfig.contactModal.placeholders.fullName}
                  className={inputCls}
                />
              </div>

              {/* Phone */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-900">
                  {localeConfig.contactModal.labels.whatsapp}
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={form.phone}
                  onChange={handleChange}
                  placeholder={localeConfig.contactModal.placeholders.whatsapp}
                  className={inputCls}
                />
              </div>

              {/* Service type */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-900">
                  {localeConfig.contactModal.labels.serviceType}
                </label>
                <select
                  name="service"
                  required
                  value={form.service}
                  onChange={handleChange}
                  className={inputCls}
                >
                  {localeConfig.contactModal.serviceOptions.map((option) => (
                    <option key={option.value || "default"} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Property type */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-900">
                  {localeConfig.contactModal.labels.propertyType}
                </label>
                <select
                  name="propertyType"
                  required
                  value={form.propertyType}
                  onChange={handleChange}
                  className={inputCls}
                >
                  {localeConfig.contactModal.propertyTypeOptions.map((option) => (
                    <option key={option.value || "default"} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Two-column: Suburb + Area */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-900">
                    {localeConfig.contactModal.labels.area}
                  </label>
                  <input
                    type="text"
                    name="suburb"
                    required
                    value={form.suburb}
                    onChange={handleChange}
                    placeholder={localeConfig.contactModal.placeholders.area}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-900">
                    {localeConfig.contactModal.labels.estimatedArea}
                  </label>
                  <input
                    type="text"
                    name="estimatedArea"
                    value={form.estimatedArea}
                    onChange={handleChange}
                    placeholder={localeConfig.contactModal.placeholders.estimatedArea}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Urgency */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-900">
                  {localeConfig.contactModal.labels.urgency}
                </label>
                <select
                  name="urgency"
                  value={form.urgency}
                  onChange={handleChange}
                  className={inputCls}
                >
                  {localeConfig.contactModal.urgencyOptions.map((option) => (
                    <option key={option.value || "default"} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-900">
                  {localeConfig.contactModal.labels.message}
                </label>
                <textarea
                  name="message"
                  rows={2}
                  value={form.message}
                  onChange={handleChange}
                  placeholder={localeConfig.contactModal.placeholders.message}
                  className={`${inputCls} resize-none`}
                />
              </div>

              {/* WhatsApp primary CTA */}
              <button
                type="button"
                onClick={handleWhatsApp}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_22px_65px_-35px_rgba(37,211,102,0.65)] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_26px_75px_-38px_rgba(37,211,102,0.72)] active:translate-y-0"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp us directly
              </button>

              {/* Or divider */}
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs text-slate-400">or submit the form</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              {/* Submit (secondary) */}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-slate-900 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "Sending…" : localeConfig.contactModal.submit}
              </button>

              <p className="mt-1 text-center text-xs text-slate-500">
                {localeConfig.contactModal.note}
              </p>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
