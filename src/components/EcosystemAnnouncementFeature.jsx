import { Link } from 'react-router-dom'

export default function EcosystemAnnouncementFeature() {
  return <section className="relative isolate mb-10 overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#100d17] shadow-xl shadow-black/20">
    <img src="/images/midnight-ecosystem-banner.webp" alt="Midnight Anime viewing and Midnight Social community connected by a stream of light" className="absolute inset-0 h-full w-full object-cover opacity-75" />
    <div className="absolute inset-0 bg-gradient-to-r from-[#08070c]/95 via-[#08070c]/75 to-[#08070c]/20" />
    <div className="relative flex min-h-[260px] max-w-3xl flex-col justify-center p-6 sm:min-h-[300px] sm:p-9">
      <span className="mb-3 w-fit rounded-full border border-or/35 bg-black/35 px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#ffc18e]">Platform announcement</span>
      <h2 className="font-display text-2xl font-black leading-tight sm:text-4xl">Midnight Anime + Midnight Social</h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">Two focused services, officially connected: discover and watch on Midnight Anime, then meet the community on Midnight Social. Read how the ecosystem fits together.</p>
      <Link to="/news/platforms" className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-or px-5 py-3 text-sm font-bold text-white transition hover:bg-[#ff8126]">Read announcement <span aria-hidden="true">→</span></Link>
    </div>
  </section>
}
