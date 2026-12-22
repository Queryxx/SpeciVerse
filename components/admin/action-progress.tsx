type ActionProgressProps = {
  label: string;
};

export function ActionProgress({ label }: ActionProgressProps) {
  return (
    <div className="space-y-2" role="status" aria-live="polite">
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="action-progress-bar h-full rounded-full bg-forest" />
      </div>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
