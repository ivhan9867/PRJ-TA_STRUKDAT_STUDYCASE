"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  Plus,
  User,
} from "lucide-react";
import { DEMO_ACCOUNTS, UserRole } from "@/data/surabayaSeed";
import { assetPath } from "@/lib/assetPath";
import {
  formatFirebaseAuthError,
  isFirebaseConfigured,
  registerWithFirebaseEmail,
  resolveFirebaseUserRole,
  signInWithFirebaseEmail,
  signInWithFirebaseGoogle,
  signOutFirebase,
} from "@/lib/firebase/client";
import { getSupabaseClient } from "@/lib/supabase/client";

const ROLE_OPTIONS: Array<{ value: UserRole; label: string; facility: string }> = [
  { value: "public", label: "Masyarakat / Pasien", facility: "Warga Kota Surabaya" },
  { value: "operator_rs", label: "Tenaga Kesehatan / Operator RS", facility: "RS Rujukan Surabaya" },
  { value: "operator_pmi", label: "Petugas UDD PMI Surabaya", facility: "UDD PMI Embong Ploso" },
  { value: "super_admin", label: "Administrator Command Center", facility: "Command Center Surabaya" },
];

const SERVICE_TAGS = [
  { label: "Triase IGD", rotate: "-2deg" },
  { label: "Bed ICU Real-Time", rotate: "1.5deg" },
  { label: "Rujukan 13 RS", rotate: "-1deg" },
  { label: "Stok Darah PMI", rotate: "2deg" },
  { label: "Surabaya 24 Jam", rotate: "-1.5deg" },
];

export default function LoginPage() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [registerRole, setRegisterRole] = useState<UserRole>("public");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const persistLocalUserAndEnter = (userObj: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  }) => {
    const matchedTemplate =
      DEMO_ACCOUNTS.find((a) => a.role === userObj.role) ?? DEMO_ACCOUNTS[3];
    const finalProfile = {
      ...matchedTemplate,
      id: userObj.id,
      name: userObj.name,
      email: userObj.email,
      role: userObj.role,
    };
    if (typeof window !== "undefined") {
      localStorage.setItem("suramed_user", JSON.stringify(finalProfile));
    }
    router.push("/dashboard");
  };

  const handleGoogleSignIn = async () => {
    setFeedback(null);

    // 1. Primary path: Firebase Google Sign-In
    if (isFirebaseConfigured) {
      setGoogleLoading(true);
      try {
        const fbUser = await signInWithFirebaseGoogle();
        const userEmail = fbUser.email ?? "";
        const resolvedRole = resolveFirebaseUserRole(
          userEmail,
          authMode === "register" ? registerRole : "public"
        );
        persistLocalUserAndEnter({
          id: fbUser.uid,
          name: fbUser.displayName || userEmail.split("@")[0] || "Pengguna",
          email: userEmail,
          role: resolvedRole,
        });
        return;
      } catch (err) {
        setFeedback({
          type: "error",
          text: formatFirebaseAuthError(err),
        });
        setGoogleLoading(false);
        return;
      }
    }

    // 2. Fallback: Supabase Google OAuth if configured
    const supabase = getSupabaseClient();
    if (!supabase) {
      setFeedback({
        type: "error",
        text: "Login Google membutuhkan konfigurasi Firebase (NEXT_PUBLIC_FIREBASE_*). Gunakan akun email/kata sandi sementara untuk masuk.",
      });
      return;
    }

    setGoogleLoading(true);
    try {
      const redirectUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${assetPath("/dashboard/")}`
          : undefined;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setFeedback({
          type: "error",
          text: "Login Google belum diaktifkan di konfigurasi Firebase/Auth. Lengkapi env Firebase terlebih dahulu atau masuk memakai email.",
        });
        setGoogleLoading(false);
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Tidak dapat memulai autentikasi Google saat ini. Silakan coba lagi.",
      });
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const supabase = getSupabaseClient();
    const roleMeta =
      ROLE_OPTIONS.find((r) => r.value === registerRole) ?? ROLE_OPTIONS[0];
    const normalizedEmail = email.trim().toLowerCase();

    // Temporary Super Admin credential while Firebase project setup is in progress
    if (
      authMode === "login" &&
      normalizedEmail === "superadmin@suramed.id" &&
      password === "SuramedAdmin2026!"
    ) {
      setLoading(true);
      try {
        await signOutFirebase().catch(() => {});
        if (supabase) {
          await supabase.auth.signOut().catch(() => {});
        }
        persistLocalUserAndEnter({
          id: "usr-superadmin-temp",
          name: "Super Admin",
          email: "superadmin@suramed.id",
          role: "super_admin",
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    // Primary Email/Password Auth: Firebase
    if (isFirebaseConfigured) {
      setLoading(true);
      try {
        if (authMode === "register") {
          const cleanName = fullName.trim() || normalizedEmail.split("@")[0];
          const fbUser = await registerWithFirebaseEmail(
            cleanName,
            normalizedEmail,
            password,
            registerRole
          );
          persistLocalUserAndEnter({
            id: fbUser.uid,
            name: cleanName,
            email: fbUser.email ?? normalizedEmail,
            role: resolveFirebaseUserRole(fbUser.email, registerRole),
          });
          return;
        }

        const fbUser = await signInWithFirebaseEmail(normalizedEmail, password);
        const userEmail = fbUser.email ?? normalizedEmail;
        persistLocalUserAndEnter({
          id: fbUser.uid,
          name: fbUser.displayName || userEmail.split("@")[0] || "Pengguna",
          email: userEmail,
          role: resolveFirebaseUserRole(userEmail, "public"),
        });
        return;
      } catch (err) {
        setFeedback({ type: "error", text: formatFirebaseAuthError(err) });
      } finally {
        setLoading(false);
      }
      return;
    }

    // Fallback Email/Password Auth: Supabase
    if (!supabase) {
      setFeedback({
        type: "error",
        text: "Layanan autentikasi belum terkonfigurasi. Silakan lengkapi konfigurasi Firebase.",
      });
      return;
    }

    setLoading(true);
    try {
      if (authMode === "register") {
        const cleanName = fullName.trim() || normalizedEmail.split("@")[0];
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              name: cleanName,
              role: registerRole,
              facility: roleMeta.facility,
            },
          },
        });

        if (error) {
          setFeedback({ type: "error", text: error.message });
          setLoading(false);
          return;
        }

        if (data.session && data.user) {
          persistLocalUserAndEnter({
            id: data.user.id,
            name: cleanName,
            email: normalizedEmail,
            role: registerRole,
          });
          return;
        }

        setFeedback({
          type: "success",
          text: "Akun berhasil dibuat. Periksa email Anda untuk verifikasi, lalu masuk kembali.",
        });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) {
          setFeedback({
            type: "error",
            text: "Email atau kata sandi belum sesuai. Pastikan akun sudah terdaftar atau gunakan akun Super Admin sementara.",
          });
          setLoading(false);
          return;
        }

        const role = (data.user?.user_metadata?.role as UserRole) ?? "public";
        const displayName =
          (data.user?.user_metadata?.name as string) ??
          data.user?.email?.split("@")[0] ??
          "Pengguna";

        persistLocalUserAndEnter({
          id: data.user.id,
          name: displayName,
          email: data.user.email ?? normalizedEmail,
          role,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal terhubung ke layanan autentikasi. Periksa koneksi internet Anda.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8"
      style={{
        backgroundColor: "#F6F9FD",
        backgroundImage:
          "radial-gradient(circle at 0% 0%, rgba(45, 146, 247, 0.24) 0%, rgba(45, 146, 247, 0.05) 32%, transparent 56%)",
      }}
    >
      {/* Unified Minimalist Split Frame (LifeAid Editorial Reference — Zero AI Slop) */}
      <main className="w-full max-w-[1120px] bg-white rounded-[28px] shadow-[0_24px_70px_rgba(15,23,42,0.08)] border border-slate-100 p-2.5 sm:p-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[650px] gap-2.5 sm:gap-3">
          {/* LEFT PANEL: CRISP MINIMALIST AUTH FORM */}
          <div className="lg:col-span-6 px-5 py-6 sm:px-10 sm:py-9 lg:px-12 flex flex-col justify-between">
            {/* Minimal Top Header Inside White Panel */}
            <div className="flex items-center justify-between gap-3">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <span className="font-bold text-base tracking-tight text-[#0F172A]">
                  Sura<span className="text-[#1B84F2]">Med</span>
                </span>
              </Link>

              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/75 text-xs font-semibold text-slate-600 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Beranda
              </Link>
            </div>

            {/* Form Body */}
            <div className="my-8 sm:my-10 max-w-[400px] w-full mx-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF6FF] text-[#1B84F2] text-[11px] font-semibold mb-4">
                <Plus className="w-3 h-3 stroke-[2.6]" />
                <span>Layanan Kesehatan Surabaya 24/7</span>
              </div>

              <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-[#0F172A] leading-[1.15]">
                {authMode === "login" ? "Masuk ke SuraMed" : "Buat Akun Baru"}
              </h1>
              <p className="text-xs sm:text-[13.5px] text-slate-500 mt-2 leading-relaxed">
                {authMode === "login"
                  ? "Akses layanan rumah sakit rujukan, antrean pasien, dan informasi stok darah PMI Kota Surabaya."
                  : "Daftarkan akun Anda untuk memulai pemantauan dan layanan kesehatan terpadu."}
              </p>

              {/* Minimal Pill Mode Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-slate-100 mt-6 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setFeedback(null);
                  }}
                  className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                    authMode === "login"
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setFeedback(null);
                  }}
                  className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                    authMode === "register"
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Daftar Akun
                </button>
              </div>

              {feedback && (
                <div
                  className={`mb-4 p-3 rounded-xl text-xs font-medium border leading-relaxed ${
                    feedback.type === "error"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {authMode === "register" && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Nama Lengkap</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Nama lengkap Anda"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Kategori Pengguna
                      </label>
                      <select
                        value={registerRole}
                        onChange={(e) => setRegisterRole(e.target.value as UserRole)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
                      >
                        {ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Alamat Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Kata Sandi</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Primary Pill CTA Button (LifeAid Style) */}
                <button
                  type="submit"
                  disabled={loading || googleLoading}
                  className="w-full mt-2 py-2.5 pl-6 pr-2.5 rounded-full font-semibold text-sm text-white bg-[#1B84F2] hover:bg-[#136FD3] shadow-md shadow-blue-500/20 flex items-center justify-between transition cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {loading
                      ? "Memproses..."
                      : authMode === "login"
                        ? "Masuk Sekarang"
                        : "Daftar & Masuk"}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-white text-[#1B84F2] flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                  </span>
                </button>
              </form>

              {/* Divider + Google Sign-In Below Email Form */}
              <div className="relative my-5 flex items-center justify-center">
                <div className="w-full border-t border-slate-200/80" />
                <span className="bg-white px-3 text-[11px] font-medium text-slate-400 whitespace-nowrap">
                  atau lanjutkan dengan
                </span>
                <div className="w-full border-t border-slate-200/80" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || loading}
                className="w-full py-2.5 px-5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span>
                  {googleLoading
                    ? "Menghubungkan ke Google..."
                    : authMode === "login"
                      ? "Lanjutkan dengan Google"
                      : "Daftar dengan Google"}
                </span>
              </button>
            </div>

            {/* Quiet Footer Note Inside White Panel */}
            <p className="text-[11px] text-slate-400 text-center sm:text-left">
              © 2026 SuraMed · Privasi akun &amp; data medis terjaga.
            </p>
          </div>

          {/* RIGHT PANEL: ARCHITECTURAL EDITORIAL PHOTO PANEL (LifeAid Inspired — Clean & Authentic) */}
          <div className="lg:col-span-6 relative rounded-[22px] overflow-hidden bg-[#ECEEF2] min-h-[380px] sm:min-h-[440px] lg:min-h-full">
            {/* Natural-Light Modern Hospital Photography */}
            <img
              src={assetPath("/images/hero-care-2.jpg")}
              alt="Tim dokter dan perawat di rumah sakit rujukan Surabaya"
              decoding="async"
              fetchPriority="high"
              className="absolute inset-0 w-full h-full object-cover object-[76%_16%]"
            />

            {/* Signature Smooth Bottom Blue Wash Over Lower Photo Third */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15,23,42,0.03) 0%, rgba(27,132,242,0.0) 48%, rgba(27,132,242,0.72) 78%, rgba(20,115,224,0.95) 100%)",
              }}
            />

            {/* Minimal Top-Left Context Badge */}
            <div className="relative z-10 p-5 sm:p-6 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/88 backdrop-blur-md text-[11px] font-semibold text-slate-700 shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B84F2]" />
                Surabaya Medical Network
              </span>
            </div>

            {/* Bottom Editorial Overlay: Crisp Floating Service Pills + One Clean Glass Card */}
            <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              {/* Angled Minimal White Pills (Signature LifeAid Detail) */}
              <div className="flex flex-wrap gap-2 max-w-[260px]">
                {SERVICE_TAGS.map((tag) => (
                  <span
                    key={tag.label}
                    style={{ transform: `rotate(${tag.rotate})` }}
                    className="inline-block px-3.5 py-1.5 rounded-full bg-white text-[#0F172A] text-[11px] font-semibold shadow-md shadow-blue-950/15"
                  >
                    {tag.label}
                  </span>
                ))}
              </div>

              {/* Single Clean Glass Info Tile (Real SuraMed Data Only) */}
              <div className="bg-white/16 backdrop-blur-md border border-white/25 rounded-2xl p-4 text-white sm:max-w-[200px] shrink-0">
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-sky-100">
                  <span>Jaringan Aktif</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px]">
                    24 Jam
                  </span>
                </div>
                <p className="text-2xl font-bold tracking-tight mt-2 leading-none">13 RS + PMI</p>
                <p className="text-[11px] text-sky-100/90 leading-relaxed mt-1.5">
                  Terhubung langsung di 5 wilayah Kota Surabaya.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
