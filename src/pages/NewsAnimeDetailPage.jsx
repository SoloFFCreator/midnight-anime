import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PublicPageShell from '../components/PublicPageShell'
import { AniListApi, TT, largeCover, totEps } from '../api/anilist'
import { TmdbApi } from '../api/tmdb'

function cleanText(value) {
  return String(value || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
}

function label(value) {
  return String(value || '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function NewsAnimeDetailPage() {
  const { id } = useParams()
  const [anime, setAnime] = useState(null)
  const [advertisement, setAdvertisement] = useState(null)
  const [editorial, setEditorial] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let active = true
    setStatus('loading')
    Promise.all([AniListApi.fetchDetail(Number(id)), AniListApi.fetchNews()]).then(async ([data, updates]) => {
      if (!active) return
      setAnime(data)
      setAdvertisement(updates.find((item) => item.id !== Number(id)) || updates[0] || null)
      setEditorial(data ? await TmdbApi.fetchEditorial(data) : null)
      setStatus(data ? 'ready' : 'error')
    }).catch(() => active && setStatus('error'))
    return () => { active = false }
  }, [id])

  if (status === 'loading') return <PublicPageShell eyebrow="Anime update" title="Loading feature…" intro="Fetching the latest available title details from the current catalogue feed."><div className="h-80 animate-pulse rounded-[2rem] bg-white/[0.08]" /></PublicPageShell>
  if (status === 'error' || !anime) return <PublicPageShell eyebrow="Anime update" title="This feature is unavailable." intro="The selected title could not be loaded right now. Return to Anime Updates and choose another title."><Link to="/news" className="inline-flex rounded-full bg-or px-5 py-3 text-sm font-bold">Back to Anime Updates</Link></PublicPageShell>

  const title = TT(anime)
  const image = editorial?.backdrop || anime.bannerImage || largeCover(anime) || editorial?.poster
  const synopsis = cleanText(anime.description) || 'A synopsis is not available for this title right now.'
  const airedEpisodes = totEps(anime)

  return <PublicPageShell eyebrow="Midnight signal / Featured title" title={title} intro="A dedicated Anime Updates feature view with title context, season information, and episode signals. Use the catalogue detail button below for seasons, episode rows, watchlist controls, and playback actions.">
    {advertisement && <Link to={`/news/anime/${advertisement.id}`} className="group relative mb-8 block min-h-[150px] overflow-hidden rounded-3xl border border-or/30 bg-[#17121d] shadow-xl shadow-black/20 focus:outline-none focus:ring-2 focus:ring-or/70 sm:min-h-[190px]">
      {(advertisement.bannerImage || largeCover(advertisement)) && <img src={advertisement.bannerImage || largeCover(advertisement)} alt={`${TT(advertisement)} advertisement banner`} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" onError={(event) => { event.currentTarget.src = largeCover(advertisement) || '/midnight-anime-logo.svg' }} />}
      <div className="absolute inset-0 bg-gradient-to-r from-[#09070d] via-[#09070d]/70 to-transparent" />
      <div className="relative flex min-h-[150px] max-w-lg flex-col justify-center p-5 sm:min-h-[190px] sm:p-7"><span className="mb-2 w-fit rounded-full bg-or px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-white">Featured anime</span><h2 className="font-display text-2xl font-black sm:text-3xl">{TT(advertisement)}</h2><p className="mt-2 text-xs text-white/60">Explore another title from current anime updates</p><span className="mt-4 w-fit text-xs font-bold text-or group-hover:underline">Open feature →</span></div>
    </Link>}
    <article className="overflow-hidden rounded-[2rem] border border-white/[0.08] bg-white/[0.035]">
      <div className="relative aspect-[16/8] min-h-[260px] bg-[#17121d] sm:min-h-[390px]">
        {image && <img src={image} alt={`${title} banner artwork`} className="h-full w-full object-cover" onError={(event) => { event.currentTarget.src = largeCover(anime) || '/midnight-anime-logo.svg' }} />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0910] via-[#0b0910]/25 to-transparent" />
        <div className="absolute bottom-5 left-5 right-5 flex flex-wrap gap-2 sm:bottom-8 sm:left-8"><span className="rounded-full bg-or/90 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider">Anime update</span>{anime.status && <span className="rounded-full bg-black/60 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white/75">{label(anime.status)}</span>}</div>
      </div>
      <div className="p-6 sm:p-9">
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/50">{anime.format && <span>{label(anime.format)}</span>}{anime.season && anime.seasonYear && <span>{label(anime.season)} {anime.seasonYear}</span>}{anime.averageScore > 0 && <span>Score {anime.averageScore}%</span>}<span>{airedEpisodes} aired episode{airedEpisodes === 1 ? '' : 's'} tracked</span></div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3"><InfoStat label="Episode status" value={anime.nextAiringEpisode?.episode ? `Next: EP ${anime.nextAiringEpisode.episode}` : label(anime.status || 'Tracking')} /><InfoStat label="TMDB seasons" value={editorial?.numberOfSeasons ? String(editorial.numberOfSeasons) : 'Unavailable'} /><InfoStat label="TMDB episodes" value={editorial?.numberOfEpisodes ? String(editorial.numberOfEpisodes) : 'Unavailable'} /></div>
        {anime.genres?.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{anime.genres.map((genre) => <span key={genre} className="rounded-full bg-white/[0.07] px-3 py-1 text-xs text-white/60">{genre}</span>)}</div>}
        <h2 className="mt-8 font-display text-2xl font-bold">Why it is in Updates</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/60">{synopsis}</p>
        <div className="mt-8 rounded-2xl border border-white/[0.08] bg-black/20 p-5"><p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-or">Episode desk</p><p className="mt-2 text-sm leading-relaxed text-white/60">{anime.nextAiringEpisode?.episode ? `Episode ${anime.nextAiringEpisode.episode} is the next tracked release for this title.` : anime.status === 'FINISHED' ? 'This title is marked finished, so its available episode run can be explored from the catalogue page.' : 'Episode timing and availability can change by season and language track. Open the catalogue page to browse the current episode list.'}</p>{editorial?.networks?.length > 0 && <p className="mt-3 text-xs text-white/35">TMDB network signal: {editorial.networks.join(', ')}</p>}</div>
        <div className="mt-8 flex flex-wrap gap-3"><Link to={`/anime/${anime.id}`} className="rounded-full bg-or px-5 py-3 text-sm font-bold text-white">Open full anime details</Link><Link to="/news" className="rounded-full border border-white/15 px-5 py-3 text-sm font-bold text-white/75 hover:border-or hover:text-or">Back to Updates</Link></div>
      </div>
    </article>
  </PublicPageShell>
}

function InfoStat({ label: title, value }) {
  return <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/35">{title}</p><p className="mt-2 text-sm font-bold text-white/80">{value}</p></div>
}
