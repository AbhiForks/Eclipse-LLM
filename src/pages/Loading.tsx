import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import EclipseLogo from '@/components/EclipseLogo'

const Loading = () => {
  const navigate = useNavigate()

  useEffect(() => {
    const timer = window.setTimeout(() => navigate('/home', { replace: true }), 650)
    return () => window.clearTimeout(timer)
  }, [navigate])

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background text-foreground">
      <div className="animate-rise">
        <EclipseLogo size={48} />
      </div>
      <div className="h-0.5 w-40 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/2 animate-pulse bg-foreground" />
      </div>
      <p className="text-sm text-muted-foreground">Loading Eclipse…</p>
    </div>
  )
}

export default Loading
