import { Suspense } from "react";
import { LoadingState } from "@/components/ui/loading-state";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

async function ResetForm({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return <ResetPasswordForm initialEmail={email ?? ""} />;
}

export default function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Suspense fallback={<LoadingState label="Chargement..." />}>
          <ResetForm searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
