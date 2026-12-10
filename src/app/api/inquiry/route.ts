import { NextRequest, NextResponse } from 'next/server';

interface InquiryPayload {
  name?: string;
  phone?: string;
  projectType?: string;
  message?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as InquiryPayload;
    const name = (body.name ?? '').trim();
    const phone = (body.phone ?? '').trim();
    const projectType = (body.projectType ?? 'General Inquiry').trim();
    const message = (body.message ?? '').trim();

    if (!name || !phone) {
      return NextResponse.json(
        { ok: false, error: 'Name and phone number are required.' },
        { status: 400 }
      );
    }

    const record = {
      id: `GSA-${Date.now()}`,
      name,
      phone,
      projectType,
      message,
      receivedAt: new Date().toISOString(),
    };

    return NextResponse.json({ ok: true, inquiry: record }, { status: 200 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }
}
