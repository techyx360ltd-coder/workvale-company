import { Topbar } from "@/components/dashboard/topbar";

type PagePlaceholderProps = {
  breadcrumb: string;
  title: string;
  description?: string;
  onOpenSidebar?: () => void;
};

export function PagePlaceholder({
  breadcrumb,
  title,
  description = "Demo placeholder — this module will be wired next.",
  onOpenSidebar,
}: PagePlaceholderProps) {
  return (
    <>
      <Topbar breadcrumb={breadcrumb} onOpenSidebar={onOpenSidebar} />
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <h1 className="text-xl font-bold text-navy">{title}</h1>
          <p className="mt-2 text-sm text-muted">{description}</p>
        </div>
      </div>
    </>
  );
}
