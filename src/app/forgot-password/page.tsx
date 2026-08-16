"use client";

import * as React from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { forgotPasswordAction } from "@/modules/portal/actions/customer-auth.actions";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [resetToken, setResetToken] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await forgotPasswordAction(identifier.trim());
      if (res.success) {
        setIsSubmitted(true);
        if (res.token) {
          setResetToken(res.token);
        }
      } else {
        setErrorMessage(res.error || "Failed to process request");
      }
    } catch (_err) {
      setErrorMessage("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4">
      <Card className="w-full max-w-md border-slate-800 bg-slate-900/90 text-white shadow-2xl backdrop-blur-xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-xl font-bold text-center">Reset Password</CardTitle>
          <CardDescription className="text-center text-slate-400 text-xs">
            Enter your registered email or mobile number to receive reset instructions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isSubmitted ? (
            <div className="space-y-4 text-center py-4 animate-in fade-in-0">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm text-slate-200">
                If an active account exists for <strong className="text-emerald-400">{identifier}</strong>, a secure reset link has been dispatched.
              </p>

              {resetToken && (
                <div className="rounded-lg bg-slate-950 p-3 text-left border border-slate-800 space-y-1 text-xs">
                  <p className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Direct Reset Link:</p>
                  <Link
                    href={`/reset-password?token=${resetToken}`}
                    className="text-emerald-300 underline break-all hover:text-emerald-200"
                  >
                    /reset-password?token={resetToken}
                  </Link>
                </div>
              )}

              <Link href="/login">
                <Button variant="outline" className="mt-4 w-full gap-2 border-slate-700 text-slate-200">
                  <ArrowLeft className="h-4 w-4" /> Return to Login
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && (
                <div className="flex items-center gap-2 rounded-lg bg-rose-500/10 p-3 text-xs text-rose-400 border border-rose-500/20 animate-in fade-in-0">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Registered Email or Mobile Number</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="user@example.com or 9832017554"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="pl-9 bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500"
                    disabled={isLoading}
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                variant="emerald"
                className="w-full h-11 text-sm font-bold shadow-lg shadow-emerald-900/30"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing...</span>
                  </div>
                ) : (
                  "Send Reset Instructions"
                )}
              </Button>

              <div className="text-center pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
