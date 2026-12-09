import Link from "next/link";
import Image from "next/image";
import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import { imageBuilder } from "@/lib/sanity";
import { DEFAULT_SIDEBAR_FEATURE_BANNER } from "@/services/sanity.service";

export function SidebarFeatureBanner({ banner, className }) {
  const activeBanner = banner || DEFAULT_SIDEBAR_FEATURE_BANNER;

  if (activeBanner?.enabled === false) {
    return null;
  }

  const title = activeBanner?.title || DEFAULT_SIDEBAR_FEATURE_BANNER.title;
  const kicker = activeBanner?.kicker || DEFAULT_SIDEBAR_FEATURE_BANNER.kicker;
  const description =
    activeBanner?.description || DEFAULT_SIDEBAR_FEATURE_BANNER.description;
  const ctaText =
    activeBanner?.ctaText || DEFAULT_SIDEBAR_FEATURE_BANNER.ctaText;
  const ctaUrl = activeBanner?.ctaUrl || DEFAULT_SIDEBAR_FEATURE_BANNER.ctaUrl;

  const imageUrl = activeBanner?.image
    ? imageBuilder(activeBanner.image)
        .width(720)
        .height(405)
        .auto("format")
        .url()
    : "/img/banner.jpg";

  const isExternal = /^https?:\/\//i.test(ctaUrl || "");

  return (
    <section
      aria-label={title}
      className={clsx(
        "rounded-xl bg-white border border-slate-200/90 overflow-hidden shadow-2xs",
        className
      )}
    >
      <div className="relative w-full aspect-video bg-primary/10 overflow-hidden border-b border-slate-200/80">
        <Image
          src={imageUrl}
          alt={title}
          width={720}
          height={405}
          sizes="(max-width: 1024px) 100vw, 380px"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
      </div>

      <div className="p-5">
        {kicker && (
          <p className="m-0 mb-1.5 text-[11px] font-bold tracking-wide text-primary">
            {kicker}
          </p>
        )}

        <h3 className="m-0 text-[16px] font-bold text-slate-900 leading-snug text-balance">
          {title}
        </h3>

        {description && (
          <p className="m-0 mt-2 text-xs text-slate-600 leading-relaxed line-clamp-3">
            {description}
          </p>
        )}

        {ctaUrl && ctaText && (
          <div className="mt-4">
            {isExternal ? (
              <a
                href={ctaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-secondary hover:bg-primary/90 transition-colors no-underline"
              >
                <span>{ctaText}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href={ctaUrl}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-secondary hover:bg-primary/90 transition-colors no-underline"
              >
                <span>{ctaText}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default SidebarFeatureBanner;
