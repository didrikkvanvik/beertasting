import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { CenteredMessage, Layout } from './components/Layout'
import { isSupabaseConfigured } from './lib/supabase'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 2000, retry: 3, refetchOnWindowFocus: true },
  },
})

const root = document.getElementById('root')
if (!root) throw new Error('Fant ikke #root')

createRoot(root).render(
  <StrictMode>
    {isSupabaseConfigured ? (
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    ) : (
      <Layout>
        <CenteredMessage title="Mangler Supabase-oppsett">
          Legg inn <code className="text-gold-300">VITE_SUPABASE_URL</code> og{' '}
          <code className="text-gold-300">VITE_SUPABASE_PUBLISHABLE_KEY</code> i <code>.env</code> (lokalt) eller i Vercel, og
          bygg på nytt. Se README.
        </CenteredMessage>
      </Layout>
    )}
  </StrictMode>
)
