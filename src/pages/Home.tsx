import { ArrowRight, Layers, LibraryBig, Lock, Newspaper, Sparkles, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'

const FEATURES = [
  { icon: Layers, title: 'One gateway, every source', body: 'Gemini, Hacker News, NewsAPI and arXiv behind a single Rust API.' },
  { icon: Zap, title: 'Streaming that is real', body: 'Token-by-token replies from the gateway, with an instant stop button.' },
  { icon: LibraryBig, title: 'A library that persists', body: 'Chats are saved server-side. Search, rename and delete without losing them.' },
  { icon: Newspaper, title: 'Discover daily', body: 'A live front page plus an AI compass for your daily orientation.' },
  { icon: Lock, title: 'Keys stay on the server', body: 'No API keys in the browser bundle — the Rust gateway owns them.' },
  { icon: Sparkles, title: 'Fast by design', body: 'CSS-only motion, cached feeds, and an AMOLED-native interface.' },
]

const STATS = [
  { value: '1', label: 'Rust binary' },
  { value: '4', label: 'Live sources' },
  { value: '0', label: 'Keys in bundle' },
  { value: '24/7', label: 'Demo mode' },
]

const Home = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <section className="relative overflow-hidden pt-28 sm:pt-36">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,hsl(var(--foreground)/0.08),transparent_70%)]" />
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 pb-16 text-center sm:gap-8 sm:px-6 sm:pb-24">
          <span className="animate-rise inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5" /> Chat, news and research in one place
          </span>
          <h1
            className="animate-rise text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl"
            style={{ animationDelay: '60ms' }}
          >
            One beautiful home for your AI work
          </h1>
          <p
            className="animate-rise max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg"
            style={{ animationDelay: '120ms' }}
          >
            Eclipse puts Gemini chat, a live news feed, and an arXiv research library behind one
            fast, private interface — with a Rust gateway keeping your keys out of the browser.
          </p>
          <div className="animate-rise flex w-full flex-col gap-3 sm:w-auto sm:flex-row" style={{ animationDelay: '180ms' }}>
            <Button size="lg" onClick={() => navigate('/chat')} className="gap-2">
              Start chatting <ArrowRight className="h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/discover')}>
              Explore Discover
            </Button>
          </div>
          <div className="animate-rise flex flex-wrap items-center justify-center gap-2 pt-2" style={{ animationDelay: '240ms' }}>
            {['Gemini 2.0 Flash', 'Hacker News', 'NewsAPI', 'arXiv'].map((source) => (
              <span key={source} className="rounded-full border border-border/70 bg-muted/30 px-3 py-1 text-xs text-muted-foreground">
                {source}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border/60 bg-muted/20">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-px sm:grid-cols-4">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-1 px-4 py-8 text-center sm:py-10">
              <span className="font-display text-2xl font-semibold sm:text-3xl">{stat.value}</span>
              <span className="text-sm text-muted-foreground">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Everything around the conversation
          </h2>
          <p className="mt-3 text-muted-foreground">
            History, discovery, and speed — handled by a small Rust service and a lean interface.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }, index) => (
            <article
              key={title}
              className="animate-rise card-hover rounded-2xl border border-border/70 bg-muted/20 p-6"
              style={{ animationDelay: `${(index % 3) * 70}ms` }}
            >
              <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mb-1.5 font-medium">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 sm:pb-28">
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-muted/20 px-6 py-14 text-center sm:px-12 sm:py-20">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_100%,hsl(var(--foreground)/0.1),transparent_70%)]" />
          <h2 className="relative font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Your keys, your gateway, your interface
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-muted-foreground">
            Run the Rust API locally with zero keys to try everything in demo mode, then add a
            Gemini key when you are ready.
          </p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" onClick={() => navigate('/chat')} className="gap-2">
              Open Eclipse <ArrowRight className="h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/library')}>
              See the library
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default Home
