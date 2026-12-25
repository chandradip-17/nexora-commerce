import { ProductGridSkeleton, Skeleton } from "@/components/ui";

export default function Loading() {
  return <div className="wrap py-16"><Skeleton className="mb-12 h-16 w-72" /><ProductGridSkeleton /></div>;
}
