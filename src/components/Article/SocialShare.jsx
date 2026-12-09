import { useEffect, useState, useRef } from "react";
import PropTypes from "prop-types";
import { Share2, Link2, Check } from "lucide-react";
import { FaFacebookF, FaTwitter, FaWhatsapp, FaLinkedinIn, FaLink, FaCheck } from "react-icons/fa";
import { SITE_CONFIG } from "../SEO";
import PrintButton from "./PrintButton";

const SocialShare = ({ url, slug, title, variant = "full" }) => {
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);

  const menuContainerRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    let finalUrl = url;

    if (!finalUrl && slug) {
      finalUrl = `${SITE_CONFIG.domain}/article/${slug}`;
    }

    if (!finalUrl && typeof window !== "undefined") {
      const pathname = window.location.pathname;
      if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
        finalUrl = `${SITE_CONFIG.domain}${pathname}`;
      } else {
        finalUrl = window.location.href;
      }
    }

    setShareUrl(finalUrl || SITE_CONFIG.domain);
  }, [url, slug]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isShareMenuOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target)
      ) {
        setIsShareMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsShareMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isShareMenuOpen]);

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title || SITE_CONFIG.siteName);

  const handleCopy = async (e) => {
    e.preventDefault();
    let copySucceeded = false;

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copySucceeded = true;
      } catch {
        // Fall through to execCommand fallback
      }
    }

    if (!copySucceeded && typeof document !== "undefined") {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "absolute";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        copySucceeded = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        // Ignore clipboard failure
      }
    }

    if (copySucceeded) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePopup = (e, linkUrl) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      const width = 600;
      const height = 500;
      const left = (window.innerWidth - width) / 2;
      const top = (window.innerHeight - height) / 2;
      window.open(
        linkUrl,
        "share-dialog",
        `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,resizable=yes`
      );
    }
  };

  const shareLinks = [
    {
      name: "Facebook",
      label: "ফেসবুক",
      icon: <FaFacebookF size={13} aria-hidden="true" />,
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      color: "bg-[#1877F2] hover:bg-[#1864D9]",
      badgeBg: "bg-[#1877F2]",
    },
    {
      name: "Twitter",
      label: "এক্স / টুইটার",
      icon: <FaTwitter size={13} aria-hidden="true" />,
      url: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      color: "bg-[#1DA1F2] hover:bg-[#1A91DA]",
      badgeBg: "bg-[#1DA1F2]",
    },
    {
      name: "WhatsApp",
      label: "হোয়াটসঅ্যাপ",
      icon: <FaWhatsapp size={14} aria-hidden="true" />,
      url: `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`,
      color: "bg-[#25D366] hover:bg-[#20BD5A]",
      badgeBg: "bg-[#25D366]",
      isDirect: true,
    },
    {
      name: "LinkedIn",
      label: "লিংকডইন",
      icon: <FaLinkedinIn size={13} aria-hidden="true" />,
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      color: "bg-[#0A66C2] hover:bg-[#0958A8]",
      badgeBg: "bg-[#0A66C2]",
    },
  ];

  if (variant === "compact") {
    return (
      <div className="flex items-center gap-2 print:hidden">
        <div className="flex items-center gap-2">
          {/* Single Share Trigger + Social Popover */}
          <div ref={menuContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setIsShareMenuOpen((prev) => !prev)}
              aria-label="শেয়ার করুন"
              aria-haspopup="menu"
              aria-expanded={isShareMenuOpen}
              title="শেয়ার করুন"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer ${
                isShareMenuOpen
                  ? "border-primary bg-primary text-white"
                  : "border-[#E2D9C8] bg-white text-slate-700 hover:border-primary hover:text-primary hover:bg-primary/5"
              }`}
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>

            {isShareMenuOpen && (
              <div
                role="menu"
                aria-label="সামাজিক মাধ্যমে শেয়ার করুন"
                className="absolute top-full mt-2 left-0 sm:left-auto sm:right-0 z-30 w-48 rounded-xl border border-[#E2D9C8] bg-white p-1.5 shadow-lg"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-bold text-slate-500 border-b border-[#E2D9C8]/60 mb-1">
                  শেয়ার করুন
                </div>
                {shareLinks.map((link) => (
                  <a
                    key={link.name}
                    role="menuitem"
                    href={link.url}
                    onClick={(e) => {
                      if (!link.isDirect) handlePopup(e, link.url);
                      setIsShareMenuOpen(false);
                    }}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-[#FAF8F5] hover:text-primary transition-colors whitespace-nowrap"
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${link.badgeBg}`}
                    >
                      {link.icon}
                    </span>
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Copy Link Button */}
          <button
            type="button"
            onClick={handleCopy}
            title={copied ? "লিঙ্ক কপি হয়েছে" : "লিঙ্ক কপি করুন"}
            aria-label={copied ? "লিঙ্ক কপি হয়েছে" : "লিঙ্ক কপি করুন"}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer ${
              copied
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-[#E2D9C8] bg-white text-slate-700 hover:border-primary hover:text-primary hover:bg-primary/5"
            }`}
          >
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Link2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Single Print Button */}
          <PrintButton variant="icon" size="md" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 print:hidden">
      <div className="flex items-center gap-1.5">
        {shareLinks.map((link) => (
          <a
            key={link.name}
            href={link.url}
            onClick={(e) => !link.isDirect && handlePopup(e, link.url)}
            target="_blank"
            rel="noopener noreferrer"
            title={link.name}
            className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-transform hover:scale-110 ${link.color}`}
          >
            {link.icon}
          </a>
        ))}
        <button
          type="button"
          onClick={handleCopy}
          title="Copy Link"
          aria-label="লিঙ্ক কপি করুন"
          className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-all hover:scale-110 cursor-pointer ${
            copied ? "bg-green-600" : "bg-gray-500 hover:bg-gray-600"
          }`}
        >
          {copied ? <FaCheck size={13} /> : <FaLink size={13} />}
        </button>
        <PrintButton variant="icon" />
      </div>
    </div>
  );
};

SocialShare.propTypes = {
  url: PropTypes.string,
  slug: PropTypes.string,
  title: PropTypes.string,
  variant: PropTypes.oneOf(["full", "compact"]),
};

export default SocialShare;
