import { Button, Group } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconLink } from "@tabler/icons-react";
import { Link } from "react-router-dom";

export function ClipShareActions({ id, showDetailsLink = true }: { id: string; showDetailsLink?: boolean }) {
  const path = `/clips/${encodeURIComponent(id)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      notifications.show({ message: "Enlace del clip copiado." });
    } catch {
      notifications.show({ message: showDetailsLink
        ? "No pudimos copiar el enlace. Abre la ficha del clip y copia la dirección del navegador."
        : "No pudimos copiar el enlace. Puedes copiar la dirección del navegador.", color: "red" });
    }
  };

  return (
    <Group gap="xs" mt={showDetailsLink ? "sm" : undefined}>
      {showDetailsLink && (
        <Button component={Link} to={path} variant="light" size="xs">
          Ver ficha
        </Button>
      )}
      <Button variant="subtle" size="xs" leftSection={<IconLink size={16} />} onClick={copyLink}>
        Copiar enlace
      </Button>
    </Group>
  );
}
