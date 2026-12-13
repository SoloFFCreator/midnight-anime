import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PublicPageShell, { InfoCard } from '../components/PublicPageShell'
import { AniListApi, TT, largeCover } from '../api/anilist'
import { TmdbApi } from '../api/tmdb'

const REFRESH_INTERVAL = 30 * 60 * 1000

function Icon({ name }) {
  const paths = {
    screen: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>,
    people: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.6V20" /></>,
    link: <><path d="M10 13a5 5 0 0 0 7.1 0l2-2A5 5 0 0 0 12 3.9l-1.1 1.1" /><path d="M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20.1l1.1-1.1" /></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
  }
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function signalText(anime) {
  if (anime.nextAiringEpisode?.episode) return `Next tracked episode: ${anime.nextAiringEpisode.episode}`
  if (anime.status === 'FINISHED') return 'Full run marked finished'
  if (anime.status === 'RELEASING') return 'Episode updates are being tracked'
  return String(anime.status || 'Catalogue update').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (character) => character.toUpperCase())
}

function LiveAnimeCard({ anime, editorial }) {
  const title = TT(anime)
  const image = editorial?.backdrop || anime.bannerImage || largeCover(anime)
  return <Link to={`/news/anime/${anime.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.035] transition hover:-translate-y-1 hover:border-or/40 hover:bg-white/[0.055] focus:outline-none focus:ring-2 focus:ring-or/70">
    <div className="relative aspect-[16/9] overflow-hidden bg-[#17121d]">
      {image && <img src={image} alt={`${title} artwork`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" onError={(event) => { event.currentTarget.src = largeCover(anime) || '/midnight-anime-logo.svg' }} />}
      <div className="absolute inset-0 bg-gradient-to-t from-[#09070d] via-transparent to-transparent" />
      <span className="absolute left-3 top-3 rounded-full border border-or/35 bg-black/50 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#ffc18e]">{String(anime.status || 'Update').replaceAll('_', ' ')}</span>
    </div>
    <div className="flex flex-1 flex-col p-4">
      <h3 className="font-display text-base font-bold leading-tight transition-colors group-hover:text-or">{title}</h3>
      <p className="mt-2 text-xs text-white/45">{signalText(anime)}</p>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4 mt-4 text-[10px] text-white/40">
        <span>{editorial?.numberOfSeasons ? `${editorial.numberOfSeasons} season${editorial.numberOfSeasons === 1 ? '' : 's'}` : 'Title signal'}</span>
        <span className="font-bold text-or">Open update →</span>
      </div>
    </div>
  </Link>
}

function LiveAnimeUpdates() {
  const [items, setItems] = useState([])
  const [editorials, setEditorials] = useState({})
  const [status, setStatus] = useState('loading')
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const hasLoaded = useRef(false)
  const inFlight = useRef(false)

  const refresh = useCallback(async () => {
    if (inFlight.current) return
    inFlight.current = true
    setError('')
    if (hasLoaded.current) setRefreshing(true)
    else setStatus('loading')
    try {
      const latest = await AniListApi.fetchNews()
      const selected = latest.slice(0, 6)
      const matches = await Promise.all(selected.map(async (anime) => [anime.id, await TmdbApi.fetchEditorial(anime)]))
      setItems(selected)
      setEditorials(Object.fromEntries(matches.filter(([, value]) => value)))
      setLastUpdated(new Date())
      hasLoaded.current = true
      setStatus('ready')
    } catch (cause) {
      setError(cause?.message || 'The live anime feed is temporarily unavailable.')
      if (!hasLoaded.current) setStatus('error')
    } finally {
      inFlight.current = false
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh()
    }, REFRESH_INTERVAL)
    return () => window.clearInterval(timer)
  }, [refresh])

  return <section id="live-anime-updates" className="scroll-mt-24 rounded-[2rem] border border-white/[0.09] bg-[#100d17] p-5 sm:p-8">
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-or">Live from the anime catalogue</p>
        <h2 className="mt-2 font-display text-2xl font-black tracking-tight sm:text-3xl">Anime updates that refresh themselves</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/55">The feed loads when this page opens, then checks for updated title and episode signals every 30 minutes while the page is visible. TMDB artwork and season details appear when a title match is available.</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        {lastUpdated && <span className="text-[11px] text-white/40">Checked {new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(lastUpdated)}</span>}
        <button type="button" onClick={refresh} disabled={refreshing} className="rounded-full border border-white/15 px-4 py-2.5 text-xs font-bold text-white/75 transition hover:border-or hover:text-or disabled:cursor-wait disabled:opacity-50">{refreshing ? 'Refreshing…' : 'Refresh now'}</button>
      </div>
    </div>
    {error && <p role="status" className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-xs text-amber-100/75">{hasLoaded.current ? 'The last check could not complete. Showing the most recent successful feed.' : 'The live feed could not load just now. Try again in a moment.'}</p>}
    {status === 'loading' && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, index) => <div key={index} className="overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03]"><div className="aspect-[16/9] animate-pulse bg-white/[0.08]" /><div className="space-y-3 p-4"><div className="h-4 w-3/4 animate-pulse rounded bg-white/[0.08]" /><div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.06]" /></div></div>)}</div>}
    {status === 'error' && <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center"><p className="text-sm text-white/55">{error || 'The live feed is unavailable right now.'}</p><button type="button" onClick={refresh} className="mt-4 rounded-full bg-or px-4 py-2 text-xs font-bold">Try again</button></div>}
    {status === 'ready' && items.length === 0 && <p className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-7 text-sm text-white/55">There are no current title signals to show. Check back later.</p>}
    {status === 'ready' && items.length > 0 && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((anime) => <LiveAnimeCard key={anime.id} anime={anime} editorial={editorials[anime.id]} />)}</div>}
    <p className="mt-5 text-[10px] leading-relaxed text-white/35">These are catalogue and episode-status signals. The feed does not promise a specific streaming provider, language track, or release time.</p>
  </section>
}

export default function EcosystemAnnouncementPage() {
  return <PublicPageShell eyebrow="Platform announcement" title="One anime ecosystem. Two clear homes." intro="Midnight Anime is the place to discover and watch anime. Midnight Social is the place to follow fans, share reactions, and keep conversations going. Official links connect the two services, so a title can lead naturally to the people talking about it.">
    <article className="overflow-hidden rounded-[2rem] border border-white/[0.1] bg-[#100d17] shadow-2xl shadow-black/30">
      <div className="relative isolate min-h-[310px] overflow-hidden sm:min-h-[430px]">
        <img src="/images/midnight-ecosystem-banner.webp" alt="Original illustration showing anime viewing connected to a fan community" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07060b]/95 via-[#07060b]/75 to-[#07060b]/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07060b]/80 via-transparent to-transparent" />
        <div className="relative flex min-h-[310px] max-w-3xl flex-col justify-end p-6 sm:min-h-[430px] sm:justify-center sm:p-10 lg:p-14">
          <span className="mb-4 w-fit rounded-full border border-or/35 bg-black/35 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffc18e]">Midnight Anime × Midnight Social</span>
          <h2 className="font-display text-3xl font-black leading-[0.98] tracking-tight sm:text-5xl lg:text-6xl">From discovering a story to finding your people.</h2>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">One platform helps you explore anime. The other gives the community around it a place to meet, share, and respond.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/app" className="rounded-full bg-or px-5 py-3 text-sm font-bold text-white transition hover:bg-[#ff8126]">Explore Midnight Anime</Link>
            <a href="https://midnightsocial.bond/profile/@midnightanime" target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/25 bg-black/20 px-5 py-3 text-sm font-bold text-white/90 transition hover:border-white/60">Visit Midnight Social</a>
          </div>
        </div>
      </div>
    </article>

    <section className="mt-12 grid gap-5 lg:grid-cols-2">
      <InfoCard icon={<Icon name="screen" />} title="Midnight Anime: discovery and viewing">
        <p>Midnight Anime organizes anime discovery around titles, seasons, and episodes. Its catalogue surfaces help you find what to watch, revisit a series, and keep track of the shows you care about.</p>
        <p className="mt-3">When you open a title, the site can bring together synopsis, artwork, episode signals, and supported playback options. The exact availability of an episode depends on the title and the streaming provider connected to it.</p>
        <p className="mt-3">Its Updates page turns changing title and episode information into readable cards. Artwork and extra series details are enriched with TMDB where a match is available.</p>
      </InfoCard>
      <InfoCard icon={<Icon name="people" />} title="Midnight Social: people and conversation">
        <p>Midnight Social is the community side of the ecosystem. Profiles and handles help fans find one another, while follows build a personal circle around the creators and people they want to hear from.</p>
        <p className="mt-3">Posts, Stories, and Reels give people different ways to share a reaction or a recommendation. Likes, comments, saves, and sharing make it easier to respond. The Inbox is the private conversation space.</p>
        <p className="mt-3">It is built for the human part of fandom: opinions, recommendations, creator updates, and the back-and-forth that continues after an episode ends.</p>
      </InfoCard>
    </section>

    <section className="mt-14">
      <div className="max-w-3xl">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-or">One journey, two purposes</p>
        <h2 className="mt-3 font-display text-3xl font-black tracking-tight sm:text-4xl">How the connection works for a fan</h2>
        <p className="mt-4 text-sm leading-relaxed text-white/55">The ecosystem is connected through its product identity and official entry points. Each service stays focused on the job it does best. You can move between the two without turning every screen into the same kind of app.</p>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['01', 'Find a title', 'Browse Midnight Anime for a series, season, episode, or a new recommendation.'],
          ['02', 'Carry the context', 'Use the official links and share entry points to take a title or profile into the wider ecosystem.'],
          ['03', 'Join the conversation', 'Open Midnight Social to follow people, share a reaction, or continue the discussion with friends.'],
          ['04', 'Return when ready', 'Go back to Midnight Anime when you want to explore the catalogue or continue watching.'],
        ].map(([number, title, description]) => <article key={number} className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5">
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-or">{number} / THE FAN PATH</p>
          <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-white/50">{description}</p>
        </article>)}
      </div>
    </section>

    <section className="mt-14 grid gap-8 rounded-[2rem] border border-white/[0.08] bg-white/[0.025] p-6 sm:p-9 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-or">Built to complement</p>
        <h2 className="mt-3 font-display text-3xl font-black tracking-tight">Different tools. One identity.</h2>
        <p className="mt-4 text-sm leading-relaxed text-white/55">The value of a connected ecosystem is that discovery and community can sit next to each other without losing their own purpose.</p>
      </div>
      <div className="space-y-4 text-sm leading-relaxed text-white/60">
        <p><strong className="text-white/85">On Midnight Anime,</strong> the central objects are titles, episode information, catalogue discovery, watchlists, and playback options.</p>
        <p><strong className="text-white/85">On Midnight Social,</strong> the central objects are profiles, follows, posts, short-form media, reactions, and private messages.</p>
        <p><strong className="text-white/85">Between them,</strong> official links and profile entry points make it easier to move from a show to its community. The services remain separate experiences with their own controls.</p>
        <p><strong className="text-white/85">That distinction matters:</strong> a shared brand does not automatically copy watchlists, viewing history, follows, posts, or messages between sites. Each service manages its own features and data. Use the sign-in options shown on each site; availability depends on the active authorization setup.</p>
      </div>
    </section>

    <section className="mt-14 grid gap-5 md:grid-cols-3">
      <InfoCard icon={<Icon name="spark" />} title="A better path from interest to discussion">
        <p>A title can be more than a poster in a catalogue. The platform links give fans a direct route from what they are watching to people who share that interest.</p>
      </InfoCard>
      <InfoCard icon={<Icon name="link" />} title="Links that keep their context">
        <p>Official profile and platform links help people recognize where they are going. Midnight Social’s official <a className="font-semibold text-or hover:underline" href="https://midnightsocial.bond/profile/@midnightanime" target="_blank" rel="noopener noreferrer">@midnightanime profile</a> is one of those entry points.</p>
      </InfoCard>
      <InfoCard icon={<Icon name="people" />} title="Two audiences, one fandom">
        <p>Viewers can use the catalogue for discovery and playback. Creators and fans can use Social to publish, respond, and build relationships around the stories they enjoy.</p>
      </InfoCard>
    </section>

    <div className="mt-14">
      <LiveAnimeUpdates />
    </div>

    <section className="mt-14 rounded-[2rem] border border-or/20 bg-or/[0.06] p-6 sm:p-9">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-or">What updates automatically</p>
      <h2 className="mt-3 font-display text-2xl font-black sm:text-3xl">Fresh anime signals, without invented headlines</h2>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/60">The live panel above reads the current anime catalogue and episode-status feed. It checks again while the page is open, so title information can change without someone rewriting this announcement. Product announcements about Midnight Anime or Midnight Social are published as editorial updates when those platform changes are ready; this project does not currently expose a live platform-release feed to auto-generate them.</p>
    </section>

    <section className="mt-14 rounded-[2rem] border border-white/[0.08] bg-[#100d17] p-6 sm:p-9">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-or">Start exploring</p>
      <h2 className="mt-3 font-display text-3xl font-black tracking-tight">Choose the part of the ecosystem you need right now.</h2>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/app" className="inline-flex items-center gap-2 rounded-full bg-or px-5 py-3 text-sm font-bold text-white transition hover:bg-[#ff8126]">Open the anime catalogue <span aria-hidden="true">→</span></Link>
        <a href="https://midnightsocial.bond/profile/@midnightanime" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-3 text-sm font-bold text-white/75 transition hover:border-or hover:text-or">Visit @midnightanime on Social <span aria-hidden="true">↗</span></a>
        <Link to="/news" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-3 text-sm font-bold text-white/75 transition hover:border-or hover:text-or">Back to Updates</Link>
      </div>
    </section>
  </PublicPageShell>
}
