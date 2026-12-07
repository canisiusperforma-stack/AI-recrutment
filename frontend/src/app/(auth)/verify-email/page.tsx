import { Suspense } from "react";
import { LoadingState } from "@/components/ui/loading-state";
import { VerifyEmailCard } from "@/features/auth/components/verify-email-card";

async function Verification({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return <VerifyEmailCard initialEmail={email ?? ""} />;
}

export default function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Suspense fallback={<LoadingState label="Chargement..." />}>
          <Verification searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
