export interface ExperienceItem {
  id: string;
  startDate: string; // "YYYY-MM"
  endDate: string | null; // "YYYY-MM" or null when current is true
  current?: boolean;
  role: string;
  company: string;
  description: string;
}

export type EducationStatus = "Graduated" | "Undergraduate" | "In-progress";

export interface EducationItem {
  id: string;
  schoolName: string;
  strandCourse: string;
  status: EducationStatus;
  startYear: number;
  endYear: number | null; // null when status === "In-progress"
}

export type IconKey =
  | "cloud"
  | "compass"
  | "terminal"
  | "code2"
  | "database"
  | "box"
  | "layers"
  | "hardDrive"
  | "shield"
  | "zap"
  | "server"
  | "share2"
  | "network"
  | "cpu"
  | "shieldCheck"
  | "gitBranch"
  | "workflow"
  | "gauge"
  | "webhook"
  | "code"
  | "creditCard"
  | "activity"
  | "palette"
  | "bookOpen"
  | "heartPulse"
  | "brain"
  | "barChart3"
  | "store"
  | "refreshCw";

export const AVAILABLE_ICONS: IconKey[] = [
  "cloud",
  "code2",
  "terminal",
  "database",
  "layers",
  "shield",
  "shieldCheck",
  "compass",
  "box",
  "server",
  "cpu",
  "gitBranch",
  "workflow",
  "activity",
  "palette",
  "brain",
  "barChart3",
  "store",
  "creditCard",
  "bookOpen",
  "zap",
  "webhook",
];

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  issuedMonth?: string;
  icon: IconKey;
  url: string;
  image?: string;
  imageStoragePath?: string | null;
  imageSource?: "image" | "pdf" | null;
  details: string;
  verified?: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  details: string;
  date: string;
  issuedMonth?: string;
  icon: IconKey;
  url: string;
  image?: string;
  snapshotStoragePath?: string | null;
  snapshotSource?: "auto_capture" | "upload" | null;
  techStack: string[];
  liveUrl: string;
  githubUrl: string;
}

export interface ContactInfo {
  email: string;
  phone: string;
  socials: {
    linkedin: string;
    github: string;
    facebook: string;
  };
}

export interface CvFileInfo {
  name: string;
  url: string | null;
  storagePath?: string | null;
  size?: number;
  updatedAt?: string;
}

export interface BusinessCardInfo {
  avatarUrl: string | null;
  avatarStoragePath?: string | null;
  jobTitle: string;
  companyName: string;
  qrUrl: string | null;
}

export const PROFILE = {
  name: "Ivan Dale Clarion",
  subtitle: "Portfolio",
  headline: "Practical software built to streamline how your business works.",
  bio: "Full-stack development focused on intuitive user experiences, scalable data architecture, and production-ready web software.",
  portraitSrc: "/images/ivan-portrait.png",
  email: "ivandaleclarion.dev@gmail.com",
  phone: "+1 (555) 234-5678",
  phoneHref: "tel:+15552345678",
  socials: {
    linkedin: "https://linkedin.com",
    github: "https://github.com",
    facebook: "https://facebook.com",
  },
  coreStack: [
    "TypeScript",
    "React & Next.js",
    "Python",
    "Node.js",
    "PostgreSQL",
    "Cloud Architecture",
  ],
};

export const INITIAL_CONTACT: ContactInfo = {
  email: PROFILE.email,
  phone: PROFILE.phone,
  socials: { ...PROFILE.socials },
};

export const INITIAL_CV: CvFileInfo = {
  name: "Ivan-Dale-Clarion-CV.pdf",
  url: null,
};

export const INITIAL_BUSINESS_CARD: BusinessCardInfo = {
  avatarUrl: null,
  avatarStoragePath: null,
  jobTitle: "Full-Stack Software Engineer",
  companyName: "",
  qrUrl: null,
};

export const EDUCATION_HISTORY: EducationItem[] = [];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: "exp-1",
    startDate: "2023-01",
    endDate: null,
    current: true,
    role: "Senior Full-Stack Engineer",
    company: "Veloce Technologies",
    description:
      "Architected high-throughput microservices and modernized Next.js frontend platforms for seamless end-user velocity.",
  },
  {
    id: "exp-2",
    startDate: "2021-03",
    endDate: "2022-12",
    current: false,
    role: "Full-Stack Software Engineer",
    company: "Apex Cloud Labs",
    description:
      "Engineered real-time data sync pipelines and reactive web dashboards utilizing TypeScript and optimized PostgreSQL schemas.",
  },
  {
    id: "exp-3",
    startDate: "2019-06",
    endDate: "2021-02",
    current: false,
    role: "Frontend Engineer",
    company: "Nexus Interactive",
    description:
      "Developed reusable design system component libraries and high-performance client web applications with zero layout shift.",
  },
  {
    id: "exp-4",
    startDate: "2018-07",
    endDate: "2019-05",
    current: false,
    role: "Junior Web Developer",
    company: "Synapse Digital",
    description:
      "Implemented responsive UI interfaces and built structured RESTful API integrations across client engagements.",
  },
];

export const CERTIFICATIONS: CertificationItem[] = [
  {
    id: "cert-1",
    title: "AWS Solutions Architect Pro",
    issuer: "Amazon Web Services",
    date: "Oct 2023",
    icon: "cloud",
    url: "#",
    details:
      "Validates advanced technical expertise in designing distributed, fault-tolerant, and cost-optimized cloud architectures across multi-account AWS environments, hybrid networking, and automated disaster recovery.",
  },
  {
    id: "cert-2",
    title: "Cloud Professional Architect",
    issuer: "Google Cloud",
    date: "Jul 2023",
    icon: "compass",
    url: "#",
    details:
      "Certifies capability in designing, developing, and managing robust, secure, and scalable cloud solutions on Google Cloud Platform with emphasis on reliability engineering and compliance.",
  },
  {
    id: "cert-3",
    title: "Kubernetes Administrator (CKA)",
    issuer: "Linux Foundation",
    date: "Feb 2023",
    icon: "terminal",
    url: "#",
    details:
      "Performance-based certification verifying hands-on proficiency in cluster installation, networking, RBAC security, storage orchestration, and production workload troubleshooting on Kubernetes.",
  },
  {
    id: "cert-4",
    title: "Frontend Professional Dev",
    issuer: "Meta",
    date: "Nov 2022",
    icon: "code2",
    url: "#",
    details:
      "Comprehensive front-end engineering credential covering modern React architecture, responsive layout systems, accessibility standards, UI/UX engineering, and automated component testing.",
  },
  {
    id: "cert-5",
    title: "PostgreSQL Certified Developer",
    issuer: "PostgreSQL Guild",
    date: "Aug 2022",
    icon: "database",
    url: "#",
    details:
      "Demonstrates deep expertise in relational schema modeling, query execution plans, indexing strategies, transaction isolation, and high-concurrency PostgreSQL performance tuning.",
  },
  {
    id: "cert-6",
    title: "Docker Certified Associate",
    issuer: "Docker Inc",
    date: "Apr 2022",
    icon: "box",
    url: "#",
    details:
      "Verifies foundational and production skills in container image optimization, multi-stage builds, container networking, image security scanning, and orchestration workflows.",
  },
  {
    id: "cert-7",
    title: "Terraform Associate",
    issuer: "HashiCorp",
    date: "Dec 2021",
    icon: "layers",
    url: "#",
    details:
      "Validates Infrastructure as Code (IaC) fluency including modular Terraform authoring, remote state locking, drift management, and automated cloud provisioning pipelines.",
  },
  {
    id: "cert-8",
    title: "MongoDB Developer Associate",
    issuer: "MongoDB Inc",
    date: "Sep 2021",
    icon: "hardDrive",
    url: "#",
    details:
      "Confirms expertise in document data modeling, aggregation pipelines, compound indexing, replication strategies, and performance diagnostics in production MongoDB deployments.",
  },
  {
    id: "cert-9",
    title: "Security Practitioner (SSCP)",
    issuer: "(ISC)²",
    date: "May 2021",
    icon: "shield",
    url: "#",
    details:
      "Industry-recognized security credential covering access controls, cryptography, incident response, network security monitoring, and secure software deployment practices.",
  },
  {
    id: "cert-10",
    title: "Certified ScrumMaster (CSM)",
    issuer: "Scrum Alliance",
    date: "Jan 2021",
    icon: "zap",
    url: "#",
    details:
      "Validates mastery of agile delivery frameworks, sprint planning facilitation, iterative product delivery, and cross-functional engineering team collaboration.",
  },
  {
    id: "cert-11",
    title: "Redis Data Structures Pro",
    issuer: "Redis University",
    date: "Dec 2020",
    icon: "server",
    url: "#",
    verified: true,
    details:
      "Demonstrates advanced command of Redis data structures, distributed caching patterns, pub/sub messaging, rate limiting, and low-latency stream processing.",
  },
  {
    id: "cert-12",
    title: "GraphQL Associate Developer",
    issuer: "Apollo GraphQL",
    date: "Sep 2020",
    icon: "share2",
    url: "#",
    verified: true,
    details:
      "Certifies practical skills in schema-first API design, resolver optimization, federation gateways, and type-safe client caching with Apollo GraphQL.",
  },
  {
    id: "cert-13",
    title: "Networking Specialist",
    issuer: "Cisco DevNet",
    date: "Jun 2020",
    icon: "network",
    url: "#",
    verified: true,
    details:
      "Covers programmable network infrastructure, RESTful network automation, load balancing architectures, and resilient VPC routing topologies.",
  },
  {
    id: "cert-14",
    title: "Node.js Services Specialist",
    issuer: "OpenJS Foundation",
    date: "Mar 2020",
    icon: "cpu",
    url: "#",
    verified: true,
    details:
      "Hands-on certification validating backend service development in Node.js, asynchronous concurrency patterns, stream processing, and secure HTTP API design.",
  },
  {
    id: "cert-15",
    title: "Security+ Certification",
    issuer: "CompTIA",
    date: "Nov 2019",
    icon: "shieldCheck",
    url: "#",
    verified: true,
    details:
      "Establishes core competency in threat assessment, application hardening, identity and access management, and risk mitigation across cloud and web environments.",
  },
  {
    id: "cert-16",
    title: "GitLab Certified CI/CD",
    issuer: "GitLab",
    date: "Aug 2019",
    icon: "gitBranch",
    url: "#",
    verified: true,
    details:
      "Validates expertise in building automated continuous integration and continuous delivery pipelines, artifact caching, automated testing gates, and zero-downtime release strategies.",
  },
  {
    id: "cert-17",
    title: "Elastic Certified Engineer",
    issuer: "Elastic",
    date: "Apr 2019",
    icon: "workflow",
    url: "#",
    verified: true,
    details:
      "Certifies ability to architect, index, query, and tune high-volume Elasticsearch clusters for full-text search, observability pipelines, and structured log analytics.",
  },
  {
    id: "cert-18",
    title: "Site Reliability Associate",
    issuer: "DevOps Institute",
    date: "Feb 2019",
    icon: "gauge",
    url: "#",
    verified: true,
    details:
      "Covers SLO/SLI engineering, error budgets, incident management playbooks, observability instrumentation, and automated chaos resilience testing.",
  },
  {
    id: "cert-19",
    title: "API Design & Architecture",
    issuer: "Postman Academy",
    date: "Oct 2018",
    icon: "webhook",
    url: "#",
    verified: true,
    details:
      "Validates OpenAPI specification design, contract testing, API versioning strategies, idempotent endpoint semantics, and developer documentation standards.",
  },
  {
    id: "cert-20",
    title: "Python Advanced Architect",
    issuer: "Python Institute",
    date: "Jul 2018",
    icon: "code",
    url: "#",
    verified: true,
    details:
      "Demonstrates mastery of Python architecture patterns, asynchronous I/O, data processing pipelines, packaging standards, and backend service optimization.",
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: "proj-1",
    title: "ApexCloud Orchestrator",
    description:
      "Multi-cluster Kubernetes management plane automating zero-downtime microservice deployments across heterogeneous clouds.",
    details:
      "Designed and engineered a unified multi-cluster orchestration control plane that automates canary rollouts, health telemetry, and cross-cloud failover across AWS, GCP, and bare-metal Kubernetes clusters with sub-second state reconciliation.",
    date: "December • 2022",
    icon: "cloud",
    url: "#",
    techStack: ["Next.js", "TypeScript", "Kubernetes", "Go", "PostgreSQL", "Tailwind CSS"],
    liveUrl: "https://apexcloud-orchestrator.example.com",
    githubUrl: "https://github.com/ivandaleclarion/apexcloud-orchestrator",
  },
  {
    id: "proj-2",
    title: "Krypton Pay Gateway",
    description:
      "PCI-DSS compliant payment processing orchestrator delivering resilient webhook deliveries and sub-50ms tokenization.",
    details:
      "Built an enterprise payment routing gateway featuring idempotent ledger transactions, automated retry queues for webhook consumers, encrypted card vaulting, and real-time fraud scoring dashboards.",
    date: "December • 2022",
    icon: "creditCard",
    url: "#",
    techStack: ["TypeScript", "Node.js", "PostgreSQL", "Redis", "Next.js", "Stripe API"],
    liveUrl: "https://krypton-pay.example.com",
    githubUrl: "https://github.com/ivandaleclarion/krypton-pay-gateway",
  },
  {
    id: "proj-3",
    title: "Nova Metrics Engine",
    description:
      "Distributed event telemetry ingesting 40k events/sec with reactive timeseries aggregation and dynamic anomaly alerting.",
    details:
      "Architected a high-throughput observability and metrics workspace capable of streaming 40,000+ telemetry events per second into columnar time-series storage with custom threshold alerts and interactive drill-down charts.",
    date: "December • 2022",
    icon: "activity",
    url: "#",
    techStack: ["Next.js", "TypeScript", "ClickHouse", "Kafka", "Tailwind CSS", "Framer Motion"],
    liveUrl: "https://nova-metrics.example.com",
    githubUrl: "https://github.com/ivandaleclarion/nova-metrics-engine",
  },
  {
    id: "proj-4",
    title: "Veloce Design System",
    description:
      "Accessible component architecture standardizing tokens, primitives, and themes with automated WCAG AAA testing.",
    details:
      "Created a multi-brand UI primitive and design token library powering 12+ internal and customer-facing web apps, complete with automated visual regression pipelines, keyboard navigation primitives, and interactive documentation.",
    date: "December • 2022",
    icon: "palette",
    url: "#",
    techStack: ["React", "TypeScript", "Tailwind CSS", "Storybook", "Framer Motion", "Radix UI"],
    liveUrl: "https://veloce-ui.example.com",
    githubUrl: "https://github.com/ivandaleclarion/veloce-design-system",
  },
  {
    id: "proj-5",
    title: "Hyperion Query Router",
    description:
      "Intelligent federation router and caching proxy resolving distributed GraphQL schemas with low latency query plans.",
    details:
      "Engineered a federated GraphQL edge gateway with query cost analysis, persisted query safelisting, response caching, and distributed tracing across 18 downstream domain microservices.",
    date: "December • 2022",
    icon: "share2",
    url: "#",
    techStack: ["TypeScript", "Apollo GraphQL", "Node.js", "Redis", "Docker", "OpenTelemetry"],
    liveUrl: "https://hyperion-router.example.com",
    githubUrl: "https://github.com/ivandaleclarion/hyperion-query-router",
  },
  {
    id: "proj-6",
    title: "Aether Headless CMS",
    description:
      "Edge-rendered content engine equipped with real-time editorial collaboration, schema validation, and webhooks.",
    details:
      "Developed a modern headless content platform featuring structured visual schema modeling, live preview links, role-based publishing workflows, and instant edge cache invalidation via webhooks.",
    date: "December • 2022",
    icon: "bookOpen",
    url: "#",
    techStack: ["Next.js", "TypeScript", "Supabase", "PostgreSQL", "Tailwind CSS", "WebSockets"],
    liveUrl: "https://aether-cms.example.com",
    githubUrl: "https://github.com/ivandaleclarion/aether-headless-cms",
  },
  {
    id: "proj-7",
    title: "Strata Data Lake",
    description:
      "Automated ingestion and ELT pipelines aggregating multi-region transactional data into columnar analytical stores.",
    details:
      "Built an automated ELT orchestration suite with schema drift detection, incremental partitioning, lineage graphs, and self-service SQL exploration for analytics and finance teams.",
    date: "December • 2022",
    icon: "database",
    url: "#",
    techStack: ["Python", "PostgreSQL", "Apache Parquet", "Airflow", "Next.js", "Docker"],
    liveUrl: "https://strata-lake.example.com",
    githubUrl: "https://github.com/ivandaleclarion/strata-data-lake",
  },
  {
    id: "proj-8",
    title: "Pulse Health Monitor",
    description:
      "HIPAA-compliant patient vitals dashboard with streaming WebSockets and automated doctor triage notification dispatch.",
    details:
      "Delivered a clinical monitoring platform streaming real-time wearable and bedside vitals over encrypted WebSockets, with automated threshold escalation alerts and audit-logged clinician handoffs.",
    date: "December • 2022",
    icon: "heartPulse",
    url: "#",
    techStack: ["Next.js", "TypeScript", "Supabase", "WebSockets", "Tailwind CSS", "Node.js"],
    liveUrl: "https://pulse-health.example.com",
    githubUrl: "https://github.com/ivandaleclarion/pulse-health-monitor",
  },
  {
    id: "proj-9",
    title: "Synthetix CLI Tooling",
    description:
      "Cross-platform developer CLI simplifying monorepo scaffolding, environment variables sync, and localized artifact builds.",
    details:
      "Authored a zero-dependency developer CLI tool that standardizes project bootstrapping, encrypted `.env` vault synchronization across teams, and incremental workspace build caching.",
    date: "December • 2022",
    icon: "terminal",
    url: "#",
    techStack: ["TypeScript", "Node.js", "Turborepo", "esbuild", "GitHub Actions"],
    liveUrl: "https://synthetix-cli.example.com",
    githubUrl: "https://github.com/ivandaleclarion/synthetix-cli",
  },
  {
    id: "proj-10",
    title: "CipherShield Vault",
    description:
      "Zero-knowledge credential encryption vault featuring biometric verification and automated secret rotation pipelines.",
    details:
      "Implemented an end-to-end encrypted secrets manager using client-side AES-256-GCM cryptography, WebAuthn passkey authentication, granular team ACLs, and scheduled API key rotation hooks.",
    date: "December • 2022",
    icon: "shieldCheck",
    url: "#",
    techStack: ["Next.js", "TypeScript", "WebAuthn", "PostgreSQL", "Supabase", "Tailwind CSS"],
    liveUrl: "https://ciphershield.example.com",
    githubUrl: "https://github.com/ivandaleclarion/ciphershield-vault",
  },
  {
    id: "proj-11",
    title: "OmniSearch AI",
    description:
      "Semantic vector search discovery engine indexing enterprise internal documentation with hybrid sparse-dense rankers.",
    details:
      "Built an enterprise knowledge search engine combining BM25 lexical matching with `pgvector` embeddings, citation highlighting, permission-aware indexing, and sub-150ms retrieval latency.",
    date: "December • 2022",
    icon: "brain",
    url: "#",
    techStack: ["Next.js", "Python", "PostgreSQL", "pgvector", "TypeScript", "Tailwind CSS"],
    liveUrl: "https://omnisearch-ai.example.com",
    githubUrl: "https://github.com/ivandaleclarion/omnisearch-ai",
  },
  {
    id: "proj-12",
    title: "Luminary Analytics",
    description:
      "Web analytics workspace providing privacy-first user attribution graphs without storing cookies or identifiable data.",
    details:
      "Engineered a lightweight (<1.5KB) privacy-focused web analytics platform offering live traffic maps, funnel conversion tracking, custom event APIs, and GDPR-compliant cookieless sessions.",
    date: "December • 2022",
    icon: "barChart3",
    url: "#",
    techStack: ["Next.js", "TypeScript", "Supabase", "PostgreSQL", "Tailwind CSS", "Recharts"],
    liveUrl: "https://luminary-analytics.example.com",
    githubUrl: "https://github.com/ivandaleclarion/luminary-analytics",
  },
  {
    id: "proj-13",
    title: "Kite Composable Commerce",
    description:
      "High-velocity storefront checkout with optimistic updates, inventory locks, and automated currency localization.",
    details:
      "Architected a headless e-commerce storefront and checkout engine featuring distributed inventory reservations, instant optimistic cart interactions, multi-currency pricing, and edge-cached catalog pages.",
    date: "December • 2022",
    icon: "store",
    url: "#",
    techStack: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "Redis", "Stripe"],
    liveUrl: "https://kite-commerce.example.com",
    githubUrl: "https://github.com/ivandaleclarion/kite-composable-commerce",
  },
  {
    id: "proj-14",
    title: "SyncPulse Event Relayer",
    description:
      "Transactional change data capture (CDC) engine replicating database mutation logs into stream consumers.",
    details:
      "Developed a reliable Change Data Capture relay pipeline reading PostgreSQL logical replication slots to deliver ordered, exactly-once domain events to downstream analytics and notification services.",
    date: "December • 2022",
    icon: "workflow",
    url: "#",
    techStack: ["Go", "PostgreSQL", "Kafka", "TypeScript", "Docker", "Prometheus"],
    liveUrl: "https://syncpulse.example.com",
    githubUrl: "https://github.com/ivandaleclarion/syncpulse-event-relayer",
  },
  {
    id: "proj-15",
    title: "Stratus CDN Edge Router",
    description:
      "Edge computing runtime handling header rewriting, image compression on-the-fly, and geo-targeted routing.",
    details:
      "Created a programmable edge reverse proxy with automated WebP/AVIF media optimization, geo-routing policies, A/B traffic splitting, and real-time edge cache hit telemetry.",
    date: "December • 2022",
    icon: "refreshCw",
    url: "#",
    techStack: ["TypeScript", "Cloudflare Workers", "Next.js", "Rust", "Tailwind CSS"],
    liveUrl: "https://stratus-edge.example.com",
    githubUrl: "https://github.com/ivandaleclarion/stratus-cdn-edge-router",
  },
  {
    id: "proj-16",
    title: "DevBoard Terminal IDE",
    description:
      "In-browser WebAssembly-based sandbox environment providing compiled instant previews for modern frameworks.",
    details:
      "Engineered an interactive browser workspace combining WebContainers, split-pane code editing, live HMR previews, and shareable snapshot links for rapid prototyping and technical interviews.",
    date: "December • 2022",
    icon: "terminal",
    url: "#",
    techStack: ["Next.js", "TypeScript", "WebAssembly", "Monaco Editor", "Tailwind CSS"],
    liveUrl: "https://devboard-ide.example.com",
    githubUrl: "https://github.com/ivandaleclarion/devboard-terminal-ide",
  },
];
