// Stara adresa: obje slike su sada na jednoj stranici (FR-089). Kuhinju iza # pregledač prenosi sam.
import type { APIRoute } from 'astro'
import { put } from '../../tekst/index.ts'

export const prerender = false
export const GET: APIRoute = ({ params }) => {
  const { jezik } = params
  if (jezik && jezik !== 'en') return new Response(null, { status: 404 })
  return new Response(null, { status: 301, headers: { Location: put(jezik ? 'en' : 'me', 'sa-slike') } })
}
