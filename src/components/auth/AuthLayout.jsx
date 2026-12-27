import { Breadcrumbs } from "@/components/Breadcrumbs";

// Full-screen card shared by the auth pages; it sets its own color tokens so it stays readable under any theme.
export function AuthLayout({ icon: Icon, title, subtitle, footer, breadcrumb, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-foreground">
      <div className="w-full max-w-md">
        {breadcrumb ? (
          <Breadcrumbs items={[{ label: breadcrumb }]} className="mb-6" />
        ) : null}
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-[var(--radius)] bg-primary">
            <Icon className="h-7 w-7 text-primary-foreground" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-center text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="rounded-[var(--radius)] border border-border bg-card p-8 text-card-foreground shadow-sm">{children}</div>
        {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
      </div>
    </div>
  );
}