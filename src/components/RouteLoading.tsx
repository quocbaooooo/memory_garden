import { LoaderCircle } from "lucide-react";

export default function RouteLoading() {
  return (
    <div role="status" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex min-h-32 items-center justify-center gap-2 rounded-3xl bg-surface-container-low px-5 text-sm font-medium text-primary">
        <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        Đang tải trang…
      </div>
    </div>
  );
}
