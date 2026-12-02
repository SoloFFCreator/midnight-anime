import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import PublicPageShell from '../components/PublicPageShell'
import { useAuthStore } from '../store/authStore'

const labels = {
  openid: ['Account identity', 'A stable identifier for your Midnight Anime account.'],
  profile: ['Basic profile', 'Your display name and avatar.'],
  email: ['Email address', 'Your email address and verification state.'],
}

export default function OAuthAuthorizePage() {
  const user = useAuthStore((state) => state.user)
  const location = useLocation()
  const [params] = useSearchParams()
  const [request, setRequest] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [approving, setApproving] = useState(false)
  const query = useMemo(() => Object.fromEntries(params.entries()), [params])

  useEffect(() => {
    let active = true
    if (!user) { setLoading(false); return undefined }
    user.getIdToken().then((token) => fetch('/api/oauth/authorize', {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      method: 'POST',
      body: JSON.stringify({ ...query, approved: false }),
    })).then(async (response) => {
      const body = await response.json().catch(() => ({}))
      if (!response.ok || !body.data) throw new Error(body.error?.message || 'This authorization request is invalid.')
      if (active) setRequest(body.data)
    }).catch((e) => active && setError(e.message)).finally(() => active && setLoading(false))
    return () => { active = false }
  }, [user, query])

  async function approve() {
    setApproving(true)
    setError('')
    try {
      const token = await user.getIdToken()
      const response = await fetch('/api/oauth/authorize', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...query, approved: true }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok || !body.redirect_uri) throw new Error(body.error?.message || 'Could not approve this request.')
      window.location.assign(body.redirect_uri)
    } catch (e) {
      setError(e.message)
      setApproving(false)
    }
  }

  function deny() {
    if (!request?.redirectUri) return window.location.assign('/oauth')
    const callback = new URL(request.redirectUri)
    callback.searchParams.set('error', 'access_denied')
    callback.searchParams.set('error_description', 'The user denied access.')
    if (query.state) callback.searchParams.set('state', query.state)
    window.location.assign(callback.toString())
  }

  const signInUrl = `/auth?returnTo=${encodeURIComponent(location.pathname + location.search)}`
  if (!user) return <PublicPageShell eyebrow="Midnight Anime OAuth" title="Sign in to continue." intro="A developer application is asking to connect to your Midnight Anime account."><div className="mx-auto max-w-md rounded-[2rem] border border-white/10 bg-white/[.04] p-7 text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-or font-display text-2xl font-black text-white">M</div><p className="mt-5 text-sm text-white/55">Continue with your Midnight Anime account to review this connection.</p><Link to={signInUrl} className="mt-6 inline-flex w-full justify-center rounded-xl bg-or px-5 py-3.5 text-sm font-black text-white">Sign in with Midnight Anime</Link></div></PublicPageShell>
  if (loading) return <PublicPageShell eyebrow="Midnight Anime OAuth" title="Checking authorization…" intro="Validating the application and its registered callback address." />
  if (error || !request) return <PublicPageShell eyebrow="Midnight Anime OAuth" title="Authorization request unavailable." intro="This application request could not be validated. Return to the application and start the sign-in flow again."><div className="mx-auto max-w-md rounded-[2rem] border border-red-300/20 bg-red-400/[.08] p-7 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-200/20 bg-red-200/10 text-xl text-red-100">!</div><p className="mt-5 text-sm leading-relaxed text-red-100">{error || 'The OAuth client is unknown or inactive.'}</p><Link to="/oauth" className="mt-6 inline-flex rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-white/75">Back to OAuth guide</Link></div></PublicPageShell>

  return <PublicPageShell eyebrow="Midnight Anime OAuth" title="Connect your account securely." intro="Review what this application can access before continuing."><div className="mx-auto max-w-xl"><div className="rounded-[2rem] border border-white/10 bg-[#16121e] p-6 shadow-2xl shadow-black/30 sm:p-8"><div className="text-center"><div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.6rem] border border-or/30 bg-gradient-to-br from-or to-[#ff913f] font-display text-3xl font-black text-white shadow-lg shadow-or/20">M</div><p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-[.2em] text-or">Secure authorization</p><h2 className="mt-2 font-display text-2xl font-black text-white sm:text-3xl">{request.client.name}</h2><p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/50">wants to sign you in with your Midnight Anime identity.</p></div><div className="my-7 flex items-center gap-3"><div className="h-px flex-1 bg-white/10" /><span className="font-mono text-[10px] uppercase tracking-[.18em] text-white/35">This app will be able to</span><div className="h-px flex-1 bg-white/10" /></div><div className="space-y-2.5">{request.scopes.map((scope) => <div key={scope} className="flex items-start gap-3 rounded-xl border border-white/[.08] bg-white/[.035] p-4"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-300/15 text-xs font-bold text-emerald-300">✓</span><div><p className="text-sm font-bold text-white">{labels[scope]?.[0] || scope}</p><p className="mt-1 text-xs leading-relaxed text-white/45">{labels[scope]?.[1] || 'A requested OAuth permission.'}</p></div></div>)}</div><div className="mt-6 rounded-xl border border-white/[.07] bg-black/20 px-4 py-3"><p className="text-xs leading-relaxed text-white/45">Your password will never be shared. You can revoke this connection later from your account settings.</p><p className="mt-2 break-all font-mono text-[10px] text-white/25">Redirect: {request.redirectUri}</p></div><div className="mt-7 grid gap-3 sm:grid-cols-2"><button onClick={approve} disabled={approving} className="order-1 rounded-xl bg-or px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-or/15 transition hover:bg-[#ff8126] disabled:cursor-wait disabled:opacity-50 sm:order-2">{approving ? 'Connecting…' : 'Allow access'}</button><button onClick={deny} disabled={approving} className="order-2 rounded-xl border border-white/15 px-5 py-3.5 text-sm font-bold text-white/65 transition hover:border-white/30 hover:text-white disabled:opacity-50 sm:order-1">Cancel</button></div>{error && <p className="mt-5 rounded-xl border border-red-300/20 bg-red-400/[.08] px-4 py-3 text-sm text-red-200">{error}</p>}</div><p className="mt-5 text-center font-mono text-[10px] uppercase tracking-[.16em] text-white/25">Powered by Midnight Anime OAuth 2.0 · PKCE protected</p></div></PublicPageShell>
}
