// 필요 훅: useState, useEffect, useRef (react)
// 마시로 상태창 — 12/27 리뉴얼판(인게임 UI). 컴포넌트 이름 MashiroStatus는 그대로 둔다.
// ▸ 화면: 방(도트 마시로) 위에 HUD·달력·시계·간판, 말풍선, 말 걸기, 원형 메뉴(상태·약속·명령어), 카세트, 이번 화 제목.
// ▸ 처음에는 접힌 띠로 뜬다(defaultOpen이 true면 펼친 채). researching·nsfw 중 하나라도 true면 시간·장소만 있는 작은 칸으로 뜬다.
// ▸ 폭 560px 이상이면 PC 배치(640px 기준, 최대 720px), 좁으면 휴대폰 배치(380px 기준, 더 좁으면 통째로 축소).
// ▸ 숨은 기능: 의자에 앉은 도트 마시로를 빠르게 5번 누르면 비밀 창(모델 단계 명판·취재 봉투·TMI·최근 취재 메모)이 열린다.
// ▸ 새 값 4개(기능마다 로어북 문서 하나, 유저가 끄면 AI가 안 쓰고 칸이 사라진다). 등록할 때 기본값은 빈칸("")으로 둔다.
//   title="이번 화 제목" / promises="약속|done\n약속" (지킨 약속은 |done, 도장이 찍힌다)
//   bgm="곡명|아티스트|한마디" / line="말 걸기의 대사"(45자 안팎이면 휴대폰에서도 세 줄 안에 들어간다)
//   tmi="마시로가 {{user}} 모르게 한 일 한 줄"(30자 이내, 비밀 창 메모지). 비면 "오늘은 아무 일도 없었다. (아마)"
// ▸ 숨은 값(phase, nextUpdate, rejected, addedItems)은 화면에 안 쓴다. phase는 비밀 창 명판에만(취재 0회일 때의 이름, 5면 이름 뒤에 ?).
// ▸ 큰 그림(방·밤 덧칠·스탠드 빛·반신·도트 마시로)은 사이트(mayumaro.vercel.app/img/status/)에서 불러온다. 작은 부품은 이 코드 안에 들어 있다.
// ▸ 명령어 창은 기존 MS_CMDS 문구 그대로. 보내기를 누르면 sendMessage로 보낸다(필요 기능: sendMessage). 안 되면 복사한다.

function MashiroStatus(props = {}) {
  const p = props || {};
  const rootRef = useRef(null);
  const tm = useRef(null);
  const tapRef = useRef({ n: 0, t: 0 });
  const [width, setWidth] = useState(380);
  const [open, setOpen] = useState(msBool(p.defaultOpen));
  const [on, setOn] = useState(null);
  const [lv, setLv] = useState(false);
  const [md, setMd] = useState(false);
  const [intro, setIntro] = useState(true);
  const [hop, setHop] = useState(0);

  useEffect(() => {
    const update = () => { if (rootRef.current) setWidth(rootRef.current.clientWidth || 380); };
    update();
    if (typeof ResizeObserver !== "undefined" && rootRef.current) {
      const ro = new ResizeObserver(update);
      ro.observe(rootRef.current);
      return () => ro.disconnect();
    }
    return undefined;
  }, []);
  useEffect(() => () => clearTimeout(tm.current), []);
  useEffect(() => {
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
  useEffect(() => {
    if (!on) return undefined;
    const f = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, [on]);

  const d = msData(p);
  const w = width;
  const pc = w >= 560;
  const W = pc ? Math.min(w, 720) : Math.max(380, Math.min(w, 559));
  const H = pc ? 470 : 520;
  const z = w < 380 ? w / 380 : 1;
  const wrap = (kids, pad = 0) => (
    <div ref={rootRef} className="mss" style={{ width: "100%", paddingBottom: pad }}>
      <style>{MS_CSS}</style>
      {kids}
    </div>
  );

  // 취재·NSFW 장면: 시간·장소만 있는 작은 칸
  if (d.quiet && !open) {
    return wrap(
      <div className="mini" style={{ maxWidth: pc ? 720 : 560 }}>
        <MsB b="chip" k={5} lp={1} c="cp mn"><MsI n="mi_clock" /><b>{d.hm}</b><span>{d.location}</span></MsB>
        <button type="button" className="mnb hit" aria-label="상태창 펼치기" onClick={() => setOpen(true)}>
          <MsI n="br_pk" /><MsI n="hrt_w" x={6} y={7} />
        </button>
      </div>
    );
  }
  if (!open) {
    return wrap(<div className="wrap gs bw0" style={{ width: W, zoom: z }}><MsBar d={d} W={W} go={() => setOpen(true)} /></div>);
  }

  const bg = on === "bgm", talk = on === "talk", act = on && !lv, tk = talk && !lv, sec = on === "secret";
  const s = pc ? 2.5 : 2;
  const ox = pc ? Math.round(156 - (W - 10) / 2 / s) : Math.round(157 - (W - 10) / 4);
  const oy = pc ? 55 : 33;
  const X = (u) => Math.round((u - ox) * s), Y = (u) => Math.round((u - oy) * s);
  const wx = pc ? W - 368 : (W - 356) / 2;
  const hd = MS_HEAD[d.pose], hx = X(hd[0]), hy = Y(hd[1]), bh = pc ? 31 : 24;
  const g = 4, top = hy - bh - 10;
  const sp = MS_SP[d.pose];
  const away = d.pose === "empty"; // 취재 중: 방에 없으니 말 걸기 대신 연락하기
  // 도트 마시로를 빠르게 5번 누르면 비공개 창
  const tapMashiro = () => {
    const now = Date.now(), r = tapRef.current;
    r.n = now - r.t < 1200 ? r.n + 1 : 1;
    r.t = now;
    setHop((h) => h + 1);
    if (r.n >= 5) { r.n = 0; go("secret"); }
  };
  // 오른쪽 아래 카세트·제목·마시멜로 자리 (꺼진 칸은 빼고 쌓는다)
  const deckY = pc ? (d.title ? H - 100 : H - 64) : H - 66;
  const ttl = !d.title ? null : pc || d.bgm
    ? <MsTtl d={d} x={pc ? W - 366 : 14} y={pc ? H - 42 : H - 102} w={pc ? 352 : W - 28} />
    : <MsTtl d={d} x={W - 200} y={H - 58} w={188} />;
  const mochiY = d.bgm ? deckY - 44 : d.title ? H - 86 : H - 60;
  const winY = {
    two: pc ? 150 : 204, cmd: pc ? 190 : 244, bgm: pc ? 292 : 380,
    promise: (pc ? 452 : 506) - 151 - msPromH(d, pc), secret: pc ? 150 : 204
  };

  return wrap(
    <div className="wrap" style={{ width: W, zoom: z }}>
      <div className={"gs opn" + (lv ? " leav" : "") + (intro ? " intro" : "")} style={{ width: W, height: H }}>
        <MsRoom d={d} w={W} h={H} ox={ox} oy={oy} s={s} sp={!!act && !bg} hop={hop} />
        <div className={"fd" + (act ? " off" : "")}>
          {away || !d.bub[0].trim() ? null : (
            <MsB b="bw" k={8} st={{ position: "absolute", right: W - (hx - g), top }} c={"bb wk" + (pc ? " lg" : "")}>
              {d.bub[0]} <b className="r">{d.bub[1] || ""}</b><MsI n="td_w" c="tlr" />
            </MsB>
          )}
          <button type="button" className={"bx bb tkb hit" + (pc ? " lg" : "")} style={{ position: "absolute", left: away ? hx - (pc ? 48 : 40) : hx + g, top }} onClick={() => go("talk")}>
            <MsF b="bp" k={8} /><MsI n={away ? "tel_w" : "hrt_w"} /><b className="w">{away ? "연락하기" : "말 걸기"}</b><MsI n="tdl_p" c={away ? "tll mid" : "tll"} />
          </button>
          {away ? null : (
            <button type="button" className="tap" aria-label="마시로" onClick={tapMashiro}
              style={{ position: "absolute", left: X(sp[0]), top: Y(sp[1]), width: Math.round(sp[2] * s), height: Math.round(sp[3] * s) }} />
          )}
          {pc ? null : <MsMochi s={s} x={X(108)} y={Y(194) + 10} />}
          {ttl}
          {d.bgm ? <MsDeck d={d} x={W - 200} y={deckY} w={188} open={() => go("bgm")} /> : null}
          {pc ? <MsMochi s={2} x={W - 78} y={mochiY} /> : null}
        </div>
        {on ? (
          <>
            <i className="dim" onClick={talk ? undefined : close} style={{ ...msAt(5, 5, W - 10, H - 10), opacity: md && talk ? 0.42 : talk ? 0.16 : 0.28 }} />
            {bg ? null : talk && away ? <MsPhone d={d} x={pc ? 64 : 38} y={pc ? 46 : 100} /> : (
              <div className="spr" style={msAt(pc ? 24 : talk ? 9 : -14, pc ? (talk ? 42 : 129) : talk ? 86 : 16, 240, 336)}>
                <MsI n={"half_" + d.expr} c="brth" />
              </div>
            )}
          </>
        ) : null}
        <MsHudL d={d} c={tk || (act && !pc && !bg) ? "off" : ""} />
        <MsHudR d={d} W={W} c={tk ? "off" : ""} />
        <MsDock d={d} key={!pc && act ? "top" : "main"} x={!pc && act ? W - 168 : 16} y={!pc && act ? 108 : H - 64}
          on={act ? on : null} go={go} c={(tk ? "off " : "") + (!pc && !intro ? "mv" : "")} />
        {on === "two" ? <MsStatusWin d={d} x={wx} y={winY.two} close={close} />
          : on === "promise" ? <MsProm d={d} x={wx} y={winY.promise} close={close} pc={pc} />
          : on === "bgm" && d.bgm ? <MsBgm d={d} x={wx} y={winY.bgm} close={close} pc={pc} />
          : on === "cmd" ? <MsCmd x={wx} y={winY.cmd} close={close} />
          : sec ? <MsSecret d={d} x={wx} y={winY.secret} close={close} />
          : talk ? <MsTalk d={d} W={W} H={H} pc={pc} close={close} mind={setMd} /> : null}
        <MsB b="frame" x={0} y={0} w={W} h={H} c="fr" />
      </div>
      <button type="button" className={"bx fold hit fd" + (act ? " off" : "")} onClick={() => { setOpen(false); setOn(null); setLv(false); }}>
        <MsF b="tag_pk" k={5} lp={1} /><MsI n="up7" />접기
      </button>
    </div>, Math.ceil(20 * z) // 아래로 튀어나온 접기 탭 자리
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
function msData(p) {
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
    ep: String(v("episode", 26)), prog, done: prog >= 100 ? 14 : Math.floor((prog * 14) / 100),
    dl: msDday(v("deadline", 3)), rs: msDday(v("research", 2)),
    bub: String(v("bubble", "펜선|+3P")).split("|"),
    mFace: msKao(v("mashiroFace", "(╥﹏╥)φ")), expr, face: MS_FACE[expr],
    mStatus: String(v("mashiroStatus", "")), mOutfit: String(v("mashiroOutfit", "")),
    uName: String(v("userName", "당신")), uFace: msKao(v("userFace", "")),
    uStatus: String(v("userStatus", "")), uOutfit: String(v("userOutfit", "")),
    plan: msPlan(v("nextPlan", ""), v("nextDate", "")),
    todos, remain: todos.filter((t) => !t.done).length,
    memo: String(v("memo", "")), summary: String(v("summary", "")),
    line: String(v("line", "")).trim(),
    title: String(v("title", "")).trim(),
    bgm: bgm[0] ? bgm : null,
    promises: msList(v("promises", "")).slice(0, 4),
    material: String(v("material", "")).trim(), tmi: String(v("tmi", "")).trim(),
    phase: Number(v("phase", 1)) || 1, count,
    fu: msBool(v("userConfessed", false)), fm: msBool(v("mashiroConfessed", false)),
    dating: msBool(v("dating", false)), married: msBool(v("married", false)), broke: msBool(v("brokeUp", false)),
    quiet: msBool(v("researching", false)) || msBool(v("nsfw", false)),
    img: {
      draw: v("spriteDraw", MS_IMG + "sprite-draw.webp"), think: v("spriteThink", MS_IMG + "sprite-think.webp"),
      sleep: v("spriteSleep", MS_IMG + "sprite-sleep.webp"), empty: v("spriteEmpty", MS_IMG + "sprite-empty.webp"),
      effSleep: v("effSleep", MS_IMG + "eff-sleep.webp")
    }
  };
}

/* ───────── 부품 ───────── */

function msAt(x, y, w, h) { return { position: "absolute", left: x, top: y, width: w, height: h }; }
function msU(n) { return (MS_ART[n] || MS_ART.x7)[0]; }
function msSZ(n) { const a = MS_ART[n] || MS_ART.x7; return [a[1], a[2]]; }
function msCalm() { return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

function MsI({ n, x, y, s = 1, c, st }) {
  const z = msSZ(n);
  return <img src={msU(n)} alt="" draggable="false" className={"px " + (c || "")}
    style={{ width: z[0] * s, height: z[1] * s, ...(x !== undefined ? { position: "absolute", left: x, top: y } : {}), ...st }} />;
}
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
function MsB({ b, k, lp, x, y, w, h, c, st, children, ...r }) {
  return <div className={"bx " + (c || "")} style={{ ...(x !== undefined ? { position: "absolute", left: x, top: y } : {}), width: w, height: h, ...st }} {...r}><MsF b={b} k={k} lp={lp} />{children}</div>;
}
function MsPlate({ c, x, y, w, children }) {
  return <div className="plate" style={msAt(x, y, w, 23)}><i className="bf" style={{ borderWidth: "0 14px", borderImage: `url(${msU("pl_" + c)}) 0 56 fill/0 14px stretch` }} /><b className="o">{children}</b></div>;
}
function MsTag({ c, children, cl, st, on }) {
  const inner = <><MsF b={"tag_" + c} k={4} />{children}</>;
  return on
    ? <button type="button" onClick={on} className={"bx tag " + (cl || "")} style={st}>{inner}</button>
    : <span className={"bx tag " + (cl || "")} style={st}>{inner}</span>;
}
function MsRb({ c = "pk", ic, x, y, on, label, k }) {
  return <button type="button" className={"rb hit " + (k || "")} aria-label={label} onClick={on} style={msAt(x, y, 20, 23)}>
    <MsI n={"br_" + c} /><MsI n={ic} x={Math.floor((20 - msSZ(ic)[0]) / 2)} y={Math.floor((20 - msSZ(ic)[1]) / 2)} />
  </button>;
}
// 칸보다 긴 글은 옆으로 흘러간다
function MsTick({ t, c, sp = 30 }) {
  const o = useRef(null), m = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    let live = true;
    const f = () => { const a = o.current, b = m.current; if (!live || !a || !b) return; setW(b.offsetWidth > a.clientWidth + 1 ? b.offsetWidth : 0); };
    f();
    if (typeof document !== "undefined" && document.fonts && document.fonts.ready) document.fonts.ready.then(f);
    const t2 = setTimeout(f, 800);
    return () => { live = false; clearTimeout(t2); };
  }, [t]);
  return <span ref={o} className={"tk2 " + (c || "") + (w ? " mq" : "")}>
    <span className="tki" style={w ? { "--w": (w + 28) + "px", "--d": ((w + 28) / sp + 1.6).toFixed(2) + "s" } : null}>
      <span ref={m}>{t}</span>{w ? <><i className="gap" /><span aria-hidden="true">{t}</span></> : null}
    </span>
  </span>;
}
function msUseCount(to, ms) {
  const [v, s] = useState(msCalm() ? to : 0);
  useEffect(() => {
    if (msCalm()) { s(to); return undefined; }
    let i = 0; const n = 16;
    const t = setInterval(() => { i++; s(Math.round((to * i) / n)); if (i >= n) clearInterval(t); }, ms / n);
    return () => clearInterval(t);
  }, [to]);
  return v;
}
function MsType({ t, full, done }) {
  const [n, s] = useState(msCalm() ? t.length : 0);
  useEffect(() => {
    if (full || n >= t.length) { if (done) done(); return undefined; }
    const k = setTimeout(() => s(n + 1), /[…,.?!]/.test(t[n - 1] || "") ? 120 : 38);
    return () => clearTimeout(k);
  }, [n, full]);
  const m = full ? t.length : n;
  return <>{t.slice(0, m)}<span style={{ visibility: "hidden" }}>{t.slice(m)}</span></>;
}

function MsRoom({ d, w, h, ox, oy, s, sp, hop }) {
  const P = (x, y, W, H) => msAt((x - ox) * s, (y - oy) * s, W * s, H * s);
  const k = d.pose;
  const box = MS_SP[k];
  const clouds = !d.night && !d.rain && !d.snow;
  return <div className="room" style={{ ...msAt(5, 5, w - 10, h - 10), backgroundImage: `url(${msU(d.night ? "d_skyn" : "d_skyd")})` }}>
    {!d.night && (d.cloudy || d.rain || d.snow) ? <i className="ovl" /> : null}
    {d.night && !d.rain && !d.snow && !d.cloudy ? <i className="stars" /> : null}
    {d.rain ? <i className="rainy" /> : d.snow ? <i className="snowy" /> : null}
    {clouds ? [["sc2", 18, 38, 15], ["sc1", 64, 30, 55], ["sc3", 40, 24, 80], ["sc2", 92, 46, 35], ["sc1", 8, 34, 95]].map((q, i) => {
      const f = q[3] / 100, dist = w + 140, x0 = Math.round(f * w);
      return <MsI key={i} n={q[0]} s={2} c="sky" st={{ position: "absolute", left: x0, top: q[1], "--a": (-100 - x0) + "px", "--b": (w + 40 - x0) + "px", animationDuration: q[2] + "s", animationDelay: (-f * q[2]).toFixed(1) + "s", animationTimingFunction: `steps(${Math.round(dist / 2)})` }} />;
    }) : null}
    <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
      <img className="px" src={msU("room_w")} style={P(-36, 0, 397, 317)} alt="" />
      {sp ? <img className="px" src={d.img.empty} style={P(...MS_SP.empty)} alt="" />
        : <div className={"chibi " + k} style={{ "--u": s + "px" }}><img key={hop} className={"px" + (hop ? " hop1" : "")} src={d.img[k]} style={P(...box)} alt="" /></div>}
      {!sp && k === "draw" ? <img className="px eff" src={msU("eff")} style={P(177, 142, 10, 13)} alt="" /> : null}
      {!sp && k === "sleep" ? <img className="px eff zz" src={d.img.effSleep} style={P(188, 158.25, 11.25, 12.75)} alt="" /> : null}
      {d.night ? <img className="px" src={msU("night_w")} style={{ ...P(-36, 0, 397, 317), mixBlendMode: "multiply", opacity: 0.62 }} alt="" /> : null}
    </div>
    {d.night ? <img className="px glow" src={msU("glow")} style={{ ...P(112, 86, 80, 80), mixBlendMode: "screen" }} alt="" /> : null}
  </div>;
}
function MsFace({ c, src, x, y, k, blink }) {
  return <div style={msAt(x, y, 44, 44)}>
    <div className="fc" style={{ backgroundImage: `url(${msU(k)})` }}><MsI n={src} x={0} y={0} />{blink ? <MsI n="me_blk" x={0} y={0} c="blk" /> : null}</div>
    <MsI n={"po_" + c} x={0} y={0} />
  </div>;
}
function MsChips({ d }) {
  return <>
    {d.dl ? <MsB b="chip" k={5} lp={1} c="cp dl"><MsI n="mi_clock" c="tick" /><b>{d.dl}</b></MsB> : null}
    {d.rs ? <MsB b="chip" k={5} lp={1} c="cp rs"><MsI n="mi_cam" /><b>{d.rs}</b></MsB> : null}
  </>;
}
function MsPips({ d }) {
  return <div className="pips">{Array.from({ length: 14 }, (_, i) => <i key={i} className={i < d.done ? "f" : i === d.done ? "n" : ""} style={{ animationDelay: 0.25 + i * 0.05 + "s" }} />)}</div>;
}
function MsHudL({ d, c }) {
  return <div className={"inl fd " + (c || "")}>
    <MsB b="hud" lp={1} x={34} y={14} w={134} h={41} c="hl"><b>마시로</b><MsTag c="pk" cl="w">{d.tag}</MsTag><MsPips d={d} /></MsB>
    <MsFace c="p" src={d.face} k="d_pink36" x={10} y={12} blink={MS_BLINK[d.expr]} />
    <div style={msAt(12, 60, 170, 18)} className="cr"><MsChips d={d} /></div>
  </div>;
}
function MsClk({ d, x, y }) {
  const nt = d.night;
  return <div className="clk" style={msAt(x, y, 150, 48)}>
    <MsI n="cal" x={0} y={1} /><span className="cm">{d.dt.m}月</span><b className="cd">{d.dt.d}</b><span className="cw">{d.dt.w}</span>
    <div className="wv" style={{ ...msAt(58, 7, 84, 27), backgroundImage: `url(${msU(nt ? "wv_n" : "wv_d")})` }}>
      {d.rain ? <i className="rn" /> : d.snow ? <i className="rn sn" /> : null}
      <MsI n={nt ? "h_mo_ni" : "h_mo_sk"} x={52} y={5} c="peek" />
    </div>
    <MsI n="wfr" x={50} y={0} /><b className={"tm " + (nt ? "tn8" : "td8")}>{d.hh}<i>:</i>{d.mm}</b>
  </div>;
}
function MsHudR({ d, W, c }) {
  return <div className={"inr fd " + (c || "")} style={msAt(W - 164, 14, 150, 78)}>
    <MsClk d={d} x={0} y={0} />
    <div className="sgn"><i className="bf" style={{ borderWidth: "0 14px", borderImage: `url(${msU("sign")}) 0 56 fill/0 14px stretch` }} /><b>{d.location}</b></div>
  </div>;
}
function MsTtl({ d, x, y, w }) {
  return <div className="tl2" style={msAt(x, y, w, 26)}>
    <i className="tn" style={{ backgroundImage: `url(${msU("tone_p")})` }} /><MsTick t={d.title} c="tt" sp={34} />
    <div className="tlb"><MsI n="ttl_l2" x={0} y={0} /><b className="ep">제{d.ep}화</b></div>
  </div>;
}
function MsDeck({ d, x, y, w, h = 48, big, open }) {
  const cx = big ? 9 : 6, cy = (h - 34) / 2 - 1;
  return <MsB b="deck" lp={2} x={x} y={y} w={w} h={h} c={"dck" + (big ? " big" : " inb")}>
    <button type="button" className="cov" aria-label="작업 BGM 자세히" onClick={open} style={{ cursor: open ? "pointer" : "default" }} />
    <div className="cs" style={msAt(cx, cy, 50, 33)}><MsI n="cas" x={0} y={0} /><MsI n="reel" x={12} y={11} c="rl" /><MsI n="reel" x={29} y={11} c="rl" /></div>
    <MsB b="lcd" k={4} x={big ? 67 : 61} y={big ? 7 : 5} w={w - (big ? 77 : 68)} h={h - (big ? 16 : 12)} c={"lcd" + (big ? " lg" : "")}>
      <MsTick t={d.bgm[0]} c="sg" /><MsTick t={d.bgm[1] || ""} c="ar" />
    </MsB>
  </MsB>;
}
function MsDock({ d, x, y, on, go, c }) {
  return <div className={"dk fd " + (c || "")} style={msAt(x, y, 152, 54)}>
    {MS_MENU.map((t, i) => <button key={t[0]} type="button" className={"bt" + (on === t[0] ? " on" : "")} style={{ animationDelay: 0.15 + i * 0.07 + "s" }} onClick={() => go(t[0])} aria-label={t[1]}>
      <MsI n={"bb_" + t[2]} /><MsI n={"k_" + t[0]} c="ic" /><b className="o">{t[1]}</b>
      {t[0] === "two" && d.remain ? <em>{d.remain}</em> : null}{on === t[0] ? <MsI n="hand" c="hd" /> : null}
    </button>)}
  </div>;
}
function MsWin({ c, p, t, x, y, w, h, close, dl = 0, children }) {
  return <MsB b={c} lp={2} x={x} y={y} w={w} h={h} c="win" st={{ animationDelay: dl + "s" }}>
    {children}<MsPlate c={p} x={(w - 104) / 2} y={-9} w={104}>{t}</MsPlate>
    {close ? <MsRb ic="x7" x={w - 19} y={-7} on={close} label="닫기" /> : null}
  </MsB>;
}
function MsPerson({ d, me, x, y }) {
  return <MsB b={me ? "inp" : "ins"} k={6} x={x} y={y} w={164} h={98}>
    <MsFace c={me ? "p" : "s"} src={me ? d.face : "you"} k={me ? "d_pink36" : "d_sky36"} x={6} y={6} />
    <b className="nm">{me ? "마시로" : d.uName}</b><span className="kao">{me ? d.mFace : d.uFace}</span>
    <div className="fl">
      <p><MsI n="mi_face" /><MsTick t={(me ? d.mStatus : d.uStatus) || "…"} c="fv" /></p>
      <p><MsI n="mi_shirt" /><MsTick t={(me ? d.mOutfit : d.uOutfit) || "…"} c="fv" /></p>
    </div>
  </MsB>;
}
function MsStatusWin({ d, x, y, close }) {
  const pct = msUseCount(d.prog, 900);
  const [cf, setCf] = useState(false);
  const n = [...d.plan.text].length;
  return <MsWin c="wp" p="p" t="상태" x={x} y={y} w={356} h={302} close={close}>
    <MsPerson d={d} me x={10} y={18} /><MsPerson d={d} x={182} y={18} />
    <MsB b="inw" k={6} x={10} y={122} w={336} h={84}>
      <b style={msAt(9, 8, 90, 14)}>제{d.ep}화 원고</b><b className="pc" style={d.done >= 12 ? { right: 60 } : null}>{pct}%</b>
      <div className="pgs">
        {Array.from({ length: 14 }, (_, i) => <MsI key={i} n={i < d.done ? "bp_ok" + ((i * 7) % 4) : i === d.done ? "bp_now" : "bp_no"} c="pg" st={{ animationDelay: 0.1 + Math.min(i, d.done) * 0.1 + "s" }} />)}
        <div className="mrun" style={{ left: `calc(${Math.min(d.done, 13)}*(100% - 20px)/13 - 4px)` }}><MsI n="mochi_happy" c="mhop" /></div>
      </div>
      <div className="pth">{d.steps.flatMap((t, i) => { const w = <span key={t} className={i < d.si ? "d" : i === d.si ? "n" : ""}>{t}</span>; return i ? [<MsI key={"a" + i} n="ar_r" />, w] : [w]; })}</div>
    </MsB>
    <button type="button" style={msAt(12, 211, 152, 80)} className="ppr" onClick={() => setCf(!cf)} aria-label="다음 취재 콘티 전체 보기">
      <MsI n="paper" x={0} y={0} />
      <span className="hw d">{d.plan.date || "다음 취재"}</span><span className="hw p">{d.plan.page}</span>
      <span className={"hw t " + (n <= 8 ? "s1" : n <= 18 ? "s2" : "s3")}><span className="cl3">{d.plan.text || "아직 미정"}</span></span>
      {cf && d.plan.text ? <span className="cfull">{d.plan.text}</span> : null}
    </button>
    <MsB b="iny" k={6} x={174} y={214} w={172} h={76} c="td">
      {d.todos.length ? null : <p className="none">지금은 할 일이 없어요.</p>}
      {d.todos.slice(0, 4).map((t, i) => <p key={i} className={t.done ? "x" : ""}><em>{t.done ? <MsI n="ck7" /> : null}</em><MsTick t={t.text} c="tdt" /></p>)}
    </MsB>
  </MsWin>;
}
function MsBgm({ d, x, y, close, pc }) {
  const e = pc ? 34 : 0;
  return <MsWin c="wm" p="m" t="작업 BGM" x={x} y={y} w={356} h={126 + e} close={close}>
    <MsDeck d={d} big x={10} y={17} w={336} h={54} />
    {pc ? <MsB b="lcd" k={4} x={10} y={75} w={336} h={30} c="vz">{MS_VZ.map((h, i) => <i key={i} style={{ "--a": 22 - h + "px", "--b": 22 - MS_VZ[(i * 7 + 11) % 51] + "px", "--c": 22 - MS_VZ[(i * 13 + 5) % 51] + "px", animationDuration: 0.8 + ((i * 37) % 9) / 12 + "s" }} />)}</MsB> : null}
    <MsI n="mochi_hp" x={14} y={84 + e} c="nod" />
    <MsB b="bs" k={8} x={58} y={81 + e} w={288} h={32} c="sb"><MsI n="tl_w" x={-6} y={11} /><MsTick t={d.bgm[2] || "…"} c="sbt" /></MsB>
  </MsWin>;
}
function MsStickers({ d, x, y, close }) {
  const got = MS_STK.map((t) => !!t[2](d));
  const [sel, setSel] = useState(Math.max(0, got.lastIndexOf(true)));
  const t = MS_STK[sel], ok = got[sel], n = got.filter(Boolean).length;
  return <MsWin c="wp" p="p" t="둘의 스티커" x={x} y={y} w={356} h={136} close={close}>
    {MS_STK.map((q, i) => <button key={q[0]} type="button" className="skr" style={{ ...msAt(13 + i * 42, 19, 36, 36), animationDelay: 0.08 + i * 0.04 + "s" }} onClick={() => setSel(i)} aria-label={got[i] || q[4] ? q[1] : "아직 비밀인 스티커"} aria-pressed={i === sel}>
      <MsI n={i === sel ? "sl_on" : i < 4 ? "sl_s" : "sl_p"} />
      <MsI n={"st_" + q[0] + (got[i] ? "" : "_0")} x={4} y={4} c={got[i] ? "skg" : ""} st={got[i] ? { animationDelay: 0.3 + i * 0.09 + "s" } : null} />
      {i === sel ? <MsI n="hand" c="hd" /> : null}
    </button>)}
    <MsB b="iny" k={6} x={10} y={62} w={336} h={64} c="skd">
      <div key={sel} className="dsi">
        <MsI n={"st_" + t[0] + (ok ? "" : "_0")} s={2} x={8} y={4} />
        <b>{ok || t[4] ? t[1] : "???"}</b>
        <p>{ok ? t[3] : t[4] ? t[4](d) : "아직 비밀이에요. 언젠가 붙을지도?"}</p>
      </div>
      <span className="skn">{n}<em>/8</em></span>
    </MsB>
  </MsWin>;
}
// 약속 창 높이: 약속 줄 수에 따라 달라진다(약속 기능을 끄면 최근의 둘만)
function msPromH(d, pc) { return msMeTop(d, pc) + 51; }
function msMeTop(d, pc) { const n = d.promises.length; return 15 + n * (pc ? 25 : 28) + (n ? 3 : 0); }
function MsProm({ d, x, y, close, pc }) {
  const rh = pc ? 25 : 28;
  return <>
    <MsStickers d={d} x={x} y={y} close={close} />
    <MsWin c="wy" p="y" t={d.promises.length ? "둘의 약속" : "최근의 둘"} x={x} y={y + 151} w={356} h={msPromH(d, pc)} dl={0.09}>
      {d.promises.length ? <div className="pl">{d.promises.map((t, i) => <p key={i} className={t.done ? "k" : ""} style={{ height: rh }}>
        <MsI n="ht7" /><MsTick t={t.text} c="plt" />{t.done ? <MsI n="stamp_r" c="sm" /> : <i className="ho" />}
      </p>)}</div> : null}
      <div className="me" style={{ top: msMeTop(d, pc) }}>
        <MsI n="pola" x={0} y={0} c={"pol" + (d.material ? "" : " blank")} />
        <small>최근의 둘</small><p>{d.material ? <MsTick t={d.material} c="mt" /> : <span className="mt0">아직 현상 전이에요.</span>}</p>
      </div>
    </MsWin>
  </>;
}
function MsCmd({ x, y, close }) {
  const [sel, setSel] = useState(3);
  const [sent, setSent] = useState(null);
  useEffect(() => { if (!sent) return undefined; const t = setTimeout(() => setSent(null), 2400); return () => clearTimeout(t); }, [sent]);
  const c = MS_CMDS[sel];
  const send = () => {
    let how = "manual";
    try { if (typeof sendMessage === "function") { sendMessage(c.cmd); how = "sent"; } } catch (e) { how = "manual"; }
    if (how !== "sent" && msCopy(c.cmd)) how = "copied";
    setSent(how);
  };
  const S = (i) => {
    const t = MS_CMDS[i], onn = i === sel;
    return <button key={i} type="button" className={"st" + (onn ? " on" : "")} style={{ animationDelay: 0.08 + (i % 8) * 0.03 + (i > 7 ? 0.1 : 0) + "s" }} onClick={() => { setSel(i); setSent(null); }}>
      <MsI n={onn ? "sl_on" : i > 7 ? "sl_s" : "sl_p"} /><MsI n={"k_" + t.ic} c="ic" /><span>{t.label}</span>{onn ? <MsI n="hand" c="hd" /> : null}
    </button>;
  };
  const msg = sent === "sent" ? "보냈어요!" : sent === "copied" ? "복사했어요: " + c.cmd + " — 입력창에 붙여 넣어 주세요." : sent === "manual" ? "입력창에 직접 적어 주세요: " + c.cmd : c.tip;
  return <MsWin c="wm" p="m" t="명령어" x={x} y={y} w={356} h={262} close={close}>
    <b style={msAt(13, 16, 60, 14)} className="hh">이야기</b><div className="gd" style={{ top: 32 }}>{[0, 1, 2, 3, 4, 5, 6, 7].map(S)}</div>
    <b style={msAt(13, 92, 60, 14)} className="hh">엿보기</b><div className="gd" style={{ top: 108 }}>{[8, 9, 10, 11, 12, 13, 14].map(S)}</div>
    <MsB b="iny" k={6} x={10} y={170} w={336} h={80} c="ds">
      <div key={sel} className="dsi"><b>{c.name}<small className="cmdn">{c.info ? "" : c.cmd}</small></b><p style={{ right: c.info ? 10 : 84 }}>{msg}</p></div>
      {c.info ? null : <MsTag c={sent ? "ye" : "pk"} cl={"w go hit" + (sent ? " ok" : "")} on={send}>{sent === "sent" ? "보냈어요!" : sent === "copied" ? "복사됨" : "보내기"}</MsTag>}
    </MsB>
  </MsWin>;
}
// 비밀 창: 위 명판에 모델 단계(번호 + 이름), 서랍 속 왼쪽에 취재 봉투, 오른쪽 메모지에 TMI, 앞판에 최근 취재 메모(= 지금 그리는 화의 재료, 새 화가 올라가면 비워짐)
// 명판 번호는 이름 순서를 따른다: 1 들킴 / 2 그림 허락 / 3 모델 승낙 / 4 첫 취재(취재 1~2회) / 5 단골 모델(3~6) / 6 전속 모델(7~12) / 7 원고 공범(13~)
// 취재 0회일 때만 phase로 1~4를 고르고, 1회부터는 phase와 상관없이 횟수로 정한다. 자각(phase 5)은 번호를 올리지 않고 이름 뒤에 ?만 붙인다.
function msModel(d) {
  const c = d.count, n = c >= 13 ? 7 : c >= 7 ? 6 : c >= 3 ? 5 : c >= 1 ? 4 : Math.max(1, Math.min(4, Math.floor(d.phase)));
  return { n, name: MS_MODEL[n] + (d.phase >= 5 ? "?" : "") };
}
function MsSecret({ d, x, y, close }) {
  const n = Math.min(d.count, 12), over = d.count >= 13, mdl = msModel(d);
  const env = (q, i, k) => <MsI key={k + i} n={"env" + (i % 4)} x={q[0]} y={q[1]} c="env" st={{ animationDelay: 0.08 + Math.min(i, 12) * 0.04 + "s" }} />;
  const tm = d.tmi || "오늘은 아무 일도 없었다. (아마)", tl = [...tm].length;
  return <MsWin c="ws" p="s" t="비밀" x={x} y={y} w={356} h={248} close={close}>
    <div className="sph"><MsF b="iny" k={6} /><em>{mdl.n}</em><b>{mdl.name}</b></div>
    <MsI n="sd_in" x={16} y={54} />
    {MS_ENV.slice(0, n).map((q, i) => env(q, i, "e"))}
    {over ? MS_ENV_OVER.filter((q) => q[1] <= 150).map((q, i) => env(q, i + 1, "o")) : null}
    <MsI n="sd_note" x={132} y={60} c="snt" />
    <span className={"stm " + (tl <= 11 ? "s1" : tl <= 24 ? "s2" : "s3") + (d.tmi ? "" : " none")}>{tm}</span>
    <MsI n="sd_mo" x={302} y={142} c="nod" />
    <div className="sfr"><i className="bf" style={{ borderWidth: "5px 5px 7px", borderImage: `url(${msU("v_sdf")}) 20 20 28 fill/5px 5px 7px stretch` }} />
      <div className="scd"><i className="bf" style={{ borderWidth: 4, borderImage: `url(${msU("v_sdc")}) 16 fill/4px stretch` }} /><p className={d.material ? "" : "none"}>{d.material || "아직 재료가 없다"}</p></div>
      <MsTag c="ye" cl="sct">제{d.ep}화 재료</MsTag>
      <MsI n="sd_hrt" x={316} y={23} c="hb" />
    </div>
    {over ? MS_ENV_OVER.filter((q) => q[1] > 150).map((q, i) => env(q, i + 7, "f")) : null}
  </MsWin>;
}
function MsLove({ d, x, y, v }) {
  const on = d.dating || d.married;
  return <div style={msAt(x, y, v ? 132 : 168, v ? 72 : 46)} className="lovein">
    <MsB b="inp" k={6} x={0} y={0} w={v ? 132 : 112} h={v ? 36 : 44} c="lov"><b>연인</b><span className={on ? "y" : "n"}>{d.married ? "결혼했어요" : on ? "사귀는 중" : "아직"}</span><MsI n={on ? "hrt1b" : "hrt0b"} s={2} c={on ? "hb" : ""} /></MsB>
    <div style={msAt(v ? 0 : 120, v ? 40 : -1, v ? 132 : 48, v ? 30 : 46)} className={"tk" + (v ? " v" : "")}>
      {v ? <MsB b="iny" k={6} x={0} y={0} w={132} h={30} /> : <MsI n="tick" x={0} y={0} />}<small>취재</small><b>{d.count}<em>회</em></b>
    </div>
  </div>;
}
// 취재 중에 '연락하기'를 누르면 반신 대신 휴대폰 화면 속 마시로가 뜬다
function MsPhone({ d, x, y }) {
  return <div className="spr" style={msAt(x, y, 156, 340)}>
    <MsB b="bp" k={8} x={0} y={0} w={156} h={340} c="phn">
      <div className="phs">
        <div className="phf" style={{ backgroundImage: `url(${msU(d.night ? "d_skyn" : "d_skyd")})` }}><MsI n={"half_" + d.expr} x={-46} y={26} c="brth" /></div>
        <div className="pht"><b>{d.hm}</b><MsI n="mi_cam" /><span>취재 중</span></div>
      </div>
    </MsB>
  </div>;
}
// 말 걸기: 상황 → 대사 → 속마음 (값이 빈 단계는 건너뛴다)
function MsTalk({ d, W, H, pc, close, mind }) {
  const has = [d.summary && "상황", d.line && "대사", d.memo && "속마음"].filter(Boolean);
  const tabs = has.length ? has : ["상황"];
  const [st, setSt] = useState(0), [full, setFull] = useState(false), [dn, setDn] = useState(false);
  const last = tabs.length - 1, kind = tabs[st], by = H - 104;
  useEffect(() => { mind(tabs[st] === "속마음"); }, [st]);
  const gt = (i) => { setSt(i); setFull(false); setDn(false); };
  const mindNow = kind === "속마음";
  const next = () => { if (!mindNow && !dn) { setFull(true); return; } if (st === last) return close(); gt(st + 1); };
  const say = (kind === "상황" ? d.summary : d.line) || "……";
  // 글이 길면 글씨를 한 단계 줄여 칸 안에 넣는다
  const len = [...say].length;
  const size = kind === "상황" ? (len > (pc ? 150 : 84) ? "sm0 sm1" : "sm0") : len > (pc ? 110 : 48) ? "sm0" : "";
  return <>
    {mindNow ? <div style={msAt(pc ? 244 : W - 199, pc ? 50 : 56, 190, 88)} className="th">
      <MsI n="pf3" x={pc ? -38 : -29} y={pc ? 20 : 62} c="pf a" /><MsI n="pf2" x={pc ? -29 : -22} y={pc ? 25 : 53} c="pf b" /><MsI n="pf1" x={pc ? -17 : -11} y={pc ? 33 : 41} c="pf b2" />
      <div className="pf c"><MsI n="cloud8" x={0} y={0} /><p><span>{d.memo || "……"}</span></p></div>
    </div> : null}
    <MsLove d={d} v={!pc} x={pc ? W - 188 : W - 142} y={pc ? by - 62 : by - 80} />
    <button type="button" className="bx sy up" style={msAt(10, by, W - 20, 92)} onClick={next} aria-label="다음">
      <MsF b="say" lp={2} />
      <p key={mindNow ? "m" : st} className={mindNow ? "dimt" : size}>
        {mindNow ? (d.line || d.summary || "……") : <MsType t={say} full={full} done={() => setDn(true)} />}
      </p>
      {st === last && (mindNow || dn) ? <span className="endl">닫기<MsI n="x7" /></span> : dn ? <MsI n="nx" c="nx" /> : null}
    </button>
    <div className="up" style={{ ...msAt(0, 0, W, 0), zIndex: 5 }}>
      <MsPlate c={kind === "상황" ? "s" : "p"} x={18} y={by - 11} w={84}>{kind === "상황" ? "상황" : "마시로"}</MsPlate>
      <div className="tb" style={{ right: 24, top: by - 8 }}>{tabs.map((t, i) => <MsTag key={t} c={st === i ? "ye" : "gr"} cl={st === i ? "on hit" : "hit"} on={() => gt(i)}>{t}</MsTag>)}</div>
    </div>
    <MsRb ic="x7" x={W - 32} y={12} on={close} label="닫기" k="up" />
  </>;
}
function MsEq() { return <span className="eq2">{[5, 9, 6, 8].map((h, i) => <i key={i} style={{ "--h": h + "px", animationDelay: -i * 0.27 + "s" }} />)}</span>; }
// 접은 띠
function MsBar({ d, W, go }) {
  const wide = W >= 560;
  return <button type="button" className="bar" style={{ width: W }} onClick={go} aria-label="상태창 펼치기">
    <MsF b="hud" lp={2} />
    <MsFace c="p" src={d.face} k="d_pink36" x={6} y={6} blink={MS_BLINK[d.expr]} />
    <MsPlate c="p" x={52} y={5} w={60}>마시로</MsPlate><MsTag c="pk" cl="w bs">{d.tag}</MsTag>
    <div className="bpg"><b>{d.ep}화</b>{Array.from({ length: 14 }, (_, i) => <MsI key={i} n={i < d.done ? "pm_ok" : i === d.done ? "pm_now" : "pm_no"} c={i === d.done ? "pnow" : ""} />)}</div>
    <MsClk d={d} x={wide ? 184 : 166} y={5} />
    <div className="bdc" style={{ left: wide ? 340 : 322 }}>
      {d.dl ? <MsB b="chip" k={5} lp={1} w={48} h={19} c="cp dl"><MsI n="mi_clock" /><b>{d.dl}</b></MsB> : null}
      {d.rs ? <MsB b="chip" k={5} lp={1} w={48} h={19} c="cp rs"><MsI n="mi_cam" /><b>{d.rs}</b></MsB> : null}
    </div>
    {wide && d.bgm ? <MsB b="lcd" k={4} x={398} y={8} w={W - 398 - 14} h={42} c="lcd bsg"><MsI n="mi_note" x={8} y={16} /><MsTick t={d.bgm[0]} c="sg" /><MsTick t={d.bgm[1] || ""} c="ar" /><MsEq /></MsB>
      : wide && d.title ? <MsB b="lcd" k={4} x={398} y={8} w={W - 398 - 14} h={42} c="lcd bsg bti"><MsI n="mi_note" x={8} y={16} /><MsTick t={"제" + d.ep + "화"} c="ar" /><MsTick t={d.title} c="sg" /></MsB> : null}
    <span className="unf"><i className="bf" style={{ borderWidth: "5px 5px 6px", borderImage: `url(${msU("v_tag_pk")}) 20 20 24 fill/5px 5px 6px stretch` }} /><MsI n="dn7" />펼치기</span>
  </button>;
}
function MsMochi({ x, y, s }) {
  const [h, setH] = useState(0);
  return <button type="button" key={h} aria-label="마시멜로" className={"mch" + (h ? " jump" : "")} style={msAt(x, y, 28 * s, 24 * s)} onClick={() => setH(h + 1)}>
    <MsI n={h ? "mochi_happy" : "mochi_idle"} s={s} />{h ? <MsI n="hrt" s={2} c="fly" /> : null}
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
// 반신 표정 그림. 표정 그림을 올리면 파일 이름만 바꾼다(지금은 임시 반신 한 장).
const MS_HALF = { base: "half-base.webp", joy: "half-base.webp", smile: "half-base.webp", panic: "half-base.webp", cry: "half-base.webp", shy: "half-base.webp" };
// 작은 얼굴(왼쪽 위·상태 창·접은 띠)도 같은 표정을 쓴다. 눈 뜬 얼굴만 깜빡인다.
const MS_FACE = { base: "me_shy", joy: "me_joy", smile: "me_smile", panic: "me_panic", cry: "me_cry", shy: "me_blush" };
const MS_BLINK = { base: 1, panic: 1, shy: 1 };
const MS_MODEL = ["", "들킴", "그림 허락", "모델 승낙", "첫 취재", "단골 모델", "전속 모델", "원고 공범"];
// 비밀 창 봉투 자리: 12통까지 하나씩 쌓이고, 13회부터는 넘친 모습으로 고정
const MS_ENV = [[26, 150], [47, 151], [68, 150], [89, 151], [36, 138], [57, 139], [78, 138], [99, 139], [46, 126], [67, 127], [24, 138], [56, 114]];
const MS_ENV_OVER = [[30, 104], [74, 102], [41, 92], [63, 90], [52, 78], [86, 116], [136, 158], [108, 161]];
// 도트 마시로 위치: 방 그림 기준 [x, y, 너비, 높이] (1268px 그림 = 317칸)
const MS_SP = { draw: [116, 120.25, 68, 95.25], think: [120.25, 119.25, 56.75, 101.25], sleep: [113.75, 134.25, 91.75, 81.25], empty: [122, 157, 54, 56] };
// 말풍선·말 걸기 단추가 붙는 머리 위치
const MS_HEAD = { draw: [157, 125], think: [154, 122], sleep: [168, 138], empty: [140, 166] };
const MS_MENU = [["two", "상태", "sk"], ["promise", "약속", "ye"], ["cmd", "명령어", "mi"]];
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
// 명령어: 문구는 기존 상태창 그대로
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
  { ic: "lime", label: "메신저", cmd: "!메신저", name: "LIME 문자", tip: "LIME 문자를 시작해요. 보낼 내용은 [대괄호] 안에 적으면 돼요." },
  { ic: "diary", label: "비계", cmd: "!비계", name: "비밀 계정", tip: "마시로의 SNS 비밀 계정을 몰래 훔쳐봐요." },
  { ic: "note", label: "노트", cmd: "!노트", name: "메모 노트", tip: "마시로의 메모 노트를 몰래 훔쳐봐요." },
  { ic: "live", label: "실황", cmd: "!실황", name: "독자 반응", tip: "여성 독자 익명 커뮤 반응을 봐요. 이야기는 잠깐 멈춰요. Argon 이상 추천." },
  { ic: "shop", label: "야마존", cmd: "!야마존", name: "통판 선물", tip: "통판 사이트에서 마시로네 집으로 물건을 보내요. Argon 이상 추천." },
  { ic: "pocky", label: "포키", cmd: "!포키", name: "포키 게임", tip: "2026 포키데이 특별 미니게임이에요." }
];
// 테두리 상자 안쪽 바탕색
const MS_FILL = {"say": "#fff8dc", "wp": "#fffaf3", "wy": "#fffaf3", "wm": "#fffaf3", "ws": "#fffaf3", "hud": "#fffaf3", "chip": "#fff", "deck": "#8de8d0", "lcd": "#27404f", "inp": "#fff1f5", "inw": "#fff", "ins": "#e6f8fc", "iny": "#fff6d6", "bw": "#fff", "bs": "#fff", "bp": "#f77fa8", "tag_pk": "#f58db0", "tag_ye": "#ffd45a", "tag_gr": "#efe6d6"};
// 그림: 이름 → [주소, 너비, 높이]. 작은 부품은 4배로 키운 PNG가 그대로 들어 있다.
const MS_ART = {
  "ar_r": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAcAQMAAABS/61ZAAAABlBMVEXNt5wAAABdYD69AAAAAnRSTlP/AOW3MEoAAAAjSURBVHheY+D/z8TAAEEMDMhsfiRxZIAsjlDPxA81hImBAQC+jANgh/syzQAAAABJRU5ErkJggg==", 4, 7],
  "bb_mi": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACsBAMAAAAOI7plAAAAFVBMVEXc+/JWz65/4MYAAAAulHgrJCD///9fbMfKAAAAB3RSTlP///8A////6UzqOgAAAn1JREFUeF7tm9txhDAMRSGzDaQFWqCFbWFb2KJSCy2kBVqghYwsC8sPwoLvh2bsO7MfWYxGOnv9ADvjPPyvKbm8nrT/Orl+WfYDPo5qEnbfSQP5/oil/ZLhGRYZEqeUnUi+pzYljvAM7QcsMJwifikn7c+pQNF+yfAME4bBgcJuSfry0//NLXM3wjO0H3DUc4o4kPgJu6M5hVjytS1yo/2S4RkqhoEg8UvZpSLOzwJFeIb2A+4MieCPc9dyyk+0+vZv5UX7JcMzzOaUzwmSV5d9fBTBM7Qf0PtQXHiFIIu8uCgn2i8ZnqFjeJ9gThGeof2AUV8+m0fKiu+yXzI8w3GudGHqRHiG9gMqH95zIUnfab/knmG9OsN6wRmOL7+2vr6q0QorHHiG9gPu4+H90TAeEe2X3DOsV2dYLzhDtbbZhu+KT8PPyzvDzb0JvP9pmCHc2D1gvRpkOL7cvgi9ff2tADj7919DiwwbtE0vuV5who+18gkl1orPEF4yPKBb22zDu2pEDKNhHw8Rgv/K9gN6Hw4VThQX0nNOkz70e1JU/70VjiZI+/b2bQPPMNtfni+tE/PTi/AM7Qfc95fFiXQC5NPVNnmQRoHN3c2nnOyXDM9QnRVhioM/MXLGkRxIe/M0qweCTTKM+jK9t+HZhdzISllK7xUH8pueIPivbD9gdO6LaYgbWcJSJGfqxIF8Rzjpab9keIbJ+UOhGM4Skye1iB2vy8WBmmCTfTliyLvtgSN7LJb03NAqPm0M/5XtB0zWNsRjUh7LpUe/2IEs+yXDM0x8yApuPBb5s/9fgFO2xiaxG8O4pyV9u8SvUR8WGQpH8aTWETsRvKfYD/gHw36ez4mmULUAAAAASUVORK5CYII=", 40, 43],
  "bb_sk": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACsBAMAAAAOI7plAAAAFVBMVEXY+P1JudZv0OYAAAAff5wrJCD///9aX0qEAAAAB3RSTlP///8A////6UzqOgAAAn1JREFUeF7tm9txhDAMRSGzDaQFWqCFbWFb2KJSCy2kBVqghYwsC8sPwoLvh2bsO7MfWYxGOnv9ADvjPPyvKbm8nrT/Orl+WfYDPo5qEnbfSQP5/oil/ZLhGRYZEqeUnUi+pzYljvAM7QcsMJwifikn7c+pQNF+yfAME4bBgcJuSfry0//NLXM3wjO0H3DUc4o4kPgJu6M5hVjytS1yo/2S4RkqhoEg8UvZpSLOzwJFeIb2A+4MieCPc9dyyk+0+vZv5UX7JcMzzOaUzwmSV5d9fBTBM7Qf0PtQXHiFIIu8uCgn2i8ZnqFjeJ9gThGeof2AUV8+m0fKiu+yXzI8w3GudGHqRHiG9gMqH95zIUnfab/knmG9OsN6wRmOL7+2vr6q0QorHHiG9gPu4+H90TAeEe2X3DOsV2dYLzhDtbbZhu+KT8PPyzvDzb0JvP9pmCHc2D1gvRpkOL7cvgi9ff2tADj7919DiwwbtE0vuV5who+18gkl1orPEF4yPKBb22zDu2pEDKNhHw8Rgv/K9gN6Hw4VThQX0nNOkz70e1JU/70VjiZI+/b2bQPPMNtfni+tE/PTi/AM7Qfc95fFiXQC5NPVNnmQRoHN3c2nnOyXDM9QnRVhioM/MXLGkRxIe/M0qweCTTKM+jK9t+HZhdzISllK7xUH8pueIPivbD9gdO6LaYgbWcJSJGfqxIF8Rzjpab9keIbJ+UOhGM4Skye1iB2vy8WBmmCTfTliyLvtgSN7LJb03NAqPm0M/5XtB0zWNsRjUh7LpUe/2IEs+yXDM0x8yApuPBb5s/9fgFO2xiaxG8O4pyV9u8SvUR8WGQpH8aTWETsRvKfYD/gHw36ez4mmULUAAAAASUVORK5CYII=", 40, 43],
  "bb_ye": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACsBAMAAAAOI7plAAAAFVBMVEX/9sD7vTL/1FoAAADAehIrJCD////QLZ1cAAAAB3RSTlP///8A////6UzqOgAAAn1JREFUeF7tm9txhDAMRSGzDaQFWqCFbWFb2KJSCy2kBVqghYwsC8sPwoLvh2bsO7MfWYxGOnv9ADvjPPyvKbm8nrT/Orl+WfYDPo5qEnbfSQP5/oil/ZLhGRYZEqeUnUi+pzYljvAM7QcsMJwifikn7c+pQNF+yfAME4bBgcJuSfry0//NLXM3wjO0H3DUc4o4kPgJu6M5hVjytS1yo/2S4RkqhoEg8UvZpSLOzwJFeIb2A+4MieCPc9dyyk+0+vZv5UX7JcMzzOaUzwmSV5d9fBTBM7Qf0PtQXHiFIIu8uCgn2i8ZnqFjeJ9gThGeof2AUV8+m0fKiu+yXzI8w3GudGHqRHiG9gMqH95zIUnfab/knmG9OsN6wRmOL7+2vr6q0QorHHiG9gPu4+H90TAeEe2X3DOsV2dYLzhDtbbZhu+KT8PPyzvDzb0JvP9pmCHc2D1gvRpkOL7cvgi9ff2tADj7919DiwwbtE0vuV5who+18gkl1orPEF4yPKBb22zDu2pEDKNhHw8Rgv/K9gN6Hw4VThQX0nNOkz70e1JU/70VjiZI+/b2bQPPMNtfni+tE/PTi/AM7Qfc95fFiXQC5NPVNnmQRoHN3c2nnOyXDM9QnRVhioM/MXLGkRxIe/M0qweCTTKM+jK9t+HZhdzISllK7xUH8pueIPivbD9gdO6LaYgbWcJSJGfqxIF8Rzjpab9keIbJ+UOhGM4Skye1iB2vy8WBmmCTfTliyLvtgSN7LJb03NAqPm0M/5XtB0zWNsRjUh7LpUe/2IEs+yXDM0x8yApuPBb5s/9fgFO2xiaxG8O4pyV9u8SvUR8WGQpH8aTWETsRvKfYD/gHw36ez4mmULUAAAAASUVORK5CYII=", 40, 43],
  "bp_no": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABwAQMAAACzc2XYAAAABlBMVEX35tLPqYyHAcrVAAAAAnRSTlP//8i138cAAAAqSURBVHheY/zAAAX8TDAWAwN2Jklg1FwIGA2H0XBABqPpgeT0wEhCmAEA5qYPTiWirN8AAAAASUVORK5CYII=", 20, 28],
  "bp_now": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABwBAMAAAB7k+qoAAAAD1BMVEX5/P5KICip2epvvdsAAADEUT5VAAAABXRSTlP/////APu2DlMAAAC9SURBVHhe7VjbDYAgDCyGBVjBFdx/BFZwBVcwkXcNpB+Q1tj7IzT0PHstwTigYaOFwYJAC3ARsrsFqRm/en5qG0Q8Gi19s/bP3vzU5BMjR4hMCt/ArLAnn6iBQ6g8Q+R6xGhdJMMzLZJjChj/dUfHvWJ3iuk9GIEZZLaMOmrqOd0s1yP2cV2RzLPQOPn3nqgjVq2GHF8nH2Mk9mquOeZSHVXHF/5ZFHnOjDok85yJHHvdUcT98QvVYz7wlnIDl4oNfjNWi5sAAAAASUVORK5CYII=", 20, 28],
  "bp_ok0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABwBAMAAAB7k+qoAAAAElBMVEWLfIr/w9D///9KOkhKICjYzdacp0jPAAAABnRSTlP///////+evUsyAAAA6UlEQVR4Xu2X3Q3DIAyEacUCWYEVukLXzwpZIStE5AjE/MkPRMZS7rUIf77Yxv38DU9f3jHzwEFrzMaI7h4ILZj1+NAWJi4dL/fzt/Gh2TcGxpo8W2Jn3zj+YJMR7u2Rcnxo9o1NxkWBj3mNsrN+D3b12tNV6Bl0cU+CPgbG3w1vzV5HN/EM92zpLZf3sRTcc5FyRsZNgY/5ziboo4bQ1fcatUglmExk9B18sdFpif1MnhEzBn1yybMlWnnGUnAPG9ocPmIO3l3EdjuXj2Wf0KoU/NYaQoe+XklB1v4lakhGkNHSTmlLkPEAgk8aXUuJ2wEAAAAASUVORK5CYII=", 20, 28],
  "bp_ok1": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABwBAMAAAB7k+qoAAAAElBMVEWLfIr/w9D///9KOkhKICjYzdacp0jPAAAABnRSTlP///////+evUsyAAAA4klEQVR4Xu2WzRGEMAiFs04asIW0YAu2bwu2YAs7ERTYZHY44JCMeRcPMuHjQX4+a9Bp0oWFBwJjCLsie3ogtWPV9qkjmLgILzfhbTr/2adWr4iMoK2gJalXtA9kjJkwc0pPL9mnVq/IGJcOfPydSil11e8MZL3O5yTsYfq2tWfgJN+R8mB0s/fZ08P03L1OotelHIth83jNYl2OjD2kRh/hjiHBPuFyLAYZSyYS7HF/xpoyG7G3yAjuHTdli4xzBz7yPjvPo2MLR+q/eqc9eIbzt9i4r0nqoYi1N3dN6hXtA78KuRS/PUVQqAAAAABJRU5ErkJggg==", 20, 28],
  "bp_ok2": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABwBAMAAAB7k+qoAAAAElBMVEVKICiLfIpKOkjYzdb/////w9D72sl5AAAABnRSTlP///////+evUsyAAAAzElEQVR4Xu2W0Q3DMAhEr1UX8ApZISt07K6QFbKCV6hsSIzS2srfgZL7tCzxODAY8K8H8D5B+cHzxK2qa158SfLLwKWZbY8y/lNha+zEEnYZxb15p/TIuATw8dijfB+lsiPxGdMALzt+14WtsfN9/JW4l3dKj4wpgI+2ztddw8TuuUN7neERKqP/HpmGViuAyRwQk1HGQrRpQlbmtU5w2TVExgihO39c2TKl1lsXEJPp/sNTrXHrU4+Mlo/cj+qjfcHHTS0i+hghdAR9Af0IFxT+sM/tAAAAAElFTkSuQmCC", 20, 28],
  "bp_ok3": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABwBAMAAAB7k+qoAAAAElBMVEVKOkj/w9CLfIr///9KICjYzdZkCp44AAAABnRSTlP///////+evUsyAAAA3UlEQVR4Xu2X0Q3DIAxELxULZAVWyApdIVNmlqyQFbpCRR0aaO3KH0TGau4vkoUfZ7DJcIdON10YTggMwEORfTwhteGu26cOZOJWeBmxVs5Or6/2qdUr7oycEttBq16xfaDISO5Nb8r2qdUrioyrAx/LOhufR7XhV+BPXfb8jz1774nMZKlleChYRpqO+a0xWveerx6eJnftKsnexyx6W2wMZT+M0YGPfJ17qvUCYBZ6Wh+1ToTAIlAaMnpIXfSe2UGt5bNofGcc1br8L8yiGZjlYTOGjAEffkkyZHwCAo0U4ZnsLL0AAAAASUVORK5CYII=", 20, 28],
  "br_pk": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABcBAMAAAAL/S/lAAAAFVBMVEXuc5z1jbD/4eoAAAArJCC4RGz///+dPna8AAAAB3RSTlP///8A////6UzqOgAAAStJREFUeF7dl9sNgzAMRZ2KBVihK2QFVmDKrsAKrMAKrFBdhxA7VJU/LJnWEh8Eyz65edikTNJG8bKrLw/19sX8HYeWDXxPkXwjEpz+qc0RD8aeDwbexmmO6O/IjOOpn1zfyr3xqH9qc0Sx1iBZxVpjp7b9aY7o7zgUFRfKzCd1xDtGJ1bSP7U5YqejtPuca6ni1VbKtLCS5ln7O546atWqtVH/1H8VUe3HkfbLUy1w1mqtsbL9cwPGQHnMqdPEVQ/34+vDuZ6P+zG0zpgnE+iYJj4lRUlSWs5cG3E3wiOSMZ+9w8K1rxlqIXZC6X0CGY++BxzgAWe1ygcVQ/djKt0N+huQ9D1uGQ9m7Ppw6FlN/jeE6siMpSqDSXO1Gz2esfWN/T/XLXqKX+gf31LARcHaqWZYAAAAAElFTkSuQmCC", 20, 23],
  "cal": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAAC4BAMAAACWZProAAAAIVBMVEX////wUH4rJCAAAAAeGBXj07zw59f/nbr37+K4n4QAAAB3tKKdAAAAC3RSTlP///8A////////AGwEBxQAAAFGSURBVHhe7ZvbjcJADEUvaBqghbRAC7RAcaEFWqCFbWFb2BZWZiYiCfDhXCMN8j1f82PLPuM8EJPdEbHsY9PhCxKW2vJf6/zgNrCOzOsQOAG4uQ0ay8iEDtUyjxzylOl+trwv+ql5Dhk3pQBnANcmzdY+5pG2TjjYBbjc56diax/zSFvndBhJ1mu5su295jky7xwunywe1pEJHaplHjnkkUMeOeSRQx455JFDnvZ7OQZ7T0+4KbsBvzECAQwYMjpMODZqmUcOeeSQRw555JBHDnnkkEcOeeSQRw555JCnZ4fjaP31XGElvMJ2/pBnbP+ShlfYf8Igh5PBD+xyEocPg3K4jblBOdzC0qAc+lkblEMvzwazOvSffZ14dd6u/8doeIXlcY6YZ9Ac0vykdWidxxF+pfSfsNg5dP8XZu/pv2VVyBPu8B/yvyNAbMBODAAAAABJRU5ErkJggg==", 40, 46],
  "cas": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAACEBAMAAAAn7Hm6AAAAJFBMVEX1jbArJCD/+/X/1FrZaI5aRjb/0N4AAADAehK4n4QAAAAAAAA8bGlqAAAADHRSTlP/////////AP//AABLn/QwAAAB5klEQVR4Xu2b3a3CMAyF3SsW6AqswApdgRVYoTOwAivcFVihK9wVssKVE0LTNn+uEj9Y/h4AoSiRfXKcNIRhBuRlX9vzsF3+tO/4iJxBLk6Re6esvawqctLFEsnFKdLPJ6gKSyRyBhlGMJ084hkFpYtFeFu7HGNjbVatWSKRM0igCcC1oSp/QV9y0qWRkJCTro1PENoO7LcqbXLSxRLJQZO6LNNgiUTOIBtNeu3A5KRLIyEhJ12H2uU545nUblpOulgiSWoSPrOgPlNk0r6/TzV5BVkikTNIVhOc9zM8wT/rh+u/25/tW8SRky6WSIKzlXFTe8yuEhmYdpq8Dy3C2mW+3tGzFSJZ4ecZwBiw73HKLRCW2SVnkGzten6qE77HKbdQTchkNHHVC9cTsJVrz/SpXr5FGjlTmCWSzHri13BUpG7fpetJEzI+QWfgbjeuh/9+beE+xWCZXXIGKfiEhvqkCUmftPyFS84UZolEzyBJcGty5oSrDpZIdBASmi4ShTPIupsTJYepJiSKmgDcih0uei7ckuJZfVmRMuoTEhU+cSwHx6zf3ApOUU1IDPgckloPxmqXpKsX9q+akBhme1c4XqGWak3QR7E+0Et6X5jIgD+N9LrBjei9ejJ2PXl0U0X/f3KCfxK0UCdZMPilAAAAAElFTkSuQmCC", 50, 33],
  "ck7": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAYAQMAAAChnW13AAAABlBMVEUAAADwUH4dpctwAAAAAnRSTlMA/1uRIrUAAAAySURBVHheZYzBDQAwCAIvLsD+W9oJaPRTY3nwgAMABcCzklcWic7mjMesW+T8Mjzvm7vWbwggGgzBPQAAAABJRU5ErkJggg==", 8, 6],
  "cloud8": ["data:image/png;base64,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", 190, 88],
  "d_pink36": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAACQAgMAAAB8LQMqAAAADFBMVEX/fbH/rM3/1ub/T5f4YufSAAAABHRSTlP/////bShGeQAAAEVJREFUeF7N0jEKADAIA8DoH/PJ5pEWOkZ36+AggicaBSDxbUKh3PeKZp77loJgNxN089AX3DpF9yVF+W+I8j3ibJn73As4eQ+CowUfZAAAAABJRU5ErkJggg==", 4, 36],
  "d_sky36": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAACQAgMAAAB8LQMqAAAADFBMVEUfhv9Kqf+GzP/N7v8Xf5LPAAAABHRSTlP/////bShGeQAAAE9JREFUeF7NkEEOACEIA1n+2E+WR9boZdfq1bgcSGghTBrx90IgO+PbuvQZhzFE23swnZl7cNzwZaGcL1EoZ+Yl5l3OoujZU5Qz6xbz+rcBXpQQyB8eprcAAAAASUVORK5CYII=", 4, 36],
  "d_skyd": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAASIBAMAAADop1JvAAAAD1BMVEXw+/8qqP9YxP+S3f/I8f+hZ4u9AAAABXRSTlP//////9a04d4AAACySURBVHhe7ZldCoAgEITH8AJ7hc7isbuTVwixx9qChFK/AakHkdp2frRgqliOKzdUg5aABbAAFozCAjOpDMfjgsmUZd6cWGdk1jkXB+rToH9WZGcU2cFB+JTkqI5Y8CAnxJoAXucE1vFzFPW5qY9UTm7cPuyJeh2pBI+KrWPrM7OAnED+uToD+Vs+JCfgVrjVzG7Fu3+kAEFK2pS8jZhSqsP7N8E61OdCw5v1DwAAANAhdpvDg3WCf6UTAAAAAElFTkSuQmCC", 4, 290],
  "d_skyn": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAASIBAMAAADop1JvAAAAD1BMVEV/a+AUEFIjG3o7L6ZaSsgFNKJ7AAAABXRSTlP//////9a04d4AAACySURBVHhe7ZldCoAgEITH8AJ7hc7isbuTVwixx9qChFK/AakHkdp2frRgqliOKzdUg5aABbAAFozCAjOpDMfjgsmUZd6cWGdk1jkXB+rToH9WZGcU2cFB+JTkqI5Y8CAnxJoAXucE1vFzFPW5qY9UTm7cPuyJeh2pBI+KrWPrM7OAnED+uToD+Vs+JCfgVrjVzG7Fu3+kAEFK2pS8jZhSqsP7N8E61OdCw5v1DwAAANAhdpvDg3WCf6UTAAAAAElFTkSuQmCC", 4, 290],
  "dn7": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAQAQMAAAA/AY2sAAAABlBMVEX///8AAABVwtN+AAAAAnRSTlP/AOW3MEoAAAAfSURBVHheY2DAAj4wMHxgAokjEfwM/MhciOyHD+hiAJP4A/UknPonAAAAAElFTkSuQmCC", 7, 4],
  "eff": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAA0CAYAAAD46nqNAAABrUlEQVR4Xu1ZsUoDQRDddQ+LIBYKiuYDTGFv5T9oLoooQa2vsxH8AwsRhK3VRlByAb9C8QMEe221UETFy0q6m3ewa5gLbDGvezfL3uzbdzNDolXNcNY8w5ZN4DNlrrPizZfChC8YAyRBLhLuBs6a1Ou59IaG880zWN8VD44T0X8kbA8qpb68CmqDYT2K4tErKAlyEfSgs2YPXnLufenUAg07h8t3yg+cNYQrpR7LcbliLqJXMOhBpdQ8UWHtgoqSNMBzUOYGvzTevqa8+KT8dv9dPFgnovfgSH1xCGfNISg0DfyI8LRHw3knh/V3Za6z4kQ8WCei9+B/6iCBzopj6KVbfsUqvfjD5zlE9ApKglwE66CzpmIiwC7wy0BSLfDgk2+9XDEX0StY8aCzZhJO/U17K7TSHH+aqdTNoM/Fg+NE9B5MgnWutU4FGvxQ3r6ivL9dq6DRKygJcjGcB1/JJssd8j+GaixCYYMRsr+BObxwkypDrpiL6BVMdFbMlk/pbG8FTn1PeHMVRTmF+e6Aq5p4sE5E78HgrOaseQBFloDPgQfp/MhE9ApKglz8AT3FTyJ0SEHRAAAAAElFTkSuQmCC", 10, 13],
  "glow": ["data:image/png;base64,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", 80, 80],
  "h_mo_ni": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAABoBAMAAADInCl6AAAAD1BMVEUSDEDc0///n7wAAAD///9CWkHGAAAABXRSTlP///8A/0WQHKwAAADwSURBVHhe7ZfRDYMwDERDxSRdoSt0bFZgha7QFSo3BNuJ08r4w0rkk0CQyHLeHSKwPNJ13a6XpijWKtxWKgxTKgxTKgxTymTY2mu2k4nefmbq7FcsMgPv82CGazgkbr9lmzovNQvlLYKxt8Bt6uxXXDHvZ761Mjd3yG/Zps6MuU8MaqlNnf2KCfNvYonab9nRWakz5/8pt0kP6rawV21kpyqSxob9HTxyxpS375s7n5EYx+ibbJacMyslLnd8DDQD8yuldGfp8rxhnmoGZuTNWQMxpYZ5+h0+A3MteJrbJxo1KHMsW6kwTKkwTKkwTKkPNxUm5q0bBE8AAAAASUVORK5CYII=", 30, 26],
  "h_mo_sk": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAABoBAMAAADInCl6AAAAD1BMVEUdT6jZ7P//n7wAAAD////8obSfAAAABXRSTlP///8A/0WQHKwAAADwSURBVHhe7ZfRDYMwDERDxSRdoSt0bFZgha7QFSo3BNuJ08r4w0rkk0CQyHLeHSKwPNJ13a6XpijWKtxWKgxTKgxTKgxTymTY2mu2k4nefmbq7FcsMgPv82CGazgkbr9lmzovNQvlLYKxt8Bt6uxXXDHvZ761Mjd3yG/Zps6MuU8MaqlNnf2KCfNvYonab9nRWakz5/8pt0kP6rawV21kpyqSxob9HTxyxpS375s7n5EYx+ibbJacMyslLnd8DDQD8yuldGfp8rxhnmoGZuTNWQMxpYZ5+h0+A3MteJrbJxo1KHMsW6kwTKkwTKkwTKkPNxUm5q0bBE8AAAAASUVORK5CYII=", 30, 26],
  "hand": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADQAAAA4AgMAAADP1DMDAAAADFBMVEUAAAD///8rJCD1jbDHgEC1AAAABHRSTlMA////sy1AiAAAAGZJREFUeF7F0kEOwCAIBMDV9IvLI+GTjUJqb2VPvUhMmCAgAMB9nQBmxe/bZmTBvvsrM1vsV79qBgGHCW6eYYYLbniAsYsy2H/nyky2guCMr10LDgfSFPdAKvPce8hfJvU3jjNlLjen6BQVyA34KgAAAABJRU5ErkJggg==", 13, 14],
  "hrt": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAcAgMAAAAPYzcHAAAACVBMVEX/L23///8AAADwvtLlAAAAA3RSTlP//wDXyg1BAAAAPElEQVR4XmNctZohdDVDKBMDBKDTDKEQhEseJL4aiz586lHsCQ1lYGAIxWN+aCgI4TKPBeS8UEx3w9QDAGQOB96hfJ56AAAAAElFTkSuQmCC", 7, 7],
  "hrt0b": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAoAgMAAAD4e/CEAAAACVBMVEX/8fUAAADZUX8u6eomAAAAA3RSTlP/AP9p7B++AAAAUElEQVR4Xo2QMQ4AQQgCWf/IPRI/eVGKrTaBgliMZuIhiMZW4eY1gwLkinjNTVfCm/m2c95J+PXfZP6F9oKy/xS8oM58xrm1eOR/ODIcPOJ/ZNET6sEyhRsAAAAASUVORK5CYII=", 11, 10],
  "hrt1b": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAoBAMAAAB3OwUkAAAAElBMVEUAAAD/X48rJCDUOGj/j7P///9l1+6EAAAABnRSTlMA//////96eeD+AAAAe0lEQVR4Xq3T0Q2AIBAD0GJYgBVcwRVYnxVYgRVMaUCN0YSk/brj4wmXMwDADqCymNXWu1fWjiO9hqPrrNjXReTjk4FeRkNB6jKTPHaUVoApM2uP/7v3M3yJx9a8r7BzzVvbMXTJrpnoxmNDJHtt6twTySb7Pmn+Qk77BHlUGcOJvGnPAAAAAElFTkSuQmCC", 11, 10],
  "hrt_w": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAYAQMAAADTUg/BAAAABlBMVEX///8AAABVwtN+AAAAAnRSTlP/AOW3MEoAAAAmSURBVHheY/jAz/CBiYGBgQFBEA0+MGDoZeJn4EcyCmrohw/oYgB5/QXqso8VzQAAAABJRU5ErkJggg==", 7, 6],
  "ht7": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAYAgMAAACU8nURAAAACVBMVEUAAAArJCD/X4+Ex9EIAAAAA3RSTlMA//9EUNYhAAAAN0lEQVR4XmNgCA0FISYGCECnWUJDGRhCMcWR1YVi0QeXX72agYFh9Wpc5jMwMISuwmM+WAEe8wEhDQcqJB/yjQAAAABJRU5ErkJggg==", 7, 6],
  "k_camera": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAHlBMVEUAAACPwuBKIChfj7X/+vF/qck/X4bW7/r/018AAAAtRcvMAAAACnRSTlMA//////////8AU4v72wAAAPpJREFUeF7tl9sNwjAMRQ1igayQFZiFFViBGViBFdgpK3SFynUS8nArlI+IK3ykSn1F9YldpyUyDONXOPWB+O5UUKI9jxrMH3hpQ/V0VaLvLeeHak88IOexr9CSz9WUUaBZje+jp+VoJgpctERzZMN74/iOx7fm/CtaIjrWuFydIWb4sd3wJMJz7PoqI4a8BfLZsgYoj4pjyiH7saFuie3IsJeQ9rhKS/AdpVKPAHL8h1DVniO9RtC+VRmgydm+ATy5qiyXoq+yZXuVvYEcd9YO6aaSx9owge6Y1nlZK3XwHffdAPMIlI7hUPN/x/fIezr8xPkDDcMwZrICyCMkuN1wvi8AAAAASUVORK5CYII=", 28, 28],
  "k_cmd": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAFVBMVEUAAAD/019KICjgSl/lpTr/8LX/mqVQhv+gAAAAB3RSTlMA////////pX+m+wAAANNJREFUeF7tmMENgzAMRdOKBVghK3QFVmBbVmAFVugKFYTErRrDlw8RH/ldIYpfnASbEByHg4eEGYGIl/LOE3i7SvuBxTGGNxB1Xyzbh2qecXdcDQfAcSqW5hnbD9wcsRxmUi7bh2qesdOSN4Z5eyQn8BfzjD7wAF8cXxwbRDtHvXPSjaNzB0ftPs3cwTFXdv7tMEC0AYhC/apXX0BSZtp6Fa9ZmfuOZLkiHVZfySt3/5iQDkQyVofoPCo1wJkhf291bsjuiBhSOf4RkV9X5I6Oc1E+FQwZcahGNcQAAAAASUVORK5CYII=", 28, 28],
  "k_conflict": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAD1BMVEXPw+YAAACKeqhKICj///+fuI/HAAAABXRSTlP/AP///wix5y8AAAFtSURBVHhe7ZjriQMxDISdIw1sC27h+i8hLWwL18KhyNqVZdk/BjJgyEAINigj7af1I4+jYPrBwso3cCX4qT77X61teLrpbG4rHA/fq7W8Wm2/7yprOUstf23u6CqHnyo/0HE0XioZHcPczZefKux4cbwZWq367btWqrYx7MgPbBx7hrf6CpWvzvFThR3fNY4MtVdHybupVcKO/MCwrvYaKd7ipwo7TtacWe/uXqOX7Bkrijv2auQmY/nM64Q7hx84eR/1BLCqk5/qJxzPBrGmL+cnHNeCHZfrqirvV9iRH9jOOYLKzqWm/JxjNfNThR0bR1lHe2UVeqqwIz/w6lWtsmcZz6q+b/mpwo7ufRxZRvmaYUd+YHd/1L3CWPr9UW6ZPVV+qrBjWFfnLOPqCjvyAwNHvYUYSyU5MtzxbhVvG3GNzXZIPg7YMeHoWeYM9+eou2D+b9yWd6sJR2OZdakK7hx+4KLGtfipfh0X+gd2EzVeF7aA1QAAAABJRU5ErkJggg==", 28, 28],
  "k_diary": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAElBMVEUAAAD/019KICjlpTqnn7X/8LX4CuqWAAAABnRSTlMA//////96eeD+AAAA/ElEQVR4Xu2W3Q3CMAyEDWIBVsgsjN1ZWCErIFNS7NZOpZOwSOR76UNrnb/4pyFKzaCLB1E+L57OB1eUPj7wZqdaNkZyKONThR3NOkpCZrRqCTvGBxqMmpBlUcanCjseGBthq906l0dK2DE+cDeP+zlsm4efumPjU4UdnZ3T6sZcjVMLdszAjuDDUfNoV+wr2a2wY3ygYCxUe8dIRHdBGZ8q7LgxMuHjhHERlLBjfKDaOcsJo1R8qrCjs1e5L1d5/Qs7ZuAv9mqe6hyn6s5jfU+k/zfJBvirBnDr2Ksha6A6KsZJ73IDlQNOVd1X23/fUx38vsqatFdTqVH0AhR8HXxXpKPqAAAAAElFTkSuQmCC", 28, 28],
  "k_dice": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAElBMVEVeMDjm08Tuam8AAAD/+vBKIChz/NgyAAAABnRSTlP///8A//8gJX/fAAAA70lEQVR4Xu2Y4RGDIAyFY68LuAIrdIWu4JSu4ApdwRW6Qi+H2CCYUP+9lPfTgzu/vIRAhgdd0+3aNuobNfWoKvqH4NwlfzBrbN1XAAVHMAZ6G4wLTTslEOOQztUWQlaiBGLMclXTkhFCtYCCkSsur0v+EuvwKYLgzceSENvH49kaczT3kOXHx0goczTJC+M5oRcfNUIfjDqhB0aLEJ/RJsRmXItuWN4KsHvHWTcshdo76jlaf3FhMkbCkV4V16Lk7AePMdC8EbYKjbGVcMScA2xvZKacTAu/kw6o3iHmAJLAFlqusn4jhPIRyI7+q4o+qeQjetMw6NcAAAAASUVORK5CYII=", 28, 28],
  "k_event": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAElBMVEX/019eMDgAAAD/+vDuam9KICgDjMIcAAAABnRSTlP//wD///9AuE3DAAABAElEQVR4Xu2Y0Q3DIAxEL1UXyApZgRUydldghazQFaoIHMA4ROUj0kXcV+MI1Q8b22Ra0KdX3zKMhS2NXW3ord85AF4ZLRvRripGhw+AtaC0bFTH6mDcY5VUPgUFm8SYL44O34ww/y0Sm4uURIzD1YaINsesq1rW6SRiHK4+LFetWuqNLJ0jN1ECVOcxSU87pYgYL1z1p6BEjFUcNZQ869rKzChzTKm6ezAz7nOpde/Q4mbUlNYEQHXvIApHt6tm7wi5Kncpq0tSxfGkP6b8tGsQP+P1fZmKcZJvjw5bazyNWhi/AxyMcv7aSl2luwLcvzBj/E/3uzr+8RnXwO44/gARsR6A3qam5wAAAABJRU5ErkJggg==", 28, 28],
  "k_fix": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAG1BMVEXCQ0//5tIAAAD/+vBKICjuam/ZzNL/w9DgSl8pxpm7AAAACXRSTlP//wD////////se92vAAABBElEQVR4Xu2X0Q2DMAxETdUFukJWYAVWYMrMwgqswAqVCSFxsK2Wv0N5fyBF4uzz4QyB7vG6d4z6QY9eVYf375bLrl73I0BVPTV6c8mqAo1nOfgZT2OgzWloOHpXA6Sxf6oDUHFE5pSJKyxiCokiTbCZwxQ9LYE++ytWiJurPkkhaOYIr86NDu5Y3dvSRcR/RyIazWx9iroD2OjbwZNyNe8GtU+R+6jlaupiqxB3Hq/YWyyqV+tc5Uy1fArm1SF1St/JLZ+CaXTuj95tC3ce5b7Kf8uJorrF4mrUclXb05/j1ZEW5W6cQc1VyeZOJJDGI1c5WW3SbUqCqPFfgDT2T3UAKs4Xcj8mvRuXcIQAAAAASUVORK5CYII=", 28, 28],
  "k_lime": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAFVBMVEVKIChfyYr///+nn7UAAABKQ1bf9uRSpVdyAAAAB3RSTlP/////AP//idHYJgAAAPhJREFUeF7tWMEJwzAMVEoXyApdoStkhUyZFTxLV+gKxaTBsa0z5aACO7pnQTmdpHOFpkU43Lgw8cAW6Krey68GQFP2m2a0Dyw0BlmBxq1QaZ8qzTid+4MVRuQqaUYPbIAuTuVHkVnheVe/0Yz2gYrGfS4PIH/ap0ozqhqTwqhWV0kzeuA//HiFqqqzul7AjwJfmoSOBgC8qxFpq9P29hE0nvfWIM+e/x87aoen2gD045L5ccRdLqJ9IfDJ8XWFAz05ih9r72mgGe0D4Zvz+gp7gKLbp0ozQo1I2wGa0T4wu+fE/W30m1W+pebo+PZY9PF32I+cMzbwAZoDFtSYOoZ6AAAAAElFTkSuQmCC", 28, 28],
  "k_live": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAGFBMVEVKICinn7V7anjyaYqKeqgAAAD/2eNKQ1bPJYeDAAAACHRSTlP//////wD//00ZZjkAAADxSURBVHhe7ZjdDYMwDISPqgt0BVZgha7QWTpDZ2GFrtAVugIrVDQhf4Qo+AHpgu8RYSWffbGcdA/IdJGFQQNL0qwWpMlpIznXBWOs7CFLjyIygGUc8axkfFlKIsZurks94SxDScTovApMFZW8uX84GYEPgAHvDOt99Y2V0WjNkxMr45ClyYuV8Qugj7y6XVNWxjN4tT+BV7WvxmI9j432VaJyiLcazHJ+TquReMXjA/8z+Z6pnPXeYShDhTWNZ3Xe+yPc3rfuyun73fGWE69ovepfA7ZO5ZRQilfUwILEyUnqmJ5Lr3a8Wi9xVjWwIHFyfvF2GQMgfcmiAAAAAElFTkSuQmCC", 28, 28],
  "k_memo": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAElBMVEUAAAD/5YpKICjHmjrluEryaYoecn6qAAAABnRSTlMA//////96eeD+AAAAzElEQVR4Xu2Y4QkDMQiFbblJskLX7yxZ4VYotJCYRBMaUDC891MQ/dRL4hFBJ+ghQ6RizgrlU7Ev5e94STklejGzTOmf6nZExlh714rbK+92RH/HwpjoFsestaZC6Z8qIk4kfo9E75nPV6jqRP7FGfqonTz96eqf6nbEgVG7D3ttR4SjxZBjVi2qilm1qCpm1aKqmFWLqk5n9XdXyntWoHb89QbIwXertThhqDe5sneMaglPZOwJz2McCUMxsv9y2lZF4i4S6FyFoCj6AGJ7Gh0Qe8NrAAAAAElFTkSuQmCC", 28, 28],
  "k_nextday": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAElBMVEUAAAB8wOBKICj/s0f/2YrW7/qwRtUyAAAABnRSTlMA//////96eeD+AAABEklEQVR4Xu2W0Q2DMAxE3aoLsAKzdOzOwgqsUJmrsZ2SgPqBdDTvp0IRKi8XxxbpXIFbXWIUkam6fP/V/vwXq46jDCIyVy3P/9T+jw3+YXMe7q/1FytwTltTrhJtzlqPqD9UoPrgSZ/VO64CIseQowEfM9ZfZJjhdhzWDGE6y1CcW7IcQ+9AWtHQ0POK6vR+yZmjfv/WqTTyPEDkmGaAWIkRZJjnASLHz53Tys+J/YPIccnROwNuU+sbwPqk3j2eJ5HjRu+AlfnUIHL85OjkDJ049ejtw+V4rBYzE5PjclbzZLqPZk2U41qPz0LttaPK6LjnVMLouEWZrYSduIpjK1six/6pDYg252sGOALZDNC5Bm9x/iisIsz1jgAAAABJRU5ErkJggg==", 28, 28],
  "k_note": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAFVBMVEUAAAB5uOBKICj//PdPj8Cnn7UAAADXy92SAAAAB3RSTlMA//////8AiH1JdgAAANBJREFUeF7tmM0NwzAIhUmVBbKC91+lK3iFrhDZTRBy4793QKLmu+SQIHh5BiETOY4NNllm6NQcxftX59sq+oFCY2CN70qBh1CpXyqccb/l9DxMfCiwSjijfuClMdCRNVB+jqBfKpyRfSwpfZW9mIAz6gdeGmPWNHJeb/RLhTOyj1+VtSlbumjRxycPf3VJ4L+qH7j0zGm7aPGs/vXM4e6IPeMK9NsKzji15/jMGQS2wwMbrLDn+MxpYKg7VthzDNkBlzo1c4zedaxwZ+U4VjgBf2gZuv6QXhkAAAAASUVORK5CYII=", 28, 28],
  "k_pocky": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAFVBMVEXuam96Pzr/sLD/9NzvwIwAAABKICg1CB54AAAAB3RSTlP//////wD/pG0RuQAAAP1JREFUeF7tl+0RgyAMhmOvC7BCV+gKXYEpXaEruEJXcIUeBPmoIXr5wV1qnh+cqBx5kxjD5EHGTbYMbCGHeZXhXp65eLmmG9wsoMirWaODOdruo0puhijSaKYymHPMOTLEmZNrzgo+VZ0eWI02xDuOX1j9O5D5R0upsS3jTbUdz/QADj7cezvMq1ZXZYgzZypnK8zWRzKAvi6VVbzj+IVZo4P3Cfe+ssrxptqOZ+oqNHX1CQBLGmkUeXXXAwSCwjIupEhFGq9gKhlHzFKEjqKqMzKpcfsW+wr/QSOq7MUwoCjJO3HkshRRpLHpc45R2edUcaxPwMcoiuMVTP0CpYwkfaXdthYAAAAASUVORK5CYII=", 28, 28],
  "k_promise": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAElBMVEUAAAD/2eDyaYpKICjuT3TpucR50nNCAAAABnRSTlMA//////96eeD+AAAAzUlEQVR4Xu2Y0Q2EIAyGe+YWcIVbwRUc+1ZwBVe4FS6lqMWggRfiH/7vgZgooR9toFGEEELa8bKlpooVl/DtUDEjof3E4DjJryLiMVi2D5Ur3vA+3l3lcsxOB9pV55h3uQLIsYdQYx7rzhywc7WHPO734xruyCUziswi8o3jB+9+dGfOuRdI+wL19PRQAECOsc9ZXRatV7Ms2rNVq9arYtWK6qhmm1X6rJZmiO9YAlwegUqOod7Qw+a4HqAMwB4gOpb/CdjOXaACIIQ8hz+Wyx1UUgUDkAAAAABJRU5ErkJggg==", 28, 28],
  "k_romance": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAFVBMVEX/4OgAAADyaYr/l7BKICj/01//w9DHeH5QAAAAB3RSTlP/AP//////041HBwAAAR5JREFUeF7tl9ERgyAQRNdMGrAFW6CFlJ0WbIEWbCGznMghSGb8yhHel2Z0Jo+FvWSacY/HvdcwXmwxVrXBPyzOU/s7AGv4IF0J53tTx2pKneOwAPBY4eABLLsvDfnUdtwTQxvgcBTDd3CjIRFLMSTa0pDjvleTIZOMeLgsO409R8IMa3Dvmt6rR+dcGRJaxjaK2MyxhbSt7b0auzSHLSSYzjGbHaltyBL27yv4bwBm87ND0kqWYsj85mBItKWh86hy1JbJMCdZGnLMfstJg/r9HDLDaww5nnKULOMJLOkhR1LOiRq2c4zTIjZNoo/O0cjEqBva/N9RQ1vm07EfR/aPZHk27MlRLEvDvhxllpT00KvfMOQ4vmqDsTg/tTgf/0w6fTvLt6oAAAAASUVORK5CYII=", 28, 28],
  "k_shop": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAElBMVEUAAADbpGxKICjyaYrvwIz/l7CEwnWwAAAABnRSTlMA//////96eeD+AAAA6klEQVR4Xu2XwQ3DIAxFf6sskBVYofuPkBWyQlaIIDK2KY0qH1xR/E4BCdkvNiQAQTA0KVH6/KR5Wv38Fy46VVJ7AdgBpPJ0kceMf6rmiMpRGjF9S3NE/4WPto5stAFq9B91vPqRLZmtMcQPymFugGY/0q6TnrmeuoYZc0T/haJX61FaIMtsyLCrf6rmiNUxNY5HGe9YG0eyNEf0X/jWq72a9fBPNSLeMMPLEb2qTxc6gfQs784ZXs5AjqKO+ttB6Nmjzg/kOEOqoo76X4bqp2djP37FDJ0TjpN/yqMBbvh4t+oz5N0qCEbhBLb+GlTDTEdvAAAAAElFTkSuQmCC", 28, 28],
  "k_trouble": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAADFBMVEUAAAD/s0dKICj/8LW+2LLiAAAABHRSTlMA////sy1AiAAAAP9JREFUeF7lll0Og0AIhLHpFeGQcMmGn12XtjHGZHxoedBVs3wZhFGivwxtqh9HNbj+sIdyg15Pe2pnF1hxaufXONy55RY1JiE1IpY9CYg505o1qXEBYpbOlGgOYnGguV4Q87m8DiNSIVJfRIlvYDpOJcRmgJgjrbBDbACzk8DM6Bk/rJ0EYsb79J6ZMCWSGhgcM3qGSKbCOaEg5hZTUsZQZxnOAGMOnblgSpluS0DmpJbOKi0LlFlUTZz7QhoSrrZl8gssb8F0rt43+3UsQDpbWi6F93hfDAxLOOD+BQXp3Gsb09EDxJxpWRyZVg+u7bsHtd8wkM7PWD4stzF/M15oijtkm2WWDAAAAABJRU5ErkJggg==", 28, 28],
  "k_two": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAG1BMVEVvZ22P0Og6MDb/5tLuX3wAAAD/2d5KICj////XnuwEAAAACXRSTlP//////wD///+gSJFuAAAA80lEQVR4Xu2Y3Q3DIAyEnaoLZAVmyQpdoUN1ha7QWVihK1TEmJ+0AeS3Kz4pSh5iic/Gh8xyI50uujCywJYsqw3NkJyr8LvB/vLxP6DkREZH70FGFynRGAPheB2ZEo0xSPbgqIAYT5fqPe3PmYAYk+ewXvG9dSuLyiiEgXUjH3uUO/VYUkzGTMgVDbWk5EXipyJMxl8q3bamxGVcE2jvvARinGGpha9uVUdyN4rvfLsOUHKqsyNTMmFJ+R+++ihMJ3zfieh5MKI8UQPV0ZbakCXHkqOTeucs7CLjM/IKOiPX52BbuHcdc87IPam7wwLNkHX6AGr8JFFSsa89AAAAAElFTkSuQmCC", 28, 28],
  "me_blk": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQAgMAAACaKAorAAAADFBMVEUuJisAAAD///8jGh6d8ddzAAAABHRSTlP/AP//07BylAAAAFxJREFUeNrt1zEOwCAMBMEl4ovmkfDI0CSiQYpSmWJdoCumONkVJfieC5FIJBKJRCKR6BeqKwatwwCi8aSDivdT9kTc73JWyu40Nin5drF5UjoV/1IikUgkEqWgCf11DSEcVgnIAAAAAElFTkSuQmCC", 36, 36],
  "me_blush": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQBAMAAAAVaP+LAAAALVBMVEVvZ233mpWimsCNhIq0VFouJisAAAAjGh5WUFb/5tL///9KQEfyuJ7v5+JrX2sZUVA/AAAAD3RSTlP///////8A//////////+wkXtnAAACI0lEQVR42u2Z7W3jMAyGnxS3gFbQCu4IXsErqCMkI8QjxCtkhYxQraAVtEJ/WLZpfbRXtAWu5hFwICuyAT94SVHkyVE3AwQsAUsU97Gx/olvsn/vRX9ahAJgCYkM6T7+ok/7thedXFNFiwUArJiJ6nVkVi4UpEi8ompGJuPjmIpRLS5pYbQpaONRtzlGRXWMTOFhN/E7j15WgnkM17avOTpuwDMAHQAegFcx3vucBkZSRZ2gs3hdh2PiGRI/vTHb0QE+aWcfl6b1znMDPJNQ0vEZbSp6AdwHD820nCId5fnQR3taucPFgzOScehzdBbfm/OAIzOK6VT2FQuH97Wc0tQYt82qPPe3vKvG7vDx6OQqGXbPI329TaNlhopnHj9mz7WO/ZeHNZf0gkRIc0Fp/Ugqya4Z5JwvzvuWnLtX6iR64tGZsVjSV+tJ+UpNMbsn4DPdLOfYrhmT/u9rVLWlkZEVKulW9dh35qQPaqj5GyKGkBQSMm7l3ANLxKiqH20VxQsdPu371yyDXP65Fk9pikePFJ/9us8P3BlE5PZplc7+miFgd/5VUlr8Lu+N6OlBGnG1LIpLa3/tb8wo7q8ZoZW+svyxY6mxv2YyHn2TUElJW559hyxG/8ZP+4n+2naiH8SvtGF34t/HJQ29oxHodlzuBaWc0Aicj18bSXXIMfUer5lihoLQpqXLWiWJCvpr41pxvOxOH1JLuYYuQk1n4pEZvQGaVqRiKouGxAAAAABJRU5ErkJggg==", 36, 36],
  "me_cry": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQBAMAAAAVaP+LAAAAMFBMVEVvZ22imsD3mpWNhIq0VFouJisAAAAjGh5WUFb/5tJKQEf////yuJ7v5+KP0/JrX2v0jUJmAAAAEHRSTlP///////8A////////////LGZlgAAAAvdJREFUeF7lWdtt21AMZQotoI7gFbyCVlBH6ArJCPUKGSFawSt4BY9Qr1Ac8lLkfRhOEH4Q9Qks2IxM8B7zJfLlN40xE9GVDvy6Ee2f8X6EH3fkX0Y+RdM9hq5EzJAwhSs+32OIEh4tjOyXsR/BixRgB/wYRkyFWZRP0cCPJMpaeMnIn/IdLcyijqO54WelrdBl7zRHeYRZlE9RxZF5kPExhuQoH3P5jhZmkeOo9SCiDyZo3Wla6VeRbF0OD7Mon6JhXVv5j+gnM7Lw9czXv3zV6PMxl+9oYRbtHHkvWh07GnULvwNrC33sLBnCLMqnqPEj8Z+t+A7iTH0GUo26jaNw44jTGpfvaGEWFY7Mi5BxLAONAd6MMUGYRfkUTfqUYXhU02qoJ+U7WphFU52HLLIeA56E+6UPCLMon6LpVp7KvgP04PmOFmbRhE5Qnl0V3pc+51f/ux99xX98jTNIZQv71fIpqjhSDpbSMR7oUN6pROclAu9l+Y4WZhFz1EabRp4xY9ws9D50vTCL8ikq8yNf3Q7cQb6TTJbOpW4JNyLzLD1PD6l4pVNhRp7QwBZeOpVUGe13KvL9/GEWdTl7KZEGj5HnWIPK6jooCLMon6I7dW2hY5d1vExmAR75jhZmkeNIJ9aoZcrBuUjHMj/TDbMon6LCESrbjWY6MTtS8Y87Q0ArO/E3bLKd72hhFu1+ZHNXZO1XjjW/C8Enkcn/BfatMIvyKerykeTpk5sVCXReYnXvGfORQLojogt7jZ+rrSwTD7p226V8P3+YRZUfIb9I/Mylrvl5PzKUxVe7YwuzKJ+iwX7tM5i7XW2+o4VZVO2y52qH3fdAdVd5e8r9mt/yg4+Wpbrvxt3PWdcAzDwezf1bhHl2PkVuv6bsKD89S/02wPJSvqOFWbTvjtD3HCte2u1QPVOTLgrdpMRbmEX5FHHOxjMI6vqF/uwdo8wYvS+pRKePb+VeYSnf0cIs4v0aGLrwid92lgS+h6yhDMGbwFKYRfkU/QNGNKcFJMktKAAAAABJRU5ErkJggg==", 36, 36],
  "me_joy": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQBAMAAAAVaP+LAAAAMFBMVEVvZ220VFqimsD3mpWNhIryaYouJisAAAAjGh5WUFb/5tJKQEf////yuJ7v5+JrX2ti/MWAAAAAEHRSTlP/////////AP//////////hG6+3wAAAhVJREFUeNrlme2N2zAMhp8Ut4BWUFbRCp4hIzgjJCP4VtAKWqVaQSv0R2SZ+ur1cD2gNQk4kB0jQB68pKiXl5VxGCBiiViSuE+T93/wl+Lf+6G3GaEIWGImQ75P/9Ff+25GYMtnzHx2dTEkpYuRyaqpI1b8kmpGpuGz4LvVqC5pYXQo6OAxjleNSuoYmS7DNgBcuXfcCsG2hmur2QsOB1wFowDAT7Guc04DI6kiJ+jsWedY8FwBxzbIRD06WnBAKPkl65JnyavABgS8UNL5GR0qukFhMQtfEdOgo7Yf+mhP63e4dHJGsg59jo7P77/6gDMzSvlU9pWIp8+1lpKfrOdhlZ5pZ7W6Z3f+ejRi4HKXaLF55UrfKDXnFfVHbbbFhpVk43jX5h9d1q7LtuKEBiHvW/LZ+8An0VOPVp6Fzc7FFWUFwep4U9+Z1hHLaSQ0itqfjboFbftaKAoKk2dOKSM72LkOXztOvG49NRsMCUPMCokNt/5ZwJIwqvyjw1F8AqtwAahcyfp7nT5kyBzWUsOpvMdndYeqXNu7JFvl16GkrTnFtrMRLYxeXtJ+zSKJS+t87U/CKJ6vGaEVN+ycJEuN8zUz7CRHhHpK2vpsz8e+v8Y+2whHaBGf/HYaoKmHNNzznJHBPG3m3N6Bx/m9kcuaCbkyW5SKWTpCh5b2zumhwKt9EQr5f2/dfGisoZtQ04N0Zka/AKzEolk0wkiDAAAAAElFTkSuQmCC", 36, 36],
  "me_panic": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQCAMAAADQmBKKAAAAM1BMVEVvZ22imsCNhIq0VFqP0/J6LzpPsNwuJisAAAAjGh5WUFb/5tL///9KQEfyuJ7v5+JrX2sucBorAAAAEXRSTlP//////////wD//////////0HgeqQAAAICSURBVHja7dvdboMwDAVg1v11pev2/k+7ZIoly7JjA72xOeembQjJd2EFRMNy3Zivkc8W/mkd3zr+AlBpEE3EMfy3PH7dEYDqg7RoMBmAzg3SJt6aKAqgeiAP8t0SaYuiAKoD0go5OrkF4gsnQLVBViHziX4DmSEtFEB1QX1APtkLC+/H23l/rdA1FED5QVZBW4jZwsj7yiIH6BwgXshbL6LymDWWRAGUGzS7ITsK4m0A1QNZDxO0AY6A3lq8mzWA8oEiN/TPBlmoHoDygWY39c8Edcy9xSpsCkA5Qd6FdU80UM9Hi1vUAAFkhDCzmzSA6oBk1hZZhLJN/tY2HHh/ygCUF+Sh5LF+oZRtHaT1Awig3n43wjfAzfpFNxgAVAv0aImA1pEIiMYE6DwgOZEsXguk9QMIoKOg3gegc4BoMAJZix7HRPv1MWcvEgCUG0QojpOT8axGZv04IryRAKBUIFngayCvI5G+3iZdgOqBPFSHvI94qMhGb4DqgWYL4FZQ5GVKgOqA+CaV28jehZHOj7z8BlA90I1l3Rk+BkDnAUkMzyMY6/zdKzVAaUAzTBTlnb/5ZSWA0oMuIwABFHlgRaALCx/sJxgPFH6CBlAa0P/GxhGJkDmC6aF53Cf5AKUBEYaKuH/XEBHU7ByO0VAA5QRxjOzsDe4Vs2xbjBAKoHSgP009wz8PasaSAAAAAElFTkSuQmCC", 36, 36],
  "me_shy": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQBAMAAAAVaP+LAAAALVBMVEVvZ22imsD3mpWNhIq0VFouJisAAAAjGh5WUFb/5tJKQEf////yuJ7v5+JrX2vimA2iAAAAD3RSTlP///////8A//////////+wkXtnAAACzklEQVR4XuVZ7W3jMAxlCy+QFdIRuoJWyAq9EdoRriO0K3SFrNARLitkhcMjRZP6MNr0+IM4P8CBojgC+fxI0dTdE81xIKILHfm6Eq3fMZ7hfmP+ZuRbaNli6ELEDAlT+MT3LYYooWthZN/NdQQVKcAO+DHMmAqzKN9CEx1JlPXwMzM95XMtzKKBo0PHz4k+Kl020hzlEWZRvoUajkxBxscckqN8zOVzLcwix1GvIKI3JqisNBX6xWMw2OfwMIvyLTTd105UmJkHx9GZx3/4U8ay46mW8rkWZtHKkVdRcexo1BUegbVCb2uOMoRZlG+hTkdQEHSi8eXz0gedKiVnjsIzR5wqKZ9rYRZVjkxFyDjKxRaw0xljgjCL8i206FuG4as9rYUqKZ9rYRYtPg/dxg6UBEVJHRBmUb6Flmt9K/sXoA7I51qYRQsqQXl3VWhdDfjxNv53Hd2iH2PMcyc7W9hTy7dQw5F6XmqVeKRjHemM9ksEnql8roVZxBz10aaRZ8wYN4Xep9ILsyjfQpNYO3IF+c5ZBixJN1K4wdxTw9J+akjFM70OKgFjUFbLTX9nvscfZtGgozLpOyq0F9nug3uos38C65cowp5avoWcjkwleKcVFs51FvvbOOd7uvlcC7No7fkf6MpvtsKN7my+09/OgT38Y0/9I+u7Ims/TwJQ+fK/27/Cnlq+hYacLT3G15UleXOVS36RGOyRz7UwiwaOpDpS9Aypwi7D6VKYRfkW6s4gcTKi1xYQX3oZ8rkWZtHkfO07sFy9r70fCtIzbOhkrIF8HsKdezxf86f8vvOvaDN1y1KYsvMtNO0foefxVd9/j/uaaEg6QsLPyNLY795TDXnguuex4aU/HRo7t1JNSlbKFyJhFvHeD4YeieiTftcQUsV4LanGtPv4Uu8VlsIsyrcQn6+BoU/2+GVlSWBa6rv/ypDU5NeEroWR/Rfl+Z3k4hAh+AAAAABJRU5ErkJggg==", 36, 36],
  "me_smile": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQBAMAAAAVaP+LAAAALVBMVEVvZ22imsD3mpWNhIq0VFouJisAAAAjGh5WUFb/5tJKQEf////yuJ7v5+JrX2vimA2iAAAAD3RSTlP///////8A//////////+wkXtnAAACC0lEQVR42uWZ7W3CMBCGH6ou4BXcEVjBK2QFGCGMQEaAFbyCV2CEegWv0B+Y5OIPlar8aHMnIRxjReLRex++2x1omwEilogliefUOf/Gi+zvvei9RygClpjJkJ/TP/prL3vR7tBV0cMiAFbsJPU6MjMXKlJkXkk1I1PwGfDVqhWXtDBaFLTwaNs9RiV1jEzlYRcA3PzsOM4EyxiuLa8NOBzwIRgFAD7Feu1zGhhJFTlB5+F1jgHPB+C4NDxRj44GHBBm/5JxyTPkVeACBLxQ0vYZLSo6wsyiZ35FTIOOynrou5xWZ7i0cUYyDv2Mjs/n73XAlhmlfCv7jcXN+1pJyXfWfbMq7/39WF2z2348ajFwuUq02Lxyc90oNecV1Uelt8WClWTjuCrtH8nsZsUNDULOW3Lv2uiT6IlHI1N1xDX7SeVJTTHbEcVdJAg9LXutakFbXlviUG/llDKy8/daM/096YMaev6GhCFmErHgVu8FLAmjqn+0dBQnYOxU0+XvOvuQIXMYi57RYzUVsVzbfM0QsSv/QkxF1rfYcjaiZwZpxKdnSXy0zteeMaN4vmaEVlzjeFix1DhfMwUP1yVUU9JWZ/sn+v4a62wjstjQyGTtfremGtIwAfsVF19RKgndq8mkIvcbJvbAjXOhmKEitGjpNHdJkoL52sSeW/7f52o+1NbQSahpJG2Z0RdWZ6CsKDbunQAAAABJRU5ErkJggg==", 36, 36],
  "mi_cam": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADQAAAAoBAMAAABDQsQ4AAAAElBMVEUrJCBcxd////8AAAAvgKj/1Frbb88TAAAABnRSTlP///8A//8gJX/fAAAAc0lEQVR4XmM0ZoCAs1CagQEmwgQXwQDkSbHAbFGCGwix1ZhMA/E4g5GBQRCL+10YVtPQrvdQG2E2v6e+XSwQK97Dw/Ae3DbyIgWPLqhdIACKsXtI4Ul1u+hpIJK/kP0EAlR3Bjwd0iFtMBoj5WJkQIP8BQAsSw2H8TpV0QAAAABJRU5ErkJggg==", 13, 10],
  "mi_clock": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAsAgMAAABj6rKSAAAADFBMVEX///8rJCAAAADwUH7yazm8AAAABHRSTlP//wD//gy7CwAAAFRJREFUeF6dkUEOACEIA0fDF/mkPtINDddNqh6QwxQojAUbIGHW3+8vD9jiSYufwo9UTv2aQzykwz8ypzo42pDXoejw10zKcNk1/bYgvf1Hb9S97wfqUQ5W54jvjQAAAABJRU5ErkJggg==", 11, 11],
  "mi_face": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAoAgMAAAD4e/CEAAAACVBMVEX/1ForJCAAAAA2xvibAAAAA3RSTlP//wDXyg1BAAAATUlEQVR4XrWRQQrAQAgDp8Uv5pP6yUXb7q2QHioIOYwh6pEUU+K8xNSbDurmkcOjbWnx7dkj3Y7/V+bvPAGUmKM62cjnQEqHj72A968F0c4KoICLdOQAAAAASUVORK5CYII=", 11, 10],
  "mi_note": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAkAgMAAACGUpCFAAAACVBMVEUrJCD1jbAAAAAgHRKdAAAAA3RSTlP//wDXyg1BAAAARUlEQVR4XpWPyw0AIAhDq3FFHbIsaVq9GpBDIeHxaSOw4Ognvcuh1pREjUWIT9kLsPJDdZmDOm9Jx5qNhTRlfwC7AkveNkJoCUKHsVuhAAAAAElFTkSuQmCC", 10, 9],
  "mi_shirt": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAkAgMAAACPuTD/AAAACVBMVEVcxd8rJCAAAACB0LJSAAAAA3RSTlP//wDXyg1BAAAAR0lEQVR4XqWQSQoAIAwDR/GL+aT5pAguJyFgodBDMjQpHYPmUrnzuhs2sgElenSYkb5uh8j+OXyF/G3I8iYZfzRtFrkqSjgDq/AJntO8XpQAAAAASUVORK5CYII=", 11, 9],
  "mochi_happy": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABgBAMAAAA3GOvjAAAAD1BMVEUAAADz4tZaJSj5qKj//fZKsr94AAAABXRSTlMA/////xzQJlIAAAEQSURBVHhe7ZdRDsMgCIbd0gvsCt7/KruCV+gVFqRWUFYNyUhY/ZM+lJTAV5DSEP5fDxkxEnMSH3mK1gnZO25tVkhHGVEtqX2q6ohNHaNAVxg5pTqivSNj/E6IlaSU9qmqIxLGa8KWUh3R3vFkHBNySvtU1REPxjlCSqmOuBwvpH45uY6zVXznDF559qgjLsdf1FF8q4l9CvldkaNybH2nphDzVb799A60Z4svRmmbQy64gLXf7Fydx2Zf3fNMwTlE61ntPnuVCvlQtILUjnLUq7dLtUxQOkklm7M6svMIZ7B0ae3Y3uaM8dhzYKbMau05Q9lPgPO/A77tY8F8xd61T1Udkf0jj1WXPHVEe8c76AP+RS3ES+01YgAAAABJRU5ErkJggg==", 28, 24],
  "mochi_hp": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAABsBAMAAABQlqcBAAAAHlBMVEW4RGz/0N75qKj//fYAAAA/K1fz4tZaJSjwUH71jbDaCskHAAAACnRSTlP/////AP//////ewpojgAAAZ5JREFUeF7tWMFtwzAMlAsv4BW6QlbQCp0lGa4reIWs4BUCmrZ0VEjUAB8MiB4QIFJigXc+UaSmWiws8MNm/uvL/OUi4heYtUiZParzu89oSsRTcEegaEAKEH/mzeDxoqjgjiB+gTcNlsYf3zrpwTqMXoin4I5gkvmAFCC+muvZH6MK7gjiFxAaSAVusBfW/bumQjwFdwRKPtgO9mM+KGUVZwXDHUH8AuADdgEpgOwRdVdB7od4Cu4I3nxgK0AZsZbncJi6I4hfoPmA3++36YF+Sj6FE+IpuCMYfGDtgg7SCeGO4H+BT0iq0494q+Nu15DOBzPWxHb/1HErG+yYmsHKcyn3RpArob+BT2TezlWYQo6S5US1d+a+gDsHghxJJPCBoQGxZxXowyMdOTWgnpFvUboKhD6ffy/gHRo6AOc7cvjg0QjJWsEGPpFDA8n8zIQ9I3JOPHMjAZ9IoMHRM2G3yIeizIF97rxZWY5qIo8GZa//ruNU4BPK/QRvIZ5Cqw/W3eVXvEDnQ6+q4ym4I4AaiXjhPaoF2VW4I4hf4AUPg1Ej+BKupQAAAABJRU5ErkJggg==", 32, 27],
  "mochi_idle": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABgBAMAAAA3GOvjAAAAD1BMVEUAAADz4tZaJSj5qKj//fZKsr94AAAABXRSTlMA/////xzQJlIAAAEJSURBVHhe7ZdhDsMgCIXd0gvsCt7/KruCV+gVFqRWUFYNyUhYfb82MgJfn6MYwv/rISNGEk7iT55idEL2iVvbFdJRRlRLat+qumLjYxToCiOnVFe0T2SM3wnRSUpp36q6ImG8Jmwp1RXtE0/GMSGntG9VXfFgnCOklOqKK/FC6oeTfZx18Z07eOXZo664En/ho/hUE3sV8m9FjuzY5k9q0R5iSM4Ye8EmlzIJfOr3OpAvH6n2PFNwDlXKQOI+zyoV8qGohzSOcuTj7VotE5ROUinmzEd2f4T/YDml9cT2MWeMx54Ds2ZWa88Zyn4CnPcOfD+MBPMVz659q+qK7I48Vl3y1BXtE++gDxoBKYAWjILTAAAAAElFTkSuQmCC", 28, 24],
  "nx": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAYAgMAAADv1rfdAAAACVBMVEUAAAArJCD/1FqqCbbTAAAAA3RSTlMA//9EUNYhAAAAN0lEQVR4XmMMZYACJhgDK4uFAapwNX51TKtXg81ZTUgdA1jh6tUE7AWB0FUgu/HbC1EIIvCrAwBpnQiEq5AI1gAAAABJRU5ErkJggg==", 9, 6],
  "paper": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAmAAAAFACAYAAAAbL8B7AAAHqklEQVR4Xu3dsWokdRzAcVe2sQuCVwiBBJIqKax8C18gT6Fvom9wjXmA0/bgWq8T4jUJREzhccqZ7srYunsw6zLZb3Z2P586mf/MMFm+/PNjZ/bJjnv46Ze/Rl3izbvhXz95Nurwjr/Civs/++6bL1YdAthOP/7xz6jP59fvPwxe2Neffzbqwh1/2Kr788NXX/p8HvDpqKcTAIC1CTAAgJgAAwCIzeP1tp+Zr2FTvz/AZK2aOTLzNe2ZuH1jBwwAICbAAABiAgwAIGYGbOozTc4f2FFmvoZN/f7sOztgAAAxAQYAEBNgAACx/ZsBMzM1bOr3B5isqc80OX/WYQcMACAmwAAAYgIMACA2Pzs5eojXbN28+3twwZNn485n6jNTEz//nX9+YYe9fv9h8PPZux2n/W7Hff98/u3m99nQn68dMACAmAADAIgJMACA2EffA3Z1fRufwoZ9//PiAma+hm/4xO7Pzj2vsEe+/fXPhas18zXtma/l70Hbt8/n89Pjtf567YABAMQEGABATIABAMR2/12QE5tp+ojzj/8kgIqZr92a+WLR2zevBr9n1Q4YAEBMgAEAxAQYAEBs92fA1jXxdyM6f2BXLX/P1DIzZdOeKds3dsAAAGICDAAgJsAAAGKzs5Ojhe+p2Ld3NwEAjLX8LsiXL54PHtIOGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABATIABAMQEGABAbL7p9S7v7heWuDg8eNQlHX+Y++P+jOH58fyM4fnx/Iyx6efnqdkBAwCICTAAgJgAAwCICTAAgJgAAwCICTAAgJgAAwCICTAAgJgAAwCICTAAgJgAAwCIzc5Ojh7+u+bV9W18CgAA03Z+erxwAS9fPB+8IDtgAAAxAQYAEBNgAACx+abXu7y73/QSAABruTg8WOvnH5sdMACAmAADAIgJMACA2MZnwJY99f9cAYD9s20z6XbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABi+bsgH9v56fFjHxIAeGJX17dPfAabZQcMACAmwAAAYgIMACA2+RmwZbv+P2MA2EX7NtNtBwwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAICbAAABiAgwAIDaP19u489Pjja8BADCGHTAAgJgAAwCICTAAgNjkZ8Curm/jWwYAMI4dMACAmAADAIgJMACAmAADAIgJMACAmAADAIgJMACAmAADAIgJMACAmAADAIgJMACAWP4uyMu7+/gSAQC2ix0wAICYAAMAiAkwAIDYxmfALg4P4ksCANhudsAAAGICDAAgJsAAAGICDAAgJsAAAGICDAAgJsAAAGICDAAgJsAAAGICDAAgJsAAAGICDAAgJsAAAGICDAAgJsAAAGICDAAgJsAAAGICDAAgJsAAAGLz5fXOT4/jUwAA2C92wAAAYgIMACAmwAAAYrNV67198+ph1c8AAPD/2QEDAIgJMACAmAADAIgJMACAmAADAIgJMACAmAADAIj9CzF3UlDlVT0FAAAAAElFTkSuQmCC", 152, 80],
  "pf1": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADgAAAA4AgMAAADV6NONAAAADFBMVEUAAAArJCDv38T///+S6mBEAAAABHRSTlMA////sy1AiAAAAFZJREFUeF7V00EKACAIBMCtP/bJfKSxEtYp2DrlIRKcKLQCAI0LDECNXcY5DeoRPEG1kwYWbVJizW7UvUn2+2K7f4Ld96h3tUc5VqTanddMkmq2PPyFAVFZQngesFRwAAAAAElFTkSuQmCC", 14, 14],
  "pf2": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAkAgMAAACcbnALAAAADFBMVEUrJCAAAADv38T///8wdKl5AAAABHRSTlP/AP//07BylAAAAEVJREFUeF61kDEOACAIxHrGL+IneaRGXByMuMgCyTWEIsMBjDJb1GmqeJ+Z7M6JwEB37lfqb5v9bLldZQqNlvhWFpj9bwCx9wei0gbMyQAAAABJRU5ErkJggg==", 9, 9],
  "pf3": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYAgMAAACdGdVrAAAADFBMVEUAAADv38QrJCD////Or1OZAAAABHRSTlMA////sy1AiAAAACdJREFUeF5jZFjFwMAQxsQABqgUw6r/////X4VVjiLBMOzaGfG4BQCy+wfTd6UPlgAAAABJRU5ErkJggg==", 6, 6],
  "pl_m": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAABcBAMAAADKVqcMAAAAGFBMVEX/j7P///9/4MZf0LMrJCAAAAA6qIvV+vD+MZxkAAAACHRSTlP//////wD//00ZZjkAAAE5SURBVHhe7ZrRDcIgFEVvTRdgha7QFbpCp3SFrtAVugIrGArVx4e5qI8Pk3v+TCwEjpfXPBxWWGL16TtC9djtu0Ha+f8JxtrA3L72t+yVhf/fou4rMA4iZtwdHKyVhe4r0AQUbRFluOqBVwoSNglyQCkOIg761c+YSlWQA4q2iNJ9i86a7J8C4ChJ6L4CTUDRFlHGnIKpQz3ISZADypgNbFhcLVwjTnLAGRYAGwIiFpdORSI8R4QccE4HyYKfgctCHllnEWVYy6/fo1tnyZ071YMGxrRP0d1AqvTh9KAcUErPLnnw5epgywHldOBvII+qetDEs3cdMGFveoQzm/dc5YBizqIDs4uFbEBnUTMmB54V4XWfqRxQqrvMlITfqbvgckAxDlJl9rlFsLf6ckCpcuDzfqT/VXzIA2gRNatOj+m9AAAAAElFTkSuQmCC", 48, 23],
  "pl_p": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAABcBAMAAADKVqcMAAAAGFBMVEX/2E3////1jbDue6IrJCAAAADZaI7/0N4pEnpNAAAACHRSTlP//////wD//00ZZjkAAAE5SURBVHhe7ZrRDcIgFEVvTRdgha7QFbpCp3SFrtAVugIrGArVx4e5qI8Pk3v+TCwEjpfXPBxWWGL16TtC9djtu0Ha+f8JxtrA3L72t+yVhf/fou4rMA4iZtwdHKyVhe4r0AQUbRFluOqBVwoSNglyQCkOIg761c+YSlWQA4q2iNJ9i86a7J8C4ChJ6L4CTUDRFlHGnIKpQz3ISZADypgNbFhcLVwjTnLAGRYAGwIiFpdORSI8R4QccE4HyYKfgctCHllnEWVYy6/fo1tnyZ071YMGxrRP0d1AqvTh9KAcUErPLnnw5epgywHldOBvII+qetDEs3cdMGFveoQzm/dc5YBizqIDs4uFbEBnUTMmB54V4XWfqRxQqrvMlITfqbvgckAxDlJl9rlFsLf6ckCpcuDzfqT/VXzIA2gRNatOj+m9AAAAAElFTkSuQmCC", 48, 23],
  "pl_s": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAABcBAMAAADKVqcMAAAAGFBMVEX/j7P///9v0OZVvNYrJCAAAAAvn73G9Puuz6M1AAAACHRSTlP//////wD//00ZZjkAAAE5SURBVHhe7ZrRDcIgFEVvTRdgha7QFbpCp3SFrtAVugIrGArVx4e5qI8Pk3v+TCwEjpfXPBxWWGL16TtC9djtu0Ha+f8JxtrA3L72t+yVhf/fou4rMA4iZtwdHKyVhe4r0AQUbRFluOqBVwoSNglyQCkOIg761c+YSlWQA4q2iNJ9i86a7J8C4ChJ6L4CTUDRFlHGnIKpQz3ISZADypgNbFhcLVwjTnLAGRYAGwIiFpdORSI8R4QccE4HyYKfgctCHllnEWVYy6/fo1tnyZ071YMGxrRP0d1AqvTh9KAcUErPLnnw5epgywHldOBvII+qetDEs3cdMGFveoQzm/dc5YBizqIDs4uFbEBnUTMmB54V4XWfqRxQqrvMlITfqbvgckAxDlJl9rlFsLf6ckCpcuDzfqT/VXzIA2gRNatOj+m9AAAAAElFTkSuQmCC", 48, 23],
  "pl_y": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAABcBAMAAADKVqcMAAAAGFBMVEX/1Fr7xjwrJCAAAADjmh//86b/j7P///8TX+pzAAAACHRSTlP///8A/////znllVgAAAE4SURBVHhe7ZrbrcIwEEQnV2nALbiFtEALVEkLaYEW0oJbuPIjwfs1Jlp/IM35Aok4yh7Gi9YsG3qSeXePYC77u7fIOL9/g9UasEbu8TYWfr9E05+gc5Cw4XWv7IansTD9CXQDikpEWc7dxysFmT4JckBpDhIO+tHviK0ryAFFJaJML1Hpyf4pAI6WhOlPoBtQVCLKWlMQJ/SDmgQ5oKzVwAO7q4VzxSgHnCUCeCAgYXeZVGTCtSLkgFMcZAt+Bk4Le3mlvYiybO3b7zGt66mTO/WDAdZcp+RuIHf6UDwoB5Q2s8sefDkn2HJAKQ78DdRV1Q+GuGbXARHvoUs4W/c7VzmgdHNTOFmoBrQXDdPlwLMjfM4zlQOKOcs8XM4y7RRcDijXXpTxSkJ/qi8HFJMDn99H+l/Fl/wDUn0zUP8suPUAAAAASUVORK5CYII=", 48, 23],
  "pm_no": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoAQMAAADXKAhsAAAABlBMVEX26tjSvJzY7NJGAAAAAnRSTlP//8i138cAAAAdSURBVHheY/zAwMDAxIBCYAUfGBg+DBJ1jFjcDAC2kQmHSv32PwAAAABJRU5ErkJggg==", 7, 10],
  "pm_now": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoAgMAAACQiHK8AAAACVBMVEUrJCD/2E3goCA58vO7AAAAA3RSTlP////6yOLMAAAANklEQVR4XmNgwA8YGUJBClYzQZWh0ywMIAWrMcRxqSdVnAVkOAMDTn2E7GcBOR6PfiYC5hMCAI4GBUn3tDAZAAAAAElFTkSuQmCC", 7, 10],
  "pm_ok": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoAgMAAACQiHK8AAAACVBMVEUrJCBv0OY3qcae4++MAAAAA3RSTlP////6yOLMAAAAN0lEQVR42qXNMQoAIBADwVHui77yPmmhleBZuE0IgQ01zYDsu58ZDNJt/80gH3v5H5ag+Cn9LyaOBgVJVRU6wgAAAABJRU5ErkJggg==", 7, 10],
  "po_p": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALAAAACwBAMAAABdmfltAAAAD1BMVEUAAAArJCD1jbD/0N7ZaI7lWWWIAAAABXRSTlMA/////xzQJlIAAAErSURBVHhe7ZvRDcMgDAWh6gKskBWy/whZISt0hYqkUJymlRFxJUt3f5VS5Dw9Lj8QgyDJn108xNO3rv924G/h2L5dClPHyx5ZRcr+ojCbuMk4Jyy72EcSKZtN7G/hmvGe8FjGbcr+ojCb+L53tSQ8knFmql02m9jfwluP0/atG2vxcR1/UZhNHK9LWKZsNrG/heNVHS6U9fxFwcQVoiCKT2gFraAVP2CDsEHYIGwQDbgCV+AKXKEBV+AKXIErNOAKXIErcIUGXIErcAWu0IArcAWuwBUacAWuwBW4QgOuwBW4AldowBUVzsbaa5Mz3n/K+Jpz3vIkM66ovO6D5Hsgc1g1ov1KvlOy1BslZNz6uJAGU24TDmR8mnE2xjzQ5HeHM/T4rMcZ7vIa8ASVUzFHhbf7MQAAAABJRU5ErkJggg==", 44, 44],
  "po_s": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALAAAACwBAMAAABdmfltAAAAD1BMVEUAAAArJCBv0ObG9Psvn73heA4RAAAABXRSTlMA/////xzQJlIAAAErSURBVHhe7ZvRDcMgDAWh6gKskBWy/whZISt0hYqkUJymlRFxJUt3f5VS5Dw9Lj8QgyDJn108xNO3rv924G/h2L5dClPHyx5ZRcr+ojCbuMk4Jyy72EcSKZtN7G/hmvGe8FjGbcr+ojCb+L53tSQ8knFmql02m9jfwluP0/atG2vxcR1/UZhNHK9LWKZsNrG/heNVHS6U9fxFwcQVoiCKT2gFraAVP2CDsEHYIGwQDbgCV+AKXKEBV+AKXIErNOAKXIErcIUGXIErcAWu0IArcAWuwBUacAWuwBW4QgOuwBW4AldowBUVzsbaa5Mz3n/K+Jpz3vIkM66ovO6D5Hsgc1g1ov1KvlOy1BslZNz6uJAGU24TDmR8mnE2xjzQ5HeHM/T4rMcZ7vIa8ASVUzFHhbf7MQAAAABJRU5ErkJggg==", 44, 44],
  "pola": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAACwBAMAAAC4BzwBAAAAKlBMVEX///8tJSj/T5fo1sD/fbGjKGr/L23/4O4AAAD/rM2KdGD/n7zq3/AAAADTHWjAAAAADnRSTlP//////////wD/////AKEEdwQAAAKzSURBVHhe7ZvtbcJADIZNxQJZgRXaEcIIdIR2hM7ACGUFRiArsAIrsELl+L5zl8YR8Q/Lj1QaQsLJ73v2fTTddbAtPwDwtm0ThJ5G9gDPDRUjx/XIJRLJrtvYk4N5wmVPN2xRwWL+ifQuPY04T6iCYZ9+BY/CZT1yiUQSPFnmCKp9cK9t6IqISCR6GgmelDnyqGTNA74A4OJe57LqkI1SeuQSiSTJEyQ60VYcfZlj6qZIJHoaKTyZ6/tLmX6HHrlEIik8mefg6hbWL457IpHoaSQb47HqzP/0oysX6CvX4Z3x/ruN8WtJxvipG+9wdyp3QW10peYI5k3qqM27VuPW8R28T76igwH6cf4Uj5Zzd3faOp5NczzBlX0/ugLBm7XoKfUikVQ8oX2WwRlAv8mb+n5lui9T388UiURPIxNPsE7VoLNUyyLox9W9xV15XL9PfdEjl0gkiScnuGaO/I5af2ceYL70cHXXRj+QM0Dwpbd513qCJ6kjNTc8mC90rc+PFO9LnmsivUtPI8m8q1W1puDYUnPEg1XsYvOutYQ8We4IMucIVjF0JaKnC1skLPTIFfKE1iFP6Nysl8B8OCXSDHCD8z9ZQuN9OkPWI5dIJMGTwSmNM1lfmU7Oj/j+CR+JR+hWWcVq50Qi0dNIYx3vlfV5EpXGORdBR/F965w9t8Kk4UnZ+2tjOp3LP6mdM0+YVD1JRxDq/SU3ADiGk5greb7c4NPmXWspPMm1juO85waX8TD6QblSunK0MX49hSe51pQhaXU6VnLGV7D2mkXP8CsSSfCkrmhbZw4ikVgjLEwuFsneyjKGFc+xmicsnCf1v0W9CvOEhcnFwuRiYXKxMLlYmFwsTC4WJhcLk4uFycXC5GJhcrEwuVjst/mf3xzzhMUen/p5ze5vG/OEhcnFQkSuP1C/lIt3gjgsAAAAAElFTkSuQmCC", 50, 44],
  "reel": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAkAgMAAACcbnALAAAADFBMVEX///8rJCAAAAC4n4Sd6DVHAAAABHRSTlP//wD//gy7CwAAAElJREFUeF6FkMEJwDAMA68mK6pDxkOm2DS/EAkEfggf0jMhQRBsna5BVg50zwVM2vdcEVv+35+13C7iuCEtYMlzXyi7XbqI3e8DDwYLRdRJcPsAAAAASUVORK5CYII=", 9, 9],
  "sc1": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAAsAgMAAADTFZSgAAAADFBMVEX3/P8AAADL6PsAAABVjuF9AAAABHRSTlP/AP8A/rKdGQAAAHNJREFUeF61k1EOwCAIQ+eyK+Ih6SUXRJRt0Z+l/REl4UGDRY6dzm32Z/pKxeFx7obKTsU7up0RU9mlTwkJ3JBl+OwPdphPZVvxBdpEZ68E0NnvX6azF1Dntl2T6rQErdrelM9+mo50p7PD9bRz4g1wPb8BmDoTqa5CQK8AAAAASUVORK5CYII=", 30, 11],
  "sc2": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKgAAAA4AgMAAAAUQ1tkAAAADFBMVEX1+/8AAADL6PsAAACQjmphAAAABHRSTlP/AP8A/rKdGQAAAKlJREFUeF7N1t0OgCAIBlBtvaI9JLxk8xc0nHnh4LtqyezMIcsHNwQ/b0qusXKeM6W+k2H9fKiPbPkMYGPXztqoLITd2PV8qURlL88DFmEAkcqw6tbcAxMmJVapWxNgSXWIRqxraoqNc/0TNGGVZj/A6Ad96+0cwlNhUfhkZsG2JQM9EOdAqCI6TKTTTlqw0ANpZrUuiLes/x9gS+p3K8/XIhIHQhvA6tYXIJ8darne4U8AAAAASUVORK5CYII=", 42, 14],
  "sc3": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAgAgMAAAD4XRf/AAAADFBMVEX2+/8AAADL6PsAAADnELiRAAAABHRSTlP/AP8A/rKdGQAAAEtJREFUeF5jDGXABExYxEgQZIFrXw1iQWyg0Eyw9tWrV0OMhJIUmskQiun5UArNxKZ9NQ3MXEWhmSwMDKswYplyM6EgDESDzafU7wDX5AmZClfO9gAAAABJRU5ErkJggg==", 20, 8],
  "sign": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAABoBAMAAAA9TmCPAAAAGFBMVEXv5tbj07z///8AAABcxd8rJCAeGBXG9PtbqBt/AAAACHRSTlP///8A/////znllVgAAADkSURBVHhe7ZnBCYNQEETHsA3YQlqwFqtMLbZgC2khhAQkX0HIZ2eEnXf08Id56552mPDLghlr862XozdvvY/+S73goZ3xHQ+033o5erOealnj3Yy9x1lcZ8be4yyuM2PvcRa6Gc9ZlU6QNa4XHMByNo4EpoKq6/1cbkwjPklPACMhdMvxjGlYNQ2Z6u8eM3b4zZYja+xgGlZNw6ppWDUNq6Zh1TSsmoZV07BqGlZNw6ppyFQHoLg8rbrGMtWyYNHdadQ1lql2MA2rpmHVNKyahkx1cO7Ge2SN6wUH66rYUk+1rPELDTMXgjH7wJYAAAAASUVORK5CYII=", 60, 26],
  "sl_on": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQAgMAAACaKAorAAAADFBMVEX/++ArJCD/2E0AAAAY6v1QAAAABHRSTlP///8AQCqp9AAAAJxJREFUeF7tmDEOwCAMA53+ER4Jj6QyU4cmzYAElZyBgUSOdVtsAwAqn9dq/L3c9qPWDRk91eIu7TS1bl1aKbCEQoRppc9KKdmgpe6KFZJKKa0bskFLgSeaWrcupWRc6lsC2E8paUgIhEAIhEAIhEAIhEAIhEAIhEAIfoCgdZ66fl6w4zY/MsMI4yfMAGpDFNCCDGNHJjZzusOywxttAyNlXLgyKAAAAABJRU5ErkJggg==", 36, 36],
  "sl_p": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQBAMAAAAVaP+LAAAAD1BMVEX/8vXZaI4AAAD/wtQAAADRdwOGAAAABXRSTlP//wD/AEUuOr4AAADfSURBVHhe7dqxDcMgFEVRiFiAFbxC9h8hK2QFVoi+HGNXuQR+gfC7lQsbwRFyA3ELR6U+tZfrq4/2j34330DpFDq12ntXpfmW5jajr1EJW3i109SeVcltRvMNFG339ApZh9J8S3ObUdxC6foTXcsh+83IbWluA8U8LGQtbeSGrYE4GXEy4mTEyYiTEScjTkacjDgZcTLiZMTJiJMRJyNORpyMOBlxMuJkxMmIkxEnI05G3MJGyW7H9Nyqubb4WXayc+gxJRMKS+8j2w8jSrvQ+kb9SofQHYx2pf+7xV2/D7h9EkzaWpUuAAAAAElFTkSuQmCC", 36, 36],
  "sl_s": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQBAMAAAAVaP+LAAAAD1BMVEXv+/8vn70AAAC16fQAAAAxcJ2uAAAABXRSTlP//wD/AEUuOr4AAADfSURBVHhe7dqxDcMgFEVRiFiAFbxC9h8hK2QFVoi+HGNXuQR+gfC7lQsbwRFyA3ELR6U+tZfrq4/2j34330DpFDq12ntXpfmW5jajr1EJW3i109SeVcltRvMNFG339ApZh9J8S3ObUdxC6foTXcsh+83IbWluA8U8LGQtbeSGrYE4GXEy4mTEyYiTEScjTkacjDgZcTLiZMTJiJMRJyNORpyMOBlxMuJkxMmIkxEnI05G3MJGyW7H9Nyqubb4WXayc+gxJRMKS+8j2w8jSrvQ+kb9SofQHYx2pf+7xV2/D7h9EkzaWpUuAAAAAElFTkSuQmCC", 36, 36],
  "st_conf_mashiro": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAGFBMVEX/2eDyaYr/l7DuT3T///8AAABKICjo1sAZTGjtAAAACHRSTlP//////wD//00ZZjkAAAEmSURBVHja5ZjLEYMwDESXjCtRC26BFtwCRdECLbgFWlALtJADNv4mMLmt4wvIyIc3+rDy5PDbeoHmoGm3pOOmAzEKgL3jZhtOVkbp8iFw24KSkzERSjdT94KSkTESSqf64l5OScQ4uYpQPzjGL5GSjfGesKVkrUf96qqFBxdj3U3riqztsyo5e45mzxSx3F6xMPYcU+ejXnGTYAOAH0YDKI5Qd6V+O/dlAA2Q8jIxSqYCdCC9KvA4ADgAGxDexmFMGnwPfCPOVgJgLvhc99/JnKsauLaLULs6nYjxHw6aVq+1Pah3E8Bcj3rl6Aap5mJ+Ro+5YHVF9PwAjIoF643zwjl3VPMjbqYryvmxuge4X4T3ACZGyD6itNSzlcI+cFfyvqqjaoA3MwhasyoXJU8AAAAASUVORK5CYII=", 28, 28],
  "st_conf_mashiro_0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAACVBMVEUAAAD61uDmpLhFHvY/AAAAA3RSTlMA//9EUNYhAAAAqElEQVR42u2VSw6EMAxDTTVXdA9ZX3IW/dEKsUC4i4osSJQKPdkNBPhipzh6mUqOrRPu3nx+eHSiSsVGNTOTTk1GKzNcIKG0gDkiG9SrEwA5ZjMzCaBEoOYs1K1TgEDm7NX5G+/x/Su7ZxJQfixjUgChXGznbejOcirsOllN5cld+z9h3WHVKQ7ju2aGiq/U0u8TEMfJte7Pea+UDerd2WlqR6fOL/aKP/IvK1TXdixbAAAAAElFTkSuQmCC", 28, 28],
  "st_conf_user": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAJFBMVEXyaYpfj7U/X4buT3T/l7D/2eAAAAD///+PwuBKICjo1sDW7/rTf+IqAAAADHRSTlP///////8A///////bGYqPAAABHklEQVR42u2YXa3DMAxGz6YRGIVSCIVSGAUHQgdhgZBBuKUQCqNQCqWwh3pTs7/b3IerOaqlqg/JJ/Wojv3FG+FvsWUVrsJ/Fe6mV1sgSSYZWy4FkpZkjrGMEC60JEuMmx8lbBYKBgCcwfPYEDgs2N7TKaU9RhDOxF82e8RwXZ0oPbzl9ICY7h03SvAvKT1ivj/mf7O7V6Hp7AWkAg8wj46epFnrAYiMlTECHOiVrx4v99wj6vOrrxzpLVyFjEfiLE8dwlGrkFFG9XKNVpWgNHuldMjTymDUy5FxwEjEzwihm63azdWcYSRC1jNySouMQZ/PETiZZRzu377sbmWr5kjxHRmcrTvyDlIhpTM465goqXxm9ehs1qHlKvxC4RXxCT/xV0YpoQAAAABJRU5ErkJggg==", 28, 28],
  "st_conf_user_0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAACVBMVEUAAAD61uDmpLhFHvY/AAAAA3RSTlMA//9EUNYhAAAAgElEQVR42u2VwQqAIBBEn9Iv6kc6P9lBA83oEKxhOQcPDvKcZVdhaWk+OYB0YUTA3518bjogoW4/EM2YHkChQwq7nBsFqiakMGeikqwKac4s9RV5HcQElaIGxjHrhKbM/5nHkFYNbH+hDK2QI4qg0CKH9O3pOfrSrLzxly0tzagd+hAZjq3hzJQAAAAASUVORK5CYII=", 28, 28],
  "st_dating": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAHlBMVEVfj7XW7/oAAAD///9KICjo1sD/l7CPwuDyaYr/2eCeqy1jAAAACnRSTlP//wD/////////uYXFpAAAATNJREFUeNrlmMsRwyAMRNcZN6AWaMEtuAVacC+pxS2kBVqgBVrIwUD4iIkntyUc7EEeH95IWi0sBr+tB2h+XLXgVu3chIwbfLN33IyL+UIIAEah5GVMhBbAGZ86JXs/WgiADQLARsrZNEdTntkYz5hJIAyyOIfmWEgmJNecdaSq57ATufOozQ3w62rBmAjrmb/jFSlrz8PIqBOWlHU++RjHVTqqWlbNkepTUCOsuvrJYuh424iP1czFWNbpkfvN5/fRnLEuSibGRChN17X9+cQOiXn12Aj7URQq3cO6WL2cmhOaXPaLVHP+4cd1NDm0JdSM4aYHcLlemRhdnB3XxHeFN03T5FLVsh8N1+xYTOUBpNOXPmLYPED2q7hVrSZ7Ae6zVcnjh6dI3jNyez8+vjEnYnwDMdNQFF3DAWcAAAAASUVORK5CYII=", 28, 28],
  "st_dating_0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAACVBMVEUAAAD61uDmpLhFHvY/AAAAA3RSTlMA//9EUNYhAAAAj0lEQVR42u1WQQrAMAhzo180j9RP7tCNSS07DNKBzItFCzGptRX5raqpimoM7E+73ye3ANmd0zE/TvpIc0VBPkCyMIcuWqLtxzclU2Xz1Im+hbQ9Z4J1h3tB5Nni5dS4qDWHWlA2mAm4BZnnuBtbBIxh1HxXLJ8nGRM6GUsg9y0SUaz4m9iFZKGnSr5lte0Ax78WPSQLUBYAAAAASUVORK5CYII=", 28, 28],
  "st_married": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAIVBMVEX/01//s0f/8LX/l7DyaYr/2eDuT3T///8AAABKICjo1sBeVBDaAAAAC3RSTlP//////////wD//9nV2pIAAAFjSURBVHja5ZlRbcQwDIa/m47AUQiFUDgKhyEQchBaCMUwCqVQCqYwCntY4qRJqpOmaZq7PFVtKvXTb/u308tEu1x3R+jXG99cv//itSfcuk1+QGmXcUQIGx5J+opxxkzoukjd8OlZ1tQmYyFcVa8b8EiUtabW83Ftqsx7ogSnmoppRrgfbHXMRKW0zCg41ipSXYpNx8xDKU3F6mVinJGyI9zriFkda9+4s/KBw+8ULoQ287H2jRmIbHgCsGgNkso97MVqIZz1USTo9aIR683m4xdjIYy6Iewovdk+p+3gYuWPS6Vm6QDs9jlzRwiSKEMVr9bnjqN1O9FsFbs5Slh4nmi2kj/8qT/DKIO8AzdQ0RTjf3jx+qqCZhWnRl1rjKJTfvb9Ra+fByc7dvMxO35o3GLqqpHF2aruyfeEU9ONY3h+LB2dG/qJP0GfU7Jy5JLeeM2pKRmeIWM5Hwd9judk/wI+ARMDdEm001nQAAAAAElFTkSuQmCC", 28, 28],
  "st_married_0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAACVBMVEUAAAD61uDmpLhFHvY/AAAAA3RSTlMA//9EUNYhAAAAsklEQVR42u1WSQ7DQAijUb9oHok/2QOzkB5yqGSqVuEyo0GRhbEJZneo4rGvkYfvl+Pqy8+TGzOYJ1yNebxDGmPVLMJ8rhvKazC8mdtgUqzm1hyrnY7sqhwz2cXA9w7dhtFA0LDdIsbMboInt2gxg5NXFlC5VwbS8qlaQ9McQ76Mnjn0jeQSjuPXS7lMzh5WEf1dnUWsRcIN/kxQWtueUEdB0+zLGT/+Lt62D/XtYHfo4gX3zzEDWTDj8gAAAABJRU5ErkJggg==", 28, 28],
  "st_research1": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAJ1BMVEX//fsAAADo1sBKICheMDjuT3TW7/pfj7XyaYr/l7D/8LX/2eAAAABpORZOAAAADXRSTlP/AP////////////8AC/FT4wAAATFJREFUeNrtme0NgyAQhl+bLuAKrMAKrsAKrlBX6Aqu0BVYgRVuBVboD5AAQrWNaTzi/VH0SO7xLtyHXQ8ny7UmNlvf8KP8f+N9IaQNRZFRMmLs+l2Ea0pejAuh/KBmVpT8YhWQnqMs67ccGQFgqCjpU5h6DCMgCip0ElOPYnSUFOUTexpTr43fxqoAhaqgv74qQz/q5hm3CAkinEL886NOcqVO8oirdvjG6ggAmAEAD/9sgvSVngnetKzzYypT4F7YTQM1QC5jFKnCVwcEwZhxju6fsAnhCwoieLKFc1Vn3dar0b7Deu85QtVkDSAjD6qG+o6cWRV8yJtxKFQ2Kllzzh0GstgrUtQ3UzS94sVofd4zm8qG8exx7/QxnkHyY6z3wrTqoS1TP9alr/wRYMT4BgfsQdKbS3w0AAAAAElFTkSuQmCC", 28, 28],
  "st_research10": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAGFBMVEX//foAAABKICjo1sB/4MYulHjc+/IAAADW1HmfAAAACHRSTlP/AP//////AEy192kAAAFQSURBVHja3ZjBjcUgEEP9V9tAWpgWaCEtUCUt/BbSglughT0sIQNMLv/wJYdTgoKUJ4PHzGvDOmx4I6Lxgw/H9xf+RnzHMJNCTiHG1zYRHuFnaaFUZbwIbdmpM6Um40loAPZOyM45UioyXoT7oiEDSj3GkbACKACA3N5WSlVfPQlLnykAMips8VY1Ru+mnvDkzKjt+ehKauroT6KB3V3ZnYgPyQBlqhwGoDh6QcZwISnzqx/oeA+3PYSRADIKbDqR+TE6zi4zqnqI1w4i9epRkafqkcNsrrxXDRV5yDmRiso5x0AYqkvl/4TPyjnea7Z2XzZHq59zCCBNOzM1Xd/COSe6+++ht3olFXU0xxVmn0lJ3frI1qO6surlt3xIzvE3f/YuHYOOpKqO7Pr5Pg7Dc6nIyDCZ8zavq/VzLmdNroOcbmYp27Oac/nqOaOaQox/lD13V1XOTmkAAAAASUVORK5CYII=", 28, 28],
  "st_research10_0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAACVBMVEUAAADO6PCWxNTh9cx4AAAAA3RSTlMA//9EUNYhAAAAr0lEQVR42u2VwQ7DMAhD3Wq/aD4SfrKHJpRu1TRNMoeqHCLUKHqFGAd4QhVLyR0ArHxYv538f3MpxAAAFqqa6TEzmpi5fiAR3sMsyAIV19m/6UM+IFkK1f8QASB6mxC3uLJfesvR4B5POM1KusL9emu8KFPuQweUah965aRwvivRoyEPpGTj6K66zmkKbNKQv1vQuFGxqMkskuyZFZoR4L7k4IiYu4Q815JqmU9IYgO6cCxOVZGEoAAAAABJRU5ErkJggg==", 28, 28],
  "st_research1_0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAACVBMVEUAAADO6PCWxNTh9cx4AAAAA3RSTlMA//9EUNYhAAAAlUlEQVR42u2WywqEMAxFj+Iv3nxk8pMudLR1YBZCIji9i1ISymlpXjCUpQkA72z22cy/Tt53TgAenU2Wy1x2TGMKKGE2IJHNHM53OZfvyKlixgPvFECoPD+14SR8L3/JzLMixFaArTDAollL4lbHZ4ZbTdzGJWXq+grFfUX/UvsUzayQeSETl5at9Hmok59jWBJzKE8r6NMZxijktpkAAAAASUVORK5CYII=", 28, 28],
  "st_research20": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAG1BMVEX//vwAAABKICjo1sD/01//s0f/8LXuT3QAAABhRTrQAAAACXRSTlP/AP///////wB1BH70AAABaElEQVR42t2YwZHDIAxFn3fSAC3QAi24BbewRW0LbiEt0IJaoIUcEBiE97KHnZE5hAyTHN588b/EFphXBECW3a4v/rj+/48vS5gBSMtuaR0xbuGG8G6NtP4Zo1LY/aIV17VKp4rsvHuFMtBmEuKecefNrnyXio26UnpnrGSJTCQMhD98K6XX+9gcJy4/EqMjvnTcwkK4A1CGTzHu4/s+VsLC2U8OClG1FNe+OibjSAgnh6qJ13x8rSqepo872buSyWOfs/hqUZqRM0xK+me8d1YexCiah/JgxpYWcarYQngMY6U6uq+KpgfkRVm/vlpVO6Z85Hb68NbnXD1O7IkRhirNxN7r+M7HqLNGrdiipFn1vXpVj7Vqp/9kbl+a0jE7npGritcEKZPvgBglfdaq9H6NqZdrfisPyQ4ZvrV8zH2y8s/YCKW7qAzV+oR8lGXu//3Ucz7Wu5jNi6o99fqeM7vLvefg9Z38A2Zwh+AJNr29AAAAAElFTkSuQmCC", 28, 28],
  "st_research20_0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAACVBMVEUAAADO6PCWxNTh9cx4AAAAA3RSTlMA//9EUNYhAAAAtElEQVR42u2VwQrDMAxD1bJflD9S+skdEpysGzvNPowaEgwpPORIKXBXfWlbs85v3//kUJA1kWpiWoZlAJDVw4TnggyrjvlYLbMLmVHHPPI2newAFKhnLuSANnmo7fBYMgmYgJfQhqykb4t1fvRtH/NVY9Nlkxex/5cVvf1iGmbrNVS6ZbYjnh7uXQEt963Jq3srmdNAzpS69I0/t5xMINmTT0YQ4NiCtcxhIeW+tbXMu0rqCTW7OlCR2rjaAAAAAElFTkSuQmCC", 28, 28],
  "st_research5": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAGFBMVEX//foAAABKICjo1sCPwuBfj7XW7/oAAACUZuxhAAAACHRSTlP/AP//////AEy192kAAAFNSURBVHja3ZjBccUgDET3Z9KAW1ALtPBboEpaSAtuYVughRw+yALEJYfMCC42jH14syAt+7qwDhlmhDe+8Mfx/z9+e3z3sJJczkCMr2sivN3P0kIZlfEhlGWnzpQxGTuhAHgrIZVzpIzI+BC+Fw3pUMZjHAkrgAIAyG22Ukatq52w6EoBkFEhS22NxmirqSXsnBm1vd+qZEwd7UnslZXDnId4gOL4mzLQx2fEVrlTGDm8Wd96HcJIALntVsuXj9GRroeDVtTYvYNI2j2qKumpGN8DfJSsyIPP8VSM7HMEhKAaV/4hPMvniDmXV7svi6GN73MIIE07MzVdfwL7HO/uz0228ygZUceu4m5wUjJuf2TLqND2rK23PMTneEr20ylH+By2p5evntAfuUmNuXF30fKcp7ImTZATqOvJ5MoB+6NmVrMv55QGyKRmIMZfuF1vA5qozmQAAAAASUVORK5CYII=", 28, 28],
  "st_research5_0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAACVBMVEUAAADO6PCWxNTh9cx4AAAAA3RSTlMA//9EUNYhAAAArUlEQVR42u2WwQ7DMAhDnaq/aD4y/GQvC5Bt2mGSmTSVEy2qnkzAKXCHKkbJJwBYeXF8+vL74ihEBwAWqpo5fWU0MfN4QcJnD7MgC1Sss7M4qkwCXo9UxDy3J/9BE8h2pvfo3HrLzhnadyVc4Y925VE0vpEp96GEUu1DMUPOda94ow8xfaHPhywu7obznE9esG4W8VAX18tU21taNJUWuqU6afnzZbmtIuYdurgATfwns7TCHsMAAAAASUVORK5CYII=", 28, 28],
  "stamp_r": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4AQMAAAADqqSRAAAABlBMVEUAAADoUG4SJyncAAAAAnRSTlMA/1uRIrUAAADqSURBVHhenZVRDsMwCENJtX96/9vtBuQEnmxIJ+1nAlQtrZZXEHaoWYbXetV64t9z0QDy7t/+3/8VAAKIKe+J6neSv2oHezDgXdnNLGLEE0sNMOFJnRdEu/7LbDNz9sAHvKpfa031Z+LTAbTzi03zghbo6qf9b/E3rzbvdXJqafOxZR2qMPH/dT/qS8B2/sTvVCF2m6+6l3zU75/sWw6Ogf8Es/fOATLxD5jW5X/v86+yXtp/t/W37/jQBOv2/8w9ie+T+SEs+dn8euYnW9itn/tvC6eOtFKXz8KhmJyfCn6BRufvxJlg3fo/j7dXaY+IfegAAAAASUVORK5CYII=", 30, 30],
  "td_w": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAcAgMAAAB0R/XLAAAACVBMVEUAAAD///8rJCCNWOseAAAAA3RSTlMA//9EUNYhAAAAP0lEQVR4XmNctZqBgYEhNIyBCUSDAVZWWCg+WSS9MIUEzGMAK1y9irA6qIn4zWMEu2DVaoZQYtQxrMLhS7g/AHv9CItTfoo/AAAAAElFTkSuQmCC", 9, 7],
  "tdl_p": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAcAgMAAAB0R/XLAAAACVBMVEUAAADZUX8rJCB+45r5AAAAA3RSTlMA//9EUNYhAAAAPklEQVR4Xo2OQQ4AIAjDqvGL45H4STPjGeRASLa0DMgNoOl9p7oUXz1FSbHDWkVte6lrDY+Usv0eFsK0jncAPRwIjFqbk7EAAAAASUVORK5CYII=", 9, 7],
  "tel_w": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgAQMAAABJtOi3AAAABlBMVEUAAAD///+l2Z/dAAAAAnRSTlMA/1uRIrUAAAAsSURBVHjaY/jPwMDAxIBGfMAihoUQwCbBjyHGwPD/w38MMf7/mGIM/B/QxAA/nwhBmaWCdQAAAABJRU5ErkJggg==", 8, 8],
  "tick": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAAC4AgMAAADIwws4AAAADFBMVEUAAAAeGBX/88ArJCCo0DCqAAAABHRSTlMA////sy1AiAAAAOxJREFUeF7tmkEKxSAQQ2PpFe0hfw9p6eKvzRMUoXlrhxknatC2NDEONlwLAk7pBlXVBSXhLpWqnz+JevEMuCQcUKRqT6JeN8+ASxoJ8GV4h45kYHw1Q7OFuNuWOpRG1tKe59KBpqBN93QlOy7+4IHPpfiDA27rVwPiD11WLA3bpV/iDx5YuNwfHHBbRwLAhsj9wWREh/hDl5G2MnJ/cJivQ/zBYb4OB3qrjD+YjAgXf+gy0lZG/MFhvg7xB4f5OsQfHJboEH/oskIHcJ3O+5ILFi7+4IDbigOKJP+XjbLld9FT0uW08w/u0vyAB4q9UAJKjkG0AAAAAElFTkSuQmCC", 48, 46],
  "tl_w": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAkAgMAAADnSrLHAAAACVBMVEUAAAD///8rJCCNWOseAAAAA3RSTlMA//9EUNYhAAAAOElEQVR4XmNgAINVTBCaAZ2GSofikmcEaWZYjaEPpp4RLItpLlx+FUgWjzwh/QTsJ+R+mAJc/gMAMpwKN8U5juQAAAAASUVORK5CYII=", 7, 9],
  "tone_p": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAWgAAABoAQMAAADmXPgiAAAABlBMVEUAAAD/t81VrgtQAAAAAnRSTlMA/1uRIrUAAACmSURBVHhe7ZdhCoAwCIWlC3j/W3oDYxHbYmvtRUaG349+ibyJz0dEGSEmElJhPXy0sJTqCSyrWzbxTF3xlkqw3jOUZ2C9LaunyMItlWC9sUXBeltW11wb01IJ1vsP8z7Fx343+LgnPu535YbdliLMJFLnqKbHJDDvWFZHXra8O+8OPu7JwJiWE8R6R17Gfj9F5OUIzJeRl9/zpY/9jry87TQQT/+XK2AwL4+VqUmxAAAAAElFTkSuQmCC", 90, 26],
  "ttl_l2": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAUAAAABoBAMAAAByNjR2AAAAElBMVEX/2E0AAADwtCz/8aj/j7j///+/lkpqAAAABnRSTlP/AP////9U2Yy+AAAA/UlEQVR4Xu2V0W3CUBTFbqpOwgqs0BU6ZWfJTgihlgIJP1Ykf9gDRCfOe84yUr7nZ75m5kO6748GUj5nzvQZB3Hb1Sem6A0u9A2P4beCq9+g/hM3kJJBit6gsoP3CvYv5ujPYAMpGaQIO/i/gnWQ0yWhZJCiN6jr4GMF6yBHfwYbSMkgRdbB5wrWQU6XhJJBit6gqoOvFayDHP0ZbCAlgxRRB7cqWAc5XRJKBil6g5oOblewDnL0Z7CBlAxSJB3cq2Ad5HRJKBmk6A0qOrhfwTrI0Z/BBlIySBF08F0F6yCnS0LJIEVvcDnRV4ScZ53rhnXnOXqDDaRkkJJBygX53xs85qqQswAAAABJRU5ErkJggg==", 80, 26],
  "up7": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAQAQMAAAA/AY2sAAAABlBMVEX///8AAABVwtN+AAAAAnRSTlP/AOW3MEoAAAAkSURBVHheY/j/4f8HJgYGBgYEwfCfgR9djOkjw0ckJWDF2AAA6h8H02syUQwAAAAASUVORK5CYII=", 7, 4],
  "v_bp": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwBAMAAAA0zul4AAAAD1BMVEX3f6grJCDZUX8AAAD/wtZqb6r3AAAABXRSTlP///8A/0WQHKwAAADbSURBVHhe7ZjLDYNADETtiAbcwrZAC5SdFmiBFmghsvkeQuT1wcmSeSckWHnHMxLScE8b0/50TdlfPRxfvyX/YLfcQ/Udaq8ZiVad+VcNTzSNk+l7OpwZiGg0leGJ+Qe5N4UefRuDqcy/aniiaZwdDp6RxjRKpYuKOhneav5BlmoXFfnCVfOXg4kfwHKwnBhIDpITA8lBcmIgOUhODCQHyYnBQuJqq84UmhG534qcdR11TqqLTfU5a/eoTdtt+1XW1lGd9KMuNtU9mo/FPPTo1AZv6cob+s39Q1ZfnNEbe57FWMEAAAAASUVORK5CYII=", 28, 28],
  "v_bs": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAADFBMVEUrJCD/3OcAAAD////7FmZ2AAAABHRSTlP//wD//gy7CwAAAJRJREFUeF7tl8EKgCAQRGejX9SP3D7SWK1IVjwI0yH2HToY7aNJYRIFgGyXjrq8ueUX6zf3aixuuJh1fez0yR3I3ggUiLKc21hp1sxzTiBlK4NveSMkZ4zlnc/INrJtxE6IEGInPNCOg+9fF7/qCVCkMiRBSdm2rlnbbEdNnOQURU7OaBy0rilq7+mtB7FTm/Prf4cTb/0sG7jC1lgAAAAASUVORK5CYII=", 28, 28],
  "v_bw": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABwAgMAAAC7jhzYAAAADFBMVEUrJCDm3PQAAAD///+tQxQPAAAABHRSTlP//wD//gy7CwAAAJRJREFUeF7tl8EKgCAQRGejX9SP3D7SWK1IVjwI0yH2HToY7aNJYRIFgGyXjrq8ueUX6zf3aixuuJh1fez0yR3I3ggUiLKc21hp1sxzTiBlK4NveSMkZ4zlnc/INrJtxE6IEGInPNCOg+9fF7/qCVCkMiRBSdm2rlnbbEdNnOQURU7OaBy0rilq7+mtB7FTm/Prf4cTb/0sG7jC1lgAAAAASUVORK5CYII=", 28, 28],
  "v_chip": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABUAgMAAABo7lgoAAAACVBMVEX///8rJCAAAACHSXpSAAAAA3RSTlP//wDXyg1BAAAATUlEQVR4XmNcxbCaARWEMjChiYAB8YIsDKvRzWQIJV47VpUMoZhuotRMCp00qh0NjAbIaIDAwWhiGGSJAaMApbicZ1yFUcxToUymvjsBnxIHpCaFeDwAAAAASUVORK5CYII=", 20, 21],
  "v_deck": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACoBAMAAACVsvhzAAAAFVBMVEUAAAAeGBW58+PV+vBFuZyN6NArJCASZ+tPAAAAB3RSTlMA////////pX+m+wAAASVJREFUeF7t27ENwjAQRuEzygJegRWYhRUyVFZglqzAClkBnUMcKhB+V1jy/yoaTr6PpDPJavP58e+W+o3L39/9Uf8D07HBbOuvbb50q4r9rxx+wrehC27AMFfF8BP2P7AY7oI3YLhWxf5XDj9hcsHNViTo+YRsS/wJw1cOH5hiBE/F8BP2P3Dy7clbfLZP6X9lnZAnQ54MeTLkyZAnQ54MeTLkyZAnQ54MeTLkyZAnQ54MeTLkyZAnQ54MeTLkyZAnQ54MeTLkyZAnQ54MeTLkhRtOZhnd3vwsj3lnaTJ72D1EMZdJ4b9y/wPLHU7f/VmeotY2u5YpY97hdLVDsb1DcMj7h/VOuz9F7e3PoNf/qxd+wo//VjzaCavg2Ib+Rrc39H98XmqMJinZ3fvMAAAAAElFTkSuQmCC", 40, 42],
  "v_frame": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACgBAMAAAB54XoeAAAAElBMVEX/0N7ZaI4AAAArJCD1jbD////FTk1IAAAABnRSTlP//wD///9AuE3DAAABQElEQVR4Xu3bwQ3CMAyFYRexQFboCqzQFZiyK3QFVugKXQGlbWjiS2SeD0a8/4YEkfsRyoEwjNKW1ONem3rCrfcCa/EXvGtBbdprVYrxL9l9wsYwyShzD031VIruE8ZfsDI8BCej4awU41+y+4RD+ewWQX1/65VkaRTdJ4y/4Gl4CdoNW8X4l+w+4W6YBbPdZhbMpf27PJ33RfcJ4y84jKCgVox/ye4TDg9oD5auveg+IRfEoyEeDfFoiEdDPBri0RCPhng0xKMhHg3xaIhHQzwa4tEQj4Z4NMSjIR4N8WiIR0M8GuLREC++IX+jx+NZEbzqzNJ3J27a0zbyAx8995vDef5wk1VGWeRhfleSvGSqznG6Txh/wc/5w+P0l12xFfzLfVgZFkVb9R7Mxd827hM2hoeiLZ5p14ZZ0Rb/WyFvZEpEw42oXlkAAAAASUVORK5CYII=", 40, 40],
  "v_hud": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACkAgMAAABtMM2oAAAADFBMVEX/+vQrJCAAAAAAAADDHhy2AAAABHRSTlP//wAA0w5UhgAAAJtJREFUeF7tmTEOwCAMA0PVL+aT9JNVGLpUwomESoe7OTJWSDxA62Z22Rw3s0PUPKwvPMOi8hgm1x9dUdQWo6KimKOgqC2OThcUk6QVx6wl8LQihVNoD+15wVAwFAzFgFVgFVgFVkFDUpAUJAVJoSEpSAqSgqTQkBSfJ0XqAdK33oxnTPrmN9KEySjZOOGt66+PH/wr6Mve/D9zA6DaEERQo5fqAAAAAElFTkSuQmCC", 40, 41],
  "v_ind": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgAgMAAACf9p+rAAAADFBMVEXjtUr///8AAAD/9MwMDn10AAAABHRSTlP//wD//gy7CwAAAGNJREFUeF7tVkEOwCAIK8u+CI+sj3SXZYehBw3x1B4xaZGUUCMQ+IPAlYov1h9uIDzRBTeopuIgvCc4uN7uXGMk0btX/qOwXVElaCQayQeZQWaQGTbW4MStNY4yQyvNDHYg+zz/UUTRsxhvwQAAAABJRU5ErkJggg==", 24, 24],
  "v_inp": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgAgMAAACf9p+rAAAADFBMVEXzqcH/6fAAAAD/8fXU8QB6AAAABHRSTlP//wD//gy7CwAAAGNJREFUeF7tVkEOwCAIK8u+CI+sj3SXZYehBw3x1B4xaZGUUCMQ+IPAlYov1h9uIDzRBTeopuIgvCc4uN7uXGMk0btX/qOwXVElaCQayQeZQWaQGTbW4MStNY4yQyvNDHYg+zz/UUTRsxhvwQAAAABJRU5ErkJggg==", 24, 24],
  "v_ins": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgAgMAAACf9p+rAAAADFBMVEXn+PyMz+IAAAAAAACHTCYxAAAABHRSTlP//wAA0w5UhgAAAGFJREFUeF5jXMXAsJoBHYQyMDBhCEIB6RIsDAyrMe1gCCXDKDyWY7Ni9Wpq2gEKFmwglPQgGdWBAUaDZDRI4GA0MYwmhtHEMFizQSjWijCUuvUgNktCqdpmYMFao1O37QMAApMKv48jZkwAAAAASUVORK5CYII=", 24, 24],
  "v_inw": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgAgMAAACf9p+rAAAACVBMVEX////j07wAAAB3cDTaAAAAA3RSTlP//wDXyg1BAAAAYUlEQVR4XmNcxcCwmgEdhDIwMGEIQgHpEiwMDKsx7WAIJcMoPJZjs2L1amraAQoWbCCU9CAZ1YEBRoNkNEjgYDQxjCaG0cQwWLNBKNaKMJS69SA2S0Kp2mZgwVqjU7ftAwACkwq/jyNmTAAAAABJRU5ErkJggg==", 24, 24],
  "v_iny": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgAgMAAACf9p+rAAAADFBMVEXswWP/++YAAAD/9tY6cadxAAAABHRSTlP//wD//gy7CwAAAGNJREFUeF7tVkEOwCAIK8u+CI+sj3SXZYehBw3x1B4xaZGUUCMQ+IPAlYov1h9uIDzRBTeopuIgvCc4uN7uXGMk0btX/qOwXVElaCQayQeZQWaQGTbW4MStNY4yQyvNDHYg+zz/UUTRsxhvwQAAAABJRU5ErkJggg==", 24, 24],
  "v_lcd": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABQBAMAAAB8P++eAAAAD1BMVEUnQE8cLDorJCAAAAAAAADP7oO0AAAABXRSTlP///8AAGiS8yEAAABsSURBVHhe7Za7DYBADEMNygKZhf1nYgVkChqkc4pAGr/ayj+StwPAiTUJYBeah35hsEJVI5AfpC43E5UK2UM5Yr8wuCM1x+Fd93ftiEs8Ho/nhY/CR+GjuPEr+BV+eIWg71LksMelx1YM+8cLguAH7nUR9YYAAAAASUVORK5CYII=", 20, 20],
  "v_say": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACoBAMAAACVsvhzAAAAG1BMVEX/99wrJCD/2E0AAAD////ozbQeGBX/j7MAAADCzx1oAAAACXRSTlP///8A/////wC3i9PeAAABc0lEQVR4Xu2bzW3DMAxGqaILaIWu4BW6QlfIUFmhK3QFr+AVskJBMfpBT5U+HhjoeycfQoJ8ppwAodMhnWu4nuFj+PDbTOB/iJ/wfTQ4+pzhHCzGb9m9wlS9XcsGlW7RvcL4CZ9zqAbPmdH7g0bbiY7fsnuFZQ4veUiWm9wlL3h8lEjNoBbdK4yfMB3N4ClHcTGHuq+RajF+y+4Vplys6fzZNM1jEyzPPO4Vxk/YHKrLFYNKbtH5BVp2vynDb5tVgzqB/TnqXiET4tAhDh3i0CEOHeLQIQ4d4tAhDh3i0CEOHeLQIQ4d4tAhDh3i0CEOHeLQIQ4d4tAhDh3i0CEOHeLEdzj8v2wbDyuMWzrxW3avsDmsm0fz1F0Rw73C+AmTzpBtfXnsLO3q8Eu+nXbnNFP8sXGvsOzOae+f8jN/jBsarVn23J2zHU6zuE41uOdZtn1szGI3uLPDanENO8X7fi/39yl0FtfoBveeQzvRa2z+js8vFwVLflaDyvkAAAAASUVORK5CYII=", 40, 42],
  "v_tag_gr": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAACVBMVEXv5tYrJCAAAAASWG5sAAAAA3RSTlP//wDXyg1BAAAAQ0lEQVR4XmNcxbCaAQFCGZiQeGBAWICFYTWyGQyhhLVgqGAIRbWXHDPIsHZUCyoYDY+hEh6hKBkmlJz8woKa6cjK+wABSQZ/z7Qa6AAAAABJRU5ErkJggg==", 16, 16],
  "v_tag_pk": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAACVBMVEX1jbArJCAAAABOUWOxAAAAA3RSTlP//wDXyg1BAAAAQ0lEQVR4XmNcxbCaAQFCGZiQeGBAWICFYTWyGQyhhLVgqGAIRbWXHDPIsHZUCyoYDY+hEh6hKBkmlJz8woKa6cjK+wABSQZ/z7Qa6AAAAABJRU5ErkJggg==", 16, 16],
  "v_tag_ye": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAACVBMVEX/1ForJCAAAAA2xvibAAAAA3RSTlP//wDXyg1BAAAAQ0lEQVR4XmNcxbCaAQFCGZiQeGBAWICFYTWyGQyhhLVgqGAIRbWXHDPIsHZUCyoYDY+hEh6hKBkmlJz8woKa6cjK+wABSQZ/z7Qa6AAAAABJRU5ErkJggg==", 16, 16],
  "v_wm": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACoBAMAAACVsvhzAAAAHlBMVEX/+fIrJCB/4MYAAAA6qIvV+vAeGBX/j7MAAAAAAADfKhiRAAAACnRSTlP///8A/////wAAs96bjQAAAX5JREFUeF7tm8GNAjEMRZ0VDaQFWpgWpoVtgRaoYVughW1hWqCFtEALK5MJ48MeSL4PRvnvxIFYzhtnhJRPWuSgmM89nM2Xv3oWvkP8gidrcH1nT/+wGYvxt+ze4cthkVXugw5XY9G9w/gFd4dqcBN7rnvYjMX4W3bvMKm3IlkecpFbjziDrtQK+l507zB+wdNh8EeucpNHp8csl31lliLnD9iy+0NJWfLTWp3DXoOKWtQ5rFXcO4xf0DhUA2Oov4kdmt82owbVfTWoxB8bdohDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSI4+7Q3C9rYmaM43Z5yvtl4xDLijTcn3L8gqnmPDRtg2eWdI7jb9m9w5TlW36dsnNayb3D+AXTIuW590XuQJZYV2uVObNzNcNZLY5n2pvBOc9yzQ83i2McBmd22CyOUU9xJf7ry73DfQ7bLI5xGJzdoc7iGJP/x+cPo29KHneb4d0AAAAASUVORK5CYII=", 40, 42],
  "v_wp": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACoBAMAAACVsvhzAAAAHlBMVEX/+fIrJCD1jbAAAADZaI7/0N4eGBX/2E0AAAAAAABw3TwqAAAACnRSTlP///8A/////wAAs96bjQAAAX5JREFUeF7tm8GNAjEMRZ0VDaQFWpgWpoVtgRaoYVughW1hWqCFtEALK5MJ48MeSL4PRvnvxIFYzhtnhJRPWuSgmM89nM2Xv3oWvkP8gidrcH1nT/+wGYvxt+ze4cthkVXugw5XY9G9w/gFd4dqcBN7rnvYjMX4W3bvMKm3IlkecpFbjziDrtQK+l507zB+wdNh8EeucpNHp8csl31lliLnD9iy+0NJWfLTWp3DXoOKWtQ5rFXcO4xf0DhUA2Oov4kdmt82owbVfTWoxB8bdohDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSI4+7Q3C9rYmaM43Z5yvtl4xDLijTcn3L8gqnmPDRtg2eWdI7jb9m9w5TlW36dsnNayb3D+AXTIuW590XuQJZYV2uVObNzNcNZLY5n2pvBOc9yzQ83i2McBmd22CyOUU9xJf7ry73DfQ7bLI5xGJzdoc7iGJP/x+cPo29KHneb4d0AAAAASUVORK5CYII=", 40, 42],
  "v_ws": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACoBAMAAACVsvhzAAAAHlBMVEX/+fIrJCBv0OYAAAAvn73G9PseGBX/2E0AAAAAAABIFh3BAAAACnRSTlP///8A/////wAAs96bjQAAAX5JREFUeF7tm8GNAjEMRZ0VDaQFWpgWpoVtgRaoYVughW1hWqCFtEALK5MJ48MeSL4PRvnvxIFYzhtnhJRPWuSgmM89nM2Xv3oWvkP8gidrcH1nT/+wGYvxt+ze4cthkVXugw5XY9G9w/gFd4dqcBN7rnvYjMX4W3bvMKm3IlkecpFbjziDrtQK+l507zB+wdNh8EeucpNHp8csl31lliLnD9iy+0NJWfLTWp3DXoOKWtQ5rFXcO4xf0DhUA2Oov4kdmt82owbVfTWoxB8bdohDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSI4+7Q3C9rYmaM43Z5yvtl4xDLijTcn3L8gqnmPDRtg2eWdI7jb9m9w5TlW36dsnNayb3D+AXTIuW590XuQJZYV2uVObNzNcNZLY5n2pvBOc9yzQ83i2McBmd22CyOUU9xJf7ry73DfQ7bLI5xGJzdoc7iGJP/x+cPo29KHneb4d0AAAAASUVORK5CYII=", 40, 42],
  "v_wy": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACoBAMAAACVsvhzAAAAHlBMVEX/+fIrJCD/1FoAAADjmh//86YeGBX/j7MAAAAAAAA7MFrvAAAACnRSTlP///8A/////wAAs96bjQAAAX5JREFUeF7tm8GNAjEMRZ0VDaQFWpgWpoVtgRaoYVughW1hWqCFtEALK5MJ48MeSL4PRvnvxIFYzhtnhJRPWuSgmM89nM2Xv3oWvkP8gidrcH1nT/+wGYvxt+ze4cthkVXugw5XY9G9w/gFd4dqcBN7rnvYjMX4W3bvMKm3IlkecpFbjziDrtQK+l507zB+wdNh8EeucpNHp8csl31lliLnD9iy+0NJWfLTWp3DXoOKWtQ5rFXcO4xf0DhUA2Oov4kdmt82owbVfTWoxB8bdohDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSIQ4c4dIhDhzh0iEOHOHSI4+7Q3C9rYmaM43Z5yvtl4xDLijTcn3L8gqnmPDRtg2eWdI7jb9m9w5TlW36dsnNayb3D+AXTIuW590XuQJZYV2uVObNzNcNZLY5n2pvBOc9yzQ83i2McBmd22CyOUU9xJf7ry73DfQ7bLI5xGJzdoc7iGJP/x+cPo29KHneb4d0AAAAASUVORK5CYII=", 40, 42],
  "wfr": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAAC4BAMAAAA/GacQAAAAGFBMVEUAAAD//P0rJCD/0N7v4s8eGBXliqkAAAAcb2q7AAAACHRSTlMA////////APjIu78AAAFzSURBVHhe7d3daQJBGEDRNWwDtpAW0n5qSQu2EIg/STYvIgHvfpzzrDLjnYHdFZxlAYDHHc5vfX38E57u42sEL08fxz8xkZr1OqBTbWR3Ol5eZ2nVKFKjSI0iNYrUjClyu9Y6u1657MHvq8MxRUykZrNHlssdcN/2KYOlVaNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUqNIjSI1itQoUjOmyJ//Mt3rSSRjiphIzWaP7PUUEmf09IzZ7Lc98tb7ku9yPsXKHukZs0dMpEaRmsNe7z+2LK2aMUXWZcf3IN+Oc4qMWVpjJrLu+0zdq9OcImOWlonUKFKjSI0iNWOKrMtun/r+9D6nyJilNWYinmvVjFlaYyay7vW3Q89+68bskU/tJgsLbmYbpQAAAABJRU5ErkJggg==", 100, 46],
  "wv_d": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAVAAAABsBAMAAADOCfeIAAAAD1BMVEXN7v+G1P9KuP//2E3/86ZJhrDGAAAABXRSTlP//////9a04d4AAAEOSURBVHhe7dntDYJAFETRxWwD2wIt2H8JtkALtGBA5XNJTJxk38R7En4Z4Tk7gISuTx5uHmMmBpXL8j3+pLy/PZ72QkfVbBIN1dFPQ1Mqp5baJMqgaoE6ujZ0cmwpS69mk2iYju4bem6pTaIMqhYi0f7ywW39JMSg32BQtZzSON9XW27DfPyaxzIXS69mk2hu2871zKjZzmaTKIOq5ZbXz+2xp6ekvWH3OUuvZpNoV7/HtrH9WzocRrBJlEHVQnU0LS09NpTXN3o2J1Owjl6zSZRB1cIler/Xf2K4Qa8wqBrXUTU6qkaiaiSq1r3ejMffWHo1m0RTKR6bTaIMqsZ1VI2OAgAAAAAAAACA//AEbpDQXEG4eaUAAAAASUVORK5CYII=", 84, 27],
  "wv_n": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAVAAAABsAgMAAABBSQIoAAAACVBMVEVjUM83KZocFGT/4BulAAAAA3RSTlP////6yOLMAAAAa0lEQVR4Xu3UwQ3AMAjFUJIdWbJZskv4HxL8uCPVRVlf8Ta/slwa4I/i2ZRnU55NeTc1Pfzc9PkB+zQ/05sGkk6/09WJ4w/svOo9DbApz6Y8m/JsyhvetKr5md40kNQ7DUSdfqeSJEmSnvYDK8qbbD6qnzoAAAAASUVORK5CYII=", 84, 27],
  "x7": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYAQMAAADaua+7AAAABlBMVEX///8AAABVwtN+AAAAAnRSTlP/AOW3MEoAAAAdSURBVHheY2D4z8DEwADHGOADAz+yPDobE6CaBwCvdwMYSBHxMwAAAABJRU5ErkJggg==", 6, 6],
  "you": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAACQAQMAAADdiHD7AAAABlBMVEXf8/qf0+a1c+UnAAAAAnRSTlP//8i138cAAACiSURBVHhe7VRBDoAgDBt+AP7/Sn0BZnQzEDEhGwke6MGAsmato0QbG33EnE/5crxPjL0KUpiJdD1W+H2KqfAgN1cNZ18RXHDMzAW/RB12Zq5dqFjlREID14yZkKHAgKwS1LswpSO55+6+krrl0DgT8/MrIr/+lhMaOVi4/qMkoaahmYu9f9rCjJm5JhdWEkvkm+lDK5FFmrn+W9jYxYaZW70B/ewXzmPOkYoAAAAASUVORK5CYII=", 36, 36],
  "sd_in": ["data:image/png;base64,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", 324, 118],
  "sd_note": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAxAAAAFIBAMAAAAylQV9AAAAG1BMVEXyaYoAAAArJCD/8LX/j7P/s8nzz2LluEr/5YrpfErYAAAAAnRSTlP/AOW3MEoAAALLSURBVHja7dvBTeNQFIbR38gNuAW3QAu04BZSlFugBVqgBbeQFtgQZZMHsfwUP1vn22RGMBsf3XsVJnRDnu8jyfX3z7d/t+XvX9GtN48AhEC0V7/u22teCJkIEAJxphvhQpgIEALhRvzdUPliyESAEIhWb8Sw44XwfuL+ZEyE1SQQbb6PWLOp676HcCPuT8ZEWE0CcfSfNfkpk4kAIRBuxKv+59qt8LMmq0kgWr8R09Pf/F35s02T55/ZRFhNAuH3I+LTryYChECc+0a8e14mAoRAgBAIEAIhECAEAoRAgBAIEAIBQiBACAQIgQAhECAEAoRAgPAIQAgECIEAIRAgBAKEQIAQCBACAUIgQAgECIEAIRACAUIgQAgECIEAIRAgBAKEQIAQCBACAUIgQAiEQIAQCBACAUIgQAgECIEAIRAgBOLs9aUvLElGr9VeTYTVJBAHrBtz8RR2bM5iIqwmgQAhECAEAoRAgBAIEAIBQiBACAQIgQAhEAIBQiBACAQIgQAhECAEAoRAgBAIEAIBQiBACAQIjwCEQIAQCBACAUIgQAgECIEAIRAgBAKEQIAQCBACIRAgBAKEQIAQCBACAUIgQAgECIEAIRAgtEd96QtLktFrtVcTYTUJxAHrxlw8hR2bs5gIq0kgQAgECIEAIRAgBAKEQIAQCBACAUIgQAiEQIAQCBACAULZ9vsRyks++WoirCaBcCP0+EJM+TQRVpNAuBF6eCFMhNUkEG6E/rsQJsJqEgg3QqULYSKsJoFwI1S6ECbCahIIN0KlC2EirCaBcCNUuhAmwmoSCDdCpQthIqwmgXAjXIjJRFhNAuFGaOWFMBFWk0C4ES6EibCaBMKN0NoLYSKsJoFwI1wIE2E1CYQbobUXwkRYTQLhRrgQJsJqEohD1Y2ewc4tJsJqEohmb8SQJLl6EiZCIEAIBAiBACEQIAQChLb2A6FjpV+Y/ZGyAAAAAElFTkSuQmCC", 196, 82],
  "sd_mo": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABgBAMAAAA3GOvjAAAAD1BMVEUAAADz4tZaJSj5qKj//fZKsr94AAAAAXRSTlMAQObYZgAAAMZJREFUeNrtmN0NgzAMhC+oC2QF778KK9wKWaEP5ScNTgl9QBzET+FkC30YWecA94/gy5ad6WYM/77x/MKXT2ebROoyhpLQKoksKFUZ64RbSk3G34QlpSLjPuE3pR5jG2FOKcT4hMJwpIsjACCC/atKFJL1J02f0z5vPpFgoLSXm50cYSDM9XXafjUBiBPnSpnr+oyx6KY5ep9yVy+cJ2g+ST1N+V+1yafZjqbpc9KBku5zrrx3oKmXcbn1UN2RWzYrwT4+Id4aASmA6wVjEgAAAABJRU5ErkJggg==", 28, 24],
  "sd_hrt": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEgAAABIBAMAAACnw650AAAAD1BMVEXyaYoAAAC4RGwrJCD////8NjJNAAAAAnRSTlP/AOW3MEoAAACnSURBVHjazdXBDQIhEIXhH7MNTAvTAi1Yti1sC7RgCx5YXQaReDA850ImmcOX8BiSAeDUKscZ+wtf1O+GtirYjzZTBv1iU7JGUBV0fVluyuzAFbh9GMmSu2MiUuVpLlpu+sehDfy1AUblsl1QJiJVnsYq19xdMpx72OFRZIL9ZDBUnSIkpndVK1KZoiqKdKZTRSdSmlqVhWwpTU+VdW9Qa6pZKtq/5QGsACRNLelswwAAAABJRU5ErkJggg==", 18, 18],
  "v_sdf": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABWAAAAC4BAMAAACfjFgLAAAAD1BMVEV/4MY6qIvV+vArJCAAAACpbmeqAAAABXRSTlP/////APu2DlMAAAHISURBVHja7dzBiQJBFEXRq3QClYIpmMLkH4IpVAqzcBhw50bpD+eEUFw+D5G+/FS1g3NbVV09BJMIFsHCpxzPBWvDMmPFurCYBCBYeG5YC5YJdrVcWEwCECxUHRYsk1asC4tJAIIFwSJYECwIFsGCYEGwCBb6wv9hH16BIe4uLCYBCBYEi2BBsCBYBAuCBcEiWBAsCBbBgmBBsAgWBAuCRbAgWBAsggXBgmARLAgWBItgQbAgWAQLggXBIlgQLAgWwYJgQbAIFgQLgkWwIFgQLIIFwYJgESwIFgSLYEGwIFgEC4IFwSJYECwIFsGCYEGwCBYEC4JFsCBYECyCBcGCYBEsCBYEi2BBsCBYBAuCBcEiWBAsCBYEi2BBsCBYBAuCBcEiWBAsCBbBgmBBsAgWBAuCRbAgWBAsggXBgmARLAgWBItgQbAgWAQLggXBIlgQLAgWwYJgQbAIFgQLgkWwIFh431G1vAMDbBcWkwAEC4JFsCBYECyCBcGCYBEsfMPlXj28AwPcXFhMAhAsCBbBgmBBsMx0rHa3/BZLp/8NtpYLi0kAgoW/7xKs9v9GgPNaLiwmAQgWXr6ttb0EAxasC4tJAIKFqn4B5xESGIugNGkAAAAASUVORK5CYII=", 344, 46],
  "v_sdp": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAABQBAMAAAAEpbYWAAAAFVBMVEX/+vMrJCD/01//s0f/8LUAAADjmh8TDY/RAAAABnRSTlP//////wCzv6S/AAAAmklEQVR42u3aUQ2AMAxF0TuCgVpAyyzgdlqwMAt8ERysTXZroCd5DYHSdgODnOrAQXIJOGEQXAmtHwbdCPIBLYjE9tMISjwH/jzWVRhByRlYNwVhBAIECBAgQIAAAeXeCTvr90RfTyMQIKDSjmgu/DYMd0QCBAgQIECAAAFF/xeEEWw+A2EEm85AZ5BzQzCZ3pCU2A94S7Y94AWsGxGq9C9uKQAAAABJRU5ErkJggg==", 64, 20],
  "v_sdc": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABUAgMAAABo7lgoAAAACVBMVEX///8rJCAAAACHSXpSAAAAA3RSTlP//wDXyg1BAAAAQ0lEQVR42mNcxbCaARWEMjAxYAHEC7IwrEY3kyGUQjOZMZzJcI1Sd44KjgqOCo4KjgzBUAZql/OMqzDKZIrLeVq4EwDkNgh+eUjAUAAAAABJRU5ErkJggg==", 20, 21],
  "env0": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAAA8CAYAAADi8H14AAABDUlEQVR42u3cOwrCQBRA0RmxchUWVn5W4XpcjetxFX4qC8HWwspWW0lhmGRMJuHcLqCQXB7X4SGJocJqMX8HNOZ8vcXv6wkl/4VggodNrGvu6XJk6Qfr5cYESwTBaMq0rrl1jRl7o1Ofv/p5EywRBCOlwamNrTZn6E3O/TwmWCIIRpsGpza69HNz1/dngiWCYPyzwW3PzbkbWNpvgAkmmGB02eCudxul70JMMMEEo6QGj223YYIJJhgh43/T+m7aa39o9f3ZbhtK2jebYIkgGAQTTDAIDnYRDc6xdefivs+9JphggjGmBg+tsSaYYIKRs8HPx50VE0wwCCaYYBBM8NiJwXvTgvemSQQI7okPYBZMB0uv7OgAAAAASUVORK5CYII=", 22, 15],
  "env1": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAAA8CAYAAADi8H14AAAA7klEQVR42u3cvQkCMQBH8UQcxMJOp3AGx3QGp9BCsBBcwV5bSWHIfcRc+L1OsPAef94dQS6GhN128w4YzPX+iN+fV5TMC8EEL5uYa+7ldGbpB/vjwYIlgmAMZZ1rbq4xvTe69PrT71uwRBCMkgaXNjZtztKbPPX1WLBEEIwxDS5tdOvPzbV/nwVLBMGYs8Fjn5unbmBr9wALJphg1Gxw7bON1s9CLJhggtFSg3s727BggglGTw3u7X8XFkwwwSCYYIJBMMEEg2CCQTDBBIPg0Oh58Ov2ZMWCCQbBBBMMggnunRi8Ny14b5pEgOA/8QHCMkEYpcvOhgAAAABJRU5ErkJggg==", 22, 15],
  "env2": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAAA8CAYAAADi8H14AAABDElEQVR42u3crQ3CQBxA8ZYwCAIUAvZgDkLYBkuYgxUQKBAoEDjGAAsneukn7eX3XJNr0r7883o50TwLmE8n7wyVuT2e+ff1iJJ2IZjgYZPHmnu43FkqYL2cmWCJIBhVGceaG2tM6o0u+/7hehMsEQSjTIPLNjZsztCb3PT7mGCJIBh1Gly20X3fN3f9fCZYIghGmw2uu29uuoF9+waYYIIJRpcN7vpso+9nISaYYILRpwandrZhggkmGCk1eLE//lyft7viG4L1183KBEsECCYYBBNMMAa3Dw73seG+OLbeBEsECNbg9ppsgkEwwSk3+HR/sWKCCQbBBBMMgglOnTzz37TMf9MkAgT/iQ/80kr1Qvc4ggAAAABJRU5ErkJggg==", 22, 15],
  "env3": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFgAAAA8CAYAAADi8H14AAAA7UlEQVR42u3cuw3CMAAGYRsxCAUdNKzHAGzFCtBAR8ECzAAtcoHlPIxjfdchUZDTr0tkocSQsNtu3gGDuT+e8fvzipJ5IZjgZRNzzb1dTyz9YH84WrBEEIyhrHPNzTWm90aXXn/6fQuWCIJR0uDSxqbNWXqTp74eC5YIgjGmwaWNbv25ufbvs2CJIBhzNnjsc/PUDWztHmDBBBOMmg2ufbbR+lmIBRNMMFpqcG9nGxZMMMHoqcG9/e/CggkmGAQTTDAIJphgEEwwCCaYYBAcGj0Pfl3OrFgwwSCYYIJBMMG9E4P3pgXvTZMIEPwnPnRWQGKIHRTtAAAAAElFTkSuQmCC", 22, 15],
  "room_w": [MS_IMG + "room-wide.webp", 397, 317],
  "night_w": [MS_IMG + "room-night.webp", 397, 317],
  "half_base": [MS_IMG + MS_HALF.base, 240, 336],
  "half_joy": [MS_IMG + MS_HALF.joy, 240, 336],
  "half_smile": [MS_IMG + MS_HALF.smile, 240, 336],
  "half_panic": [MS_IMG + MS_HALF.panic, 240, 336],
  "half_cry": [MS_IMG + MS_HALF.cry, 240, 336],
  "half_shy": [MS_IMG + MS_HALF.shy, 240, 336]
};
const MS_CSS = "@import url(\"https://fonts.googleapis.com/css2?family=Jua&family=M+PLUS+Rounded+1c:wght@800&family=Nanum+Pen+Script&family=Klee+One&family=Noto+Sans+KR:wght@700&family=DotGothic16&display=swap\");@import url(\"https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css\");.mss *{box-sizing:border-box;margin:0;padding:0}.mss i,.mss em{font-style:normal}.mss p{margin:0}.mss .px{image-rendering:auto;display:block;flex:none;max-width:none}.mss .gs{position:relative;font:12px/14px Galmuri11,\"DotGothic16\",\"Noto Sans CJK JP\";color:#2b2420;--p:#2b2420;-webkit-font-smoothing:none;overflow:hidden}.mss .bf,.mss .room,.mss .fc{image-rendering:auto}.mss .bx{position:relative;isolation:isolate}.mss .bf{position:absolute;inset:0;z-index:-1;border-style:solid;border-color:transparent}.mss .fr{pointer-events:none;z-index:9}.mss .o{color:#fff;text-shadow:1px 0 var(--p),-1px 0 var(--p),0 1px var(--p),0 -1px var(--p),1px 1px var(--p),-1px 1px var(--p),1px -1px var(--p),-1px -1px var(--p),0 2px var(--p)}.mss .r{color:#d02560}.mss .w{color:#fff}.mss .room{overflow:hidden;background-size:8px 580px}.mss .stars{position:absolute;inset:0;background:radial-gradient(#fff 1px,transparent 1.5px) 10px 20px/62px 54px,radial-gradient(#ffe25a 1px,transparent 1.5px) 40px 46px/94px 80px}.mss .rainy{position:absolute;inset:0;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='56' shape-rendering='crispEdges'%3E%3Cpath d='M10 4h2v6h-2zM8 10h2v4h-2zM34 30h2v6h-2zM32 36h2v4h-2zM22 44h2v5h-2z' fill='%23b9c8ff'/%3E%3C/svg%3E\")}.mss .plate{display:grid;place-items:center;isolation:isolate;z-index:2;padding-bottom:2px}.mss .tag{display:inline-grid;place-items:center;height:16px;padding:0 6px;line-height:13px;white-space:nowrap}.mss .tag.w{color:#fff;font-weight:700;text-shadow:0 1px #a53a63}.mss .fc{position:absolute;left:4px;top:4px;width:36px;height:36px;background-size:4px 36px;clip-path:polygon(4px 0,32px 0,36px 4px,36px 32px,32px 36px,4px 36px,0 32px,0 4px)}.mss .hl>b{position:absolute;left:25px;top:7px}.mss .hl .tag{position:absolute;right:6px;top:5px}.mss .pips{position:absolute;left:25px;top:25px;display:flex;gap:1px;padding:1px;background:var(--p)}.mss .pips i{width:6px;height:7px;background:#efe6d6;box-shadow:inset 0 -2px #ddd0bb}.mss .pips .f{background:#6fd0e6;box-shadow:inset 0 -2px #37a9c6,inset 0 1px #c6f4fb}.mss .pips .n{background:#ffd45a;box-shadow:inset 0 -2px #f0a92a}.mss .cr{display:flex;gap:5px}.mss .cp{display:flex;align-items:center;gap:4px;height:18px;padding:0 6px 1px 5px;white-space:nowrap}.mss .tm{position:absolute;left:8px;top:6px;font:400 15px/16px Galmuri14;text-shadow:1px 0 currentColor;}.mss .dy{position:absolute;left:8px;top:23px;white-space:nowrap}.mss .wx{position:absolute;right:4px;top:4px;width:50px;height:32px;background-position:100% 100%;box-shadow:0 0 0 1px var(--p);image-rendering:auto}.mss .ln1,.mss .ln2{display:flex;align-items:center;gap:6px;padding:0 7px 1px 4px;white-space:nowrap}.mss .ln1 span:last-child{flex:1;text-align:center}.mss .ln2{padding-left:7px}.mss .eq{display:flex;align-items:flex-end;gap:1px;margin-left:auto}.mss .eq i{width:2px;background:#f0507e}.mss .dk{display:flex;justify-content:center;gap:16px}.mss .bt{position:relative;width:40px;height:54px;text-align:center}.mss .bt .ic{position:absolute;left:6px;top:4px}.mss .bt b{position:absolute;left:-10px;right:-10px;top:35px;line-height:14px}.mss .bt em{position:absolute;right:-5px;top:-4px;min-width:14px;height:14px;background:#e0442e;color:#fff;font:700 12px/14px Galmuri11;box-shadow:0 0 0 1px #fff,0 0 0 2px var(--p)}.mss .hd{position:absolute;right:-7px;bottom:-1px;z-index:3}.mss .kc .ic{top:-2px}.mss .kc b{top:26px}.mss .bb{display:flex;align-items:center;gap:4px;height:20px;padding:0 7px 1px;white-space:nowrap}.mss .bb .r{margin-left:0}.mss .tl{position:absolute;left:50%;bottom:-3px;width:6px;height:6px;margin-left:-3px;transform:rotate(45deg);background:#fff;border:solid var(--p);border-width:0 1px 1px 0}.mss .tl.tag_pk{background:#f58db0}.mss .bb .w{text-shadow:0 1px #a53a63}.mss .nm{position:absolute;left:56px;top:12px}.mss .kao{position:absolute;left:56px;top:30px;font:12px/15px Arial,\"Noto Sans CJK JP\";color:#c62d5f;white-space:nowrap}.mss .fl{position:absolute;left:8px;right:6px;top:58px;display:grid;gap:5px}.mss .fl p{display:flex;align-items:center;gap:5px;white-space:nowrap}.mss .pc{position:absolute;right:9px;top:6px;font:400 15px/16px Galmuri14;text-shadow:1px 0 currentColor;color:#27739a}.mss .pgs{position:absolute;left:9px;right:9px;top:30px;display:flex;justify-content:space-between}.mss .pgs span{position:relative}.mss .pgs .mo{position:absolute;left:-4px;top:-22px;z-index:2}.mss .pth{position:absolute;left:9px;right:9px;top:63px;display:flex;align-items:center;justify-content:space-between;color:#857058}.mss .pth .d{color:#27739a}.mss .pth .n{color:#fff;background:#ee739c;padding:0 6px;box-shadow:0 0 0 1px var(--p);font-weight:700}.mss .hw{position:absolute;font:16px/16px \"Nanum Pen Script\",\"Klee One\";white-space:nowrap}.mss .hw.d{left:8px;top:8px;color:#d02560;font-size:15px}.mss .hw.p{right:10px;top:8px;color:#d02560;font-size:15px}.mss .hw.t{left:12px;width:126px;top:34px;text-align:center;font-size:25px;line-height:26px;transform:rotate(-2deg)}.mss .td{padding:10px 10px;display:grid;align-content:space-between}.mss .td p{display:flex;align-items:center;gap:7px}.mss .td em{width:11px;height:11px;background:#fff;box-shadow:0 0 0 1px var(--p);flex:none}.mss .td em img{margin:1px 0 0 1px}.mss .td .x span{opacity:.45;text-decoration:line-through}.mss .pl{position:absolute;left:12px;right:12px;top:18px}.mss .pl p{position:relative;display:flex;align-items:center;gap:7px;height:34px;padding:0 4px;white-space:nowrap}.mss .pl p+p{border-top:1px dashed #e3c98a}.mss .pl .k span{opacity:.55}.mss .ho{width:22px;height:22px;border:1px dashed #cfae62;border-radius:50%;margin-left:auto;margin-right:3px}.mss .sm{margin-left:auto;transform:none}.mss .gd{position:absolute;left:11px;display:grid;grid-template-columns:repeat(8,42px)}.mss .st{position:relative;width:42px;height:54px;padding-left:3px;text-align:center}.mss .st .ic{position:absolute;left:7px;top:4px}.mss .st span{display:block;margin:3px 0 0 -3px;line-height:14px;white-space:nowrap}.mss .st.on span{color:#1c7860;font-weight:700}.mss .st .hd{right:-4px;bottom:19px}.mss .hh{color:#1c7860}.mss .ds b{position:absolute;left:10px;top:8px}.mss .ds p{position:absolute;left:10px;top:25px;white-space:nowrap}.mss .ds .go{position:absolute;right:8px;top:12px;height:22px;padding:0 10px}.mss .sy p{position:absolute;left:16px;right:20px;top:22px;font:15px/24px Galmuri14;color:#fff8ee;word-break:keep-all}.mss .nx{position:absolute;right:16px;bottom:16px}.mss .tb{position:absolute;display:flex;gap:3px;z-index:3}.mss .tb .tag{color:#77604c}.mss .tb .on{color:var(--p);font-weight:700}.mss .th p{text-wrap:balance;position:absolute;inset:0 0 2px;display:grid;place-items:center;text-align:center;line-height:16px}.mss .cl{position:absolute;inset:0;background:#fff;box-shadow:0 0 0 1px var(--p);clip-path:none;border-radius:0}.mss .d1,.mss .d2{position:absolute;background:#fff;box-shadow:0 0 0 1px var(--p)}.mss .d1{left:8px;top:72px;width:9px;height:9px}.mss .d2{left:-3px;top:84px;width:6px;height:6px}.mss .cm{position:absolute;left:0;width:39px;top:8px;text-align:center;color:#fff;font:10px/12px Galmuri9,\"Noto Sans CJK JP\"}.mss .cd{position:absolute;left:2px;top:21px;width:23px;text-align:center;font:400 15px/18px Galmuri14;text-shadow:1px 0 currentColor;}.mss .cw{position:absolute;left:24px;top:23px;color:#d02560}.mss .tm.o{left:55px;top:10px;font:700 12px/16px Galmuri11}.mss .sgn{position:absolute;right:2px;top:46px;height:26px;padding:7px 14px 0;white-space:nowrap;line-height:12px;isolation:isolate}.mss .sgn .bf{border-style:solid}.mss .tl2{background:#fff;box-shadow:0 0 0 2px var(--p),2px 3px 0 1px #1e1815;overflow:visible;height:26px!important;isolation:isolate}.mss .tn{position:absolute;right:0;top:0;width:90px;height:26px;z-index:0}.mss .ep{position:absolute;left:14px;top:6px;color:#fff;text-shadow:1px 0 #1e1815,-1px 0 #1e1815,0 1px #1e1815,0 -1px #1e1815}.mss .tt{position:absolute;left:74px;right:8px;top:5px;text-align:center;font:400 15px/16px Galmuri14;text-shadow:1px 0 currentColor;white-space:nowrap;text-shadow:1px 0 #fff,-1px 0 #fff,0 1px #fff,0 -1px #fff,2px 0 #fff,-2px 0 #fff}.mss .lcd{color:#d8fff2;overflow:hidden;white-space:nowrap}.mss .lcd b,.mss .lcd span{position:absolute;left:7px;line-height:13px;font-weight:400}.mss .lcd b{top:2px;color:#fff}.mss .lcd span{top:14px;color:#8de8d0}.mss .lcd .eq{position:absolute;right:6px;bottom:6px}.mss .lcd .eq i{background:#ffd45a}.mss .big .lcd b{top:4px}.mss .big .lcd span{top:4px;left:auto;right:7px}.mss .pb{position:absolute;left:7px;right:36px;top:24px;height:4px;background:#16242f}.mss .pb i{display:block;width:38%;height:4px;background:#ff8fb3}.mss .lcd small{position:absolute;right:7px;top:19px;font:12px/14px Galmuri11}.mss .sl{position:absolute;left:11px;right:11px;top:69px}.mss .sl p{display:flex;align-items:center;height:17px;padding:0 6px;white-space:nowrap}.mss .sl i{width:18px;color:#77604c}.mss .sl .eq i{width:2px}.mss .sl .eq{margin:0}.mss .sl b{font-weight:400}.mss .sl span{margin-left:auto;color:#6f5b49}.mss .sl .on{background:#7fe0c6;box-shadow:0 0 0 1px var(--p)}.mss .sl .on b{font-weight:700}.mss .sl .on span{color:var(--p)}.mss .pl{top:15px}.mss .pl p{height:26px}.mss .sm{margin:-3px -2px -3px auto}.mss .ho{width:18px;height:18px;margin-right:4px}.mss .me{position:absolute;left:12px;right:12px;top:94px;height:42px}.mss .me small{position:absolute;left:60px;top:6px;font:700 12px/14px Galmuri11;color:#985800}.mss .me p{position:absolute;left:60px;top:22px;white-space:nowrap}.mss .lv b{position:absolute;left:9px;top:7px}.mss .lv span{position:absolute;right:9px;top:7px;color:#d02560}.mss .lv div{position:absolute;left:9px;top:25px;display:flex;gap:4px}.mss .tk small{position:absolute;left:0;right:0;top:7px;text-align:center;font:12px/14px Galmuri11}.mss .tk b{position:absolute;left:0;right:0;top:22px;text-align:center;font:400 15px/16px Galmuri14;text-shadow:1px 0 currentColor;}.mss .tk em{font:12px/14px Galmuri11;margin-left:2px}.mss .tk.v small{left:9px;right:auto;top:8px;font-weight:700}.mss .tk.v b{left:auto;right:10px;top:7px}.mss .dk{justify-content:space-between}.mss .tag.go{border-radius:0}.mss .lcd .eq{bottom:auto!important;top:4px;height:9px;padding-left:4px;background:#27404f}.mss .sl{top:67px}.mss .sl p{height:16px}.mss .pl{top:14px}.mss .pl p{height:25px}.mss .me{top:90px}.mss .cm{top:7px}.mss .big .lcd b{top:6px;left:10px;font:400 15px/16px Galmuri14;}.mss .big .lcd span{top:23px;left:10px;right:auto}.mss .big .lcd .eq{top:14px;right:10px}.mss .pl p{height:30px}.mss .me{top:110px}.mss .pl p{height:25px}.mss .me{top:90px}.mss .big .lcd b{top:4px}.mss .big .lcd span{top:21px}.mss .big .lcd .eq{display:none}.mss .vz{display:flex;align-items:flex-end;justify-content:space-between;padding:0 8px 4px}.mss .vz>i:not(.bf){clip-path:inset(var(--a) 0 0 0);width:4px;background:repeating-linear-gradient(0deg,transparent 0 1px,#27404f 1px 2px),linear-gradient(0deg,#7fe0c6 0 8px,#ffd45a 8px 15px,#ff8fb3 15px 24px);background-size:100% 3px,100% 24px;background-position:0 100%;background-repeat:repeat,no-repeat}.mss .sb{display:flex;align-items:center;padding:0 12px 1px;white-space:nowrap}.mss .sb>i:not(.bf){position:absolute;left:-4px;top:12px;width:7px;height:7px;background:#fff1f5;border:solid #f3a9c1;border-width:0 0 1px 1px;transform:rotate(45deg)}.mss button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit}.mss button:focus-visible{outline:2px solid #ffd84d;outline-offset:2px}.mss .wrap{position:relative}.mss .gs{margin:0}.mss .bt{display:block;height:54px}.mss .bt>img:first-child{position:absolute;left:0;top:0}.mss .rb:active,.mss .bt:active,.mss .st:active,.mss .tkb:active,.mss .go:active{transform:translateY(2px)}.mss .rb{display:block}.mss .cov{position:absolute;inset:0;z-index:0}.mss .dck .rb{z-index:2}.mss .dck .cs,.mss .dck .lcd{pointer-events:none}.mss .pgs{display:flex}.mss .pgs .pg{position:static}.mss .mrun{position:absolute;top:-22px;left:calc(8*(100% - 20px)/13 - 4px);z-index:2}.mss .tm.o{left:63px}.mss .sgn{top:48px;right:2px;padding-top:9px}.mss .sgn b{display:block;height:12px}.mss .pl{top:15px}.mss .pl p{height:28px}.mss .me{top:102px}.mss .pl p>img:first-child{margin:0 2px}.mss .lcd b{top:3px}.mss .lcd span{top:15px}.mss .big .lcd b{top:4px}.mss .big .lcd span{top:21px}.mss .sb{padding:0 14px 1px}.mss .bb{height:24px;padding:0 10px 2px}.mss .tlr{position:absolute!important;bottom:-6px;right:14px}.mss .tll{position:absolute!important;bottom:-6px;left:16px}.mss .ds b{top:9px}.mss .ds p{left:10px;top:26px;white-space:normal;line-height:16px;word-break:keep-all;overflow-wrap:anywhere}.mss .ds .go{top:29px}.mss .go{cursor:pointer}.mss .sy{display:block;color:#fff8ee}.mss .sy .bf{z-index:-1}.mss .sy p{text-align:left;text-wrap:pretty}.mss .sy .sm0{font:12px/18px Galmuri11;top:20px}.mss .sy .dimt{opacity:.55}.mss .up{z-index:4}.mss .tb .tag{cursor:pointer}.mss .mdim{background:#2b2420;opacity:.24}.mss .th p{text-wrap:balance;inset:0;width:190px;height:86px;padding:0 24px;position:absolute;line-height:17px;word-break:keep-all}.mss .dim{background:#2b2420;transition:opacity .25s steps(5);animation:fade .25s steps(5) backwards}.mss .wv{overflow:hidden}.mss .wx{display:none}.mss .cl{position:absolute;width:56px;height:12px;background:#fff;box-shadow:10px -8px 0 -2px #fff,22px -4px 0 -2px #fff;inset:auto;animation:drift 40s linear infinite}.mss .cl.a{left:16px;top:110px}.mss .cl.b{left:60%;top:70px;animation-duration:55s}.mss .fold{position:absolute!important;left:50%;top:100%;margin-left:-32px;margin-top:-4px;width:64px;height:21px;display:flex!important;align-items:center;justify-content:center;gap:5px;color:#fff;font:700 12px/14px Galmuri11;text-shadow:0 1px #a53a63}.mss .bar{position:relative;display:block;width:100%;height:47px;isolation:isolate}.mss .bar>span,.mss .bar>b,.mss .bar>img{position:absolute}.mss .b2{left:54px!important;top:15px!important}.mss .bt4{right:12px;top:12px;width:20px;height:23px}.mss .vz{display:flex;align-items:flex-end;justify-content:space-between;padding:0 8px 4px}.mss .vz>i:not(.bf){clip-path:inset(var(--a) 0 0 0);width:4px;height:22px;background:repeating-linear-gradient(0deg,transparent 0 2px,#27404f 2px 3px),linear-gradient(0deg,#7fe0c6 0 8px,#ffd45a 8px 15px,#ff8fb3 15px 24px);animation:vz 1s infinite}@keyframes vz{0%,24%{clip-path:inset(var(--a) 0 0 0)}25%,49%{clip-path:inset(var(--b) 0 0 0)}50%,74%{clip-path:inset(var(--c) 0 0 0)}75%,100%{clip-path:inset(calc(var(--a) + 3px) 0 0 0)}}.mss .pl.t p{height:25px}.mss .me.t{top:92px}@keyframes fade{from{opacity:0}}@keyframes rain{to{background-position:-8px 56px}}@keyframes rn{to{background-position:-3px 14px}}@keyframes tw{50%{opacity:.35}}@keyframes gl{0%,100%{opacity:1}45%{opacity:.82}60%{opacity:.95}}@keyframes drift{from{transform:translateX(-40px)}to{transform:translateX(80px)}}@keyframes bob{0%,49%{transform:none}50%,100%{transform:translateY(var(--u,1px))}}@keyframes lean{0%,60%{transform:none}61%,100%{transform:translate(var(--u),var(--u))}}@keyframes blk{0%,95%{opacity:0}96%,100%{opacity:1}}@keyframes on{0%,49%{opacity:1}50%,100%{opacity:0}}@keyframes inl{from{transform:translateX(-30px);opacity:0}}@keyframes inr{from{transform:translateY(-34px);opacity:0}70%{transform:translateY(3px);opacity:1}}@keyframes inb{from{transform:translateY(34px);opacity:0}70%{transform:translateY(-3px);opacity:1}}@keyframes sw{0%{transform:rotate(-5deg)}30%{transform:rotate(4deg)}60%{transform:rotate(-2deg)}100%{transform:none}}@keyframes peek{0%,62%,100%{transform:none}66%,72%{transform:translateY(-2px)}69%{transform:none}}@keyframes rl{0%,49%{transform:none}50%,100%{transform:rotate(45deg)}}@keyframes spr{0%{transform:translateX(-120px);opacity:0}60%{transform:translateX(6px);opacity:1}100%{transform:none}}@keyframes win{0%{transform:scale(.82) translateY(16px);opacity:0}65%{transform:scale(1.02);opacity:1}100%{transform:none}}@keyframes out{to{opacity:0;transform:translateY(8px)}}@keyframes sout{to{transform:translateX(-120px);opacity:0}}@keyframes flip{from{transform:scaleX(0)}}@keyframes mrun{from{left:-4px}}@keyframes hop{0%,100%{transform:none}50%{transform:translateY(-6px)}}@keyframes stmp{0%{transform:scale(2.4);opacity:0}60%{transform:scale(.9);opacity:1}100%{transform:none}}@keyframes pop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.1);opacity:1}100%{transform:none}}@keyframes hb{0%,86%,100%{transform:none}90%{transform:scale(1.18)}}@keyframes rev{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(-4px -6px -6px -4px)}}@keyframes spd{to{transform:translateX(-22px)}}@keyframes jump{0%{transform:none}15%{transform:scale(1.1,.86)}45%{transform:translateY(-22px) scale(.95,1.06)}80%{transform:scale(1.08,.9)}100%{transform:none}}@keyframes fly{from{transform:translateY(0);opacity:1}to{transform:translateY(-26px);opacity:0}}@keyframes op{from{clip-path:inset(0 0 90% 0)}to{clip-path:inset(0)}}@keyframes pol{0%{transform:rotate(-9deg) translateY(-10px);opacity:0}60%{transform:rotate(3deg);opacity:1}100%{transform:none}}@keyframes nod{0%,49%{transform:none}50%,100%{transform:translateY(2px)}}@keyframes ph{0%,49%{transform:none}50%,100%{transform:translateX(2px)}}.mss .rainy{animation:rain .7s steps(14) infinite}.mss .stars{animation:tw 2.6s steps(3) infinite}.mss .glow{animation:gl 5s steps(5) infinite}.mss .rn{position:absolute;inset:0;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='14' shape-rendering='crispEdges'%3E%3Cpath d='M5 1h1v2h-1zM4 3h1v2h-1zM14 8h1v2h-1zM13 10h1v2h-1z' fill='%23c3cdff'/%3E%3C/svg%3E\");animation:rn .6s steps(7) infinite}.mss .chibi{position:absolute;inset:0}.mss .chibi.draw{animation:bob .9s infinite}.mss .chibi.think{animation:lean 3.4s infinite}.mss .eff{animation:on .6s infinite}.mss .blk{opacity:0;animation:blk 4.2s infinite}.mss .tm i,.mss .bt8 i{animation:on 1s infinite}.mss .peek{animation:peek 5s steps(1) infinite}.mss .intro .inl{animation:inl .35s steps(6) both}.mss .intro .inr{animation:inr .45s steps(8) both}.mss .intro .inb{animation:inb .45s .1s steps(8) both}.mss .sgn{transform-origin:50% 0}.mss .intro .sgn{animation:sw 1.1s .35s steps(9) both}.mss .intro .pips i{animation:fade .1s both}.mss .intro .bt,.mss .dk.mv .bt{animation:pop .3s steps(5) both}.mss .hd{animation:ph .7s infinite}.mss .intro .bb.wk{animation:pop .3s .5s steps(5) both}.mss .intro .tkb{animation:pop .3s .65s steps(5) both,bob2 1.6s 1s steps(1) infinite}.mss .tkb{animation:bob2 1.6s steps(1) infinite}@keyframes bob2{0%,49%{transform:none}50%,100%{transform:translateY(-2px)}}.mss .intro .tl2{animation:rev .4s .2s steps(9) both}.mss .tlb{position:absolute;left:0;top:0;width:78px;height:26px;overflow:hidden;clip-path:polygon(0 0,100% 0,65px 100%,0 100%)}.mss .spd{position:absolute;left:0;top:0;width:60px;height:26px;background:linear-gradient(#f58db0,#f58db0) 18px 5px/9px 1px no-repeat,linear-gradient(#ff8fb8,#ff8fb8) 30px 20px/13px 1px no-repeat,linear-gradient(#fff,#fff) 40px 3px/7px 1px no-repeat;animation:spd .5s steps(6) infinite}.mss .ep{white-space:nowrap}.mss .rl{animation:rl .8s infinite}.mss .spr{animation:spr .38s steps(8) both;transition:top .25s steps(5),left .25s steps(5)}.mss .brth{animation:bob 3.2s infinite}.mss .win{animation:win .28s steps(6) both;transform-origin:50% 100%}.mss .leav .win,.mss .leav .sy,.mss .leav .up,.mss .leav .th,.mss .leav .lovein{animation:out .18s steps(4) both!important}.mss .leav .spr{animation:sout .2s steps(5) both}.mss .leav .dim{opacity:0!important;animation:none;transition:opacity .2s}.mss .pg{animation:flip .14s steps(3) both}.mss .mrun{animation:mrun .8s .1s steps(8) both}.mss .mhop{animation:hop .1s 9 steps(2),nod 1.2s 1s infinite}.mss .ppr{animation:pol .4s .25s steps(6) both}.mss .sm{animation:stmp .28s .45s steps(5) both}.mss .pol{animation:pol .45s .3s steps(6) both}.mss .nod{animation:nod .8s infinite}.mss .st{animation:pop .22s steps(4) both}.mss .dsi{animation:fade .15s steps(3)}.mss .go.ok{color:var(--p)!important;text-shadow:none!important}.mss .lovein{animation:inb .35s .15s steps(6) both}.mss .hb{animation:hb 2.4s infinite}.mss .sy{animation:inb .35s steps(6) both}.mss .up{animation:inb .35s .05s steps(6) both}.mss .nx{animation:nod .8s infinite}.mss .pf{animation:pop .22s steps(4) both;transform-origin:0 50%}.mss .pf.b{animation-delay:.1s}.mss .pf.b2{animation-delay:.2s}.mss .pf.c{position:absolute;inset:0;animation-delay:.32s}.mss .mch{animation:nod 1.4s infinite}.mss .mch.jump{animation:jump .5s steps(9)}.mss .fly{position:absolute!important;left:50%;top:-14px;animation:fly .7s steps(8) both}.mss .opn{animation:op .35s steps(8) both}@media (prefers-reduced-motion:reduce){.mss *,.mss *:before{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}.mss .blk{opacity:0!important}}.mss .wv{background-size:84px 27px}.mss .tn{background-size:90px 26px}.mss .bb.lg{height:31px;padding:0 14px 3px;gap:6px;font:400 15px/18px Galmuri14;}.mss .bb.lg .r,.mss .bb.lg .w{font:400 15px/18px Galmuri14;text-shadow:1px 0 currentColor;}.mss .bb.lg .tlr{right:18px}.mss .bb.lg .tll{left:20px}.mss .tt{text-shadow:1px 0 currentColor,2px 0 #fff,3px 0 #fff,-1px 0 #fff,-2px 0 #fff,0 1px #fff,0 -1px #fff,1px 1px #fff,1px -1px #fff!important}.mss .pgs{left:8px;right:auto;width:319px;gap:3px;justify-content:flex-start}.mss .td em img{margin:2px 0 0 2px}.mss .tkb.lg .w{text-shadow:1px 0 #fff,0 1px #a53a63,1px 1px #a53a63}.mss .bb.lg .r{text-shadow:1px 0 currentColor}.mss .sm0{text-shadow:none}.mss .fd{transition:opacity .15s steps(3)}.mss .off{opacity:0!important;visibility:hidden;pointer-events:none;transition:opacity .12s steps(3),visibility 0s .12s}.mss .dim{cursor:pointer}.mss .bt:hover>img:first-child,.mss .st:hover>img:first-child,.mss .rb:hover>img:first-child,.mss .tkb:hover>.bf,.mss .cov:hover~.cs{filter:brightness(1.07)}.mss .bt:hover .ic{transform:translateY(-1px)}.mss .st:hover .ic{transform:translateY(-1px)}.mss .endl{position:absolute;right:16px;bottom:12px;display:flex;align-items:center;gap:4px;font:12px/14px Galmuri11;color:#77604c;animation:nod .8s infinite}.mss .bb.dock.tkb{height:27px}.mss .bb.lg.dock.tkb{height:27px;padding:0 12px 2px}.mss .tkb.dock{z-index:2}.mss .tk2{position:absolute;display:block;overflow:hidden;white-space:nowrap}.mss .tk2 .tki{display:inline-block}.mss .tk2.mq .tki{animation:mq var(--d) linear infinite}.mss .gap{display:inline-block;width:28px}@keyframes mq{0%,12%{transform:none}100%{transform:translateX(calc(var(--w) * -1))}}.mss .tm{position:absolute;left:64px;top:12px;font:400 15px/16px Galmuri14;letter-spacing:0;text-shadow:none!important}.mss .tn8,.mss .bck.nt .bt8{color:#fff;text-shadow:1px 0 #fff,1px 1px #120c40,0 1px #120c40,2px 1px #120c40,-1px 0 #120c40,2px 0 #120c40,0 -1px #120c40,1px -1px #120c40,-1px 1px #120c40,2px -1px #120c40,0 2px #120c40,1px 2px #120c40!important}.mss .td8,.mss .bck.dy .bt8{color:#2b2420;text-shadow:1px 0 #2b2420!important}.mss .tt{left:72px;right:6px;top:0;height:26px;text-align:center;font:400 15px/27px \"Jua\",Galmuri11;color:#1e1815;z-index:1;-webkit-mask:linear-gradient(90deg,transparent 0,#000 8px,#000 calc(100% - 8px),transparent)}.mss .tt .tki{text-shadow:1px 0 #fff,-1px 0 #fff,0 1px #fff,0 -1px #fff,1px 1px #fff,-1px 1px #fff,1px -1px #fff,-1px -1px #fff,2px 0 #fff,-2px 0 #fff,0 2px #fff,0 -2px #fff;padding:0 4px}.mss .tt.mq{text-align:left}.mss .tlb{z-index:2}.mss .ep{left:12px!important;top:5px!important;font:400 15px/16px \"Jua\",Galmuri11!important;color:#fff;text-shadow:none!important;letter-spacing:.5px}.mss .lcd .tk2{left:7px;right:7px}.mss .lcd .sg{top:4px;font:12px/14px Galmuri11;color:#fff}.mss .lcd .ar{top:19px;font:10px/12px Galmuri9;color:#8de8d0}.mss .lcd.lg .sg{top:5px;font:400 15px/16px Galmuri14;color:#fff}.mss .lcd.lg .ar{top:24px;font:10px/12px Galmuri9}.mss .lcd b,.mss .lcd span{position:static}.mss .lcd .tk2{position:absolute}.mss .sky{animation-name:skyd;animation-iteration-count:infinite;image-rendering:pixelated}@keyframes skyd{from{transform:translateX(var(--a))}to{transform:translateX(var(--b))}}.mss .hw.t{left:15px;width:120px;top:29px;height:37px;display:flex;align-items:center;justify-content:center;text-align:center;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;transform:rotate(-1deg);font-family:\"Nanum Pen Script\",\"Klee One\"}.mss .hw.t.s1{font-size:19px;line-height:20px}.mss .hw.t.s2{font-size:15px;line-height:16px}.mss .hw.t.s3{font-size:13px;line-height:12px}.mss .hw.t>*{display:-webkit-box}.mss .lov{display:block}.mss .lov b{position:absolute;left:10px;top:7px}.mss .lov span{position:absolute;left:10px;top:22px;font:10px/12px Galmuri9;color:#77604c}.mss .lov span.y{color:#d02560}.mss .lov img{position:absolute;right:9px;top:9px}.mss .tk.v small{top:8px}.mss .bb{font:400 13px/15px \"Jua\",Galmuri11!important;-webkit-text-stroke:0!important;text-shadow:none!important;height:24px;padding:0 9px 2px;gap:4px}.mss .bb b,.mss .bb .r,.mss .bb .w{font:inherit!important;text-shadow:none!important}.mss .bb .w{color:#fff}.mss .bb.lg{font-size:15px!important;line-height:17px!important;height:30px;padding:0 12px 3px}.mss .bar{position:relative;display:block;height:52px;isolation:isolate;text-align:left;animation:pop .25s steps(5) both}.mss .bar .bf{z-index:-1}.mss .bn{position:absolute;left:58px;top:9px}.mss .bs{position:absolute!important;left:104px;top:7px}.mss .bp{position:absolute;left:58px;top:28px}.mss .bck{position:absolute;left:186px;top:6px;width:84px;height:38px;overflow:hidden;background-size:4px 290px;background-position:0 -60px;box-shadow:0 0 0 1px #fff,0 0 0 2px #2b2420;image-rendering:pixelated}.mss .bck.dy{background-position:0 -10px}.mss .bck .rn{position:absolute;inset:0}.mss .bd{position:absolute;left:6px;top:4px;font:10px/12px Galmuri9;color:#fff;text-shadow:1px 0 #120c40,-1px 0 #120c40,0 1px #120c40,0 -1px #120c40}.mss .bck.dy .bd{color:#2b2420;text-shadow:1px 0 #fff,-1px 0 #fff,0 1px #fff,0 -1px #fff}.mss .bt8{position:absolute;left:6px;top:18px;font:400 15px/16px Galmuri14;color:#fff;text-shadow:1px 0 #120c40,-1px 0 #120c40,0 1px #120c40,0 -1px #120c40,1px 1px #120c40,-1px 1px #120c40,1px -1px #120c40,-1px -1px #120c40,0 2px #120c40}.mss .bck.dy .bt8{color:#2b2420;text-shadow:1px 0 #fff,-1px 0 #fff,0 1px #fff,0 -1px #fff,1px 1px #fff,-1px 1px #fff,1px -1px #fff,-1px -1px #fff}.mss .bc{position:absolute!important;justify-content:flex-start}.mss .bsg .sg{left:26px;top:6px}.mss .bsg .ar{left:26px;top:22px}.mss .bsg .tk2{right:8px}.mss .bar .bt4{position:absolute;right:12px;top:14px;width:20px;height:23px}.mss .bar:hover .bt4>img:first-child{filter:brightness(1.07)}.mss .bar .bt4{animation:nod 1.2s infinite}.mss .bw0{height:54px;overflow:visible}.mss .bw0 .bar{font:12px/14px Galmuri11,\"DotGothic16\",\"Noto Sans CJK JP\"}.mss .bck.dy{background-position:0 -150px}.mss .bt8{text-shadow:none}.mss .ppr{display:block}.mss .ppr:hover>img:first-child{filter:brightness(1.04)}.mss .cl3{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;-webkit-line-clamp:3}.mss .s1 .cl3{-webkit-line-clamp:1}.mss .s2 .cl3{-webkit-line-clamp:2}.mss .hw.t.s3{font-size:13px;line-height:12px;letter-spacing:-.3px}.mss .cfull{position:absolute;left:-4px;bottom:84px;width:200px;padding:8px 10px;background:#fff;box-shadow:0 0 0 2px #2b2420,2px 3px 0 1px #1e1815;font:16px/17px \"Nanum Pen Script\",\"Klee One\";color:#2b2420;text-align:left;white-space:normal;word-break:keep-all;z-index:5;animation:pop .2s steps(4) both}.mss .cfull:after{content:\"\";position:absolute;left:30px;bottom:-7px;width:10px;height:10px;background:#fff;box-shadow:2px 2px 0 0 #2b2420;transform:rotate(45deg)}@media (prefers-reduced-motion:reduce){.mss .sky{animation:none!important;transform:none!important}}.mss .lcd .sg,.mss .lcd.lg .sg{color:#fff;text-shadow:1px 0 #fff;font-weight:400}.mss .lcd .sg .tki{padding-right:1px}.mss .lcd .ar,.mss .lcd.lg .ar{color:#7cc4b4;text-shadow:none}.mss .lcd .sg,.mss .lcd.lg .sg{font:800 13px/15px \"M PLUS Rounded 1c\",\"Noto Sans KR\",sans-serif;color:#fff;text-shadow:none;-webkit-font-smoothing:auto;top:4px}.mss .lcd.lg .sg{font-size:15px;line-height:17px;top:5px}.mss .lcd .ar{top:21px}.mss .lcd.lg .ar{top:24px}.mss .bsg .sg{top:6px!important}.mss .bsg .ar{top:23px!important}.mss .lcd .tk2 span{color:inherit;font:inherit;position:static;top:auto}.mss .sy p,.mss .sy .sm0{color:#2b2420}.mss .endl{color:#77604c}.mss .hh{color:#1c7860}.mss .st.on span{color:#1c7860}.mss .ep{color:#2b2420!important}.mss .tt{color:#2b2420}.mss .bw0{height:72px}.mss .bar{height:60px}.mss .clk{position:absolute}.mss .bar .plate{z-index:1}.mss .bar .plate b{font-size:12px}.mss .bs{left:116px!important;top:8px!important}.mss .bpg{position:absolute;left:54px;top:35px;display:flex;align-items:flex-end;gap:1px;height:12px}.mss .bpg b{font:10px/10px Galmuri9;margin-right:4px;color:#6f5b49}.mss .pnow{animation:on 1.2s steps(1) infinite}.mss .bdc{position:absolute;top:8px;display:grid;gap:4px}.mss .bdc .cp{position:relative}.mss .bsg .sg{left:26px!important;right:28px!important;top:6px!important}.mss .bsg .ar{left:26px!important;right:28px!important;top:24px!important}.mss .eq2{position:absolute;right:9px;top:15px;height:12px;display:flex;align-items:flex-end;gap:2px}.mss .eq2 i{width:2px;height:var(--h);background:#ffd84d;animation:eq2 .9s steps(3) infinite}.mss .eq2 i:nth-child(2n){background:#7fe0c6}@keyframes eq2{0%{height:var(--h)}33%{height:3px}66%{height:11px}100%{height:var(--h)}}.mss .unf{position:absolute;left:50%;top:58px;margin-left:-38px;width:76px;height:20px;display:flex;align-items:center;justify-content:center;gap:5px;color:#fff;font:700 12px/14px Galmuri11;text-shadow:0 1px #a53a63;isolation:isolate;padding-bottom:2px}.mss .unf .bf{z-index:-1}.mss .bar .bt4{display:none}@media (prefers-reduced-motion:reduce){.mss .pnow{animation:none}}.mss .lcd .eq2{position:absolute;right:9px;top:15px}.mss .bw0{height:80px}.mss .lcd .eq2{left:auto!important;right:10px!important;top:15px!important}.mss .skr{display:block;animation:pop .22s steps(4) both}.mss .skr .hd{right:-7px;bottom:-8px}.mss .skr:active{transform:translateY(2px)}.mss .skr:hover>img:first-child{filter:brightness(1.03)}.mss .skg{animation:stmp .28s steps(5) both}.mss .skd b{position:absolute;left:74px;top:13px;font-weight:700}.mss .skd p{position:absolute;left:74px;right:12px;top:31px;line-height:16px;word-break:keep-all}.mss .skn{position:absolute;right:11px;top:10px;font:400 15px/16px Galmuri14;text-shadow:1px 0 currentColor;color:#d02560}.mss .skn em{font:12px/14px Galmuri11;text-shadow:none;color:#77604c;margin-left:2px}.mss .fv,.mss .tdt,.mss .plt,.mss .mt,.mss .sbt{position:relative!important;flex:1;min-width:0;left:auto;top:auto}.mss .fl p{min-width:0}.mss .td p{min-width:0}.mss .td p>span:not(.tk2){display:none}.mss .pl p{min-width:0}.mss .pl p .tk2{margin-right:4px}.mss .me p{right:10px}.mss .me .mt{display:block;width:100%}.mss .me .mt0{color:#77604c}.mss .pol.blank{filter:grayscale(1) brightness(1.18);opacity:.75}.mss .sb .sbt{display:block}.mss .pth{justify-content:space-between}.mss .pth>img{flex:none}.mss .tap{position:absolute;background:none;border:0;padding:0;cursor:pointer;z-index:1}.mss .hop1{animation:hop .3s steps(3)}.mss .zz{animation:nod 1.6s steps(2) infinite}.mss .ovl{position:absolute;inset:0;background:#a9b9c9;opacity:.62}.mss .snowy{position:absolute;inset:0;background:radial-gradient(#fff 1.2px,transparent 1.6px) 6px 4px/40px 44px,radial-gradient(#fff 1px,transparent 1.4px) 24px 26px/56px 50px;animation:snw 3.2s steps(16) infinite}@keyframes snw{to{background-position:-6px 48px,14px 76px}}.mss .rn.sn{background:radial-gradient(#fff 1px,transparent 1.3px) 2px 2px/9px 9px;animation:snw2 2s steps(8) infinite}@keyframes snw2{to{background-position:0 11px}}.mss .cmdn{margin-left:6px;font-weight:400;color:#77604c}.mss .scr small,.mss .scm small{position:absolute;left:10px;top:9px;color:#77604c}.mss .scr b{position:absolute;left:10px;top:29px;font:400 15px/18px Galmuri14;text-shadow:1px 0 currentColor;display:flex;align-items:baseline;gap:6px}.mss .scr em{font:400 15px/18px Galmuri14;color:#d02560}.mss .scm p{position:absolute;left:10px;right:10px;top:28px;line-height:16px;word-break:keep-all}.mss .mini{display:flex;justify-content:flex-end;align-items:center;gap:6px;margin:8px auto;font:12px/14px Galmuri11,\"DotGothic16\",sans-serif;color:#2b2420;-webkit-font-smoothing:none}.mss .mini .mn{gap:5px}.mss .mini .mn span{color:#6f5b49}.mss .mnb{position:relative;width:20px;height:23px;flex:none}.mss .mnb:active{transform:translateY(2px)}.mss .bti .sg{font:400 15px/17px \"Jua\",Galmuri11,sans-serif!important;top:4px!important}.mss .bti .ar{top:24px!important}.mss .pl .k span,.mss .td .x span{opacity:.62}.mss .pl .k span span,.mss .td .x span span{opacity:1}.mss .td .none{display:block;color:#77604c;text-align:center;margin-top:21px}.mss .endl img{filter:brightness(.42)}.mss .sy .sm0.sm1{font:12px/16px Galmuri11,\"DotGothic16\",sans-serif;top:18px}.mss .sy .dimt{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.mss .hit::after{content:\"\";position:absolute;inset:-10px;z-index:3}.mss .tb .hit::after{inset:-14px -3px -9px}.mss .fold.hit::after{inset:-9px -14px -5px}.mss .tkb.hit::after{inset:-8px -3px -5px}.mss .go.hit::after{inset:-9px -12px -9px}.mss .tag.w:not(.go),.mss .pth .n{color:#2b2420;text-shadow:none}.mss .bb .w,.mss .go.w,.mss .fold,.mss .unf{text-shadow:1px 0 #2b2420,-1px 0 #2b2420,0 1px #2b2420,0 -1px #2b2420,1px 1px #2b2420,-1px 1px #2b2420,1px -1px #2b2420,-1px -1px #2b2420!important}.mss .tkb .tll.mid{left:50%!important;margin-left:-4px}.mss .phs{position:absolute;inset:7px 7px 9px;overflow:hidden;box-shadow:0 0 0 1px #2b2420;background:#fff}.mss .phf{position:absolute;inset:0;background-size:4px 100%}.mss .pht{position:absolute;left:0;right:0;top:0;height:20px;padding:0 7px;display:flex;align-items:center;gap:5px;background:#fffaf3;box-shadow:0 1px #2b2420;font:12px/14px Galmuri11,\"DotGothic16\",sans-serif}.mss .pht span{margin-left:-1px;color:#c62d5f}.mss .pht b{margin-right:auto}.mss .cd{left:1px}.mss .cw{left:25px}.mss .st span{font:10px/12px Galmuri9,\"DotGothic16\",sans-serif;margin-top:5px}.mss .st.on span{font-weight:400}.mss .tt{right:40px}.mss .inl,.mss .inr,.mss .bb.wk,.mss .dck,.mss .mch{filter:drop-shadow(0 2px 0 rgba(43,36,32,.42))}.mss .dk .bt>img:first-child{filter:drop-shadow(0 2px 0 rgba(43,36,32,.42))}.mss .dk .bt b{filter:drop-shadow(0 1px 0 rgba(43,36,32,.6))}.mss .tl2{box-shadow:0 0 0 2px #2b2420,0 4px 0 0 rgba(43,36,32,.42)!important}.mss .tkb{filter:drop-shadow(0 2px 0 #b8446c) drop-shadow(0 1px 0 #2b2420)}.mss .tkb:active{filter:none;transform:translateY(3px)}.mss .sph{position:absolute;left:112px;top:18px;width:132px;height:24px;display:flex;align-items:center;gap:6px;padding:0 12px 1px 10px;isolation:isolate}.mss .sph em{width:16px;height:16px;border-radius:50%;background:#f58db0;box-shadow:0 0 0 1px #2b2420;display:grid;place-items:center;font:700 12px/12px Galmuri11;color:#fff;text-shadow:0 1px #a53a63}.mss .sph b{flex:1;text-align:center;font-weight:700;white-space:nowrap}.mss .stm{position:absolute;left:146px;top:76px;width:170px;height:58px;display:flex;align-items:center;font-family:\"Nanum Pen Script\",\"Klee One\";word-break:keep-all}.mss .stm{text-wrap:balance}.mss .stm.s1{font-size:21px;line-height:22px}.mss .stm.s2{font-size:18px;line-height:20px}.mss .stm.s3{font-size:16px;line-height:18px}.mss .sfr{position:absolute;left:6px;top:166px;width:344px;height:64px;isolation:isolate}.mss .scd{position:absolute;left:12px;top:12px;width:294px;height:44px;padding:12px 10px 2px;display:flex;align-items:center;isolation:isolate}.mss .sct{position:absolute;left:20px;top:3px;z-index:2}.mss .scd p{line-height:15px;word-break:keep-all;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.mss .stm.none,.mss .scd .none{color:#857058}.mss .env{animation:pop .2s steps(4) both}.mss .tt{font-size:13px}.mss .cp.dl b{color:#d02560}.mss .cp.rs b{color:#27739a}.mss .bpg{gap:0}.mss .bpg img+img{margin-left:-1px}.mss .sph{padding:0 12px 0 6px}.mss .sph em{box-shadow:0 0 0 1px #2b2420,0 1px 0 1px #2b2420}.mss .snt{animation:pol .4s .2s steps(6) both}";