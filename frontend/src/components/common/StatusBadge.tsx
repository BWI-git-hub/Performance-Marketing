interface StatusBadgeProps {
  status: string;
}

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: 'Aktiv', className: 'badge badge-green' },
  ENABLED: { label: 'Aktiv', className: 'badge badge-green' },
  PAUSED: { label: 'Pausiert', className: 'badge badge-yellow' },
  REMOVED: { label: 'Entfernt', className: 'badge badge-red' },
  ARCHIVED: { label: 'Archiviert', className: 'badge badge-gray' },
  DELETED: { label: 'Gelöscht', className: 'badge badge-red' },
  ENDED: { label: 'Beendet', className: 'badge badge-gray' },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_MAP[status.toUpperCase()] || { label: status, className: 'badge badge-gray' };
  return <span className={config.className}>{config.label}</span>;
}
