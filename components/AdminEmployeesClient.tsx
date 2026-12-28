"use client";

import LocationOnIcon from "@mui/icons-material/LocationOn";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Snackbar,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import QrCardDialog from "@/components/QrCardDialog";
import { formatPhoneUz } from "@/lib/phone";
import type { EmployeeRow, OfficeLocationRow } from "@/lib/types";

export default function AdminEmployeesClient() {
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDept, setNewDept] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [creating, setCreating] = useState(false);

  const [qrState, setQrState] = useState<{
    open: boolean;
    employee: EmployeeRow | null;
    pin: string | null;
    title: string;
  }>({ open: false, employee: null, pin: null, title: "Xodim QR-kodi" });

  const [officeOpen, setOfficeOpen] = useState(false);
  const [officeName, setOfficeName] = useState("Asosiy bino");
  const [officeLat, setOfficeLat] = useState("");
  const [officeLng, setOfficeLng] = useState("");
  const [officeRadius, setOfficeRadius] = useState("100");
  const [savingOffice, setSavingOffice] = useState(false);

  const [toast, setToast] = useState<{
    open: boolean;
    msg: string;
    severity: "success" | "error";
  }>({ open: false, msg: "", severity: "success" });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, offRes] = await Promise.all([
        fetch("/api/admin/employees", { cache: "no-store" }),
        fetch("/api/admin/office", { cache: "no-store" }),
      ]);
      const empData = await empRes.json();
      if (empRes.ok) {
        setEmployees(empData.employees || []);
      }
      const offData = await offRes.json();
      if (offRes.ok && offData.office) {
        const o = offData.office as OfficeLocationRow;
        setOfficeName(o.name);
        setOfficeLat(String(o.latitude));
        setOfficeLng(String(o.longitude));
        setOfficeRadius(String(o.radius_meters));
      }
    } catch {
      setToast({
        open: true,
        msg: "Ma'lumotlarni yuklashda xatolik yuz berdi.",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDept.trim() || !newPhone.trim()) {
      setToast({
        open: true,
        msg: "Ism-familiya, bo'lim va telefon raqamni kiriting.",
        severity: "error",
      });
      return;
    }

    if (newPassword.trim() && newPassword.trim().length < 4) {
      setToast({
        open: true,
        msg: "Qo'lda kiritilgan parol kamida 4 ta belgidan iborat bo'lishi kerak.",
        severity: "error",
      });
      return;
    }

    setCreating(true);
    try {
      const r = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: newName.trim(),
          department: newDept.trim(),
          phone: newPhone.trim(),
          password: newPassword.trim() || undefined,
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setToast({ open: true, msg: d.error || "Xatolik.", severity: "error" });
        return;
      }

      setCreateOpen(false);
      setNewName("");
      setNewDept("");
      setNewPhone("");
      setNewPassword("");
      await loadAll();
      setQrState({
        open: true,
        employee: d.employee,
        pin: d.pin,
        title: "Yangi xodim ma'lumotlari",
      });
    } catch {
      setToast({
        open: true,
        msg: "Xodim qo'shishda tarmoq xatosi.",
        severity: "error",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleResetPin = async (emp: EmployeeRow) => {
    try {
      const r = await fetch(`/api/admin/employees/${emp.id}/reset-pin`, {
        method: "POST",
      });
      const d = await r.json();
      if (!r.ok) {
        setToast({ open: true, msg: d.error || "Xatolik.", severity: "error" });
        return;
      }
      setQrState({
        open: true,
        employee: d.employee,
        pin: d.pin,
        title: "Yangi PIN-kod yaratildi",
      });
    } catch {
      setToast({
        open: true,
        msg: "PIN-kodni tiklashda xatolik.",
        severity: "error",
      });
    }
  };

  const handleToggleActive = async (emp: EmployeeRow) => {
    try {
      const r = await fetch(`/api/admin/employees/${emp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !emp.is_active }),
      });
      const d = await r.json();
      if (!r.ok) {
        setToast({ open: true, msg: d.error || "Xatolik.", severity: "error" });
        return;
      }
      setEmployees((prev) =>
        prev.map((item) => (item.id === emp.id ? d.employee : item)),
      );
      setToast({
        open: true,
        msg: d.employee.is_active
          ? `${emp.full_name} faollashtirildi.`
          : `${emp.full_name} nofaol qilindi.`,
        severity: "success",
      });
    } catch {
      setToast({
        open: true,
        msg: "Holatni o'zgartirishda xatolik.",
        severity: "error",
      });
    }
  };

  const handleSaveOffice = async (e: FormEvent) => {
    e.preventDefault();
    const lat = Number(officeLat);
    const lng = Number(officeLng);
    const rad = Number(officeRadius);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isInteger(rad)) {
      setToast({
        open: true,
        msg: "Koordinatalar va radiusni to'g'ri raqamda kiriting.",
        severity: "error",
      });
      return;
    }

    setSavingOffice(true);
    try {
      const r = await fetch("/api/admin/office", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: officeName.trim(),
          latitude: lat,
          longitude: lng,
          radius_meters: rad,
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setToast({ open: true, msg: d.error || "Xatolik.", severity: "error" });
        return;
      }
      setOfficeOpen(false);
      setToast({
        open: true,
        msg: d.message || "Ofis joylashuvi saqlandi.",
        severity: "success",
      });
    } catch {
      setToast({
        open: true,
        msg: "Saqlashda tarmoq xatosi.",
        severity: "error",
      });
    } finally {
      setSavingOffice(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Xodimlar boshqaruvi
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Jami: {employees.length} nafar xodim
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            startIcon={<LocationOnIcon />}
            onClick={() => setOfficeOpen(true)}
          >
            Ofis joylashuvi
          </Button>
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={() => setCreateOpen(true)}
          >
            Yangi xodim qo&apos;shish
          </Button>
        </Stack>
      </Box>

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Table sx={{ minWidth: 920 }}>
          <TableHead>
            <TableRow>
              <TableCell>F.I.Sh.</TableCell>
              <TableCell>Bo&apos;lim</TableCell>
              <TableCell>Telefon raqam</TableCell>
              <TableCell>Login</TableCell>
              <TableCell align="center">Faol</TableCell>
              <TableCell align="right">Amallar</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : employees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    Hozircha xodimlar qo&apos;shilmagan.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              employees.map((emp) => (
                <TableRow key={emp.id} hover>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }}>{emp.full_name}</Typography>
                  </TableCell>
                  <TableCell>{emp.department}</TableCell>
                  <TableCell>{formatPhoneUz(emp.phone)}</TableCell>
                  <TableCell>
                    <Chip label={emp.username} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell align="center">
                    <Switch
                      checked={emp.is_active}
                      onChange={() => void handleToggleActive(emp)}
                      color="success"
                      slotProps={{
                        input: { "aria-label": `${emp.full_name} faolligi` },
                      }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ justifyContent: "flex-end", flexWrap: "nowrap" }}
                    >
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<QrCode2Icon />}
                        onClick={() =>
                          setQrState({
                            open: true,
                            employee: emp,
                            pin: null,
                            title: "QR-kodni ko'rish / yuklab olish",
                          })
                        }
                      >
                        QR-kod
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        startIcon={<RestartAltIcon />}
                        onClick={() => void handleResetPin(emp)}
                      >
                        Parolni tiklash
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Yangi xodim qo'shish */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <Box component="form" onSubmit={handleCreate}>
          <DialogTitle sx={{ fontWeight: 700 }}>Yangi xodim qo&apos;shish</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="F.I.Sh."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="masalan: Ali Valiyev"
                required
                fullWidth
              />
              <TextField
                label="Bo'lim"
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                placeholder="masalan: Yo'l loyihalash bo'limi"
                required
                fullWidth
              />
              <TextField
                label="Telefon raqam"
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                required
                fullWidth
              />
              <TextField
                label="Parol / PIN-kod (ixtiyoriy)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Bo'sh qoldirilsa avtomatik 6 xonali PIN yaratiladi"
                helperText="Qo'lda kiritish uchun kamida 4 ta belgi yozing."
                fullWidth
              />
              <Alert severity="info">
                Login va stol QR-kodi avtomatik yaratiladi. Parol bo&apos;sh
                qoldirilsa, 6 xonali PIN avtomatik beriladi.
              </Alert>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setCreateOpen(false)} disabled={creating}>
              Bekor qilish
            </Button>
            <Button type="submit" variant="contained" disabled={creating}>
              {creating ? <CircularProgress size={22} color="inherit" /> : "Saqlash"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Ofis joylashuvi sozlamalari */}
      <Dialog
        open={officeOpen}
        onClose={() => setOfficeOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <Box component="form" onSubmit={handleSaveOffice}>
          <DialogTitle sx={{ fontWeight: 700 }}>
            Ofis joylashuvi sozlamalari
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Bino nomi"
                value={officeName}
                onChange={(e) => setOfficeName(e.target.value)}
                required
                fullWidth
              />
              <TextField
                label="Kenglik (latitude)"
                value={officeLat}
                onChange={(e) => setOfficeLat(e.target.value)}
                placeholder="41.2995"
                required
                fullWidth
              />
              <TextField
                label="Uzunlik (longitude)"
                value={officeLng}
                onChange={(e) => setOfficeLng(e.target.value)}
                placeholder="69.2401"
                required
                fullWidth
              />
              <TextField
                label="Ruxsat etilgan radius (metr)"
                type="number"
                value={officeRadius}
                onChange={(e) => setOfficeRadius(e.target.value)}
                required
                fullWidth
                slotProps={{ htmlInput: { min: 10, max: 5000 } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setOfficeOpen(false)} disabled={savingOffice}>
              Bekor qilish
            </Button>
            <Button type="submit" variant="contained" disabled={savingOffice}>
              {savingOffice ? (
                <CircularProgress size={22} color="inherit" />
              ) : (
                "Saqlash"
              )}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <QrCardDialog
        open={qrState.open}
        employee={qrState.employee}
        pin={qrState.pin}
        title={qrState.title}
        onClose={() =>
          setQrState((prev) => ({ ...prev, open: false, pin: null }))
        }
      />

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((p) => ({ ...p, open: false }))}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast((p) => ({ ...p, open: false }))}
        >
          {toast.msg}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
