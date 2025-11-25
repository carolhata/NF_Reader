import { NextResponse } from "next/server";
import { google } from "googleapis";

function getServiceAccount() {
  const base64 = process.env.GOOGLE_SA_BASE64;
  if (!base64) throw new Error("Missing GOOGLE_SA_BASE64 env var");

  const json = Buffer.from(base64, "base64").toString("utf-8");
  return JSON.parse(json);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const values = body.values;

    if (!values || !Array.isArray(values)) {
      return NextResponse.json(
        { error: "Body must contain { values: [ [ ... ] ] }" },
        { status: 400 }
      );
    }

    const sa = getServiceAccount();

    const auth = new google.auth.JWT(
      sa.client_email,
      undefined,
      sa.private_key.replace(/\\n/g, "\n"),
      ["https://www.googleapis.com/auth/spreadsheets"]
    );

    const sheets = google.sheets({ version: "v4", auth });

    const spreadsheetId = process.env.SHEETS_ID;

    const response = await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Sheet1!A1",
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values },
    });

    return NextResponse.json({ ok: true, googleResponse: response.data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || String(err) }, { status: 500 });
  }
}
