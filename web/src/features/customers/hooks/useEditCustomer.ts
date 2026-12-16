import { useCallback } from 'react';

import { useRpcMutation } from '@/shared/api/useRpcMutation';
import { formatPhone } from '@/shared/domain/phone';
import { showToast } from '@/shared/hooks/feedback';

import { updateCustomerContact } from '../api/customersRepository';
import type { Customer, CustomerContactInput } from '../domain/customer';
import { CUSTOMERS_MESSAGES } from '../messages.es';

export type EditCustomerOutcome =
  | { type: 'saved'; customer: Customer }
  | { type: 'phone_taken'; ownerName: string; ownerPhone: string }
  | { type: 'failed'; message: string }
  | { type: 'ignored' };

/**
 * Corrects a customer from a sale or an account (plan D4). Everything that shows the
 * customer refreshes: the sale, the account, the lists, the search and the feed.
 */
export function useEditCustomer() {
  const { submit, startNew, isPending } = useRpcMutation({
    rpc: (input: CustomerContactInput) => updateCustomerContact(input),
    invalidates: [
      ['sale'],
      ['sales'],
      ['receivables'],
      ['customers'],
      ['activity'],
      ['summary'],
      ['alerts'],
    ],
  });

  const save = useCallback(
    async (input: CustomerContactInput): Promise<EditCustomerOutcome> => {
      const result = await submit(input);
      if (!result.ok) {
        return result.error
          ? { type: 'failed', message: result.error.message }
          : { type: 'ignored' };
      }
      const { status, customer } = result.response;
      if (status === 'exists') {
        startNew();
        return {
          type: 'phone_taken',
          ownerName: customer.name,
          ownerPhone: formatPhone(customer.phoneE164),
        };
      }
      showToast('ok', CUSTOMERS_MESSAGES.updated(customer.name, formatPhone(customer.phoneE164)));
      return { type: 'saved', customer };
    },
    [startNew, submit],
  );

  return { save, isPending };
}
