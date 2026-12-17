/**
 * Shapes of the editable content in `src/content/*.json`.
 * The JSON files are imported at build time, so any mismatch fails `ng build`.
 */

export type SocialNetwork = 'github' | 'linkedin' | 'email';

export interface SocialLink {
  network: SocialNetwork;
  label: string;
  href: string;
}

/** A headline number shown in the hero status panel. */
export interface ImpactStat {
  value: string;
  label: string;
  context: string;
}

export interface SiteContent {
  name: string;
  /** Monogram used as the logo and favicon. */
  initials: string;
  /** Used in structured data for search engines. */
  jobTitle: string;
  roles: string[];
  headline: string;
  location: string;
  /** IANA time zone, used to show the visitor your local time. */
  timezone: string;
  email: string;
  /** Downloadable CV in `public/`, built from `cv/resume.html` with `npm run cv`. */
  cvFile: string;
  /**
   * Formspree endpoint (`https://formspree.io/f/<id>`) that delivers contact-form messages
   * to your inbox. Leave empty and the form opens the visitor's email app instead.
   */
  contactForm: string;
  siteUrl: string;
  seo: {
    description: string;
    image: string;
  };
  impact: ImpactStat[];
  social: SocialLink[];
  /** Portrait. `src` and `srcSmall` are 4:5 WebP files (960 and 480 wide); `square` is used by search engines. */
  photo?: {
    src: string;
    srcSmall: string;
    square: string;
    alt: string;
  };
}

export type PillarIcon = 'server' | 'shield' | 'code';

export interface Pillar {
  icon: PillarIcon;
  title: string;
  text: string;
  tools: string[];
}

export interface AboutContent {
  /** One-paragraph professional summary used at the top of the résumé page. */
  summary: string;
  paragraphs: string[];
  pillars: Pillar[];
}

export interface Skill {
  title: string;
  /** Optional logo. */
  icon?: string;
}

export interface SkillGroup {
  title: string;
  items: Skill[];
}

export interface SkillsContent {
  intro: string;
  groups: SkillGroup[];
}

export interface ExperienceItem {
  role: string;
  company: string;
  location?: string;
  /** `YYYY-MM`. */
  start: string;
  /** `YYYY-MM`, or `null` for the current position. */
  end: string | null;
  points: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  location: string;
  start?: string;
  end: string;
}

export interface LinkItem {
  label: string;
  href: string;
}

export interface Project {
  title: string;
  /** URL segment for the project page. Defaults to the title in kebab-case. */
  slug?: string;
  /** Extra paragraphs for the project page (context, approach, outcome). */
  details?: string[];
  /** Where the work was done, e.g. a company name or `Personal`. */
  category: string;
  ongoing?: boolean;
  featured?: boolean;
  /** A headline number for featured projects. */
  metric?: { value: string; label: string };
  summary: string;
  highlights: string[];
  tags: string[];
  links: LinkItem[];
}

export interface Course {
  title: string;
  provider?: string;
}
