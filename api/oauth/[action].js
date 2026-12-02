import apps from '../../lib/oauth-endpoints/apps.js'
import authorize from '../../lib/oauth-endpoints/authorize.js'
import discovery from '../../lib/oauth-endpoints/discovery.js'
import revoke from '../../lib/oauth-endpoints/revoke.js'
import token from '../../lib/oauth-endpoints/token.js'
import userinfo from '../../lib/oauth-endpoints/userinfo.js'

const handlers = { apps, authorize, discovery, revoke, token, userinfo }

export default async function handler(req, res) {
  const action = Array.isArray(req.query?.action) ? req.query.action[0] : req.query?.action
  const endpoint = handlers[String(action || '')]
  if (!endpoint) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Unknown OAuth endpoint.' } })
  }
  return endpoint(req, res)
}
