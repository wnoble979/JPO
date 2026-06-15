import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'
import 'leaflet/dist/leaflet.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          success: {
            style: {
              background: '#15803D',
              color: '#FCD34D',
            },
            iconTheme: { primary: '#FCD34D', secondary: '#15803D' },
          },
          error: {
            style: {
              background: '#B91C1C',
              color: '#FEF2F2',
            },
          },
          style: {
            background: '#44403C',
            color: '#F5F5F4',
            fontFamily: 'Inter, sans-serif',
          },
        }}
      />
    </QueryClientProvider>
  </React.StrictMode>
)
