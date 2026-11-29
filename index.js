import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import pg from "pg";

const { Pool } = pg;

const PORT = Number(process.env.PORT) || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const DEFAULT_STATUS = {
  id: 1,
  title: "Updating to Festinger 2.0",
  try_items: [
    "Checking back at a later time",
    "Verifying your access privileges"
  ],
  contact_label: "Contacting the system administrator",
  contact_email: "admin@example.com",
  error_code: "ERR_WEBSITE_UNDER_CONSTRUCTION",
  is_maintenance: true,
  updated_at: new Date().toISOString()
};

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;

async function getSiteStatus() {
  if (!pool) return DEFAULT_STATUS;
  try {
    const { rows } = await pool.query(
      "SELECT id, title, try_items, contact_label, contact_email, error_code, is_maintenance, updated_at FROM site_status WHERE id = 1"
    );
    return rows[0] || DEFAULT_STATUS;
  } catch (err) {
    console.warn("[db] Falling back to default status:", err.message);
    return DEFAULT_STATUS;
  }
}

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ["GET", "POST", "PATCH"]
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/status", async (_req, res) => {
  const status = await getSiteStatus();
  res.json(status);
});

app.patch("/api/status", async (req, res) => {
  const { title, try_items, contact_label, contact_email, error_code, is_maintenance } = req.body ?? {};

  if (!pool) {
    return res.status(503).json({ error: "DATABASE_URL is not configured." });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE site_status
       SET title = COALESCE($1, title),
           try_items = COALESCE($2, try_items),
           contact_label = COALESCE($3, contact_label),
           contact_email = COALESCE($4, contact_email),
           error_code = COALESCE($5, error_code),
           is_maintenance = COALESCE($6, is_maintenance),
           updated_at = NOW()
       WHERE id = 1
       RETURNING id, title, try_items, contact_label, contact_email, error_code, is_maintenance, updated_at`,
      [
        title ?? null,
        try_items ? JSON.stringify(try_items) : null,
        contact_label ?? null,
        contact_email ?? null,
        error_code ?? null,
        typeof is_maintenance === "boolean" ? is_maintenance : null
      ]
    );

    const updated = rows[0] || DEFAULT_STATUS;
    io.emit("status:update", updated);
    return res.json(updated);
  } catch (err) {
    console.error("[db] Failed to update site_status:", err);
    return res.status(500).json({ error: "Failed to update site status." });
  }
});

io.on("connection", async (socket) => {
  const status = await getSiteStatus();
  socket.emit("status:update", status);
});

server.listen(PORT, () => {
  console.log(`Festinger server listening on http://localhost:${PORT}`);
});
