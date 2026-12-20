import Link from 'next/link'
import { Logo } from '@/components/Logo'
export default function AdminLoginPage(){
  return <main className="min-h-screen flex items-center justify-center bg-[#f7f4ed] p-5 text-[#192b30]"><section className="w-full max-w-md rounded-2xl bg-white p-8"><Logo size="md" variant="dark"/><h1 className="mt-6 font-serif text-3xl">Owner studio</h1><p className="mt-4">Sign-in is temporarily unavailable while we prepare secure owner access. No account details are needed here.</p><Link href="/today" className="mt-6 inline-block underline">Explore the preview →</Link></section></main>
}
