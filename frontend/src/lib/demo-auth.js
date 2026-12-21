import { DEMO_USER_ID } from "./constants";

const DEMO_EMAIL = "demo@legoodanfitrion.com";
const DEMO_PASSWORD = "LGA1234-FTW!";

export { DEMO_USER_ID };

// captchaToken: token de Turnstile. Con la protección CAPTCHA de Supabase Auth
// activa, el login de la demo también lo necesita.
export async function signInDemoUser(supabase, captchaToken = "") {
  if (!supabase) return { error: new Error("supabase not available") };
  const { data, error } = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    options: captchaToken ? { captchaToken } : {}
  });
  return { data, error };
}

export function isDemoSession(session) {
  return session?.user?.id === DEMO_USER_ID;
}
