'use client';

import { useActionState } from 'react';
import { CustomerField } from '@/app/lib/definitions';
import Link from 'next/link';
import {
  CalendarDaysIcon,
  CheckIcon,
  ClockIcon,
  CurrencyDollarIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { Button, secondaryActionClass } from '@/app/ui/button';
import { createInvoice, State } from '@/app/lib/actions';

export default function Form({
  customers,
  defaultCustomerId,
  today,
  defaultDueDate,
}: {
  customers: CustomerField[];
  defaultCustomerId?: string;
  // Worked out on the server and passed in, so the server render and the
  // browser agree on the dates (no hydration mismatch near midnight).
  today: string;
  defaultDueDate: string;
}) {
  const initialState: State = { message: null, errors: {} };
  const [state, formAction] = useActionState(createInvoice, initialState);

  return (
    <form action={formAction} aria-describedby="state-error">
      <div className="rounded border border-line bg-surface p-4 md:p-6">
        {/* Customer Name */}
        <div className="mb-4">
          <label htmlFor="customer" className="mb-2 block text-sm font-semibold text-ink">
            Client
          </label>
          <div className="relative">
            <select
              id="customer"
              name="customerId"
              className="field-input peer cursor-pointer"
              defaultValue={defaultCustomerId ?? ''}
              aria-describedby="customer-error"
            >
              <option value="" disabled>
                Select a client
              </option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
            <UserCircleIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" aria-hidden="true" />
          </div>
        </div>
        <div id="customer-error" aria-live="polite" aria-atomic="true">
          {state.errors?.customerId &&
            state.errors.customerId.map((error: string) => (
              <p className="mt-2 text-sm text-danger" key={error}>
                {error}
              </p>
            ))}
        </div>

        {/* Invoice Amount */}
        <div className="mb-4">
          <label htmlFor="amount" className="mb-2 block text-sm font-semibold text-ink">
            Amount (USD)
          </label>
          <div className="relative mt-2">
            <div className="relative">
              <input
                id="amount"
                name="amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                className="field-input peer font-figures tabular-nums"
                aria-describedby="amount-error"
              />
              <CurrencyDollarIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted peer-focus:text-ink" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div id="amount-error" aria-live="polite" aria-atomic="true">
          {state.errors?.amount &&
            state.errors.amount.map((error: string) => (
              <p className="mt-2 text-sm text-danger" key={error}>
                {error}
              </p>
            ))}
        </div>

        {/* Due date */}
        <div className="mb-4">
          <label htmlFor="dueDate" className="mb-2 block text-sm font-semibold text-ink">
            Due date
          </label>
          <div className="relative">
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              required
              defaultValue={defaultDueDate}
              min={today}
              className="field-input peer font-figures tabular-nums"
              aria-describedby="due-date-error"
            />
            <CalendarDaysIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted peer-focus:text-ink" aria-hidden="true" />
          </div>
        </div>
        <div id="due-date-error" aria-live="polite" aria-atomic="true">
          {state.errors?.dueDate &&
            state.errors.dueDate.map((error: string) => (
              <p className="mt-2 text-sm text-danger" key={error}>
                {error}
              </p>
            ))}
        </div>

        {/* Invoice Status */}
        <fieldset>
          <legend className="mb-2 block text-sm font-semibold text-ink">
            Status
          </legend>
          <div className="rounded border border-line-strong bg-surface px-[14px] py-3">
            <div className="flex gap-4">
              <div className="flex items-center">
                <input
                  id="pending"
                  name="status"
                  type="radio"
                  value="pending"
                  className="field-radio"
                  aria-describedby="status-error"
                />
                <label
                  htmlFor="pending"
                  className="ml-2 flex cursor-pointer items-center gap-1.5 rounded-full bg-pending-bg px-3 py-1.5 text-xs font-semibold text-pending-fg"
                >
                  Pending <ClockIcon className="h-4 w-4" />
                </label>
              </div>
              <div className="flex items-center">
                <input
                  id="paid"
                  name="status"
                  type="radio"
                  value="paid"
                  className="field-radio"
                />
                <label
                  htmlFor="paid"
                  className="ml-2 flex cursor-pointer items-center gap-1.5 rounded-full bg-paid-bg px-3 py-1.5 text-xs font-semibold text-paid-fg"
                >
                  Paid <CheckIcon className="h-4 w-4" />
                </label>
              </div>
            </div>
          </div>
        </fieldset>
      </div>
      <div id="status-error" aria-live="polite" aria-atomic="true">
          {state.errors?.status &&
            state.errors.status.map((error: string) => (
              <p className="mt-2 text-sm text-danger" key={error}>
                {error}
              </p>
            ))}
        </div>

        <div id="state-error" aria-live="polite" aria-atomic="true">
          {state.message && (
            <p className="mt-2 text-sm text-danger">{state.message}</p>
          )}
        </div>

      <div className="mt-6 flex justify-end gap-4">
        <Link
          href="/dashboard/invoices"
          className={secondaryActionClass}
        >
          Cancel
        </Link>
        <Button type="submit">Create invoice</Button>
      </div>
    </form>
  );
}
