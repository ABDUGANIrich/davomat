"use client";

import CloseIcon from "@mui/icons-material/Close";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { useEffect, useId, useRef, useState } from "react";

interface QrScannerDialogProps {
  open: boolean;
  mode: "check-in" | "check-out";
  onClose: () => void;
  onScan: (deskCode: string) => void;
}

export default function QrScannerDialog({
  open,
  mode,
  onClose,
  onScan,
}: QrScannerDialogProps) {
  const reactId = useId();
  const containerId = `davomat-qr-${reactId.replace(/:/g, "")}`;
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const handledRef = useRef(false);
  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      handledRef.current = false;
      setCameraError(null);
      return;
    }

    let cancelled = false;
    setStarting(true);
    setCameraError(null);
    handledRef.current = false;

    const timer = window.setTimeout(async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;

        const scanner = new Html5Qrcode(containerId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 230, height: 230 },
            aspectRatio: 1,
          },
          async (decodedText) => {
            if (handledRef.current || cancelled) return;
            handledRef.current = true;
            const trimmed = decodedText.trim();
            try {
              await scanner.stop();
              scanner.clear();
            } catch {
              // e'tiborsiz qoldiramiz
            }
            scannerRef.current = null;
            onScan(trimmed);
          },
          () => {
            // Skanerlash davom etmoqda
          },
        );
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "";
        if (
          message.toLowerCase().includes("permission") ||
          message.toLowerCase().includes("denied") ||
          message.toLowerCase().includes("notallowed")
        ) {
          setCameraError(
            "Kameradan foydalanishga ruxsat berilmadi. Brauzer yoki telefon sozlamalaridan kameraga ruxsat bering.",
          );
        } else {
          setCameraError(
            "Kamerani ochib bo'lmadi. Iltimos, boshqa ilova kameradan foydalanmayotganligini tekshirib, qayta urinib ko'ring.",
          );
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      const current = scannerRef.current;
      scannerRef.current = null;
      if (current) {
        current
          .stop()
          .then(() => current.clear())
          .catch(() => {
            // allaqachon to'xtagan
          });
      }
    };
  }, [open, containerId, onScan]);

  const titleText =
    mode === "check-in"
      ? "Kirish uchun QR-kodni skanerlang"
      : "Chiqish uchun QR-kodni skanerlang";

  const accentColor = mode === "check-in" ? "success.main" : "warning.main";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: { sx: { borderRadius: 4, overflow: "hidden" } },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          bgcolor: accentColor,
          color: "#fff",
          py: 1.5,
          px: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <QrCodeScannerIcon />
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {titleText}
          </Typography>
        </Box>
        <IconButton onClick={onClose} sx={{ color: "#fff" }} aria-label="Yopish">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2.5, textAlign: "center" }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Kamerani stolingizdagi shaxsiy QR-kodga to&apos;g&apos;rilab tuting.
        </Typography>

        {cameraError ? (
          <Alert severity="error" sx={{ textAlign: "left", mb: 1 }}>
            {cameraError}
          </Alert>
        ) : (
          <Box
            sx={{
              position: "relative",
              width: "100%",
              minHeight: 280,
              borderRadius: 3,
              overflow: "hidden",
              bgcolor: "#111827",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {starting && (
              <Box
                sx={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 1.5,
                  color: "#fff",
                  zIndex: 2,
                  bgcolor: "rgba(17,24,39,0.85)",
                }}
              >
                <CircularProgress color="inherit" size={36} />
                <Typography variant="body2">Kamera ishga tushmoqda...</Typography>
              </Box>
            )}
            <Box id={containerId} sx={{ width: "100%" }} />
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}
