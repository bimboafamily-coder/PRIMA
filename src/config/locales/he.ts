/**
 * Hebrew locale, kept for type compatibility.
 * This painting business targets Australia (English only).
 * Hebrew strings are English fallbacks.
 */
export const messagesHe = {
  lang: "he",
  dir: "rtl" as const,
  heroHighlight: "a perfect paint finish",
  navLinks: [
    { label: "Home", href: "#hero" },
    { label: "Services", href: "#services" },
    { label: "Projects", href: "#portfolio" },
    { label: "Process", href: "#process" },
    { label: "Why us", href: "#whyus" },
    { label: "Contact", href: "#contact" },
  ],
  buttons: {
    freeConsultation: "Get a free quote",
    seeProjects: "View our work",
    contactNow: "WhatsApp us now",
    bookConsultation: "Book free consult",
  },
  hero: {
    beforeLabel: "Before",
    afterLabel: "After",
    beforeAlt: "Before painting: faded and worn surfaces",
    afterAlt: "After painting: freshly painted and vibrant",
    sliderHint:
      "Drag the handle to compare: \"Before\" on the left, \"After\" on the right.",
    sliderCueBefore: "Left · Before",
    sliderCueAfter: "Right · After",
  },
  portfolio: {
    title: "Our recent painting projects",
    viewProject: "View project",
    typeLabelApertura: "Interior",
    typeLabelRemodelacion: "Exterior",
  },
  process: {
    titleStart: "From quote to finished",
    titleHighlight: "in 4 simple steps",
    stepLabel: "Step",
  },
  testimonials: {
    titleStart: "What our customers",
    titleHighlight: "say about us",
  },
  whyUs: {
    titleStart: "Why",
    titleHighlight: "choose BrushCraft",
    imageAlt: "Professional painter applying a clean finish to a wall",
  },
  services: {
    titleStart: "Our",
    titleHighlight: "painting services",
    fromLabel: "from",
    ctaLabel: "Get a quote",
    consultationCta: "Book free consultation",
    freeBadge: "Start here",
    popularBadge: "Most popular",
  },
  floatingCta: {
    title: "Need a painter?",
    subtitle: "Chat with us on WhatsApp for a free, no-obligation quote.",
  },
  footer: {
    navTitle: "Navigate",
    contactTitle: "Contact",
    brandDescription:
      "Professional house painting across Sydney. Interior, exterior, and commercial. Quality finishes, honest pricing.",
    copyright: "© 2026. All rights reserved.",
  },
  contactModal: {
    title: "Get a free quote",
    successTitle: "Quote request sent!",
    successSubtitle: "We'll get back to you within 24 hours.",
    labels: {
      fullName: "Full name",
      whatsapp: "Phone number",
      serviceType: "Service needed",
      propertyType: "Property type",
      area: "Suburb",
      estimatedArea: "Approximate area (m²)",
      urgency: "When do you need us?",
      message: "Tell us more (optional)",
    },
    placeholders: {
      fullName: "e.g. John Smith",
      whatsapp: "e.g. 0412 345 678",
      area: "e.g. Bondi, Parramatta, Chatswood",
      estimatedArea: "e.g. 120",
      message: "Any details about the job...",
    },
    serviceOptions: [
      { value: "", label: "Choose a service…" },
      { value: "interior", label: "Interior painting" },
      { value: "exterior", label: "Exterior painting" },
      { value: "commercial", label: "Commercial painting" },
      { value: "deck-fence", label: "Deck & fence staining" },
      { value: "other", label: "Other" },
    ],
    propertyTypeOptions: [
      { value: "", label: "Choose…" },
      { value: "house", label: "House" },
      { value: "apartment", label: "Apartment / Unit" },
      { value: "townhouse", label: "Townhouse" },
      { value: "commercial", label: "Commercial / Office" },
      { value: "strata", label: "Strata / Body corporate" },
      { value: "other", label: "Other" },
    ],
    urgencyOptions: [
      { value: "", label: "Choose…" },
      { value: "asap", label: "As soon as possible" },
      { value: "1-2weeks", label: "Within 1 to 2 weeks" },
      { value: "1month", label: "Within a month" },
      { value: "flexible", label: "I'm flexible" },
      { value: "just-quoting", label: "Just getting quotes" },
    ],
    submit: "Send quote request",
    note: "We usually reply within a few hours.",
  },
  projects: {
    pageTitle: "Our projects",
    heading: "Recent painting projects",
    subheading:
      "Every project includes before and after photos so you can see exactly the kind of results we deliver.",
    backLabel: "Back",
    backToHome: "Back to home",
    viewAllLabel: "View all with before and after photos",
  },
  a11y: {
    openMenu: "Open navigation menu",
    closeMenu: "Close navigation menu",
    sliderThumb: "Before and after comparison slider",
    scrollToTop: "Back to top",
  },
} as const;
