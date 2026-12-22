import {
  CERTIFICATIONS,
  EDUCATION_HISTORY,
  EXPERIENCES,
  INITIAL_BUSINESS_CARD,
  INITIAL_CONTACT,
  INITIAL_CV,
  PROFILE,
  PROJECTS,
  type BusinessCardInfo,
  type CertificationItem,
  type ContactInfo,
  type CvFileInfo,
  type EducationItem,
  type ExperienceItem,
  type IconKey,
  type ProjectItem,
} from "@/data/portfolio";

export const PORTFOLIO_CACHE_TAGS = {
  profile: "portfolio-profile",
  stack: "portfolio-stack",
  education: "portfolio-education",
  experiences: "portfolio-experiences",
  certifications: "portfolio-certifications",
  projects: "portfolio-projects",
  contact: "portfolio-contact",
  businessCard: "portfolio-business-card",
} as const;

export type PortfolioCacheTag =
  (typeof PORTFOLIO_CACHE_TAGS)[keyof typeof PORTFOLIO_CACHE_TAGS];

export const VALID_PORTFOLIO_CACHE_TAGS = new Set<string>(
  Object.values(PORTFOLIO_CACHE_TAGS)
);

export interface PortfolioState {
  profileName: string;
  cvFile: CvFileInfo;
  coreStack: string[];
  education: EducationItem[];
  experiences: ExperienceItem[];
  certifications: CertificationItem[];
  projects: ProjectItem[];
  contact: ContactInfo;
  businessCard: BusinessCardInfo;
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

export type AddEducationInput = Omit<EducationItem, "id">;

export interface UpdateBusinessCardInput {
  avatarImage?: string | null;
  jobTitle: string;
  companyName: string;
  qrUrl: string;
}

export const DEFAULT_PORTFOLIO_STATE: PortfolioState = {
  profileName: PROFILE.name,
  cvFile: INITIAL_CV,
  coreStack: PROFILE.coreStack,
  education: EDUCATION_HISTORY,
  experiences: EXPERIENCES,
  certifications: CERTIFICATIONS,
  projects: PROJECTS,
  contact: INITIAL_CONTACT,
  businessCard: INITIAL_BUSINESS_CARD,
};
