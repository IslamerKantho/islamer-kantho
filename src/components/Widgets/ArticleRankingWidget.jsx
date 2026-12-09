"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import clsx from "clsx";
import {
  TrendingUp,
  Flame,
  Award,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import { imageBuilder } from "@/lib/sanity";
import {
  estimateReadingTime,
  toBanglaDigits,
  formatBanglaDate,
} from "@/utils/banglaDate.utils";
import { rankArticles } from "@/utils/articleRanking.utils";

export function ArticleRankingWidget({ posts = [], className }) {
  const [activeTab, setActiveTab] = useState("trending");

  const displayedPosts = useMemo(
    () => rankArticles(posts, activeTab, { limit: 5 }),
    [posts, activeTab]
  );

  if (displayedPosts.length === 0) {
    return null;
  }

  const getRankBadgeStyle = (index) => {
    switch (index) {
      case 0:
        return "bg-amber-500 text-white font-bold ring-2 ring-amber-400/30 shadow-2xs";
      case 1:
        return "bg-slate-700 text-white font-bold";
      case 2:
        return "bg-amber-700 text-white font-bold";
      default:
        return "bg-primary/10 text-primary font-semibold border border-primary/15";
    }
  };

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
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
          <h3 className="m-0 text-[15px] font-bold text-slate-900 leading-tight truncate">
            শীর্ষ প্রবন্ধ র‍্যাংকিং
          </h3>
        </div>

        {/* Tab switchers */}
        <div className="flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("trending")}
            aria-pressed={activeTab === "trending"}
            className={clsx(
              "flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap",
              activeTab === "trending"
                ? "bg-white text-primary shadow-2xs font-bold"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Flame className="h-3 w-3 text-amber-500" aria-hidden="true" />
            <span>ট্রেন্ডিং</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("allTime")}
            aria-pressed={activeTab === "allTime"}
            className={clsx(
              "flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap",
              activeTab === "allTime"
                ? "bg-white text-primary shadow-2xs font-bold"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Award className="h-3 w-3 text-primary" aria-hidden="true" />
            <span>জনপ্রিয়</span>
          </button>
        </div>
      </div>

      {/* Ranked Items List */}
      <div className="mt-2 divide-y divide-slate-100">
        {displayedPosts.map((post, index) => {
          const readingTime = estimateReadingTime(post?.excerpt || "");
          const rankNumber = toBanglaDigits(index + 1);
          const categoryTitle =
            post?.category?.title ||
            post?.categories?.[0]?.title ||
            "প্রবন্ধ";
          const categorySlug =
            post?.category?.slug || post?.categories?.[0]?.slug || "";
          const publishedDate =
            post?.publishedAt ||
            post?.date?.updatedAt ||
            post?.date?.createdAt;
          const thumbUrl = post?.coverImage
            ? imageBuilder(post.coverImage)
                .width(160)
                .height(160)
                .auto("format")
                .url()
            : "/img/banner.jpg";

          return (
            <div
              key={post?._id || post?.slug || index}
              className="group flex items-start gap-3 py-3 transition-colors hover:bg-slate-50/90 rounded-lg px-1.5 -mx-1.5"
            >
              {/* Rank Number Badge */}
              <div
                className={clsx(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs tabular-nums transition-transform group-hover:scale-105 mt-0.5",
                  getRankBadgeStyle(index)
                )}
                aria-label={`র‍্যাংক ${rankNumber}`}
              >
                {rankNumber}
              </div>

              {/* Content info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1">
                  {categorySlug ? (
                    <Link
                      href={`/category/${categorySlug}`}
                      className="font-bold text-primary hover:underline truncate max-w-[110px] no-underline"
                    >
                      {categoryTitle}
                    </Link>
                  ) : (
                    <span className="font-bold text-primary truncate max-w-[110px]">
                      {categoryTitle}
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <BookOpen className="h-3 w-3 opacity-70" aria-hidden="true" />
                    {readingTime}
                  </span>
                </div>

                <Link
                  href={`/article/${post?.slug}`}
                  className="block text-[13px] font-bold text-slate-900 leading-snug line-clamp-2 transition-colors group-hover:text-primary no-underline"
                >
                  {post?.title}
                </Link>

                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="truncate max-w-[130px]">
                    {post?.author?.name || "ইসলামের কন্ঠ ডেস্ক"}
                  </span>
                  {publishedDate && (
                    <span className="shrink-0">
                      {formatBanglaDate(publishedDate)}
                    </span>
                  )}
                </div>
              </div>

              {/* Compact Cover Thumbnail */}
              <Link
                href={`/article/${post?.slug}`}
                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100 border border-slate-200/70"
                tabIndex={-1}
                aria-hidden="true"
              >
                <Image
                  src={thumbUrl}
                  alt={post?.title || "প্রবন্ধ"}
                  width={56}
                  height={56}
                  sizes="56px"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Footer Link */}
      <div className="mt-3 pt-3 border-t border-slate-200/80 text-center">
        <Link
          href="/archive"
          className="inline-flex items-center gap-1 text-xs font-bold text-primary transition-all hover:underline hover:gap-1.5 no-underline"
        >
          <span>সকল প্রবন্ধের আর্কাইভ দেখুন</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default ArticleRankingWidget;
