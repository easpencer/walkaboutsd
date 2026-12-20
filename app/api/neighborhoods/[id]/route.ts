import { NextResponse } from 'next/server'
import { neighborhoods } from '@/data/neighborhoods'

// GET single neighborhood
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const neighborhood = neighborhoods.find(n => n.id === params.id)

    if (!neighborhood) {
      return NextResponse.json({
        success: false,
        error: 'Neighborhood not found'
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: neighborhood
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch neighborhood'
    }, { status: 500 })
  }
}


// Legacy editor is read-only until real authentication and persistence are ready.
const unavailable = () => NextResponse.json({success:false,error:'Editing is unavailable in this preview.'},{status:503})
export async function PUT(){return unavailable()}
export async function DELETE(){return unavailable()}
