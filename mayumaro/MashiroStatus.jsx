// @background transparent
// 필요 훅: useState, useEffect, useRef (react)
// 마시로 상태창 — 2027-01-01 디자인 확정판. 컴포넌트 이름 MashiroStatus는 그대로 둔다.
// ▸ 화면: 방(도트 마시로) 위에 만화 원고 프로필, 가게 앞(달력·창문 시계·장소), 말풍선, 말 걸기, 메뉴(상태·서사·명령어), 카세트, 이번 화 제목.
// ▸ 처음에는 접힌 띠로 뜬다(defaultOpen이 true면 펼친 채). researching·nsfw 중 하나라도 true면 시간·장소만 있는 작은 칸으로 뜬다.
// ▸ 폭 560px 이상이면 PC 배치(640px 기준, 최대 720px), 좁으면 휴대폰 배치(380px 기준, 더 좁으면 통째로 축소).
// ▸ 숨은 기능: 의자에 앉은 도트 마시로를 빠르게 5번 누르면 비밀 창(칭호·취재 봉투 서랍·TMI·이번 화 재료)이 열린다.
// ▸ 새 값 6개(기능마다 로어북 문서 하나, 유저가 끄면 AI가 안 쓰고 칸이 사라진다). 등록할 때 기본값은 빈칸("")으로 둔다.
//   title="지금 장면의 제목" / turn={42} (제목 옆 "제42화"의 숫자. 비우면 연재 화수) / promises="약속|done\n약속" (지킨 약속은 |done, 도장이 찍힌다)
//   bgm="곡명|아티스트|한마디" / line="말 걸기의 대사"
//   tmi="마시로가 {{user}} 모르게 한 일 한 줄"(30자 이내) / scene="직전 장면에서 둘 사이에 있었던 일 한 줄"(25자 이내, 서사 창 '최근의 둘')
// ▸ me는 지금 페르소나의 프로필 사진(유니챗이 채운다). AI가 쓰는 값이 아니다. 사진이 없으면 실루엣이 보인다.
// ▸ 숨은 값(phase, nextUpdate, rejected, addedItems)은 화면에 안 쓴다. phase는 비밀 창 칭호에만(취재 0회일 때의 이름, 5면 이름 뒤에 ?).
// ▸ 큰 그림(방 room-wide, 반신 half-base, 도트 마시로 dot-*)은 사이트(mayumaro.vercel.app/img/status/)에서 불러온다. 작은 부품은 이 코드 안에 들어 있다.
// ▸ 명령어 창의 보내기를 누르면 sendMessage로 보낸다(필요 기능: sendMessage). 안 되면 복사한다.

function MashiroStatus({ me = "{{user_avatar}}", ...p } = {}) {
  const rootRef = msRef(null);
  const tm = msRef(null);
  const tapRef = msRef({ n: 0, t: 0 });
  const [width, setWidth] = msState(380);
  const [open, setOpen] = msState(msBool(p.defaultOpen));
  const [on, setOn] = msState(null);
  const [lv, setLv] = msState(false);
  const [md, setMd] = msState(false);
  const [intro, setIntro] = msState(true);
  const [hop, setHop] = msState(0);

  msEffect(() => {
    const update = () => { if (rootRef.current) setWidth(rootRef.current.clientWidth || 380); };
    update();
    if (typeof ResizeObserver !== "undefined" && rootRef.current) {
      const ro = new ResizeObserver(update);
      ro.observe(rootRef.current);
      return () => ro.disconnect();
    }
    return undefined;
  }, []);
  msEffect(() => () => clearTimeout(tm.current), []);
  // 스크롤 밖으로 나간 상태창은 움직임을 쉰다(대화가 쌓여도 느려지지 않게)
  msEffect(() => {
    try {
      const io = new globalThis.IntersectionObserver((es) => { const r = rootRef.current; if (r) r.classList.toggle("rest", !es[es.length - 1].isIntersecting); });
      io.observe(rootRef.current);
      return () => io.disconnect();
    } catch (e) { return undefined; }
  }, []);
  msEffect(() => {
    if (!open) return undefined;
    setIntro(true);
    const t = setTimeout(() => setIntro(false), 1700);
    return () => clearTimeout(t);
  }, [open]);

  const close = () => {
    setLv(true);
    clearTimeout(tm.current);
    tm.current = setTimeout(() => { setOn(null); setLv(false); setMd(false); }, 200);
  };
  const go = (k) => {
    clearTimeout(tm.current); setMd(false); setLv(false);
    if (on === k) return close();
    setOn(k);
  };
  msEffect(() => {
    if (!on) return undefined;
    const f = (e) => { if (e.key === "Escape") close(); };
    const doc = rootRef.current && rootRef.current.ownerDocument;
    try { doc.addEventListener("keydown", f); } catch (e) { return undefined; }
    return () => { try { doc.removeEventListener("keydown", f); } catch (e) { /* 이미 없어짐 */ } };
  }, [on]);

  const d = msData(p, me);
  const w = width;
  const pc = w >= 560;
  const W = pc ? Math.min(w, 720) : Math.max(380, Math.min(w, 559));
  const H = pc ? 470 : 520;
  const z = w < 380 ? w / 380 : 1;
  const wrap = (kids, pad = 0) => (
    <div ref={rootRef} className="mss" style={{ width: "100%", paddingTop: 20, paddingBottom: pad }}>
      <style>{MS_CSS}</style>
      {kids}
    </div>
  );

  // 취재·NSFW 장면: 시간·장소만 있는 작은 칸
  if (d.quiet && !open) return wrap(<MsMini d={d} go={() => setOpen(true)} max={pc ? 720 : 560} />, 4);
  if (!open) return wrap(<MsBar d={d} W={pc && !d.bgm ? 380 : W} pc={pc && !!d.bgm} z={z} go={() => setOpen(true)} />);

  const bg = on === "bgm", talk = on === "talk", act = on && !lv, tk = talk && !lv;
  const s = pc ? 2.5 * Math.max(1, (W - 10) / 630) : 2; // 640보다 넓으면 방도 같이 커진다
  const ox = pc ? Math.round(156 - (W - 10) / 2 / s) : Math.round(157 - (W - 10) / 4);
  const oy = pc ? 55 : 33;
  const X = (u) => Math.round((u - ox) * s), Y = (u) => Math.round((u - oy) * s);
  const wx = pc ? W - 368 : Math.round((W - 356) / 2);
  const mid = pc ? 0 : Math.round((W - 380) / 2);
  const hd = MS_HEAD[d.pose], hx = X(hd[0]), hy = Y(hd[1]);
  const sp = MS_SP[d.pose];
  const away = d.pose === "empty"; // 취재 중: 방에 없으니 말 걸기 대신 연락하기
  // 도트 마시로를 빠르게 5번 누르면 비밀 창
  const tapMashiro = () => {
    const now = Date.now(), r = tapRef.current;
    r.n = now - r.t < 1200 ? r.n + 1 : 1;
    r.t = now;
    setHop((h) => h + 1);
    if (r.n >= 5) { r.n = 0; go("secret"); }
  };
  // 오른쪽 아래: 카세트 위에 마시멜로, 맨 아래 제목 (꺼진 칸은 빼고 내려온다)
  const deckY = pc && d.title ? H - 102 : H - 61;
  const mochiY = d.bgm ? deckY - 45 : d.title ? H - 88 : H - 57;
  const foot = pc ? 452 : 506;
  const winH = { two: 302, cmd: 262, bgm: 160, promise: 151 + msPromH(d), secret: 228 };
  const wy = foot - (winH[on] || 0);

  return wrap(
    <div className="wrap" style={{ width: W, zoom: z }}>
      <div className={"gs opn" + (lv ? " leav" : "") + (intro ? " intro" : "")} style={{ width: W, height: H }}>
        <MsRoom d={d} w={W} h={H} ox={ox} oy={oy} s={s} sp={!!act && !bg} hop={hop} />
        {/* 창을 처음 열 때 반신과 빈 의자가 늦게 뜨지 않게 미리 불러 둔다(안 보임) */}
        <i aria-hidden="true" style={{ ...msAt(0, 0, 1, 1), overflow: "hidden", opacity: 0, pointerEvents: "none" }}>
          <img src={MS_IMG + MS_HALF[d.expr]} alt="" style={{ width: 1, height: 1 }} /><img src={d.img.empty} alt="" style={{ width: 1, height: 1 }} />
        </i>
        <div className={"fd" + (act ? " off" : "")}>
          {away || !d.bub[0].trim() ? null : (
            <div className="bub wk" style={{ position: "absolute", right: W - (pc ? hx - 2 : hx + 12), top: pc ? hy - 42 : hy - 35 }}>
              <MsC n="bub" r={36} /><span>{d.bub[0].trim()}</span>{d.bub[1] ? <b>{d.bub[1].trim()}</b> : null}
            </div>
          )}
          {!(d.summary || d.line || d.memo) ? null : away
            ? <button type="button" className="tkb hit" style={msAt(hx - 51, pc ? hy - 45 : hy - 37, 102, 42)} onClick={() => go("talk")}>
              <MsI n="tkt" x={0} y={0} /><MsI n="tls" x={-8} y={-8} /><MsX x={13} y={4} w={80} c="ju ol">연락하기</MsX></button>
            : <button type="button" className="tkb hit" style={msAt(pc ? hx + 2 : hx + 16, pc ? hy - 44 : hy - 37, 84, 42)} onClick={() => go("talk")}>
              <MsI n="tkb" x={0} y={0} /><MsI n="ths" x={-8} y={-7} /><MsX x={10} y={4} w={68} c="ju ol">말 걸기</MsX></button>}
          {away ? null : (
            <button type="button" className="tap" aria-label="마시로" onClick={tapMashiro}
              style={msAt(X(sp[0]), Y(sp[1]), Math.round(sp[2] * s), Math.round(sp[3] * s))} />
          )}
          {pc ? <MsMochi x={W - 72} y={mochiY} /> : <MsMochi x={X(109)} y={Y(198)} />}
          {d.bgm ? <MsDeck d={d} x={W - 200} y={deckY} open={() => go("bgm")} /> : null}
          {d.title ? <MsTtl d={d} x={pc ? W - 366 : 10} y={pc ? H - 43 : H - 103} w={pc ? 356 : W - 20} /> : null}
        </div>
        {on ? (
          <>
            <i className={"dim" + (talk ? " tkd" : "")} onClick={talk ? undefined : close} style={{ ...msAt(5, 5, W - 10, H - 10), opacity: talk ? (md ? 0.5 : 0.3) : 0.28 }} />
            {bg || (talk && away) ? null : <MsHalf d={d} c="brth"
              {...(talk ? (pc ? { x: -23 + (MS_HT[d.expr] || 0), y: 29, k: 1.4 } : { x: 9 + mid, y: md ? 80 : 50, k: 1.25 }) : pc ? { x: 24, y: 129, k: 1 } : { x: -14 + mid, y: 16, k: 1 })} z={talk && pc ? 1 : 0} />}
          </>
        ) : null}
        <MsHudL d={d} c={tk || (act && !pc && !bg) ? "off" : ""} />
        <MsHudR d={d} x={W - 168} c={tk ? "off" : ""} />
        <MsDock d={d} key={!pc && act ? "top" : "main"} x={!pc && act ? W - 168 : 13} y={!pc && act ? 98 : H - 61}
          on={act ? on : null} go={go} c={(tk ? "off " : "") + (!pc && !intro ? "mv" : "")} />
        {on === "two" ? <MsStatusWin d={d} x={wx} y={wy} close={close} />
          : on === "promise" ? <MsProm d={d} x={wx} y={wy} close={close} />
          : on === "bgm" && d.bgm ? <MsBgm d={d} x={wx} y={wy} close={close} />
          : on === "cmd" ? <MsCmd x={wx} y={wy} close={close} />
          : on === "secret" ? <MsSecret d={d} x={wx} y={wy} close={close} />
          : talk ? <MsTalk d={d} W={W} H={H} pc={pc} mid={mid} away={away} close={close} mind={setMd} /> : null}
        <i className="bx fr" style={msAt(0, 0, W, H)}><MsF b="frame" /></i>
      </div>
      <button type="button" className={"fold hit fd" + (act ? " off" : "")} style={msAt(Math.round(W / 2) - 33, H - 5, 66, 21)} onClick={() => { setOpen(false); setOn(null); setLv(false); }}>
        <MsI n="fold" x={0} y={0} /><MsI n="up7" x={13} y={7} /><MsX x={20} y={-3} w={38} c="ju ol" st={{ fontSize: 12, letterSpacing: 1, "--o": "#a53a63" }}>접기</MsX>
      </button>
    </div>, Math.ceil(18 * z) // 아래로 튀어나온 접기 탭 자리
  );
}

/* ───────── 값 정리 ───────── */

function msBool(v) { return v === true || String(v) === "true"; }
function msClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function msList(v) {
  const arr = Array.isArray(v) ? v : String(v == null ? "" : v).split(/\n|\\n/);
  return arr.map((t) => String(t == null ? "" : t).trim()).filter(Boolean).map((t) => {
    const parts = t.split("|");
    const done = parts.slice(1).some((x) => /^\s*done\s*$/i.test(x));
    return { text: parts[0].trim(), done };
  });
}
function msClock(t) {
  const m = String(t || "").match(/(\d{1,2}):(\d{2})/);
  let h = m ? Number(m[1]) : 0;
  if (/PM|오후/i.test(String(t)) && h < 12) h += 12;
  if (/AM|오전/i.test(String(t)) && h === 12) h = 0;
  return { h, hh: String(h).padStart(2, "0"), mm: m ? m[2] : "00" };
}
function msDate(dt, wd) {
  const m = String(dt || "").match(/(?:\d{2,4}\D+)?(\d{1,2})\D+(\d{1,2})/);
  const map = { 월: "月", 화: "火", 수: "水", 목: "木", 금: "金", 토: "土", 일: "日" };
  const ws = String(wd || "").trim().charAt(0);
  return { m: m ? String(Number(m[1])) : "", d: m ? String(Number(m[2])) : "", w: map[ws] || ws };
}
function msDday(v) {
  if (v === null || v === undefined || v === "" || v === false || String(v) === "null") return null;
  const s = String(v).trim();
  if (s === "미정" || s === "?") return "D-?";
  const n = Number(s.replace(/^D-?/i, ""));
  if (!isFinite(n)) return s;
  return n <= 0 ? "D-DAY" : "D-" + n;
}
function msKao(s) {
  return String(s == null ? "" : s).replace(/[\uFE00-\uFE0F]/g, "").replace(/[\uFF9E\uFF9F]/g, "\u2060$&");
}
// 마시로 이모티콘을 읽어 표정(반신·작은 얼굴)을 고른다. 못 알아보면 기본.
function msExpr(k) {
  const s = String(k || "").replace(/\s+/g, "");
  const has = (r) => r.test(s);
  // 눈물
  if (has(/[╥ಥ┬இ︿︵ŏ\u0325\u0329]|[-ー−]‸|T[^A-Za-z]?T|T[oωдA]T|QAQ|Y[_.]Y|[;；][ω∀_Д﹏][;；]|゜´Д?[`｀]?゜|╭╮|[ㅠㅜ]|つ[﹏_]⊂|•́[﹏_~]•̀/)) return "cry";
  // 활짝 (눈을 꼭 감아도 웃는 입이면 기쁨)
  if (has(/[>＞≧][▽∇∀ᗜᴗ◡ワωヮ]+[<＜≦]/)) return "joy";
  // 부끄러움: 빗금·볼 터치·얼굴 가리기·숨어 보기
  if (has(/⁄|〃|[/／]{2}|⸝⸝|,,|„|[/／ノﾉ][ω▽∇﹏_]+[＼\\ヽ]|[ω▽∇][ﾉノ]\)|^[|┃]|[|┃][ω・]|[>＞][^<＜]{0,3}[<＜]/)) return "shy";
  // 당황: 땀·휘둥그레한 눈·놀람
  if (has(/[;；]\)|[;；]|°[^°]{1,2}°|゜[^゜]{1,2}゜|⊙|◎|Σ|\|\||Д|ロ|□|@[^@]{1,2}@|O[_.]O|≧[﹏_]≦|💦|汗|[!！][?？]|[?？][!！]/)) return "panic";
  // 기쁨
  if (has(/✧|✨|♪|☆|★|٩|۶|و|ᗜ|▽|∇|∀|≧|ワ|ヮ|\^[oO0]\^|[ヽ＼\\]\(/) && !has(/[zZｚＺ]{2}/)) return "joy";
  // 미소
  if (has(/◡|ᵕ|˘|ᴗ|‿|´ω|\^_?\^|ᵔ|˶|꒳|♡|♥|[zZｚＺ]{2}/)) return "smile";
  return "base";
}
// 다음 취재 콘티: "콘티 p.3 재현 — 손 잡고 걷기" → 쪽 번호와 장면
function msPlan(plan, date) {
  const s = String(plan || "").trim();
  const pg = s.match(/p\.?\s*(\d+)/i);
  let txt = s.split(/\s[—–-]\s|—/).pop().trim();
  if (!txt) txt = s;
  return { date: String(date || "").trim(), page: pg ? "p." + pg[1] : "", text: txt };
}
function msData(p, me) {
  const v = (k, dflt) => (p[k] === undefined || p[k] === null ? dflt : p[k]);
  const clock = msClock(v("time", "23:41"));
  const weather = String(v("weather", "비"));
  const rain = /비|소나기|천둥|번개/.test(weather);
  const snow = !rain && /눈/.test(weather);
  const cloudy = !rain && !snow && /흐/.test(weather);
  const night = clock.h >= 19 || clock.h < 5;
  const steps = ["시나리오", "취재", "작화", "마감"];
  const stage = String(v("stage", "작화")).trim();
  const si = stage === "완료" ? 4 : Math.max(0, steps.indexOf(stage));
  const prog = msClamp(Number(v("progress", 62)) || 0, 0, 100);
  const bgm = String(v("bgm", "")).split("|").map((t) => t.trim());
  const todos = msList(v("todos", []));
  const count = Math.max(0, Number(v("researchCount", 0)) || 0);
  const expr = msExpr(v("mashiroFace", ""));
  return {
    hh: clock.hh, mm: clock.mm, hm: clock.hh + ":" + clock.mm, night, rain, snow, cloudy,
    dt: msDate(v("date", "10/29"), v("weekday", "목")),
    location: String(v("location", "덴노지 맨션")),
    si, steps, tag: ["구상중", "취재중", "작화중", "마감중", "마감 끝"][si],
    pose: si === 0 ? "think" : si === 1 ? "empty" : si === 2 ? "draw" : "sleep",
    ep: String(v("episode", 26)), no: (String(v("turn", "")).match(/\d+/) || [String(v("episode", 26))])[0], prog, done: prog >= 100 ? 14 : Math.floor((prog * 14) / 100),
    dl: msDday(v("deadline", 3)), rs: msDday(v("research", 2)),
    bub: String(v("bubble", "펜선|+3P")).split("|"),
    mFace: msKao(v("mashiroFace", "(╥﹏╥)φ")), expr, face: MS_FACE[expr],
    mStatus: String(v("mashiroStatus", "")), mOutfit: String(v("mashiroOutfit", "")),
    uName: String(v("userName", "당신")), uFace: msKao(v("userFace", "")),
    uStatus: String(v("userStatus", "")), uOutfit: String(v("userOutfit", "")),
    plan: msPlan(v("nextPlan", ""), v("nextDate", "")),
    todos,
    memo: String(v("memo", "")), summary: String(v("summary", "")),
    line: String(v("line", "")).trim(),
    me: /^(https?:|data:image)/i.test(String(me || "")) ? String(me) : "",
    title: String(v("title", "")).trim(),
    bgm: bgm[0] ? bgm : null,
    promises: msList(v("promises", "")).slice(0, 4), scene: String(v("scene", "")).trim(),
    material: String(v("material", "")).trim(), tmi: String(v("tmi", "")).trim(),
    phase: Number(v("phase", 1)) || 1, count,
    fu: msBool(v("userConfessed", false)), fm: msBool(v("mashiroConfessed", false)),
    dating: msBool(v("dating", false)), married: msBool(v("married", false)), broke: msBool(v("brokeUp", false)),
    quiet: msBool(v("researching", false)) || msBool(v("nsfw", false)),
    img: {
      draw: v("spriteDraw", MS_IMG + "dot-draw.webp"), think: v("spriteThink", MS_IMG + "dot-think.webp"),
      sleep: v("spriteSleep", MS_IMG + "dot-sleep.webp"), empty: v("spriteEmpty", MS_IMG + "dot-empty.webp"),
      effSleep: v("effSleep", MS_IMG + "dot-zz.webp")
    }
  };
}

// 훅은 React에서 직접 꺼내 쓴다(유니챗이 훅을 안 넣어 주면 "useRef is not defined" 오류가 난다). React에 없으면 유니챗이 넣어 준 것을 쓴다.
function msHook(n) { return typeof React !== "undefined" && React ? React[n] : null; }
function msState(v) { return (msHook("useState") || useState)(v); }
function msEffect(f, a) { return (msHook("useEffect") || useEffect)(f, a); }
function msRef(v) { return (msHook("useRef") || useRef)(v); }
/* ───────── 부품 ───────── */

function msAt(x, y, w, h) { return { position: "absolute", left: x, top: y, width: w, height: h }; }
function msU(n) { return (MS_ART[n] || MS_ART.x7)[0]; }
function msSZ(n) { const a = MS_ART[n] || MS_ART.x7; return [a[1], a[2]]; }
// 유니챗은 window·document를 대역으로 바꿔 놓는다. 대역으로 브라우저 기능을 부르면 "Illegal invocation" 오류가 나서, 진짜 쪽(globalThis, 화면에 그려진 요소의 ownerDocument)으로 부르고 안 되면 넘어간다.
function msCalm() { try { return !!globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }

function MsI({ n, x, y, s = 1, c, st }) {
  const z = msSZ(n);
  return <img src={msU(n)} alt="" draggable="false" className={"px " + (c || "")}
    style={{ width: z[0] * s, height: z[1] * s, ...(x !== undefined ? { position: "absolute", left: x, top: y } : {}), ...st }} />;
}
// 길이가 변하는 판: 왼쪽은 그림의 왼쪽부터, 오른쪽 r칸은 그림의 오른쪽 끝을 붙인다
function MsC({ n, r = 4, x, y, w }) {
  const z = msSZ(n), b = { backgroundImage: `url(${msU(n)})`, backgroundSize: z[0] + "px " + z[1] + "px" };
  return <i className={"cut " + (MS_SH[n] ? "sh" : "")} style={{ height: z[1], ...(x !== undefined ? { left: x, top: y, width: w } : {}) }}>
    <i style={{ ...b, left: 0, right: r - 1 }} /><i style={{ ...b, right: 0, width: r, backgroundPosition: "100% 0" }} />
  </i>;
}
// 글자 칸: 기본은 가운데, c에 l이면 왼쪽, rt면 오른쪽
function MsX({ x, y, w, h = 24, c = "", st, children }) { return <span className={"tx " + c} style={{ ...msAt(x, y, w, h), ...st }}>{children}</span>; }
// 늘어나는 도트 테두리 상자(그림 4배 → 1배로 나눠 그린다)
function MsF({ b, k = 12, lp = 0 }) {
  const q = k >= 12 ? 6 : k > 4 ? 3 : 2;
  const fl = MS_FILL[b];
  return <i className="bf" style={{
    borderWidth: `${k}px ${k}px ${k + lp}px`,
    borderImage: `url(${msU("v_" + b)}) ${k * 4} ${k * 4} ${(k + lp) * 4} fill/${k}px ${k}px ${k + lp}px stretch`,
    ...(fl ? { background: `linear-gradient(${fl},${fl}) ${q}px ${q}px/calc(100% - ${q * 2}px) calc(100% - ${q * 2 + lp}px) no-repeat border-box` } : {})
  }} />;
}
function MsPlate({ c, x, y, w, children }) {
  return <div className={"plate p" + c} style={msAt(x, y, w, 23)}><i className="bf" style={{ borderWidth: "0 14px", borderImage: `url(${msU("pl_" + c)}) 0 56 fill/0 14px stretch` }} /><b className="ol2">{children}</b></div>;
}
function MsClose({ x, y, on, k }) {
  return <button type="button" className={"rb hit " + (k || "")} aria-label="닫기" onClick={on} style={msAt(x, y, 20, 23)}><MsI n="br_pk" /><MsI n="x7" x={7} y={7} /></button>;
}
// 칸보다 긴 글은 옆으로 흘러간다
function MsTick({ t, c, st, sp = 30 }) {
  const o = msRef(null), m = msRef(null);
  const [w, setW] = msState(0);
  msEffect(() => {
    let live = true;
    const f = () => { const a = o.current, b = m.current; if (!live || !a || !b) return; setW(b.offsetWidth > a.clientWidth + 1 ? b.offsetWidth : 0); };
    f();
    try { o.current.ownerDocument.fonts.ready.then(f); } catch (e) { /* 아래 타이머가 다시 잰다 */ }
    const t2 = setTimeout(f, 800);
    return () => { live = false; clearTimeout(t2); };
  }, [t]);
  return <span ref={o} className={"tk2 " + (c || "") + (w ? " mq" : "")} style={st}>
    <span className="tki" style={w ? { "--w": (w + 28) + "px", "--d": ((w + 28) / sp + 1.6).toFixed(2) + "s" } : null}>
      <span ref={m}>{t}</span>{w ? <><i className="gap" /><span aria-hidden="true">{t}</span></> : null}
    </span>
  </span>;
}
function msUseCount(to, ms) {
  const [v, s] = msState(msCalm() ? to : 0);
  msEffect(() => {
    if (msCalm()) { s(to); return undefined; }
    let i = 0; const n = 16;
    const t = setInterval(() => { i++; s(Math.round((to * i) / n)); if (i >= n) clearInterval(t); }, ms / n);
    return () => clearInterval(t);
  }, [to]);
  return v;
}
function MsType({ t, full, done }) {
  const [n, s] = msState(msCalm() ? t.length : 0);
  msEffect(() => {
    if (full || n >= t.length) { if (done) done(); return undefined; }
    const k = setTimeout(() => s(n + 1), /[…,.?!]/.test(t[n - 1] || "") ? 120 : 38);
    return () => clearTimeout(k);
  }, [n, full]);
  const m = full ? t.length : n;
  return <>{t.slice(0, m)}<span style={{ visibility: "hidden" }}>{t.slice(m)}</span></>;
}
// 창문 시계의 도트 숫자: 가운데 x에 맞춰 놓는다(left면 왼쪽부터)
function MsHm({ t, x, y, left }) {
  let q = 0;
  const cs = [...t].map((c, i) => {
    const w = c === "1" ? 7 : c === ":" ? 5 : 12, l = q; q += w - 1;
    return <i key={i} style={{ ...msAt(l, 0, w, 18), backgroundImage: `url(${msU("nt")})`, backgroundPosition: `${-12 * "0123456789:".indexOf(c)}px ${i === 0 ? 0 : i === 4 ? -36 : -18}px` }} />;
  });
  return <span role="img" aria-label={t} className="hm" style={msAt(left ? x : Math.round(x - (q + 1) / 2), y, q + 1, 18)}>{cs}</span>;
}
// 작은 도트 숫자(원고 %, 스티커 개수)
function MsNu({ k, t }) {
  return <span role="img" aria-label={t} className="nu">{[...t].map((c, i) => <i key={i} style={{ width: c === "1" ? 6 : c === "%" ? 14 : 10, backgroundImage: `url(${msU(k)})`, backgroundSize: msSZ(k)[0] + "px 14px", backgroundPosition: `${-14 * "0123456789%".indexOf(c)}px 0` }} />)}</span>;
}
// 접은 띠의 바늘 시계: 시각을 각도로 바꿔 한 칸씩 찍는다
function MsHands({ d, x, y }) {
  const on = {};
  [[Number(d.mm) * 6, 12, [[0, 0], [0, 1]]], [(Number(d.hh) + d.mm / 60) * 30, 8, [[0, 0], [1, 0], [0, 1], [1, 1]]]].forEach(([a, ln, q]) => {
    const sx = Math.sin((a * Math.PI) / 180), cy = Math.cos((a * Math.PI) / 180);
    for (let t = 0; t <= ln * 3; t++) q.forEach(([i, j]) => { on[(Math.floor(19.5 + (sx * t) / 3) + i) + " " + (Math.floor(19.5 - (cy * t) / 3) + j)] = 1; });
  });
  return <svg width="40" height="40" viewBox="0 0 40 40" shapeRendering="crispEdges" style={{ position: "absolute", left: x, top: y }} aria-hidden="true">
    <path d={Object.keys(on).map((k) => "M" + k + "h1v1h-1z").join("")} fill="#2b2420" /><path d="M19 19h2v2h-2z" fill="#d02560" />
  </svg>;
}

function MsRoom({ d, w, h, ox, oy, s, sp, hop }) {
  const P = (x, y, W, H) => msAt((x - ox) * s, (y - oy) * s, W * s, H * s);
  const k = d.pose;
  const box = MS_SP[k];
  const clouds = !d.night && !d.rain && !d.snow;
  // 구름은 창문 높이로만 지나간다(방 바깥은 벽 색으로 막혀 있다)
  return <div className="room" style={{ ...msAt(5, 5, w - 10, h - 10), backgroundImage: `url(${msU(d.night ? "d_skyn" : "d_skyd")})` }}>
    {!d.night && (d.cloudy || d.rain || d.snow) ? <i className="ovl" /> : null}
    {d.night && !d.rain && !d.snow && !d.cloudy ? <i className="stars" /> : null}
    {d.rain ? <i className="rainy" /> : d.snow ? <i className="snowy" /> : null}
    {clouds ? [["sc2", 95, 60, 20], ["sc1", 78, 75, 6], ["sc3", 121, 48, 32]].map((q, i) => {
      const f = q[3] / 100, dist = w + 140, x0 = Math.round(f * w);
      return <MsI key={i} n={q[0]} s={2} c="sky" st={{ position: "absolute", left: x0, top: Math.round((q[1] - oy) * s) + 40, "--a": (-100 - x0) + "px", "--b": (w + 40 - x0) + "px", animationDuration: q[2] + "s", animationDelay: (-f * q[2]).toFixed(1) + "s", animationTimingFunction: `steps(${Math.round(dist / 2)})` }} />;
    }) : null}
    <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
      <img className="px" src={msU("room_w")} style={P(-36, 0, 397, 317)} alt="" />
      {sp ? <img className="px" src={d.img.empty} style={P(...MS_SP.empty)} alt="" />
        : <div className={"chibi " + k} style={{ "--u": Math.round(s) + "px" }}><img key={hop} className={"px" + (hop ? " hop1" : "")} src={d.img[k]} style={P(...box)} alt="" /></div>}
      {!sp && k === "draw" ? <img className="px eff" src={msU("eff")} style={P(177, 142, 10, 13)} alt="" /> : null}
      {!sp && k === "sleep" ? <img className="px eff zz" src={d.img.effSleep} style={P(188, 158.25, 11.25, 12.75)} alt="" /> : null}
      {d.night ? <i style={{ position: "absolute", inset: 0, background: "rgb(108,107,168)", mixBlendMode: "multiply", opacity: 0.62 }} /> : null}
    </div>
    {d.night ? <img className="px glow" src={msU("glow")} style={{ ...P(112, 86, 80, 80), mixBlendMode: "screen" }} alt="" /> : null}
  </div>;
}
function MsHalf({ d, x, y, k, z, c }) {
  return <div className="spr" style={{ ...msAt(x, y, 240 * k, 336 * k), zIndex: z }}><img className={"px " + (c || "")} src={MS_IMG + MS_HALF[d.expr]} alt="" draggable="false" style={{ width: 240 * k, height: 336 * k }} /></div>;
}
// 유저 그림: 실루엣을 늘 깔고, 프로필 사진이 있으면 그 위에 덮는다
function MsYou({ d, y = 0 }) { return <><MsI n="you" x={0} y={y} />{d.me ? <img className="ava" src={d.me} alt="" draggable="false" /> : null}</>; }
function MsMe({ d, x, y }) { return <><MsI n={d.face} x={x} y={y} />{MS_BLINK[d.expr] ? <MsI n="me_blk" x={x} y={y} c="blk" /> : null}</>; }
function MsEp({ ep }) { return <>제<em>{ep}</em>화</>; }
function MsDt({ d }) { return <><b>{d.dt.m}</b>月<b>{d.dt.d}</b>日</>; }

// 왼쪽 위: 만화 원고 컷 프로필 + 꼬리표
function MsHudL({ d, c }) {
  return <div className={"inl fd " + (c || "")} style={msAt(10, 10, 182, 80)}>
    <MsI n="pf" x={0} y={0} /><MsMe d={d} x={7} y={12} />
    <MsX x={68} y={4} w={48} c="l f12 ol" st={{ color: "#d02560", letterSpacing: 1, "--o": "#fff" }}>마시로</MsX>
    <MsI n="burst" x={120} y={-1} /><MsX x={121.5} y={1} w={58} c="f12">{d.tag}!</MsX>
    <span className="pips">{Array.from({ length: 14 }, (_, i) => <MsI key={i} n={i < d.done ? "pg1" : i === d.done ? "pg2" : "pg0"} st={{ animationDelay: 0.25 + i * 0.05 + "s" }} />)}</span>
    {d.done < 14 ? <MsI n="pen" x={55 + d.done * 9} y={27} c="nod" /> : null}
    <div className="tgs" style={msAt(4, 52, 178, 28)}>
      {d.dl ? <span className="tg" style={{ color: "#c62d5f" }}><MsC n="dl" r={24} /><b className="f12 ol">{d.dl}</b></span> : null}
      {d.rs ? <span className="tg" style={{ color: "#17637d" }}><MsC n="rs" r={24} /><b className="f12 ol">{d.rs}</b></span> : null}
    </div>
  </div>;
}
// 오른쪽 위: 가게 앞(달력 + 창문 시계 + 노란 이정표 = 장소)
function MsHudR({ d, x, c }) {
  const one = d.dt.d.length < 2;
  return <div className={"inr fd " + (c || "")} style={msAt(x, 10, 158, 80)}>
    <div className="gls" style={{ ...msAt(55, 21, 89, 29), backgroundImage: `url(${msU(d.night ? "wv_n" : d.rain || d.snow || d.cloudy ? "wv_g" : "wv_d")})` }}>{d.rain ? <i className="rn" /> : d.snow ? <i className="rn sn" /> : null}</div>
    <MsI n="shop" x={0} y={0} />
    <MsX x={8} y={11} w={38} c="cm">{d.dt.m}月</MsX>
    <MsX x={10} y={30} w={20} c={"cd " + (one ? "" : "l")}>{d.dt.d}</MsX><MsX x={31} y={30} w={14} c="hj" st={{ color: "#d02560" }}>{d.dt.w}</MsX>
    <MsHm t={d.hm} x={84} y={26} />
    <div className="pkw" style={msAt(114, 24, 30, 26)}><MsI n={d.night ? "h_mo_ni" : "h_mo_sk"} x={0} y={2} c="peek" /></div>
    <MsTick t={d.location} c="f12 ce" st={{ ...msAt(13, 54, 133, 24), "--f": "6px" }} />
  </div>;
}
function MsTtl({ d, x, y, w }) {
  const k = Math.max(16, [...d.no].length * 8 + 8);
  return <div className="ttl" style={msAt(x, y, w, 34)}>
    <MsC n="ttl" r={40} />
    <div className="ept">{[["제", 16], [d.no, k], ["화", 16]].map((q, i) => <span key={i} style={{ width: q[1], color: i === 1 ? "#d02560" : undefined }}><MsC n="t16" r={4} /><b>{q[0]}</b></span>)}</div>
    <MsTick t={d.title} c="ce tt" st={{ position: "absolute", left: 47 + k + 33, right: 12, top: 3, height: 24, "--f": "8px" }} sp={34} />
  </div>;
}
// 이퀄라이저: 막대 5개의 높이 변화 9장면을 아래로 늘어놓은 필름 한 장을 민다(매번 새로 그리지 않아 가볍다)
const MS_EQ = [[9, "#7fe0c6"], [16, "#ffd84d"], [12, "#ff9dbd"], [20, "#6fd0e6"], [7, "#7fe0c6"]];
function MsEq({ x, y }) {
  return <span className="eq" style={msAt(x, y, 19, 20)}><i>{MS_EQ.map(([h, c], i) => [h, h + (5 - h) / 3, h + (5 - h) * 2 / 3, 5, 9, 13, 17, 17 + (h - 17) / 3, 17 + (h - 17) * 2 / 3].map((q, f) => {
    const k = (f - i * 3 + 18) % 9; // 막대마다 3장면씩 앞서 간다
    return <u key={i + "_" + f} style={{ left: i * 4, top: (k * 20 + 20 - q).toFixed(2) + "px", height: q.toFixed(2) + "px", background: `repeating-linear-gradient(to top,${c} 0 2px,transparent 2px 3px)` }} />;
  }))}</i></span>;
}
// BGM 창의 막대 51개: 박자가 같은 것끼리 4장으로 묶고, 높이 4장면을 아래로 늘어놓고 민다
function MsVz() {
  const n = MS_VZ.length;
  return <div className="vz">{Array.from({ length: 4 }, (_, g) => <i key={g} style={{ animationDuration: 0.8 + g * 0.2 + "s" }}>
    {MS_VZ.map((h, i) => ((i * 7 + (i >> 2)) % 4 !== g ? null : [h, MS_VZ[(i * 7 + 11) % n], MS_VZ[(i * 13 + 5) % n], h - 3].map((q, f) => <u key={i + "_" + f} style={{ left: `calc((100% - 4px) * ${i / (n - 1)})`, top: f * 22 + 22 - q, height: q }} />)))}
  </i>)}</div>;
}
function MsCas({ x, y }) { return <span className="cas" style={msAt(x, y, 50, 33)}><MsI n="cas" x={0} y={0} /><MsI n="reel" x={12} y={11} c="rl" /><MsI n="reel" x={29} y={11} c="rl" /></span>; }
function MsDeck({ d, x, y, open }) {
  return <button type="button" className="dck inb" aria-label="작업 BGM 자세히" style={msAt(x, y, 190, 52)} onClick={open}>
    <MsI n="deck" x={0} y={0} /><MsCas x={7} y={6} />
    <MsTick t={d.bgm[0]} c="sg" st={{ ...msAt(70, 7, 86, 18), color: "#fff" }} /><MsTick t={d.bgm[1] || ""} c="f9" st={{ ...msAt(70, 24, 86, 12), color: "#7fe0c6" }} />
    <MsEq x={158} y={14} />
  </button>;
}
function MsDock({ d, x, y, on, go, c }) {
  const left = d.promises.filter((t) => !t.done).length;
  return <div className={"dk fd " + (c || "")} style={msAt(x, y, 160, 54)}>
    {MS_MENU.map((t, i) => <button key={t[0]} type="button" className={"bt" + (on === t[0] ? " on" : "")} style={{ ...msAt(i * 56, 0, 40, 50), animationDelay: 0.15 + i * 0.07 + "s" }} onClick={() => go(t[0])} aria-label={t[1]}>
      <MsI n={"bb_" + t[2]} x={0} y={0} /><MsI n={"k_" + t[0]} x={6} y={4} c="ic" /><MsI n={"lb_" + t[2]} x={-3} y={34} />
      <MsX x={-3} y={i === 1 ? 29.5 : 30} w={46} c="ju ol" st={{ fontSize: 12, letterSpacing: 0.5, "--o": t[3] }}>{t[1]}</MsX>
      {t[0] === "promise" && left ? <><MsI n="bdg" x={28} y={-4} /><MsX x={28} y={-7} w={17} c="ju ol" st={{ fontSize: 11, "--o": "#a3214d" }}>{left}</MsX></> : null}
      {on === t[0] ? <MsI n="hand" x={34} y={24} c="hd" /> : null}
    </button>)}
  </div>;
}

/* ───────── 창 ───────── */

// 창 바탕: 테두리 + 체크 무늬 + 위쪽 고리 + 제목판 + 닫기
function MsWin({ c, t, x, y, h, close, dl = 0, children }) {
  return <section className="win" style={{ ...msAt(x, y, 356, h), animationDelay: dl + "s" }} aria-label={t}>
    <i className="bx" style={msAt(0, 0, 356, h)}><MsF b={"w" + c} lp={2} /></i><i className="ging" style={{ backgroundImage: `url(${msU("g_" + c)})` }} />
    {[28, 44, 60, 76, 92, 259, 275, 291, 307, 323].map((q) => <MsI key={q} n="rg" x={q} y={-5} />)}
    {children}<MsPlate c={c} x={126} y={-9} w={104}>{t}</MsPlate>
    {close ? <MsClose x={337} y={-7} on={close} /> : null}
  </section>;
}
function MsPerson({ d, me, x, y }) {
  const row = (ic, alt, t) => <p><MsI n={ic} /><MsTick t={t || "…"} c="f9 fv" /></p>;
  return <div style={msAt(x, y, 164, 98)}>
    <MsI n={me ? "cd_me" : "cd_you"} x={0} y={0} />
    <div className="fc" style={{ ...msAt(10, 10, 36, 36), backgroundImage: `url(${msU(me ? "d_pink36" : "d_sky36")})` }}>{me ? <MsMe d={d} x={0} y={0} /> : <MsYou d={d} />}</div>
    <MsI n={me ? "po_p" : "po_s"} x={6} y={6} />
    <MsTick t={me ? "마시로" : d.uName} c="f12" st={msAt(56, 11, 100, 16)} /><MsTick t={me ? d.mFace : d.uFace} c="kao" st={msAt(56, 28, 100, 15)} />
    <div className="fl" style={{ borderColor: me ? "#ffc2d6" : "#b5e6f2" }}>{row(me ? "ic_fm" : "ic_fy", "상태", me ? d.mStatus : d.uStatus)}<i />{row(me ? "ic_sm" : "ic_sy", "복장", me ? d.mOutfit : d.uOutfit)}</div>
  </div>;
}
function MsStatusWin({ d, x, y, close }) {
  // 마시멜로는 원고 한 장에 한 번씩 뛴다. hs = 뛰는 횟수, ht = 한 번 뛰는 시간(초), h0 = 창이 다 뜬 뒤 출발하는 때
  const hs = Math.min(d.done, 13), ht = hs ? Math.min(0.26, 2.6 / hs) : 0, h0 = 0.3;
  const pct = msUseCount(d.prog, Math.max(0.4, h0 + hs * ht) * 1000);
  const [cf, setCf] = msState(false);
  const n = [...d.plan.text].length, td = d.todos.slice(0, 4), g = td.length > 3 ? 4 : 9;
  // 마시멜로가 서 있는 원고. 이름표와 퍼센트는 마시멜로를 비켜 선다
  const mx = 14 + hs * 23, tx = d.done < 4 ? mx + 32 : 17;
  return <MsWin c="p" t="상태" x={x} y={y} h={302} close={close}>
    <MsPerson d={d} me x={10} y={18} /><MsPerson d={d} x={182} y={18} />
    <MsI n="ms" x={10} y={122} /><MsI n="tagye" x={tx} y={128} /><MsX x={tx} y={128} w={80} h={15} c="f9">제{d.ep}화 원고</MsX>
    <span className="pct" style={{ right: d.done > 11 ? 360 - mx : 18 }}><MsNu k="nb" t={pct + "%"} /></span>
    <div className="pgs">{Array.from({ length: 14 }, (_, i) => <MsI key={i} n={i < d.done ? "bp_ok" + (i % 4) : i === d.done ? "bp_now" : "bp_no"} c="pg" st={{ animationDelay: (Math.max(0.1, h0 + Math.min(i, d.done) * ht - 0.12)).toFixed(2) + "s" }} />)}</div>
    <div className="mrun" style={{ left: mx, "--r": 14 - mx + "px", animationDuration: (hs * ht).toFixed(2) + "s", animationDelay: h0 + "s", animationTimingFunction: `steps(${Math.max(1, hs * 4)})` }}>
      <MsI n="mochi_happy" c="mhop" st={{ animationDuration: (ht || 0.1).toFixed(3) + "s,1.2s", animationDelay: h0 + "s," + (h0 + hs * ht + 0.2).toFixed(2) + "s", animationIterationCount: hs + ",infinite" }} />
    </div>
    <div className="pth">{d.steps.flatMap((t, i) => {
      const e = i === d.si ? <span key={t} className="now"><MsC n="now" r={4} /><b>{t}</b></span> : <span key={t} style={{ color: i < d.si ? "#27739a" : "#857058" }}>{t}</span>;
      return i ? [<MsI key={"a" + i} n="ar_r" />, e] : [e];
    })}</div>
    <button type="button" style={msAt(12, 211, 152, 80)} className="ppr" onClick={() => setCf(!cf)} aria-label="다음 취재 콘티 전체 보기">
      <MsI n="paper" x={0} y={0} /><MsX x={9} y={10} w={100} h={12} c="l f9" st={{ color: "#c62d5f" }}>{d.plan.date || "다음 취재"}</MsX>
      {d.plan.page ? <span className="pbg"><MsC n="pbg" r={4} /><b>{d.plan.page}</b></span> : null}
      <span className={"hw " + (n <= 8 ? "s1" : n <= 18 ? "s2" : "s3")}><span className="cl3">{d.plan.text || "아직 미정"}</span></span>
      {cf && d.plan.text ? <span className="cfull">{d.plan.text}</span> : null}
    </button>
    <MsI n="todo" x={174} y={214} />{[224, 247, 270].map((q) => <MsI key={q} n="rgh" x={170} y={q} />)}
    <div className="td" style={{ gap: g, top: 214 + Math.round((71 - td.length * 12 - (td.length - 1) * g) / 2) }}>
      {td.map((t, i) => <p key={i} className={t.done ? "x" : ""}><em><MsI n="chk" />{t.done ? <MsI n="ck7" x={1} y={2} /> : null}</em><MsTick t={t.text} c="f9 fv" /></p>)}
    </div>
    {td.length ? null : <MsX x={174} y={214} w={172} h={75} c="f9" st={{ color: "#857058" }}>지금은 할 일이 없어요.</MsX>}
  </MsWin>;
}
function MsBgm({ d, x, y, close }) {
  const lcd = (at, kids) => <div className="bx" style={at}><MsF b="lcd" k={4} />{kids}</div>;
  return <MsWin c="m" t="작업 BGM" x={x} y={y} h={160} close={close}>
    <div className="bx sd2" style={msAt(10, 17, 336, 54)}><MsF b="deck" lp={2} /><MsCas x={9} y={9} />
      {lcd(msAt(67, 7, 259, 38), <><MsTick t={d.bgm[0]} c="sg" st={{ ...msAt(10, 3, 239, 18), color: "#fff" }} /><MsTick t={d.bgm[1] || ""} c="f9" st={{ ...msAt(10, 21, 239, 12), color: "#7cc4b4" }} /></>)}
    </div>
    {lcd(msAt(10, 75, 336, 30), <MsVz />)}
    <MsI n="mochi_hp" x={14} y={118} c="nod" />
    <div className="bx" style={msAt(58, 115, 288, 32)}><MsF b="bs" k={8} /><MsI n="tl_w" x={-6} y={11} /><MsTick t={d.bgm[2] || "…"} c="f9" st={msAt(14, 1, 260, 30)} /></div>
  </MsWin>;
}
function MsStickers({ d, x, y, close }) {
  const got = MS_STK.map((t) => !!t[2](d));
  const [sel, setSel] = msState(Math.max(0, got.lastIndexOf(true)));
  const t = MS_STK[sel], ok = got[sel], n = got.filter(Boolean).length;
  return <MsWin c="p" t="둘의 스티커" x={x} y={y} h={136} close={close}>
    {MS_STK.map((q, i) => <button key={q[0]} type="button" className="skr" style={{ ...msAt(13 + i * 42, 19, 36, 36), animationDelay: 0.08 + i * 0.04 + "s" }} onClick={() => setSel(i)} aria-label={got[i] || q[4] ? q[1] : "아직 비밀인 스티커"} aria-pressed={i === sel}>
      <MsI n={i === sel ? "sl_on" : i < 4 ? "sl_s" : "sl_p"} x={0} y={0} />
      <MsI n={"st_" + q[0] + (got[i] ? "" : "_0")} x={4} y={4} c={got[i] ? "skg" : ""} st={got[i] ? { animationDelay: 0.3 + i * 0.09 + "s" } : null} />
      {i === sel ? <MsI n="hand" x={30} y={30} c="hd" /> : null}
    </button>)}
    <MsI n="skd" x={10} y={62} />
    <div key={sel} className="dsi">
      <MsI n={"st_" + t[0] + (ok ? "" : "_0")} s={2} x={18} y={66} />
      <MsX x={84} y={79} w={220} h={14} c="l f12">{ok || t[4] ? t[1] : "???"}</MsX>
      <p className="f9 wr" style={{ position: "absolute", left: 84, top: 97, width: 250 }}>{ok ? t[3] : t[4] ? t[4](d) : "아직 비밀이에요. 언젠가 붙을지도?"}</p>
    </div>
    <span className="skn"><MsNu k="nk" t={String(n)} /><em>/8</em></span>
  </MsWin>;
}
// 약속 칸 높이: 한 줄 24칸 + 사이 점선 1칸 + 테두리 2칸
function msProH(d) { const n = d.promises.length; return n ? n * 25 + 1 : 0; }
function msPromH(d) { const h = msProH(d); return 13 + (h ? h + 3 : 0) + 52; }
function MsProm({ d, x, y, close }) {
  const ph = msProH(d), mt = 13 + (ph ? ph + 3 : 0);
  const pb = { backgroundImage: `url(${msU("plb")})`, backgroundSize: "336px 101px" };
  return <>
    <MsStickers d={d} x={x} y={y} close={close} />
    <MsWin c="y" t={ph ? "둘의 약속" : "최근의 둘"} x={x} y={y + 151} h={msPromH(d)} dl={0.09}>
      {ph ? <><i style={{ ...msAt(10, 13, 336, ph - 6), ...pb }} /><i style={{ ...msAt(10, 7 + ph, 336, 6), ...pb, backgroundPosition: "0 100%" }} />
        <div className="pl">{d.promises.map((t, i) => <p key={i} className={t.done ? "k" : ""}><MsI n="ht7" /><MsTick t={t.text} c="f9 fv" />{t.done ? <MsI n="stamp_r" c="sm" /> : <i className="ho" />}</p>)}</div></> : null}
      <MsI n="meb" x={10} y={mt} /><MsI n="pola" x={16} y={mt - 3} c={"pol" + (d.scene ? "" : " blank")} />
      <MsX x={76} y={mt + 5} w={200} h={13} c="l f11" st={{ color: "#d02560" }}>최근의 둘</MsX>
      <MsTick t={d.scene || "아직 현상 전이에요."} c="f9" st={{ ...msAt(76, mt + 20, 262, 16), color: d.scene ? undefined : "#857058" }} />
    </MsWin>
  </>;
}
function MsCmd({ x, y, close }) {
  const [sel, setSel] = msState(3);
  const [sent, setSent] = msState(null);
  msEffect(() => { if (!sent) return undefined; const t = setTimeout(() => setSent(null), 2400); return () => clearTimeout(t); }, [sent]);
  const c = MS_CMDS[sel];
  const send = () => {
    let how = "manual";
    try { if (typeof sendMessage === "function") { sendMessage(c.cmd); how = "sent"; } } catch (e) { how = "manual"; }
    if (how !== "sent" && msCopy(c.cmd)) how = "copied";
    setSent(how);
  };
  const hh = (n, q, w, t) => <span style={msAt(q, w, 44, 14)}><MsI n={n} x={0} y={0} /><MsX x={0} y={0} w={44} h={13} c="f9">{t}</MsX></span>;
  const msg = sent === "sent" ? "보냈어요!" : sent === "copied" ? "복사했어요: " + c.cmd + " — 입력창에 붙여 넣어 주세요." : sent === "manual" ? "입력창에 직접 적어 주세요: " + c.cmd : c.tip;
  return <MsWin c="m" t="명령어" x={x} y={y} h={262} close={close}>
    {hh("tg1", 13, 15, "이야기")}{hh("tg2", 13, 91, "엿보기")}{hh("tg3", 223, 91, "기타")}
    {MS_CMDS.map((t, i) => {
      const onn = i === sel, col = i < 8 ? i : i < 12 ? i - 8 : i - 7;
      return <button key={i} type="button" className="st" aria-pressed={onn} style={{ ...msAt(11 + col * 42, i < 8 ? 32 : 108, 42, 54), animationDelay: 0.08 + col * 0.03 + (i > 7 ? 0.1 : 0) + "s" }} onClick={() => { setSel(i); setSent(null); }}>
        <MsI n={onn ? "sl_on" : i < 8 ? "sl_p" : i < 12 ? "sl_s" : "sl_m"} x={3} y={0} /><MsI n={"k_" + t.ic} x={7} y={4} c="ic" />
        <MsX x={0} y={40} w={42} h={12} c="f9" st={onn ? { color: "#1c7860" } : null}>{t.label}</MsX>{onn ? <MsI n="hand" x={33} y={21} c="hd" /> : null}
      </button>;
    })}
    <MsI n="band" x={10} y={170} />
    <div key={sel} className="dsi">
      <div className="cmh"><b className="f12">{c.name}</b>{c.info ? null : <span><MsC n="cch" r={4} /><b>{c.cmd}</b></span>}</div>
      <p className="f9 wr cmt" style={{ width: c.info ? 316 : 258, top: c.info ? 196 : 199 }}>{msg}</p>
    </div>
    {c.info ? null : <button type="button" className="go hit" style={msAt(286, 221, 52, 21)} onClick={send}><MsI n="send" x={0} y={0} /><MsX x={0} y={1} w={52} h={19} c="ju ol" st={{ fontSize: 12, letterSpacing: 1 }}>{sent === "sent" ? "보냄!" : sent === "copied" ? "복사됨" : "보내기"}</MsX></button>}
  </MsWin>;
}
// 비밀 창: 왼쪽 위 칭호(깃발 숫자 + 이름), 아래 책상 서랍에 취재 봉투, 오른쪽 위 TMI, 편지를 누르면 오른쪽 아래에 지금 그리는 화의 재료(material)
// 깃발 숫자는 이름 순서를 따른다: 1 들킴 / 2 그림 허락 / 3 모델 승낙 / 4 첫 취재(취재 1~2회) / 5 단골 모델(3~6) / 6 전속 모델(7~12) / 7 원고 공범(13~)
// 취재 0회일 때만 phase로 1~4를 고르고, 1회부터는 phase와 상관없이 횟수로 정한다. 자각(phase 5)은 번호를 올리지 않고 이름 뒤에 ?만 붙인다.
function msModel(d) {
  const c = d.count, n = c >= 13 ? 7 : c >= 7 ? 6 : c >= 3 ? 5 : c >= 1 ? 4 : Math.max(1, Math.min(4, Math.floor(d.phase)));
  return { n, name: MS_MODEL[n] + (d.phase >= 5 ? "?" : "") };
}
function MsSecret({ d, x, y, close }) {
  const [read, setRead] = msState(false);
  const mdl = msModel(d), over = d.count >= 13, mat = !!d.material;
  const n = mat ? Math.max(1, d.count) : d.count; // 봉투 수(재료가 있으면 적어도 한 통)
  const nx = over ? [62, 41] : [61, 66], nc = over ? 3 : 0;
  const ls = [...mdl.name], q = mdl.name.length > 5 ? 0 : 3;
  const tm = d.tmi || "오늘은 아무 일도 없었다. (아마)", tl = [...tm].length;
  return <MsWin c="s" t="비밀" x={x} y={y} h={228} close={close}>
    <MsI n="sbk" x={10} y={18} />{[34, 68, 102, 136, 170].map((v) => <MsI key={v} n="srg" x={170} y={v} />)}
    <div style={msAt(20, 19, 150, 36)}>
      <MsI n="sbd" x={22} y={8} /><MsI n="sfl" x={2} y={0} />
      <i role="img" aria-label={mdl.n + "단계"} style={{ ...msAt(7, 8, 12, 14), backgroundImage: `url(${msU("pn")})`, backgroundSize: "84px 14px", backgroundPosition: `${-12 * (mdl.n - 1)}px 0` }} />
      <div className="ttn"><MsI n="star" st={{ margin: `0 ${q}px 1px` }} />{ls.map((c, i) => c === " " ? <i key={i} style={{ width: 2 }} /> : <span key={i} style={{ width: c === "?" ? 12 : 16 }}><MsI n={c === "?" ? "t12b" : "t16b"} x={0} y={0} /><b>{c}</b></span>)}<MsI n="star" st={{ margin: `0 ${q}px 1px` }} /></div>
    </div>
    <div style={{ ...msAt(21, 56, 148, 144), overflow: "hidden" }}>
      <div className="ssc">
        <i className="flr" style={{ backgroundImage: `url(${msU("flr")})` }} />
        <div className="sdr">
          <MsI n="drw" x={8} y={22} /><i style={{ ...msAt(14, 28, 120, 3), background: "#a3dcea" }} />
          <div className="spl">
            {over ? <MsI n="heap" x={0} y={0} /> : MS_ENV.slice(0, Math.max(0, n - 1)).map((v, i) => <MsI key={i} n={"en" + (i % 4)} x={v[0]} y={v[1]} />)}
            {!n ? <MsI n="nilb" x={61} y={54} />
              : read ? <MsI n={over ? "opy" : "opw"} x={nx[0]} y={nx[1] - 11} c="sop" />
              : <><div className={mat ? "snw" : ""} style={msAt(nx[0], nx[1], 26, 19)}><MsI n={"en" + nc} x={0} y={0} />{mat ? <MsI n="newt" x={-9} y={-7} c="slt" /> : null}</div>
                {mat ? <span className="slt"><MsI n="hand" x={nx[0] + 18} y={nx[1] + 11} c="shd" /></span> : null}</>}
          </div>
          {mat ? <button type="button" className="slt" aria-label="편지 열어 보기" aria-pressed={read} onClick={() => setRead(true)} style={msAt(14, 29, 120, 69)} /> : null}
          <MsI n="dfr" x={5} y={6} /><MsX x={45} y={13} w={58} h={12} c="f9">취재 봉투</MsX>
        </div>
        <i style={{ ...msAt(0, 94, 148, 4), background: "rgba(43,36,32,.2)" }} />
        <MsI n="dsk" x={0} y={98} /><MsI n="mat" x={7} y={106} /><MsI n="bp_ok1" x={15} y={110} /><MsI n="bp_now" x={37} y={110} /><MsI n="pcl" x={51} y={121} /><MsI n="mug" x={91} y={108} />
        <div className="smo" style={msAt(112, 112, 28, 24)}><i style={{ ...msAt(2, 21, 25, 4), borderRadius: 3, background: "#f394b3" }} /><MsI n="mochi_idle" x={0} y={0} />{over ? <MsI n="lt1" x={-1} y={-19} /> : null}</div>
        <span className="sfx ol2" aria-hidden="true">덜컹!</span>
      </div>
      <MsI n="sfm" x={0} y={0} st={{ pointerEvents: "none" }} />
    </div>
    <MsI n="tmib" x={189} y={31} /><MsI n="tmi" x={186} y={28} /><MsX x={195} y={34} w={120} h={13} c="l f11" st={{ color: "#c62d5f" }}>오늘의 TMI</MsX>
    <i style={{ ...msAt(193, 51, 136, 0), borderTop: "1px dashed #cdb98f" }} /><span className={"stm" + (tl > 34 ? " s3" : "") + (d.tmi ? "" : " none")}>{tm}</span>
    {read ? <div className="scr" aria-live="polite" style={msAt(186, 106, 153, 93)}>
      <MsI n="crdb" x={3} y={3} /><MsI n="crd" x={0} y={0} /><MsI n={over ? "smy" : "smw"} x={8} y={3} />
      <div className="crh"><b className="f12">제{d.ep}화</b><span><MsI n="rtag" x={0} y={0} /><MsX x={0} y={0} w={30} h={13} c="f9" st={{ color: "#27739a" }}>재료</MsX></span></div>
      <p className="f9 wr">{d.material}</p>
    </div> : <><MsI n="dash" x={187} y={108} />{mat ? <span className="slt"><MsX x={187} y={108} w={150} h={90} c="f9" st={{ color: "#857058" }}>편지를 눌러 보세요</MsX></span>
      : <><MsI n="nil" x={249} y={128} /><MsX x={187} y={152} w={150} h={16} c="f9" st={{ color: "#857058" }}>아직 재료가 없다</MsX></>}</>}
  </MsWin>;
}

/* ───────── 말 걸기 ───────── */

// 연인 = 리본 두른 하트, 취재 = 크로키북
function MsLove({ d, x, y }) {
  const on = d.dating || d.married, wd = d.married;
  const cnt = [...String(Math.min(d.count, 999))], tw = cnt.reduce((a, c) => a + MS_TD[c][1] + 1, -1), k = tw > 26 ? 26 / tw : 1;
  let q = 0;
  return <div style={{ ...msAt(x, y, 146, 58), zIndex: 4 }} className="lovein">
    <MsI n={wd ? "lv2" : on ? "lv1" : "lv0"} x={0} y={1} /><MsI n="lvt" x={5} y={3} />
    <MsX x={5} y={5} w={32} h={13} c="f11 ol" st={{ color: "#fff", "--o": "#a53a63" }}>연인</MsX>
    <MsX x={8} y={24} w={68} h={16} c="f12" st={{ color: on ? "#c62d5f" : "#77604c" }}>{wd ? "결혼했어요" : on ? "사귀는 중" : "아직"}</MsX>
    {wd ? [["lvr", 46, 0], ["fl1", 8, 40], ["fl2", 1, 38], ["fl1", 67, 40], ["fl2", 74, 38], ["spk9", 71, 9]].map((v, i) => <MsI key={i} n={v[0]} x={v[1]} y={v[2]} />) : null}
    <MsI n="bk0" x={86} y={0} /><MsX x={92} y={11} w={40} h={13} c="l f11">취재</MsX><MsI n="bk1" x={91} y={24} />
    <span role="img" aria-label={d.count + "회"} style={{ ...msAt(108.5 - tw / 2, 30, tw, 15), transform: k < 1 ? `scale(${k})` : undefined }}>{cnt.map((c, i) => { const v = MS_TD[c], l = q; q += v[1] + 1; return <i key={i} style={{ ...msAt(l, 0, v[1], 15), backgroundImage: `url(${msU("td")})`, backgroundSize: "96px 15px", backgroundPosition: `${-v[0]}px 0` }} />; })}</span>
    <MsI n="bk2" x={116} y={28} />
  </div>;
}
// 취재 중에 '연락하기'를 누르면 반신 대신 영상통화 화면이 뜬다. 끊기 = 대화 닫기, 나머지 단추는 켜짐·꺼짐 모양만 바뀐다
function MsCall({ d, x, y, pc, close }) {
  const [off, setOff] = msState({});
  const sw = pc ? 186 : 170, sh = pc ? 420 : 362, k = pc ? 1.75 : 1.55, gp = pc ? 14 : 10, x0 = pc ? 12 : 10, by = sh - 42, hf = MS_HF[d.expr] || [0, 0];
  return <div role="group" aria-label="영상통화" className="spr cal" style={{ ...msAt(x, y, sw + 22, sh + 24), zIndex: 3 }}>
    <div className="scn" style={{ ...msAt(11, 9, sw, sh), backgroundImage: `url(${msU(d.night ? "d_skyn" : "d_skyd")})` }}>
      {!d.night && (d.cloudy || d.rain || d.snow) ? <i className="ovl" /> : null}
      {d.rain ? <i className="rainy" style={{ top: 60, opacity: 0.75 }} /> : d.snow ? <i className="snowy" style={{ top: 60 }} /> : null}
      <img className="px brth" src={MS_IMG + MS_HALF[d.expr]} alt="마시로" draggable="false" style={msAt(Math.round((pc ? -112 : -96) + hf[0] * k), Math.round((pc ? 62 : 58) + hf[1] * k), 240 * k, 336 * k)} />
      <MsX x={12} y={2} w={34} h={17} c="l f11 ol" st={{ color: "#fff" }}>{d.hm}</MsX><MsI n="c_sig" x={sw - 38} y={6} />
      <MsX x={0} y={21} w={sw} h={18} c="ju ol" st={{ fontSize: 15 }}>마시로</MsX>
      <MsI n="c_st" x={sw / 2 - 30} y={41} /><MsI n="mi_cam" x={sw / 2 - 25} y={43} /><MsX x={sw / 2 - 9} y={41} w={36} h={14} c="l f9" st={{ color: "#fff" }}>취재 중</MsX>
      <div className={"pip" + (off.cam ? " no" : "")} style={msAt(sw - 46, by - 58, 36, 48)}><MsYou d={d} y={12} /></div><MsI n="c_pip" x={sw - 48} y={by - 60} />
      {[["spk", "스피커"], ["cam", "카메라"], ["mic", "마이크"], ["end", "끊기"]].map((t, i) => <button key={t[0]} type="button" className={"cb" + (off[t[0]] ? " no" : "")} aria-label={t[1]} aria-pressed={t[0] === "end" ? undefined : !off[t[0]]} style={msAt(x0 + i * (30 + gp), by, 30, 34)}
        onClick={t[0] === "end" ? close : () => setOff((o) => ({ ...o, [t[0]]: !o[t[0]] }))}><MsI n={"vb_" + t[0]} x={0} y={0} /></button>)}
    </div>
    <MsI n={pc ? "ph_pc" : "ph_mo"} x={0} y={0} st={{ pointerEvents: "none" }} />
  </div>;
}
// 말 걸기: 상황 → 대사 → 속마음 (값이 빈 단계는 건너뛴다)
function MsTalk({ d, W, H, pc, mid, away, close, mind }) {
  const has = [d.summary && "상황", d.line && "대사", d.memo && "속마음"].filter(Boolean);
  const tabs = has.length ? has : ["상황"];
  const [st, setSt] = msState(0), [full, setFull] = msState(false), [dn, setDn] = msState(false);
  const last = tabs.length - 1, kind = tabs[st];
  msEffect(() => { mind(tabs[st] === "속마음"); }, [st]);
  const gt = (i) => { setSt(i); setFull(false); setDn(false); };
  const mindNow = kind === "속마음";
  const next = () => { if (!mindNow && !dn) { setFull(true); return; } if (st === last) return close(); gt(st + 1); };
  const say = (kind === "상황" ? d.summary : d.line) || "……";
  const bx = pc ? 176 : 10, by = pc ? H - 116 : H - 104, bw = W - 10 - bx, bh = pc ? 104 : 92;
  // 글이 길면 줄 간격, 그다음 글씨를 줄여 칸 안에 넣는다
  const tw = pc ? bw - 108 : bw - 36, row = Math.ceil([...say].length / (tw / 10.6)), sz = row <= 3 ? "" : row <= 4 ? "sm1" : "sm2";
  const ty = (pc && !away ? 29 : 24) - (sz ? 5 : 0);
  return <>
    {away ? <MsCall d={d} x={pc ? 14 : 18 + mid} y={14} pc={pc} close={close} /> : null}
    <button type="button" className="bx sy" style={msAt(bx, by, bw, bh)} onClick={next} aria-label="다음">
      <MsF b="say" lp={2} />
      <p key={mindNow ? "m" : st} className={mindNow ? "dimt" : sz} style={{ left: pc ? 86 : 16, top: ty, width: tw }}>
        {mindNow ? (d.line || d.summary || "……") : <MsType t={say} full={full} done={() => setDn(true)} />}
      </p>
      {st === last && (mindNow || dn) ? <span className="endl f9">닫기<MsI n="x7" /></span> : dn ? <MsI n="nx" c="nx" /> : null}
    </button>
    {mindNow ? <div style={msAt(pc ? 244 : 150 + mid, pc ? 44 : 8, 190, 88)} className="th">
      <MsI n="pf3" x={pc ? -34 : 66} y={pc ? 32 : 111} c="pf a" /><MsI n="pf2" x={pc ? -26 : 73} y={pc ? 34 : 100} c="pf b" /><MsI n="pf1" x={pc ? -15 : 82} y={pc ? 36 : 86} c="pf b2" />
      <div className="pf c"><MsI n="cloud8" x={0} y={0} /><p className={[...d.memo].length > 38 ? "sm" : ""}><span>{d.memo || "……"}</span></p></div>
    </div> : null}
    <MsLove d={d} x={pc ? W - 166 : W - 154} y={pc ? H - 188 : H - 178} />
    <div className="up" style={{ ...msAt(0, 0, W, 0), zIndex: 5 }}>
      <MsPlate c={kind === "상황" ? "s" : "p"} x={pc ? 254 : 18} y={by - 11} w={84}>{kind === "상황" ? "상황" : "마시로"}</MsPlate>
      <div className="tb" style={{ right: pc ? 34 : 24, top: by - 8 }}>{tabs.map((t, i) => <button key={t} type="button" className={"hit" + (st === i ? " on" : "")} aria-pressed={st === i} style={{ width: [...t].length * 10 + 14 }} onClick={() => gt(i)}><MsC n={st === i ? "tb1" : "tb0"} r={4} /><MsX x={0} y={0} w={[...t].length * 10 + 14} h={15} c="f9">{t}</MsX></button>)}</div>
    </div>
    <MsClose x={W - 32} y={12} on={close} k="up" />
  </>;
}

/* ───────── 접었을 때 ───────── */

// 카이로 띠: 제목이 있으면 위에 제목 줄, 노래가 있는 PC만 긴 띠(pc), 나머지는 짧은 띠
function MsBar({ d, W, pc, z, go }) {
  const e2 = pc ? 387 : W - 28, s2 = pc ? 235 : 211, pw = pc ? 58 : 50;
  const pill = (n, t, c, x, w) => <span key={n} className={"pil" + (t.length > 4 && w < 60 ? " tt" : "")} style={{ ...msAt(x, 25, w, 24), color: c, gap: t.length > 3 ? 3 : 5 }}><MsI n={n} /><b className="f12">{t}</b></span>;
  const chips = [d.dl && ["mi_clock", d.dl, "#c62d5f"], d.rs && ["mi_cam", d.rs, "#17637d"]].filter(Boolean);
  return <button type="button" className="gs bar" style={{ width: W, height: (d.title ? 26 : 0) + 59, zoom: z }} onClick={go} aria-label="상태창 펼치기">
    {d.title ? <span style={msAt(8, 0, W - 16, 26)}><MsC n="stp" r={36} /><MsX x={1} y={2} w={65} c="f12 epn"><MsEp ep={d.no} /></MsX><MsTick t={d.title} c="f12 ce" sp={34} st={{ ...msAt(80, 2, W - 16 - 86, 24), "--f": "8px" }} /></span> : null}
    <span style={msAt(0, d.title ? 26 : 0, W, 59)}>
      <MsC n={pc ? "bar_p" : "bar_m"} r={64} />
      <span className="bfc" style={msAt(9, 9, 34, 34)}><MsMe d={d} x={-1} y={-1} /></span>
      <MsX x={52} y={3.5} w={48} c="l f12 ol" st={{ color: "#d02560", letterSpacing: 1, "--o": "#fff" }}>마시로</MsX>
      <MsI n="st44" x={pc ? 127 : 111} y={6} /><MsX x={pc ? 127.5 : 111.5} y={3} w={44} c="f12">{d.tag}</MsX>
      {chips.length < 2 ? <MsI n={pc ? "pl1p" : "pl1m"} x={51} y={28} /> : null}
      {chips.map((q, i) => pill(q[0], q[1], q[2], 51 + i * (pw + 4), chips.length < 2 ? pw * 2 + 4 : pw))}
      <MsHands d={d} x={pc ? 190 : 166} y={6} />
      <MsHm t={d.hm} x={s2} y={6} left /><MsX x={e2 - 76} y={3.5} w={60} c="rt hj hw2"><MsDt d={d} /></MsX><MsX x={e2 - 14} y={3.5} w={14} c="rt hj hw2" st={{ color: "#d02560" }}>{d.dt.w}</MsX>
      <MsTick t={d.location} c="f12" st={{ ...msAt(s2 + 21, 25, e2 - s2 - 24, 24), color: "#c96485", "--f": "5px" }} />
      {pc && d.bgm ? <><MsCas x={411} y={9} /><MsTick t={d.bgm[0]} c="sg" st={msAt(470, 10, W - 30 - 32 - 470, 18)} /><MsTick t={d.bgm[1] || ""} c="f9" st={{ ...msAt(470, 27, W - 30 - 32 - 470, 12), color: "#1c7860" }} /><MsEq x={W - 57} y={17} /></> : null}
    </span>
  </button>;
}
function MsMini({ d, go, max }) {
  return <div className="mini" style={{ maxWidth: max }}><button type="button" className="hit" aria-label="상태창 펼치기" onClick={go}>
    <MsC n="mini" r={24} /><MsI n="mi_clock" x={6} y={4} /><b style={{ position: "absolute", left: 21, top: 0.5 }}>{d.hm}</b><b style={{ color: "#c96485" }}>{d.location}</b>
  </button></div>;
}
function MsMochi({ x, y }) {
  const [h, setH] = msState(0);
  return <button type="button" key={h} aria-label="마시멜로" className={"mch" + (h ? " jump" : "")} style={msAt(x, y, 56, 48)} onClick={() => setH(h + 1)}>
    <MsI n={h ? "mochi_happy" : "mochi_idle"} s={2} />{h ? <MsI n="hrt" s={2} c="fly" /> : null}
  </button>;
}
function msCopy(text) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
}

/* ───────── 설정 ───────── */

const MS_IMG = "https://mayumaro.vercel.app/img/status/";
// 반신 표정 그림 6장. 모두 같은 크기(960×1344).
const MS_HALF = { base: "half-base.webp", joy: "half-joy.webp", smile: "half-smile.webp", panic: "half-panic.webp", cry: "half-cry.webp", shy: "half-shy.webp" };
// 포즈마다 팔이 닿는 데가 달라서 조금씩 옮긴다. MS_HT = PC 말 걸기에서 대사 첫 글자를 가리지 않게 왼쪽으로(px), MS_HF = 영상통화에서 얼굴이 같은 자리에 오게(그림 240칸 기준)
const MS_HT = { joy: -6, smile: -10, cry: -18, shy: -8 };
const MS_HF = { joy: [-19, 0], panic: [24, -2] };
// 작은 얼굴(왼쪽 위·상태 창·접은 띠)도 같은 표정을 쓴다. 눈 뜬 얼굴만 깜빡인다.
const MS_FACE = { base: "me_shy", joy: "me_joy", smile: "me_smile", panic: "me_panic", cry: "me_cry", shy: "me_blush" };
const MS_BLINK = { base: 1, panic: 1, shy: 1 };
const MS_MODEL = ["", "들킴", "그림 허락", "모델 승낙", "첫 취재", "단골 모델", "전속 모델", "원고 공범"];
// 비밀 창 서랍 속 봉투 자리: 새 편지(가운데)를 뺀 11통까지 하나씩 쌓이고, 13회부터는 더미 그림으로 바뀐다
const MS_ENV = [[17, 35], [46, 32], [77, 34], [107, 37], [31, 51], [91, 53], [15, 68], [106, 70], [61, 49], [36, 77], [84, 79]];
// 크로키북 손글씨 숫자 0~9: [그림 속 자리, 너비]
const MS_TD = [[0, 11], [12, 3], [16, 14], [31, 7], [39, 11], [51, 10], [62, 6], [69, 10], [80, 7], [88, 7]];
// 도트 마시로 위치: 방 그림 기준 [x, y, 너비, 높이] (1268px 그림 = 317칸)
const MS_SP = { draw: [116, 120.25, 68, 95.25], think: [120.25, 119.25, 56.75, 101.25], sleep: [113.75, 134.25, 91.75, 81.25], empty: [122, 157, 54, 56] };
// 말풍선·말 걸기 단추가 붙는 머리 위치
const MS_HEAD = { draw: [157, 125], think: [154, 122], sleep: [168, 138], empty: [140, 166] };
const MS_MENU = [["two", "상태", "sk", "#1f7f9c"], ["promise", "서사", "ye", "#a8660c"], ["cmd", "명령어", "mi", "#1c7860"]];
const MS_VZ = [5, 9, 14, 8, 12, 18, 13, 7, 10, 16, 20, 14, 9, 6, 11, 17, 21, 15, 10, 13, 19, 12, 8, 5, 9, 15, 18, 11, 7, 12, 16, 22, 17, 10, 6, 9, 14, 19, 13, 8, 11, 16, 12, 7, 10, 15, 9, 6, 8, 12, 7];
// 둘의 스티커: [그림, 이름, 받는 조건, 받은 뒤 설명, 받기 전 안내(없으면 ???로 가린다)]
const MS_STK = [
  ["research1", "첫 취재", (d) => d.count >= 1, "첫 취재를 무사히 마쳤어요.", () => "취재를 한 번 마치면 붙어요."],
  ["research5", "취재 5회", (d) => d.count >= 5, "취재를 다섯 번이나 했어요.", (d) => "취재를 5회 채우면 붙어요. 지금은 " + d.count + "회."],
  ["research10", "취재 10회", (d) => d.count >= 10, "취재를 열 번이나 했어요.", (d) => "취재를 10회 채우면 붙어요. 지금은 " + d.count + "회."],
  ["research20", "취재 20회", (d) => d.count >= 20, "취재를 스무 번이나 했어요!", (d) => "취재를 20회 채우면 붙어요. 지금은 " + d.count + "회."],
  ["conf_user", "내 고백", (d) => d.fu, "마시로에게 마음을 전했어요."],
  ["conf_mashiro", "마시로의 고백", (d) => d.fm, "마시로가 마음을 전해 왔어요."],
  ["dating", "연인", (d) => d.dating || d.married || d.broke, "둘이 사귀기 시작했어요."],
  ["married", "결혼", (d) => d.married, "둘이 결혼했어요!"]
];
// 명령어: 이야기 8 / 엿보기 4 / 기타 3 순서. 문구는 기존 상태창 그대로
const MS_CMDS = [
  { ic: "romance", label: "로맨스", cmd: "!로맨스", name: "로맨스 사건", tip: "로맨스 사건이 일어나요. 무슨 일일지는 다이스가 정해요." },
  { ic: "trouble", label: "사건", cmd: "!사건", name: "일상 트러블", tip: "자잘한 일상 트러블이 생겨요. 다이스로 정해요." },
  { ic: "conflict", label: "갈등", cmd: "!갈등", name: "큰 갈등", tip: "※주의! 이야기 흐름이 바뀔 만큼 큰 갈등이 시작돼요." },
  { ic: "nextday", label: "다음날", cmd: "!다음날", name: "다음 날로", tip: "다음 날로 건너뛰어요. 그날 일은 다이스로 정해요." },
  { ic: "event", label: "이벤트", cmd: "!이벤트", name: "이벤트 날짜로", tip: "가장 가까운 이벤트 날짜로 건너뛰어요." },
  { ic: "camera", label: "취재", cmd: "!취재", name: "다음 취재로", tip: "다음 취재 장면으로 빠르게 넘어가요." },
  { ic: "fix", label: "교정", cmd: "!교정", name: "문체 교정", tip: "출력 문체를 다시 점검하고 바로잡아요." },
  { ic: "dice", label: "다이스", cmd: "!autodice OFF", name: "자동 다이스 끄기", info: 1, tip: "일정 턴 수마다 로맨스 다이스를 굴려 주는 명령어인 '자동 다이스'를 끄는 기능이에요. 입력을 시작할 때 /를 눌러 나오는 명령어 전문 맨 뒤에, 원하는 턴 수를 써서 보내 주세요!" },
  { ic: "memo", label: "리스트", cmd: "!리스트", name: "자료 수납장", tip: "마시로 방의 장난감 종류와 개수를 몰래 봐요. 장면에 이어 쓰려면 앞에 *행동*을 직접 적어 보내세요." },
  { ic: "diary", label: "비계", cmd: "!비계", name: "비밀 계정", tip: "마시로의 SNS 비밀 계정을 몰래 훔쳐봐요." },
  { ic: "note", label: "노트", cmd: "!노트", name: "메모 노트", tip: "마시로의 메모 노트를 몰래 훔쳐봐요." },
  { ic: "live", label: "실황", cmd: "!실황", name: "독자 반응", tip: "여성 독자 익명 커뮤 반응을 봐요. 이야기는 잠깐 멈춰요. Argon 이상 추천." },
  { ic: "lime", label: "메신저", cmd: "!메신저", name: "LIME 문자", tip: "LIME 문자를 시작해요. 보낼 내용은 [대괄호] 안에 적으면 돼요." },
  { ic: "shop", label: "야마존", cmd: "!야마존", name: "통판 선물", tip: "통판 사이트에서 마시로네 집으로 물건을 보내요. Argon 이상 추천." },
  { ic: "pocky", label: "포키", cmd: "!포키", name: "포키 게임", tip: "2026 포키데이 특별 미니게임이에요." }
];
// 아래에 그림자를 붙이는 판
const MS_SH = { dl: 1, rs: 1, ttl: 1, bub: 1, bar_p: 1, bar_m: 1, mini: 1 };
// 테두리 상자 안쪽 바탕색
const MS_FILL = { say: "#fff8dc", wp: "#fffaf3", wy: "#fffaf3", wm: "#fffaf3", ws: "#fffaf3", deck: "#8de8d0", lcd: "#27404f", bs: "#fff" };
// 그림: 이름 → [주소, 너비, 높이]. 작은 부품은 4배로 키운 WebP(무손실)가 그대로 들어 있다.
const MS_ART = {
  room_w: [MS_IMG + "room-wide.webp", 397, 317],
  ar_r: ["data:image/webp;base64,UklGRjAAAABXRUJQVlA4TCQAAAAvD8AGEA8wt9M8nPMf8FDQtg1TBuGPdjccIvo/AeQrQxzJhwA=", 4, 7],
  band: ["data:image/webp;base64,UklGRigBAABXRUJQVlA4TBwBAAAvP8VPED+gpm0k5rYjdvyZ/NoLDjUBQDC6yKuJZM49DzUBCEGCSSK2CKYr8G7zHwA4/SPtsViZf5BILGAI27aVp5BCCimkkMJViP8PcObdWRH9Z+O2kSNezvcBlduM13RGchqvqbP731siOV07/d13b43ldO30d9+9ZO7wH//xH//xH//xH//xH//x32yH/6qqttdUlcd/6PG2WE7d3nFcEvkH/d1M+hj/8R+buyf+d0/8x//uif/dE//xv3vif/fEf/zvniDWPfG/e+I//ndP/O+e+I//3RP/uyf+43/3BLHuif/dE//xv3vif/fEf/zvnvjfPfEf/7sniHVPc2D3hH/vkZeQzb3e7m/keeyRnJ5xO9Ld5XPc4rR4Aw==", 336, 80],
  bar_m: ["data:image/webp;base64,UklGRkgFAABXRUJQVlA4TDwFAAAv78g6EM+gJgBAxowgvzJepwqba2812EaS5KRfy7gJh2zwsd4mAxRFktRc8K/lFGADC/mVM8x//P9/uuzrH5o5+RstW7c0y/E8G3IQB3FRD/VRSJjScdSIZhzkq7GH+Uvht9DHMEiwbTduG2aeRyfxsP+dqqQAkqKqGMH/iOi/JDSSJEmSP52+cmuncq+kyJ6ZhdNs9u5MYjbwn1PrMgtJhhuSSZrNT0TcVs+eZGSB/xxbDyT3JB9ckczbkZx8NMmeZEQE/OfYyjt/RLkra1fBfw6tcueTyLt5bSv4D/47t9mRhP8caPth5PdlTqg/fu21RBL+c5j9c63Ow8n2PEcmkv3Oq+THrmzeZZOVO/jPOabv9sPI9qz6m1+1m7uXH8UWyzv4z0H2KEpueoCbYu5mQ5LLeV7lsXj8FYh8ftX+UR7NbXTzHvjPiaafVy3neW1TiWR/86tDtdjmR5Ht0wH8B8z00R2KuaiW8pzLHlfz+3QA/wEzfXUX4nxnkT+KTa7K+3QA/zn1tnunm1/Vo38UG1zl+3QA/zm31vc6w7b9Ood1umNEsHoiIvSVDZZIwn+OsSdRxudpM2YS6ij+fnRXqVOFqc38Ph3Afw69bf3zTeai+8jXO7S3Ekn4D7zRdcur7K1EEv5znI3pOsO26zqH9e7hQHJ5psrm3oFsnw7gP2CmzT0cI6JfERH29w7m9+kA/nPo/X6tcWiH7UjCfw6yZ1HG53kThyRl3TKrsjCxyffpAP5znI3pOsO2qURSftyPC0naW4kk/AfM6O5hLGztHej36eCnauA/cCUi4m+DRFKOVQL/gTHl95ykf5HlKiLsLt2c6SeLvoP/nFq/i9cZlkj+jVC+zrD5St/Bfw6uF1HG52UzZiI77pe/zuFVFrkX8xrdPh3IKnkH/znuONzkx986j2c9y+rao3mMnm6fDuTVfAf/OecqnKOHm/zYW7/xrD+fLFtOp7MnWem4N0+5j4iGzyFL2+eg/9it26cDeVXu4D8H2PiuM2x9znHrPZ6JpHys5y2j06vUmb7Um4vpz7Nt9+kA/nPSrdM5Lh/T9RrPdsrVMru+5sLCrycg05c9Sb1EEv4DZiIi2jhGRL/dMSL6Mf+cv0SZKpu1zmEfz0EvkYT/gJtlvM/7V6rI3ud9PX33ERGpmHJlx9Y57EciCf85yV5FGdt1hsnHaj2s2HiKkki+qiJb67D/TncPujGqI4liO6zX+Uj2eRoC/wE3smqZXf9s3jqHdexIwn8oTLPITFXfnfweGsti39Y57MuOJPwHxvRdHSOizTWF1ev02l9nmD1c53BHEv5znI3pOsO26zqH9cgfs957TtLu70fXp6/knS1c51C2TwfwHzhTv5I9il6d+ZW8q6tOJets4TqH8/t0AP85x95EGRv5WK2HFRvPLtLm60xeN7/Sd/XHpO6PQzJ/0c0hyvt0AP8hMd2kv+/zHG26vo5727fOoX4OAf85zsZ0nWHbVCLZ/lH6GpvyfLARE5g+7UjCf86y8X2fI9Od666HnfUbT512VT/f58jqd8rjw9xknc6z8/t0AP85xvSvdUzr5a3TuW7lxnMRaf99BrG/MbCTnd6OJPznHKvweoeTiudddf6jx3OxWf547M1j6nzc3pGE/5xk7y5JZPt0AP/Bf+dciST8B/+dcyWS8B/8d86VSMJ/8N852Y4k/Af/nXPtSMJ/XjF3J/CfU+sUEZNPdyT9zYXy/xfq4D+nVv66/BH9vQb4z7mVV76Ivp4//OfU8nf+XwKH/7xY7k7gP/gP/kOoAg==", 572, 59],
  bar_p: ["data:image/webp;base64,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", 736, 59],
  bb_mi: ["data:image/webp;base64,UklGRsIBAABXRUJQVlA4TLYBAAAvn8AuED9AqIFR5kr6qkkKE4YswIQkgvkfGQRQApGQCVhUWTWNNOR0yUCQbVPf8Zz3AdR1wNOQxLZn9gOsSJJsVcfCWjgWsDAWsHAs4J/T0z0zS0RzHx8R/XekNpIkOS6GzILsGaq6Z3nBGsmZskbyXXCW45d9ax/l4FK/7Kp1S98IuhYyuuSXSQvIUwaXcvkmYDW19pXClqqSXybtgrxIrndq4pfeDso1Nb26olxiu8kvHcvvv0bPosU72mZQ4hjVnc+f24aA4HmUm/1S655EN3uHGZ9+5opQXMO6PwEU/1zXICTeUbtoGrWTvgFqp/fcLM45z0xt+rlZ2LPEf3w+4z7oH5RdoP3ecBz3TtoPM9+g7OHudg7/3Tremb8PRvAzfC3PROSzaAesO8I1uJOYTKENd5FvIlAmn8i0RbgGT6K8l7JMnOj8d+z8OqzlGNaspHsiacNu7+RpVKnybKb+x8PmdU1FZv5HVjfvwF6CTP6PkU16HJ6pCS/1a8r8UhOcjywtRU+WzS9NkVHz18wvPanOXLk2Zn7pCiv1a2h+mZG0tBC2NptjhkqNqJpZNqS71iq/mVk=", 40, 47],
  bb_sk: ["data:image/webp;base64,UklGRsABAABXRUJQVlA4TLMBAAAvn8AuED9AqIFxIf303wTgrQaZgMX6Z/JTQwc/BQFAIHbZ5nU3gmybAg/nvg8A/38eCWuDhADyaIAVSZKtai1gAQvHAhaOhWNh/HN6umdmiWju4yOi/47URpIkx8WQWZA9Q1X3LC9YIzlT1ki+C85y/LJv7aMcXOqXXbVu6RtB10JGl/wyaQF5yuBSLt8ErKbWvlLYUlXyy6QdkBfJ8U5N/NLbQbmmpldXlEtsN/mlY/n91+hZtHhH2wxKHKO68/lz2xAQPI9ys19q3ZPoZu8w49PPXBGKa1j3J4Din+MYhMQ7ahdNo3bSN0Dt9J6bxTnnmalNPzcLe5b4j89n3Af9g7ILtN8bruveSfth5huUPdzdzuG/W8c78/fBCH6Gr+WZiHwW7YB1R7gGdxKTKbThLvJNBMrkE5m2CNfgSZT3UpaJE53/jp1fh7Ucw5qVdE8kbdjtnTyNKlWezdT/eNi8rqnIzP/I6uYd2EuQyf8xskmvyzM14aV+TZlfaoLzkaWl6Mmy+aUpMmr+mvmlJ9WZK9fGzC9dYaV+Dc0vM5KWFsLWZnPMUKkRVTPLhnTXWuU3MwsA", 40, 47],
  bb_ye: ["data:image/webp;base64,UklGRrwBAABXRUJQVlA4TK8BAAAvn8AuED9AJEDCQ/3/wUb3BkG2TYHGeuUTaFi8fxFNdDAhRECQbVPg4dz3Afy/ZELVDJRtgBVJkq1qLWABC8cCFo6FY2H8c3q6Z2aJaO7jI6L/jtRGkiTHxZBZkD1DVfcsL1gjOVPWSL4LznL8sm/toxxc6pddtW7pG0HXQkaX/DJpAXnK4FIu3wSspta+UthSVfLLpB2QF8nxTk380ttBuaamV1eUS2w3+aVj+f3X6Fm0eEfbDEoco7rz+XPbEBA8j3KzX2rdk+hm7zDj089cEYprWPcngOKf4xiExDtqF02jdtI3QO30npvFOeeZqU0/Nwt7lviPz2fcB/2Dsgu03xuu695J+2HmG5Q93N3O4b9bxzvz98EIfoav5ZmIfBbtgHVHuAZ3EpMptOEu8k0EyuQTmbYI1+BJlPdSlokTnf+OnV+HtRzDmpV0TyRt2O2dPI0qVZ7N1P942LyuqcjM/8jq5h3YS5DJ/zGySa/LMzXhpX5NmV9qgvORpaXoybL5pSkyav6a+aUn1Zkr18bML11hpX4NzS8zkpYWwtZmc8xQqRFVM8uGdNda5TczCwA=", 40, 47],
  bdg: ["data:image/webp;base64,UklGRogAAABXRUJQVlA4THwAAAAvQ8AQEAZGkSRFMoMJhOBfyg3b0585XrNCAmKQ/58M0AkEiBVnPszrvxq3bRxpTLupPiFhC0AmrG78l/0h7yl6gq0Zn6IL8lgrke+QLshjvJButKKqE3gHfoO4pypV//K9l/N5nyd6sUO8DnqBhbgxPbDFu8k272pz/Lsk", 17, 17],
  bk0: ["data:image/webp;base64,UklGRsoAAABXRUJQVlA4TL4AAAAv58A5EDdAJm1TKTU1/+eYitkgE7DYrYRO+h8iaIBMwGI5pBBIap805j8A/3dDZaoktMFBG0mONBSWQlE4CkehKSx/DJ9DvzT9aSP6z8Bt20bU7Zl3VLTpkM8MCZDG2HfJZ4ZvRjrplNcMXSeNk845zSDlSeq68wOvGVrPNp20/LdQsVmVgmHT8t8yCGQJsgRZgixBliAIFkEOXL6QJUhBlWyDvsO0Hnu1h+fsu2lah91z4HvUdVWyrKq1Mq4A", 58, 58],
  bk1: ["data:image/webp;base64,UklGRnIAAABXRUJQVlA4TGUAAAAvh8AZEA8wb/M/lvMf8HDUSJIjJYPiz7IY5J43deYb0f8J4P+sl92qBqpTymXNUOV6HTI3MDOV23XG3IGZ4d6u9AFX8nH4KzrjfRnB3OOOd1RWMDdqdqpXNOxQr4clqBrunvgFAQA=", 34, 26],
  bk2: ["data:image/webp;base64,UklGRrwAAABXRUJQVlA4TK8AAAAvd8AdEAaHjSQ5UTLESibEYzOwiaDBjzSL+Z8jyLYBmj/MDW5RggASlQgGGWmjTYYYpv+M3LYNIx9lt9t9+4ApkkVKyavRFU6Xq+1Z6QyZg6DSGS63rnSGw21XOnNN1+6QfQ0t4Vp0YnsG1baGppAsIOtquaEtPIuSIQg29IVrUVwQbMSMl87ir+Qidkxme58LIJBtTlPIFqtZbsSSBMHvAGPI9nfUFt7/DMTlKxADAA==", 30, 30],
  bp_no: ["data:image/webp;base64,UklGRkIAAABXRUJQVlA4TDYAAAAvT8AbAA/wYfNj319Xev7jAUoCoGFoQP+WNECxZ2ci+q+gbRsmRfA2EEx5C87ERFv+18fZvzI=", 20, 28],
  bp_now: ["data:image/webp;base64,UklGRmoAAABXRUJQVlA4TF4AAAAvT8AbAJUoiiSpsYJ/DwjBC794iZwdCEiIP+Zb4pASkqA5MFk9YP8nQGETtiPm+KEd1XngbeGDxv3k9Q5sO8FvH6bA28pPno/gQ7DtgH/9PbZt4ZM/j+DZDviPG20X", 20, 28],
  bp_ok0: ["data:image/webp;base64,UklGRo4AAABXRUJQVlA4TIIAAAAvT8AbAA5WkSQ7sYIOtOGObzSlV/vyeyw5cwIB4s+aQTfIAkx0hjK26LrSqf8TUACF2x/N+UeJwfJFIGfEmC8qeiBfzNdjwh9/TbOuVMYpXwRyRoz5oqIX8sV8HuMnBx5oVl+nPHiM7QnkjBhz4TzPE53aeir6IRfsmpnPR8Kfb3AX", 20, 28],
  bp_ok1: ["data:image/webp;base64,UklGRoAAAABXRUJQVlA4THQAAAAvT8AbAApWkSQ7sYIOtOGObzSlq/SIWy+/h0CA+LNm0A2yABOdoYwtuq506v8EDADh9d+m/7E0p2Qy5pj4Wcz8arxQrrJ40fs1I7I69xhoatl8zf0SylUxVmz9mOt/v3ZZvPwsZn41XijXWLzo0wHX9zewCw==", 20, 28],
  bp_ok2: ["data:image/webp;base64,UklGRoYAAABXRUJQVlA4THoAAAAvT8AbAA5WkSQ7sYIOtOGObzSlq62XH0vOnECA+LNm0A2yABOdoYwtuq506v8EFEDh9kdz/lGZYPmikDNqzBeJXsgXcx6EP/7qGyxfFHJGjfki0Q/5Yr4d5WeJUK2Ov8e6aNp5no/xCeczEinki1R4Qr6Y8yD8+QZ3AQ==", 20, 28],
  bp_ok3: ["data:image/webp;base64,UklGRnwAAABXRUJQVlA4TG8AAAAvT8AbAApWkSQ7sYIOtOGObzSlq62XYchJIED8WTPoBlmAic5QxhZdVzr1fwIqQLj/2dx+tNe7qTEoL79k5nfmxapX8uJ+HpX+8utalKYxzmz8kpnfmRerHsmLOyevZOZ13t5Y9Thz4n/bkv52g10A", 20, 28],
  br_pk: ["data:image/webp;base64,UklGRtwAAABXRUJQVlA4TM8AAAAvT8AWEDegEAAaJn+WZDKoPY1pqAlAgNFZS4HWhUzAYv3zyODWgw7mPwD8v1C03UYKU+Aqtt24EYVQEAVTMAVRCH8MWp7V5Wn8GdF/Nm7bSJKaYLVXt9kvyMEXKgeZ+Kw90Ei8fNbOaQJQMyhKE1CbQiOxgybV3BY0J9UYZmC15Aef3QOdzM9qe1Ps3Ts+B7vpDYGGz6a7wawM7qnVyYwZtLukby5UXbTDcGMGUhE3M27K4OL9FLU8zUBKxdqmQCS9T8u8ZzNzTr3Gznj/jQIA", 20, 23],
  bub: ["data:image/webp;base64,UklGRsAAAABXRUJQVlA4TLMAAAAv/8ImECdAmG001glP5v6nIRBIAtpfb4Jsm1EMatYn+/wH8H8mssBB20iSVBSWwlJYCsUf1P7f3UWnkiqi/0wYSZJSdweteBUOrc0w7qHNSCH2gHvY+eO4iEf+OFfTPPieYC/yB/cj7EX9V//Vf/Vf/Vf/1X/13/+QZLOv/LGOEfmwpfyxF8wriUjGN46/nu/479b4AXTsxx3vNWEwjyxCPZII98gh5COFsI8Ign/Uf9+TAAA=", 192, 39],
  burst: ["data:image/webp;base64,UklGRgoBAABXRUJQVlA4TP0AAAAv58AbECdAkG0z71EO4gSXEQgQvvwHKUCYbTR/kI3qNO49/wH4HqnRA6tGssJgAQu1UAvnXxXveKTvJUvSj4j+M3IbSVHqMjw1y9AvGElJZz6+94qcoOhizugk73H15l3fAJJjLgqrsJKVd5Xx6VdBHeu/iBREl+NjtpQyc7IleX8oKjc8aWYDUSZ7zNaeky27EboMwJaYeJpIGoMtPtElRZfbvC7sUn0SEltcqlcVW27zuvCHf67mixZ1elKQ2NLzvg2ZoLeo1v+RpHHXh5oJHy/Al/3w1ebMxPMw5mzOzMpllXe1P2bp8k1s6u6elL8vncTD8qRn7DheblkDAA==", 58, 28],
  c_pip: ["data:image/webp;base64,UklGRnQAAABXRUJQVlA4TGcAAAAvn8A1EB8gEEiS2R9xDYFAEtD+egsEklT2h1xIkDDY/9WA/woC2wBq47AkS96SVHlkmzaJ6P8ESBLjumwFHodq2Bq36aYFq2EtaX7/fVgLXsGkmudcTQGPQ9QsYTyppiypatKcLjsBAA==", 40, 54],
  c_sig: ["data:image/webp;base64,UklGRmYAAABXRUJQVlA4TFoAAAAvZ8AIEB8gECDM+B/wZkMgQAiS43+FQICwYt6m+Q/AX1UBg7aRHIXkkgzJ+3p1AET0fwL4l/lhLMHeVPqyes1k/bRvLQ2kUyqQNcc42tcrcaoHe4mDCIKMhwE=", 26, 9],
  c_st: ["data:image/webp;base64,UklGRjoAAABXRUJQVlA4TC4AAAAv78ANEA8wJLMyIGMZ8FASAA1DA/q3pAH6TE5E9H8C4CguU4aX+V1Vhpchg8sA", 60, 14],
  cas: ["data:image/webp;base64,UklGRh4BAABXRUJQVlA4TBEBAAAvx8AgEE+gGAAaKKu0E8ig716XyESURpLCvKR/SVfJ5xqwGAmAhDGsYCTjGEDXrnn+A4D/Wxi+6C3Ga7IwnSy5wFVtW1V1KljBClSwAhWsYIVd4daVc4CLPPbhK6L/jNxGUpRclncYFj4gSnSrKPkCOLsV4IrcUujWtMAWQOhegDXQnQzy68p9zd1YrvBgvTy6cn+DT2SYXBieKnMhY5njNcYUCk3ImsiHjGHKbWuZcsgYJkZ7gzpKIeOKMS7EFt7ot8YYczGMCr3yqbYUMq4YY47IFt55TuOZ95I9v7ff3bRtEdjmaiDAJf8veQW8lmOUDxWTAF8e3QKALfR34rUhrqVtGPUSW4iga0XYwh3/nQgA", 50, 33],
  cch: ["data:image/webp;base64,UklGRkwAAABXRUJQVlA4TD8AAAAvL8ENEBcgEEiyXHFkgUAS1/57CQSSoLdYev4D7h2YadsmJEOyWLvtmyL6PwFgTTiSqemRTFF/cthDjoQ1ORIA", 76, 14],
  cd_me: ["data:image/webp;base64,UklGRqAAAABXRUJQVlA4TJQAAAAvj8JhECdAkG0zyPnP4QLXEAgkAe2vN2G20djmLzKB+978B/B/JjGBUSRJkdoCFrCAhfKvapf3TUX0fwLyydBN964GZejC7gZ1+MLOBnUIg/7Tf/pP/+k//af/9J/+03/6T//pP/2n//Sf/tN/+k//6T/9p//0n/7Tf/pP/+m/S0UC4weSnS2BNnQhv/tawtBN944G", 164, 98],
  cd_you: ["data:image/webp;base64,UklGRqIAAABXRUJQVlA4TJUAAAAvj8JhECegoG0bppDKn9ndaJBJ29RsffebjAlICGf8XyjzHwD/a2mjAqNIkiK1BSxgAQvlX9Uu75uK6P8E5JOhm+5dDcrQhd0N6vCFnQ3qEAb9p//0n/7Tf/pP/+k//af/9J/+03/6T//pP/2n//Sf/tN/+k//6T/9p//0n/7Tf5eKBMYPJDtbAm3oQn73tYShm+4dDQA=", 164, 98],
  chk: ["data:image/webp;base64,UklGRjYAAABXRUJQVlA4TCoAAAAvJ8AJEDWoiSRJsXv+DXzEkNHMxI1J/ycAIO5Odk+qie5x9kwDYHeyewI=", 10, 10],
  ck7: ["data:image/webp;base64,UklGRjIAAABXRUJQVlA4TCUAAAAvH8AFEA8wUAM/fvMf8CALMJlB/pYZ7CuFiP4H0OsOzRbZNQc5AA==", 8, 6],
  cloud8: ["data:image/webp;base64,UklGRhQCAABXRUJQVlA4TAgCAAAv98JXEB8gECDM+W8wokNAQhjm/x8HJCAhDLXXLM1/AP4VFSS3kSRJkisZSpqS9qiqrOwrgI3tmYno/wTk/00Xn8fFwaXWonrDxTWtRXVmad12Qa1F9ULrrg4sa6eeWbc9aO10PHlcsjabRGujxtrsksdRpNZR9czabqzN1nbPVOuoTiGtZU1iPdB6fpNoLasDSOu2sd6sse47fqyd1tu1djp8rA/u6LE+uoPH+vCOvXLWqBfWnFOtKo8tKOPyXNFa1uqgtawzRavBOlCsJjtNtNrsNKlGO0qsVjtIrGY7Rqx2++XJari/5igniPWXOL46xY6ZoceXp9guzJen2CzMzGOSxF6ZQRI7Zb5BWa32C5TVbL8+We32l2XWbznijyd8fYrdMkOPqcckiZ0CM0hip8woiV0CM03sEThOEukPYLZPjihcQRdYATQjJVG51C7IoubBkyOJl4k9MC7mGSfHag8wL/uNKTYAM/OYOvHTgRk6cRufAczYiZvAdwJsAjN44hYwvgC7QN0CZvREbgEmsodHgHvAJHILMMMnCgsAmiS6AXAfGNkA5qiwAKAZP4nKtZpLuQFoZA9gEuUGYC5VrtW80cmRxOssK1wAaJLoDtCcKpxx1Cx7nbc7ObarnKu5lDuAWVQ5Vc2HnxxJPM+yAmccNTc9TQ8nx2ZVTlXT7slx9DRt/+cF", 190, 88],
  crd: ["data:image/webp;base64,UklGRh4BAABXRUJQVlA4TBEBAAAvV8JZEE+gkJEk5h2O76Wrwgt0E8WMJEENMEDjzzAge/1XTSMp0Ck4DecYG9h5TUBPPf9BQL59Tt5gB4mrI0iChXoRIQExgP+bVS2i/xPAoBZgFEmSlLYwFtYCFtYCKrGwFtYCFtYEx7eDmaAigg3bSIo85d09M/a6pMudDOViusKgOTNSsXzexM3yYziuxaWqXJrqSsK8bxV9GQ4ULE/GvG8VfRkOIiyvVlf70a0c/5/7wv/nvtr7MJgxHH8QCVWrNJucNeu4Dv/hP/yH/6BUmPFHyAzNsorwH2fDf8L/70J8Od+FwH+cDf8J/78L8eV8FwL/4T/8h//KoqGuzSJTIxGLQ7s9jmt5IhYvg+ZMGkYA", 150, 90],
  crdb: ["data:image/webp;base64,UklGRnAAAABXRUJQVlA4TGMAAAAvV8JZEBcgEEiC2d9iR4FAks/+JgMJBFIcynzPf0D1B0VtIzlDMiQX5717SUT/JyAJ3ZnmAqK6k0VEdShLiOpS9J/+03/6T//pP/2n//Sf/tN/+u9WEXqELKHQH2QRhe7MGgIA", 150, 90],
  d_pink36: ["data:image/webp;base64,UklGRlIAAABXRUJQVlA4TEYAAAAvD8AjAFATAAQTUSKN5BFoXZur/wIB4r9AhxAbOvpvNm0bNCdp3wBeACriBmITCf4+AUrEDSQIOMGBE+BF3EBsIsHfF8QD", 4, 36],
  d_sky36: ["data:image/webp;base64,UklGRlIAAABXRUJQVlA4TEUAAAAvD8AjAFATAATTXhddZBFiXZtLIECk+BHmzlP/+282bRs0J2nfAF4AKuIGYhMJ/j4BSsQNJAg4wYET4EXcQGwiwd8XxAMA", 4, 36],
  d_skyd: ["data:image/webp;base64,UklGRmQAAABXRUJQVlA4TFgAAAAvD8AhAVATAAnTv4lBrGEIbz5eOB0E2TY+JxrXqI4zhP7332zaNmhO0r4Rex8kpBvwCMyPv5PzTUm6AY/A/Pi7PN/0STfgEZgff/fPN4h0Ax6B+fE3uv4h", 4, 290],
  d_skyn: ["data:image/webp;base64,UklGRnIAAABXRUJQVlA4TGUAAAAvD8AhAVATAAlTwd8Q9rAK/QvwwukgyLaRuMEwZnKZqRNk2zgeZ0BjOcZQ+m82bRs0J2nfiO19kEC6AY/A/Pg74XxTSroBj8D8+Lv0fNM/6QY8AvPj7/7PNyjSDXgE5sffqOsfCgA=", 4, 290],
  dash: ["data:image/webp;base64,UklGRpAAAABXRUJQVlA4TIMAAAAvV8JZEBcgEEjyx5poHLFgMn+8dHoEAkn+LrOsNP8B/woUtG3klGRJHtj5IxH9R+K2jVIdvAcYjkqyHRGJ/LOkGeaENsSc0kaYn8FFUu/FCf8div8OxX+H4r9D8d+h+O9Q/Hco/jsU/x2K/w4leoe+g17I6jKOAZbVJS8DLKvLg0aYAAA=", 150, 90],
  deck: ["data:image/webp;base64,UklGRlwBAABXRUJQVlA4TFABAAAv98IzEF+gJgAIRg39Q3idsgiwVw01kaQwhJIe/wbQgQqGPlpAUSRJzfm3dIJyBt4ICRIG+78aAOD/33GYi6iHDRETzCRS9EipAoDgIJJcS4mFs4CFWIgFLGAhFrCAhbWAu/vk+L+tqy0S0X83biM5EiupaL3fvXuAFQHNsSLaAzjRHECBAD4nyvgmnE4PoDn2GtciAM1Rt2nKZFi1hgHNUQ0h051l230LUB3fvzwwxDy2flXPbahRQMB1qAGUT9VGW9p/X6F+T/Nt63/MqueX7b/231GC++/h2n/HiPafO/ffw7X/jhHtv/g/+L897b9r8/+/Pesy3qZ+3C9DjbsCcscw465O+Jye/51ilWnKfHz98Dg9e2tYfWRGsCzTXYFE8CxCe9zvQFKepWmOdTnTnaWpDrN14bxpjqrw3TTHTiE526Y5dgrVMdMcvBcz6WE=", 190, 52],
  dfr: ["data:image/webp;base64,UklGRrgAAABXRUJQVlA4TKwAAAAvJ8IVEEegkI0kaP2dFmMF7j+JOw0yAYtFkFF0CZw+RAIQFvifTTJC1kTzHwD+f4zXTMTZJrolCxi0jeRoKByFp/AUnsJSOApHIcS/X5NqRP8nQAnm8yrilgPc56FnAO6X0CsA91sY/VENWxE4qiG0IGCRJbkWWWg9wCILW3IhLmaw/Neh8T4d3rdxqV3+K5A9ua2RBCGyJDdEFqTWQ4K45D3otO2QqIa63GoA", 138, 22],
  dl: ["data:image/webp;base64,UklGRggBAABXRUJQVlA4TPwAAAAvh8EbEEdgEACSOEIKLZREcohhhzXMtG1jCAVZzr2HZGoCIGFoQf8U/ESwg9eM4PwHwP+fRBbUC5ejiVvgILLduBEFUQgFUTAFUwgFURDu1Dp62clvMxPRfzZuGzmSGu1e7PILKFGVpiyyEME//7bXpXvblckGVW2y4gqzbVBkm6xmWCKuNqjaBvlwjgd4BJbISqRNWDThy69dOLNAlOOruooZB5qhnBaqWqt994F3RLI9RPhAO8zM+CcuO2QuMPgTIBFHzPjain6eO6tKIZze43j2XTXKieO5b5kYh8jFC8Q5ecz2X8je8YSLaYsofMy8MAWRTVoiKHGHkAA=", 98, 28],
  drw: ["data:image/webp;base64,UklGRh4BAABXRUJQVlA4TBIBAAAvG8J1EEegKAIhSFEjsAj+CuyRxUwEQiLIJIfWGjjzjz8ratsGKn9ABXNsCAag2mv+A4DJn9Zf1ccv2RKDogjRtA3U9v+bOzsX0X+FSRsw3X0FLLYd4rqTBM5qW5uxW0EFFXRSgQi6qKCCCiroMP+cvmFHBMO2bRwhA3yvAhfoMqTIOlX6zQKmnMxmreYsc0HrU2fcrVeZNh+mWa/1C1sf6s91/oP9Qvmf0nwbthv7N52f5fecr38Xw38Xw/92Y0oXw/92w38Xw38Xw/+mw38Xw38Xw/+mw38Xw38X80PfdPjfbvjvYvjvYvjfdPjvYvjvYvjfdPjvYvjvYn7omw7/2w3/XQz/XQz/m84PmYvhf7sJ", 135, 118],
  dsk: ["data:image/webp;base64,UklGRp4AAABXRUJQVlA4TJIAAAAvT8ItAC9Alo3kvx3fbQ9wDK9BJm0TWfWvaf+UBiDAXOzs1enmP/4XZVJbEEBBI6kRFrCABSzUQv1b4t+I/qtp24BpCPRdCP54QsYTej7xxhOOd5jFx0fjCe+IT+4uQwFu3xUfH2Uo/O+/Cu93Bbh9V3x8lKHwv/8qvN8V4PZd8fFRhsL//gv/f1dg9LvC/9+VAw==", 148, 46],
  eff: ["data:image/webp;base64,UklGRvgAAABXRUJQVlA4TOwAAAAvJ8AMEHATSZIjLX+/AByQV/bTOEmjJk7fjD3/jNpGktSSaQysY3Espd3X3APRTW3bUvMrqFGBBERQzhULD6MCWjRAkjJCstLHAW0mBZuR2zaOxOO0rZ9oIhxCpwghhBI1EVbqiAoRQsh8EV1VT5QrWl6im+qIepGVbqL5IbJCL+WPFg1/Wi6abxoPmk7qf0QP5W57iFYRQkhMobtoULzjpB1CraLYgHbFd1pDZIU6kRVKVUMUKZpfWo+tn23+yMprpnGnaaNaord+H/p/abqJEELoVOIOoUyEEDLeRJvi30naKfQU/UWxSqmJAA==", 10, 13],
  en0: ["data:image/webp;base64,UklGRrYAAABXRUJQVlA4TKoAAAAvZ8ASEAoHkSQpkpkTdKLPxhnBx+H5iH5eIMw2ApriiO91BiMIIFGJNL4JFhng/jNyG0lRcswyww9KKWWA9JZSCmbw7dTTStcVO+blar+6tHTSdcKPepWmfO22DBhCE12W2PXiG47wKe5YpOtFG5Co9E/yMYcn9jReIr8MuoYrtlRM8g1YzNqgDV9iEn0mAhg35QY0rtIGNu6+H2jpfW3zOP8FsWOy6YWOAg==", 26, 19],
  en1: ["data:image/webp;base64,UklGRrAAAABXRUJQVlA4TKQAAAAvZ8ASEAaHsW27VDNKVpHRVz5X5uCHfQUCRJBF1wIICYgr/ldf3NF/Rm7bOJKPmj7b9wcABew+AJ4Ru+Z3G52rd5SZmUMH1e0uOif/AFC1PwfgIbHatpfMzNj5SKy2OxZ1XuqMZFbWV9PHnJ8sV/o8E49hnvOVZWrZ82fsPAdgGer8ZRulz0Qes74CMJpVo85sVs/7QJm7z7PNcf4Lekdtu491AA==", 26, 19],
  en2: ["data:image/webp;base64,UklGRrYAAABXRUJQVlA4TKkAAAAvZ8ASEAY2sW3FMRNBiE6HlXjY//6LDzQvBNk2QFMc1clmcCIBkisuZaaVGUb7z8htJEXJMcsMPwCAjaQXAGoG384/rXRda0dXAP/jsaWTrlPtoOtFU772LkMNoYkuS+x68a2O8CnuWKTrRVshUemf5GOunthTCyK/DLpWV2yphUm+FRazNmirLzGJPhMVGDflVmhcpa3YuLse6Jreuc34/BcEgN2mt3QAAA==", 26, 19],
  en3: ["data:image/webp;base64,UklGRrYAAABXRUJQVlA4TKkAAAAvZ8ASEGAUSZKUFYMvhPLFDCruuYeICvgQCFD0x0WXcwGZgMWiyCOaUzh1zD8jt5EUJccsM/xggMsp2t4BLpmht/3fVrmu7Fj0y3sG27Odcp3YIddLpn7tXgaGyCSXpXa99MYRPdUdi3K9ZAOJy/xkH3M8iad5LdSXwde4EkvzOqTewBI2hmx8qUnymQgwadoNNKnKBpt0/wcWvb3fNu/5L8iOtdtedAwAAA==", 26, 19],
  fl1: ["data:image/webp;base64,UklGRnIAAABXRUJQVlA4TGUAAAAvI8AIEAY1kSRFZpCGLVSeg7vaJ1liEAgkQPv7bJJAgFhx7MKFt/4rctu2kY4Z3X3EA1eAYg5gHr89BvUcsiAxSx7KZW9bArPwz6ZE5eebBaZwZkxeFojlhDLx3hqC7zGL6/x7DwA=", 9, 9],
  fl2: ["data:image/webp;base64,UklGRm4AAABXRUJQVlA4TGIAAAAvI8AIEAZGkWTVMYN/ERhAEuSz+95lc5585V9AQlyxx//c0X9Fbts20jGju49AHBCLOYh5/Lf7Yj2HLEyspQ/lMgesiln0z2bV6s83C03xzAG+LJCWAJn03pqi7zGLz/n3AA==", 9, 9],
  flr: ["data:image/webp;base64,UklGRkYAAABXRUJQVlA4TDkAAAAvX8AXAFAcSUqUf5YEwBvUiYB9eVf/CbJt/Mdyl1uUo/8TEJf3yb+ZAGDu1f5n6FvybywAmHu1/xMA", 24, 24],
  fold: ["data:image/webp;base64,UklGRpIAAABXRUJQVlA4TIUAAAAvB8EUEAZWkW21MYOKmImyCIsaevl7/QEE2TZA477eFUoQQKKSW0b7bLPH/Vfbtg0jjakPJAecqSHA9EyVEW7xNzCtIblgPfYpuNaQXLAegzkkF8xjsIe2/2z/2V3wTPCVD6IPfZ+ptwjfXnLB+DYM/phcMA7BHZML1kLwxmQCPPw5FBEOAA==", 66, 21],
  g_m: ["data:image/webp;base64,UklGRkQAAABXRUJQVlA4TDgAAAAvP8APABdwfX6BQOJP2wYLCZL/e0ma5j9s2SIXYIjofzjIhCFWUkpBnd6ImAAIing809+d/s70Nw==", 16, 16],
  g_p: ["data:image/webp;base64,UklGRkAAAABXRUJQVlA4TDQAAAAvP8APACCaMPn/UqvZB4ZZBAFB8X90CAmS/0tJJg/0X0yasAKeZsgjFxp0V02gfXfd/3cI", 16, 16],
  g_s: ["data:image/webp;base64,UklGRkQAAABXRUJQVlA4TDgAAAAvP8APABcgEEj8lXuQx/8LCZL/e+k6/6HJBjJpm5qMyZndG9H/qIIq+AvbBtv2twqq4C9sG2zbXw==", 16, 16],
  g_y: ["data:image/webp;base64,UklGRkIAAABXRUJQVlA4TDYAAAAvP8APACCaMPn/VpvRB4ZZBIUAAiD+zo1AIPH3ymKMBfovJk1YAU8z5JENDbqrJqB9d93/dwg=", 16, 16],
  glow: ["data:image/webp;base64,UklGRm4BAABXRUJQVlA4TGIBAAAvP8FPECcw3PM/jFMR8IgIB20jSdJSaApLYSgsf1hfd11Jqfsi+u8EkiRFyjZ9pOFhd/VmL3//vUnV7eRLtSVTqj1JUqNJkBpPdpRMUqOkkhclGb5eq+230lFSovPaiUsTouvayUv50m4qJTH2sVCn2dQKX3pNseTELhHmXqGty/QXvpTbepTekg5Pj00cypDVlhTQbGolB/rafOFN6ew1kp6TU2KNJSXmzj5O03dyZjw79vwQf6p3heN2Zu4MfCneFY5H6bgz5MHU2Z0n58nxOP8v+fvcgjd/n9vy5u97Nd78/a6AHn+/W+LN3+9KafL3u/UE8Pe/Ipr8/a+SN3//K+fG37gVzPkbV4g4f+Oq0eVvXEmS/I2ry5y/ccXp8jevAkf+5m2hzt+8WnT5m1eQLn/zqtLlb15puvzNq8+Wv3VF0OVvXSVs+Vu3DV3+1q1Elr91e7Hlb91yYNnL33/vURs=", 80, 80],
  h_mo_ni: ["data:image/webp;base64,UklGRpQAAABXRUJQVlA4TIcAAAAvd8AZEAZFkSQ1BvD/RRSCeF3lI0eBQOKwP9ouCQQStcF3q/+K3LZt5GNmd9/wrlMKRVb/AceVQZUGBKu0M/bHya/SR9DGKVulndG36ZraGT2bDdM8Qt5my9Q30P+U9P7aHh0brQdef3RTJ2BG/UM0EH3v0vc33neHQJKe6f//2xK/9/PRlwcA", 30, 26],
  h_mo_sk: ["data:image/webp;base64,UklGRpQAAABXRUJQVlA4TIcAAAAvd8AZEDUoiiSpkYhEDOKB11U+chQIEFIVO/EgJCBTPsiG6b8it20b+ZjZ3Te865RCk9V/wHFlQJUWCFZpZ+yPk1+lj6CNU7ZKO6Nv0zW1M3o2G6Z5hLzNlqlvoP8p6f21PTo2Wg+8/uimTsCM+odoQPS9S9/feN8dAkl6pv//b0v83s9HXx4A", 30, 26],
  hand: ["data:image/webp;base64,UklGRmQAAABXRUJQVlA4TFgAAAAvM8ANEB8gECDMiPMfYEMgQAjyH2GKQICw4tix+Q/AX1UBozaSHBXJJlkkd/fybXpH9H8CAJSnvZi4NzpCoj3pTezHxFwae3rYDw6Bd9IRXklf5bIzvKQj", 13, 14],
  heap: ["data:image/webp;base64,UklGRqYMAABXRUJQVlA4TJkMAAAvT8JvEM/BNgAAItnGaOv/k2y73nBb27Zp7fEy20W4DVX9cjPTd2SDcW3bZmLbY/eQWtJ0KvDQ9vsE2TY1mj/GiR7/H/3GpscvxwAfbg8OE34NFodFy5gRlG3ww0eAiAYJAefZgm18QXvZPZHKVwMxwCft6vwwvHtYCHoV+fAKbwDXCvu/1e9+fsCiCR981KwXj8KocJEBfyyqBFbkHrkTygkWqWxP2ErVMjzgtcryPZzNSpMAAKwkzSb8HNqBgoD3dr2J/Ly4gYIAtokkaZmZ4fiWmen/L0tGsixneufAXRH9hwTZNljp3uWdIuH+KZ4QsvzxrxM3/7H5j81/bP5j8x+b/9j8x+Y/Nv+x+Y/Nf2z+Y/Mfm//Y/MfmPzb/sfmPzX9s/mPzH/8zxXvg/iO8l/kOiLn0O/yL4leJE28pJw5P2ewHgehXmYFfgccG8RoQHwbXLaP4fvdvwOtZfn1cQw8dHzwGxFwQa0nEu5THgVPaDwDumbXvTW/ba238E0AtVsp9dCwkJpAv33ybP+ff/QI44BnKdT2NftS9G/v3JOW85gQkauXmeeYv7128lljq89DqjftlQvf0muDejf0b4/Ug12JJz0Xrg/Bxa69/zwN5LBXHvvcDoMbT70Pm4PEv9xIHajpyEk9Bu38tTsqB2p4C2Kh5Ovc8XYwbgz7/ol+45IEnl9y4thea1O9w9ND8no49oMUwxTFmmZpfYi0h2Yjx3Bop1vY3AL2Vq/PcGLMX6DEDrPTl+WgwfoYvd+/9H18o65Dzbx6x5/z4CPT2CWI8ojyeppZAv8PRIYWcpzVtHf/G9yaMPdv4MWRNnyC+z/0J8Ho6B97mr/2d1KI+F36vmKdf6nc4OsVQc5rPv9447UugCSn6MD2LefI4an/E0SaGim3jHPD6PP71XdP00QGJcg28TzFeL80LLJv5PF//B/fsi8E4xqiPQdf5V79nRK2klZlWdtj2vw70SC8lYgL9DkeHGGqsIZ4PxuDjtevFUnEMWM/FA3MMFHhrcGZwY/D0oO5fXeNl1ddxDqh7DDWE1o7Ox1K9c1Rzf8Jz0bxz3EZPClM7kILEhHeBXPt78MnglPodfoKazLj9H0Nf56smluoBlgd6xN8nKE4BeHbwzCCuecv9G//OsFz+HHw6OIF11sfBn8vTJNQ0xL6J51rmnufzevuczHX7BPFv5OYgXsPFwfi9AUL/BEg04PPB+P9A7waWJZnfQJnXPHMSeJ2u5V9eXuv1CeLYJ/fvWUou4X1z7/46+JTyOWWcS7/GLG9tD1d8rihqOrhncr7hfvP5V/eu/ru7Nojt8Ppc4vY7jh0T/0rkeaJvJ34ffC5T6xP0Z2j7twr2cgzUtXgORM4zeD2zjrUEatr8mn9fU854pie2mk/hyiBvv2P81Pce8OeUvw96c+l32L1tf82//F3TqHkQj73m9geBCfj8q8V4df/qewn09gn4dSKwbKcPMY5aJ/n7BP0OO9S/lFzimg8H6plyXj96Tts38oTfv7p3bw6+TdPbJ8D7i1OIx6Fx/oZPqu0T9Dvsvphprs7z2idgPA6tvbuHezeWasaYD/gWeAP4NsU3lJ4+AY+fnhqMU8By4eXokfC6PRLWm9Yn6HfYTW3/NTTNuzG4B2PP4zVpY8x5/yZ9a6H+nJ825zPu41wdfDXIn3mMpdzzfXqfgGghtT5Bv8Nu9C/uAzkfM837N/dORO0evGPMhb4NiXte5rnwa8D1MuIUeDnwc1Ng2aFU0ydAxHsd5FLfw+7zL2p13vUkgH54Qcnb/No7p9G/C/g2JL9Hnks+BcTbkJgLj7H6JE0TQInvgex3OFxjzXWajmNlxPdMx36IfyPk3TyUWB6L+NbKM4NzDY1cCm9lan0Dz/N9cQxV03gZ4Fmgeyr8/vWsUeaV+D4dYpAEQnL/xve8pm/PAE+E1MaK8TruDGpa3tNa3eXnSMTj0PFzhL0VOf/G8wb4M3Z6bBHfz8g9nfOvjpyU+x3V+faMxBNpYrsdY6lxCjj3QoOnb5CT4j6BlgJqfRVYp7qW+xYKWll69qblQ400y9Hbzs/51qdx6OPPNyiFdUxCav2C+AxhWr1r8dNY66fAsjDMFaXMnYdZg+7pvFYjkTkLlHwfMxy/Dp4oY7xGCL+XO4M3B/UYapyLNo8hrvP82iVTy8dPex4OVwL5+aJYXyfSxFiqZ6/sdfgkc0raM376WPGlwTotRpxC0PaX6AH+Lq8M5r49jB4/7bHgbWc9looxQ49EErAyRl76lKL2TGF87ahh/LRG06Tbg9rch1wMNQng5UHcgylPgUu5+Gnfw+GPp8aaV6rbA9ZzC3PQx2e1tnKsHZPJtRzuDsbrzmq56OPQWgqonRrkvg8Qku/9vffhcMZTffDEUmu0WuT7EfG7qXFsPdZy70fK/4kQQ7Uyl0L+28No34aozwLbjzloUi6WWoda6Xma2rupsQw18DmcXgRzScrItTz4+47wuvst9HO05+vOn4B+jppaPLcS9zWq7c2vHnjuiTeDb0uox1D5txvKfXsYHP/mUn9F7LU4F0/95d7J6DmzH+IZ5fNlGafAoWsFoCwC8OHg6dOnT+vfHiYGjlUjcDy6v0L/9kE+5MZvfWcdfZZmvebdl18RKN/IrElBO/ugju+D2joe/RV62RyAhTpye+jDfcxo+716ZmEd+J/kypJrPgnPjZPPxZMC4tGjR4+8+DyoJdDvsDu0Wuj7dNf2NPM7ED3t93XRGPQS1PYkGK/f/ybFGBg//Qs4n4P0Q0ug76JO0t6bI/hXInp6TV/zFMxeTTHGg0Etl3zfIH5+Lx8/zY1F428jTqCXIvcNFRDa2eL9Y7ePQmr7v4rP7bemr+Mx6BqfevYPz9viPBdP3wDXffVCnwuhST0WqOlniy8Ym5WI+w7FvYfqe1RHj6/ha7ymr4MXBgu8Spnb0ynu5z0u+3zfgKfw16AXGJ/G9yBN6An0UPi+QUe+bv25PA35fFA754N+PbX9BKIBC7ya4rw2zxj32UG9bzAziOeO+ubgxsgl0Euhfz+F+Jzu9Z7mbXOvb3Pnf0CcHsz7Gq9lotCrEvVzxufqIC4rrmlzR1/aiOP7iFwC/Q5rp6Dnop3RxutrDXnJl4u+zsfpwb8GNV/jNXwbrPHqvcHp0W+UZ0N6+0S8rFB7DDT5VqYOPtbdR5HPJddG9nqajw3X5iIiRWxTc033Km+HP5Y4r+v+4Dz7jee7EHkSiL2pa+JckpA8BY74WUFMoIfC932Dtba119PYDvfl8jxFLnnedcTnX5BYZcjYs3qMcrb1a/0b/7b1Nr7Hs/kU9HkWvROebx+EntY9gc/o5zytfZOh+Bm7tdZ19Zcfb4P7vmcefs+O+Duk1WhYV9i/iH2b82xwzgqJ8z1Iun9vAHGPW/0SfF37mlx0T/jirZ5caiTvXEt/25trOP5cvwaav43P46M3gVq8NO9f/JO+CV42WJ/6N1isW0MrF2/Vc6l9zxDGUuu9q3sJx591Tc8zv94ZrpWvr1PC58xqZ9Kp9W/jwxLEelovl3gfgfh9qPJnh8c+gZ6LL5aKcy7rvJubG4pzHuq+Q5pe7rju2WfKU6dOnUIN62XuzXRN//ZMYB2ulwte/1uZ8/3Q2hjqGrHVumfiYj8h+NzQ3PcrrvPvn5TTtxP8LMz8N4pru67l336Hw5NLztM+ybN39XgM1RdbzSfgiY8K64+FRL+dlLiGf59S5s8Rj2PQ+HxevX/7HQ5fLr6+QRJWxv6ui61ieXnjo3pbH69Pez6v3r+/Ar3niMe9Bdb6t0dirWf86nLxnInQc0YIjK16ctHKS/Otd81WTKDev78N6u9d8o2vI2r82+iwUzjLwZ9Lfiza//3ysM7yuWCfAf0ae/cbZc27u9do93P/esE1v397JHbTWDWBzJrvS6WPUeM14futefvet88/TwK6pvn3l8E/BrHdX79fZr9/eyR211g1rpeqo/77UvFcuK/jvUGst3+cXNufl9EflOusb4vfhCHv3x6J3TVWHXtv7e9xhjHeeK81B/alVcpcAvq6bDjO/CvQsydBfwp5//ZI7MCxakp+PYv4ViZ/r3X+3da1+yPNvRcA718bL6/1NC9z3b89ED+nvgH3WZ1vvfVXv/+smr2TamXCPa3vR1DPRYPu3SaHnzY/UM69gfp9W1t3a+7tb6Lut1Xnae27e/Z25OrS49v16kuLudZ5HK8Ly6Ym1pz3tL7X+N6Ho4O0jm8Pt8d1T63jaT1O2/hwJKG/PnaHx9f0lDBmLZFrvRpH89+h9if7SbBb+yGND/ve+AMA", 148, 112],
  hrt: ["data:image/webp;base64,UklGRkIAAABXRUJQVlA4TDUAAAAvG8AGEBcgEEhC2l9ujfkXEiQs9n9z/gP+BAratmFCMiSDdIdARP8DRRlalvN+sJIpJnNkDAA=", 7, 7],
  ht7: ["data:image/webp;base64,UklGRkAAAABXRUJQVlA4TDQAAAAvG8AFEBcgEEhxMFssEEjy2d9kILFgioeSYfMfUP1BIECYNKlUQkT/A0WZluXvYyUXk49s", 7, 6],
  ic_fm: ["data:image/webp;base64,UklGRnoAAABXRUJQVlA4TG0AAAAvM8ALEAZFkSQ1ZhCHGbzhKOew+10Is42A5g9zIPcuQbaNyojHcqKrrP+K3LZtpGPSPd+gRhNbVCM+ftb7FksIG23MfVv9WawETYmboCWx0/ZBkjDCeV+0fcEIt3uIyzvRf/vs3GL7vmKDzj9LAA==", 13, 12],
  ic_fy: ["data:image/webp;base64,UklGRnwAAABXRUJQVlA4THAAAAAvM8ALEHWoiWSrMYNvLCGGPudwv/10hNlG+01/Bud0RETaNmNzMHj/Ig/6r8ht20Y6Jt3zDdpo/Ba1kY+f9XeLJcRGG3Nrqz/LSoApuQmwJDttH0pfGJF5X7R9YUS2e0iWd6L/9tm2xfZ9ZUOcf5YC", 13, 12],
  ic_sm: ["data:image/webp;base64,UklGRnAAAABXRUJQVlA4TGQAAAAvM8ALEAZWkSQ7eWIQhxm84Si9nB987RBmG81n/jAHcu8RBJCEEvEsE63y/E+AvJsuUtHjAnC2RQKMD8DxLhrvGF291wKw8I5d2jGz0yj4f5J/vRkgCWBfFglggHdsbIpU9JgA", 13, 12],
  ic_sy: ["data:image/webp;base64,UklGRnIAAABXRUJQVlA4TGUAAAAvM8ALEAq2kSQ5SebzJiWCwVev9YO1xSgIQAAZpKZ56RaFbCNAKufvcDon8fZ/AuQ1QJGKHheAYy7SAMD4AOxV0XjH6Py9FoCFd+zSjpmd5g/+nuRfb5IEsIVFAsg7NjZFKnpMAAA=", 13, 12],
  k_camera: ["data:image/webp;base64,UklGRsoAAABXRUJQVlA4TL0AAAAvb8AbEGAUSbaTLwVnSEIHNrCAEO5cX9xHeo9URAIQnulOmGKCd+4wE4CMOFppo5EQWqiwd9f8M3IbSVFyzDLDDxrgE2knDjGf7KuN6RApPUN0YtM4/NeffIK3qbs7KeUTrC37sPZxiC+nTDkm5phbf03t5Z2vqjSBXBPXerpQTzUg5vjEUm2Q66ajJ99yFwTVZw5KvlYHBick9pyGL3OuiUt2qwMBy6wql7UQbOJzg/N/9C6V/wWSyZ+MDQAA", 28, 28],
  k_cmd: ["data:image/webp;base64,UklGRqIAAABXRUJQVlA4TJUAAAAvb8AbEA5HtW27iRX0RCJzFGEED+kh5YX69uQtBW3bMPzKH8DbcIQgEERnhmWiG2G//k9AfqS+KKsZc3DHakKsQVXVg69mVRXEGNRqw3lwZZnZ2ODfKxobfb4857nQ2OjPQW1o3b6r2YKcPJ7aUKsJOXs8tQ2exmJzsfHUPw3kascX5KrHFuTqxxXkJsZTG3JT4+nzMQA=", 28, 28],
  k_conflict: ["data:image/webp;base64,UklGRuQAAABXRUJQVlA4TNcAAAAvb8AbELVArm03btNK6kx7KWz6BwRBT2BGnJP12xJbhWwjwKEB3MdxQgIyJfqh6/8E1Jfmp+ueh3sPALwoN4AFIADP2w2Qe5hz7Fc452DO0ZwD+He3+wx3KECuYa7T4aI5BvDv7qlnOM4G2A+9dL719DO8Z1R6+Tzr8OPeL7Zl7xcd073T4TmmmHFnuEMxa3o+adwZ7nCp8HxSzJgOxaxl80kvr5bPJ8UcU1EfZl1sPul6dfH5pJiWigpmXc180ri6uvmkmKKYdbXzSX119fNJMetm5tPXUgA=", 28, 28],
  k_diary: ["data:image/webp;base64,UklGRpgAAABXRUJQVlA4TIsAAAAvb8AbEA5XkWS7ihWc84UijODh5cg9xNuEUwIB4s+oMh0EAsSOBjMq/fV/Aurd9QEGxwocfTDECHxGh9iAz+QQE/DpbXBXE2IBPoMbtXNYE+IC6mC4T7H4sgfnWzyUOcjMvPziMzOh3K1jTBj8fKfZlZPfr8y37J1y8fcbTVge1NmWp6bF19mXp8fJAA==", 28, 28],
  k_dice: ["data:image/webp;base64,UklGRrgAAABXRUJQVlA4TKwAAAAvb8AbEAZWtW1FqWIEc1nXNn4yc99zrcsMhNlGfoMY/p6ncATZNjpDmNUkD3SE/jty28iRpKMm55ndF+xh0QtUyCfY9v3i3mq0iU9+0jz9xDf6Gvc8yzOP4xlu21hOpDXuwV9X4q2cSFu/MkCmlQX4Vh5gW5mAa+UCppUNmHegtHepciDvHaiMkLuulAPh9jYxeQXfygNsk8Ufgk8wSc9/DPgEl3T8v4cMemY3", 28, 28],
  k_event: ["data:image/webp;base64,UklGRqYAAABXRUJQVlA4TJkAAAAvb8AbEBK3te22zSoawXNxXW/jFsxkATjjVQ4oCLON/A7i/F9VGEEgiM4I24yQ+gj9n4D33etjKY6jaAsAp7cI0A/gUwTQPZrrxtbV6xpAormUGF5KNAPc91n//s6lT3tuEeFT2kQU7UfaR0xvD3Ie72oDcpx3twPZz4fejkS1VwtpI97dRtbVNQmwD4D3cH2SbPM9rT7dVwYA", 28, 28],
  k_fix: ["data:image/webp;base64,UklGRtAAAABXRUJQVlA4TMMAAAAvb8AbEAbGsW01aYVe3FmKbbqlDotgmTM8ML0xzEaS32Kvxf6O4BRqkG0knbM5hEN41c9IhtB/R24kKZLjOMyz8AI+khNJMKyJpFj+9T59MDMIT/HDFItltuVZSI5sxTn+vG2tDk/1jpI2bH64w+bBfksu7j4TPwxsxYofhrdyw+aDHNlKG4a5eu4vc8TMYV6kv5+lDcNe+fvLHDFzmB9yJHXByR2mSHIiZMlPkeR8MetnKJLEWn3fM+Gu3v/dgOkpGwEA", 28, 28],
  k_lime: ["data:image/webp;base64,UklGRo4AAABXRUJQVlA4TIEAAAAvb8AbEBLHtW07SSv0QqHUQ0NMo+EF0zV75g8Jsm38JjG8YR3lBAEkOhEFtc9Ge9z/Cfg+PDcQXgsALYYH0ADAPy3AY8mwhdVHb0x1srk+R1rb1MH68NfJ+JvqZHN9jrS2qarSif3zovja6OrReompgTVAPIBv2tvTmvDf9Lenx1cA", 28, 28],
  k_live: ["data:image/webp;base64,UklGRqwAAABXRUJQVlA4TJ8AAAAvb8AbEAYGkWy1sYIX1IAEzERX9PTfZt5PfUMQQOKXUgaL7LfABAEkOhHNMsMkC0y0SP8ZuY2kKDkO8yy8gJ8zFnAnnsjDKnLnEoQn8jCfQVgz/27EnrZsXOhazZygGwUj4u2jeWOkG2X7TI6QRcGbZ+69914i3ntQbMnddw+772RTd1r5dzlskbdbB1m7sEfWNlmb7yNI0uY/FDC5OyUA", 28, 28],
  k_memo: ["data:image/webp;base64,UklGRoYAAABXRUJQVlA4THoAAAAvb8AbEAYGAdC2sVJ7tVQlNVQle5A92B9Bto3fxEcygQtcIEDsaJAgTXX/jbZt48DyoV3wnaolgNLTsre8obrJDwmgCFR6itvah8P8VN100gjt/FI0PD29V97tcbXghBcet3kE33yCbV6Z3vwyvmlpeX83/A+KmK6yfQ==", 28, 28],
  k_nextday: ["data:image/webp;base64,UklGRr4AAABXRUJQVlA4TLIAAAAvb8AbEBJYkWy7qqzg/xcD2EAFIlbtk6nam/DCLAMCAeJPk047CLONdGYyt1Eex736PwF/b9kXCGsG4LohwGcimse099GccwBuBhBCdxMKgJsBakAd3q9ZYsKasO3/qaI1oDTb9v+SojT/LZtP8T5/2+YSgMO1FCDn6N6rPccA3Nymc9wtbgbIv7jNw/NubN98hucWTzO3bu74efbo0+vj3PXwv2RtrP/ZRjn+X3c+ve8C", 28, 28],
  k_note: ["data:image/webp;base64,UklGRpoAAABXRUJQVlA4TI0AAAAvb8AbEAZWkWQ1soJjJGADcXzB5bh7cUpB2zYMv148RTSYI5O2sVP/0L9S5mJv/9m4beSIKjeUe/EFPFYLYPX0tPxYbKPlbfEANBdAbbp1hvQ0f6z8R/MTs9PT+ueMXwDmS+fk9LS/jTSyv+ug/vy4D93fc6BfALxxv733+Wa9b9rWfwZa2t9/TGJ6qgYA", 28, 28],
  k_pocky: ["data:image/webp;base64,UklGRqYAAABXRUJQVlA4TJkAAAAvb8AbEAZWtW1FMYpN7GM6IxiKBDNc+JjhPgIBivaZZDQTIgggGWeGpRYZZqBg5h9t27aRxiSt7uCU6h33mq+pPsHOnqZX05yvaU8BbpSH8Kz+8XdjesYG2Nn/1c6JgEeO9IrvqU9ws88vRjMaM7zraJV0DDQk2RYomeSYAjcSEWkQkgzPGoVk3VnDALHuAYyK8UJIViYjUgIA", 28, 28],
  k_promise: ["data:image/webp;base64,UklGRqIAAABXRUJQVlA4TJUAAAAvb8AbEDUoiGQrqUIjchCRKOT5hruNmgAEmDbWpaYUqipq24hNPbtQ9Eb/1bht40hjyt1N9Qf/KqMKs7U/8Y+ZNVshtFZwQHT7k/IarSMckK3rAv+Q/hPjzIFiGyI/Bz7W2Xgpz8cD1jVC2D4hryl8Pn4heV/qZETpWjzn4y2N9SXlnUPPKfxC+cb6knL+/mmsMzkN/QA=", 28, 28],
  k_romance: ["data:image/webp;base64,UklGRtwAAABXRUJQVlA4TM8AAAAvb8AbEAYHjW1LjRXsoQhBSMAAXpr79ib3d70RCCR++5MsEEEAiU5W+0Qzyhhj9N+R20aOJB85M5vDG/S1uC1gsfuSv6981mOnwSQJ78u+MP+x4P26BPYgPusxfFy22RQzm/is2EKL0XqEVlfue4bz9i1d7n/AmoX/z/jrOSj3P5zT6ilvt8Ps3/pDYZLEafWUN3xcttkHcFo9JSy02AGc1kP4G4DGffXk/xasV5K0FvVTrfHZHKoxPptHOeOzuRQzPptPtvFf7/9wMvuWnAAA", 28, 28],
  k_shop: ["data:image/webp;base64,UklGRqYAAABXRUJQVlA4TJkAAAAvb8AbEA5XsW07jZXYQ1EMREi8UR7to8NdKXfUtG3A8Av/ryAWgRJk2+gMbiTLYY7Y/wmIQ+0HoAzWC8XPPzOhDTIzFa8DkL32Uw7LXx3K6lqzV4jJLk91GA/E5Jenutb+tMZsLj8GrXU36DIHb2/QakVEW0TEb1BYJ7ofE73koGU56H6jWrO538hBy3LQa0Z1sxmjXZ6OlQEA", 28, 28],
  k_trouble: ["data:image/webp;base64,UklGRqoAAABXRUJQVlA4TJ0AAAAvb8AbEB8gECAMqzQkRyCQ5Lc/z0ICwv/oi0GezH8A38gGx20bSZKTrCSVpB5dPXtVYb8R/Z+A/NluI67hNqKJgGuAz5wuAnKaqLgBUKACZoeqop8vHnox43mUVq2gQlU1VYUZTWkfMJzc6wo4WfSBVhWnDpbopW3AyRJtOKvD0dLQ22e+u3l1MN1DABMBs4RmF9O6RczVLZ6abf5OAA==", 28, 28],
  k_two: ["data:image/webp;base64,UklGRq4AAABXRUJQVlA4TKEAAAAvb8AbEAZGsW21sYIEHGUZu9liIDb6r5Py6QxBAIlXCMuMsukKEQlA3LHAKw+sNED2Qv/VuG3jSGPaePUFozrUBY/TnshjwT7OK2RPZLHNP04YMjKPND6Y7lM4IH7wkPQGME7gxXghPEavLXGAh2J5MTwUR8j3dHHAaljmL2CIT7CnOuuELXnQPhtVti+0P3MlFrJsYtsWxN27ceT926gNHQA=", 28, 28],
  lb_mi: ["data:image/webp;base64,UklGRmgAAABXRUJQVlA4TFwAAAAvt8APEBY2kWRLMYNI5KKD9I7+/9wro8kEAsSIA5Eq/QgEiBVpavVI6P8EZHUnxZvdzxEwfvHCOQOGKmY4V8Bf3BY//30ESBLosZghi+eJKZQPZPN5Yqp4s/u5AQ==", 46, 16],
  lb_sk: ["data:image/webp;base64,UklGRmgAAABXRUJQVlA4TFwAAAAvt8APEApGkSRJMbM+sYgYHNyvXW46SIEAkSJAnEtdQgLiiuH2OaH0fwKyuEj1ZvNzBAxfvUVwzoC+qhnOFfBXt9nPfx8BkgQ6rGbI7HliDPUDWX2eGKvebH5uAA==", 46, 16],
  lb_ye: ["data:image/webp;base64,UklGRmgAAABXRUJQVlA4TFsAAAAvt8APEApGkSRJMbMOsYoTJNyvXW6aSLFgAjT/I7oEAkSCBV0CdfZ/ArK4sHqz+TkChq/eQpwzoL9qhnMF/NVt9vPfR4AkgS6qGTJ7nhhD/UBWnyfGqjebnxsAAA==", 46, 16],
  lt1: ["data:image/webp;base64,UklGRhwBAABXRUJQVlA4TA8BAAAvf8AaED+gkI0kaP051mmzBM9JnAaZMMQy6n9L4KeobSOm1Eu0t/4LwQkEkoz2pzsA/v850byiCkOAwKy2ljBUWIVVsMIqUIEK9lf4RHYO39+I/rNx20aS3HgOVTsz+wcpjIXIIRwxl3eFA7+4LpE5+6faxW2s7NI/VW6m8aDCzRJL/9y4tw1tZkJ07xsvbtvzRM6FBRaSckF244Wq/xt5Fa+xxCy+SEg9M1ZyhQMiua/CFdVMGQM3ZoCTm0yez2WffA6I5Mm6san2Dz65NS5sLhyIJ7fa1ZXp0j3o5Ba6Lnu3b/2DTm6dG9d4EE9unYvXGIA3V7sMOG+uczkhYlbhckP1zmWIWdZtnR9ycikiAA==", 32, 27],
  lv0: ["data:image/webp;base64,UklGRrYBAABXRUJQVlA4TKoBAAAvT8E3ED+gpm0jOFgEHb+9h+wIsm3qM6OjnF5JG0lwduGyjx07L+fi5j8A1tbP751BVCUCCZEkSXKUFIKCKDSFoiAKRaH42/SvUZt1SbqL6P8EKKUzuAuDmQUgBqmuoBqDABkFIJo+GAEwAyA6fRAgkwBE06fDCETTpwPkEIimL4YeiKovh/wBUfUtoQZR9S0hh/i2IEFUfdPsARERvnGPbwyZxh3cI3zrzAERET4c1XnP3cwgk0TVXzZ3+PDDXzdrQMQcf2EzyCPvnDn8m8xOZr/VSPBdgL74byYR72eWm6yaJTjKrBDH+P8QDJ/E6nsmQek8i9IJ0s2T4GxAzd9LJDgXUPfvJRKcCWj43klwHqCpfz19HmM+gFIeJ1lKKZAFoFTho/Oh5WDmG1oVtPjx0VkrBXJBKbCXBGarrApa3gelmQOgdMNeEpitsCpowx4o3ZANSoG9JDCbZVXQli0og/cPykTYSwKzGVYFbVqDMhFuHov3kcBsxKqgbR9f92bpRcHMrGZN0IHeOwnMzNytCTrUeycBWBVAB3vvnmAGOuB7J4EO+d79XyY=", 84, 56],
  lv1: ["data:image/webp;base64,UklGRtABAABXRUJQVlA4TMQBAAAvT8E3EE9gJAAStpE4wzGecMLoBaM3FANAAwWQUQL5PwKYwfWfashWqGtwEa6/RF8ZPAHKo/kPAP7/Yey5kNphslhGFutAQiNJkiQFhaWwFI5CUkgKSWEpFAXH2/Vvb0mV90X0fwKU0hnchcHMAmCDVFdQtUGAjAJgTR80A5gBYJ0+CJBJAKzp02EErOnTAXIIWNMXQw9Y1ZdD/gCr+pZQA6v6lpBDfFuQwKq+afYAMzPfuMc3hkzjDu5mvnXmADMzH/6oznvuFgGZ5KPqL5s7fPjhr5s1wGyOv3AE5JF3zhz+Q2aniD/VSPBTgL75n0zM3i8iN0U1S3CUWeHjGPPC5zH+Ow/DJ7H6nklQOs+idIJ08yQ4G1DzzyUSnAuo+88lEpwJaPjeSXAeoKl/e/p1jPkASnmcZCmlQBaAUoWvzoeWQ4RvGFXQ4sdXZ60UyAWlwF4SRKyKKmh5H5RmDoDSDXtJELEiqqANe6B0QzYoBfaSIGJWVEFbtqAM3j8oE2EvCSJmRBW0aQ3KRLh5LN5HgoiRqIK2fXzfm6UXhYiIWjRBB3rvJIiIcI8m6FDvnQQQVQAd7L17QgTogO+dBDrke/d/mQ==", 84, 56],
  lv2: ["data:image/webp;base64,UklGRtgBAABXRUJQVlA4TMwBAAAvT8E3EFegppEU6LThmaABE/TUVD82FDOSBDXAWI/jAKzB9V+1kWxQD4VqUSTUhBJU8MvNfwD4/01LnN8JGUFpJ0uhCmwBCLFtx21EQRRCwRRMQRRKQRREoRQ+S0n+q5U/o58tov9u2LaRJLnRvpdMc29wfQrpAJMVaj2OSAJG/pjoLwWQ1hpR0H1WJteO9atZmVwrPUZyPkb2nSWPicOLTaUA+JRoQdupjQDgSvW1Rg3yTvVyT60xRDULAG3RwVpmyT21RhC23dY6K40RVrV8SVXEnta6xA5CWyyRg+Tsq8URKz672Jn9M0zgIEgkMu0VQGvvTtwrz/Ts8s6Ed88wrcUmrUUK4EqigpxLySOlPPsDxAUPN/I9D2DiCmz2nXm4EPEEbjVS2neu4hO0vS9BiUdQ9r4EJ/6Abd+RiDdc7fOU8yzlHCnl2R9g95HawJHg9xH7jsSu/BOx+e+STmvrTBB06K6pz2HiACwcNmI332IBbfsPb5TQWInN9JUl/DrEAJxQ2Il+NtAKbFEAbbxgLEU3uWqJdBV2Hv2Mqa3cO1etX4Gd5e4VsBZ8qKGs1NeO4ZdwFmXYPkfgY9N2H89ufz0WlaQ0bdv5vZUE", 84, 56],
  lvr: ["data:image/webp;base64,UklGRswAAABXRUJQVlA4TMAAAAAvQ8AVEAZHkSTJDRlRETUxWU7iYQD3zPSOj5Z/JcJsI6Dz97nnLGoQYBqVCGaSUTz9p3z/Gblt40g6arb3fQKyy1TKlP44H24uePUPAZ7JC+9tADGZRnJ9AE/0pXyd8+aF/lQ380h65gxeNLhzalyKT+I6a61eihf6Wn5ea8kLc007h+NS6uSPuXPXK1rTky/q9ellBHAcGAH878R731zzi/5s9Eid6qXk66w1L/SkEYDefKG9M2ot/37zweH5zwA=", 17, 22],
  lvt: ["data:image/webp;base64,UklGRloAAABXRUJQVlA4TE0AAAAvf8AQEBI2kSQ3IiNooiVgwvMu8nYBdCAQSID299kkgQCx4liRGyH9n4BMlljdLD72oHt14RyAptU2+fvv40uSQN3VhUwef0Orm8XHHQA=", 32, 17],
  mat: ["data:image/webp;base64,UklGRpoAAABXRUJQVlA4TI0AAAAvN8EhEDegoG0bpqhLtxjehkVB2zZM+cO7A3B4qGnbgAnJ8j9LYT3zHwCub8Zv9UJjfAGjtpEkFYWhMBSawlAYCuGPYfZ6bUn16oj+q3HbNqL2oPP5AJ2wlE6pgmkpSBUsW0Gyhp0Stj6q+vc62n8mlJUy5W1QD6f93/fr/ff9LJUsCbalQEqUt78EQyUA", 78, 34],
  me_blk: ["data:image/webp;base64,UklGRloAAABXRUJQVlA4TE4AAAAvj8AjEB8gECAEOPDfaUNIQOhu+H+RQIAwoMF/pfkPwL+igppIkiJMjskxeQ+kXAYV0f8JWB/FEMBGBDAKhqB6Up3A8XC8n5ubm/d7RQM=", 36, 36],
  me_blush: ["data:image/webp;base64,UklGRtYBAABXRUJQVlA4TMkBAAAvj8AjEHegJgCQhlz0T0CErV57fNRQG8lW8jWndeqgK4bMNTO1kaQ29EML9B8wdAGZkTeZNP8BAPL/pak0DU3BeoFDLTLx6p9nRNdX58HsPaElgBSAkdBoLWChFtYCFrBwFmoBC7WAhVrAQiwgYslkZrlH+ozovyM3khQp4pLDOQuDP2hlMTxPHq97tLJuubtSInka558BoZgkdQ91nhRwTj7t+1UNdPDF/Ppj6xnU/8EXc+vXfApmewK4RSVu+0dyF+7AfdQ3Dfhibu64bOX3z20+H8+o9efHBN1Ct+Pgkey4OYNu4BMAyHs9Bwdf1M4qT6ID4IvWgH9F6Iv06FDwuVls8qjZEdQeib3H7y026D2S3Vv6Iwt5x2UBIqqLf4BFyAHIuuTJKetaoQ8rrKtrRldSU+ny+9C7YzC86T1PlS43AOCOLPCioS0ZU63LvSy3dUlrkW27Lho/1GybahRpzS7DLchc1z2ekJ6nb4CeqEL2X3CLfgZ1DPuUx5Df4nnmOB6AdMZkkq4lDzIGX0yk1FrKgmveQ/fUj5xv8iBfJXMAlwD7cCybWEkZ+xDwRZbew31Xy+ZBNdGJgy902oN5S7WGiEoqGKMBAA==", 36, 36],
  me_cry: ["data:image/webp;base64,UklGRvABAABXRUJQVlA4TOMBAAAvj8AjEH+gJgDQhOrEogYRbHa5fNRQG8lW8o2cJuiOzuiKIXPNTG0kqQ390Bi1MoR0ABnyNpPmPwBA/L80E7rhKURd4FCLTL355xkx9NWl4PaeyCo0BJAiSRLcHIWlYApLQRREwRRE4SiIwlEQBVFoCqLg8FxPz+z50X5G9B+SI0mKJPdLDPX64NIPtrYI328+X3dsbd1yttIi+TLe/waE4iKpe6h5UcA59WWvlyrQwxfrx8/VK6j3gy/Wjq95NqzuCeAWtbj2m+QWbuAe9UwDvli7dr5t5/XPNc+nZ9Tx688EXaHreHik+txcQRf4BADqruvg4Yved5Ur0QPwxbYBf4rQF+WnQ8PrrmKTS60+Qe1ROGd+3nLBnJnqd0t/dEeuGAPIqBb/ACOM0pAHQu4eZL2ccrudqOqTGVYtXOgabuUDZDot9gk/4RhMr8UxCH/hWiavTssJALijGnxTXZtXr+W8Lde6ZNsy93DOTzgLuSV35ePbJbyTmZ9khqveb9/k1/cYJ9zNX4Vb8nvBLfpvUEe49vo/Qv4vnmeO4wJIZywu6a0ld+Xhi4VV2lvVcM0jdE//k/NBct1XyxrAJcAexm0LO6tiDwFfVOsR7ru6bT1UiV48fKFXrqkr1REyaqlhjA0A", 36, 36],
  me_joy: ["data:image/webp;base64,UklGRuIBAABXRUJQVlA4TNUBAAAvj8AjEH+gJgCQhh40IQD1QSNszz0+aqiRJCk5I+frxPyOInONVE0AIA3ByENaWsA33X46/wEA7P+tCtONHyyoS/aGFkQn/nlGMH12xau9JjKIMwGsSJLsOEtBFI7CUhCFo2AKoiAKR0EUjoIoNAVTcMSqp2dWfrQ/I/oPyZEkRZL7JYZ9FgZ/0MpieJ58vO5oZd1ytdIi+TTe/waE4iSpe6h5UsA5+WnvtyrQwxfz1x+rZ1D/D76Yu37Nq2B2TwC3qMW1XyS3cAP3qN804Iu5c8fLVv7+ueb18oy6/vwxQVfoOh4eyR43Z9AFPgGAvOs+ePii9qxyJ3oAvmgN+FaEvkgfHQredxab3Gr2CGqPxN7j7y0W9B7J3lv6ozpixbIAEdXiH2AR8gCylnw5ZV0jsRnow6yFC13DrbGXqbR4R/+1Axe1FsdgeNG7glel5QIA3JENvmioJeOqtVyX5VqXtBZ5DmPzp5RbYle8frsMn2TkIxjhqvP0Tfybz8+c1QBu0Z9BHcM+5THkb/E8cxw3QDpjcknXktwVhy8mVmptZcM129A99UfOjeS6R8kcwCXAPhyXTaysjH0I+CJb23Df1WXzoUr04uELvWJNXqmuIaKWGsZoAA==", 36, 36],
  me_panic: ["data:image/webp;base64,UklGRgACAABXRUJQVlA4TPMBAAAvj8AjEAWc2rZtJ9ERAbRYQMK3p8QIKlBBGR94CDLeGPey99n7nDQ7laJIUqN5cRvAChYwgbMYiTilkSRFcw8/OeBQ5B/SqcsAM/+O3EhSpMhjDmSOtmHpAyfQrrN70IOVS/wGPFeRp13Zgv2IR8X78yPuDEgS7iIre0jfUW0rc/z+T9EuaVl0Ky/mx07deQZtns6LubGj81F7i7xns61s0Tze8dtuKp6P5+E5cWzVVl7MXaHu3jMPY0bMnTPa2PHXaz2T3oFbOeLt+2bQs+SH/jmFn3ue338u6XvCvOh7z3CboKV9/poX+L7hNqm9Ay4VF5CUF+Ya3qJGQD/vXfIOCZObE3reXjA8LF07L9Wv+zoL5uD5vO8P86PXqjMdcGlnqdHyZY2e84CS0MJ12Mvne5lymbjUw7UzyIN3yZq6H46Xmp589w368mUMdthoc6zm9eRD8L8G2eFZ/JkUHalqry8fducds0MbUwUter8a1JOxHjv5si3fe9wVtC3fyxm+zvbjzc/Zov8e6Vlq0Nw8jLn5f+IyBj3CmHj2zBj0ZF0mtonnrq28GPBs9XmelTVfXoOyp3fvh91Jf6o/+9ukUe8J88L3Pq0G/etuqcfzwH77e4G88DwcNzuD1t23tGy6x6280L06o99JGz81mqdZkXECAA==", 36, 36],
  me_shy: ["data:image/webp;base64,UklGRtgBAABXRUJQVlA4TMwBAAAvj8AjEHegJgCQhlz0T0CErV57fNRQG8lW8jWndeqgK4bMNTO1kaQ29EML9B8wdAGZkTeZNP8BAPL/pak0DU3BeoFDLTLx6p9nRNdX58HsPaElgBWAjaVoLawFLIwFLGDhLGBhLWBhLWBhLcQCHq6kaWfvET4j+u/IjSRFirjkcM7C4A+WtgiPg8frHktbt7y7UiJ5GuePAaGYJHUPdZ4UcE497flUDXTwxfz6c+sZ1P/BF3Pr1zwaVnsCuEUlbvtFchfuwH3UNw34Ym7uvGzn989tHg/PqPXXxwTdQrfj4JHquDmDbuATAKh7nQcHX/TOKmeiA+CLZQF+FKEvyqNDw/NmscmpVkdQexSOkb+33GCMTHVv6Y8q1B3XFcioLv4B1pA3wAHhuqpOdXLK9dphhFUXbuia3BVQdLp8PozhGITfqLYqdbq8AQB3VIEXTW3JnHpd3styW5csS+YWjglzr7x+u4S3mw6vVx6fEnkcvuHffC9V/wW36GdQezim3EN+i+eZfT8B0hmTSXptyb1y8MVEKu2lKrjmHrqnf+S8k9zu0rIGcAmwhbFsYSdVbCHgiyrdw21Ty9ZBNdGJgy90ym3qlmoNGZVUMMYC", 36, 36],
  me_smile: ["data:image/webp;base64,UklGRtoBAABXRUJQVlA4TM4BAAAvj8AjEHegJgCQhlz0T0CErV57fNRQG8lW8jWndeqgK4bMNTO1kaQ29EML9B8wdAGZkTeZNP8BAPL/pak0DU3BeoFDLTLx6p9nRNdX58HsPaElgBSAcRCpFrCwFmoBC2vhLGABC2sBC2sBC7GAhyuZzJR75J4R/YfkSJIiyf0Swz4Lgz9oZTE8Tz5ed7SybrlbaZF8Gu9/A0JxktQ91Dwp4Jz8tO9XFejhi/nrj9UzqP8HX8xdv+ZTMLsngFvU4tofklu4gXvUbxrwxdy542Urf/9c8/l4Rl1//pigK3QdD49kj5sz6AKfAEDe9Rw8fFF7VnkSPQBftAb8KUJfpI8OBZ87i00eNXsEtUdi7/H3Fgt6j2TvLf2RjbxxWYCIavEPsAh5AFlLvpyyrhX6sMK6uuZuBdS6qbS4ZzQG+Sy1Fsdg+Iv+a4+r0nIDAO7IBl801JJx1Vruy3KtS1qLvId9wtgVr98uwzfJXFfkusIiz9M3QE+8glkN4Bb9GdQx7FMeQ/4WzzPH8QCkMyaXdC3JXXH4YmKl1lY2XLMN3VN/5NxIrnuVzAFcAuzDcdnEysrYh4AvsrUN911dNh+qRC8evtBrD+aV6hoiaqlhjAY=", 36, 36],
  meb: ["data:image/webp;base64,UklGRpQAAABXRUJQVlA4TIgAAAAvP8UlECdAkG0zyPnP4QLXEAgkAe2vN2G20djmLzKB+978B/B/JjGBQds2gkrhKRyFpxD+qP4PwLa7RPR/AvJJSc726Q6ekgynPFhlGU54sEoz6D/9p//0n/7Tf/pP/+k//af/9J/+03/6T//pP/2n//Sfc0mgLkFywkvgLcmQ3/NdQknO9skO", 336, 38],
  mi_cam: ["data:image/webp;base64,UklGRnAAAABXRUJQVlA4TGMAAAAvM8AJEA5WtW0lKkNQytGAPjZuyJ+fUcg2AgR0n9D5a4wg20ZlXCOc1VHe/wkoh4U4tVweHuw2/FR2hw+A+m6rsffOZjhxeN8yrAD+wwDhJ9dmvtgfdksO18PhU0op3LpshgsA", 13, 10],
  mi_clock: ["data:image/webp;base64,UklGRl4AAABXRUJQVlA4TFIAAAAvK8AKEB8gJCCc0fy/54ZAgBDk/0AXgQBhxZj/C/MfgL+qAoZt20bSkl5SS7a9/4wOENH/CQA8c/mfOdthkpHEBnMTtzRG0eVu8EYa8EI68EwF", 11, 11],
  mini: ["data:image/webp;base64,UklGRhwBAABXRUJQVlA4TBABAAAvC8UVEE+gJAAQhMb/QczwSLQBJG6oaSQFulz3oBtHWEIBPYoiSWou+Xd0MqIAMgL4Mf8BAP9/oMETVGZ3YV3HJ6dUK8CqbbWCg4VrYSzUAhZqAQtYuBau3oHM4y9ZDY3o/wSYmenwtfY+JuFglVBGkI+3S3cyCUdrFfHkH5RmPlHOCbS4u6KdEki5KO0wYEYgZbqjzMyUdhfQ8Y3zACzuL5QdXpz8oO3IFXIikFll7rGIyp0kK5L0cg4ASLkoYWNXESvuJAmQpLeTAECqJGztpyhX3Fn64iwAkDIlbG4p2rXXpwGAhO3dAbOCHV4BMyGU8yC0N7afo1X6/co7mZl0+khmdzIzHb7W3sj+/f/HIg==", 323, 22],
  mochi_happy: ["data:image/webp;base64,UklGRq4AAABXRUJQVlA4TKIAAAAvb8AXECdAkG0z8enN5Bj3INK2GZrP+afnJ8w2GvoYR3AU957/APy/TcYERpFk1cHCWogFLLR/U+GbA1RuEf2fgHLphm9DM8Oat0CWcwNkK6dHtnNy5JOcGvksfwT56NPk/2CM0yOTJPRIGHsezq5NQiZvoNZaWwkJrVprvYPd/wctRmhxA4lmJjWTcyuF59OU7n9QCnwDyvA5vX2yLD2nWwU=", 28, 24],
  mochi_hp: ["data:image/webp;base64,UklGRhoBAABXRUJQVlA4TA4BAAAvf8AaEE+gqJEU5jScfzcUA2ggGODVfKgJQAgyKSGwagLd9iqNJIVB0n9hsYqMZJDzHwD4vwHHek6Tg6RJZ5XLSMFVZLt1YwqmUAqmUAqlUAqlIAqmG0dHsvq4zV9E/xm5beNIuhiYPtv3CW1DQ9uGmrCTD/TcVCW+zJw8D4Vk50hF6jCLjk9ctMLvpy5NNArq8G076puqYD/1tBSUcU47QQW7qSaoopd4NTG0jEAF3MAaxuCZauAJVsEzVUb83qISnuec0SyUkm2qk/thHPx89PAf3HdfYBU8099P5r1lzvi+zXNZ8HvPb4f/RfIs6as9N5fh9P8yfjtRGCVyun4kwmFV2UoKSBZt68uE0AA=", 32, 27],
  mochi_idle: ["data:image/webp;base64,UklGRqwAAABXRUJQVlA4TJ8AAAAvb8AXECdAkG0z8enN5Bj3INK2GZrP+afnJ8w2GvoYR3AU957/APy/TcYERpFk1cHCWsACFtq/qTzI5wCVW0T/J6AduuXTUGZZeQrkcU6AvMrukdfZOfJJdo18lj+CfLSX/B+ssXvk9lu9s3tXEi6rJzDGGFVCQjXGGGfw9v9BxQoVJ5Aoc1OZ7Ftr9E/Tpv9Ba/ANaMv7dPXJ9ug+nSoA", 28, 24],
  ms: ["data:image/webp;base64,UklGRggBAABXRUJQVlA4TPsAAAAvP8VTECdApG0zZfPvYfz8bgQChDD/BT4sEGYbjW/GE7nvqcx/APaq6k7AoJEkKWcBC1jAwvn3xCtgckNF9J+N20aOeDnfB1RuMx7THslpPKZm9713RHI6d/rd914qd/rdey+ZOz1vzlse/6HfraSP8Z+g8R//u3v+4z/+d/f87+75j//4393zv7vnP/7jf3fP/+6e//iP/909/7t7/uM//nf3/O/u+Y//+N/d87+75z/+4393z//unv/4j//dPf+7e/7jP/539/zv7vmP//jf3fO/u+c//nf3Pu/u+d/d/wTiv3yOW5x1VDpHHtIWyeket03tLp/jVqziDQA=", 336, 84],
  mug: ["data:image/webp;base64,UklGRpoAAABXRUJQVlA4TI0AAAAvO8AOEAZGkWTVMYMq7MVS/PyzWTi8vTIE2TZAM5ncrK51gQCxolehG/1X5LZtIx3TvfuFZdnAclnWD9LjS3UtORBtHfIbqpmx2LcdXQG/TbXz36aulrptdaNL0LF9A1sBXkjvyZrxSnhi4wVkoOsU68fff362DADMpQFQN1nvhbz3ftZ3Xe53e9x/2QIA", 15, 15],
  nb: ["data:image/webp;base64,UklGRsgBAABXRUJQVlA4TLsBAAAvZ8INECdAkG0z+fFN4BiHIdK2mX8nczF0VQeE2UZzHfQgDuE+8x+A7+dUvOAoANu4MYVRMAVTKH9OpyzJ3cufiP5DcttIkqS4zD6ys4HMrMF8IOJoJpoBNsT0vroT78XZKlbf8PU5Kb1tI4zRD8xtxjidVDl8dafei0mEbJGVknPS1+eEfd7rtpvoOZlG1X50J+zl49+d3m/gV+1+ktfcNk+DjnwMA+vrcYp42yCj1heML8vTVOtgzulphpraVKrYDnrmumOMHdQ14jqCqWuezc1QRQIG5dleIhTwajBu79647nQyUTO8E4ZJ1NKMdz/j3tpn8HrgPL0bgj0TO8jUOudARlzn7nWM6F6L6FnnXtO/1aHf1dEvmHzeoH21b3/h1l/9AVuM9y10e0do+4vDl+1H+2rG1/UMQ3kL5dpRjsNNd8bk9xAX3/iS/qvnsjDNIqsdBd+PZ8jMnNlfcLeTzwa4hqqm++FXMnNH6Z8FfoMuC/93Y8dzSUcWpaGpLPyNAO1D+wn+/yz+lk9CDPJVsrCJFF81i5LjK1nqNRHYbTtBTsiM9Y1ojYhRrIIaLafHScsxn0Vzj1hNAgA=", 154, 14],
  newt: ["data:image/webp;base64,UklGRmYAAABXRUJQVlA4TFkAAAAvS8ALEBcgEEiC2R9hToFAks/+JgMJBFIcyhzPf0D1BwdtI0lSkzTJ0Lz/ugFE9H8CMN4czKaQKhkt6wnEFTPSOj3hkOoGJVwyQ7LOw+PDLJuH6gLG+6tuBQA=", 19, 12],
  nil: ["data:image/webp;base64,UklGRlAAAABXRUJQVlA4TEQAAAAvZ8AREA8wudM8j/Mf8GDTSJKjZtD8WQ6Die7NuTii/xMQqVQqTiNPszXooDDRKQUKFMhU49k6GVfro1wHx4xUKhWnAQ==", 26, 18],
  nilb: ["data:image/webp;base64,UklGRlAAAABXRUJQVlA4TEQAAAAvZ8AREA8ww8M35vMf8GDTSJKjZtD8WQ6Die7NuTii/xMQqVQqTiNPszXooDDRKQUKFMhU49k6GVfro1wHx4xUKhWnAQ==", 26, 18],
  nk: ["data:image/webp;base64,UklGRnoBAABXRUJQVlA4TG0BAAAv98ENECdAmG00f6bN4f4nRqRtM43zD6fh9EICwv9omgG2zH8A9re8qeAmkiRHGgpPYSkMheXP6VWrOWvXiei/A0mSFKUG5w6qG5cXVG0yRQbYCMN9fSfdS7N1rJ7me7JxjV5gvlaK05vub2uur+/EvZREyBZZOTnnfM8uT/dVmnF9PSfunOOZTqef9Zn9mV8D7sRdPF/PiS29Fk5EfcEE+/mZVAf3gG41C2euA8U4QX8mc3tU9Wd+m7s7VDngVhW3//xaBy7Ydm/dCaMkooC5M+Be8SHuhlDfGyVYK9OdYs2fm9mtf3Pghxj+Zxp0BZOfy5ylnSz3hOwh9CkH4T2PKr6pfrylFd/bwN551kLG+nNlitlFuJfjc76Z6CCB+nln5nkUd5T/DKXCltay3AKw1d4eU1n03y8S328ksjgN6VnOPdp/fPVPQyJkclnURE4HfpaJhrrPP1UNhzszG8fWziKNlzPlNNVQ1dGnAAA=", 126, 14],
  now: ["data:image/webp;base64,UklGRl4AAABXRUJQVlA4TFIAAAAvP8EOEApGkSRJMYMPpKAI1ed3bzoihQTEIP+7RZouECBWFIpRIrH/E5DHDYprPvddcH5xhT4Mjiq2Hn///f77/Td8SxLYtbhCHvuvq+Kaz/0W", 80, 15],
  nt: ["data:image/webp;base64,UklGRmICAABXRUJQVlA4TFUCAAAvD8I1EDdgJgAZPSWWwc+2AqtCkG1Tr/kbHOQIagIgYYhISJqA47SBVeY/ANjVyXvPjsQChDaSJElFoSk0haawFI7C8QfRXZmV82pzdjei/5DYNnIkyZejqi7P7Br3juhUYgryWFzIaHywtWYCtadixijEE6yWAyaba/ZAjMF51n1WMqMxNBNoPBmbio9fqM7FotyPkqP4eIkxroj8dzmfgH7nEbAEehKpIjEuhvHX+ziF15QZ1iKngWRmrA92Z3wQvA+ei/dX+riHeV4OflvIid/PlqBjVg4EOQFPEOSZ+SD24MPuSjkX/qi6nNb0tCQ+4W/KTGaBnIAnCPJkfGbPLX2YydF21HPlL+IuqpcIQ3ZKH2xWnTxHP5ffQMeOV+bjugofLbk7hp/LcpRSmXJvLxKhexHv8E9lZbVQeNb8Geve9f6c+xZ7yH6iPBXIjw+7BM60973AfRese7J7qMB6avbgElrrVObvXtzvOl0c/F1Q4cnvgXOv7Y3fgzMoPEAFG6WW4uAZNZ6cP+te2xu/B7/wg6K36itHbxUH9mR9+Gvk8sYVn+yILz+X2sc9zPPui9lnO/LJfUgER633Zs/9G4h99PO4nNb8xPbXn6313pxhT5FDONr16/U+2Kw++ZY9Az4EXdJ8b7TmWipT7o0IR3Ef+nmeCuS/T/qBp0ZvVcTZ9PPU9hDBbUPdz+ML9tPPU2m+UffzROyln0fv7wB+fvRWfaHprVL9x0j76yl6H/NtrLcqv3y7L7gPPUWu4D708/gLfFz3qP0871B+/vdWff/qrQoA", 132, 54],
  nx: ["data:image/webp;base64,UklGRkIAAABXRUJQVlA4TDYAAAAvI8AFEA7FbdtGy2T/abJRerfqW8+v/B9Eq/9CgkQjT4IvnW/NS7Voz1iNac1YrdHY+Kn2hk0=", 9, 6],
  opw: ["data:image/webp;base64,UklGRtIAAABXRUJQVlA4TMUAAAAvZ8AdEDegIAAZRg/lBNZCDDs1yAQs9i66NIIJQVEAMpASSumviV2vzX8A+P8SmdnDkCpw1EiSIw2FoVAUmsJSOArJn8P0uDV17hPR/wkoywHK6Z2BiAh4FyC64BundKtu/w4cy33b+9mD7FiegUsQke2FCHCI7hlyd6Cm2TE9U1NwR2m2F5T6A+ei64xEeoZWcqg9h1KXJIB1AOr61ALMAWjYqxbGQNN+SQCSBKCFjrUAWuzazv+DOP2nrRROX4o7r9O7AwA=", 26, 30],
  opy: ["data:image/webp;base64,UklGRtAAAABXRUJQVlA4TMQAAAAvZ8AdEA5XjW27ihnMo4FfzKCi3ezzGmXTb7LDgjDbCGiKp7zXAYwggEQlntC2WmKd+z8BffYrkP3sewZgoxLgvgCQwQB+42x6a98X/zywfmfvt+U+7iHVb/a11ksASVJbbpMkAB5i8HmoewfgX679Jp/mX0b6ZlfKteU2KfunPV8M9kySUD4POkk8pM9Hyl5qkfNDZrCfNHI6ZEb3lQYYDyCT+6tFRiIzS49pZGbttWW+P9jo2X9s6713zn6XvtluZ987", 26, 30],
  paper: ["data:image/webp;base64,UklGRhYBAABXRUJQVlA4TAkBAAAvX8JPEEdAJABhgw/em8QL3Q0yAYu1UMKtAP0rIROw2CuG/j38aiiBINumEPcnnMMD4P9l8xIjgK1VqTBw0NhWXGEBC1jAAhZqAQtYQHf/+rh56U1YbkT/WTCSJKhaBk/vn06DqfZRvxt/huC28lG+G3+GMKS5Crla8wu5SpnPkMsz5JrRcMs33Jq3kinUepfchlrvkrlZKRpCrt6j25Ar52hsxkIuz5BrhHo3X+Hu+r7h7vrTFhHJf/KfAnVdPJxBD1nmvrtR0mwV6Ug5SY/eHPbk/1/kP/lP/pP/5D/5T/6T/+Q/+U/+kzb4etfA5EVCyghf79qckfh6J6/8t0Mhqlkp3FWaOlKoAA==", 152, 80],
  pbg: ["data:image/webp;base64,UklGRlYAAABXRUJQVlA4TEoAAAAvv8AMEBcgEEjS3R9gDYFAkj/iMgsJEv4XJzv/Af8KlDSSJLXJNdk6D+0z6EBE/ycAsDHPOKzGRmK1NhCruf8h7CWBYCeJBBuTCA==", 48, 13],
  pcl: ["data:image/webp;base64,UklGRmwAAABXRUJQVlA4TF8AAAAvd8AEEApWkWQ1MoNjxGAED8jIl9N+Pm7IpG0E1b+cURk7S5htpDKH2Zz/ewrX/wmwXR3cvu2uLxaTAbHdau7AXO0A0Nn6ZKvDvdVurtaarWax8+NWu3+17pa5fdtdUwA=", 30, 5],
  pen: ["data:image/webp;base64,UklGRkgAAABXRUJQVlA4TDsAAAAvK8AMEAYGbSM5InO0j3D//uOv/B+kt/9kkzZ2LJ37Q5qlgHWCOtagXVfAGtyHizWCJJnbehcL/fddJQA=", 11, 13],
  pf: ["data:image/webp;base64,UklGRhQCAABXRUJQVlA4TAcCAAAv18I1EEdAJmCx/n1cKqiiAjUMso1UghM6f6B7gSfTgNA/gFZimAROIyRIGOz/agD+f6pmZ0p4khIQHESSJDRvIRaw8BZiIRbWwltAN/XcH3BwkEylIvoPh5EkRVKU07tHc/c4cGiW0m5zSmGI1l63Oa3989PCZ3UtEw9R1KoldYndAusCfKez2uRrsdUyy+tk+Xx2u4AlO19Al10uYBWm8HyFtvNVo6+8y2WFWLacv9+exzYlEBqp1aXLQBfblkpqLff5ELJwFcP4vuqjdnpaYFlXVz7udcQ5sIXrb++m+L4nfNUVjnhRy7ivtGextc9lyaQHRSHDYvf4K8mUcMjC8xU6hq+yZbxmkyvGX9ko1XXOKDNLnGI0Q5FPD4pDpF60aiDpcEWs819fh7GM12yyRcTqKo+CLSGTVx+KbKzHi816zIssznHsnNdscsrV3h+KgbJasUk2tQ6kHXLJec0mWWQ+o0wt96oHxSCSFFj6YYjTHOU25B8gdQn0GOdd2CrmjPKdGPOiFOuv0ZR8mEKSWC32ik1emyai6meUSS3WM75RVoSjrNver9ekq/VhES7Feq0SbGUdFm9Gmarsw448SPLNUDCVVR3fg6KKO9uHkjhLivTc93wlSdEeb4Cvoj7eAFfVGtX7FoQoAr8r+JsQirjXn8HDPz/z3G5z5hkhgJ1S7nSFEAUA", 182, 54],
  pf1: ["data:image/webp;base64,UklGRmIAAABXRUJQVlA4TFYAAAAvN8ANEB8gECDM+V9wYkMgQAjz3+OAQIAQaleX+Q/Av6KCmjaSnCF5JI/kNJ9jG9H/CQCwSHUho+hyRtXFjEaXMpr9ndwl18JapiyFpUxZDEuyHBZZDA==", 14, 14],
  pf2: ["data:image/webp;base64,UklGRlIAAABXRUJQVlA4TEYAAAAvI8AIEB8gECDM+V9wYkMgQAjz3+OAQIAQaleX+Q/Av6KCokaSlDa5JtckHsM/ov8TAFZhj0m1PSZt+4meoJuwhrEHq+wB", 9, 9],
  pf3: ["data:image/webp;base64,UklGRkYAAABXRUJQVlA4TDkAAAAvF8AFEAY1bSQ5ZI4/pYfyVc7ljEAgAcqfa4QFAolK/hx73f8JAAiaKe5BNX9zUPwTqdS9ANhMcQ8A", 6, 6],
  pg0: ["data:image/webp;base64,UklGRkIAAABXRUJQVlA4TDYAAAAvH8ALAFATSZLi39dpGRsbHTxDJBBIxMfLa4FA4m85QwL3fwKstlAfBgDQu+8MytehL/9n1g4=", 8, 12],
  pg1: ["data:image/webp;base64,UklGRmIAAABXRUJQVlA4TFUAAAAvH8ALAFATAGhShiQUIwlBSGdz30mQbQM0lKMdugQBJCqBBLbcDCPdf7Vt2zDWmF6ugLgCrFXoqfLBugbq3ZwlsQBnUBY4T8lWN+2vP9j7Bf7+BkAAAA==", 8, 12],
  pg2: ["data:image/webp;base64,UklGRjYAAABXRUJQVlA4TCoAAAAvH8ALAFAMSRIjs/4863ESOb6+8i8QSFQSWnPO/k8AaCGnfmf1y9X/TO0=", 8, 12],
  ph_mo: ["data:image/webp;base64,UklGRhoDAABXRUJQVlA4TA4DAAAv/8KBEU+gGAAaKIr8AcLoNYP9bic1bRtBAVdqx/Eo/PNtpxgA0CiA/BkiyeH83ZsEQbZNgYdz3wcA+Xkj5r6PUR5oKJYASOIBQm1tYRsszEIsYGEWamEWsICF2m2Bn5Ck/c7O176I/jthI8mR3KSlmf0IEz6lRSmSJS2KPylNfiRLe9S7jM9ucmV81H8cO9vkSz9yK9FMxZH/OPr2f+XK7M37j3Vt5myRKzNH2+I/Vrf4rGZH4+JN4lYkTFQcyN42f/tJrsQ3Py6upP20Z64l2RKV8XcA/MeK7Xim32i07EHWNlWLJzm6vb7/mXoNxYms2L7+7L2M5pb9x6vaPv+/4V5/2aekpKWUHMn8N76uv/3elqNvf/mPd7j998irWvZZ97v3K6UUr5bSFdq3ZO+qpOSUrj0678wovaXgP/yH//Af/sN/+A//4T/8h//wH/7Df/gP/+E//OeR+kfj/rYN/+E//PfJq4n32zb89wmkifd7PiL8h//+A+n/vS/3t234D//hP/z31csj7u/5aAzII76vf0T4D//hP/yH//Af/sN/+A//4T/8h//wH/7Df/gP/+E//If/8B/+w3/4D//hP/yH//Af/sN/+A//4T/8Rwly1lvO+A//4T/8h//wH/7Df/gP/+E//If/8B/+w3/4D//hP/yH//Af/sN/+A//4T/8h//wH/7Df/gP/+E//If/8B/+w3/4D//hP/yH//Af/sN/+A//4T/8h//wH/7DfxQrLvo2NzKzrPC2M2mLms2jKLs8ap6k1tlldbdrdSRx0bO5kfFju91mi6atfZdTciDxcs76Xvdl5Nxvu5F+WdXrPo5424XMFk2v+z7mmit5Fi2v+0Ti5kT2FSWv+0rmmycZl5y1vO5DyXncPMiO5SZdES4zrX1H+23/saa0IxVnUfMmtZYSjzS7l9wlehdr9SD7S3vz/aNtjkqV8dnx+1dr2/zHijK6+cFRuRK/a6PmQJaPRMv8zH2sLv1It6OltLO+OZAjRoOjkqXW8cx/HDgSLdHMgWh+NDWxHp8RSQ==", 192, 386],
  ph_pc: ["data:image/webp;base64,UklGRj4DAABXRUJQVlA4TDEDAAAvP8O7EU+gGAAaKIr8AcLoNYP9bic1bRtBAVdqx/Eo/PNtpxgA0CiA/BkiyeH83ZsEQbZNgYdz3wcA+Xkj5r6PUR5oKJYASOJxGLdt5Ejsv+3dvRyeETEBnZgFl2+OpmijFRgY52O2CJW/sUtCqLUnbBULs4AFLDwLs/AsYAELs9uGJKU98O+cnxHRfziMJCmSspyUqnueGewRUCD+/qOICOmUAmmkU/iPovKCNHqVG7F3E5yxV/mNe7sEb9qKDfE6lCt+4+7z/+BM9Hh+o59Fdguciaxq4Td6m7+L6aov3IdvBeJ4wnBctfj5Amf8421hPfRPA2MmsMYT+3dU+I0e036Hb2UNcxx9DXXhPJ5m4/u/hGMSpqPH9Hi6uVWxYX5jlNPP/+/x4xnmQUSwRoTxiP9G5Him5zrs/XYkvzHj6f8joxzmdT4flmZmXxezNDP9ueCugFmKCDMzluq5HTEzxWz/2f7jv//++++///7777///vvvv//+++8/Ze1js/qQ0vYf//3PQGXtIaXtP78wUFl7OB+j7T/+Myzfz+9Frj6ktP3Hf//91/zI6sP52BAcR9Yd2sfIf//9999///3333///ffff//9999///3333///ffff//9999///3333///ffff//9999///3333///ffff//993/VIufvg5y3//jvv//++++///7777///vvvv//++++///7777///vvvv//++++///7777///vvvv//++++///7777///vvvv//++++///7777///vvvv//++++///7777//vxrxBX9jOyLD38A086EFbeNAkB+2jPOoNTqM/nStjIcveBvbYT9u73dUMDf9WiDCcPjDOeN/LyTNuZ1mO9ph1O/Fp/40yxEVzO8FqzFjPU7B+l7k6hvTcU2QvhfGxo3zsCVnrO/FtDnbxnFcGFZpBNhETL/E22l+o4/oCuXOM+6j1lL8CtOHkpt4L+VaOY7roo9vH1u1CmlK0Z11vjZ+o4dYxxurcMZ/qVrGcHSvQE28Yzd6S1vhulqK7lpjOO6ojFVIU6vd8Rs3VqDG68iNhwTZXWpjjYoAAA==", 208, 444],
  pl1m: ["data:image/webp;base64,UklGRnQAAABXRUJQVlA4TGcAAAAvn8ERAJWwiWzbiRn8C6FGAE5yan8C3rY0RNq2ubEJmIzjCwkI0f+jDgj9n4D+n+48GcbtdRuYIBlCXQf+5Ah1HPiTpcPXf6//Xv+9/nu/MKyIgDGTI8Rh/WYL6QDicv1mKxnG7XUaAA==", 104, 18],
  pl1p: ["data:image/webp;base64,UklGRnYAAABXRUJQVlA4TGkAAAAv38ERAJWwiWzbiRn8C6FGAE5yan8C3rY0RNq2ubEJmIzjCwkI0f+jDgj9n4D+n+48GcftdTOYIBlDXQ3+5Ax1NPiTtcPXf6//Xv+9/nv994BgWBEBYyZniMP62RbSEcTl+tlWMo7b62QA", 120, 18],
  pl_m: ["data:image/webp;base64,UklGRt4AAABXRUJQVlA4TNEAAAAvv8AWED+gJAAahv6ebiQAO39rKAgAAjHIcj9c6HxCQQQykDjKqeuU2Jdg8x8A+P8tx2R1RRlhIooBUiNJkqSiMBSawlBoCk2hKCR/zcye+Uj1yyKi/xOwvlktrl+djnK0WKamHJ4tUu5Y5ZA2KdNS0i53qpKWuUuVhH5ImJCSsEMv7PAME8LOIzucbbLzyI6P80HC2So7vjwZywtnu94uE0JJy6yPE0I/TAo9rS9PCJc+KNNC4dIDhfXt+aCX9aMTwtVimRqqzfXj80EP61cnAgA=", 48, 23],
  pl_p: ["data:image/webp;base64,UklGRtYAAABXRUJQVlA4TMoAAAAvv8AWED9AJAAhylwSnbfIDTIBi31LoIXsKiISgLBAspOxBphi/gPA/2NItJWZI5IAqZEkSVJQaApFISkYhaLQFIq/ZmbPfKT6FdH/Ccg3tZhfnQ5Wi0wNa50W1+KJxVqnzbWYFk67PKk4LfOU4hz64RwmhHOooheqOIcJoeq6qrjbpOq6qnycD6q4W6XKlycjeeFu19tkQhLulsnHCaEfJiXpKV+eEPbuY2+mJYG9e9gb8u35SHrJj04Iu0WmJtFmfnw+kh7yqxMB", 48, 23],
  pl_s: ["data:image/webp;base64,UklGRtwAAABXRUJQVlA4TNAAAAAvv8AWED+gNJIU5vv3dIfD5qRpg0gAwiDHLVFlA9ygNgDIxsPu7m0ykcx/AOD/nxfL6JqUZAYRGSA1kiRJKgpDoSkMhabQFIpC8tfM7JmPVL8sIvo/Aeub1eL61ekoR4tlasrh2SLljlUOaZMyLSXtcqcqaZm7VEnoh4QJKQk79MIOzzAh7Dyyw9kmO4/s+DgfJJytsuPLk7G8cLbr7TIhlLTM+jgh9MOk0NP68oRw6YMyLRQuPVBY354Pelk/OiFcLZapodpcPz4f9LB+dSIA", 48, 23],
  pl_y: ["data:image/webp;base64,UklGRtoAAABXRUJQVlA4TM0AAAAvv8AWED+gJgAShv4/zShAheFtDQMByyyICPpnEoKfIADCsBsPBhQRYv4DwP8PM5GWMiehyQCpkSRJUlEYCk1hKDSFplAUkr9mZs98pPplEdH/CVjfrBbXr05HOVosU1MOzxYpd6xySJuUaSlplztVScvcpUpCPyRMSEnYoRd2eIYJYeeRHc422Xlkx8f5IOFslR1fnozlhbNdb5cJoaRl1scJoR8mhZ7WlyeESx+UaaFw6YHC+vZ80Mv60QnharFMDdXm+vH5oIf1qxMBAA==", 48, 23],
  plb: ["data:image/webp;base64,UklGRigBAABXRUJQVlA4TBsBAAAvP8VkECdApG0zZfPvYfz8bgQChDD/BT4sEGYbjW/GE7nvqcx/APaq6k7AoG0jSUthKRyFo7D8Od0LoNrKEf1n40iSk8J7PtAhBOM1HJEcxmtodv9rZySHa6Xf/a+lcqXffdeSudLz1nrk8R363U56Gf8JGv/xv7vnP/7jf3fP/+6e//iP/909/7t7/uM//nf3/O/u+Y//+N/d87+75z/+4393z//unv/4j//dPf+7e/7jP/539/zv7vmP//jf3fO/u+c//uN/d8//7p7/+I//3T3/u3v+43937/Punv/dPf/xv7sncHfP/+6e//jf3RO4u+d/d89//O/uCdzdG7y75798fjfr+6h0fvn6M5LD898AaHf5/G8qVLwBAA==", 336, 101],
  pn: ["data:image/webp;base64,UklGRi4BAABXRUJQVlA4TCEBAAAvT8ENECdAmG00wPkbzOD+pyEQSALaX2+BAOF/RJAg8x/A/yiygFEjSUKwcBawgAX8m+K2Z2Z53b4i+s/AbSNF6THmGF9wbXkhF+Q1kvl4vtUyXYIuz3OnOq0tao0tkc8z8XF8d5SlMqpOuee50uvJJJ7ZeqZlyKH1PCWs9T98zBNd/vX6Mi+wfUX7dF4v+H6G/ZP7HzI7fZwlZU8N2/D1gu3SQYjsPkpd884cZXNv8Z4F75LPnz3JZ4cspI+RxKcuL9tPA2mTIl8P/8Ius0De9GKa1oOIg/Jxhp4AdsNni7pPfkr4vroasm3xMeJ4pj4Em08AzlL5yxv5QHjJ+/wVZD5J8HL86e+YTwyOZ4Lr6fvPBZ3/CXT/n9D/n4M2HwEuAA==", 84, 14],
  po_p: ["data:image/webp;base64,UklGRrIAAABXRUJQVlA4TKYAAAAvr8ArECdAmG00f6bN4f4nRqRtM43zD6fh9EICwv9omgG2zH8A9re8qcCobSRJRWEoLIWm0Pw57TlH9SOvnYj+K27bNlIvPrNAF1BnpXWps5iU2azrBIdmdFjXDQ6NK63rCQ6NStb1Bod6kzg1Mj+HRlQHHOqpFrb/bf/700l6o5o49I1K4lAfVUSh/jQR/v8kEZkShwZhXG9xaBjG9RSF6v6fRZIA", 44, 44],
  po_s: ["data:image/webp;base64,UklGRrIAAABXRUJQVlA4TKYAAAAvr8ArEHUwiiTbiRl8YwkxKPg57atiLj9wERIQ0X0PfLJISEBED0T/Rwr9Z+O2jSSp1Jy7D5h+VXmxrKtKTtjOd2T1iQf6tCdljRMPtG9b1nTigbZtyZpPPFB3Ns3W5jvwQJtmT+KBumZXmv4z/Wf6z/Sf6T8flbKz2NZ4oDzZ1HigPtnSWKD+jLc59d8J+Z3xv+KBhknSfOOBxknSdGMBe99VxYQF", 44, 44],
  pola: ["data:image/webp;base64,UklGRoYBAABXRUJQVlA4THkBAAAvx8ArEGegJgDQhICUpYqesgy+ixoK2rZhwqL81XG7HDajbaR83v/+KyFRjIB9BY4w/wFA/x9YL91LLplYMJhWlB8Hc5GDAUJs23GbUBCFUCiFUjAFUyiFUigFUSiFoGqUr/81WV73dyP6z8aNJCnVSS8wUnFGvOB09TnYVot21fmM8Awohq8y6gHwejVpgIKssx7nqn4KkrHLGb/ZHufqRUVi4zx2lYaSwDUAKrKqRE1fXrxm+7lAzqkRe+hHzrZz6dCJy5qrICCJdE6G0GBx9KQPORkum9okZqdhSA7CKMpsNjOa2dcucrTdAR3ZPGvvQzJl89lxtm++a7N+jC03my3Rvuwu/ci99ZUytlrRj5XN/mjlfEWzefx+2j1MA2IP+4kVDUA/IuPYACA2ynjN6YCidMa5jEf2TOcuSlKxH1n15mtJ5VscsQONyjnv6EfoXMpOfEit6EfeeeZTffe1hEK+5vnM/Kd6zf9x/xvNlUcxDra56nz5AgA=", 50, 44],
  reel: ["data:image/webp;base64,UklGRlgAAABXRUJQVlA4TEsAAAAvI8AIEB8gECDMqBRvQyBACLKqmUCAsOLN/4L5D8BfVYGDNpIcqUgWySJ56VM/goj+TwBQAZtSa3WoxyhfN+svnNGhHjFKbQUVbAAA", 9, 9],
  rg: ["data:image/webp;base64,UklGRkIAAABXRUJQVlA4TDUAAAAvE8AJEB8gECDMqBdpQyBACNJukUCAsOLdp/kPwF9VgZG2kc7kmazJh8ceR/Q/gkzteS3IBAA=", 5, 10],
  rgh: ["data:image/webp;base64,UklGRkYAAABXRUJQVlA4TDoAAAAvJ8AEEA42kSTVMoN/K0gihvcNO5oSCCRA+cNMs0AgUcmfY6/7PwEw2A4eq2rW9qoebf32fwPaDh4L", 10, 5],
  rs: ["data:image/webp;base64,UklGRhwBAABXRUJQVlA4TBABAAAvh8EbEFegJpIUCc+4QBiFjf+JiS46GwoCAEkYy0NOdBwA/eAA1QRAwtA/D1H4jOA1X5z/AID//xsLKhvl3pEr2KZAzIEwwUEkyXFzFI6CKYiCKYhCKBwFUzgKC9PRm0eSN3FVRP/ZuG3kiGr28nX5BVLJXYYcs5jx37/tdenedmVCkjsGG68AW5LZNtgALimPQpJ7SNKzMR7gOeCS2sgsDDg2yUf52vyXj3pWQSGWC8XcW7bVQummXGdWPqe9qeMAmE5VtQ5Z+YDpVNNraVnp2gr8DjzO+GSs11b2azmntmsr08VY0/PsxXMdg8ZC4DaRbPDC+K0+GO2/kDHySTYYdoySD0Y+4hQRDDoRKrlDJA==", 98, 28],
  rtag: ["data:image/webp;base64,UklGRkgAAABXRUJQVlA4TDwAAAAvd8ANEAY1kSQp/lWczcsx4sf6i/l7+ftPJm3TnnWwOfhCwI1fWF/shruRUp2xm680SDz/6e8u2t5f4wM=", 30, 14],
  sbd: ["data:image/webp;base64,UklGRqgAAABXRUJQVlA4TJwAAAAv98EZEAZGkSRJMYMvlGEHD6i5YXafHVFLdwgEEqD9tVaIIIBEJeZ89hhgj/uvxm0bRxpT7h7Q15ROIasp5Tr9sc1k9Q5xnvbYIvJ6hzhPe0zjEOepY1qH2M+qSbScC+fhQtkPOa4e+7+uz/4zwq7rs//r+qw1vp/h3e+34+xeOm+pjvN6vxOJ83yHdI7xnb632+obYzy6/7MA+QQ=", 126, 26],
  sbk: ["data:image/webp;base64,UklGRqIBAABXRUJQVlA4TJUBAAAvP8XDEEegGAAaKH+mDELoF0AAOzwURSAEiSCb/k8RjNceSiNJYeiDrikvagaZ7fwHAP7rIjVh5oVIZbajCBxFkiQoawELWMDCWcACFrDQuu9g+U5MxJAR/Vfktm3DdPjuRwRYX5N2nPU1U17ybMdJJr3k1ZKTzHf71JVhvvtOnRn4r+GkZLNrtYIdTn/JrWSzCzXscPJL7mWb71DFDvmP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//iP//7sOudRstm1V8MOZ7/jSMnmOL7VsMN572ebBZt9qmKH011/7i3f6a4/9zYy6rWm/tzb3fPdZ3i35CRrzXe70JNpuuvPvdU/5C0A", 336, 196],
  sc1: ["data:image/webp;base64,UklGRmIAAABXRUJQVlA4TFYAAAAvd8AKEBcgEEjyZx1hELFgMn++XHoJJG3WP/P2z3+A/xIUtW0khWRJFufs3dl3RP8ngB9U3Y/GgPoQWu9Au/PpO6RwXvKMsuGBZ+XC6VbxbDgGzJqCZA==", 30, 11],
  sc2: ["data:image/webp;base64,UklGRngAAABXRUJQVlA4TGsAAAAvp8ANEBcgEEjyd51gEbFgMn/ATPoJJG3WP/P2z3+A/xIUt20beUkvqTnTu3W/Ef2fAI1b+77Mbcl1KJ4aiScH4ulReH0K3jIC/4UDYAqMEYDoADD9YdCgU2pAAUpAtCXJ6qedgRqaW6j9MAA=", 42, 14],
  sc3: ["data:image/webp;base64,UklGRkgAAABXRUJQVlA4TDsAAAAvT8AHEDWoaSPJ4c/0OFx5n+OWNx/fJxCgTBUe6P8EpMT9huqC5sBULXBE/UTtmAP/xjE14Td0TDb/EwA=", 20, 8],
  send: ["data:image/webp;base64,UklGRogAAABXRUJQVlA4THwAAAAvz8AUEAZGkSRFMoMUfK23tcb5Gm7oEtMQgfTfNHMSCBArAoUp0tN/M23bpKcpTAOg4hyYOxU39wL439wFmoMBfGX2As236s12mm+VrQ30/O/534wvpTbYvMsrYP8drldgziVJebLf5lsVZOrKNt+qJFOXt7lWe/4UTL0E", 52, 21],
  sfl: ["data:image/webp;base64,UklGRpQAAABXRUJQVlA4TIcAAAAvV8AhEAXbto0kTTHb97a0xVz+GzdfoGzJhCH2qa+BThIRCYLQfGD0/0jD/Cty27aRjl1Z/cTII/Z4Pq51C2dX3P6z6eakyJOTbnkRX/PFwop4HhqjLzZO+P6cxmYQ9RVfnGzwz4jBrX92uOD7e4aw/3+UDbE88l55/zkT/HnUvcIDQztRMPIA", 22, 34],
  sfm: ["data:image/webp;base64,UklGRnIAAABXRUJQVlA4TGUAAAAvT8KPEBcgEEiS2R9xDYFAEtD+egsEklT2h3z+A/4VMGjbSFJJDsmC3d17HdH/CUgXNNdOO8vZXjyT5Rz+4z/+4z/+4z/+4z/+4z/+4z/+4z/+4z/+4z/+478nSGc5e/GkC5prBwA=", 148, 144],
  shop: ["data:image/webp;base64,UklGRvYCAABXRUJQVlA4TOkCAAAvd8JPEMfAJgCANLic1oMipKCtdiDB3LUG40iylex31yQ+ln8qxMDN5QRsI9tKxZA5ZIRa9i/LpQN3NyFBwmD/V+P//0dsvu910w9HA2MBkGi7Il9kXj9DqLxFezV04KJAWHDxTFReOpZHVwdhltYWcMnzUwgAZJAg23bbNr33Smn/O5UH7cNEiD95wGVE/92wbSNJUundvWQu5b7tMeniVu5JNReAS7cSQIN5cSun/2xo3txKEca11F8AXk09M/cV+Nt99dGa/UbTfzqa9vyn2+Y/sY90lnjWnnnc9n1pOo+mXpj7eNIP+tJa4pn/YB/pLPYRgXb4RF9ayyGwvGYCHwCbNYnXGdZqtxZngM2a2/cVr3Mb9QVg25fN7B4CNZaMqMiHqOFM2tSZrre81pCwL9vetmedAH+nzjDTW46B6V8p7+Es8B5Yqlqnp4euMn/OBZYs48TrfU6ax17NOj0B9BXxTHdJ3/vxKvCX96R57FE/k+4ny+qy6Sld21WWSxeYNwvHwDEEZ5teHecTWKKWz7N9XUvUT2B8Rfn8rq8uG5ZN7biD4yZ2+k/HcBvYLm6z7APSs6Cz1D3fdN3zbXe+aV8QP895+s/0n//9+HddTzSWok3PfRtDEV6D3aZnoPTVfQp0lnqbtIm+us/o9J/pP9N/hi+MW+/L0lf3GZ3+M/1n+o884nPvrfIF9NV9CnSWupu0JbsG+uo+oxpNW7IxFe3IxlW0IRtbsf5sfMW6s3KWrlFnqX9flvVm+aTX5bxLDGdDZ6m7yV1zTK/LU5cY7qbP3O773qZvwRxLganrqDfNR5c4fqB/znPWZHAf089b1mIAblxIAF3mx42MX8+vx/hSdAXoMf4UiTEupR7jV5EO41uRHgPgT5EOE75Hg09FOovPbaLF+FP2fVJ78a9Mf/Gx7ADoLj6WaS9+lukuPpZpL/6ViS8uZFmmwXy7j/mZDuNTmQ4DsLiP6UyMcSHjmchirh9lUswOAA==", 158, 80],
  skd: ["data:image/webp;base64,UklGRv4AAABXRUJQVlA4TPEAAAAvP8U/EC9AEECSQwz7IwwzyBpkASZ755K/RDgBRBBAkkoCcw603/MfgP8TtaWxDRjCtm3lKaSQQgopPH+WbwBnurMi+s/GbSNHupzvA+y2att0R3Jq21TZ+967IjmNnfreuffGcho79b1zL5k7db7eR4n8g/ren/Qx/sf/2Oye+O+e+B//3RP/3RP/47974r974n/8d08Qc0/8d0/8j//uif/uif/x3z3x3z3xP/67J4i5J/67J/7Hf/fEf/fE//jvnvjvnvgf/90TxNwT/90T/92Tgt0T/91TPsetWW3va+TZPZGc1rjdq+7lc9xClvgaAA==", 336, 64],
  sl_m: ["data:image/webp;base64,UklGRmwAAABXRUJQVlA4TF8AAAAvj8AjEB8gJCD8H2KgbIhAgNAtUI4GIQHh/wb3bFDnPwD/igqsI0mxskmSJEmObwVuv43o/wToTKEeWiELsURGYWKIjNLEDlGOGaIh/55EHTIjqpAdUYMMiQpkSRTKDwA=", 36, 36],
  sl_on: ["data:image/webp;base64,UklGRnAAAABXRUJQVlA4TGMAAAAvj8AjEB8gJCAM9L9Z4ohAIAlof70FAoRhtQakzH8A/8gCRY0kKWNyTZ5Jpln6XkT/CQQoihFMwLQSYhqPWghrLE6lEou9lXAkFluFcCYWW9n8PUlnp6fzY6Tz86T0g6XzEwIA", 36, 36],
  sl_p: ["data:image/webp;base64,UklGRmoAAABXRUJQVlA4TF4AAAAvj8AjEB8gECD8h+jRokYgkOSPuMxCAsL/Sc5Yoc9/AP/EBNaRpFjZJEmSJMe3ArffRvR/AnSmUA+tkIVYIqMwMURGaWKHKMcM0ZB/T6IOmRFVyI6oQYZEBbIkCuUH", 36, 36],
  sl_s: ["data:image/webp;base64,UklGRmoAAABXRUJQVlA4TF4AAAAvj8AjEB8gECD8B8kyYEQgQOgWaMeCkIDw/5lBsvkPwL+iAutIUqxskiRJkuNbgdtvI/o/ATpTqIdWyEIskVGYGCKjNLFDlGOGaMi/J1GHzIgqZEfUIEOiAlkShfID", 36, 36],
  smw: ["data:image/webp;base64,UklGRq4AAABXRUJQVlA4TKEAAAAvZ8AREArGbRs5auYKuv6BayTHyfOY3f0kIQExyP9TkgcIsm1URjq++Rzg/WfkNpKi5Jhlhh/UWusE7q211piBt+u7Fa5r7Fjsdbyuz51wneJHe4XJX/uWIYbABJfFdr3wFkfwZHcswvWCLZCw1E/0MRdP5GlOIL4MvBZXZKmKxFtgESsDtvhik+AzUYBRk26BRlXYgo265YHu3rxN8vwXrAA=", 26, 18],
  smy: ["data:image/webp;base64,UklGRq4AAABXRUJQVlA4TKEAAAAvZ8AREAZGkSS3IWNeAipEQuF4yVHhMxYIEEH+s1hAmG2kcjxD23PC139Gbts4ko+aPtv3BwATu30A6gzdzf+2kXOtO7IA/5ayt4ucU90h5yXV/VxZoA6RSo7l2nnprh7R1XXHopyXdBWJK+cr+5irT+IqlYg+Bp+rV2IqVSi6q3MAYkhXv1yj5DNRGwBgu/YAQLp2AWA8kOX26ds0z39BAAA=", 26, 18],
  spk9: ["data:image/webp;base64,UklGRlIAAABXRUJQVlA4TEYAAAAvI8AIEB8gJCCc8b/454ZAgBDkv8QPgQBhRYD/PPMfgL+qAkVtG0khWZIhmfceACL6HwACnJpfaEvPrG3lEdpSzsCEL5BT", 9, 9],
  srg: ["data:image/webp;base64,UklGRlYAAABXRUJQVlA4TEkAAAAvP8AGEA42jSQ5InOoH9Uz8t7/RxOVBAIJ0P5MYyQQIFb8B8ixov8TkMkSu8/ieweNdw/PAGod1uS/K0mg2t1DJu/f0O6z+L4BAA==", 16, 7],
  st44: ["data:image/webp;base64,UklGRmAAAABXRUJQVlA4TFQAAAAvr8AQEBJXkWw7kRnM4wgfSMg5s3sE9IdAIAHa32uDhATEFdkXN+3s/wSks4jdm8H3Aqi9e+GeAJV2s86///7+W6Nyd/M9IUlg/0A67wdNuzeD7wM=", 44, 17],
  st_conf_mashiro: ["data:image/webp;base64,UklGRhgBAABXRUJQVlA4TAwBAAAvb8AbED9ApgGhfysROAXQwtQw24CMLzzn/8RspSUSgPB/jzUSVfLA/AcA/w9iNnIcaUsiuIptN25CwRREoRRMwRRCwfy1PCnb0/Qvov+M3EZSlLpkeXDpCUfD+ZXCk3u2jVJsUwegbdVNPLluOw0SnlwxXD5c/ig8qdsoBwlP6naHMAbZVWFLvnc+o1A58p0Zk5XJpFIOkb3ZMzV5P8TyiPBnzqVB4g2VhyfXd4lP6ViCeFgH+BL49rdjl4ufTb0wxnLpiO2CzY+5DsCHIkEl+R+4Z7xFzhN98/Anf3f0FkvSASL5V1xmzAEz5kKQsSX9Fr8Y/B3Ikvqfout/jXiSyX3Gk4LcEDOa9JkD", 28, 28],
  st_conf_mashiro_0: ["data:image/webp;base64,UklGRoQAAABXRUJQVlA4THcAAAAvb8AbEBcgEEhimnlogUASxP54c4gFk+Hkf4U3/wH/Ctw0kiRJQzJIJs2Z3XW27/Ei+j8B64/scgq6ZATdNoAeej09NgEnBlApm1J5vyNdTnF3BBTGUFGZ5DgFThhBZVP5RsIJjbArnYeIZlgublovtzxer/fPBQA=", 28, 28],
  st_conf_user: ["data:image/webp;base64,UklGRgIBAABXRUJQVlA4TPUAAAAvb8AbEDU4qm3bTazgKBIYR02G+EFEU4GE9jtpL/1cRZGkRmhAxKkMK6sCRZeE/GJDUSNJyv5QAR2Tf1unov9s3DZyJJVqdvdyeAGrUm/8O6uNkaQ3QWd1yZ7kt24ne5LXTkGdM51sC8D5PUnd2TfdHABszbWrJDe+19fWlSQ3B5vjpcB25hc2o5P0vyk+P9uTl4gaEh9L2KYJAJc0oMYIDOemqADTh6cgUGNEnV7UGJKmG2WtqgNMG5q7gEtlzY1tepAeezpVdYC8sU4Dyva7vHNLOtmddMtP8ZafbE5zt3Pal+n33WrafTeedv9tTLz/ptakAgA=", 28, 28],
  st_conf_user_0: ["data:image/webp;base64,UklGRnAAAABXRUJQVlA4TGQAAAAvb8AbEBcgEEhimnlogUASxP54c4gFk+Hkf4U3/wH/Chw1kuRISzJIJs09f732FdH/CVhu0T46Gn2Q0fKehovXaLzyitqCoKCtqKg25eFplEfajKy0ISltSrQxL4+2+Ogy2r0Z", 28, 28],
  st_dating: ["data:image/webp;base64,UklGRjYBAABXRUJQVlA4TCkBAAAvb8AbEE9gGAKaaBLIJ9cUwthrArtpmAWAJosY+hKLMJAx7B7AlAZAwvAPj/B/JJnM9jn/AcD/32mjdBvC0jOGZHIFrmLbjRtTMIVQMAVREAVRKIVQCFwv0rOzPE//IvrPwG0jRVm4HPPSE9KWg4DAkzstgyDCkzsNC0/uM2th3M/LXjArLaiWFsz2RSm7YpTI+HKfIGPJvaVhN77cX9ZHwpM7TDXmPEcZ2yY8WTck8Tl5sv6lrXx5zLlAmLkStqCtR3IQKnNXMgpPom/NU4q64DmO04V+7V54Eh6hhQgzzO83fnO+dGTLdaneQz88b3JeJ+f/gl3+F/sr11B57y3CWQuonuAJkqjtga8EGUvQCOZdrUmRlFhyxzimyFyvjiP3jEPPjUwTJgEA", 28, 28],
  st_dating_0: ["data:image/webp;base64,UklGRnwAAABXRUJQVlA4THAAAAAvb8AbEBcgFkzmD9cZm1gwmT9rBF1iwWT+hJ2hzH/AvwJGbSQ5KpJFsmnuXr6+8Ivo/wTwJyvaxPmLYUITVLogbbo6s4Ys2qJt5pB5AcfB8XUk25Jbi3uYe2MbbyPbcm9kj3BrsI3V90RGgIwU+JAB", 28, 28],
  st_married: ["data:image/webp;base64,UklGRjoBAABXRUJQVlA4TC4BAAAvb8AbEFdgpgESctCRFnShj6eXly2cNZS0kQSNhUUrav2LOHz0U9o2EnP7j/joj33Bj+r8B4D/39CVokto1WInWGkwCsFVZFuRgwUsxMKzgIVYiIWxMBawgMvt3XfJcqn8RfQfkttIjiTFhcB4P7P7g0TMiCVqujPLxDp09i5x8I+TzvbUgnn4x0ZnO3qMPZe9xjxy9tAdlg8DPTbSI7deo1IQVOePjI59XUg5T+iNRSR8FN2ZoWs2sQq/W2CrjH2vL2OtTd1j6CB0jirjVMCGwDqwNRepgXmg9wl9vePY0WsoOrKZ5hhxOFu1niCkGLWeovs+W/69ndE/VARWeuOO7ABWa3xs3TmA1TEste39LSVSa1gq4/8Wxv69CElnGyCGpbMtjHGHTanueP8XSA==", 28, 28],
  st_married_0: ["data:image/webp;base64,UklGRpIAAABXRUJQVlA4TIUAAAAvb8AbEBcgEEhimnlogUASxP54c4gFk+Hkf4U3/wH/CiBFkuRICpJBMmi22BNTNvuM6P8E8MV2P4ftncLOAk5wC+bzYXvByufDjQAmE1i5QZ5Pyyzl80ey1VYnsMq1yiFkdQYr2Vv5RuTsS8mDvRGs3FjJDLk2BHYrE6AHZQZwz88+07cYAA==", 28, 28],
  st_research1: ["data:image/webp;base64,UklGRhoBAABXRUJQVlA4TA4BAAAvb8AbEAZHtW07jRUk4AQdqGGIsxQViYGMfu5rtPtS31LMSBLkNxCz1suwr1Og1TSSAtlBwglDxanh7ZGCDmj678htI0eSjpqcZ3ZfUKqnmsUtt3wR3x784rbEJ/FtHYlPYlsnWUw9cc7T8i5mVVUe6I1wc8ItL8zcMD5BnSkafG8xPlWFpvp+YHvPoZyy7fckObW5cI79WIwbRP9mwTl3WlTmyqravjnZUj7AdZoxkziX3IBtaDVru2/wyXL3CV9ryycnvol5JkNsLQf0hlukrZOt5YCYQXB55JYnbMdnIggRk/85jWeEFKo92d+TuGQ9/9PyfafgF19a3//u+MSYwvWvHzYyWZUx/3GnlgI=", 28, 28],
  st_research10: ["data:image/webp;base64,UklGRjABAABXRUJQVlA4TCQBAAAvb8AbEDdAJmCxWyqhtJWFHGQCFgugv1Ay+PRAJoLxk3wyCCyPM81/APZ/pypZnMgMriLbrRtTMAVTMAVREAXxx+DoXil9XP9G9J+R20iKUpdIPbQMTxit7CKjGd3sk1nkKd0DVqtLOvmUOQkT/ezNagti9pRQdPLWFolBmOjkrcXJTImTSnTDbRZBUUu3NVotvLFO3rV2Z3dF1vgO5HUiuPLbMOe9MOsTcQPsJAKvI349RegnS6IRNL30G3PrtNYNlwisMVMP2hGabHk9annT2k+Y4SrYdaiQd/f7dGcvEvGwlrta+NtkDfvWqciiF2Z9sLFqqmsJwZWwa0o/+JaV14BrwdXoJ18vbA2d1Qjng9FLLfxvbX81Y6ik94edr6G/GrEM", 28, 28],
  st_research10_0: ["data:image/webp;base64,UklGRogAAABXRUJQVlA4THsAAAAvb8AbEBcgEEjyZxxgJLFgMn+yrpgEAkn+nAOMMP8B/woYtZHkqEk2SdO8HEZ3z4j+T0D+bMtB6JIpdNsMutcEut/30KUWbWsGi07Sz4MyRHS/fI/YJQOoHWqEskIn0LbW29YQXc6gh+r9WFgwgYSKkng/SUISksTb/csA", 28, 28],
  st_research1_0: ["data:image/webp;base64,UklGRnoAAABXRUJQVlA4TG0AAAAvb8AbEBcgEEiC2Z9iSIFAEtak8woEkkD2Jxpo/gP+FahpI8k5kkNyaV74L+5jFdH/CbA7zeAC0CAroLwIFX+J8hoGl4AX4SIkISQJvxCQh3Uo7s8LUE5z+TrI16H4YIoJ1ppRDuiujrfZPV1fAA==", 28, 28],
  st_research20: ["data:image/webp;base64,UklGRlgBAABXRUJQVlA4TEsBAAAvb8AbED9AJABhi+SELUb6IptFFmAyi0HFm1NfCmoCIGEIxA+OTFbUOMaY/wCwXdkYauU8M/IFSAHYho1KIRRCQRRMwRRCYfgvk2zfHuo3ov+O3LaRJPlidLsmnq23JzytFmkwYCDXrLVJ/YCquU/GbqS+uX+AP7oBfXP7XH3XncMDKgA1ztG158QVEFHNPKcyztF9n09cZQLaZu+v8Y0eEdCqj7hl4g4pSUHSI0ftHVO5zF0ok013PHTH/9LqOgPU3hu/SOs/qhrAYT3Su6ZPA9X2zHeBI29FBLP33i/F1ez/lPkGaHhyPGTnHnYc7s5nDOCWefoakl6PsIuowr7RewB+eV2qLc4B3DK7FpGOjTIr2Pilcgx1EDEa9o7+1hRtUv3m3KN9AO6gXbSNd6rnJlWHSRvj/FB+6c1aVYd5m+fxSWlEdYd5G7M8AA==", 28, 28],
  st_research20_0: ["data:image/webp;base64,UklGRpYAAABXRUJQVlA4TIkAAAAvb8AbEBcgEEiC2Z9iSIFAEtak8woEkkD2Jxpo/gP+FTBqI8lRkSySRfNyGN09I/o/AfzXAgLOISauOEJWtjBHWBesHGAbMHk92xaQ17O9cvQTWKmplUOU2SQ6Tk2j6RTYXhnAA06QO2wAK13RyhFyvQlspeVKvp8uXOgEgiam4PsJoIAC+Hb/MgA=", 28, 28],
  st_research5: ["data:image/webp;base64,UklGRjYBAABXRUJQVlA4TCkBAAAvb8AbEDegJgAShv4fwcgBjsvfHmQCFsug/6+OTwghkAWYDGWOOWaQTNf8B8D/r7BqLWW4AKPaVgJZwQpWsAIVqGD/DI48cBbfbUT/FbltpKSXSssMT2glzUStKN3MrZ7oC3oHFJYH6eQvt0Bk9DMnhY0gsy8oGp3cugGyIDI6uXW+1Q/5VmZ0w64nikYt1djR5YYj66Qem3fELPIboB2fI78FjvIezDqKcX8BtlVdT+76iaa2H0anl1pkNtXYuiHD9xFy6oluG9Tpzvqo5Sb22iIXa0HrUCF3+/2xsydy/xhjLbXwbTKD7yIZp9ELuToxsmqytUR7+wmtKfXE+qyVEWujHr4dM1wbvdz+8dX+/vSSm++3lmpFdeCataaS2g871YHrk9VMLA0A", 28, 28],
  st_research5_0: ["data:image/webp;base64,UklGRogAAABXRUJQVlA4THsAAAAvb8AbEBcgEEiC2Z9iSIFAEtak8woEkkD2Jxpo/gP+FThu20iSnKSSVJrV3TN7GDPPiP5PQN5sZhFwQgvc0wFPaYDnPA9cAgup4bYHlNE2UCMs9uR5hCNSADlAKggLsAGqrFUpkdkBL8n/gwNoQMKGhP9HkmyShH/3LgMA", 28, 28],
  stamp_r: ["data:image/webp;base64,UklGRpwAAABXRUJQVlA4TI8AAAAvd8AdEA8wUIM+bvMf8IDUSJIkyRkEf5bBwB+VvUcmgYj+TwBz+eWqqmfUaG7UAJgTytALDXNyIF91X+W72Reo+rjOh/ECkIl9gfIK5kCGQrfVqSfMEzjRX3gCocEsY3pDt1XwByxDKFAN7gulCvSG8jbrGr7dh/lo2dd+5QA6KBdqCpoT1JEboIYzhF9uAQA=", 30, 30],
  star: ["data:image/webp;base64,UklGRmAAAABXRUJQVlA4TFMAAAAvK8AKEB8gECBMundhRiCQBLS/3gISwv8dMsme+Q/gG9nAsG3bSF4yS2ZJ9v674AaI6P8EJAly+R3FnKoagpPLr+p6hAsTQh/J73S37h6DMQhGAAA=", 11, 11],
  stp: ["data:image/webp;base64,UklGRkIBAABXRUJQVlA4TDYBAAAvT8sZED9AJABhoOyyCU44ILkhEEgC2l9vJQHQMPRPhkehUHspNv8B8L9ZFDlFE0zgoG0kSVoKS2EoHIWjsBSOQuHfr2fvnW4puoroPxNGkqRUG37w5A70dEhobjpk/w2edP8xrW6HZuzVtqLzJPtv+KTl0CNo2frmZwmWQJhk/w3ccYmyWrtyXmuvOk+y/4qgswS+7L+EuPbW8pufJYDC7L9C6C2RcHyN/VcT6Mv+K41gCYfZfyVBw/E19t8w/b7v5wZL+Mv+qxAgZv+l35UlHo6vsf+qAYDZfwXRWYJi//OR+b9BIkwcX2P/pV+4BMHsv9rAYvZf+sVLVBxfY//VAQaz/1LhN3w/N1hCY/ZfGZBxfI39l3TdJRRm/1UFHLP/kq6/xMbxNfbfMP2i7+dS8Wj7LxsE", 724, 26],
  t12b: ["data:image/webp;base64,UklGRlAAAABXRUJQVlA4TEQAAAAvL8AREB8gECAUGfDfZUMgQIjSbJNAgPBjy/+C+Q/Av6IC2rZt4yfzpJ7MlLTV2Cmi/xMQlnFAjSCp5S/DhCQsI+mlBA==", 12, 18],
  t16: ["data:image/webp;base64,UklGRlQAAABXRUJQVlA4TEcAAAAvp8AREB8gJCD8nyA546NAgNCp2YAbgQDhxIxMsfMfAHdlBzVtI0lD8kiG5PbztKeI/k+AsNU6OFOYd7b/C7gwT9hq3rOdBwA=", 42, 18],
  t16b: ["data:image/webp;base64,UklGRlAAAABXRUJQVlA4TEQAAAAvP8AREB8gECAUGfDfZUMgQIjSbJNAgPBjy/+C+Q/Av6KCkjaSoDW5JsfksR8eiej/BIii9oHTcMDFj0GOA6KoA1E8AA==", 16, 18],
  tagye: ["data:image/webp;base64,UklGRl4AAABXRUJQVlA4TFIAAAAvP8EPEBJGkSRJMYN5/OAECed3b1pAPgQCCdD+XhskJCCuyCYZaGf/JyCPWxTXfO674HRxhT4MDhVbj7//fv/9/lu+ShLYt7hCHvuvq+Kaz/0W", 80, 16],
  tb0: ["data:image/webp;base64,UklGRl4AAABXRUJQVlA4TFEAAAAvr8APEA5GkSQpMnP+rZyLs8HMfPPKEAgQQf5jVEggECBW/HdosKP/ExCtCWze6H0tgPw3L1wTIKvNrPX33++/pYmIgFQ3L0Tr9aBu80bv6wAA", 44, 16],
  tb1: ["data:image/webp;base64,UklGRl4AAABXRUJQVlA4TFEAAAAvr8APEBJXkWw7kRnM4wcnSMg5s3sE9IdAIAHa32uDhATEFdkkA+3s/wSks4jdm8H3Aqi9e+GeAJV2s86///7+W5skgXJ3L6TzftC0ezP4PgAA", 44, 16],
  td: ["data:image/webp;base64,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", 96, 15],
  tg1: ["data:image/webp;base64,UklGRlwAAABXRUJQVlA4TFAAAAAvr8ANEBJGkWS1MoNdTGEFKfxwy2kF9EEsmADNH607oQCikv+KJoog+j8BmS3YvFl9LYD+m7cA1wRot5nN/v77mJUkUHPzQmavB6PNm9XXAQ==", 44, 14],
  tg2: ["data:image/webp;base64,UklGRl4AAABXRUJQVlA4TFIAAAAvr8ANEAq2kSQ1Sob8YyESbHxeeFptVQsEiCBxEt3oUNO2AUMl/IEVwzz6PwGZLbB5s/paAP1vXrgmQMub2ezvv49ZSQJVbV7I7PVgtHmz+joA", 44, 14],
  tg3: ["data:image/webp;base64,UklGRl4AAABXRUJQVlA4TFEAAAAvr8ANEBY2kW21MoN/TZigouSHLqcrY0uBABEkUp8UF0IBRCV/kFgS6Pd/AjJbYPNm9bUA+m9euCZAq81s9vffx6wkgaqbFzJ7PRht3qy+DgAA", 44, 14],
  ths: ["data:image/webp;base64,UklGRs4AAABXRUJQVlA4TMIAAAAvY8AUEAa3kezWTTNKVYtKU8k/G8R7AIILNQIBIsj/gh4HCLJtVGY2kUHd8P134zaSI6lCJmvO3w8+aRvIKzo2aVyqs+vL+x17zbGxqs42WG59PHXHxqoaO1+6+Pjyji0nVvl2VLp47N6xacQqz+Kx5Me+MHm7vstfH3hlmLRoXpFYdpQ835jWZyxb0xxjlv5ZZZaxyqMZxqoa6jVW1VKPsaqHao1VvVRjrOon31g1h3Rj1SzSjFXzKDfeaf8/R0PaBw==", 25, 21],
  tkb: ["data:image/webp;base64,UklGRvYAAABXRUJQVlA4TOkAAAAvT8EpEDegkI0kaFFei6U648MiCzCZwjiCiDDeXoJsm6EM5AjzhziFQCDJd52BA6AxwFzW+d8ZQGgkyZHUFJJCUigKS+EoHH8O695NS33vIvo/AXVqW+v21OmzrfoKoFtrdfp0a69Onm4t1n///fvv339/HNH+eDp1iT5a6+nkJdoXTWYPNEl89+2mS93B5IHu8s56RbPMnXI6c1UA+pE0C90BVE1eFYAf8EiTxIUC1OncVfEBjzRJlKXW5bmr+hiaqLLUuj137+/hDqAaO3mJKkC1dvoAqrmTpwDV3rnjsBo8e9XiuXvdBQA=", 84, 42],
  tkt: ["data:image/webp;base64,UklGRvgAAABXRUJQVlA4TOsAAAAvl8EpEDegkI0kaFFe3HU5pcMiE7BYnwWRTl5OggCSUAKaZsxRphAIJPmuM3AAVAPMxlL3+R0gNZIkSUoKTsEpBIWl0BSWP4e+PqkqKfeYiP5PQN269PV6wujX0uu00WP5ddLosYU6ZfTYRv347+O/j/8+/vvNSvfA2wmT6PfyeztlEl07TeYMaJLY9PHSxk8wZUBPaVmfaJo+KbfzpQpA+9O0fQKomjJVALZ9pUli2wB1O2OqaPtKk0RpvB7PmKrONFGl8Xo9Y7r28gRQiz9lElWAWv5JA1AbOGUUoLZwxnBZmzhnahtnzEQHAA==", 102, 42],
  tl_w: ["data:image/webp;base64,UklGRkYAAABXRUJQVlA4TDoAAAAvG8AIEBcgEEiS2R9xDYFAEtD+egsEklT2h3z+A/4VEGTbTHKSI/0NIvofANCTezmXzulBPVAPdNEI", 7, 9],
  tls: ["data:image/webp;base64,UklGRtQAAABXRUJQVlA4TMgAAAAvW8AXEAa2kSQ5SQaXWAiNkPXpq2LMQyBABPlf0OMAQbaNyswmMqgbvv+M3EZSlByzzPCDcbuAcErlxH97fOGTmNCz6YkJ/Y4de55M6NP2J7QTE/o0f2JCj7aVqp04YrdYYohs/Fn11kCVC7nJbvHnMX7Ezlf/ewcX6lNsnvzwJbls/nsVF2pT/Png2+k3Qt4zAhdyEktyUmxd/I0JuelZdnbUfXdeVRhr3JiZ8T/b+r/786DHvyz/fy0m1KbYP0QuNJiLqmyYGA==", 23, 24],
  tmi: ["data:image/webp;base64,UklGRnIAAABXRUJQVlA4TGYAAAAvV8JHEB8gECCU+T+RYUMgQAjz3+OAgISwz/8yx/wH4F9RQVEjSUqbXJNncvfgzTAR/Z8AwLuT5gJy605fRG4d6kvIrUtd/pP/5D/5T/6T/+Q/+U/++yLCe8RZQnjqTmcR4d3JGgI=", 150, 72],
  tmib: ["data:image/webp;base64,UklGRmoAAABXRUJQVlA4TF0AAAAvV8JHEBcgEEhiHXVKgUAS0P56C2ST8+W/eOY/4F+BoraRnJBcksF5714mov8TANidNBeQ1Z0uIqtDXUJWlxr/xX/xX/wX/8V/8V/8F/99EWGPyBLC/pBFhN3JGgIA", 150, 72],
  todo: ["data:image/webp;base64,UklGRv4AAABXRUJQVlA4TPIAAAAvr8JLECcgJCBc87+54JSatg2YkCp/EmWybgJJm8VepAU4zzf/AfhVyncGjtpIkqSiMBSKwlAY/pyu3Xc8QoqI/rNgJElQtSyej/3bfFqUzScX2D1RtusB/y+ahwf8XkQPH7iuG8cX6ADQ8p8ocN0pdABo+U8UuO4UOgC0/CcKXHcKHQBa/hMFrjuFDgAt/4kC151CB4CW/0SB606hA0DLf6LAdafQAaDlP1HgulPoANDynyhw3Sl0AGj5TxS47hQ6ALT8JwpcdwodAFr+EwWuO4UOAC3/iQLXnUIHgNayuH5new/4HgfKdmcsgOt/DlGBAQ==", 172, 76],
  ttl: ["data:image/webp;base64,UklGRm4BAABXRUJQVlA4TGEBAAAvn8ghEEegJpIU5v3LIqjAAUOZK2wQZNtUbP44R7iaRlKgs3/HYwMrGKCmRAbzHwD/n0poZzkyhza0BAe17baNKYSCKYRCKYhCKZSCcGdI6cr6OudF9N8JJEmKVGXa3T3TzOyTagu9hNgWEg+9u/cd1/25cJCVNplvwGzbBtzNmAf3ceEjcJzcz30JkJpbmQPvsEx7TpBE6BygDRlhlm/A7JO1dNzDLlfPrVRWDyIFoqnrN4YjTTKU19BXD+Ln1xEz4zTipKzndgmJfZ+Drb0qOn4jTGKU3NDg+zqgNFTWg0h3aK+KjoXY6znYQZKjlIbSehC/sY4YnZElhT23y3MosYqO2kiSKKUd9nkOdo4W12HnM6KksOd1qQ4NVtGRG0GSpXyG3noQv7GOGO+wp3OwNVdDB0mUE5mH18phZe3YD+YhP1Xqxn5QD62515LEOyxDHUm0Qz35XzrgDuVE/IcaaQA=", 552, 34],
  up7: ["data:image/webp;base64,UklGRi4AAABXRUJQVlA4TCEAAAAvG8ADEDWobduG+f9qb+nZrYj+T4DDAlx+D+H7KL2LdwEA", 7, 4],
  v_bs: ["data:image/webp;base64,UklGRm4AAABXRUJQVlA4TGIAAAAvb8AbEB8gJCDM87/b4oZAIAlof70FAoQt/zMuzH8A/8QExm3bSHKTadJNavbO3K8FIvo/AbqSqJcjgkiEgRHJDItIZxOIivzkOM+bIJxlNCw7wx6XcDIaliADNDCJRL0cDg==", 28, 28],
  v_deck: ["data:image/webp;base64,UklGRrgAAABXRUJQVlA4TKsAAAAvn8ApEAa2kSQ5IQwCIH+fjPDxMF+rvarXC0EASSQLzDHeQIPsQyZgsRJ+wYXSQQER5l+N27aRNKr3B7ozyMsOK4Osb37l94dVp/olTXu3sNqpfolvTxtWd6pf/M0+1w+t++461S/hTZZUyYjk9p/tP9t/tv9M9DiVqdUzp5SkLMl+izrmACTd57iTSlz0nf2tfglMkIa1+iUiQepv9UtkgtTd6hb5/pWpbggA", 40, 42],
  v_frame: ["data:image/webp;base64,UklGRrgAAABXRUJQVlA4TKwAAAAvn8AnEC9AFmAyf6YF0R1MGkTaNtM4/3AaTk8mYLH+56IJQBTzH4D/y2SxSgVGkSRFagtrYS1gYSzgX8s9FxHNj4j+K2zbtlE6eET7ANSp4QN1+OXXFz4NfPPqD58BvvlUwmcG3zyq4bOCb3YhfHbgm6ZSVqWgzwDfbMoG33SdgOd/D7aAHc4Q3zTki28W5IpvOkRy3pGJzOKbGcGzE98cCJ5VbLvLd+vX928C", 40, 40],
  v_lcd: ["data:image/webp;base64,UklGRlQAAABXRUJQVlA4TEgAAAAvT8ATEB8gJCBTogEmEBIQuin+D/NATdsGLC6JfXX+A+DeJwlKGkmS2mSbHJMH96MHIvo/AWAZjpmyx0yj1175d4IpyzEscww=", 20, 20],
  v_say: ["data:image/webp;base64,UklGRt4AAABXRUJQVlA4TNEAAAAvn8ApED9AJABhgFGq20bYorlBJEDCAbLR/9NcoZoAhCC7/otEItybxfwHgD/H60oSRlSjBFaRJNXBAhawgIVYwAIWxj/vyqZq+UtE/xW3bRspl37NAOkCYRnIIizDORBlAX45N6X45cSQRhfnQErwPFAkMW6cEvhlZzEO+7wc88az+GW0RovZNALz/r4pRWXz1jdAksbvPz9xgA5wzg3ejXzrjscztX7njqxWx4QwPpAz0sh5Nr8sRRgr88tO9OaXAxHFbH45ElGM5pvr+7cTAAA=", 40, 42],
  v_wm: ["data:image/webp;base64,UklGRuYAAABXRUJQVlA4TNoAAAAvn8ApED9AJABBt8H/EQZ4YoMnRAIQDhimeyu74A7FjCRB8x+Oi3xNVmgBNvMfAPyXe5aIFI9mrQVGkSSFOQtYiAUsrAUsnAX8191Bkk3V8ktE/xW3bRspl37NAOkCtgzQwpahHOCiBaCXuzZoEaKXOwY4LfLWygHGAOYELebMm+tlZ63FPu31yBtX0UuyFEA1jqy2V042lpwBjRq///zEwRRAOSd4N/KtOx7N9P6dO7LeFWOWH3Dn3tG6V9PLWgYtVqaXtfDuaFemlxtCimp6uSWkyKab4/u3Yw==", 40, 42],
  v_wp: ["data:image/webp;base64,UklGRugAAABXRUJQVlA4TNsAAAAvn8ApED+gpm0k5sb7QuN5VP7rY3kmitq2gUKgDC7+n1EckQCE7oWB3DRGsmD+A8D/H0MiVy7as7CAUSRJYc4CFmIBC1hYC2cB/3V3kGRTtfwS0X/FbdtGyqVfM0C6gC0DtLBlKAe4aAHo5a5NWoTo5Y4BTou8tXKAOYHeQYve8+Z62VlrsU97PfLGVfSSLAVQjSOr7ZWTjSVnQKPG7z8/cTAFUM4J3o18645HM2N8545sDMWY5QfcuXe07tX0spZJi5XpZS28O9qV6eWGkKKaXm4JKbLp5vj+7RgA", 40, 42],
  v_ws: ["data:image/webp;base64,UklGRuQAAABXRUJQVlA4TNcAAAAvn8ApED9ApgEhgEI+/R8FFDFFiAQgHLDBfi801SNkGhBeU14sDYTwSTD/AcD+L9WTlGZWkAJGkSSFOQtYiAUsnAUsYGH9191Bkk3V8ktE/xW3bRspl37NAOkCtgzQwpahHOCiBaCXu9ZpEaKXOwY4LfLWygF6B8YALcbIm+tlZ63FPu31yBtX0UuyFEA1jqy2V042lpwBjRq///zEwRRAOSd4N/KtOx7NzPmdO7I5FWOWH3Dn3tG6V9PLWjotVqaXtfDuaFemlxtCimp6uSWkyKab4/u3YwA=", 40, 42],
  v_wy: ["data:image/webp;base64,UklGRuQAAABXRUJQVlA4TNgAAAAvn8ApED+gEAAaJoDEE8sjiF0ShWwkQSOwBp+/13kcmYCFX0uZRFkFhSSY/wBy/w8CfFMuLSgDo0iSwpwFLMQCFs4CFrCw/uvuIMmmavklov+K27aNlEu/ZoB0AVsGaGHLUA5w0QLQy13rtAjRyx0DnBZ5a+UAvQNjgBZj5M31srPWYp/2euSNq+glWQqgGkdW2ysnG0vOgEaN339+4mAKoJwTvBv51h2PZub8zh3ZnIoxyw+4c+9o3avpZS2dFivTy1p4d7Qr08sNIUU1vdwSUmTTzfH92zE=", 40, 42],
  vb_cam: ["data:image/webp;base64,UklGRhYBAABXRUJQVlA4TAkBAAAvd8AhEC9AmG00uL2nfzinQZBtU6CxX/EE2TYjG9KkD3KCbJsCD+e+D+D/Z0og18Aqsp06sYCFayEWsIB/LbTNgzBzM/2L6D8jt20jyRcBbjr7PEKS0TCSDDtqZ0eY72hH+F2u4kxNd1Zx5sRqhDNZq5MOGKVhTWzVwhzVO2xhzriSv4S1W9IFGqZf7Pl1imovAHcA/iRjNMOT+n8swBuzuDyvcadaAObMaeWGcadOAPaIqHpSaaoirJnTymkF+DYncxxxE8/Gxhu72EgqkXmrORPJWmfV98ys8ceTXKXqG28i8apnNMxatvsaZ7LinKWJvQLfWJOtolFv1usYcyipeEaZomRnW0AAAA==", 30, 34],
  vb_end: ["data:image/webp;base64,UklGRioBAABXRUJQVlA4TB4BAAAvd8AhED+gEAAaJoIgavOYv9LVINTAuAZ6mL9C+legoG0bpjj2L4PxpzaCbJsCD+e+DwD/fyYB1NuxRFalA1aRrdbBQi1gIRZiAQu1UP2vC4TMXKZ/Ef1n5LZtJPkiwMns8wlJRsNIMuyo3b3CfFc7wu9yFWdqurWKM1k7S/IKZ7JWJx1wloY1sVULc1T3cAtzzi35S6Dtkl44gnTHkUxfHAvpArPYasSsH7xr+X9EkvvfMsYbGC7Pa9ypFjPmjIGyw6jzSZWxR0TVk0pTFWHNGL6YrXS+jcEcR9zEu7HxBodBUonMm+ZMJHOuVd8rQ+OPJ7lK1TfeROJVz2qYObH7Gmey4lwlBO/AN9Zkq2jV2/U6xixKKp5RpijZ3RYQ", 30, 34],
  vb_mic: ["data:image/webp;base64,UklGRiQBAABXRUJQVlA4TBgBAAAvd8AhEC9AmG00uL2nfzinQZBtU6CxX/EE2TYjG9KkD3KCbJsCD+e+D+D/Z0og1+Aqst26EYVQEAVREAXzx5JWb89cTf4i+u/AbSRFylCk6t5jeAMVh6SDigMds71POmzrRsRZLcLMTNaLMNOxGcFM1eZkA57RgZrcpgU5Ind4BTnPlbER9t/DNtjqLp379d0QyRD5djDfgRk7Fcnuw3b4av+tsw9WqpevG2zMYJ4v+RtqesWdauSoerlh2JkTZvQQiUQyaSJEqFH10o2YY1NFTiDhyHtzw40vdlIamUXVmMnknF5k75k3/ERSi0Riw00mUfRrTcc5PrOGmaoE99IN/whiQ001ylqj3ihDTFNagwgyQ6PauwIE", 30, 34],
  vb_spk: ["data:image/webp;base64,UklGRiIBAABXRUJQVlA4TBUBAAAvd8AhEC9AmG00uL2nfzinQZBtU6CxX/EE2TYjG9KkD3KCbJsCD+e+D+D/Z0og1+CojSRJKgpNoSgkhabQ/LHMzNbZUpb2F9F/Rm7bRpIvAtx09nmEJIMwkgw7emdXmN/RifC7XMWZnq5WcaZiPcKZrPXJBKzWsCa2bmEOcIdHmLOuZCaAeaiaJXtuAGvy9gvwK5MBJ7b791C9gypz6t/gPPT8Y2ehIisdVd6Yxe35jDvdosqcva3cMO70iSp7RABPOg0QYc3eRkwqnW97M8cRN/FsbLyxi42kEpm3mjORnFOrfs/MGn88yVWAb7yJxKve0TDn2O7XOJMV5yxN7BX4xppsFY16s17HmKKUIkKZpmRnR0AAAA==", 30, 34],
  wv_d: ["data:image/webp;base64,UklGRioBAABXRUJQVlA4TB0BAAAvY8EcAF+goG0bRuXP9+3SUNpIEmK//yb/FZMCAkmbvX/nO//x73DGcsfDFQ42Nm7STRmkM8CqbbtqFQu1UAtYqAUsYAELWIiFWkBe3hnN/ti9j70j+q/IbdtGuhidRp5xN42FZYcbkPwgat0UMudNhyGsmULD8alF8YK1U+i2fyuKG7wt2VGn0nrZ4Zb96ethivWe+Vx4wbrJll7D9qVTvMBWZq2DAamKvOA7t2/bvADhizxhl325/ADNunSqXM+78AK86TIpyNwlGZCqWuvECX4i79sIE0sImYcv41jfvKtc7+lFDCrmHfClw7SgQy/tVvXolBe8miJJpGCaSBJfeArF+sOby/XRjpwAc+IEmBMpgOCjqibICf5E3hcA", 89, 29],
  wv_g: ["data:image/webp;base64,UklGRvwAAABXRUJQVlA4TPAAAAAvY8EcAE+gqG0jpvyh9t3bA4eCtm0Y/jyLYP9Pbds2zP/Peq0p8x8EpsbfczH8C42b1Tk6S0QGV7FtOw0WYgELz0IsYAELWMACel9JPx8n7eyI/ity27aRLka6jD7juOjW2Xc4BOkPtmhMWxyCxuQL1CZvsJPAliV13nc4Amrm7b/4Ar1piS+ANI46IMgM9AXvuXUAX6DwRp9Q2FnpH1AzLyT9vO3iC/SmFVPQWIBVkGXoqJMn+EReB4XJJcAZNfM5hX5+TS9XoDmZAjlmKFfqCT6T10+omE+Z089v7egJNCdPoDmZAglOQ7mDnuAn8jo=", 89, 29],
  wv_n: ["data:image/webp;base64,UklGRgQBAABXRUJQVlA4TPgAAAAvY8EcAE+guG0bN5fek9fh1DaS1Abf+4eMDLWRbNDhh0z0J1Wa+Y/3/5wTodSDu+hZouxuEib/GThqI0mShkJSKApFoSg0haLQFJpC0537zEfO7Cqi/4rctm2ki5Euo88YNrWFyw4DIfWBGcdkphA4Jl3ANmkDYJqbRUzzZYepD5v5/F90Ad8UoQuAmLnWAYSMFXXBO7cOALqA4Y06IRNwXz7AZp4ZsZzPu+gCvsldFMzMUSdkrrrWSRN8kdfdGSaV4F4Km3lrmcv5nl6qgHMSBXRsq5adaoJv8nqtLOa9t7acH+2oCTgnTcA5iQIK9lXrCWqCv8jrFQ==", 89, 29],
  x7: ["data:image/webp;base64,UklGRjAAAABXRUJQVlA4TCMAAAAvF8AFEDWobduG+f/qTL3NSkT/J0BU1HfPMTeAD/VGvybqPAA=", 6, 6],
  you: ["data:image/webp;base64,UklGRmgAAABXRUJQVlA4TFsAAAAvj8AjAA9w8PkDf59df/7jAawiSXZyDta/y3UwhBeAO9JfRP8nIP5+g2oAKIHmg3BL+ej+J24pX7TiQcQuSjCohjoBKjBN5aObjsFkHlEuhh+Bx5SJyRfhGaUBAA==", 36, 36]
};
const MS_CSS = "@import url(\"https://fonts.googleapis.com/css2?family=Jua&family=M+PLUS+Rounded+1c:wght@800&family=Nanum+Pen+Script&family=Klee+One&family=Noto+Sans+KR:wght@700&family=DotGothic16&display=swap\");@import url(\"https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css\");.mss{position:relative;box-sizing:border-box;overflow:hidden;overflow:clip}.mss *{box-sizing:border-box;margin:0;padding:0}.mss i,.mss em{font-style:normal}.mss button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:inherit}.mss button:focus-visible{outline:2px solid #ffd84d;outline-offset:2px}.mss .px{image-rendering:auto;display:block;flex:none;max-width:none}.mss .gs{position:relative;font:10px/12px Galmuri9,\"DotGothic16\",sans-serif;color:#2b2420;-webkit-font-smoothing:none;overflow:hidden}.mss .wrap{position:relative;margin:0 auto}.mss .tx{display:flex;align-items:center;justify-content:center;white-space:nowrap}.mss .tx.l{justify-content:flex-start}.mss .tx.rt{justify-content:flex-end}.mss .f12{font:700 12px/12px Galmuri11,\"DotGothic16\",sans-serif}.mss .f11{font:700 11px/13px Galmuri11,\"DotGothic16\",sans-serif}.mss .f9{font:10px/12px Galmuri9,\"DotGothic16\",sans-serif}.mss .ju{font:400 14px/1 Jua,Galmuri11,sans-serif;color:#fff;--o:#2b2420}.mss .wr{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}.mss .ol{--o:#2b2420;text-shadow:-1px -1px 0 var(--o),0 -1px 0 var(--o),1px -1px 0 var(--o),-1px 0 0 var(--o),1px 0 0 var(--o),-1px 1px 0 var(--o),0 1px 0 var(--o),1px 1px 0 var(--o)}.mss .ol2{font:400 13px/1 Jua,Galmuri11,sans-serif;color:#fff;letter-spacing:1px;text-shadow:-1px -1px 0 #2b2420,0 -1px 0 #2b2420,1px -1px 0 #2b2420,-1px 0 0 #2b2420,1px 0 0 #2b2420,-1px 1px 0 #2b2420,0 1px 0 #2b2420,1px 1px 0 #2b2420,0 2px 0 #2b2420,1px 2px 0 var(--s,#d9688e)}.mss .hj{font:400 12px/12px Galmuri11,\"DotGothic16\",sans-serif;text-shadow:1px 0 0 currentColor}.mss .hw2{text-shadow:1px 0 0 currentColor,-1px -1px 0 #fff,0 -1px 0 #fff,1px -1px 0 #fff,-1px 0 0 #fff,1px 0 0 #fff,-1px 1px 0 #fff,0 1px 0 #fff,1px 1px 0 #fff,2px -1px 0 #fff,2px 0 0 #fff,2px 1px 0 #fff}.mss .hw2 b{font-weight:700;text-shadow:-1px -1px 0 #fff,0 -1px 0 #fff,1px -1px 0 #fff,-1px 0 0 #fff,1px 0 0 #fff,-1px 1px 0 #fff,0 1px 0 #fff,1px 1px 0 #fff}.mss .sg{font:800 13px/15px \"M PLUS Rounded 1c\",\"Noto Sans KR\",sans-serif;-webkit-font-smoothing:auto}.mss .bx{position:relative;isolation:isolate}.mss .bf{position:absolute;inset:0;z-index:-1;border-style:solid;border-color:transparent}.mss .cut{position:absolute;left:0;top:0;width:100%}.mss .cut.sh{filter:drop-shadow(0 2px 0 rgba(43,36,32,.42))}.mss .cut>i{position:absolute;top:0;bottom:0;background-repeat:no-repeat}.mss .tk2{display:flex;align-items:center;overflow:hidden;white-space:nowrap}.mss .tk2.ce{justify-content:center}.mss .tki{display:inline-block;flex:none}.mss .tk2.mq{justify-content:flex-start;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 var(--f,4px),#000 calc(100% - var(--f,4px)),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 var(--f,4px),#000 calc(100% - var(--f,4px)),transparent)}.mss .mq .tki{animation:mq var(--d) linear infinite;padding-left:var(--f,4px)}.mss .gap{display:inline-block;width:28px}.mss .fr{pointer-events:none;z-index:9}.mss .plate{display:grid;isolation:isolate;z-index:2}.mss .plate b{display:flex;align-items:center;justify-content:center;height:20px;margin-top:2px;--s:#b8446c}.mss .plate.py b{--s:#c98a1e}.mss .plate.pm b{--s:#1c7860}.mss .plate.ps b{--s:#27739a}.mss .rb{display:block}.mss .hit::after{content:\"\";position:absolute;inset:-10px;z-index:3}.mss .tb .hit::after{inset:-14px -1px -9px}.mss .fold.hit::after{inset:-9px -14px -5px}.mss .tkb.hit::after{inset:-8px -2px -4px}.mss .go.hit::after{inset:-9px -12px -9px}.mss .hm i,.mss .hm{display:block}.mss .hm i{background-size:132px 54px}.mss .nu{display:flex}.mss .nu i{height:14px;margin-left:-2px}.mss .nu i:first-child{margin-left:0}.mss .hd{z-index:3}.mss .room{overflow:hidden;background-size:8px 580px}.mss .ovl{position:absolute;inset:0;background:#a9b9c9;opacity:.62}.mss .stars{position:absolute;inset:0;background:radial-gradient(#fff 1px,transparent 1.5px) 10px 20px/62px 54px,radial-gradient(#ffe25a 1px,transparent 1.5px) 40px 46px/94px 80px}.mss .rainy,.mss .snowy,.mss .rn{position:absolute;inset:0;overflow:hidden}.mss .rainy::before,.mss .snowy::before,.mss .snowy::after,.mss .rn::before{content:\"\";position:absolute}.mss .rainy::before{inset:-56px -8px 0 0;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='56' shape-rendering='crispEdges'%3E%3Cpath d='M10 4h2v6h-2zM8 10h2v4h-2zM34 30h2v6h-2zM32 36h2v4h-2zM22 44h2v5h-2z' fill='%23b9c8ff'/%3E%3C/svg%3E\")}.mss .snowy::before{inset:-44px -12px 0 0;background:radial-gradient(#fff 1.2px,transparent 1.6px) 6px 4px/40px 44px}.mss .snowy::after{inset:-50px -10px 0 0;background:radial-gradient(#fff 1px,transparent 1.4px) 24px 26px/56px 50px}.mss .rn::before{inset:-14px -3px 0 0;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='14' shape-rendering='crispEdges'%3E%3Cpath d='M5 1h1v2h-1zM4 3h1v2h-1zM14 8h1v2h-1zM13 10h1v2h-1z' fill='%23a9b6ff'/%3E%3C/svg%3E\")}.mss .rn.sn::before{inset:-9px -2px 0 0;background:radial-gradient(#fff 1px,transparent 1.3px) 2px 2px/9px 9px}.mss .chibi{position:absolute;inset:0}.mss .room img:not(.glow){image-rendering:pixelated}.mss .tap{z-index:1}.mss .pips{position:absolute;left:52px;top:34px;display:flex;gap:1px}.mss .tgs{display:flex;gap:6px}.mss .tg{position:relative;display:block;flex:none;height:28px;padding:4px 4px 0 28px}.mss .tg b{position:relative;display:flex;align-items:center;justify-content:center;height:24px;min-width:26px;padding:0 1.5px;white-space:nowrap;--o:#fff}.mss .gls{overflow:hidden;background-size:100% 100%}.mss .pkw{overflow:hidden}.mss .cm{font:400 12px/12px Galmuri11,\"DotGothic16\",sans-serif;color:#fff;text-shadow:1px 0 0 #fff,-1px -1px 0 #a3214d,0 -1px 0 #a3214d,1px -1px 0 #a3214d,2px -1px 0 #a3214d,-1px 0 0 #a3214d,2px 0 0 #a3214d,-1px 1px 0 #a3214d,0 1px 0 #a3214d,1px 1px 0 #a3214d,2px 1px 0 #a3214d}.mss .cd{font:400 15px/16px Galmuri14,Galmuri11,sans-serif;letter-spacing:1px;text-shadow:1px 0 0 #2b2420,2px 0 0 #2b2420,0 1px 0 #2b2420,1px 1px 0 #2b2420,2px 1px 0 #2b2420}.mss .bub{height:39px;min-width:84px;padding:4px 10px 0;font:400 14px/1 Jua,Galmuri11,sans-serif;display:flex;justify-content:center;white-space:nowrap}.mss .bub>span,.mss .bub>b{position:relative;height:24px;display:flex;align-items:center}.mss .bub>b{font-weight:400;margin-left:4.5px;color:#ffd84d;text-shadow:-1px -1px 0 #2b2420,0 -1px 0 #2b2420,1px -1px 0 #2b2420,-1px 0 0 #2b2420,1px 0 0 #2b2420,-1px 1px 0 #2b2420,0 1px 0 #2b2420,1px 1px 0 #2b2420,0 2px 0 #3b5bd0,1px 2px 0 #3b5bd0}.mss .tkb,.mss .dck,.mss .fold,.mss .bt,.mss .st,.mss .skr{display:block}.mss .tkb:active,.mss .dck:active,.mss .fold:active,.mss .bt:active,.mss .st:active,.mss .skr:active,.mss .rb:active,.mss .go:active,.mss .cb:active{transform:translateY(2px)}.mss .ept{position:absolute;left:10px;top:5px;display:flex;gap:1px;font:400 13px/1 Jua,Galmuri11,sans-serif}.mss .ept span{position:relative;height:18px}.mss .ept b{position:absolute;inset:-2.5px 0 auto;height:24px;display:flex;align-items:center;justify-content:center;font-weight:400}.mss .tt{font:400 14px/1 Jua,Galmuri11,sans-serif}.mss .tt .tki{line-height:24px}.mss .eq{overflow:hidden}.mss .eq i{position:absolute;left:0;right:0;top:0;height:180px}.mss .eq u{position:absolute;width:3px}.mss .ging{position:absolute;left:6px;top:6px;right:6px;bottom:8px;background-size:16px 16px}.mss .fc{overflow:hidden;background-size:4px 36px;clip-path:polygon(4px 0,32px 0,36px 4px,36px 32px,32px 36px,4px 36px,0 32px,0 4px)}.mss .ava{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;max-width:none}.mss .kao{font:11px/13px Arial,\"Noto Sans CJK JP\",sans-serif;color:#c62d5f}.mss .fl{position:absolute;left:8px;top:55px;width:148px}.mss .fl p{display:flex;align-items:center;gap:5px;height:18px}.mss .fl i:not(.gap){display:block;border-top:1px dashed;border-color:inherit}.mss .fv{flex:1;min-width:0;height:14px}.mss .pct{position:absolute;right:18px;top:129px}.mss .pgs{position:absolute;left:18px;top:152px;display:flex;gap:3px}.mss .mrun{position:absolute;top:131px;z-index:2}.mss .pth{position:absolute;left:18px;top:185px;width:320px;height:15px;display:flex;align-items:center;justify-content:space-between;white-space:nowrap}.mss .now{position:relative;height:15px;padding:0 8px}.mss .now b{position:relative;display:flex;align-items:center;height:14px;font-weight:400;color:#fff;text-shadow:0 1px 0 #b8446c}.mss .ppr{display:block}.mss .pbg{position:absolute;right:9px;top:9px;height:13px;min-width:28px;padding:0 6px}.mss .pbg b{position:relative;display:flex;align-items:center;justify-content:center;height:13px;font-weight:400;color:#c62d5f}.mss .hw{position:absolute;left:15px;top:29px;width:120px;height:37px;display:flex;align-items:center;justify-content:center;text-align:center;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;transform:rotate(-1deg);font-family:\"Nanum Pen Script\",\"Klee One\",cursive}.mss .hw.s1{font-size:19px;line-height:20px}.mss .hw.s2{font-size:15px;line-height:16px}.mss .hw.s3{font-size:13px;line-height:12px;letter-spacing:-.3px}.mss .cl3{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;-webkit-line-clamp:3}.mss .s1 .cl3{-webkit-line-clamp:1}.mss .s2 .cl3{-webkit-line-clamp:2}.mss .cfull{position:absolute;left:-4px;bottom:84px;width:200px;padding:8px 10px;background:#fff;box-shadow:0 0 0 2px #2b2420,2px 3px 0 1px #1e1815;font:16px/17px \"Nanum Pen Script\",\"Klee One\",cursive;white-space:normal;word-break:keep-all;z-index:5}.mss .cfull:after{content:\"\";position:absolute;left:30px;bottom:-7px;width:10px;height:10px;background:#fff;box-shadow:2px 2px 0 0 #2b2420;transform:rotate(45deg)}.mss .td{position:absolute;left:188px;width:150px;display:flex;flex-direction:column}.mss .td p{height:12px;display:flex;align-items:center;gap:6px}.mss .td em{position:relative;flex:none}.mss .td .x .tki{color:#857058;text-decoration:line-through}.mss .sd2{filter:drop-shadow(0 2px 0 rgba(43,36,32,.42))}.mss .vz{position:absolute;left:8px;right:8px;bottom:4px;height:22px;overflow:hidden}.mss .vz i{position:absolute;left:0;right:0;top:0;height:88px}.mss .vz u{position:absolute;width:4px;background:repeating-linear-gradient(0deg,transparent 0 2px,#27404f 2px 3px),linear-gradient(0deg,#7fe0c6 0 8px,#ffd45a 8px 15px,#ff8fb3 15px 24px)}.mss .skn{position:absolute;left:316px;top:79px;height:14px;display:flex;align-items:flex-end;gap:2px}.mss .skn em{line-height:10px;color:#77604c}.mss .pl{position:absolute;left:16px;top:14px;width:324px}.mss .pl p{position:relative;height:24px;display:flex;align-items:center;gap:6px;padding-left:2px}.mss .pl p+p{height:25px;border-top:1px dashed #e3c98a}.mss .pl .k .tk2{color:#857058}.mss .pl .sm{margin:-3px 18px -3px 0}.mss .ho{flex:none;width:18px;height:18px;margin-right:24px;border:1px dashed #cfae62;border-radius:50%}.mss .pol.blank{filter:grayscale(1) brightness(1.18);opacity:.75}.mss .cmh{position:absolute;left:20px;top:174px;height:14px;display:flex;align-items:center;gap:6px;white-space:nowrap}.mss .cmh>b{position:relative;top:1px}.mss .cmh span{position:relative;height:14px;min-width:46px;padding:0 5px}.mss .cmh span b{position:relative;display:flex;align-items:center;justify-content:center;height:13px;font-weight:400;color:#1c7860}.mss .cmt{position:absolute;left:20px;line-height:13px}.mss .ttn{position:absolute;left:25px;top:10px;width:122px;height:18px;display:flex;align-items:center;justify-content:center;gap:2px}.mss .ttn>i,.mss .ttn>span{flex:none}.mss .ttn span{position:relative;height:18px}.mss .ttn b{position:absolute;inset:-.5px 0 auto;height:20px;display:flex;align-items:center;justify-content:center;font:400 13px/1 Jua,Galmuri11,sans-serif}.mss .ssc,.mss .spl{position:absolute;inset:0}.mss .flr{position:absolute;inset:-4px;background-size:24px 24px}.mss .sdr{position:absolute;left:0;top:0;width:148px;height:144px}.mss .sfx{position:absolute;left:106px;top:28px;font-size:14px;white-space:nowrap;opacity:0;--s:#d9688e}.mss .stm{position:absolute;left:195px;top:55px;width:132px;height:38px;display:flex;align-items:center;font:16px/17px \"Nanum Pen Script\",\"Klee One\",cursive;word-break:keep-all;text-wrap:balance}.mss .stm.s3{font-size:13px;line-height:12px}.mss .stm.none{color:#857058}.mss .crh{position:absolute;left:41px;top:1px;height:21px;display:flex;align-items:center;gap:6px;white-space:nowrap}.mss .crh>span{position:relative;width:30px;height:14px;margin-top:-2px}.mss .scr p{position:absolute;left:9px;top:30px;width:134px;line-height:14px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}.mss .dim{background:#2b2420;cursor:pointer;transition:opacity .25s steps(5);animation:fade .25s steps(5) backwards}.mss .dim.tkd{background:rgb(31,12,50);cursor:default}.mss .spr{pointer-events:none;transition:top .25s steps(5)}.mss .spr button{pointer-events:auto}.mss .sy{display:block}.mss .sy p{position:absolute;font:12px/18px Galmuri11,\"DotGothic16\",sans-serif;word-break:keep-all;overflow-wrap:anywhere;text-align:left}.mss .sy .sm1{line-height:16px}.mss .sy .sm2{font:10px/14px Galmuri9,\"DotGothic16\",sans-serif;max-height:70px;overflow-y:auto}.mss .sy .dimt{opacity:.55;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}.mss .nx{position:absolute;right:16px;bottom:14px}.mss .endl{position:absolute;right:16px;bottom:12px;display:flex;align-items:center;gap:4px;color:#77604c}.mss .endl img{filter:brightness(.42)}.mss .up{z-index:6}.mss .tb{position:absolute;display:flex;gap:3px}.mss .tb button{position:relative;display:block;height:16px;color:#77604c}.mss .tb .on{color:#2b2420}.mss .th{z-index:6;pointer-events:none}.mss .th p{position:absolute;inset:0;width:190px;height:86px;padding:0 24px;display:grid;place-items:center;text-align:center;font:12px/17px Galmuri11,\"DotGothic16\",sans-serif;word-break:keep-all;text-wrap:balance}.mss .th p.sm{font:10px/14px Galmuri9,\"DotGothic16\",sans-serif}.mss .pf.c{position:absolute;inset:0}.mss .scn{overflow:hidden;background-size:8px 100%}.mss .pip{overflow:hidden;background:#dff3fb}.mss .pip.no .ava{display:none}.mss .pip.no{filter:grayscale(.55) brightness(.72)}.mss .cb{display:block}.mss .cb.no img{filter:grayscale(1) brightness(.62)}.mss .cb.no::before{content:\"\";position:absolute;left:6px;top:14px;width:18px;height:3px;background:#ff5c8d;box-shadow:0 0 0 1px #2b2420;transform:rotate(-45deg);z-index:1}.mss .bar{display:block;margin:0 auto;overflow:visible}.mss .bar:active{transform:translateY(1px)}.mss .bfc{overflow:hidden}.mss .epn em{color:#d02560}.mss .pil{display:flex;align-items:center;justify-content:center;padding-right:1px;white-space:nowrap}.mss .pil b{min-width:24px}.mss .pil.tt img{display:none}.mss .mini{color:#2b2420;display:flex;justify-content:flex-end;margin:0 auto;font:700 12px/12px Galmuri11,\"DotGothic16\",sans-serif;-webkit-font-smoothing:none}.mss .mini button{position:relative;display:flex;align-items:flex-start;height:22px;padding:.5px 27px 0 71px;white-space:nowrap}.mss .mini b{position:relative;height:18px;display:flex;align-items:center}.mss .fd{transition:opacity .15s steps(3)}.mss .off{opacity:0!important;visibility:hidden;pointer-events:none;transition:opacity .12s steps(3),visibility 0s .12s}.mss .bt:hover>img,.mss .st:hover>img,.mss .rb:hover>img,.mss .tkb:hover>img,.mss .dck:hover>img,.mss .fold:hover>img,.mss .go:hover>img,.mss .ppr:hover>img,.mss .bar:hover{filter:brightness(1.05)}.mss .bt:hover .ic,.mss .st:hover .ic{transform:translateY(-1px)}.mss .rainy::before{animation:rain .7s steps(14) infinite}.mss .snowy::before{animation:snw 3.2s steps(16) infinite}.mss .snowy::after{animation:snwb 3.2s steps(16) infinite}.mss .stars{animation:tw 2.6s steps(3) infinite}.mss .glow{animation:gl 5s steps(5) infinite}.mss .rn::before{animation:rn .6s steps(7) infinite}.mss .rn.sn::before{animation:snw2 2s steps(8) infinite}.mss .sky{animation-name:skyd;animation-iteration-count:infinite}.mss .chibi.draw{animation:bob .9s infinite}.mss .chibi.think{animation:lean 3.4s infinite}.mss .eff{animation:on .6s infinite}.mss .zz{animation:nod 1.6s steps(2) infinite}.mss .hop1{animation:hop .3s steps(3)}.mss .blk{opacity:0;animation:blk 4.2s infinite}.mss .peek{animation:peek 5s steps(1) infinite}.mss .brth{animation:bob 3.2s infinite}.mss .nod,.mss .nx,.mss .endl{animation:nod .8s infinite}.mss .hd{animation:ph .7s infinite}.mss .rl{animation:rl .8s infinite}.mss .eq i{animation:eq2 .9s steps(9) infinite}.mss .vz i{animation:vz 1s steps(4) infinite}.mss .mch{animation:nod 1.4s infinite}.mss .mch.jump{animation:jump .5s steps(9)}.mss .fly{position:absolute;left:50%;top:-14px;animation:fly .7s steps(8) both}.mss .tkb{animation:bob2 1.6s steps(1) infinite}.mss .opn{animation:op .35s steps(8) both}.mss .bar{animation:pop .25s steps(5) both}.mss .intro .inl{animation:inl .35s steps(6) both}.mss .intro .inr{animation:inr .45s steps(8) both}.mss .intro .inb{animation:inb .45s .1s steps(8) both}.mss .intro .pips img{animation:fade .1s both}.mss .intro .bt,.mss .dk.mv .bt{animation:pop .3s steps(5) both}.mss .intro .wk{animation:pop .3s .5s steps(5) both}.mss .intro .tkb{animation:pop .3s .65s steps(5) both,bob2 1.6s 1s steps(1) infinite}.mss .intro .ttl{animation:rev .4s .2s steps(9) both}.mss .spr{animation:spr .38s steps(8) both}.mss .win{animation:win .28s steps(6) both;transform-origin:50% 100%}.mss .pg{animation:flip .14s steps(3) backwards}.mss .mrun{animation:mrun 1s backwards}.mss .mhop{animation:mhop .26s steps(1,end),nod 1.2s infinite}.mss .ppr,.mss .pol{animation:pol .4s .25s steps(6) both}.mss .sm{animation:stmp .28s .45s steps(5) both}.mss .skg{animation:stmp .28s steps(5) both}.mss .st,.mss .skr,.mss .cfull{animation:pop .22s steps(4) both}.mss .dsi{animation:fade .15s steps(3)}.mss .lovein{animation:inb .35s .15s steps(6) both}.mss .sy,.mss .up{animation:inb .35s steps(6) both}.mss .pf{animation:pop .22s steps(4) both;transform-origin:0 50%}.mss .pf.b{animation-delay:.1s}.mss .pf.b2{animation-delay:.2s}.mss .pf.c{animation-delay:.32s}.mss .leav .win,.mss .leav .sy,.mss .leav .up,.mss .leav .th,.mss .leav .lovein{animation:out .18s steps(4) both!important}.mss .leav .spr{animation:sout .2s steps(5) both}.mss .leav .dim{opacity:0!important;animation:none;transition:opacity .2s}.mss .sdr{animation:sdrop .62s .35s steps(1,end) both}.mss .ssc{animation:sshk .62s .35s steps(1,end)}.mss .spl{animation:spile .62s .35s steps(1,end)}.mss .smo{animation:shopm .9s .35s steps(1,end)}.mss .sfx{animation:ssfx 1.3s .35s steps(1,end)}.mss .slt{animation:slate .01s 1.05s linear both}.mss .snw{animation:snod 1s steps(1,end) infinite}.mss .shd{animation:spnt .7s steps(1,end) infinite}.mss .sop{animation:sopn .24s steps(1,end)}.mss .scr{animation:scrd .3s steps(1,end)}@keyframes mq{0%,12%{transform:none}100%{transform:translateX(calc(var(--w) * -1))}}@keyframes rain{to{transform:translate(-8px,56px)}}@keyframes rn{to{transform:translate(-3px,14px)}}@keyframes snw{to{transform:translate(-12px,44px)}}@keyframes snwb{to{transform:translate(-10px,50px)}}@keyframes snw2{to{transform:translate(-2px,9px)}}@keyframes tw{50%{opacity:.35}}@keyframes gl{0%,100%{opacity:1}45%{opacity:.82}60%{opacity:.95}}@keyframes skyd{from{transform:translateX(var(--a))}to{transform:translateX(var(--b))}}@keyframes bob{0%,49%{transform:none}50%,100%{transform:translateY(var(--u,1px))}}@keyframes bob2{0%,49%{transform:none}50%,100%{transform:translateY(-2px)}}@keyframes lean{0%,60%{transform:none}61%,100%{transform:translate(var(--u),var(--u))}}@keyframes blk{0%,95%{opacity:0}96%,100%{opacity:1}}@keyframes on{0%,49%{opacity:1}50%,100%{opacity:0}}@keyframes nod{0%,49%{transform:none}50%,100%{transform:translateY(2px)}}@keyframes ph{0%,49%{transform:none}50%,100%{transform:translateX(2px)}}@keyframes rl{0%,49%{transform:none}50%,100%{transform:rotate(45deg)}}@keyframes peek{0%,62%,100%{transform:none}66%,72%{transform:translateY(-2px)}69%{transform:none}}@keyframes hop{0%,100%{transform:none}50%{transform:translateY(-6px)}}@keyframes eq2{to{transform:translateY(-180px)}}@keyframes vz{to{transform:translateY(-88px)}}@keyframes jump{0%{transform:none}15%{transform:scale(1.1,.86)}45%{transform:translateY(-22px) scale(.95,1.06)}80%{transform:scale(1.08,.9)}100%{transform:none}}@keyframes fly{from{transform:translateY(0);opacity:1}to{transform:translateY(-26px);opacity:0}}@keyframes op{from{clip-path:inset(0 0 90% 0)}to{clip-path:inset(0)}}@keyframes fade{from{opacity:0}}@keyframes pop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.1);opacity:1}100%{transform:none}}@keyframes inl{from{transform:translateX(-30px);opacity:0}}@keyframes inr{from{transform:translateY(-34px);opacity:0}70%{transform:translateY(3px);opacity:1}}@keyframes inb{from{transform:translateY(34px);opacity:0}70%{transform:translateY(-3px);opacity:1}}@keyframes rev{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(-4px -6px -6px -4px)}}@keyframes spr{0%{transform:translateX(-120px);opacity:0}60%{transform:translateX(6px);opacity:1}100%{transform:none}}@keyframes win{0%{transform:scale(.82) translateY(16px);opacity:0}65%{transform:scale(1.02);opacity:1}100%{transform:none}}@keyframes flip{from{transform:scaleX(0)}}@keyframes mrun{from{transform:translateX(var(--r))}}@keyframes mhop{0%{transform:none}25%{transform:translateY(-5px)}50%{transform:translateY(-7px)}75%{transform:translateY(-4px)}100%{transform:none}}@keyframes pol{0%{transform:rotate(-9deg) translateY(-10px);opacity:0}60%{transform:rotate(3deg);opacity:1}100%{transform:none}}@keyframes stmp{0%{transform:scale(2.4);opacity:0}60%{transform:scale(.9);opacity:1}100%{transform:none}}@keyframes out{to{opacity:0;transform:translateY(8px)}}@keyframes sout{to{transform:translateX(-120px);opacity:0}}@keyframes sdrop{0%,12%{transform:translateY(70px)}18%{transform:translateY(66px)}26%{transform:translateY(54px)}34%{transform:translateY(36px)}42%{transform:translateY(16px)}50%{transform:translateY(0)}56%{transform:translateY(-4px)}66%{transform:translateY(2px)}76%{transform:translateY(-1px)}86%,100%{transform:translateY(0)}}@keyframes slate{from{visibility:hidden}to{visibility:visible}}@keyframes sshk{0%,50%{transform:none}56%{transform:translate(1px,-1px)}66%{transform:translate(-1px,1px)}76%{transform:translate(1px,0)}86%,100%{transform:none}}@keyframes spile{0%,50%{transform:none}56%{transform:translateY(-4px)}66%{transform:translateY(-2px)}76%{transform:translateY(1px)}86%,100%{transform:none}}@keyframes shopm{0%,34%{transform:none}40%{transform:translateY(-4px)}48%{transform:translateY(-7px)}56%{transform:translateY(-4px)}64%{transform:none}72%{transform:translateY(-2px)}80%,100%{transform:none}}@keyframes ssfx{0%,24%{opacity:0;transform:scale(1.35)}27%{opacity:1;transform:scale(1.35)}33%,84%{opacity:1;transform:none}86%,100%{opacity:0;transform:none}}@keyframes snod{0%,49%{transform:none}50%,100%{transform:translateY(-1px)}}@keyframes spnt{0%,49%{transform:none}50%,100%{transform:translate(1px,1px)}}@keyframes sopn{0%{transform:translateY(5px)}35%{transform:translateY(-3px)}70%{transform:translateY(-1px)}100%{transform:none}}@keyframes scrd{0%{transform:translateY(10px);opacity:0}30%{transform:translateY(4px);opacity:1}60%{transform:translateY(-2px)}100%{transform:none}}.mss.rest .rainy::before,.mss .off .rainy::before,.mss.rest .snowy::before,.mss .off .snowy::before,.mss.rest .snowy::after,.mss .off .snowy::after,.mss.rest .rn::before,.mss .off .rn::before,.mss.rest .stars,.mss .off .stars,.mss.rest .glow,.mss .off .glow,.mss.rest .sky,.mss .off .sky,.mss.rest .chibi,.mss .off .chibi,.mss.rest .eff,.mss .off .eff,.mss.rest .blk,.mss .off .blk,.mss.rest .peek,.mss .off .peek,.mss.rest .brth,.mss .off .brth,.mss.rest .nod,.mss .off .nod,.mss.rest .hd,.mss .off .hd,.mss.rest .rl,.mss .off .rl,.mss.rest .eq i,.mss .off .eq i,.mss.rest .vz i,.mss .off .vz i,.mss.rest .mch,.mss .off .mch,.mss.rest .tki,.mss .off .tki,.mss.rest .snw,.mss .off .snw,.mss.rest .shd,.mss .off .shd{animation-play-state:paused!important}@media (prefers-reduced-motion:reduce){.mss *,.mss *:before,.mss *:after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}.mss .blk{opacity:0!important}.mss .sky,.mss .eff,.mss .snw,.mss .nod{animation:none!important;transform:none!important}}";
