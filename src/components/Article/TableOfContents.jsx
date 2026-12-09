import PropTypes from "prop-types";

export function TableOfContents({ entries = [] }) {
  if (!Array.isArray(entries) || entries.length === 0) return null;

  return (
    <nav
      aria-label="সূচিপত্র"
      className="my-6 rounded-xl border border-[#E2D9C8] bg-[#FAF8F5] p-5 print:hidden"
    >
      <p className="text-xs font-bold uppercase tracking-wider text-primary m-0">
        সূচিপত্র
      </p>
      <ul className="mt-3 flex flex-col gap-2 list-none pl-0 m-0">
        {entries.map((entry) => (
          <li key={entry.id} className={entry.level === 3 ? "pl-4" : ""}>
            <a
              href={`#${entry.id}`}
              className="text-sm font-medium text-slate-700 no-underline transition-colors hover:text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary/20 rounded"
            >
              {entry.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

TableOfContents.propTypes = {
  entries: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      text: PropTypes.string.isRequired,
      level: PropTypes.number,
    })
  ),
};

export default TableOfContents;
