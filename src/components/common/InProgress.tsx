interface InProgressProps {
  title: string;
  description: string;
}

/** 骨架阶段的占位内容，随各里程碑替换为真实页面 */
export default function InProgress({ title, description }: InProgressProps) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}
