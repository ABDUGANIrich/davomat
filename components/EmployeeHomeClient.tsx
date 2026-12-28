"use client";

import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonIcon from "@mui/icons-material/Person";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import QrScannerDialog from "@/components/QrScannerDialog";

interface EmployeeHomeClientProps {
  initialWorkDateUz: string;
  employee: {
    fullName: string;
    department: string;
    username: string;
  };
  initialStatus: "Kelgan" | "Kelmagan";
  initialCheckInTime: string | null;
  initialCheckOutTime: string | null;
}

function getCurrentGpsLocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(
        new Error(
          "Telefoningizda GPS joylashuv funksiyasi qo'llab-quvvatlanmaydi.",
        ),
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              "Joylashuvga (GPS) ruxsat berilmadi. Brauzer yoki telefon sozlamalaridan joylashuvga ruxsat bering.",
            ),
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(
            new Error(
              "GPS joylashuv aniqlanmadi. Telefoningizda joylashuv (GPS) yoqilganligini tekshiring.",
            ),
          );
        } else if (err.code === err.TIMEOUT) {
          reject(
            new Error(
              "GPS signalini olish vaqti tugadi. Derazaga yaqinroq kelib qayta urinib ko'ring.",
            ),
          );
        } else {
          reject(
            new Error(
              "GPS joylashuvni aniqlashda xatolik yuz berdi. Qayta urinib ko'ring.",
            ),
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15_000,
        maximumAge: 0,
      },
    );
  });
}

export default function EmployeeHomeClient({
  initialWorkDateUz,
  employee,
  initialStatus,
  initialCheckInTime,
  initialCheckOutTime,
}: EmployeeHomeClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState<"Kelgan" | "Kelmagan">(initialStatus);
  const [checkInTime, setCheckInTime] = useState<string | null>(
    initialCheckInTime,
  );
  const [checkOutTime, setCheckOutTime] = useState<string | null>(
    initialCheckOutTime,
  );
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanMode, setScanMode] = useState<"check-in" | "check-out">("check-in");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    severity: "success" | "error";
    title: string;
    message: string;
  } | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });

  const openScanner = (mode: "check-in" | "check-out") => {
    setFeedback(null);
    setScanMode(mode);
    setScannerOpen(true);
  };

  const refreshStatus = useCallback(async () => {
    const res = await fetch("/api/attendance/status", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setStatus(data.status);
      setCheckInTime(data.checkInTime);
      setCheckOutTime(data.checkOutTime);
    }
  }, []);

  const handleScan = useCallback(
    async (deskCode: string) => {
      setScannerOpen(false);
      setSubmitting(true);
      setFeedback(null);

      try {
        const coords = await getCurrentGpsLocation();
        const endpoint =
          scanMode === "check-in"
            ? "/api/attendance/check-in"
            : "/api/attendance/check-out";

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            desk_code: deskCode,
            lat: coords.lat,
            lng: coords.lng,
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          const msg =
            data.error || "Davomatni belgilashda xatolik yuz berdi.";
          setFeedback({
            severity: "error",
            title: "Belgilab bo'lmadi",
            message: msg,
          });
          setSnackbar({ open: true, message: msg, severity: "error" });
          await refreshStatus();
          return;
        }

        const successMsg = data.message || "Muvaffaqiyatli belgilandi.";
        setFeedback({
          severity: "success",
          title:
            scanMode === "check-in"
              ? "Kirish tasdiqlandi"
              : "Chiqish tasdiqlandi",
          message: successMsg,
        });
        setSnackbar({ open: true, message: successMsg, severity: "success" });

        if (scanMode === "check-in") {
          setStatus("Kelgan");
          if (data.checkInTime) setCheckInTime(data.checkInTime);
        } else if (data.checkOutTime) {
          setCheckOutTime(data.checkOutTime);
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Xatolik yuz berdi. Qayta urinib ko'ring.";
        setFeedback({
          severity: "error",
          title: "Xatolik",
          message: msg,
        });
        setSnackbar({ open: true, message: msg, severity: "error" });
      } finally {
        setSubmitting(false);
      }
    },
    [scanMode, refreshStatus],
  );

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "background.default",
        py: 2.5,
        px: 2,
      }}
    >
      <Container maxWidth="xs" disableGutters>
        <Stack spacing={2.5}>
          {/* Sarlavha */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="h6" color="primary.main" sx={{ fontWeight: 700 }}>
                Davomat
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Bugungi sana: {initialWorkDateUz}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              color="inherit"
              size="small"
              startIcon={<LogoutIcon />}
              onClick={handleLogout}
              sx={{ minHeight: 40, borderRadius: 3 }}
            >
              Chiqish (tizimdan)
            </Button>
          </Box>

          {/* Xodim kartasi */}
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <Avatar
                  sx={{
                    width: 56,
                    height: 56,
                    bgcolor: "primary.light",
                    color: "primary.dark",
                  }}
                >
                  <PersonIcon fontSize="large" />
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" noWrap sx={{ fontWeight: 700 }}>
                    {employee.fullName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {employee.department}
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 1.5,
                }}
              >
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  Bugungi holat:
                </Typography>
                <Chip
                  icon={
                    status === "Kelgan" ? (
                      <CheckCircleIcon />
                    ) : (
                      <CancelIcon />
                    )
                  }
                  label={status}
                  color={status === "Kelgan" ? "success" : "error"}
                  sx={{ fontWeight: 700, fontSize: "0.95rem", px: 1 }}
                />
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 1.5,
                }}
              >
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 3,
                    bgcolor: "#f8fafc",
                    textAlign: "center",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 0.5,
                      color: "text.secondary",
                    }}
                  >
                    <ScheduleIcon fontSize="small" />
                    <Typography variant="caption">Kirish vaqti</Typography>
                  </Box>
                  <Typography variant="h6" sx={{ mt: 0.5, fontWeight: 700 }}>
                    {checkInTime || "—"}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 3,
                    bgcolor: "#f8fafc",
                    textAlign: "center",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 0.5,
                      color: "text.secondary",
                    }}
                  >
                    <ScheduleIcon fontSize="small" />
                    <Typography variant="caption">Chiqish vaqti</Typography>
                  </Box>
                  <Typography variant="h6" sx={{ mt: 0.5, fontWeight: 700 }}>
                    {checkOutTime || "—"}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>

          {/* GPS / Tekshiruv jarayoni */}
          {submitting && (
            <Alert
              severity="info"
              icon={<CircularProgress size={22} />}
              sx={{ borderRadius: 3 }}
            >
              <AlertTitle sx={{ fontWeight: 700 }}>Tekshirilmoqda...</AlertTitle>
              GPS joylashuv va QR-kod tekshirilmoqda, iltimos kuting.
            </Alert>
          )}

          {/* Katta natija xabari */}
          {feedback && (
            <Alert
              severity={feedback.severity}
              variant="filled"
              sx={{
                borderRadius: 3,
                py: 1.5,
                "& .MuiAlert-message": { width: "100%" },
              }}
            >
              <AlertTitle sx={{ fontWeight: 700, fontSize: "1.05rem" }}>
                {feedback.title}
              </AlertTitle>
              <Typography variant="body1">{feedback.message}</Typography>
            </Alert>
          )}

          {/* Ikkita katta asosiy tugma */}
          <Stack spacing={2}>
            <Button
              variant="contained"
              color="success"
              size="large"
              disabled={submitting}
              startIcon={<LoginIcon sx={{ fontSize: 32 }} />}
              onClick={() => openScanner("check-in")}
              sx={{
                minHeight: 84,
                fontSize: "1.45rem",
                fontWeight: 700,
                borderRadius: 4,
                boxShadow: "0 6px 18px rgba(46, 125, 50, 0.28)",
              }}
            >
              Kirish
            </Button>

            <Button
              variant="contained"
              color="warning"
              size="large"
              disabled={submitting}
              startIcon={<LogoutIcon sx={{ fontSize: 32 }} />}
              onClick={() => openScanner("check-out")}
              sx={{
                minHeight: 84,
                fontSize: "1.45rem",
                fontWeight: 700,
                borderRadius: 4,
                boxShadow: "0 6px 18px rgba(230, 81, 0, 0.28)",
              }}
            >
              Chiqish
            </Button>
          </Stack>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ px: 1, textAlign: "center" }}
          >
            Tugmani bosib, ish stolingizdagi QR-kodni skanerlang. Telefoningizda
            GPS joylashuv yoqilgan bo&apos;lishi kerak.
          </Typography>
        </Stack>
      </Container>

      <QrScannerDialog
        open={scannerOpen}
        mode={scanMode}
        onClose={() => setScannerOpen(false)}
        onScan={handleScan}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4500}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
