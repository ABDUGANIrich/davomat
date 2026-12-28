import fs from "node:fs";
import path from "node:path";
import type { CapacitorConfig } from "@capacitor/cli";

function readEnvValue(key: string): string | undefined {
  if (process.env[key]) return process.env[key];
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return undefined;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    if (line.slice(0, eqIndex).trim() === key) {
      let value = line.slice(eqIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      return value;
    }
  }
  return undefined;
}

const rawServerUrl =
  readEnvValue("CAPACITOR_SERVER_URL") || "https://davomat-flax.vercel.app";
const serverUrl = rawServerUrl.replace(/\/+$/, "");
const serverHost = serverUrl.replace(/^https?:\/\//, "").split("/")[0];

const config: CapacitorConfig = {
  appId: "uz.davomat.app",
  appName: "Davomat",
  webDir: "public",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    androidScheme: "https",
    allowNavigation: serverHost ? [serverHost] : [],
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
