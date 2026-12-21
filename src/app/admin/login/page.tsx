import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { error } = await searchParams;
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
        <p className="font-display text-xl font-extrabold text-chilli [font-variation-settings:'wdth'_80]">Tadka Tales</p>
        <h1 className="mt-1 font-sans text-2xl font-bold tracking-normal [font-variation-settings:'wdth'_100]">Kitchen admin</h1>
        <p className="mt-1 text-sm text-neutral-600">Staff accounts only. Ask the owner if you need access.</p>
        {error === "forbidden" && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-800" role="alert">
            Your account doesn&apos;t have access to that page.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
