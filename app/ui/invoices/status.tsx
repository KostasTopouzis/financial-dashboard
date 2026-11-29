import {
  CheckIcon,
  ClockIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/20/solid';
import clsx from 'clsx';
import { InvoiceDisplayStatus } from '@/app/lib/definitions';

const statusStyles: Record<
  InvoiceDisplayStatus,
  { label: string; className: string; Icon: typeof CheckIcon }
> = {
  pending: {
    label: 'Pending',
    className: 'bg-pending-bg text-pending-fg',
    Icon: ClockIcon,
  },
  overdue: {
    label: 'Overdue',
    className: 'bg-danger-bg text-danger',
    Icon: ExclamationTriangleIcon,
  },
  paid: {
    label: 'Paid',
    className: 'bg-paid-bg text-paid-fg',
    Icon: CheckIcon,
  },
};

export default function InvoiceStatus({
  status,
}: {
  status: InvoiceDisplayStatus;
}) {
  const { label, className, Icon } = statusStyles[status];

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
