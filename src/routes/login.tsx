import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import { ForgotPasswordDialog } from "@/features/auth/ForgotPasswordDialog";
import { loginSchema, type LoginCredentials } from "@/features/auth/schemas/auth.schema";
import { loginUser } from "@/features/auth/api/auth.api";
import { useAuthStore } from "@/stores/useAuthStore";
import { startPathFor } from "@/app/startPage";
import { isNativePhoneApp } from "@/features/phone-assistant/lib/nativeBridge";
import { GeeWatching } from "@/features/gee/GeeWatching";
import { Tool, type ToolName } from "@/features/gee/WallTools";
import "@/features/auth/login.css";

const readPairedUsername = (): string => {
  try {
    return window.localStorage.getItem("geargrid.paired_username") || "";
  } catch {
    return "";
  }
};

/** The wall changes with the day: opening, working, closing. */
const timeOfDay = (hour = new Date().getHours()) => (hour >= 4 && hour < 12 ? "morning" : hour >= 12 && hour < 16 ? "afternoon" : "evening");

const WALL: { name: ToolName; gone?: boolean }[] = [{ name: "breaker" }, { name: "ladder" }, { name: "camera" }, { name: "grinder", gone: true }, { name: "speaker" }, { name: "generator" }];

const LANGUAGES = [
  { code: "en", name: "EN", full: "English" },
  { code: "si", name: "සිංහල", full: "සිංහල" },
];

export default function LoginRoute() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { t, i18n } = useTranslation();
  const [time] = useState(timeOfDay);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [at, setAt] = useState<"who" | "password" | null>(null);

  const { register, handleSubmit, getValues, watch, clearErrors, formState: { errors } } = useForm<LoginCredentials>({
    resolver: zodResolver(loginSchema),
    // On a paired phone the staff member's username is filled in (the password never is).
    defaultValues: { email: readPairedUsername(), password: "" },
  });

  const login = useMutation({
    mutationFn: loginUser,
    onSuccess: (data: any) => {
      const user = data?.user || data?.data?.user || data;
      const token = data?.token || data?.accessToken || data?.data?.token || data?.data?.accessToken || null;
      setAuth(user, token);
      navigate({ to: startPathFor(user) });
    },
  });

  const typed = () => login.isError && login.reset();
  const who = register("email", { onChange: typed, onBlur: () => setAt(null) });
  const password = register("password", { onChange: typed, onBlur: () => setAt(null) });
  // Gee reads along with the username and shuts his eyes for the password.
  const along = Math.min(watch("email").length / 22, 1);
  const look = at === "who" ? { x: 0.35 + along * 0.6, y: 0.1 } : at === "password" ? { x: 0.7, y: 0.45 } : null;

  return (
    <main className="door" data-time={time}>
      <div className="door-floor" />
      <div className="door-top">
        <div className="door-name">
          <img src="/gemini-svg.svg" alt="" width={36} height={36} />
          GearGrid
        </div>
        <div className="door-lang">
          {LANGUAGES.map((l) => (
            <button key={l.code} type="button" aria-pressed={i18n.language === l.code} aria-label={l.full} onClick={() => { clearErrors(); void i18n.changeLanguage(l.code); }}>
              {l.name}
            </button>
          ))}
        </div>
      </div>

      <div className="door-room">
        <div className="door-left">
          <div>
            <p className="door-hello">{t(`pages.login.${time}`)}</p>
            <p className="door-do">{t(`pages.login.${time}Do`)}</p>
          </div>
          <div className="door-scene" aria-hidden="true">
            <div className="door-gee">
              <GeeWatching size="100%" mode={login.isPending ? "loading" : login.isError ? "missing" : "rest"} look={look} shut={at === "password" && !showPassword && !login.isPending && !login.isError} />
            </div>
            <div className="door-tools">
              {WALL.map((tool) => <div key={tool.name}><Tool {...tool} /></div>)}
            </div>
          </div>
        </div>

        <form className="door-card" onSubmit={handleSubmit((data) => login.mutate(data))} noValidate>
          <h1>{t("login.signIn")}</h1>
          <div className="door-box">
            <label htmlFor="email">{t("login.identifier")}</label>
            <input id="email" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus required data-no-sinhala="" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-wrong" : undefined} {...who} onFocus={() => setAt("who")} />
            {errors.email && <p className="door-wrong" id="email-wrong">{errors.email.message}</p>}
          </div>
          <div className="door-box">
            <label htmlFor="password">{t("login.password")}</label>
            <div style={{ position: "relative" }}>
              <input id="password" data-eye="" type={showPassword ? "text" : "password"} autoComplete="current-password" required data-no-sinhala="" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-wrong" : undefined} {...password} onFocus={() => setAt("password")} />
              <button type="button" className="door-eye" aria-label={t(showPassword ? "pages.login.hidePassword" : "pages.login.showPassword")} onMouseDown={(e) => e.preventDefault()} onClick={() => setShowPassword((s) => !s)}>
                {showPassword ? <VisibilityOff /> : <Visibility />}
              </button>
            </div>
            {errors.password && <p className="door-wrong" id="password-wrong">{errors.password.message}</p>}
          </div>
          {login.isError && (
            <p className="door-alert" role="alert">{login.error instanceof Error ? login.error.message : t("pages.login.checkAgain")}</p>
          )}
          <button type="submit" className="door-go" disabled={login.isPending}>{t(login.isPending ? "pages.login.opening" : "login.signIn")}</button>
          <button type="button" className="door-forgot" onClick={() => setForgotOpen(true)}>{t("login.forgotPassword")}</button>
        </form>
      </div>
      {/* For GearGrid itself; it has its own password. The phone app is only for shops. */}
      <div className="door-foot">{!isNativePhoneApp() && <Link to="/super-admin/login">{t("pages.login.console")}</Link>}</div>
      <ForgotPasswordDialog open={forgotOpen} onClose={() => setForgotOpen(false)} initialIdentifier={forgotOpen ? getValues("email") : ""} />
    </main>
  );
}
