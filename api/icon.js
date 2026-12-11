// 앱 아이콘을 그림 파일 없이 글자로 그려 PNG로 돌려준다.
// 홈 화면(안드로이드·아이폰)은 PNG 아이콘이 필요해서, 요청이 올 때 '서재' 두 글자를 그린다.
// 주소 예: /api/icon?size=192   (vercel.json에서 /icons/icon-192.png 로도 열리게 연결)
import { ImageResponse } from "@vercel/og";

export const config = { runtime: "edge" };

const TEXT = "서재";
const PAPER = "#F2F4F1";
const BOOK_GREEN = "#2E5B4C";
const SIZES = new Set([32, 180, 192, 512]);

// 구글 폰트에서 '서재' 두 글자만 담긴 작은 고운바탕 글꼴을 받아 온다.
async function loadFont() {
  const cssUrl = `https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@700&text=${encodeURIComponent(TEXT)}`;
  const css = await (await fetch(cssUrl)).text();
  const m = css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:opentype|truetype)'\)/);
  if (!m) throw new Error("글꼴 주소를 찾지 못했어요.");
  const res = await fetch(m[1]);
  if (!res.ok) throw new Error(`글꼴을 받지 못했어요. (${res.status})`);
  return res.arrayBuffer();
}

export default async function handler(req) {
  const { searchParams } = new URL(req.url);
  const asked = Number(searchParams.get("size"));
  const size = SIZES.has(asked) ? asked : 512;

  let font;
  try {
    font = await loadFont();
  } catch (err) {
    return new Response(String(err.message || err), { status: 503 });
  }

  // 안드로이드가 아이콘을 원·둥근 사각형으로 잘라도(마스커블) 글자가 남도록
  // 글자를 가운데 60% 안에 둔다.
  const fontSize = Math.round(size * 0.3);

  return new ImageResponse(
    {
      type: "div",
      props: {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: BOOK_GREEN,
          color: PAPER,
          fontFamily: "Gowun Batang",
          fontSize,
          fontWeight: 700,
          letterSpacing: "-0.02em",
          paddingBottom: Math.round(size * 0.02),
        },
        children: TEXT,
      },
    },
    {
      width: size,
      height: size,
      fonts: [{ name: "Gowun Batang", data: font, weight: 700, style: "normal" }],
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800" },
    }
  );
}
