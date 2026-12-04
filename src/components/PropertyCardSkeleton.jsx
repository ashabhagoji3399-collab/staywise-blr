export default function PropertyCardSkeleton() {
  return (
    <div className="rounded-3xl border border-[#E8DFCE] bg-white overflow-hidden animate-pulse">
      <div className="aspect-[16/10] bg-[#E8DFCE]/70" />
      <div className="p-5 space-y-3">
        <div className="h-3.5 w-28 bg-[#E8DFCE] rounded-full" />
        <div className="h-5 w-3/4 bg-[#E8DFCE] rounded-full" />
        <div className="h-3.5 w-full bg-[#F3EDE0] rounded-full" />
        <div className="flex gap-2 pt-1">
          <div className="h-5 w-14 bg-[#F3EDE0] rounded-md" />
          <div className="h-5 w-14 bg-[#F3EDE0] rounded-md" />
        </div>
        <div className="pt-3 border-t border-[#F3EDE0] flex items-center justify-between">
          <div className="h-6 w-24 bg-[#E8DFCE] rounded-full" />
          <div className="h-8 w-24 bg-[#E8DFCE] rounded-full" />
        </div>
      </div>
    </div>
  );
}
