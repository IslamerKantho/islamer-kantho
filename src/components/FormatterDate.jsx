import { isValid, parseISO, format } from 'date-fns'

export default function FormatterDate({ dateString }) {
  if (!dateString || !isValid(parseISO(dateString))) {
    return "No date";
  }
  const date = parseISO(dateString);
  return <time dateTime={dateString}>{format(date, "LLLL d, yyyy")}</time>;
}
