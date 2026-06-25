import { execFile } from "child_process";
import { NextResponse } from "next/server";
import { promisify } from "util";
import { paths } from "@/lib/monitor";

const execFileAsync = promisify(execFile);

export async function POST() {
  const command = process.platform === "win32" ? "python" : "python3";

  try {
    const { stdout, stderr } = await execFileAsync(command, ["scraper.py"], {
      cwd: paths.collectorDir,
      timeout: 120_000,
      windowsHide: true,
    });

    return NextResponse.json({
      status: "completed",
      stdout,
      stderr,
    });
  } catch (error) {
    const typedError = error as Error & { stdout?: string; stderr?: string };
    return NextResponse.json(
      {
        status: "failed",
        error: typedError.message,
        stdout: typedError.stdout,
        stderr: typedError.stderr,
      },
      { status: 500 },
    );
  }
}
