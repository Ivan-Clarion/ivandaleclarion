import { PROFILE } from "@/data/portfolio";

function Shimmer({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-surface-container-high/80 border border-outline-variant/20 ${className}`}
    />
  );
}

export function TechStackSkeleton() {
  const widths = ["w-24", "w-32", "w-20", "w-24", "w-28", "w-36"];
  return (
    <div
      role="status"
      aria-label="Loading technologies"
      className="flex flex-wrap items-center gap-2"
    >
      {widths.map((w, idx) => (
        <Shimmer key={idx} className={`h-7 ${w} rounded-full`} />
      ))}
      <span className="sr-only">Loading core technologies...</span>
    </div>
  );
}

export function EducationSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading educational background"
      className="flex flex-col gap-3 p-4 rounded-2xl bg-surface-container-lowest/80 border border-outline-variant/35"
    >
      <div className="flex items-start gap-3">
        <Shimmer className="w-9 h-9 rounded-full shrink-0" />
        <div className="flex flex-col gap-2 flex-1">
          <Shimmer className="w-48 h-4 rounded-lg" />
          <Shimmer className="w-36 h-3.5 rounded-full" />
        </div>
        <Shimmer className="w-20 h-6 rounded-full shrink-0" />
      </div>
      <span className="sr-only">Loading educational background...</span>
    </div>
  );
}

export function ExperienceSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading work experience"
      className="relative w-full max-w-5xl mx-auto py-4"
    >
      <div className="absolute left-4 md:left-1/2 top-4 bottom-4 w-[2px] -translate-x-1/2 bg-outline-variant/30 hidden md:block" />
      <div className="flex flex-col gap-12 md:gap-16 py-4 px-1">
        {[0, 1].map((idx) => {
          const isLeft = idx % 2 === 0;
          const card = (
            <div className="flex flex-col gap-4 p-6 sm:p-8 rounded-[2rem] bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/40 shadow-[0_8px_32px_rgba(0,0,0,0.04)]">
              <div className="flex items-center justify-between">
                <Shimmer className="w-8 h-8 rounded-full" />
                <Shimmer className="w-20 h-6 rounded-full" />
              </div>
              <div className="flex flex-col gap-2">
                <Shimmer className="w-32 h-3.5 rounded-full" />
                <Shimmer className="w-52 h-6 rounded-xl" />
                <Shimmer className="w-36 h-4 rounded-lg" />
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <Shimmer className="w-full h-3.5 rounded-full" />
                <Shimmer className="w-4/5 h-3.5 rounded-full" />
              </div>
            </div>
          );

          return (
            <div
              key={idx}
              className="relative flex flex-col md:flex-row items-center w-full"
            >
              {isLeft ? (
                <>
                  <div className="w-full md:w-1/2 md:pr-12">{card}</div>
                  <div className="hidden md:block w-1/2 md:pl-12" />
                </>
              ) : (
                <>
                  <div className="hidden md:block w-1/2 md:pr-12" />
                  <div className="w-full md:w-1/2 md:pl-12">{card}</div>
                </>
              )}
            </div>
          );
        })}
      </div>
      <span className="sr-only">Loading work experience...</span>
    </div>
  );
}

export function CertificationsSkeleton() {
  return (
    <div role="status" aria-label="Loading certifications" className="w-full flex flex-col gap-12">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 pt-2">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between p-5 rounded-[2rem] bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/40 shadow-[0_8px_32px_rgba(0,0,0,0.04)] min-h-[220px]"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <Shimmer className="w-8 h-8 rounded-full" />
                <Shimmer className="w-14 h-3.5 rounded-full" />
              </div>
              <div className="flex flex-col gap-2 mt-1">
                <Shimmer className="w-full h-4 rounded-lg" />
                <Shimmer className="w-3/4 h-4 rounded-lg" />
                <Shimmer className="w-2/3 h-3 rounded-full mt-1" />
              </div>
            </div>
            <div className="pt-3 border-t border-outline-variant/20">
              <Shimmer className="w-full h-9 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-outline-variant/20">
        <Shimmer className="w-44 h-4 rounded-full" />
        <Shimmer className="w-36 h-11 rounded-full" />
      </div>
      <span className="sr-only">Loading certifications...</span>
    </div>
  );
}

export function ProjectsSkeleton() {
  return (
    <div role="status" aria-label="Loading featured projects" className="w-full flex flex-col gap-12">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between p-6 rounded-[2rem] bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/40 shadow-[0_8px_32px_rgba(0,0,0,0.04)] min-h-[320px]"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <Shimmer className="w-28 h-3.5 rounded-full" />
                <Shimmer className="w-8 h-8 rounded-full" />
              </div>
              <div className="flex flex-col gap-2.5 mt-1">
                <Shimmer className="w-3/4 h-5 rounded-lg" />
                <Shimmer className="w-full h-3.5 rounded-full mt-1" />
                <Shimmer className="w-full h-3.5 rounded-full" />
                <Shimmer className="w-2/3 h-3.5 rounded-full" />
              </div>
            </div>
            <div className="pt-4 border-t border-outline-variant/20">
              <Shimmer className="w-full h-10 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-outline-variant/20">
        <Shimmer className="w-40 h-4 rounded-full" />
        <Shimmer className="w-36 h-11 rounded-full" />
      </div>
      <span className="sr-only">Loading featured projects...</span>
    </div>
  );
}

export function ContactSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading contact details"
      className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch"
    >
      <div className="flex flex-col gap-4">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/10 flex-1"
          >
            <div className="flex items-center gap-4 flex-1">
              <div className="w-12 h-12 rounded-xl bg-white/10 animate-pulse shrink-0" />
              <div className="flex flex-col gap-2 flex-1">
                <div className="w-24 h-3 rounded-full bg-white/10 animate-pulse" />
                <div className="w-48 h-5 rounded-lg bg-white/15 animate-pulse" />
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-white/10 animate-pulse shrink-0 ml-3" />
          </div>
        ))}
      </div>

      <div className="flex flex-col justify-between p-6 sm:p-8 rounded-2xl bg-white/5 border border-white/10">
        <div className="flex flex-col gap-3">
          <div className="w-16 h-3 rounded-full bg-white/10 animate-pulse" />
          <div className="w-44 h-6 rounded-lg bg-white/15 animate-pulse" />
          <div className="w-full h-4 rounded-full bg-white/10 animate-pulse" />
        </div>
        <div className="pt-6 mt-4 border-t border-white/10 flex items-center gap-4">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="w-14 h-14 rounded-full bg-white/10 animate-pulse" />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading contact details...</span>
    </div>
  );
}

export function PortfolioPageSkeleton() {
  return (
    <div className="flex flex-col w-full">
      {/* Hero Skeleton */}
      <section className="relative w-full overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-6 md:px-12 pt-16 md:pt-24 pb-20">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
            <div className="flex-1 flex flex-col items-start max-w-2xl w-full">
              <h1 className="font-headline text-4xl sm:text-5xl lg:text-[54px] font-bold text-on-surface tracking-tight leading-[1.12] mb-6">
                {PROFILE.headline}
              </h1>
              <p className="text-on-surface-variant text-lg md:text-xl leading-relaxed mb-8 max-w-xl">
                {PROFILE.bio}
              </p>
              <div className="flex flex-wrap items-center gap-4 mb-12">
                <Shimmer className="w-40 h-12 rounded-full" />
                <Shimmer className="w-40 h-12 rounded-full" />
              </div>
              <div className="flex flex-col gap-3 w-full border-t border-outline-variant/30 pt-6">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface-variant">
                  Core Technologies &amp; Stack
                </span>
                <TechStackSkeleton />
              </div>
              <div className="flex flex-col gap-3 w-full border-t border-outline-variant/30 pt-6 mt-6">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface-variant">
                  Educational Background
                </span>
                <EducationSkeleton />
              </div>
            </div>
            <div className="flex-1 flex justify-center items-center w-full max-w-lg lg:max-w-none py-8">
              <Shimmer className="w-[280px] h-[360px] sm:w-[330px] sm:h-[420px] rounded-[2.2rem] -rotate-4" />
            </div>
          </div>
        </div>
      </section>

      {/* Experience Skeleton */}
      <section className="relative w-full py-20 px-6 md:px-12 border-t border-outline-variant/30">
        <div className="max-w-7xl mx-auto flex flex-col gap-12">
          <div className="flex flex-col gap-2">
            <Shimmer className="w-80 h-10 rounded-2xl" />
            <Shimmer className="w-full max-w-xl h-5 rounded-full" />
          </div>
          <ExperienceSkeleton />
        </div>
      </section>

      {/* Certifications Skeleton */}
      <section className="relative w-full py-20 px-6 md:px-12 border-t border-outline-variant/30">
        <div className="max-w-7xl mx-auto flex flex-col gap-12">
          <div className="flex flex-col gap-2">
            <Shimmer className="w-72 h-10 rounded-2xl" />
            <Shimmer className="w-full max-w-xl h-5 rounded-full" />
          </div>
          <CertificationsSkeleton />
        </div>
      </section>

      {/* Projects Skeleton */}
      <section className="relative w-full py-20 px-6 md:px-12 border-t border-outline-variant/30">
        <div className="max-w-7xl mx-auto flex flex-col gap-12">
          <div className="flex flex-col gap-2">
            <Shimmer className="w-64 h-10 rounded-2xl" />
            <Shimmer className="w-full max-w-xl h-5 rounded-full" />
          </div>
          <ProjectsSkeleton />
        </div>
      </section>

      {/* Contact Skeleton */}
      <section className="relative w-full py-20 px-6 md:px-12 border-t border-outline-variant/30">
        <div className="max-w-7xl mx-auto">
          <div className="bg-neutral-950 text-white rounded-[2.5rem] p-8 md:p-14 border border-white/10 shadow-2xl flex flex-col gap-10">
            <div className="flex flex-col gap-4 max-w-2xl">
              <div className="w-28 h-6 rounded-full bg-white/10 animate-pulse" />
              <div className="w-96 max-w-full h-10 rounded-2xl bg-white/15 animate-pulse" />
            </div>
            <ContactSkeleton />
          </div>
        </div>
      </section>
    </div>
  );
}
