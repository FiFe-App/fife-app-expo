import { useCallback, useEffect, useState } from "react";
import {
  Anchor,
  Avatar,
  Badge,
  Button,
  Group,
  Image,
  Modal,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";

import { AuthError, fetchReports, moderate } from "../api";
import type { ModerationAction, Report, ReportPerson, ReportStatus, ReportTargetType } from "../types";

/** Az app bejelentő ablakának indokai (components/user/ReportContentModal.tsx). */
const REASONS: Record<string, string> = {
  objectionable_content: "Sértő, bántó vagy zaklató tartalom",
  terms_violation: "Megszegte a feltételeket",
  spam: "Spam vagy átverés",
  not_trustworthy: "Nem megbízható",
  illegal_activity: "Illegális tevékenység",
};

const TARGET_LABELS: Record<ReportTargetType, string> = {
  profile: "Profil",
  message: "Üzenet",
  group_message: "Csoportüzenet",
  biznisz: "Biznisz",
  comment: "Komment",
  request: "Kérés",
};

const ACTIONS: Record<
  ModerationAction,
  { label: string; color: string; confirm: string; danger?: boolean }
> = {
  dismiss: {
    label: "Elutasítás",
    color: "gray",
    confirm: "Nincs teendő: a bejelentés elutasítva kerül a lezártak közé.",
  },
  resolve: {
    label: "Megoldva",
    color: "teal",
    confirm: "Lezárás külön művelet nélkül (pl. máshol már elintézted).",
  },
  reopen: { label: "Újranyitás", color: "blue", confirm: "A bejelentés visszakerül a nyitottak közé." },
  delete_content: {
    label: "Tartalom törlése",
    color: "red",
    danger: true,
    confirm: "A tartalom és a képei véglegesen törlődnek. A szövege a naplóban megmarad.",
  },
  remove_avatar: {
    label: "Profilkép törlése",
    color: "orange",
    danger: true,
    confirm: "A profilkép és a kis képe törlődik, a profil kép nélkül marad.",
  },
  ghost_user: {
    label: "Ghost",
    color: "violet",
    danger: true,
    confirm:
      "A felhasználó és minden tartalma eltűnik a többiek elől. Ő ebből semmit nem vesz észre, és csak a többi ghost felhasználót látja.",
  },
  unghost_user: { label: "Ghost visszavonása", color: "violet", confirm: "A felhasználó újra látható lesz mindenkinek." },
  ban_user: {
    label: "Kitiltás",
    color: "red",
    danger: true,
    confirm:
      "Nem tud többé belépni (a mostani munkamenete legkésőbb egy órán belül lejár), és addig is ghost lesz. Visszavonható.",
  },
  unban_user: {
    label: "Tiltás feloldása",
    color: "red",
    confirm: "Újra be tud lépni. A ghost állapot külön vonható vissza.",
  },
};

const STATUS_OPTIONS: { value: ReportStatus; label: string }[] = [
  { value: "open", label: "Nyitott" },
  { value: "resolved", label: "Megoldott" },
  { value: "dismissed", label: "Elutasított" },
];

const formatDate = (iso: string) => new Date(iso).toLocaleString("hu-HU");

function PersonLine({ label, person }: { label: string; person: ReportPerson | null }) {
  if (!person) {
    return (
      <Text size="sm" c="dimmed">
        {label}: törölt fiók
      </Text>
    );
  }
  return (
    <Group gap="xs" wrap="nowrap">
      <Avatar src={person.avatarUrl} radius="xl" size="sm">
        {(person.fullName ?? "?").slice(0, 1)}
      </Avatar>
      <Text size="sm">
        <Text span c="dimmed">
          {label}:{" "}
        </Text>
        <Text span fw={500}>
          {person.fullName ?? "törölt fiók"}
        </Text>
        {person.username && (
          <Text span c="dimmed">
            {" "}
            @{person.username}
          </Text>
        )}
      </Text>
      {person.ghosted && <Badge color="violet" variant="light">ghost</Badge>}
      {person.bannedUntil && <Badge color="red" variant="light">kitiltva</Badge>}
      {person.reportCount > 1 && (
        <Badge color="orange" variant="outline">
          {person.reportCount} bejelentés
        </Badge>
      )}
    </Group>
  );
}

function availableActions(report: Report): ModerationAction[] {
  const actions: ModerationAction[] = [];
  if (report.status === "open") {
    if (report.target?.exists) actions.push("delete_content");
    const person = report.reported;
    if (person && !person.deleted) {
      if (report.targetType === "profile" && person.avatarUrl) actions.push("remove_avatar");
      actions.push(person.ghosted ? "unghost_user" : "ghost_user");
      actions.push(person.bannedUntil ? "unban_user" : "ban_user");
    }
    actions.push("resolve", "dismiss");
  } else {
    const person = report.reported;
    if (person && !person.deleted) {
      if (person.ghosted) actions.push("unghost_user");
      if (person.bannedUntil) actions.push("unban_user");
    }
    actions.push("reopen");
  }
  return actions;
}

function ReportCard({ report, onAction }: { report: Report; onAction: (action: ModerationAction) => void }) {
  const target = report.target;
  return (
    <Paper withBorder radius="lg" p="md" bg="white">
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <Group gap="xs">
            <Badge>{TARGET_LABELS[report.targetType] ?? report.targetType}</Badge>
            <Text fw={600}>{REASONS[report.reason] ?? report.reason}</Text>
          </Group>
          <Text size="xs" c="dimmed">
            #{report.id} · {formatDate(report.createdAt)}
          </Text>
        </Group>

        {report.description && (
          <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
            „{report.description}”
          </Text>
        )}

        <Stack gap={4}>
          <PersonLine label="Bejelentett" person={report.reported} />
          <PersonLine label="Bejelentő" person={report.reporter} />
        </Stack>

        {target && (
          <Paper radius="md" p="sm" bg="#fff8ee">
            <Stack gap="xs">
              {!target.exists && (
                <Text size="xs" c="dimmed">
                  A tartalom már nincs meg — ez a szövege a bejelentéskor:
                </Text>
              )}
              {target.title && <Text fw={600}>{target.title}</Text>}
              <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                {(target.exists ? target.text : report.excerpt) || <Text span c="dimmed">(nincs szöveg)</Text>}
              </Text>
              {target.exists && report.excerpt && report.excerpt !== target.text && (
                <Text size="xs" c="dimmed">
                  Bejelentéskor: „{report.excerpt}”
                </Text>
              )}
              {target.gif && <Image src={target.gif} w={160} radius="sm" />}
              {target.images.length > 0 && (
                <SimpleGrid cols={{ base: 3, sm: 5 }} spacing="xs">
                  {target.images.map((url) => (
                    <Anchor key={url} href={url} target="_blank" rel="noreferrer">
                      <Image src={url} h={90} fit="cover" radius="sm" />
                    </Anchor>
                  ))}
                </SimpleGrid>
              )}
            </Stack>
          </Paper>
        )}

        {report.status !== "open" && (
          <Text size="xs" c="dimmed">
            Lezárva {report.resolvedAt ? formatDate(report.resolvedAt) : ""}
            {report.resolution ? ` · ${ACTIONS[report.resolution]?.label ?? report.resolution}` : ""}
            {report.note ? ` · „${report.note}”` : ""}
          </Text>
        )}

        <Group gap="xs">
          {availableActions(report).map((action) => (
            <Button
              key={action}
              size="xs"
              color={ACTIONS[action].color}
              variant={ACTIONS[action].danger ? "filled" : "light"}
              onClick={() => onAction(action)}
            >
              {ACTIONS[action].label}
            </Button>
          ))}
        </Group>
      </Stack>
    </Paper>
  );
}

export function ModerationPage({
  onLoggedOut,
  onOpenCount,
}: {
  onLoggedOut: () => void;
  onOpenCount?: (count: number) => void;
}) {
  const [status, setStatus] = useState<ReportStatus>("open");
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ report: Report; action: ModerationAction } | null>(null);
  const [note, setNote] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchReports(status);
      setReports(data.reports);
      onOpenCount?.(data.openCount);
    } catch (err) {
      if (err instanceof AuthError) {
        onLoggedOut();
        return;
      }
      setLoadError(err instanceof Error ? err.message : "Nem sikerült betölteni.");
    } finally {
      setLoading(false);
    }
  }, [status, onLoggedOut, onOpenCount]);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirm() {
    if (!pending) return;
    setWorking(true);
    try {
      await moderate(pending.report.id, pending.action, note);
      notifications.show({ color: "teal", message: `${ACTIONS[pending.action].label}: kész.` });
      setPending(null);
      setNote("");
      await load();
    } catch (err) {
      if (err instanceof AuthError) {
        onLoggedOut();
        return;
      }
      notifications.show({ color: "red", message: err instanceof Error ? err.message : "Nem sikerült." });
    } finally {
      setWorking(false);
    }
  }

  return (
    <Stack gap="lg" maw={900} mx="auto">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={2}>Moderálás</Title>
          <Text c="dimmed" size="sm">
            A felhasználók bejelentései. A nyitottak a legrégebbivel kezdődnek. Egy döntés lezárja az ugyanarra a
            tartalomra érkezett többi nyitott bejelentést is.
          </Text>
        </div>
        <SegmentedControl
          value={status}
          onChange={(value) => setStatus(value as ReportStatus)}
          data={STATUS_OPTIONS}
        />
      </Group>

      {loading ? (
        <Text c="dimmed">Betöltés...</Text>
      ) : loadError ? (
        <Paper withBorder radius="lg" p="md">
          <Text c="red" fw={500}>
            {loadError}
          </Text>
          <Button mt="sm" variant="light" onClick={() => void load()}>
            Újra
          </Button>
        </Paper>
      ) : reports.length === 0 ? (
        <Text c="dimmed">{status === "open" ? "Nincs nyitott bejelentés. 🎉" : "Nincs ilyen bejelentés."}</Text>
      ) : (
        reports.map((report) => (
          <ReportCard key={report.id} report={report} onAction={(action) => setPending({ report, action })} />
        ))
      )}

      <Modal
        opened={!!pending}
        onClose={() => (working ? undefined : setPending(null))}
        title={pending ? ACTIONS[pending.action].label : ""}
        centered
      >
        {pending && (
          <Stack>
            <Text size="sm">{ACTIONS[pending.action].confirm}</Text>
            {pending.report.reported?.fullName && pending.action.endsWith("_user") && (
              <Text size="sm" fw={500}>
                Felhasználó: {pending.report.reported.fullName}
              </Text>
            )}
            <Textarea
              label="Megjegyzés (nem kötelező)"
              description="Csak a naplóba kerül, a felhasználó nem látja."
              value={note}
              onChange={(e) => setNote(e.currentTarget.value)}
              autosize
              minRows={2}
            />
            <Group justify="flex-end">
              <Button variant="subtle" onClick={() => setPending(null)} disabled={working}>
                Mégse
              </Button>
              <Button color={ACTIONS[pending.action].color} loading={working} onClick={() => void confirm()}>
                {ACTIONS[pending.action].label}
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
