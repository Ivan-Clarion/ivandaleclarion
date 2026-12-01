import {
  CERTIFICATIONS,
  EXPERIENCES,
  INITIAL_CONTACT,
  INITIAL_CV,
  PROFILE,
  PROJECTS,
  type CertificationItem,
  type ContactInfo,
  type CvFileInfo,
  type ExperienceItem,
  type IconKey,
  type ProjectItem,
} from "@/data/portfolio";

export const PORTFOLIO_CACHE_TAGS = {
  profile: "portfolio-profile",
  stack: "portfolio-stack",
  experiences: "portfolio-experiences",
  certifications: "portfolio-certifications",
  projects: "portfolio-projects",
  contact: "portfolio-contact",
} as const;

export type PortfolioCacheTag =
  (typeof PORTFOLIO_CACHE_TAGS)[keyof typeof PORTFOLIO_CACHE_TAGS];

export const VALID_PORTFOLIO_CACHE_TAGS = new Set<string>(
  Object.values(PORTFOLIO_CACHE_TAGS)
);

export interface PortfolioState {
  cvFile: CvFileInfo;
  coreStack: string[];
  experiences: ExperienceItem[];
  certifications: CertificationItem[];
  projects: ProjectItem[];
  contact: ContactInfo;
}

export interface InitialPortfolioPayload {
  state: PortfolioState;
  source: "supabase" | "seed";
}

export interface AddCertificationInput {
  title: string;
  issuer: string;
  issuedMonth: string;
  icon: IconKey;
  details: string;
  verified: boolean;
  image?: string;
  imageSource?: "image" | "pdf" | null;
}

export interface AddProjectInput {
  title: string;
  issuedMonth: string;
  details: string;
  icon: IconKey;
  techStack: string[];
  liveUrl: string;
  githubUrl: string;
  image?: string;
  snapshotSource?: "auto_capture" | "upload" | null;
}

export const DEFAULT_PORTFOLIO_STATE: PortfolioState = {
  cvFile: INITIAL_CV,
  coreStack: PROFILE.coreStack,
  experiences: EXPERIENCES,
  certifications: CERTIFICATIONS,
  projects: PROJECTS,
  contact: INITIAL_CONTACT,
};
