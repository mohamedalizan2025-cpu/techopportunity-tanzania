/** Supabase publishes enabled sign-in methods through its public settings endpoint. */
export async function googleSignInEnabled(): Promise<boolean> {
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!origin || !apikey) return false;
  try {
    const response = await fetch(new URL("/auth/v1/settings", origin), {
      headers: { apikey },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(3000),
    });
    return response.ok && (await response.json()).external?.google === true;
  } catch {
    return false;
  }
}
