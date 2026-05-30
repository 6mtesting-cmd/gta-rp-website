import { NextResponse } from "next/server";

import {

  validateStaffApplication,

  type StaffApplication,

} from "@/lib/staff-application";

import { saveApplication as storeApplication } from "@/lib/applications-store";



export async function POST(request: Request) {

  let body: Partial<StaffApplication>;



  try {

    body = (await request.json()) as Partial<StaffApplication>;

  } catch {

    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  }



  const validationError = validateStaffApplication(body);

  if (validationError) {

    return NextResponse.json({ error: validationError }, { status: 400 });

  }



  const application = body as StaffApplication;

  await storeApplication(application);



  return NextResponse.json({ success: true });

}

