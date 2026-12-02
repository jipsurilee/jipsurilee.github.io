// GitHub Actions에서 씁니다: "홈페이지에 반영" 요청이 있었는지 확인 / 다 만든 뒤 완료 표시.
//   deno run ... publish_check.ts check   → GITHUB_OUTPUT에 build=true|false, seen=<요청 시각> (환경변수 FORCE=1이면 무조건 true)
//   deno run ... publish_check.ts done <seen> → built_at 기록 (그 사이에 새 요청이 오면 다음 확인 때 다시 만듦)
// 키: 환경변수 SUPABASE_SECRET_KEY. 화면에 출력하지 않음.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL") ?? "https://tnfoiazemqtyjsgtvekg.supabase.co";
const KEY = Deno.env.get("SUPABASE_SECRET_KEY");
if (!KEY) throw new Error("SUPABASE_SECRET_KEY가 없습니다");
const sb = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const out = async (k: string, v: string) => { const f = Deno.env.get("GITHUB_OUTPUT"); if (f) await Deno.writeTextFile(f, `${k}=${v}\n`, { append: true }); console.log(`${k}=${v}`); };

const [mode, seen] = Deno.args;
if (mode === "check") {
  const { data, error } = await sb.from("publish_state").select("requested_at, built_at").eq("id", 1).maybeSingle();
  if (error) throw new Error("반영 요청 확인 실패: " + error.message);
  const req = data?.requested_at ?? "", built = data?.built_at ?? "";
  const need = Deno.env.get("FORCE") === "1" || (!!req && (!built || Date.parse(req) > Date.parse(built)));  /* FORCE: 매일 새벽·직접 실행 */
  await out("build", String(need));
  await out("seen", req);
} else if (mode === "done") {
  const t = seen && !Number.isNaN(Date.parse(seen)) ? seen : new Date().toISOString();
  const { error } = await sb.from("publish_state").update({ built_at: t }).eq("id", 1);
  if (error) throw new Error("완료 표시 실패: " + error.message);
  console.log("완료 표시:", t);
} else throw new Error("사용법: check | done <시각>");
