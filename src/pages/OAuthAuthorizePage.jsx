import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import PublicPageShell from '../components/PublicPageShell'
import { useAuthStore } from '../store/authStore'

const labels = { openid: ['Basic identity', 'A stable account identifier for this app.'], profile: ['Profile', 'Your display name and avatar.'], email: ['Email address', 'Your account email and verification state.'] }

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

  const signInUrl = `/auth?returnTo=${encodeURIComponent(location.pathname + location.search)}`
  if (!user) return <PublicPageShell eyebrow="Midnight Anime OAuth" title="Sign in to continue." intro="A developer application is asking to connect to your Midnight Anime account."><Link to={signInUrl} className="inline-flex rounded-full bg-or px-5 py-3 text-sm font-bold text-white">Sign in securely</Link></PublicPageShell>
  if (loading) return <PublicPageShell eyebrow="Midnight Anime OAuth" title="Checking authorization…" intro="Validating the client and its registered callback address." />
  if (error || !request) return <PublicPageShell eyebrow="Midnight Anime OAuth" title="Authorization request unavailable." intro="This application request could not be validated. Return to the application and start the sign-in flow again."><div className="mx-auto max-w-2xl rounded-[2rem] border border-red-300/20 bg-red-400/[.08] p-6 shadow-2xl sm:p-9"><p className="text-sm leading-relaxed text-red-100">{error || 'The OAuth client is unknown or inactive.'}</p><Link to="/oauth" className="mt-6 inline-flex rounded-full border border-white/15 px-5 py-3 text-sm font-bold text-white/75">Back to OAuth guide</Link></div></PublicPageShell>
  return <PublicPageShell eyebrow="Midnight Anime OAuth" title="Review access request." intro="Only approve applications you recognize. You can revoke access by rotating the client secret or removing the integration from the developer console."><div className="mx-auto max-w-2xl rounded-[2rem] border border-or/25 bg-gradient-to-br from-or/15 via-white/[.04] to-fuchsia-500/10 p-6 shadow-2xl sm:p-9"><div className="flex items-center gap-4"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-or/15 font-display text-2xl font-black text-or">M</div><div><p className="font-mono text-[10px] font-bold uppercase tracking-[.18em] text-or">Application request</p><h2 className="mt-1 font-display text-2xl font-black">{request.client.name}</h2></div></div><p className="mt-7 text-sm leading-relaxed text-white/55">This application wants to use your Midnight Anime identity. Your password is never shared with the application.</p><div className="mt-6 space-y-3">{request.scopes.map((scope) => <div key={scope} className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="font-semibold text-white">{labels[scope]?.[0] || scope}</p><p className="mt-1 text-xs leading-relaxed text-white/45">{labels[scope]?.[1] || 'A requested OAuth permission.'}</p></div>)}</div><p className="mt-6 break-all text-xs text-white/35">Redirect after approval: {request.redirectUri}</p><div className="mt-8 flex flex-wrap gap-3"><button onClick={approve} disabled={approving} className="rounded-full bg-or px-5 py-3 text-sm font-black text-white disabled:opacity-50">{approving ? 'Approving…' : 'Allow access'}</button><button onClick={() => window.location.assign(`${request.redirectUri}?error=access_denied${query.state ? `&state=${encodeURIComponent(query.state)}` : ''}`)} className="rounded-full border border-white/15 px-5 py-3 text-sm font-bold text-white/70">Deny</button></div>{error && <p className="mt-5 rounded-2xl border border-red-300/20 bg-red-400/[.08] px-4 py-3 text-sm text-red-200">{error}</p>}</div></PublicPageShell>
}
