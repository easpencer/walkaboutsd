import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { walkRoutes } from '@/data/walks'
import Guide from './Guide'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Balboa Park · Guide pilot',
  robots: { index: false, follow: false },
}

export default function BalboaGuidePilot() {
  if (process.env.WALKABOUT_GUIDE_PILOT !== 'true') notFound()
  const walk = walkRoutes.find(route => route.id === 'balboa-cultural')
  if (!walk || walk.waypoints.length === 0) notFound()
  // Operator must verify all waypoint positions and safe public access before enabling GPS.
  const locationReviewed = process.env.WALKABOUT_BALBOA_LOCATIONS_REVIEWED === 'true'
  return <Guide walk={walk} locationReviewed={locationReviewed} />
}
