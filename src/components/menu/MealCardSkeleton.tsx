import { Card } from "@/components/ui/Card";

export function MealCardSkeleton() {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="aspect-[4/3] w-full mb-skeleton border-b border-mb-border" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-20 rounded-full mb-skeleton" />
        <div className="h-5 w-3/4 rounded-lg mb-skeleton" />
        <div className="space-y-1.5">
          <div className="h-3.5 w-full rounded mb-skeleton" />
          <div className="h-3.5 w-2/3 rounded mb-skeleton" />
        </div>
        <div className="pt-3 border-t border-mb-border flex items-center justify-between">
          <div className="h-6 w-14 rounded-lg mb-skeleton" />
          <div className="h-9 w-28 rounded-xl mb-skeleton" />
        </div>
      </div>
    </Card>
  );
}
