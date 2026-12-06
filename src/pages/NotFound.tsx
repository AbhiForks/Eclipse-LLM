import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import EclipseLogo from '@/components/EclipseLogo'

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background p-4 text-center text-foreground">
    <EclipseLogo size={36} />
    <h1 className="font-display text-6xl font-semibold">404</h1>
    <p className="text-muted-foreground">That page is not in this orbit.</p>
    <Button asChild variant="outline">
      <Link to="/home">Go home</Link>
    </Button>
  </div>
)

export default NotFound
