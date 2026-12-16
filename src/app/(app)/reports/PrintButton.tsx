"use client";

/** "Save as PDF" through the browser's print dialog (a print stylesheet makes it clean). */
export default function PrintButton({ children }: { children: React.ReactNode }) {
  return <button type="button" onClick={() => window.print()} className="btn-ghost py-2">{children}</button>;
}
