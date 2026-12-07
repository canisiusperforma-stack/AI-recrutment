import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata = { title: "Mot de passe oubli? - AI Recruitment Platform" };

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md"><ForgotPasswordForm /></div>
    </div>
  );
}
