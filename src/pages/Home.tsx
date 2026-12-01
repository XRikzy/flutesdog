import { useEffect, useRef, useState } from "react";
import { AppShell } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { NavBar } from "../components/Navegation/NavBar";
import { Header } from "../components/Header/Header";
import { PageTransition } from "../components/PageTransition";
import { Login } from "./Login";

type AccountAction = { description: string; resume: () => void };
export type AccountOutlet = { openAccount: (action: AccountAction) => void };

export const Home = () => {
  const [opened, { open, close }] = useDisclosure();
  const menuButton = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const [account, setAccount] = useState<{ locationKey: string; action?: AccountAction }>();
  const resumed = useRef<typeof account>();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const accountIntent = params.get("cuenta");
  const currentAccount = account?.locationKey === location.key ? account : undefined;
  const openAccount = (action?: AccountAction) => {
    resumed.current = undefined;
    setAccount({ locationKey: location.key, action });
  };
  const closeMenu = () => {
    if (!opened) return;
    close();
    menuButton.current?.focus();
  };

  useEffect(() => {
    if (opened) sidebar.current?.querySelector<HTMLAnchorElement>("nav a")?.focus();
  }, [opened]);

  useEffect(() => {
    close();
  }, [location.pathname, close]);

  useEffect(() => {
    resumed.current = undefined;
    setAccount((active) => active?.locationKey === location.key ? active : undefined);
  }, [location.key]);

  const dismissAccount = () => {
    setAccount(undefined);
    if (!accountIntent) return;
    params.delete("cuenta");
    const search = params.toString();
    navigate({ pathname: location.pathname, search: search ? `?${search}` : "", hash: location.hash }, { replace: true });
  };

  return (
    <AppShell
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.target instanceof Node &&
          (sidebar.current?.contains(event.target) || menuButton.current === event.target)) closeMenu();
      }}
      header={{ height: 64 }}
      navbar={{
        width: { base: 224, md: 168, xl: 184 },
        breakpoint: "md",
        collapsed: { mobile: !opened },
      }}
      padding={0}
      withBorder={false}
    >
      <a className="skipToContent" href="#contenido-principal">Saltar al contenido</a>
      <AppShell.Header component="div">
        <Header toggle={opened ? closeMenu : open} opened={opened} menuButton={menuButton} />
      </AppShell.Header>

      <AppShell.Navbar component="div" ref={sidebar} id="library-sidebar" className="libraryPanel"
        data-menu-open={opened} py="sm" px="sm">
        <NavBar close={closeMenu} openAccount={openAccount} />
      </AppShell.Navbar>

      <AppShell.Main id="contenido-principal" tabIndex={-1}>
        <PageTransition>
          <Outlet context={{ openAccount }} />
        </PageTransition>
      </AppShell.Main>
      <Login opened={Boolean(currentAccount) || accountIntent === "1" || accountIntent === "admin"}
        description={currentAccount?.action?.description}
        fromDashboard={accountIntent === "admin"} onClose={dismissAccount}
        onSignedIn={() => {
          resumed.current = currentAccount;
          dismissAccount();
        }}
        onExited={() => {
          const completed = resumed.current;
          resumed.current = undefined;
          if (completed?.locationKey === location.key) completed.action?.resume();
        }} />
    </AppShell>
  );
};
