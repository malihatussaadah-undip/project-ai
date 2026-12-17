import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

const HALAMAN_TERLINDUNGI = ["/dashboard", "/transaksi", "/pembayaran"];

function butuhMasuk(pathname) {
  return HALAMAN_TERLINDUNGI.some(
    (awal) => pathname === awal || pathname.startsWith(`${awal}/`),
  );
}

export async function proxy(request) {
  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = String(
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  ).trim();

  let response = NextResponse.next({ request });

  if (!url || !anonKey) {
    return response;
  }

  const supabase = createServerClient(url.replace(/\/+$/, ""), anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(daftarCookie) {
        daftarCookie.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        daftarCookie.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  if (!user && butuhMasuk(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = "/masuk";
    target.search = "";
    target.searchParams.set("next", `${pathname}${search}`);

    const redirect = NextResponse.redirect(target);
    response.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie);
    });
    return redirect;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|sitemap.xml|robots.txt).*)",
  ],
};
