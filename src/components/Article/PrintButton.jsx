import { Printer } from "lucide-react";
import PropTypes from "prop-types";
import clsx from "clsx";

export function PrintButton({ className, variant = "button", size = "sm" }) {
  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  if (variant === "icon") {
    const sizeClasses =
      size === "md"
        ? "h-9 w-9 border-[#E2D9C8]"
        : "h-8 w-8 border-slate-200";

    return (
      <button
        type="button"
        onClick={handlePrint}
        aria-label="প্রবন্ধটি প্রিন্ট করুন"
        title="প্রিন্ট করুন"
        className={clsx(
          "inline-flex items-center justify-center rounded-full border bg-white text-slate-700 transition-colors duration-200 hover:border-primary hover:text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer print:hidden",
          sizeClasses,
          className
        )}
      >
        <Printer className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handlePrint}
      aria-label="প্রবন্ধটি প্রিন্ট করুন"
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-lg border border-[#E2D9C8] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors duration-200 hover:border-primary hover:text-primary hover:bg-primary/5 cursor-pointer print:hidden",
        className
      )}
    >
      <Printer className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
      <span>প্রিন্ট করুন</span>
    </button>
  );
}

PrintButton.propTypes = {
  className: PropTypes.string,
  variant: PropTypes.oneOf(["button", "icon"]),
  size: PropTypes.oneOf(["sm", "md"]),
};

export default PrintButton;
