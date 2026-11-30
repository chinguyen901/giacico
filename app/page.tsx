'use client'

import { Fragment, useCallback, useEffect, useState } from 'react'

type Capture = {
  id: string
  interaction_id: string | null
  event_type: string | null
  headers_raw: string | null
  media_stream_raw: string | null
  raw_payload: Record<string, unknown> | null
  received_at: string | null
}

const LIMIT = 50

export default function Home() {
  const [rows, setRows] = useState<Capture[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [offset, setOffset] = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (dateFrom) params.set('date_from', dateFrom)
    if (dateTo) params.set('date_to', dateTo)
    params.set('limit', String(LIMIT))
    params.set('offset', String(offset))
    return params.toString()
  }, [search, dateFrom, dateTo, offset])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/interactions?${buildQuery()}`)
      if (!res.ok) throw new Error(`Lỗi tải dữ liệu (${res.status})`)
      const data = await res.json()
      setRows(data.rows)
      setTotal(data.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi không xác định')
    } finally {
      setLoading(false)
    }
  }, [buildQuery])

  useEffect(() => {
    load()
  }, [load])

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setOffset(0)
  }

  const exportHref = `/api/export?${buildQuery()}`

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Webex Raw Captures
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Mỗi dòng là một event Webex gửi lên — hiển thị đúng dữ liệu gốc (header, media
          stream), không qua xử lý/lọc.
        </p>
      </header>

      <form
        onSubmit={handleFilterSubmit}
        className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Tìm Interaction ID</label>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="VD: 3ca64d73..."
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Từ ngày</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Đến ngày</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          Lọc
        </button>

        <a
          href={exportHref}
          className="ml-auto rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
        >
          Export CSV
        </a>
      </form>

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="whitespace-nowrap px-4 py-3">Nhận lúc</th>
              <th className="whitespace-nowrap px-4 py-3">Event</th>
              <th className="whitespace-nowrap px-4 py-3">Interaction ID</th>
              <th className="px-4 py-3">Headers (raw)</th>
              <th className="px-4 py-3">Media Stream (raw)</th>
              <th className="whitespace-nowrap px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                  Đang tải...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                  Chưa có dữ liệu.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <Fragment key={r.id}>
                  <tr className="border-t border-slate-100 align-top hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-2">
                      {r.received_at ? new Date(r.received_at).toLocaleString('vi-VN') : '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">{r.event_type ?? '-'}</td>
                    <td className="max-w-[180px] truncate px-4 py-2 font-mono text-xs text-slate-600">
                      {r.interaction_id ?? '-'}
                    </td>
                    <td className="max-w-[320px] break-all px-4 py-2 font-mono text-xs">
                      {r.headers_raw ?? '-'}
                    </td>
                    <td className="max-w-[320px] break-all px-4 py-2 font-mono text-xs">
                      {r.media_stream_raw ?? '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">
                      <button
                        onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
                        className="text-xs font-medium text-sky-600 hover:underline"
                      >
                        {expandedId === r.id ? 'Ẩn' : 'Xem raw JSON'}
                      </button>
                    </td>
                  </tr>
                  {expandedId === r.id && (
                    <tr className="border-t border-slate-100 bg-slate-50">
                      <td colSpan={6} className="px-4 py-3">
                        <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-md bg-slate-900 p-3 text-xs text-slate-100">
                          {JSON.stringify(r.raw_payload, null, 2)}
                        </pre>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span>
          {total === 0 ? '0 kết quả' : `${offset + 1}–${Math.min(offset + LIMIT, total)} / ${total}`}
        </span>
        <div className="flex gap-2">
          <button
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - LIMIT))}
            className="rounded-md border border-slate-300 px-3 py-1 disabled:opacity-40"
          >
            Trước
          </button>
          <button
            disabled={offset + LIMIT >= total}
            onClick={() => setOffset(offset + LIMIT)}
            className="rounded-md border border-slate-300 px-3 py-1 disabled:opacity-40"
          >
            Sau
          </button>
        </div>
      </div>
    </main>
  )
}
