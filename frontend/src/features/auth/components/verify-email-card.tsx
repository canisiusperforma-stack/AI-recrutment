"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { useSession } from "../hooks/useSession";
import { authService } from "../services/auth-service";

export function VerifyEmailCard({ initialEmail = "" }: { initialEmail?: string }) {
  const router = useRouter();
  const { user } = useSession();
  const [email, setEmail] = useState(initialEmail || user?.email || "");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await authService.verifyEmail(email, code);
      setMessage(result.message);
      setTimeout(() => router.push("/login"), 1600);
    } catch (exc) {
      setError(errorMessage(exc));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    setMessage(null);
    try {
      const result = await authService.resendVerification();
      setMessage(result.message);
    } catch (exc) {
      setError(errorMessage(exc));
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <h1 className="text-lg font-semibold">Vérification de l&apos;adresse email</h1>
        </div>
        <p className="text-sm text-muted">
          Saisissez le code à 6 chiffres envoyé par email (valable 15 minutes).
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="vous@exemple.com"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="code" className="text-sm font-medium">Code de vérification</label>
          <Input
            id="code"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            onKeyDown={(event) => {
              if (event.key === "Enter" && email && code.length === 6) void submit();
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="123456"
            className="text-center text-xl font-semibold tracking-[0.5em]"
            aria-label="Code de vérification à 6 chiffres"
          />
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {message && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 text-sm text-green-600"
          >
            <CheckCircle2 className="h-4 w-4" /> {message}
          </motion.p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={submit} disabled={busy || !email || code.length !== 6}>
            {busy ? "Vérification..." : "Vérifier mon email"}
          </Button>
          <Button variant="outline" onClick={resend}>
            <Mail className="h-4 w-4" /> Renvoyer un code
          </Button>
        </div>
        <p className="text-xs text-muted">
          En développement sans SMTP, le code est affiché dans les logs du backend.
        </p>
      </CardContent>
    </Card>
  );
}
