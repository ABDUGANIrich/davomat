"use client";

import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { formatPhoneUz } from "@/lib/phone";
import type { EmployeeRow } from "@/lib/types";

interface QrCardDialogProps {
  open: boolean;
  employee: EmployeeRow | null;
  pin?: string | null;
  title?: string;
  onClose: () => void;
}

export default function QrCardDialog({
  open,
  employee,
  pin,
  title = "Xodim QR-kodi",
  onClose,
}: QrCardDialogProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (!open || !employee) {
      setQrDataUrl("");
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(employee.desk_code, {
      width: 520,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error("QR generation failed:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [open, employee]);

  const handleDownloadPng = async () => {
    if (!employee) return;

    const canvas = document.createElement("canvas");
    canvas.width = 700;
    canvas.height = pin ? 960 : 880;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fon
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Yuqori sarlavha chizig'i
    ctx.fillStyle = "#1565c0";
    ctx.fillRect(0, 0, canvas.width, 96);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DAVOMAT", canvas.width / 2, 62);

    // Xodim ismi va bo'limi
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 32px Arial, sans-serif";
    ctx.fillText(employee.full_name, canvas.width / 2, 160);

    ctx.fillStyle = "#475569";
    ctx.font = "24px Arial, sans-serif";
    ctx.fillText(employee.department, canvas.width / 2, 200);

    // QR-kod tasviri
    const qrUrl =
      qrDataUrl ||
      (await QRCode.toDataURL(employee.desk_code, {
        width: 480,
        margin: 2,
        errorCorrectionLevel: "H",
      }));

    const img = new Image();
    img.src = qrUrl;
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
    });
    ctx.drawImage(img, (canvas.width - 440) / 2, 240, 440, 440);

    // Login ma'lumotlari
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 24px Arial, sans-serif";
    ctx.fillText(`Login: ${employee.username}`, canvas.width / 2, 740);

    if (pin) {
      ctx.fillStyle = "#1565c0";
      ctx.font = "bold 28px Arial, sans-serif";
      ctx.fillText(`PIN-kod: ${pin}`, canvas.width / 2, 790);
    }

    ctx.fillStyle = "#64748b";
    ctx.font = "19px Arial, sans-serif";
    ctx.fillText(
      "Ushbu QR-kodni ish stolingizga joylashtiring",
      canvas.width / 2,
      pin ? 860 : 810,
    );

    const safeName = employee.username.replace(/[^a-z0-9._-]/gi, "_");
    const link = document.createElement("a");
    link.download = `qr-${safeName}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { sx: { borderRadius: 4 } } }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pb: 1,
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        <IconButton onClick={onClose} aria-label="Yopish">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ textAlign: "center", pt: 1 }}>
        {pin && (
          <Alert severity="warning" sx={{ mb: 2, textAlign: "left" }}>
            Diqqat! PIN-kod xavfsizlik uchun faqat hozir bir marta ko&apos;rsatilmoqda.
            Uni yozib oling yoki xodimga topshiring.
          </Alert>
        )}

        {employee && (
          <Box
            id="qr-print-area"
            sx={{
              border: "2px solid #e2e8f0",
              borderRadius: 3,
              p: 2.5,
              bgcolor: "#ffffff",
            }}
          >
            <Typography
              variant="overline"
              sx={{
                color: "primary.main",
                fontWeight: 700,
                letterSpacing: 1.5,
              }}
            >
              DAVOMAT — STOL QR-KODI
            </Typography>
            <Typography variant="h6" sx={{ mt: 0.5, fontWeight: 700 }}>
              {employee.full_name}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {employee.department}
            </Typography>

            {qrDataUrl && (
              <Box
                component="img"
                src={qrDataUrl}
                alt={`${employee.full_name} QR-kodi`}
                sx={{
                  width: 220,
                  height: 220,
                  mx: "auto",
                  display: "block",
                  borderRadius: 2,
                }}
              />
            )}

            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: "grid", gap: 0.5 }}>
              <Typography variant="body1">
                <strong>Foydalanuvchi nomi:</strong> {employee.username}
              </Typography>
              {employee.phone && (
                <Typography variant="body1">
                  <strong>Telefon raqam:</strong> {formatPhoneUz(employee.phone)}
                </Typography>
              )}
              {pin && (
                <Typography variant="h6" color="primary.main" sx={{ fontWeight: 700 }}>
                  PIN-kod: {pin}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Ushbu QR-kodni faqat o&apos;z ish stolingizga yopishtiring.
              </Typography>
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1, flexWrap: "wrap" }}>
        <Button
          variant="outlined"
          startIcon={<PrintIcon />}
          onClick={handlePrint}
          fullWidth
        >
          Chop etish
        </Button>
        <Button
          variant="contained"
          startIcon={<DownloadIcon />}
          onClick={handleDownloadPng}
          fullWidth
        >
          QR-kodni yuklab olish (PNG)
        </Button>
      </DialogActions>
    </Dialog>
  );
}
