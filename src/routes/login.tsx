import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Pickaxe,
  User,
  UserPlus,
} from "lucide-react";
import { authClient, authEnabled, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { useCurrentUser } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || !password.trim()) {
      setError("Wypełnij wszystkie wymagane pola.");
      return;
    }

    if (password.length < 6) {
      setError("Hasło musi mieć co najmniej 6 znaków.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "register") {
        if (!name.trim()) {
          setError("Podaj swoją nazwę gracza.");
          setLoading(false);
          return;
        }

        const res = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim(),
        });

        if (res.error) {
          setError(res.error.message ?? "Błąd rejestracji. Spróbuj ponownie.");
          setLoading(false);
          return;
        }

        setSuccess("Konto zostało pomyślnie utworzone! Przekierowywanie...");
        setTimeout(() => {
          void navigate({ to: "/" });
        }, 800);
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });

        if (res.error) {
          setError(res.error.message ?? "Niepoprawny e-mail lub hasło.");
          setLoading(false);
          return;
        }

        setSuccess("Zalogowano pomyślnie! Przekierowywanie...");
        setTimeout(() => {
          void navigate({ to: "/" });
        }, 600);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Wystąpił nieoczekiwany błąd.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialSignIn = async (providerId: string) => {
    try {
      setError(null);
      setLoading(true);
      await signIn(providerId, { callbackURL: "/" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Błąd logowania społecznościowego.";
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-bg px-4 py-8 text-fg">
      {/* Background artwork & gradient overlay */}
      <img
        src="/game/title.jpg"
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 blur-xs"
        crossOrigin="anonymous"
      />
      <div className="pointer-events-none absolute inset-0 bg-radial from-transparent via-bg/80 to-bg" />

      <div className="relative z-10 w-full max-w-md">
        {/* Top return link */}
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-xs text-fg-muted transition-colors hover:text-fg"
        >
          <ArrowLeft className="size-4" />
          <span>Powrót do TeraFaza</span>
        </Link>

        {/* Card Container */}
        <div className="rounded-[var(--radius-xl)] border border-border bg-surface/95 p-6 shadow-2xl backdrop-blur-md sm:p-8">
          {/* Header */}
          <div className="text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-border bg-surface-2 text-accent shadow-inner">
              <Pickaxe className="size-6" />
            </div>
            <h1 className="mt-3 font-display text-2xl tracking-wide text-fg sm:text-3xl">
              {mode === "login" ? "Zaloguj się" : "Stwórz konto gracza"}
            </h1>
            <p className="mt-1 text-xs text-fg-muted sm:text-sm">
              {mode === "login"
                ? "Zaloguj się, aby zapisywać postępy i osiągnięcia w chmurze."
                : "Dołącz do świata TeraFaza i twórz własne królestwa."}
            </p>
          </div>

          {/* Already logged in alert */}
          {currentUser && (
            <div className="mt-4 flex items-center justify-between rounded-[var(--radius-md)] border border-accent/40 bg-accent/10 px-3 py-2.5 text-xs text-fg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-accent" />
                <span>Zalogowano jako: <strong>{currentUser.displayName || currentUser.primaryEmail}</strong></span>
              </div>
              <Link
                to="/"
                className="font-medium text-accent underline underline-offset-2 hover:text-fg"
              >
                Graj
              </Link>
            </div>
          )}

          {/* Tabs */}
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-[var(--radius-md)] border border-border bg-bg/80 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
                setSuccess(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-sm py-2 text-xs font-medium transition-all ${
                mode === "login"
                  ? "bg-surface-2 text-fg shadow-sm"
                  : "text-fg-muted hover:text-fg"
              }`}
            >
              <LogIn className="size-3.5" />
              <span>Logowanie</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
                setSuccess(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-sm py-2 text-xs font-medium transition-all ${
                mode === "register"
                  ? "bg-surface-2 text-fg shadow-sm"
                  : "text-fg-muted hover:text-fg"
              }`}
            >
              <UserPlus className="size-3.5" />
              <span>Rejestracja</span>
            </button>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-[var(--radius-md)] border border-health/40 bg-health/10 p-3 text-xs text-health">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mt-4 flex items-start gap-2 rounded-[var(--radius-md)] border border-accent/40 bg-accent/10 p-3 text-xs text-accent">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-fg-subtle">
                  Nazwa gracza / Nick
                </label>
                <div className="relative mt-1">
                  <User className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="np. GórnikMax"
                    className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-bg pl-9 pr-3 text-sm text-fg outline-none transition-colors focus:border-accent focus:ring-1 focus:ring-accent"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-fg-subtle">
                Adres e-mail
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="twoj@email.com"
                  className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-bg pl-9 pr-3 text-sm text-fg outline-none transition-colors focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-subtle">
                Hasło
              </label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-bg pl-9 pr-3 text-sm text-fg outline-none transition-colors focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>
              <p className="mt-1 text-[10px] text-fg-subtle">Minimum 6 znaków</p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-accent px-4 text-sm font-semibold text-accent-fg transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Przetwarzanie...</span>
                </>
              ) : mode === "login" ? (
                <>
                  <LogIn className="size-4" />
                  <span>Zaloguj się</span>
                </>
              ) : (
                <>
                  <UserPlus className="size-4" />
                  <span>Utwórz konto</span>
                </>
              )}
            </button>
          </form>

          {/* Social login divider if enabled */}
          {authEnabled && GROK_PROVIDERS.length > 0 && (
            <div className="mt-6">
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <span className="relative bg-surface px-2 text-[11px] text-fg-muted">
                  lub kontynuuj przez
                </span>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                {GROK_PROVIDERS.map((p) => (
                  <button
                    key={p.providerId}
                    type="button"
                    disabled={loading}
                    onClick={() => handleSocialSignIn(p.providerId)}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border bg-bg/60 px-3 text-xs font-medium text-fg transition-colors hover:bg-surface-2 disabled:cursor-wait disabled:opacity-50"
                  >
                    <span>Kontynuuj przez {p.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
