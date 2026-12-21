import express from "express";
import { createClient } from "@supabase/supabase-js";
import { requireAdmin } from "../middleware/admin-auth-middleware.js";
import { getTrafficOverview } from "../services/google-analytics-service.js";
import { getTopQueries } from "../services/search-console-service.js";

const router = express.Router();

function toSafeString(value) {
  return String(value || "").trim();
}

function normalizeLogMode(value) {
  const normalized = toSafeString(value).toLowerCase();
  if (["personal", "professional", "auth"].includes(normalized)) {
    return normalized;
  }
  return "";
}

const VALID_EMAIL_TYPES = new Set([
  "RSVP_TICKET",
  "INVITATION",
  "COHOST_INVITE",
  "BROADCAST",
  "GALLERY_NOTIFICATION",
  "SYSTEM"
]);

const METRICS_PAGE_SIZE = 1000;
const DELIVERED_STATUSES = new Set(["delivered", "opened", "clicked", "complained"]);

function normalizeEmailType(value) {
  const normalized = toSafeString(value).toUpperCase();
  return VALID_EMAIL_TYPES.has(normalized) ? normalized : "";
}

function getSupabaseAdminClient() {
  const supabaseUrl = toSafeString(process.env.SUPABASE_URL);
  const serviceRoleKey = toSafeString(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!supabaseUrl || !serviceRoleKey) {
    const error = new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
    error.code = "SUPABASE_CONFIG_ERROR";
    throw error;
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

router.get("/overview", requireAdmin, async (req, res) => {
  const startDate = String(req.query.startDate || "").trim();
  const endDate = String(req.query.endDate || "").trim();

  try {
    const data = await getTrafficOverview(startDate, endDate);
    return res.json({
      ok: true,
      data
    });
  } catch (error) {
    const code = String(error?.code || "");
    if (code === "GA_CONFIG_ERROR") {
      return res.status(503).json({
        error: error.message || "Google Analytics is not configured.",
        code
      });
    }
    if (code === "GA_TIMEOUT") {
      return res.status(504).json({
        error: error.message || "Google Analytics request timed out.",
        code
      });
    }
    return res.status(500).json({
      error: error?.message || "Failed to fetch analytics overview."
    });
  }
});

router.get("/seo", requireAdmin, async (req, res) => {
  const startDate = String(req.query.startDate || "").trim();
  const endDate = String(req.query.endDate || "").trim();

  try {
    const data = await getTopQueries(startDate, endDate);
    return res.json({
      ok: true,
      data
    });
  } catch (error) {
    const code = String(error?.code || "");
    if (code === "GSC_CONFIG_ERROR") {
      return res.status(503).json({
        error: error.message || "Google Search Console is not configured.",
        code
      });
    }
    if (code === "GSC_TIMEOUT") {
      return res.status(504).json({
        error: error.message || "Google Search Console request timed out.",
        code
      });
    }
    return res.status(500).json({
      error: error?.message || "Failed to fetch SEO analytics."
    });
  }
});

router.get("/communications", requireAdmin, async (req, res) => {
  const recipientFilter = toSafeString(req.query.recipient || "");
  const modeFilter = normalizeLogMode(req.query.mode || "");
  const emailTypeFilter = normalizeEmailType(req.query.email_type || "");
  const rawLimit = Number(req.query.limit || 150);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.round(rawLimit), 1), 500) : 150;

  try {
    const supabase = getSupabaseAdminClient();
    let query = supabase
      .from("communication_logs")
      .select("id, created_at, recipient, subject, mode, status, error_details, metadata, email_type, message_id, resend_status, resend_event_at")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (recipientFilter) {
      // % y _ son comodines en ILIKE: se escapan para buscar el texto tal cual.
      const escapedRecipient = recipientFilter.replace(/[\\%_]/g, (char) => `\\${char}`);
      query = query.ilike("recipient", `%${escapedRecipient}%`);
    }
    if (modeFilter) {
      query = query.eq("mode", modeFilter);
    }
    if (emailTypeFilter) {
      query = query.eq("email_type", emailTypeFilter);
    }

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    return res.json({
      ok: true,
      data: {
        logs: Array.isArray(data) ? data : []
      }
    });
  } catch (error) {
    const code = String(error?.code || "");
    if (code === "SUPABASE_CONFIG_ERROR") {
      return res.status(503).json({
        error: error.message || "Backend admin data source is not configured.",
        code
      });
    }
    return res.status(500).json({
      error: error?.message || "Failed to fetch communication logs."
    });
  }
});

router.get("/communications/metrics", requireAdmin, async (_req, res) => {
  try {
    const supabase = getSupabaseAdminClient();

    // Supabase corta cada consulta (1.000 filas por defecto, configurable): se lee
    // por páginas hasta recibir una vacía, avanzando por las filas que llegan de
    // verdad, para que los totales no se queden cortos sea cual sea el límite.
    const rows = [];
    for (;;) {
      const from = rows.length;
      const { data: page, error: pageError } = await supabase
        .from("communication_logs")
        .select("status, resend_status, email_type, created_at, message_id")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + METRICS_PAGE_SIZE - 1);
      if (pageError) throw pageError;
      const safePage = Array.isArray(page) ? page : [];
      if (safePage.length === 0) break;
      rows.push(...safePage);
    }

    const since30dMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const isLast30d = (row) => new Date(row.created_at).getTime() >= since30dMs;
    // Abierto, clicado o queja implican que el correo llegó al buzón.
    const isDelivered = (row) => DELIVERED_STATUSES.has(row.resend_status);

    const total = rows.length;
    const totalSent = rows.filter((r) => r.status === "sent").length;
    const totalFailed = rows.filter((r) => r.status === "failed").length;
    const totalDelivered = rows.filter(isDelivered).length;
    const totalBounced = rows.filter((r) => r.resend_status === "bounced").length;
    const totalComplained = rows.filter((r) => r.resend_status === "complained").length;
    // Solo los envíos con message_id pueden recibir webhooks de Resend: los
    // anteriores a la migración 059 no tienen seguimiento y hundían la tasa.
    const trackedSent = rows.filter((r) => r.status === "sent" && toSafeString(r.message_id)).length;
    const deliveryRate = trackedSent > 0
      ? Number(((totalDelivered / trackedSent) * 100).toFixed(1))
      : null;
    const sent30d = rows.filter((r) => r.status === "sent" && isLast30d(r)).length;
    const bounced30d = rows.filter((r) => r.resend_status === "bounced" && isLast30d(r)).length;

    // Desglose por email_type
    const byType = {};
    for (const row of rows) {
      const t = row.email_type || "UNKNOWN";
      if (!byType[t]) {
        byType[t] = { total: 0, sent: 0, failed: 0, delivered: 0, bounced: 0 };
      }
      byType[t].total++;
      if (row.status === "sent") byType[t].sent++;
      if (row.status === "failed") byType[t].failed++;
      if (isDelivered(row)) byType[t].delivered++;
      if (row.resend_status === "bounced") byType[t].bounced++;
    }

    return res.json({
      ok: true,
      data: {
        total,
        totalSent,
        trackedSent,
        totalFailed,
        totalDelivered,
        totalBounced,
        totalComplained,
        deliveryRate,
        sent30d,
        bounced30d,
        byType
      }
    });
  } catch (error) {
    const code = String(error?.code || "");
    if (code === "SUPABASE_CONFIG_ERROR") {
      return res.status(503).json({
        error: error.message || "Backend admin data source is not configured.",
        code
      });
    }
    return res.status(500).json({
      error: error?.message || "Failed to fetch communication metrics."
    });
  }
});

router.get("/security/summary", requireAdmin, async (_req, res) => {
  try {
    const supabase = getSupabaseAdminClient();
    const { count, error } = await supabase
      .from("communication_logs")
      .select("id", { count: "exact", head: true })
      .contains("metadata", { security_event: "honeypot_blocked" });

    if (error) {
      throw error;
    }

    return res.json({
      ok: true,
      data: {
        blockedSuspiciousRegistrations: Number(count || 0)
      }
    });
  } catch (error) {
    const code = String(error?.code || "");
    if (code === "SUPABASE_CONFIG_ERROR") {
      return res.status(503).json({
        error: error.message || "Backend admin data source is not configured.",
        code
      });
    }
    return res.status(500).json({
      error: error?.message || "Failed to fetch security summary."
    });
  }
});

export { router as adminAnalyticsRoute };
