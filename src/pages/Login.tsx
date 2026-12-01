import { useEffect, useRef, useState } from "react";
import { Alert, Avatar, Button, Modal, Stack, Text } from "@mantine/core";
import { IconBrandGoogle, IconLogout, IconUser } from "@tabler/icons-react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import classes from "./Login.module.css";

interface LoginProps {
  opened: boolean;
  fromDashboard: boolean;
  onClose: () => void;
  description?: string;
  onSignedIn: () => void;
  onExited: () => void;
}

export function Login({ opened, fromDashboard, description, onClose, onSignedIn, onExited }: LoginProps) {
  const { user, loading, signInWithGoogle, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [startedLogin, setStartedLogin] = useState(false);
  const attempt = useRef(0);

  const close = () => {
    attempt.current++;
    setStartedLogin(false);
    setBusy(false);
    setError("");
    onClose();
  };

  useEffect(() => {
    if (opened && !fromDashboard && startedLogin && user && !loading) {
      setStartedLogin(false);
      onSignedIn();
    }
  }, [opened, fromDashboard, startedLogin, user, loading, onSignedIn]);

  useEffect(() => {
    if (!opened) {
      attempt.current++;
      setStartedLogin(false);
      setBusy(false);
      setError("");
    }
  }, [opened]);

  const handleAccount = async () => {
    const current = ++attempt.current;
    setBusy(true);
    setError("");
    setStartedLogin(!user);
    try {
      if (user) await logout();
      else await signInWithGoogle();
    } catch {
      if (current === attempt.current) {
        setStartedLogin(false);
        setError(user ? "No pudimos cerrar la sesión. Intenta de nuevo." : "No pudimos iniciar sesión con Google. Intenta de nuevo.");
      }
    } finally {
      if (current === attempt.current) setBusy(false);
    }
  };

  if (opened && fromDashboard && user && !loading) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <Modal opened={opened} onClose={close} centered size={420} radius={16}
      title={user ? "Mi cuenta" : "Iniciar sesión"}
      closeButtonProps={{ "aria-label": user ? "Cerrar cuenta" : "Cerrar inicio de sesión" }}
      transitionProps={{ onExited }}
      overlayProps={{ backgroundOpacity: 0.72 }}
      styles={{ header: { backgroundColor: "transparent", borderBottom: 0 } }}
      classNames={{ content: classes.dialog, header: classes.header, title: classes.title, body: classes.body, close: classes.close }}>
      <Stack gap="lg">
        <div className={classes.intro}>
          <Avatar className={classes.avatar} src={user?.photoURL} alt="" size={52} radius={16} aria-hidden="true">
            <IconUser size={24} stroke={1.65} />
          </Avatar>
          <Text size="sm">
            {user ? user.displayName || user.email || "Cuenta de Google" : description || "Inicia sesión con Google para compartir clips y capturas."}
          </Text>
        </div>
        {error && <Alert role="alert" color="red">{error}</Alert>}
        <Button loading={busy || loading} onClick={handleAccount} className={classes.action}
          leftSection={user ? <IconLogout size={18} /> : <IconBrandGoogle size={18} />}>
          {user ? "Cerrar sesión" : "Iniciar sesión con Google"}
        </Button>
      </Stack>
    </Modal>
  );
}
