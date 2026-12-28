import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl =
  process.env.CAPACITOR_SERVER_URL || "https://YOUR_DEPLOYED_DOMAIN";

const config: CapacitorConfig = {
  appId: "uz.davomat.app",
  appName: "Davomat",
  webDir: "public",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    androidScheme: "https",
    allowNavigation: [
      serverUrl.replace(/^https?:\/\//, "").split("/")[0],
    ].filter(Boolean),
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
