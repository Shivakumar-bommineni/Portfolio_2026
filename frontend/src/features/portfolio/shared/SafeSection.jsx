import ErrorBoundary from "@/components/feedback/ErrorBoundary";

/** One broken section must not take the page with it; decoration (quiet) simply disappears. */
export default function SafeSection({ quiet, children }) {
  return (
    <ErrorBoundary level="section" {...(quiet ? { fallback: null } : {})}>{children}</ErrorBoundary>
  );
}
