import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrandMark } from "./components/brand-mark";
import { Controls } from "./components/controls";
import { getAuthRedirectUrl } from "./lib/app-url";
import { hasSupabaseEnv, loadSupabase, mayHaveSupabaseSession } from "./lib/supabase-loader";
import { useAppRouter, getCanonicalPathForRoute } from "./router-utils";
import { isHydrationPass, endHydrationPass, isServer, reportMissingLocaleKey } from "./lib/ssr-state";
import { isFullDictionary, loadFullLocale, loadPublicLocale, PUBLIC_ROUTE_KINDS, SUPPORTED_LOCALES } from "./screens/screen-registry";
import { LegalScreen } from "./screens/legal-screen";
import { NotFoundScreen } from "./screens/not-found-screen";
import { DEMO_USER_ID } from "./lib/constants";

const DEFAULT_LANGUAGE = "es";
const SUPPORTED_LANGUAGES = ["es", "ca", "en", "fr", "it"];
import {
  AuthScreen,
  LandingScreen,
  DashboardScreen,
  PublicRsvpScreen,
  BlogIndexScreen,
  BlogPostScreen,
  AboutScreen,
  AdminDashboardScreen,
  ExploreScreen,
  UseCasesScreen,
  UseCaseDetailScreen,
  VALID_USE_CASE_KEYS
} from "./screens/screen-registry";

function ScreenFallback() {
  return (
    <main className="page">
      <section className="card app-card">
        <p className="hint">Cargando...</p>
      </section>
    </main>
  );
}

// 🚀 SEO: Nueva detección de idioma inteligente
function detectLanguage(urlLang, originalPath) {
  // 1. Si la URL tiene un idioma explícito en la carpeta (ej: /ca/preus) manda la URL
  const hasExplicitUrlLang = originalPath.match(new RegExp(`^/${urlLang}(/|$)`));
  if (hasExplicitUrlLang) {
    return urlLang;
  }

  // 2. Si no hay idioma explícito (ej: rutas privadas como /app, o la raíz /), usamos las preferencias
  const stored = window.localStorage.getItem("legood-language");
  if (stored && SUPPORTED_LANGUAGES.includes(stored)) {
    return stored;
  }
  const nav = (window.navigator.language || DEFAULT_LANGUAGE).slice(0, 2).toLowerCase();
  return SUPPORTED_LANGUAGES.includes(nav) ? nav : DEFAULT_LANGUAGE;
}

function getThemeModeInitial() {
  const stored = window.localStorage.getItem("legood-theme-mode");
  if (stored === "light" || stored === "dark" || stored === "system") {
    return stored;
  }
  return "system";
}

function getSystemPrefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveTheme(themeMode, systemPrefersDark) {
  if (themeMode === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return themeMode;
}

// La cuenta demo la comparten todos los visitantes de "Explorar demo": no se
// leen ni se guardan sus preferencias (idioma, tema), o cada visitante vería
// el panel en el idioma del anterior. Cada uno conserva el suyo.
function isDemoUser(sessionUser) {
  return sessionUser?.id === DEMO_USER_ID;
}

function getSessionPreferences(sessionUser) {
  if (isDemoUser(sessionUser)) {
    return { locale: "", theme: "" };
  }
  const rawPrefs = sessionUser?.user_metadata?.preferences;
  if (!rawPrefs || typeof rawPrefs !== "object") {
    return { locale: "", theme: "" };
  }
  return {
    locale: String(rawPrefs.locale || "").trim().toLowerCase(),
    theme: String(rawPrefs.theme || "").trim().toLowerCase()
  };
}

function normalizeAuthErrorMessage(error, t) {
  const rawMessage = String(error?.message || "").trim();
  const normalized = rawMessage.toLowerCase();
  if (!normalized) {
    return t("auth_error_generic");
  }
  // Supabase Auth rechaza el token de Turnstile (caducado, ya usado o ausente).
  if (error?.code === "captcha_failed" || normalized.includes("captcha")) {
    return t("auth_error_bot_detected");
  }
  if (normalized.includes("anonymous sign-ins are disabled")) {
    return t("auth_error_anonymous_disabled");
  }
  if (normalized.includes("invalid login credentials")) {
    return t("auth_error_invalid_credentials");
  }
  if (normalized.includes("user already registered")) {
    return t("auth_error_user_exists");
  }
  if (normalized.includes("email not confirmed")) {
    return t("auth_error_email_not_confirmed");
  }
  if (normalized.includes("password should be at least")) {
    return t("auth_error_password_short");
  }
  if (normalized.includes("unable to validate email address")) {
    return t("auth_error_email_invalid");
  }
  return rawMessage;
}

function App({ initialLocales = {} }) {
  const { route, navigate, isRecoveryMode: initialRecoveryMode } = useAppRouter();
  const isPublicRoute = PUBLIC_ROUTE_KINDS.includes(route.kind);
  // ¿Este render hidrata HTML prerenderizado? (ver lib/ssr-state.js)
  const startedFromPrerenderRef = useRef(isHydrationPass());

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (window.location.hash) {
      return;
    }
    window.scrollTo(0, 0);
  }, [route.originalPath]);

  // 🚀 SEO 1: Inicializamos el idioma pasándole lo que ha detectado el router
  const [language, setLanguage] = useState(() => {
    // Servidor e hidratación: el idioma sale solo de la URL.
    if (isHydrationPass()) {
      return route.urlLang || DEFAULT_LANGUAGE;
    }
    if (route.kind === "rsvp") {
      const nav = (window.navigator.language || DEFAULT_LANGUAGE).slice(0, 2).toLowerCase();
      return SUPPORTED_LANGUAGES.includes(nav) ? nav : DEFAULT_LANGUAGE;
    }
    return detectLanguage(route.urlLang, route.originalPath);
  });

  const [loadedLocales, setLoadedLocales] = useState(() => ({ ...initialLocales }));
  // Servidor e hidratación: tema "system" sin leer el navegador; las
  // preferencias guardadas se aplican justo después de montar.
  const [themeMode, setThemeMode] = useState(() => (isHydrationPass() ? "system" : getThemeModeInitial()));
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => (isHydrationPass() ? false : getSystemPrefersDark()));
  const [themeColumnSupported, setThemeColumnSupported] = useState(true);
  const [profilePrefsHydrated, setProfilePrefsHydrated] = useState(false);

  const [session, setSession] = useState(null);
  // Cliente de Supabase: se carga bajo demanda (lib/supabase-loader.js). Las
  // páginas públicas solo lo descargan si puede haber una sesión que restaurar.
  const [supabase, setSupabase] = useState(null);
  const [mayHaveSessionAtStart] = useState(() => !isServer() && mayHaveSupabaseSession());
  const wantsSupabase = hasSupabaseEnv && (!isPublicRoute || mayHaveSessionAtStart);
  const [isLoadingAuthState, setIsLoadingAuth] = useState(true);
  // Mientras no hay cliente en una ruta que lo necesita, la sesión sigue "cargando"
  // (así los guardas de /app y /login no redirigen antes de tiempo).
  const isLoadingAuth = isLoadingAuthState || (wantsSupabase && !supabase);
  const [authError, setAuthError] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [isSigningInWithGoogle, setIsSigningInWithGoogle] = useState(false);
  const [isSendingPasswordReset, setIsSendingPasswordReset] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");
  const [isRecoveryMode, setIsRecoveryMode] = useState(initialRecoveryMode);
  const [resetPassword, setResetPassword] = useState("");
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isCheckingAdminAuthorization, setIsCheckingAdminAuthorization] = useState(false);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState(false);
  const hasManualLanguageSelectionRef = useRef(false);
  // Idioma guardado en la cuenta (metadata o perfil). Solo se aplica en las
  // rutas sin idioma en la URL (/app, /login, RSVP): en las públicas manda la URL.
  const [accountLanguage, setAccountLanguage] = useState("");
  const isUrlLanguageRoute = route.kind !== "app" && route.kind !== "login" && route.kind !== "rsvp";

  const activeTheme = useMemo(() => resolveTheme(themeMode, systemPrefersDark), [themeMode, systemPrefersDark]);

  // 🚀 SEO: Sincronización maestra. La URL es la única jefa en rutas públicas.
  // OJO: este efecto debe reaccionar SOLO a cambios de URL (route.urlLang),
  // nunca a cambios del state `language`. Si incluimos `language` en las deps,
  // durante handleLanguageChange se produce una race entre setLanguage(nuevo)
  // y navigate(nuevaURL) que puede resetear el idioma al valor anterior.
  useEffect(() => {
    if (isUrlLanguageRoute) {
      if (language !== route.urlLang) {
        setLanguage(route.urlLang);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.urlLang, route.kind]);

  // En el panel, el login y el RSVP: idioma de la cuenta, salvo que el
  // visitante lo haya cambiado a mano en esta visita.
  useEffect(() => {
    if (isUrlLanguageRoute || !accountLanguage || hasManualLanguageSelectionRef.current) {
      return;
    }
    setLanguage(accountLanguage);
  }, [accountLanguage, isUrlLanguageRoute]);

  const syncLanguagePreference = useCallback(
    async (nextLanguage) => {
      if (!supabase || !session?.user?.id || session.user.id === DEMO_USER_ID) {
        return;
      }
      const normalizedLanguage = String(nextLanguage || "").trim().toLowerCase();
      if (!SUPPORTED_LANGUAGES.includes(normalizedLanguage)) {
        return;
      }

      const basePayload = {
        id: session.user.id,
        preferred_language: normalizedLanguage
      };
      const profilePayload = themeColumnSupported
        ? {
            ...basePayload,
            preferred_theme: themeMode
          }
        : basePayload;

      const { error: profileError } = await supabase.from("profiles").upsert(profilePayload, { onConflict: "id" });
      if (
        profileError &&
        themeColumnSupported &&
        (profileError.message?.toLowerCase().includes("preferred_theme") || profileError.code === "42703")
      ) {
        setThemeColumnSupported(false);
        await supabase.from("profiles").upsert(basePayload, { onConflict: "id" });
      }

      const currentPrefs =
        session.user?.user_metadata?.preferences && typeof session.user.user_metadata.preferences === "object"
          ? session.user.user_metadata.preferences
          : {};
      const nextPreferences = {
        ...currentPrefs,
        locale: normalizedLanguage,
        theme: themeMode
      };
      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          preferences: nextPreferences
        }
      });
      if (metadataError) {
        console.warn("[language-sync] No se pudo sincronizar locale en user_metadata:", metadataError.message);
      }
    },
    [supabase, session?.user?.id, session?.user?.user_metadata?.preferences, themeColumnSupported, themeMode]
  );

  // 🚀 SEO + UX: cambio manual siempre gana y sincroniza contra Supabase si hay sesión
  const handleLanguageChange = useCallback((newLang) => {
    const normalizedLanguage = String(newLang || "").trim().toLowerCase();
    if (!SUPPORTED_LANGUAGES.includes(normalizedLanguage)) {
      return;
    }

    hasManualLanguageSelectionRef.current = true;
    window.localStorage.setItem("legood-language", normalizedLanguage);
    setLanguage(normalizedLanguage);

    if (route.kind !== "app" && route.kind !== "login" && route.kind !== "rsvp") {
      const newCanonicalPath = getCanonicalPathForRoute(route, normalizedLanguage);
      navigate(newCanonicalPath, { replace: true });
    }

    void syncLanguagePreference(normalizedLanguage);
  }, [route, navigate, syncLanguagePreference]);

  // Diccionario del idioma activo: en páginas públicas basta la parte pública;
  // en la app (o si una página pública pide una clave que no está en ella) se
  // carga el completo.
  const [needsFullLocale, setNeedsFullLocale] = useState(false);
  const missingKeyReportedRef = useRef(false);
  const wantsFullLocale = !isPublicRoute || needsFullLocale;
  const currentDictionary = loadedLocales[language];
  const hasCurrentFullLocale = isFullDictionary(currentDictionary);
  useEffect(() => {
    if (!SUPPORTED_LOCALES.includes(language)) return;
    if (currentDictionary && (hasCurrentFullLocale || !wantsFullLocale)) return;
    let isCancelled = false;
    (wantsFullLocale ? loadFullLocale : loadPublicLocale)(language)
      .then((localeData) => {
        if (isCancelled || !localeData) return;
        setLoadedLocales((prev) => (
          // Nunca sustituimos un diccionario completo por la parte pública
          isFullDictionary(prev[language]) && !isFullDictionary(localeData)
            ? prev
            : { ...prev, [language]: localeData }
        ));
      })
      .catch(() => undefined);
    return () => {
      isCancelled = true;
    };
  }, [language, currentDictionary, hasCurrentFullLocale, wantsFullLocale]);

  const t = useCallback(
    (key) => {
      const dictionary = loadedLocales[language];
      const localized = dictionary?.[key];
      if (localized) return localized;
      // Clave que no está en la parte pública del diccionario: en el servidor
      // se anota (el prerender falla); en el navegador se carga el completo.
      if (dictionary && !isFullDictionary(dictionary)) {
        if (isServer()) {
          reportMissingLocaleKey(key);
        } else if (!missingKeyReportedRef.current) {
          missingKeyReportedRef.current = true;
          if (import.meta.env.DEV) console.warn(`[i18n] "${key}" no está en la parte pública del diccionario`);
          queueMicrotask(() => setNeedsFullLocale(true));
        }
      }
      // Mientras carga el idioma nuevo (o si falta una clave), usamos otro
      // diccionario ya cargado: primero el español, luego cualquiera.
      const fallback = loadedLocales[DEFAULT_LANGUAGE]?.[key]
        || Object.values(loadedLocales).find((dict) => dict?.[key])?.[key];
      return fallback || key;
    },
    [language, loadedLocales]
  );

  // Tras hidratar HTML prerenderizado: aplicamos las preferencias del navegador
  // que no se pudieron usar en el primer render. Debe ir ANTES del efecto que
  // guarda el tema en localStorage, para leerlo antes de que se sobrescriba.
  useEffect(() => {
    if (!startedFromPrerenderRef.current) return;
    endHydrationPass();
    const storedTheme = getThemeModeInitial();
    if (storedTheme !== "system") setThemeMode(storedTheme);
    setSystemPrefersDark(getSystemPrefersDark());
  }, []);

  // En el primer commit tras hidratar no tocamos <html> ni localStorage: el
  // script inline de index.html ya aplicó el tema guardado y aquí aún valdría
  // "system" (provocaría un parpadeo claro/oscuro y borraría la preferencia).
  const skipFirstPrefsWriteRef = useRef(startedFromPrerenderRef.current);
  useEffect(() => {
    if (skipFirstPrefsWriteRef.current) {
      skipFirstPrefsWriteRef.current = false;
      return;
    }
    document.documentElement.setAttribute("data-theme", activeTheme);
    document.documentElement.classList.toggle("dark", activeTheme === "dark");
    // "light dark" sigue al sistema; "light"/"dark" fijan la elección del usuario.
    document.querySelector('meta[name="color-scheme"]')
      ?.setAttribute("content", themeMode === "system" ? "light dark" : themeMode);
    document.documentElement.lang = language;
    window.localStorage.setItem("legood-theme-mode", themeMode);
    window.localStorage.setItem("legood-language", language);
  }, [activeTheme, language, themeMode]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event) => setSystemPrefersDark(event.matches);
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    }
    media.addListener(onChange);
    return () => media.removeListener(onChange);
  }, []);

  useEffect(() => {
    if (supabase) {
      return undefined;
    }
    if (!wantsSupabase) {
      setIsLoadingAuth(false);
      return undefined;
    }
    let isCancelled = false;
    loadSupabase()
      .then((client) => {
        if (isCancelled) return;
        // Las dos a la vez: con cliente, la sesión sigue cargando hasta getSession().
        setIsLoadingAuth(Boolean(client));
        setSupabase(client);
      })
      .catch((error) => {
        console.error("[supabase] No se pudo cargar el cliente:", error);
        if (!isCancelled) setIsLoadingAuth(false);
      });
    return () => {
      isCancelled = true;
    };
  }, [supabase, wantsSupabase]);

  useEffect(() => {
    if (!supabase) {
      return undefined;
    }

    let isMounted = true;
    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!isMounted) {
        return;
      }
      if (error) {
        setAuthError(normalizeAuthErrorMessage(error, t));
      } else {
        setSession(data.session);
        const sessionPrefs = getSessionPreferences(data.session?.user);
        if (sessionPrefs.locale && SUPPORTED_LANGUAGES.includes(sessionPrefs.locale)) {
          setAccountLanguage(sessionPrefs.locale);
        }
        if (sessionPrefs.theme && ["light", "dark", "system"].includes(sessionPrefs.theme)) {
          setThemeMode(sessionPrefs.theme);
        }
      }
      setIsLoadingAuth(false);
    };
    loadSession();

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setIsSigningInWithGoogle(false);
      const sessionPrefs = getSessionPreferences(nextSession?.user);
      const shouldHydrateLocaleFromSession = event === "SIGNED_IN" || event === "USER_UPDATED";
      if (shouldHydrateLocaleFromSession && sessionPrefs.locale && SUPPORTED_LANGUAGES.includes(sessionPrefs.locale)) {
        setAccountLanguage(sessionPrefs.locale);
      }
      if (sessionPrefs.theme && ["light", "dark", "system"].includes(sessionPrefs.theme)) {
        setThemeMode(sessionPrefs.theme);
      }
      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryMode(true);
        navigate("/login", { replace: true });
      }
      if (event === "SIGNED_OUT") {
        setIsRecoveryMode(false);
        setProfilePrefsHydrated(false);
        setAccountLanguage("");
        hasManualLanguageSelectionRef.current = false;
      }
      // PLG: si el usuario hace login (o confirma email) y aún tiene dietary needs
      // pendientes del RSVP, inyectarlos en su metadata para pre-poblar el perfil
      if (event === "SIGNED_IN" && nextSession?.user?.id) {
        try {
          const rawDiet = sessionStorage.getItem("lga_temp_diet");
          if (rawDiet) {
            const parsed = JSON.parse(rawDiet);
            if (Array.isArray(parsed) && parsed.length > 0) {
              const existingDiet = nextSession.user.user_metadata?.rsvp_dietary_needs;
              if (!existingDiet || existingDiet.length === 0) {
                supabase.auth.updateUser({ data: { rsvp_dietary_needs: parsed } });
              }
              sessionStorage.removeItem("lga_temp_diet");
              sessionStorage.removeItem("lga_temp_name");
            }
          }
        } catch {
          void 0;
        }
      }
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, [supabase, navigate, t]);

  useEffect(() => {
    if (!initialRecoveryMode) return;
    setIsRecoveryMode(true);
    if (route.kind !== "login") {
      navigate("/login", { replace: true });
    }
  }, [navigate, route.kind, initialRecoveryMode]);

  useEffect(() => {
    // Demo: sin leer el perfil y sin marcar como hidratado, así tampoco se
    // auto-guarda (ver el efecto siguiente).
    if (!supabase || !session?.user?.id || isDemoUser(session.user)) {
      setProfilePrefsHydrated(false);
      return;
    }
    let isCancelled = false;

    const loadProfilePreferences = async () => {
      const sessionPrefs = getSessionPreferences(session.user);
      const hasMetadataLocale = sessionPrefs.locale && SUPPORTED_LANGUAGES.includes(sessionPrefs.locale);
      const hasMetadataTheme = sessionPrefs.theme && ["light", "dark", "system"].includes(sessionPrefs.theme);

      // El idioma de la cuenta se aplica en el efecto de accountLanguage (solo
      // fuera de las rutas públicas y si no se ha cambiado a mano).
      if (hasMetadataLocale) {
        setAccountLanguage(sessionPrefs.locale);
      }
      if (hasMetadataTheme) {
        setThemeMode(sessionPrefs.theme);
      }

      const { data, error } = await supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle();

      if (isCancelled) {
        return;
      }

      if (error) {
        setProfilePrefsHydrated(true);
        return;
      }

      if (!hasMetadataLocale && data?.preferred_language && SUPPORTED_LANGUAGES.includes(data.preferred_language)) {
        setAccountLanguage(data.preferred_language);
      }

      if (!hasMetadataTheme && data && Object.prototype.hasOwnProperty.call(data, "preferred_theme")) {
        if (typeof data.preferred_theme === "string" && ["light", "dark", "system"].includes(data.preferred_theme)) {
          setThemeMode(data.preferred_theme);
        }
      } else if (data) {
        setThemeColumnSupported(false);
      }

      setProfilePrefsHydrated(true);
    };

    loadProfilePreferences();
    return () => {
      isCancelled = true;
    };
  }, [supabase, session?.user, session?.user?.id, session?.user?.user_metadata?.preferences?.locale, session?.user?.user_metadata?.preferences?.theme]);

  // 🚀 FIX: Auto-guardado de preferencias (Idioma/Tema)
  useEffect(() => {
    // Si no hay sesión, ni lo intentamos. En las páginas públicas el idioma
    // sale de la URL: guardarlo cambiaría la preferencia de la cuenta solo por
    // visitar /fr o /it (los cambios a mano ya los guarda handleLanguageChange).
    if (!supabase || !session?.user?.id || !profilePrefsHydrated || isUrlLanguageRoute) {
      return;
    }

    const timer = window.setTimeout(async () => {
      const basePayload = {
        id: session.user.id,
        preferred_language: language
      };
      const payload = themeColumnSupported
        ? {
          ...basePayload,
          preferred_theme: themeMode
        }
        : basePayload;

      // Hacemos el UPSERT directamente. Si la fila no existe (usuario recién registrado), 
      // esto la creará con su idioma. Si existe, la actualizará.
      const { error } = await supabase.from("profiles").upsert(payload, { onConflict: "id" });

      if (
        error &&
        themeColumnSupported &&
        (error.message?.toLowerCase().includes("preferred_theme") || error.code === "42703")
      ) {
        setThemeColumnSupported(false);
        await supabase.from("profiles").upsert(basePayload, { onConflict: "id" });
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [supabase, language, themeMode, session?.user?.id, themeColumnSupported, profilePrefsHydrated, isUrlLanguageRoute]);

  // El token de Turnstile se envía a Supabase Auth (captchaToken), que lo valida
  // en el servidor cuando la protección CAPTCHA está activa en el proyecto. Antes
  // se validaba aparte con la función validate-turnstile, pero esa comprobación
  // solo ocurría en el navegador y se podía saltar llamando directamente a Auth.
  // Ojo: el token es de un solo uso, así que no se puede validar dos veces.
  const captchaOptions = (turnstileToken) => (turnstileToken ? { captchaToken: turnstileToken } : {});

  const handleSignIn = async (turnstileToken) => {
    if (!supabase) {
      return;
    }
    setAuthError("");
    setAccountMessage("");
    const email = loginEmail.trim();
    if (!email) {
      setAuthError(t("auth_error_email_required"));
      return;
    }
    if (!loginPassword) {
      setAuthError(t("auth_error_password_required"));
      return;
    }
    setIsSigningIn(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: loginPassword,
      options: captchaOptions(turnstileToken)
    });
    setIsSigningIn(false);
    if (error) {
      setAuthError(normalizeAuthErrorMessage(error, t));
      return;
    }
    setLoginPassword("");
    navigate("/app", { replace: true });
  };

  const handleSignUp = async (turnstileToken) => {
    if (!supabase) {
      return;
    }
    setAuthError("");
    setAccountMessage("");
    const email = loginEmail.trim();
    if (!email) {
      setAuthError(t("auth_error_email_required"));
      return;
    }
    if (!loginPassword) {
      setAuthError(t("auth_error_password_required"));
      return;
    }
    if (loginPassword.length < 6) {
      setAuthError(t("auth_error_password_short"));
      return;
    }
    setIsSigningUp(true);
    // PLG: capturar datos del RSVP para pre-poblar el perfil
    const tempName = sessionStorage.getItem("lga_temp_name") || "";
    const signupMetadata = { full_name: tempName || email.split("@")[0] };
    try {
      const rawDiet = sessionStorage.getItem("lga_temp_diet");
      if (rawDiet) {
        const parsed = JSON.parse(rawDiet);
        if (Array.isArray(parsed) && parsed.length > 0) {
          signupMetadata.rsvp_dietary_needs = parsed;
        }
      }
    } catch {
      void 0;
    }
    const { error } = await supabase.auth.signUp({
      email,
      password: loginPassword,
      options: { data: signupMetadata, ...captchaOptions(turnstileToken) }
    });
    setIsSigningUp(false);
    if (error) {
      setAuthError(normalizeAuthErrorMessage(error, t));
      return;
    }
    // PLG: limpiar datos temporales tras signup exitoso
    try {
      sessionStorage.removeItem("lga_temp_diet");
      sessionStorage.removeItem("lga_temp_name");
    } catch {
      void 0;
    }
    setAccountMessage(t("account_created"));
  };

  const handleForgotPassword = async (turnstileToken) => {
    if (!supabase) {
      return;
    }
    setAuthError("");
    setAccountMessage("");
    const email = loginEmail.trim();
    if (!email) {
      setAuthError(t("auth_error_email_required"));
      return;
    }
    setIsSendingPasswordReset(true);
    const redirectTo = getAuthRedirectUrl("/login");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
      ...captchaOptions(turnstileToken)
    });
    setIsSendingPasswordReset(false);
    if (error) {
      setAuthError(normalizeAuthErrorMessage(error, t));
      return;
    }
    setAccountMessage(t("auth_reset_password_sent"));
  };

  const handleUpdatePassword = async (event) => {
    event.preventDefault();
    if (!supabase) {
      return;
    }
    setAuthError("");
    setAccountMessage("");
    const password = resetPassword.trim();
    const confirmPassword = resetPasswordConfirm.trim();
    if (!password) {
      setAuthError(t("auth_error_password_required"));
      return;
    }
    if (password.length < 6) {
      setAuthError(t("auth_error_password_short"));
      return;
    }
    if (password !== confirmPassword) {
      setAuthError(t("auth_error_password_mismatch"));
      return;
    }
    setIsUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsUpdatingPassword(false);
    if (error) {
      setAuthError(normalizeAuthErrorMessage(error, t));
      return;
    }
    setResetPassword("");
    setResetPasswordConfirm("");
    setIsRecoveryMode(false);
    setAccountMessage(t("auth_password_updated"));
    navigate("/app", { replace: true });
  };

  const handleGoogleSignIn = async () => {
    if (!supabase) {
      return;
    }
    setAuthError("");
    setAccountMessage("");
    setIsSigningInWithGoogle(true);
    const redirectTo = getAuthRedirectUrl("/login");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo }
    });
    if (error) {
      setAuthError(`${t("google_auth_error")} ${normalizeAuthErrorMessage(error, t)}`);
      setIsSigningInWithGoogle(false);
      return;
    }
  };

  const handleSignOut = async () => {
    if (!supabase) {
      return;
    }
    setAuthError("");
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (isLoadingAuth) {
      return;
    }
    if (route.kind !== "app" || session?.user?.id) {
      return;
    }
    navigate("/login", { replace: true });
  }, [isLoadingAuth, navigate, route.kind, session?.user?.id]);

  useEffect(() => {
    if (isLoadingAuth) {
      return;
    }
    if (!session?.user?.id || route.kind !== "login" || isRecoveryMode) {
      return;
    }
    navigate("/app", { replace: true });
  }, [isLoadingAuth, isRecoveryMode, navigate, route.kind, session?.user?.id]);

  // Admin route guard: validated via Supabase RPC (no email list in frontend)
  useEffect(() => {
    if (route.kind !== "admin") {
      setIsCheckingAdminAuthorization(false);
      return;
    }
    if (isLoadingAuth) return;
    if (!supabase || !session?.user?.id) {
      setIsAdminAuthorized(false);
      setIsCheckingAdminAuthorization(false);
      navigate("/login", { replace: true });
      return;
    }

    let isCancelled = false;
    setIsCheckingAdminAuthorization(true);

    const checkAdminAccess = async () => {
      const { data, error } = await supabase.rpc("is_lga_admin");
      if (isCancelled) return;
      const authorized = !error && data === true;
      setIsAdminAuthorized(authorized);
      setIsCheckingAdminAuthorization(false);
      if (!authorized) {
        navigate("/", { replace: true });
      }
    };

    checkAdminAccess();
    return () => {
      isCancelled = true;
    };
  }, [supabase, isLoadingAuth, navigate, route.kind, session?.user?.id]);

  // Sin Supabase solo fallan las zonas de la app; las páginas públicas (landing,
  // blog, legales, 404) se renderizan igual, también en el prerender del CI.
  if (!hasSupabaseEnv && !isPublicRoute) {
    return (
      <main className="page">
        <section className="card app-card">
          <header className="app-header">
            <div className="brand-header">
              <BrandMark text={t("app_name")} fallback={t("logo_fallback")} />
              <div>
                <p className="eyebrow">{t("setup_pending")}</p>
                <h1>{t("setup_missing_supabase")}</h1>
              </div>
            </div>
            <Controls
              themeMode={themeMode}
              setThemeMode={setThemeMode}
              language={language}
              setLanguage={handleLanguageChange}
              t={t}
            />
          </header>
          <p>{t("setup_hint")}</p>
        </section>
      </main>
    );
  }

  // App, login, RSVP y admin esperan a tener un diccionario completo (por
  // ejemplo, al llegar desde la landing sin recargar). Si ya hay uno de otro
  // idioma, se usa como reserva mientras carga el nuevo: no se desmonta nada.
  if (!isPublicRoute && !Object.values(loadedLocales).some(isFullDictionary)) {
    return <ScreenFallback />;
  }

  if (route.kind === "rsvp" && route.token) {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <PublicRsvpScreen
          token={route.token}
          language={language}
          setLanguage={handleLanguageChange}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          t={t}
        />
      </Suspense>
    );
  }

  if (route.kind === "admin") {
    if (isLoadingAuth || isCheckingAdminAuthorization) return <ScreenFallback />;
    if (!isAdminAuthorized) {
      return <ScreenFallback />;
    }
    return (
      <Suspense fallback={<ScreenFallback />}>
        <AdminDashboardScreen session={session} t={t} onNavigate={navigate} />
      </Suspense>
    );
  }

  if (route.kind === "notFound") {
    return <NotFoundScreen t={t} language={language} onNavigate={navigate} />;
  }

  if (route.kind === "landing" && route.path.startsWith("/use-cases/")) {
    const ucKey = route.path.slice("/use-cases/".length);
    if (VALID_USE_CASE_KEYS.has(ucKey)) {
      return (
        <Suspense fallback={<ScreenFallback />}>
          <UseCaseDetailScreen
            ucKey={ucKey}
            t={t}
            language={language}
            setLanguage={handleLanguageChange}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            onNavigate={navigate}
            session={session}
          />
        </Suspense>
      );
    }
  }

  if (route.kind === "landing" && route.path === "/use-cases") {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <UseCasesScreen
          t={t}
          language={language}
          setLanguage={handleLanguageChange}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          onNavigate={navigate}
          session={session}
        />
      </Suspense>
    );
  }

  if (route.kind === "landing" && route.path === "/explore") {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <ExploreScreen
          t={t}
          language={language}
          setLanguage={handleLanguageChange}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          onNavigate={navigate}
        />
      </Suspense>
    );
  }

  if (route.kind === "landing" && route.path === "/about") {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <AboutScreen
          t={t}
          language={language}
          setLanguage={handleLanguageChange}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          onNavigate={navigate}
          session={session}
        />
      </Suspense>
    );
  }

  if (route.kind === "landing") {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <LandingScreen
          t={t}
          language={language}
          setLanguage={handleLanguageChange}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          currentPath={route.path}
          session={session}
          onNavigate={navigate}
          onGoLogin={() => navigate("/login")}
          onGoApp={() => navigate("/app")}
        />
      </Suspense>
    );
  }

  // 🚀 AQUI INYECTAMOS EL ROUTER DEL BLOG (PÚBLICO)
  const isBlogRoute = route.path?.startsWith("/blog");
  const isBlogPost = isBlogRoute && route.path.length > 6; // Verifica si hay algo después de /blog/
  const blogSlug = isBlogPost ? route.path.split("/")[2] : null;

  if (isBlogRoute) {
    return (
      <Suspense fallback={<ScreenFallback />}>
        {isBlogPost ? (
          <BlogPostScreen
            slug={blogSlug} language={language} setLanguage={handleLanguageChange}
            themeMode={themeMode} setThemeMode={setThemeMode} t={t} onNavigate={navigate}
            session={session}
          />
        ) : (
          <BlogIndexScreen
            language={language} setLanguage={handleLanguageChange}
            themeMode={themeMode} setThemeMode={setThemeMode} t={t} onNavigate={navigate}
            session={session}
          />
        )}
      </Suspense>
    );
  }

  if (route.kind === "privacy") {
    return <LegalScreen type="privacy" t={t} language={language} onNavigate={navigate} />;
  }
  if (route.kind === "terms") {
    return <LegalScreen type="terms" t={t} language={language} onNavigate={navigate} />;
  }

  if (route.kind === "login" && isRecoveryMode) {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <AuthScreen
          t={t}
          language={language}
          setLanguage={handleLanguageChange}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          isLoadingAuth={isLoadingAuth}
          authError={authError}
          accountMessage={accountMessage}
          loginEmail={loginEmail}
          setLoginEmail={setLoginEmail}
          loginPassword={loginPassword}
          setLoginPassword={setLoginPassword}
          isSigningIn={isSigningIn}
          isSigningUp={isSigningUp}
          isSigningInWithGoogle={isSigningInWithGoogle}
          isSendingPasswordReset={isSendingPasswordReset}
          isRecoveryMode={isRecoveryMode}
          resetPassword={resetPassword}
          setResetPassword={setResetPassword}
          resetPasswordConfirm={resetPasswordConfirm}
          setResetPasswordConfirm={setResetPasswordConfirm}
          isUpdatingPassword={isUpdatingPassword}
          onUpdatePassword={handleUpdatePassword}
          onExitRecovery={() => {
            setIsRecoveryMode(false);
            navigate("/login", { replace: true });
          }}
          onSignIn={handleSignIn}
          onSignUp={handleSignUp}
          onForgotPassword={handleForgotPassword}
          onGoogleSignIn={handleGoogleSignIn}
          onBackToLanding={() => navigate("/")}
        />
      </Suspense>
    );
  }

  if (isLoadingAuth && route.kind === "app") {
    return <ScreenFallback />;
  }

  if (!session?.user?.id) {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <AuthScreen
          t={t}
          language={language}
          setLanguage={handleLanguageChange}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          isLoadingAuth={isLoadingAuth}
          authError={authError}
          accountMessage={accountMessage}
          loginEmail={loginEmail}
          setLoginEmail={setLoginEmail}
          loginPassword={loginPassword}
          setLoginPassword={setLoginPassword}
          isSigningIn={isSigningIn}
          isSigningUp={isSigningUp}
          isSigningInWithGoogle={isSigningInWithGoogle}
          isSendingPasswordReset={isSendingPasswordReset}
          isRecoveryMode={isRecoveryMode}
          resetPassword={resetPassword}
          setResetPassword={setResetPassword}
          resetPasswordConfirm={resetPasswordConfirm}
          setResetPasswordConfirm={setResetPasswordConfirm}
          isUpdatingPassword={isUpdatingPassword}
          onUpdatePassword={handleUpdatePassword}
          onExitRecovery={() => {
            setIsRecoveryMode(false);
            navigate("/login", { replace: true });
          }}
          onSignIn={handleSignIn}
          onSignUp={handleSignUp}
          onForgotPassword={handleForgotPassword}
          onGoogleSignIn={handleGoogleSignIn}
          onBackToLanding={() => navigate("/")}
        />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<ScreenFallback />}>
      <DashboardScreen
        t={t}
        language={language}
        setLanguage={handleLanguageChange}
        themeMode={themeMode}
        setThemeMode={setThemeMode}
        session={session}
        onSignOut={handleSignOut}
        appRoute={route.appRoute || null}
        appPath={route.path || "/app"}
        onNavigateApp={navigate}
      />
    </Suspense>
  );
}

export default App;
