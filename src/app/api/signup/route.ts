import { NextResponse } from 'next/server';
import { signUp } from '@/services/auth-service';

export async function POST(req: Request) {
  try {
    const credentials = await req.json();
    const result = await signUp(credentials);

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'An internal server error occurred.' }, { status: 500 });
  }
}
