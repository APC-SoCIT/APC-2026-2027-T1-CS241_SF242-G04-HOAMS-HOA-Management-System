export default function SiteHeader({ children, below, logoText = "MVA" }) {
  return (
    <header className="border-b border-neutral-900">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-200 text-[10px] text-neutral-400">
          {logoText}
        </div>
        {children}
      </div>
      {below}
    </header>
  );
}