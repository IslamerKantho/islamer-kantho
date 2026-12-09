"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { Pin, ExternalLink, Sparkles } from "lucide-react";
import { imageBuilder } from "@/lib/sanity";
import { DEFAULT_PINNED_LINKS } from "@/services/sanity.service";

const CATEGORY_LABELS = {
  "quran-hadith": "কুরআন-হাদিস",
  research: "গবেষণা ও ফতোয়া",
  library: "লাইব্রেরি",
  organization: "প্রতিষ্ঠান",
};

function extractDomain(url, explicitDomain) {
  if (explicitDomain) return String(explicitDomain).trim();
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function PinnedLinksWidget({ links, className }) {
  const [hoveredLink, setHoveredLink] = useState(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [imageErrors, setImageErrors] = useState({});

  const normalizedLinks = useMemo(() => {
    const source =
      Array.isArray(links) && links.length > 0 ? links : DEFAULT_PINNED_LINKS;

    return source
      .filter((item) => item && item.url && item.name)
      .map((item, idx) => {
        const id = item._key || item.id || `${item.url}-${idx}`;
        const domain = extractDomain(item.url, item.domain);
        const logoUrl = item.logo
          ? imageBuilder(item.logo).width(96).height(96).auto("format").url()
          : domain
            ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
            : "";

        return {
          ...item,
          id,
          domain,
          logoUrl,
          category: item.category || "other",
        };
      });
  }, [links]);

  const availableTabs = useMemo(() => {
    const cats = Array.from(
      new Set(
        normalizedLinks
          .map((l) => l.category)
          .filter((cat) => cat && CATEGORY_LABELS[cat])
      )
    );
    return [
      { key: "all", label: "সব লিংক" },
      ...cats.map((key) => ({ key, label: CATEGORY_LABELS[key] })),
    ];
  }, [normalizedLinks]);

  const filteredLinks =
    activeCategory === "all"
      ? normalizedLinks
      : normalizedLinks.filter((l) => l.category === activeCategory);

  const handleImageError = (id) => {
    setImageErrors((prev) => ({ ...prev, [id]: true }));
  };

  if (normalizedLinks.length === 0) {
    return null;
  }

  return (
    <div
      className={clsx(
        "rounded-xl bg-white border border-slate-200/90 p-5 shadow-2xs overflow-hidden",
        className
      )}
    >
      {/* Widget Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Pin className="h-4 w-4" aria-hidden="true" />
          </div>
          <h3 className="m-0 text-[15px] font-bold text-slate-900 leading-tight truncate">
            Pinned Links
          </h3>
        </div>
      </div>

      {/* Category Filter Tabs (only shown when categorized links exist) */}
      {availableTabs.length > 1 && (
        <div className="flex items-center gap-1 pt-3 pb-2 border-b border-slate-100 overflow-x-auto no-scrollbar">
          {availableTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveCategory(tab.key)}
              className={clsx(
                "px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer shrink-0",
                activeCategory === tab.key
                  ? "bg-primary text-secondary font-bold"
                  : "text-slate-600 hover:bg-primary/8 hover:text-slate-900"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Mini Logos Grid */}
      <div className="pt-3">
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-2.5">
          {filteredLinks.map((item) => {
            const hasError = imageErrors[item.id] || !item.logoUrl;
            const isHovered = hoveredLink?.id === item.id;
            const initialChar = (item.nameEn || item.name || "?")
              .trim()
              .charAt(0)
              .toUpperCase();

            return (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title={
                  item.description
                    ? `${item.name}${item.nameEn ? ` (${item.nameEn})` : ""} — ${item.description}`
                    : item.name
                }
                aria-label={`${item.name} ওয়েবসাইট দেখুন`}
                onMouseEnter={() => setHoveredLink(item)}
                onMouseLeave={() => setHoveredLink(null)}
                onFocus={() => setHoveredLink(item)}
                onBlur={() => setHoveredLink(null)}
                className={clsx(
                  "group relative flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-200 cursor-pointer no-underline",
                  "bg-white hover:bg-primary/5 hover:border-primary/50 hover:shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1",
                  isHovered
                    ? "border-primary shadow-2xs scale-105"
                    : "border-slate-200/80"
                )}
              >
                <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 border border-slate-200/70 p-1.5 shadow-2xs group-hover:scale-105 transition-transform">
                  {!hasError ? (
                    <img
                      src={item.logoUrl}
                      alt={`${item.nameEn || item.name} logo`}
                      width={28}
                      height={28}
                      loading="lazy"
                      onError={() => handleImageError(item.id)}
                      className="!h-7 !w-7 !object-contain rounded-xs"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-xs font-bold text-xs bg-primary/10 text-primary">
                      {initialChar}
                    </div>
                  )}

                  <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ExternalLink
                      className="h-2 w-2 text-primary"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* Dynamic Hover / Active Preview Info Box */}
      <div className="mt-3 min-h-[72px] rounded-xl border border-primary/15 bg-primary/5 p-2.5 transition-all">
        {hoveredLink ? (
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900">
                  {hoveredLink.name}
                </span>
                {hoveredLink.nameEn && (
                  <span className="text-[11px] font-medium text-slate-500">
                    ({hoveredLink.nameEn})
                  </span>
                )}
              </div>
              {hoveredLink.description && (
                <p className="m-0 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                  {hoveredLink.description}
                </p>
              )}
            </div>
            <a
              href={hoveredLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline mt-0.5 no-underline"
            >
              <span>ভিজিট</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <div className="flex items-center gap-2 h-full py-1 text-[11px] text-slate-600">
            <Sparkles
              className="h-4 w-4 text-primary shrink-0"
              aria-hidden="true"
            />
            <span>
              লোগোতে ক্লিক করে পিন করা ইসলামিক ওয়েবসাইট ও রিসোর্সসমূহে প্রবেশ করুন।
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default PinnedLinksWidget;
