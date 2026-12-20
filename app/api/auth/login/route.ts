import { NextResponse } from 'next/server'
// Disable prototype authentication; never grant access using hardcoded credentials or a username.
export async function POST() {
  return NextResponse.json({success:false,error:'Owner sign-in is temporarily unavailable.'},{status:503})
}
export async function DELETE() {
  const response = NextResponse.json({success:true})
  response.cookies.delete('adminAuth')
  response.cookies.delete('adminUser')
  return response
}
