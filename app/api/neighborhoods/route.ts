import { NextResponse } from 'next/server'
import { neighborhoods } from '@/data/neighborhoods'

// GET all neighborhoods
export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      data: neighborhoods
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch neighborhoods'
    }, { status: 500 })
  }
}


// Legacy editor is read-only until real authentication and persistence are ready.
const unavailable = () => NextResponse.json({success:false,error:'Editing is unavailable in this preview.'},{status:503})
export async function POST(){return unavailable()}
