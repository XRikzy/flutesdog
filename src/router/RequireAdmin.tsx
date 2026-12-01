import { Button, Center, Loader, Text } from "@mantine/core";
import { Link, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LibraryPage } from "../components/LibraryPage";

export function RequireAdmin() {
  const { user, role, loading } = useAuth();

  if (loading) return <Center mih={280}><Loader aria-label="Cargando sesión" /></Center>;
  if (!user) return <Navigate to="/?cuenta=admin" replace />;
  if (role !== "admin") return (
    <LibraryPage title="Acceso restringido" actions={<Button component={Link} to="/">Volver al inicio</Button>}>
      <Text>Esta sección requiere una cuenta de administrador.</Text>
    </LibraryPage>
  );
  return <Outlet />;
}
