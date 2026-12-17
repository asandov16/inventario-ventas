import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { reportError } from './monitoring';

/** Read cache rules from the roadmap (F3, data pattern). Writes never retry by themselves. */
export const queryClient = new QueryClient({
  // Reads and writes that fail unexpectedly are reported; expected ones are filtered out.
  queryCache: new QueryCache({ onError: reportError }),
  mutationCache: new MutationCache({ onError: reportError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: 2,
    },
    mutations: {
      retry: false,
    },
  },
});
