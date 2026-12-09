import Image from "next/image";
import Link from "next/link";
import { memo } from "react";
import { imageBuilder } from "@/lib/sanity";
import { formatBanglaDate } from "@/utils/banglaDate.utils";
import clsx from "clsx";

const HeroBanner = ({ className, post, ...rest }) => {
  if (!post) return null;

  const primaryCategory = Array.isArray(post?.categories)
    ? post.categories[0]
    : post?.category || post?.categories;
  const publishDate =
    post?.date?.updatedAt || post?.date?.createdAt || post?.publishedAt;
  const formattedDate = publishDate ? formatBanglaDate(publishDate) : "";

  return (
    <section
      className={clsx(
        "w-full max-h-[600px] relative block border-b-[6px] border-b-primary overflow-hidden",
        className
      )}
      {...rest}
    >
      <div className="w-full max-h-[600px] absolute inset-0 -z-10">
        {post?.coverImage && (
          <Image
            alt={post?.title || "Banner"}
            src={imageBuilder(post?.coverImage)
              .width(1920)
              .height(1080)
              .auto("format")
              .url()}
            fill
            priority
            loading="eager"
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-center"
          />
        )}
      </div>

      <div className="min-h-[340px] sm:min-h-[440px] md:min-h-[500px] xl:min-h-[560px] max-h-[600px] bg-gradient-to-t from-black/85 via-black/45 to-black/20 flex items-end">
        <div className="container w-full py-7 sm:py-10 md:py-16 flex flex-col justify-end items-start">
          {primaryCategory?.title && (
            <div className="mb-3">
              {primaryCategory.slug ? (
                <Link
                  href={`/category/${primaryCategory.slug}`}
                  className="inline-block rounded bg-secondary px-3 py-1 text-xs font-bold text-primary no-underline hover:bg-white transition-colors"
                >
                  {primaryCategory.title}
                </Link>
              ) : (
                <span className="inline-block rounded bg-secondary px-3 py-1 text-xs font-bold text-primary">
                  {primaryCategory.title}
                </span>
              )}
            </div>
          )}

          <h1 className="max-w-[825px] text-[22px] sm:text-[30px] md:text-[40px] leading-[1.4] sm:leading-[1.38] md:leading-[1.32] font-bold text-white text-balance m-0">
            <Link
              href={`/article/${post?.slug}`}
              title={post?.title}
              className="text-white no-underline hover:underline"
            >
              {post?.title}
            </Link>
          </h1>

          {post?.excerpt && (
            <p className="max-w-[780px] mt-2.5 md:mt-4 text-[13px] sm:text-[15px] leading-[1.65] text-white/85 line-clamp-3 mb-0">
              {post.excerpt}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-4 sm:gap-6">
            {(post?.author?.name || formattedDate) && (
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-white/80 font-medium">
                {post?.author?.name && (
                  <span className="text-white font-semibold">
                    {post.author.name}
                  </span>
                )}
                {post?.author?.name && formattedDate && (
                  <span aria-hidden="true" className="text-white/40">
                    ·
                  </span>
                )}
                {formattedDate && <span>{formattedDate}</span>}
              </div>
            )}

            {post?.slug && (
              <Link
                href={`/article/${post.slug}`}
                className="inline-flex h-10 items-center justify-center rounded-md bg-secondary px-5 text-xs sm:text-sm font-bold text-primary no-underline transition-colors hover:bg-white shadow-xs"
              >
                পুরো পড়ুন
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default memo(HeroBanner);
