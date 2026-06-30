import express from "express"; import { createX402 } from "./x402.js"; import { fetchShipping } from "./scraper.js"; import cron from "node-cron"; import { readFileSync, writeFileSync, existsSync } from "fs"; import { resolve, dirname } from "path"; import { fileURLToPath } from "url";
const D = resolve(dirname(fileURLToPath(import.meta.url)), "data.json");
const PORT = process.env.PORT || 3000; const WALLET = process.env.WALLET_ADDRESS; if (!WALLET) process.exit(1);
const x402 = createX402({ walletAddress: WALLET, price: 0.01, network: "eip155:8453" }); const paywall = x402.middleware();
function gc() { try { return JSON.parse(readFileSync(D,"utf-8")); } catch { return null; } }
function sc(d) { writeFileSync(D, JSON.stringify(d)); }
async function r() { sc(await fetchShipping()); }
cron.schedule("0 0 * * 1", r); setTimeout(r, 3000);
const app = express();
app.get("/", (_,s) => s.json({ service:"China Shipping & Port Status API", endpoints:{ free:["GET /","GET /api/health","GET /api/preview"], paid:["GET /api/shipping/all — $0.01"] }, payment:{ protocol:"x402", network:"eip155:8453", payTo:WALLET } }));
app.get("/.well-known/x402.json", (_,s) => s.json({ name:"China Shipping & Port Status", payment:{ protocol:"x402", network:"eip155:8453", payTo:WALLET } }));
app.get("/api/health", (_,s) => { const c = gc(); s.json({ status:"ok",cached:!!c,updatedAt:c?.updatedAt }); });
app.get("/api/preview", (_,s) => { const c = gc(); if(!c) return s.status(503).json({error:"no data"}); s.json({ updatedAt:c.updatedAt, scfi:c.scfi?.composite, congestedPorts:c.majorPorts?.filter(p=>p.congestion!=="Low").map(p=>p.name), hint:"Full port data $0.01 USDC" }); });
app.get("/api/shipping/all", paywall, (_,s) => { const c = gc(); if(!c) return s.status(503).json({error:"no data"}); s.json(c); });
app.listen(PORT,"0.0.0.0",()=>console.log("Shipping API on "+PORT));