"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { logger } from "@/lib/logger";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    logger.debug("login", "submit", { email });

    try {
      const data = await login(email, password);
      logger.debug("login", "success");
      setTokens(data.accessToken, data.refreshToken);
      router.replace("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Login failed";
      logger.error("login", "failed", { msg });
      setError("Invalid credentials. Check your email and password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-night px-4">
      <div className="w-full max-w-sm">
        {/* Logo mark */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-12 bg-gold flex items-center justify-center">
            <span className="text-lg font-bold text-night">P</span>
          </div>
          <div className="text-center">
            <h1 className="text-xl font-semibold text-snow">Puku Admin</h1>
            <p className="text-xs text-mist mt-0.5">Sign in to your staff account</p>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-16 border border-iron bg-charcoal p-6 shadow-card space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-mist mb-1.5" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-8 border border-iron bg-graphite px-3 py-2 text-sm text-snow placeholder:text-frost
                         focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/30 transition-colors"
              placeholder="admin@example.com"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-mist mb-1.5" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-8 border border-iron bg-graphite px-3 py-2 text-sm text-snow placeholder:text-frost
                         focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/30 transition-colors"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-8 bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-8 bg-gold py-2.5 text-sm font-semibold text-night
                       hover:bg-gold-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-frost">
          Admin access only. Unauthorised access is prohibited.
        </p>
      </div>
    </div>
  );
}
