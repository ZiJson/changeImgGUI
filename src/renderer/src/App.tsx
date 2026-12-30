import { Route, Routes } from 'react-router'
import Layout from './components/Layout'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './lib/query-client'
import { route } from './route'
import { useQuery } from '@tanstack/react-query'
import { windowOpacityQueryOptions } from './lib/queries'
import { applyWindowOpacity } from './hooks/useSetting'
import { useMcpGuiSync } from './hooks/useMcpGuiSync'
import { useEffect } from 'react'
const DEFAULT_WINDOW_OPACITY = 0.78

function WindowOpacity() {
  const { data } = useQuery(windowOpacityQueryOptions)

  useEffect(() => {
    applyWindowOpacity(data ?? DEFAULT_WINDOW_OPACITY)
  }, [data])

  return null
}

function McpGuiSync() {
  useMcpGuiSync()
  return null
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WindowOpacity />
      <McpGuiSync />
      <div id="app" className="app-window h-screen w-screen scrollbar-none overflow-hidden">
        <Layout>
          <Routes>
            {route.map((item) => (
              <Route key={item.title} path={item.url} element={item.element} />
            ))}
          </Routes>
        </Layout>
      </div>
    </QueryClientProvider>
  )
}

export default App
