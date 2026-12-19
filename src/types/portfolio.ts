export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '21:9';

export type VideoCategory =
  | 'Instagram Reels'
  | 'YouTube Videos'
  | 'Brand Commercials'
  | 'Motion Graphics'
  | 'Cinematic Films'
  | 'Corporate Videos'
  | 'Social Media Ads'
  | 'AI Videos'
  | 'Music Videos';

export const VIDEO_CATEGORIES: VideoCategory[] = [
  'Instagram Reels',
  'YouTube Videos',
  'Brand Commercials',
  'Motion Graphics',
  'Cinematic Films',
  'Corporate Videos',
  'Social Media Ads',
  'AI Videos',
  'Music Videos',
];

export type PortfolioViewMode = 'mixed' | 'vertical' | 'horizontal' | 'grid';

export interface VideoProject {
  id: string;
  title: string;
  client: string;
  category: VideoCategory;
  duration: string;
  durationSeconds?: number;
  year: string;
  aspectRatio: AspectRatio;
  videoUrl: string; // direct URL, YouTube/Vimeo URL, or "idb:<key>"
  thumbnailUrl: string; // static path, data URL, external URL, or "idb:<key>"
  description: string;
  creativeBrief: string;
  role: string;
  softwareUsed: string[];
  btsImages: string[];
  featured: boolean;
  published: boolean;
  createdAt: string;
  sourceType?: 'local' | 'url' | 'youtube' | 'vimeo' | 'showcase';
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  price?: string;
  visible: boolean;
}

export interface SoftwareTool {
  id: string;
  name: string;
  shortCode: string;
  specialty: string;
  visible: boolean;
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  projectType: string;
  budget: string;
  deadline: string;
  description: string;
  referenceLink: string;
  status: 'new' | 'read' | 'replied';
  createdAt: string;
}

export interface InlineTextStyle {
  fontWeight?: string;
  color?: string;
  deleted?: boolean;
}

export interface HeroData {
  brandName: string;
  headline: string;
  supportingText: string;
  availabilityBadge: string;
  primaryCta: string;
  secondaryCta: string;
  showreelVideoUrl: string;
  showreelPosterUrl: string;
  showScrollIndicator: boolean;
}

export interface AboutData {
  sectionTitle: string;
  portraitUrl: string;
  introVideoUrl: string;
  bio: string;
  experience: string;
  location: string;
  languages: string;
  skills: string;
  achievements: string;
  resumeUrl: string;
  resumeFileName: string;
}

export interface ContactData {
  sectionTitle: string;
  subtitle: string;
  email: string;
  phone?: string;
  whatsappNumber: string;
  availabilityNote: string;
  socialLinks: SocialLink[];
  privacyPolicy: string;
}

export interface FooterData {
  headline: string;
  introText: string;
  copyrightName: string;
}

export interface ThemeSettings {
  bgPrimary: string;
  bgSecondary: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  headingFont: string;
  bodyFont: string;
  grainOpacity: number;
}

export interface SeoSettings {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
}

export type AnimationPreset = 'slide-up' | 'fade' | 'scale' | 'none';

export interface AnimationSettings {
  preset: AnimationPreset;
  duration: number; // seconds
  delay: number; // seconds
}

export type SectionId =
  | 'work'
  | 'featured'
  | 'about'
  | 'services'
  | 'software'
  | 'contact';

export interface SectionConfig {
  id: SectionId;
  label: string;
  visible: boolean;
}

export interface FirebaseOptionalConfig {
  enabled: boolean;
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  appId: string;
}

export interface PortfolioState {
  hero: HeroData;
  workHeading: string;
  workSubheading: string;
  featuredHeading: string;
  servicesHeading: string;
  servicesSubheading: string;
  softwareHeading: string;
  softwareSubheading: string;
  projects: VideoProject[];
  about: AboutData;
  services: ServiceItem[];
  software: SoftwareTool[];
  contact: ContactData;
  footer: FooterData;
  enquiries: Enquiry[];
  theme: ThemeSettings;
  seo: SeoSettings;
  animation: AnimationSettings;
  sections: SectionConfig[];
  inlineStyles: Record<string, InlineTextStyle>;
  adminPasscode: string;
  firebaseConfig: FirebaseOptionalConfig;
  updatedAt: string;
}
