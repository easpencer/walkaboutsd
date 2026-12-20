import type { Metadata } from 'next'
import TodayPlanner from './planner'
export const metadata: Metadata = { title: 'Today', robots: { index: false, follow: false } }
export default function TodayPage() { return <TodayPlanner /> }
