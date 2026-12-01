import { Avatar } from "@mantine/core";
import { NavLink } from "react-router-dom";
import { IconHome, IconVideo, IconPhoto, IconFolders, IconSettings, IconUser } from "@tabler/icons-react";
import { useAuth } from "../../context/AuthContext";
import "./navbar.css";

const navItems = [
  { to: "/", label: "Inicio", icon: IconHome, end: true },
  { to: "/clips", label: "Clips", icon: IconVideo },
  { to: "/screenshots", label: "Capturas", icon: IconPhoto },
  { to: "/colecciones", label: "Colecciones", icon: IconFolders },
];
const dashboardItem = { to: "/dashboard", label: "Dashboard", icon: IconSettings, end: true };

export const NavBar = ({ close, openAccount }: { close?: () => void; openAccount: () => void }) => {
  const { user, role, loading } = useAuth();
  const isAdmin = !loading && Boolean(user) && role === "admin";
  const name = user?.displayName || user?.email || "Mi cuenta";

  return (
    <div className="librarySidebar">
      <nav className="libraryNav" aria-label="Navegación principal">
        {(isAdmin ? [...navItems, dashboardItem] : navItems).map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={close}
            className={({ isActive }) => isActive ? "libraryLink libraryLinkActive" : "libraryLink"}>
            <Icon size={18} stroke={1.5} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="libraryAccount">
        <button type="button" className="libraryAccountLink" aria-haspopup="dialog" onClick={() => {
          close?.();
          openAccount();
        }}>
          <Avatar src={user?.photoURL} alt="" size={28} radius="xl" aria-hidden="true">
            <IconUser size={18} stroke={1.5} />
          </Avatar>
          <span className="libraryAccountText">
            <span title={user ? name : undefined}>{user ? name : loading ? "Cuenta" : "Iniciar sesión"}</span>
            {user && <small>Cuenta de Google</small>}
          </span>
        </button>
      </div>
    </div>
  );
};
