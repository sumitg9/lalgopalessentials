"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { z } from "zod";
import Link from "next/link";
import { Store, Eye, EyeOff, Lock, User, Loader2, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const loginSchema = z.object({
  identifier: z.string().min(1, "Email or phone number is required"),
  password: z.string().min(1, "Password is required"),
});

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const isRegistered = searchParams.get("registered") === "true";

  const [identifier, setIdentifier] = React.useState("admin@lalgopal.com");
  const [password, setPassword] = React.useState("AdminPass123!");
  const [showPassword, setShowPassword] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    // Client-side Zod Validation
    const validation = loginSchema.safeParse({ identifier, password });
    if (!validation.success) {
      const formattedErrors: Record<string, string> = {};
      validation.error.errors.forEach((err) => {
        if (err.path[0]) formattedErrors[err.path[0] as string] = err.message;
      });
      setFieldErrors(formattedErrors);
      return;
    }

    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email: identifier.trim(),
        password,
      });

      if (result?.error) {
        if (result.error.includes("InactiveAccount")) {
          setErrorMessage("Your account is inactive. Please contact store support.");
        } else {
          setErrorMessage(result.error);
        }
        setIsLoading(false);
        return;
      }

      if (result?.ok) {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch (_err) {
      setErrorMessage("An unexpected authentication error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-slate-800 bg-slate-900/90 text-white shadow-2xl backdrop-blur-xl">
      <CardHeader className="space-y-1 pb-4">
        <CardTitle className="text-xl font-bold tracking-tight text-center">Account Sign In</CardTitle>
        <CardDescription className="text-center text-slate-400 text-xs">
          Sign in to access your store portal or terminal
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Registration Success Banner */}
        {isRegistered && (
          <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-400 border border-emerald-500/20 animate-in fade-in-0">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Account created successfully! Please sign in with your credentials.</span>
          </div>
        )}

        {/* Global Error Banner */}
        {errorMessage && (
          <div className="flex items-center gap-2 rounded-lg bg-rose-500/10 p-3 text-xs text-rose-400 border border-rose-500/20 animate-in fade-in-0">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email / Phone Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Email or Mobile Number</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="text"
                placeholder="name@example.com or 9832017554"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className={`pl-9 bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500 ${
                  fieldErrors.identifier ? "border-rose-500 focus-visible:ring-rose-500" : ""
                }`}
                disabled={isLoading}
                autoComplete="username"
              />
            </div>
            {fieldErrors.identifier && (
              <p className="text-[11px] font-medium text-rose-400">{fieldErrors.identifier}</p>
            )}
          </div>

          {/* Password Field */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">Password</label>
              <Link
                href="/forgot-password"
                className="text-[11px] text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`pl-9 pr-9 bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500 ${
                  fieldErrors.password ? "border-rose-500 focus-visible:ring-rose-500" : ""
                }`}
                disabled={isLoading}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-[11px] font-medium text-rose-400">{fieldErrors.password}</p>
            )}
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isLoading}
            variant="emerald"
            className="w-full h-11 text-sm font-bold shadow-lg shadow-emerald-900/30"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing In...</span>
              </div>
            ) : (
              "Sign In to Account"
            )}
          </Button>

          {/* Register Link */}
          <div className="pt-2 text-center text-xs text-slate-400">
            <span>New customer? </span>
            <Link href="/register" className="font-semibold text-emerald-400 hover:text-emerald-300 transition-colors">
              Create an Account
            </Link>
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col items-center justify-center border-t border-slate-800/80 pt-4 text-xs text-slate-400">
        <div className="flex items-center gap-1.5 text-[11px]">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          <span>Demo Staff Account:</span>
          <code className="text-emerald-300 font-mono">admin@lalgopal.com</code> / <code className="text-emerald-300 font-mono">AdminPass123!</code>
        </div>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xl shadow-emerald-600/30">
            <Store className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">LALGOPAL ESSENTIALS</h1>
          <p className="text-xs font-semibold text-emerald-400 tracking-wider uppercase">
            Siliguri — Departmental Store & Customer Portal
          </p>
        </div>

        <Suspense
          fallback={
            <Card className="border-slate-800 bg-slate-900/90 p-8 text-center text-white">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-500" />
            </Card>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
