import { useMemo } from "react";
import PropTypes from "prop-types";
import Image from "next/image";
import BlockContent from "@sanity/block-content-to-react";
import dynamic from "next/dynamic";
import {
  BookOpen,
  Quote,
  Info,
  CheckCircle,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { sanityConfig, imageBuilder } from "../../lib/sanity";
import { buildBlockAnchorMap } from "../../utils/articleContent.utils";
import markdownStyles from "../../styles/markdownStyles.module.css";

const ReactPlayer = dynamic(() => import("react-player"), { ssr: false });

if (BlockContent && BlockContent.defaultProps) {
  delete BlockContent.defaultProps;
}

const SCALE_CLASS_MAP = {
  sm: markdownStyles.scaleSm,
  base: markdownStyles.scaleBase,
  lg: markdownStyles.scaleLg,
  xl: markdownStyles.scaleXl,
};

export default function SingleArticleContent({
  content,
  fontScale = "base",
  activeBlockKey = null,
  isReadingMode = false,
}) {
  const normalizedBlocks = useMemo(() => {
    if (!Array.isArray(content)) return [];
    return content.map((block, idx) => ({
      ...block,
      _key: block?._key || `block-${idx}`,
    }));
  }, [content]);

  const anchorMap = useMemo(
    () => buildBlockAnchorMap(normalizedBlocks),
    [normalizedBlocks]
  );

  const serializers = useMemo(
    () => ({
      marks: {
        left: ({ children }) => (
          <span className="block text-left w-full">{children}</span>
        ),
        center: ({ children }) => (
          <span className="block text-center w-full">{children}</span>
        ),
        right: ({ children }) => (
          <span className="block text-right w-full">{children}</span>
        ),
        justify: ({ children }) => (
          <span className="block text-justify w-full">{children}</span>
        ),
        code: ({ children }) => (
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-primary">
            {children}
          </code>
        ),
        link: ({ children, mark }) => {
          const href = mark?.href || "#";
          const isExternal = /^https?:\/\//.test(href);
          return (
            <a
              href={href}
              {...(isExternal
                ? { target: "_blank", rel: "noopener noreferrer nofollow" }
                : {})}
              className="text-primary underline underline-offset-2 hover:text-[#033b3b] font-medium"
            >
              {children}
            </a>
          );
        },
      },
      types: {
        block: (props) => {
          const { node, children } = props;
          const style = node?.style || "normal";
          const blockKey = node?._key;
          const anchorId =
            (blockKey && anchorMap[blockKey]) ||
            (blockKey ? `article-block-${blockKey}` : undefined);
          const isActive = Boolean(blockKey && activeBlockKey === blockKey);

          const activeHighlightClass = isActive
            ? "bg-[#D1BB9E]/25 ring-1 ring-[#044f4f]/30 rounded-lg px-3 py-2 transition-all duration-300"
            : "transition-colors duration-200";

          if (style === "h1") {
            return (
              <h1 id={anchorId} className={`scroll-mt-24 ${activeHighlightClass}`}>
                {children}
              </h1>
            );
          }
          if (style === "h2") {
            return (
              <h2 id={anchorId} className={`scroll-mt-24 ${activeHighlightClass}`}>
                {children}
              </h2>
            );
          }
          if (style === "h3") {
            return (
              <h3 id={anchorId} className={`scroll-mt-24 ${activeHighlightClass}`}>
                {children}
              </h3>
            );
          }
          if (style === "h4") {
            return (
              <h4 id={anchorId} className={`scroll-mt-24 ${activeHighlightClass}`}>
                {children}
              </h4>
            );
          }
          if (style === "blockquote") {
            return (
              <blockquote
                id={anchorId}
                className={`scroll-mt-24 border-l-4 border-primary bg-primary/5 px-6 py-4 italic rounded-r-lg ${activeHighlightClass}`}
              >
                {children}
              </blockquote>
            );
          }

          return (
            <p id={anchorId} className={`scroll-mt-24 ${activeHighlightClass}`}>
              {children}
            </p>
          );
        },
        quranVerse: ({ node }) => {
          const blockKey = node?._key;
          const anchorId =
            (blockKey && anchorMap[blockKey]) ||
            (blockKey ? `article-block-${blockKey}` : undefined);
          const isActive = Boolean(blockKey && activeBlockKey === blockKey);
          const surahLabel = node.surahInfo || node.source;
          const translationText = node.translation || node.banglaTranslation;

          return (
            <div
              id={anchorId}
              className={`my-8 rounded-xl border border-primary/30 bg-primary/5 p-6 shadow-xs relative overflow-hidden scroll-mt-24 transition-all duration-300 ${
                isReadingMode ? "max-w-[580px] mx-auto" : ""
              } ${isActive ? "ring-2 ring-primary" : ""}`}
            >
              <div
                className="absolute top-0 right-0 transform translate-x-4 -translate-y-4 text-primary/5 pointer-events-none"
                aria-hidden="true"
              >
                <BookOpen className="w-32 h-32" />
              </div>

              {surahLabel && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white mb-4">
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{surahLabel}</span>
                </div>
              )}

              {node.arabicText && (
                <p
                  className="text-right text-2xl sm:text-3xl leading-[2.2]! mb-3 font-medium select-all text-slate-900"
                  lang="ar"
                  dir="rtl"
                >
                  {node.arabicText}
                </p>
              )}

              {translationText && (
                <div className="mt-4 pt-4 border-t border-primary/20">
                  <p className="mb-0! text-[15px]! leading-relaxed font-semibold text-slate-800">
                    <strong className="text-primary font-bold">অনুবাদ: </strong>
                    &ldquo;{translationText}&rdquo;
                  </p>
                </div>
              )}
            </div>
          );
        },
        hadith: ({ node }) => {
          const blockKey = node?._key;
          const anchorId =
            (blockKey && anchorMap[blockKey]) ||
            (blockKey ? `article-block-${blockKey}` : undefined);
          const isActive = Boolean(blockKey && activeBlockKey === blockKey);
          const banglaText = node.banglaText || node.translation;

          return (
            <div
              id={anchorId}
              className={`my-8 rounded-xl border border-[#E2D9C8] bg-[#FAF8F5] p-6 shadow-xs relative scroll-mt-24 transition-all duration-300 ${
                isReadingMode ? "max-w-[580px] mx-auto" : ""
              } ${isActive ? "ring-2 ring-primary" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>হাদিস শরিফ</span>
                </div>
                {node.source && (
                  <span className="rounded bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {node.source}
                  </span>
                )}
              </div>

              {node.narrator && (
                <p className="text-xs text-slate-600 mb-2 italic">
                  হজরত {node.narrator} (রা.) থেকে বর্ণিত:
                </p>
              )}

              {node.arabicText && (
                <p
                  dir="rtl"
                  lang="ar"
                  className="text-xl sm:text-2xl leading-[2]! text-right text-slate-900 font-medium my-2"
                >
                  {node.arabicText}
                </p>
              )}

              {banglaText && (
                <p className="mt-3 mb-0! text-base text-slate-800 leading-relaxed border-l-2 border-primary pl-3 italic">
                  {banglaText}
                </p>
              )}
            </div>
          );
        },
        callout: ({ node }) => {
          const blockKey = node?._key;
          const anchorId =
            (blockKey && anchorMap[blockKey]) ||
            (blockKey ? `article-block-${blockKey}` : undefined);
          const isActive = Boolean(blockKey && activeBlockKey === blockKey);
          const bodyText = node.content || node.text;

          const calloutStyles = {
            info: {
              wrapper: "bg-blue-50/80 border-blue-200 text-blue-950",
              heading: "text-blue-900",
              icon: <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />,
            },
            success: {
              wrapper: "bg-emerald-50/80 border-emerald-200 text-emerald-950",
              heading: "text-emerald-900",
              icon: (
                <CheckCircle
                  className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ),
            },
            warning: {
              wrapper: "bg-amber-50/80 border-amber-200 text-amber-950",
              heading: "text-amber-900",
              icon: (
                <AlertTriangle
                  className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ),
            },
            tip: {
              wrapper: "bg-primary/5 border-primary/30 text-slate-900",
              heading: "text-primary",
              icon: (
                <Sparkles
                  className="w-5 h-5 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ),
            },
            note: {
              wrapper: "bg-slate-50 border-slate-200 text-slate-900",
              heading: "text-slate-900",
              icon: <Info className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />,
            },
          };

          const style = calloutStyles[node.type] || calloutStyles.info;

          return (
            <div
              id={anchorId}
              className={`my-6 flex gap-3.5 p-4 sm:p-5 rounded-xl border shadow-xs scroll-mt-24 transition-all duration-300 ${
                isReadingMode ? "max-w-[580px] mx-auto" : ""
              } ${style.wrapper} ${isActive ? "ring-2 ring-primary" : ""}`}
            >
              {style.icon}
              <div className="space-y-1 text-sm">
                {node.title && (
                  <h4 className={`font-bold text-base m-0 ${style.heading}`}>
                    {node.title}
                  </h4>
                )}
                {bodyText && (
                  <p className="text-sm md:text-base leading-relaxed m-0">
                    {bodyText}
                  </p>
                )}
              </div>
            </div>
          );
        },
        pullQuote: ({ node }) => {
          const blockKey = node?._key;
          const anchorId =
            (blockKey && anchorMap[blockKey]) ||
            (blockKey ? `article-block-${blockKey}` : undefined);

          return (
            <div
              id={anchorId}
              className={`my-8 text-center px-4 sm:px-10 py-6 border-y border-slate-200 scroll-mt-24 ${
                isReadingMode ? "max-w-[580px] mx-auto" : ""
              }`}
            >
              <Quote
                className="w-8 h-8 mx-auto text-primary/40 mb-2"
                aria-hidden="true"
              />
              {node.quote && (
                <p className="text-xl sm:text-2xl italic text-slate-900 leading-relaxed m-0">
                  {node.quote}
                </p>
              )}
              {node.author && (
                <p className="mt-3 text-xs sm:text-sm font-semibold text-slate-600 mb-0">
                  — {node.author}
                </p>
              )}
            </div>
          );
        },
        image: ({ node }) => {
          if (!node?.asset && !node?.url) return null;
          const imgUrl = node.url
            ? node.url
            : imageBuilder(node).width(1200).auto("format").url();
          return (
            <figure
              className={`my-8 ${isReadingMode ? "max-w-[580px] mx-auto" : ""}`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <Image
                  src={imgUrl}
                  alt={node.alt || "প্রবন্ধের ছবি"}
                  fill
                  sizes="(max-width: 768px) 100vw, 760px"
                  className="object-cover"
                />
              </div>
              {node.caption && (
                <figcaption className="mt-2 text-center text-xs sm:text-sm text-slate-500">
                  {node.caption}
                </figcaption>
              )}
            </figure>
          );
        },
        code: ({ node }) => {
          if (!node?.code) return null;
          return (
            <div
              className={`my-6 overflow-hidden rounded-lg border border-slate-200 ${
                isReadingMode ? "max-w-[580px] mx-auto" : ""
              }`}
            >
              {node.filename && (
                <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600 font-mono">
                  {node.filename}
                </div>
              )}
              <pre className="overflow-x-auto bg-slate-900 p-4 text-xs sm:text-sm text-white m-0">
                <code>{node.code}</code>
              </pre>
            </div>
          );
        },
        youtube: ({ node }) => {
          if (node?.videoId && !node?.url) {
            return (
              <figure
                className={`my-8 ${isReadingMode ? "max-w-[580px] mx-auto" : ""}`}
              >
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-lg">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${node.videoId}`}
                    title={node.title || "YouTube video"}
                    className="absolute inset-0 h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
                {(node.caption || node.title) && (
                  <figcaption className="text-center text-xs md:text-sm text-gray-500 mt-2.5 font-medium">
                    {node.caption || node.title}
                  </figcaption>
                )}
              </figure>
            );
          }

          if (!node?.url) return null;
          return (
            <figure
              className={`my-8 ${isReadingMode ? "max-w-[580px] mx-auto" : ""}`}
            >
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-lg border border-gray-200">
                <div className="absolute inset-0 w-full h-full">
                  <ReactPlayer
                    url={node.url}
                    width="100%"
                    height="100%"
                    controls={true}
                    light={true}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              {node.caption && (
                <figcaption className="text-center text-xs md:text-sm text-gray-500 mt-2.5 font-medium">
                  {node.caption}
                </figcaption>
              )}
            </figure>
          );
        },
        audioBlock: ({ node }) => (
          <div
            className={`my-8 p-5 md:p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50/40 border border-slate-200 shadow-md ${
              isReadingMode ? "max-w-[580px] mx-auto" : ""
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-base md:text-lg text-slate-900">
                {node.title || "Audio Player"}
              </h4>
              {node.reciter && (
                <span className="text-xs font-semibold text-emerald-800">
                  কারী: {node.reciter}
                </span>
              )}
            </div>
            {node.url && (
              <audio controls className="w-full mt-2 rounded-lg" src={node.url} />
            )}
          </div>
        ),
        ctaButton: ({ node }) => (
          <div className="my-8 text-center">
            <a
              href={node.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5"
            >
              {node.text}
            </a>
          </div>
        ),
      },
    }),
    [activeBlockKey, isReadingMode, anchorMap]
  );

  const style = {
    content: {
      marginBottom: 24,
    },
  };

  const scaleClass = SCALE_CLASS_MAP[fontScale] || SCALE_CLASS_MAP.base;
  const readingModeClass = isReadingMode ? markdownStyles.readingMode : "";

  return (
    <BlockContent
      className={`${markdownStyles.markdown} ${scaleClass} ${readingModeClass}`}
      style={style.content}
      blocks={normalizedBlocks}
      serializers={serializers}
      projectId={sanityConfig.projectId}
      dataset={sanityConfig.dataset}
      ignoreUnknownTypes={true}
      renderContainerOnSingleChild={false}
      imageOptions={{}}
    />
  );
}

SingleArticleContent.propTypes = {
  content: PropTypes.array,
  fontScale: PropTypes.string,
  activeBlockKey: PropTypes.string,
  isReadingMode: PropTypes.bool,
};
