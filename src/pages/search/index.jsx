import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import useSWR from "swr";
import { X } from "lucide-react";
import { BiSearch } from "react-icons/bi";
import clsx from "clsx";
import Layout from "../../components/Layout";
import SEO from "../../components/SEO";
import BlockPageHeader from "../../components/Block/BlockPageHeader";
import ArchivePostCard from "../../components/card/ArchivePostCard";
import { getSiteSettings } from "@/services/sanity.service";

const fetcher = (url) => fetch(url).then((res) => res.json());

const POPULAR_TAGS = [
  { name: "তাফসীর", term: "তাফসীর" },
  { name: "হাদীস", term: "হাদীস" },
  { name: "ঈমান", term: "ঈমান" },
  { name: "সীরাত", term: "সীরাত" },
  { name: "পারিবারিক জীবন", term: "পারিবারিক জীবন" },
];

export default function SearchPage({ settings }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedTerm, setDebouncedTerm] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const syncedQueryRef = useRef("");

  // Sync URL ?q= parameter if user arrives via SearchAction / shared link
  useEffect(() => {
    const qParam = typeof router.query?.q === "string" ? router.query.q : "";
    if (qParam && syncedQueryRef.current !== qParam) {
      syncedQueryRef.current = qParam;
      setSearchTerm(qParam);
      setDebouncedTerm(qParam);
    }
  }, [router.query?.q]);

  // Debounce the search input
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setDebouncedTerm("");
      setActiveIndex(-1);
      return;
    }
    const handler = setTimeout(() => {
      setDebouncedTerm(trimmed);
      setActiveIndex(-1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const { data, error, isLoading } = useSWR(
    debouncedTerm ? `/api/search?q=${encodeURIComponent(debouncedTerm)}` : null,
    fetcher
  );

  const results = Array.isArray(data?.data) ? data.data : [];

  const handleTagClick = (term) => {
    setSearchTerm(term);
    setDebouncedTerm(term);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    setSearchTerm("");
    setDebouncedTerm("");
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      if (activeIndex >= 0) {
        setActiveIndex(-1);
      } else if (searchTerm) {
        handleClear();
      }
      return;
    }

    if (e.key === "ArrowDown" && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
      return;
    }

    if (e.key === "ArrowUp" && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
      return;
    }

    if (e.key === "Enter") {
      if (activeIndex >= 0 && results[activeIndex]?.slug) {
        e.preventDefault();
        router.push(`/article/${results[activeIndex].slug}`);
      } else {
        setDebouncedTerm(searchTerm.trim());
      }
    }
  };

  const status = !debouncedTerm
    ? "idle"
    : isLoading
      ? "loading"
      : error
        ? "error"
        : results.length === 0
          ? "empty"
          : "success";

  return (
    <Layout settings={settings}>
      <SEO
        title="অনুসন্ধান"
        description="ইসলামের কন্ঠ ওয়েবসাইটে আপনার পছন্দের প্রবন্ধ ও জিজ্ঞাসা অনুসন্ধান করুন।"
        canonicalUrl="/search"
      />

      <BlockPageHeader
        title="আর্কাইভ অনুসন্ধান"
        subtitle="ইসলামের কন্ঠের প্রকাশিত প্রবন্ধ, সীরাত, তাফসীর ও জিজ্ঞাসা থেকে খুঁজুন"
      />

      <section className="w-full py-10 md:py-14 bg-white min-h-[50vh]">
        <div className="container">
          {/* Search Box Container */}
          <div className="max-w-xl mx-auto mb-10">
            <div className="relative flex items-center bg-white border border-gray-300 rounded-lg shadow-xs hover:border-primary focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all duration-200 overflow-hidden">
              <input
                ref={inputRef}
                type="text"
                placeholder="প্রবন্ধ, বিষয় বা লেখক খুঁজুন..."
                aria-label="প্রবন্ধ সার্চ করুন"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
                className="w-full bg-transparent border-none pl-4 pr-2 py-3 text-base focus:outline-none focus:ring-0 text-gray-800 placeholder-gray-400"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="অনুসন্ধান মুছে ফেলুন"
                  title="মুছে ফেলুন"
                  className="p-2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setDebouncedTerm(searchTerm.trim())}
                aria-label="অনুসন্ধান করুন"
                className="h-full px-5 py-3.5 bg-primary hover:bg-[#033a3a] text-secondary flex items-center justify-center transition-colors cursor-pointer"
              >
                <BiSearch size={22} />
              </button>
            </div>

            {/* Popular Tags */}
            <div className="mt-4 flex flex-wrap gap-2 justify-center items-center">
              <span className="text-xs text-gray-500 font-semibold mr-1">
                জনপ্রিয় অনুসন্ধান:
              </span>
              {POPULAR_TAGS.map((tag, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleTagClick(tag.term)}
                  className="text-xs px-2.5 py-1 bg-slate-50 hover:bg-secondary/15 border border-slate-200 hover:border-secondary hover:text-primary rounded-md text-gray-700 transition-all cursor-pointer font-medium"
                >
                  {tag.name}
                </button>
              ))}
            </div>
          </div>

          {/* Results Section */}
          <div className="max-w-4xl mx-auto mt-8">
            {status === "idle" && (
              <div className="text-center py-14 px-6 rounded-xl border border-slate-200 bg-slate-50/50">
                <h2 className="text-base font-bold text-slate-800 m-0 mb-2">
                  খোঁজা শুরু করুন
                </h2>
                <p className="text-gray-500 text-sm m-0">
                  আপনি যা খুঁজছেন তা টাইপ করুন — প্রবন্ধের শিরোনাম বা সারাংশ থেকে ফলাফল দেখানো হবে।
                </p>
              </div>
            )}

            {status === "loading" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex gap-4 p-4 rounded-xl border border-slate-200 bg-white animate-pulse"
                  >
                    <div className="h-24 w-32 shrink-0 rounded-lg bg-slate-200" />
                    <div className="flex-1 space-y-2.5 py-1">
                      <div className="h-3.5 w-1/3 rounded bg-slate-200" />
                      <div className="h-5 w-full rounded bg-slate-200" />
                      <div className="h-3.5 w-2/3 rounded bg-slate-200" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {status === "error" && (
              <div className="text-center bg-red-50/60 text-red-700 py-8 px-6 rounded-xl border border-red-200 max-w-lg mx-auto">
                <h2 className="text-base font-bold m-0 mb-1">সার্চ করা যায়নি</h2>
                <p className="text-sm font-medium m-0">
                  একটু পরে আবার চেষ্টা করুন।
                </p>
              </div>
            )}

            {status === "empty" && (
              <div className="text-center py-14 px-6 rounded-xl border border-slate-200 bg-slate-50/50">
                <h2 className="text-base font-bold text-slate-800 m-0 mb-2">
                  “{debouncedTerm}”-এর জন্য কোনো ফলাফল পাওয়া যায়নি
                </h2>
                <p className="text-gray-500 text-sm m-0">
                  বানান পরীক্ষা করুন অথবা অন্য শব্দ দিয়ে খুঁজুন।
                </p>
              </div>
            )}

            {status === "success" && (
              <div>
                <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-200">
                  <h2 className="m-0 text-lg font-bold text-primary">
                    অনুসন্ধান ফলাফল
                  </h2>
                  <span className="text-xs font-medium text-slate-500">
                    “{debouncedTerm}” বিষয়ে {results.length}টি প্রবন্ধ
                  </span>
                </div>

                <ul
                  className="flex flex-col gap-4 list-none pl-0 m-0"
                  role="listbox"
                  aria-label="সার্চ ফলাফল"
                >
                  {results.map((post, i) => (
                    <li
                      key={post._id || post.slug || i}
                      role="option"
                      aria-selected={i === activeIndex}
                    >
                      <div
                        className={clsx(
                          "rounded-xl transition-shadow",
                          i === activeIndex && "ring-2 ring-primary"
                        )}
                      >
                        <ArchivePostCard article={post} variant="feed" />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}

export async function getStaticProps({ preview = false }) {
  const settings = await getSiteSettings(preview);
  return {
    props: {
      settings: settings || null,
    },
    revalidate: 1,
  };
}
