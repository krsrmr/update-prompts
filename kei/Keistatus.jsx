// 필요 훅: useState (react)
// 시노하라 케이 상태창 (약식) — 지방 로컬선의 낡은 종이 승차권 모양
// 앞면(늘 보임): 날짜·시각·날씨·위치·상황·복장 / 뒷면(펼침): 소지품·최근

function Keistatus(props = {}) {
  const p = props || {};
  const H = ksHooks();
  const useS = H.s || ((v) => [v, () => {}]);

  const date = ksVal(p.date, "-");
  const time = ksVal(p.time, "");
  const weather = ksVal(p.weather, "");
  const place = ksVal(p.place, "-");
  const scene = ksVal(p.scene, "-");
  const keiWear = ksVal(p.keiWear, "-");
  const userWear = ksVal(p.userWear, "-");
  const items = ksVal(p.items, "");
  const recent = ksList(p.recent).slice(-3);

  const [open, setOpen] = useS(false);
  const no = ksSerial(date + time + place);

  return (
    <div className="ks-root">
      <style>{KS_CSS}</style>
      <div className="ks-ticket">
        <div className="ks-stripe" />
        <div className="ks-head">
          <span className="ks-line">秋田 · 로컬선 · 普通</span>
          <span className="ks-no">No. {no}</span>
        </div>

        <div className="ks-main">
          <div className="ks-placebox">
            <div className="ks-label">現在地</div>
            <div className="ks-place">{place}</div>
            {weather ? <div className="ks-weather">{weather}</div> : null}
          </div>
          <div className="ks-stamp">
            <div className="ks-stamp-date">{date}</div>
            {time ? <div className="ks-stamp-time">{time}</div> : null}
          </div>
        </div>

        <div className="ks-perf" />

        <div className="ks-row">
          <span className="ks-label">상황</span>
          <span className="ks-text">{scene}</span>
        </div>
        <div className="ks-row">
          <span className="ks-label">케이</span>
          <span className="ks-text">{keiWear}</span>
        </div>
        <div className="ks-row">
          <span className="ks-label">당신</span>
          <span className="ks-text">{userWear}</span>
        </div>

        <button className="ks-toggle" onClick={() => setOpen(!open)}>
          {open ? "뒷면 접기 ▲" : "뒷면 보기 ▼"}
        </button>
      </div>

      {open ? (
        <div className="ks-back">
          <div className="ks-back-title">裏面 · 메모</div>
          <div className="ks-memo">
            <span className="ks-label">소지품</span>
            <span className="ks-text">{items || "-"}</span>
          </div>
          <div className="ks-memo ks-memo-col">
            <span className="ks-label">최근</span>
            {recent.length ? (
              recent.map((r, i) => (
                <span key={i} className="ks-recent">
                  · {r}
                </span>
              ))
            ) : (
              <span className="ks-text">-</span>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ksHooks() {
  const R = typeof React !== "undefined" && React ? React : {};
  return { s: R.useState || (typeof useState === "function" ? useState : null) };
}

function ksVal(v, d) {
  if (v === undefined || v === null) return d;
  const s = String(v).trim();
  return s === "" || s === "undefined" || s === "null" ? d : s;
}

function ksList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  if (v === undefined || v === null) return [];
  return String(v)
    .split(/\s*\|\s*|\n/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function ksSerial(s) {
  let h = 7;
  const str = String(s || "");
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000;
  return String(h).padStart(5, "0");
}

const KS_CSS = `
.ks-root{width:100%;max-width:520px;margin:12px auto 4px;font-family:"Noto Serif KR","Hiragino Mincho ProN","Yu Mincho",serif;color:#2b2824;}
.ks-ticket{position:relative;background:#eee5cf;border-radius:6px;padding:14px 16px 10px 22px;box-shadow:0 1px 0 #d6c9a8 inset,0 2px 6px rgba(0,0,0,.25);overflow:hidden;}
.ks-ticket:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(120,100,60,.035) 0 2px,transparent 2px 4px);pointer-events:none;}
.ks-stripe{position:absolute;left:0;top:0;bottom:0;width:8px;background:#a8392c;}
.ks-head{display:flex;justify-content:space-between;align-items:baseline;font-size:11px;letter-spacing:.08em;color:#6d6252;margin-bottom:8px;}
.ks-no{font-family:"Courier New",monospace;}
.ks-main{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;}
.ks-placebox{min-width:0;}
.ks-label{font-size:10.5px;letter-spacing:.12em;color:#8a7d68;flex-shrink:0;width:42px;}
.ks-place{font-size:19px;font-weight:700;line-height:1.3;margin-top:2px;word-break:keep-all;}
.ks-weather{font-size:12px;color:#5a5144;margin-top:3px;}
.ks-stamp{flex-shrink:0;border:2px solid #5d4c8c;color:#5d4c8c;border-radius:50%;width:84px;height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;transform:rotate(-8deg);opacity:.82;font-family:"Courier New",monospace;line-height:1.25;padding:4px;box-sizing:border-box;}
.ks-stamp-date{font-size:11px;font-weight:700;word-break:keep-all;}
.ks-stamp-time{font-size:10px;margin-top:2px;word-break:keep-all;}
.ks-perf{border-top:2px dotted #b9ab8c;margin:10px -16px 8px -22px;}
.ks-row{display:flex;gap:8px;align-items:baseline;padding:3px 0;}
.ks-text{font-size:13px;line-height:1.5;word-break:keep-all;}
.ks-toggle{display:block;margin:8px 0 0 auto;background:none;border:none;color:#8a7d68;font-size:11px;letter-spacing:.06em;cursor:pointer;padding:2px 0;font-family:inherit;}
.ks-back{background:#2a2c30;color:#d8d2c4;border-radius:0 0 6px 6px;margin:-2px 6px 0;padding:12px 16px;box-shadow:0 2px 6px rgba(0,0,0,.3);}
.ks-back .ks-label{color:#8f8a80;}
.ks-back-title{font-size:10.5px;letter-spacing:.14em;color:#8f8a80;margin-bottom:8px;}
.ks-memo{display:flex;gap:8px;align-items:baseline;padding:3px 0;}
.ks-memo-col{flex-direction:column;gap:2px;}
.ks-recent{font-size:12.5px;line-height:1.55;}
`;
