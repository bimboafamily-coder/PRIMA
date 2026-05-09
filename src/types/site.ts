export type BusinessNiche = "painting";

export type StatItem = {
  value: string;
  label: string;
};

export type ProjectType = string;

export type ProjectCategory =
  | "interior"
  | "exterior"
  | "commercial"
  | "residential";

export type GalleryPair = {
  before: string;
  after: string;
  caption?: string;
};

export type Project = {
  id: number;
  title: string;
  type: ProjectType;
  typeKey: "interior" | "exterior";
  category: ProjectCategory;
  days: string;
  size: string;
  mode: string;
  description: string;
  coverImage: string;
  gallery: GalleryPair[];
  /** @deprecated Use coverImage + gallery instead */
  images: string[];
};

export type PortfolioFilter = {
  key: string;
  label: string;
};

export type Testimonial = {
  name: string;
  business: string;
  text: string;
  image: string;
};

export type ProcessStep = {
  number: string;
  title: string;
  description: string;
  icon: "MessageCircle" | "ClipboardList" | "Paintbrush" | "CheckCircle";
};

export type ServiceItem = {
  title: string;
  description: string;
  fromPrice: string;
  features: string[];
  popular?: boolean;
};

export type BrandConfig = {
  name: string;
  shortName: string;
  tagline: string;
  heroHeadline: string;
  heroDescription: string;
  phone: string;
  email: string;
  address: string;
  instagram: string;
  facebook: string;
  twitter: string;
  whatsapp: string;
  /** Google Meet or Calendly booking URL for free consultations */
  consultationUrl?: string;
  /** Optional fields for SEO/admin */
  description?: string;
  ogImage?: string;
  city?: string;
};

export type BusinessHoursEntry = {
  days: string;
  open: string;
  close: string;
};

export type NichePreset = {
  brand: BrandConfig;
  stats: StatItem[];
  projects: Project[];
  filters: PortfolioFilter[];
  testimonials: Testimonial[];
  processSteps: ProcessStep[];
  whyUsItems: string[];
  services: ServiceItem[];
};

export type FeatureFlags = {
  showHero?: boolean;
  showPortfolio?: boolean;
  showProcess?: boolean;
  showWhyUs?: boolean;
  showTestimonials?: boolean;
  showContact?: boolean;
  showServices?: boolean;
};

export type SiteConfig = NichePreset & {
  adminEmail: string;
  adminEmails: string[];
  integrations: {
    leadWebhookUrl: string;
    analyticsId: string;
  };
  /** Optional fields for admin panel and SEO */
  features?: FeatureFlags;
  businessHours?: BusinessHoursEntry[];
};
