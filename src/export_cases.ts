// Supabase에 게시된 사례를 읽어 홈페이지 템플릿용 db/cases.js로 내보냅니다. (빌드 직전에 실행)
//   deno run -A export_cases.ts
// 키: 환경변수 SUPABASE_SECRET_KEY (GitHub Actions 비밀값) 또는 같은 폴더 .env.local. 화면에 출력하지 않음.
import { createClient } from "npm:@supabase/supabase-js@2";

const DIR = import.meta.dirname!;
const env: Record<string, string> = {};
try {
  for (const line of (await Deno.readTextFile(`${DIR}/.env.local`)).split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.+?)\s*$/); if (m) env[m[1]] = m[2];
  }
} catch { /* .env.local 없음 (Actions에서는 환경변수 사용) */ }
const URL_ = Deno.env.get("SUPABASE_URL") ?? env.SUPABASE_URL ?? "https://tnfoiazemqtyjsgtvekg.supabase.co";
const KEY = Deno.env.get("SUPABASE_SECRET_KEY") ?? env.SUPABASE_SECRET_KEY;
if (!KEY) throw new Error("SUPABASE_SECRET_KEY가 없습니다");
const sb = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const PUB = `${URL_}/storage/v1/object/public/case-photos/`;
const pu = (p: string) => /^https:\/\//.test(p) ? p : PUB + p;  /* 블로그 주소로 둔 사진·영상은 그대로 */
/* 사례 카드 아이콘: 시공분야 목록(관리자 화면에서 추가·삭제 가능)의 아이콘을 따름. 목록이 없으면 처음 6개 기본값 */
const KIND: Record<string, string> = { louver: "louver", leak: "leak", pipe: "pipe", garage: "garage", trench: "trench", etc: "rail" };
{ const { data: cc } = await sb.from("site_content").select("value").eq("key", "cats").maybeSingle();
  if (Array.isArray(cc?.value)) for (const c of cc.value as any[]) KIND[String(c.id)] = String(c.kind || "rail"); }

const { data, error } = await sb.from("cases")
  .select("id, title, category, building, duration, problem, solution, blog_url, faqs, featured, featured_order, published_at, case_steps(id, position, title), case_photos(step_id, role, position, is_cover, media, path_detail)")
  .eq("status", "published").order("published_at", { ascending: true });
if (error) throw new Error(`사례 읽기 실패: ${error.message}`);

const byPos = (a: any, b: any) => a.position - b.position;
const cases = (data ?? []).map((c: any) => {
  const imgs = c.case_photos.filter((p: any) => p.media === "image");
  const role = (r: string) => imgs.filter((p: any) => p.role === r).sort((a: any, b: any) => Number(b.is_cover) - Number(a.is_cover) || byPos(a, b)).map((p: any) => pu(p.path_detail));
  const vid = (r: string) => c.case_photos.find((p: any) => p.media === "video" && p.role === r);
  const steps = c.case_steps.sort(byPos).map((s: any) => ({
    title: s.title, pics: imgs.filter((p: any) => p.step_id === s.id).sort(byPos).map((p: any) => pu(p.path_detail)),
  }));
  const videos: Record<string, string> = {};
  for (const r of ["before", "after"]) { const v = vid(r); if (v) videos[r] = pu(v.path_detail); }
  return {
    id: c.id, cat: c.category, kind: KIND[c.category] ?? "rail", title: c.title, bld: c.building, days: c.duration ?? "",
    date: c.published_at, problem: c.problem, solution: c.solution, blog: c.blog_url, region: "",
    work: steps.map((s: any) => s.title), steps, photos: { before: role("before"), after: role("after") }, videos,
    faqs: (Array.isArray(c.faqs) ? c.faqs : []).filter((f: any) => f?.q && f?.a).slice(0, 20).map((f: any) => ({ q: String(f.q).slice(0, 200), a: String(f.a).slice(0, 1000) })),
  };
});
const featured = (data ?? []).filter((c: any) => c.featured).sort((a: any, b: any) => (a.featured_order ?? 99) - (b.featured_order ?? 99)).map((c: any) => c.id);

const { data: sc, error: ce } = await sb.from("site_content").select("key, value");
if (ce) throw new Error(`사이트 문구 읽기 실패: ${ce.message}`);
const content: Record<string, unknown> = {};
for (const r of sc ?? []) { if (r.key === "basic") Object.assign(content, r.value); else content[r.key] = r.value; }
await Deno.mkdir(`${DIR}/db`, { recursive: true });
/* '<'는 \u003c로 써서 이 파일이 HTML <script> 안에 들어가도 태그를 끝내지 못하게 */
const J = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
await Deno.writeTextFile(`${DIR}/db/cases.js`, `/* 자동 생성: export_cases.ts (Supabase 게시 사례) */\nObject.assign(window.ZD, ${J(content)});\nwindow.ZD.cases = ${J(cases)};\nwindow.ZD.featured = ${J(featured)};\n`);
console.log(`exported ${cases.length} cases (featured ${featured.join(",")})`);
