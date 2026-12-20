export const ErrorNote = ({ text }: { text: string }) => (text ? <p role="alert" className="anim-shake rounded-2xl bg-bad/10 p-3 text-sm font-semibold text-bad">{text}</p> : null);

export const Loading = ({ error }: { error: string }) => error ? <ErrorNote text={error} /> : (
  <div className="space-y-4" aria-busy="true" aria-label="Loading">
    <div className="skeleton h-24" /><div className="skeleton h-40" /><div className="skeleton h-32" />
  </div>
);

export const PageTitle = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="anim-up mb-6">
    <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
    {sub && <p className="mt-1 text-ink/60">{sub}</p>}
  </div>
);
