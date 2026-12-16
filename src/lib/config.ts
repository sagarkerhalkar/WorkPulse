export const APP_NAME = "Command Centre";
export const ORG_NAME = "Next Toppers";
export const TZ = process.env.APP_TIMEZONE || "Asia/Kolkata";

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export const channels = {
  email: Boolean(process.env.RESEND_API_KEY),
  telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
  whatsapp: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
};

export const IMAGES = {
  hero: "https://unsplash.com/photos/oiqFyLx_KDU/download?w=1600",
  strategy: "https://unsplash.com/photos/3-gj1U72tiQ/download?w=1400",
  team: "https://unsplash.com/photos/-mrDqr1LWmw/download?w=1400",
  meeting: "https://unsplash.com/photos/7Nu4atuZN1U/download?w=1400",
};

/** Cities the team works from (shown on the landing page). */
export const CITIES = ["Bhopal (HQ)", "Delhi", "Mumbai", "Bengaluru", "Kolkata", "Pune", "Dubai", "London", "Singapore", "New York", "Toronto", "Sydney"];
