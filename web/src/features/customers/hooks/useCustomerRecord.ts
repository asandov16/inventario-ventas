import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/shared/api/queryKeys';

import { fetchCustomerRecord, fetchCustomersList } from '../api/customerRecordRepository';

/** Historial → Clientes: every customer with their totals, filtered on the phone. */
export function useCustomersList() {
  return useQuery({ queryKey: queryKeys.customersList(), queryFn: fetchCustomersList });
}

/** The customer record, while its sheet is open (?cliente=<id>). */
export function useCustomerRecord(customerId: string | null) {
  return useQuery({
    queryKey: queryKeys.customerRecord(customerId ?? ''),
    queryFn: () => fetchCustomerRecord(customerId ?? ''),
    enabled: customerId !== null,
  });
}
