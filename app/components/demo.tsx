import { Link } from "react-router";
import type { DemoAccount } from "~/modules/demo";

/** What a sign-up page shows instead of its form in demo mode. */
export function SignUpsOff({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p role="status" className="mt-6 rounded border border-warning-line bg-warning-soft p-4">
        {message}
      </p>
      <Link
        to="/sign-in"
        className="mt-6 inline-flex min-h-12 items-center rounded-full bg-primary px-5 text-[15px] font-bold text-on-primary no-underline"
      >
        Sign in
      </Link>
    </main>
  );
}

/** The demo Accounts and their passwords, under the sign-in form in demo mode. */
export function DemoAccounts({ accounts }: { accounts: DemoAccount[] }) {
  return (
    <section
      aria-labelledby="demo-accounts-heading"
      className="mt-8 rounded border border-warning-line bg-warning-soft p-4"
    >
      <h2 id="demo-accounts-heading" className="font-semibold">
        Demo Accounts
      </h2>
      <p className="mt-1 text-sm">Sign in with one of these to try the Marketplace.</p>
      <ul className="mt-3 space-y-3">
        {accounts.map(({ label, email, password }) => (
          <li key={email} className="text-sm">
            <span className="font-semibold">{label}</span>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-2">
              <dt className="text-muted">Email</dt>
              <dd className="break-all">{email}</dd>
              <dt className="text-muted">Password</dt>
              <dd>{password}</dd>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
