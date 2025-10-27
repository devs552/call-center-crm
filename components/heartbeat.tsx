"use client"
import { useEffect, useRef } from "react";

const POLL_INTERVAL_MS = 30 * 1000
const ONLINE_KEYS = ["user", "profile", "currentUser", "authUser"]

async function resolveToMongoId(rawId: string | null) {
  if (!rawId) return null
  // quick check for valid mongo ObjectId
  if (/^[0-9a-fA-F]{24}$/.test(String(rawId))) return String(rawId)

  // if rawId looks like an email use it directly
  if (typeof rawId === "string" && rawId.includes("@")) {
    // try find user by email
    try {
      const res = await fetch("/api/users")
      if (!res.ok) return null
      const data = await res.json()
      const users = data.users || []
      const found = users.find((u: any) => String(u.email || "").toLowerCase() === String(rawId).toLowerCase())
      if (found && found._id) {
        // cache resolved user in localStorage for future heartbeats
        try { localStorage.setItem("user", JSON.stringify(found)) } catch {}
        return String(found._id)
      }
    } catch {
      return null
    }
  }

  // fallback: try to find by numeric/string id in users list
  try {
    const res = await fetch("/api/users")
    if (!res.ok) return null
    const data = await res.json()
    const users = data.users || []
    const found = users.find((u: any) => {
      // compare common id fields (id, _id, custom numeric id)
      return String(u.id || u._id || u.email || "") === String(rawId)
    })
    if (found && found._id) {
      try { localStorage.setItem("user", JSON.stringify(found)) } catch {}
      return String(found._id)
    }
  } catch {
    return null
  }

  return null
}

export default function Heartbeat() {
  const intervalRef = useRef<number | null>(null)

  const getRawUserIdentifier = () => {
    try {
      for (const k of ONLINE_KEYS) {
        const raw = typeof window !== "undefined" ? localStorage.getItem(k) : null
        if (!raw) continue
        try {
          const parsed = JSON.parse(raw)
          // prefer _id, then id, then email
          const uid = parsed?._id ?? parsed?.id ?? parsed?.email ?? null
          if (uid) return uid
        } catch {
          // if not JSON, raw may be a simple id/email string
          if (raw) return raw
        }
      }
      return null
    } catch {
      return null
    }
  }

  const sendHeartbeat = async () => {
    try {
      let rawId = getRawUserIdentifier()
      if (!rawId) {
        // nothing to send
        // console.debug("heartbeat: no user identifier in localStorage")
        return
      }

      // if rawId isn't a Mongo _id, try to resolve to a mongo _id by querying /api/users
      let mongoId = /^[0-9a-fA-F]{24}$/.test(String(rawId)) ? String(rawId) : await resolveToMongoId(String(rawId))

      // if still no mongoId, still send rawId (API will attempt fallbacks). But prefer mongoId when possible.
      const payload = { userId: mongoId || rawId }

      // debug: console.debug("heartbeat: sending", payload)
      await fetch("/api/users/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    } catch (err) {
      // silent
      // console.debug("heartbeat failed", err)
    }
  }

  useEffect(() => {
    // send immediately, then every POLL_INTERVAL_MS
    sendHeartbeat()
    intervalRef.current = window.setInterval(sendHeartbeat, POLL_INTERVAL_MS)

    const onVisibility = () => {
      if (!document.hidden) sendHeartbeat()
    }
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      document.removeEventListener("visibilitychange", onVisibility)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return null
}