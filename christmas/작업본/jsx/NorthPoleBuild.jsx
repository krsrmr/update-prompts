function NorthPoleBuild({
  seed = "3197",
  date = "12/16",
  ptn = "",
  goal = "",
}) {
  // 칸|이름|설명|이름 조각|그림  (그림은 첫판용 이모지, 나중에 이미지 주소로 바꿔 끼운다)
  const RAW = `형태|벨벳 초커|목에 딱 맞게 감기는 부드러운 검정 목걸이|초커|📿
형태|뿔 모양 스틱|손에 쥐기 좋게 휘어진 매끈한 곡선 막대|스틱|🪄
형태|깃털 브러시|끝이 보송하게 퍼져 피부를 스치는 얇은 솔|브러시|🪶
형태|실리콘 슬라임|말랑하게 늘어나고 피부에 감기는 반투명 젤리|슬라임|🫧
형태|미니 캡슐|주머니에 쏙 들어가는 매끈한 알약 모양 기기|캡슐|💊
형태|실크 안대|시야를 가리고 촉각을 예민하게 만드는 안대|안대|🙈
형태|날개형 클립|옷깃이나 머리에 가볍게 꽂는 작은 집게|클립|📎
형태|미니 향수병|한 손에 쏙 들어오는 투명 유리 스프레이|향수병|🧴
형태|스마트 반지|애○ 감성으로 매끈하게 뽑은 커플링형 기기|반지|💍
형태|눈사람 키링|가방에 달고 다니기 좋은 말랑한 열쇠고리|키링|⛄
형태|고백 손수건|슬쩍 건네주기 좋은 부드러운 자수 손수건|손수건|🎀
형태|하트 손난로|두 손으로 감싸 쥐기 좋은 조약돌형 기기|손난로|💗
작동|심박 연동 진동|맥박이 빨라질수록 5단계로 강하게 떨린다|심박 진동|💓
작동|리모컨 원격 진동|상대가 버튼을 누를 때마다 강하게 울린다|원격 진동|📳
작동|접촉 체온 발열|피부가 닿으면 체온보다 살짝 뜨거워진다|체온 발열|🔥
작동|한숨 감지 전류|한숨이나 신음이 들리면 찌릿한 전류가 흐른다|찌릿 전류|⚡
작동|밀착 자동 조임|몸이 가까워질수록 닿은 부위를 부드럽게 조인다|자동 조임|🌀
작동|거짓말 감지 흡입|본심을 숨기면 피부에 착 달라붙어 빨아들인다|거짓말 흡입|👄
작동|3초 시선 페로몬|3초 이상 눈이 마주치면 달콤한 향을 뿜는다|시선 페로몬|👀
작동|침묵 감지 브금|어색한 정적이 5초 흐르면 로맨틱한 곡이 나온다|침묵 브금|🎵
작동|이름 부르면 발광|좋아하는 사람 이름을 부르면 은은하게 빛난다|이름 발광|✨
작동|질투 감지 자석|딴사람을 쳐다보면 상대를 향해 강하게 끌린다|질투 자석|🧲
작동|취기 감지 녹음|술기운이 오르면 속마음을 녹음해 들려준다|취기 녹음|🎙️
작동|거리 연동 조명|두 사람이 1m 안으로 붙으면 주변을 밝힌다|밀착 조명|💡
노림수|단둘이 갇힘|문이 잠기거나 엘리베이터가 멈춰 둘만 남는다||🛗
노림수|초밀착 유도|좁은 공간에 몰려 숨결이 닿을 만큼 붙게 한다||🚇
노림수|옷깃 풀어헤침|단추나 리본이 절묘하게 풀려 시선을 끈다||👔
노림수|막차 놓치기|교통편이 딱 끊겨 오늘 밤 같이 있게 만든다||🚉
노림수|감각 증폭|작은 스침도 짜릿하게 느끼도록 예민하게 만든다||🌡️
노림수|본심 털어놓기|이성이 느슨해져 숨긴 욕망을 솔직히 말하게 한다||🍷
노림수|우연히 부딪힘|모퉁이에서 톡 부딪혀 자연스럽게 대화를 튼다||💥
노림수|대신 고백하기|망설이는 순간 대신 속마음을 크게 외쳐 준다||📢
노림수|질투심 유발|묘한 오해를 만들어 상대가 안절부절못하게 한다||😤
노림수|갑작스런 소나기|맑은 하늘에 비를 내려 우산을 같이 쓰게 한다||🌧️
노림수|손등 스치기|물건을 건넬 때 손가락이 꼭 닿게 각도를 맞춘다||🤝
노림수|분위기 반전|썰렁한 공기를 순식간에 설레는 무드로 바꾼다||🌙
덤|완전 방수 처리|땀이나 물에 흠뻑 젖어도 멀쩡히 작동한다|방수 에디션|💧
덤|과열 시 신음|너무 오래 쓰면 기기가 대신 야릇한 한숨을 쉰다|한숨 에디션|😮‍💨
덤|체온 자국 남김|닿은 자리에 10분간 발그레한 온기가 남는다|온기 에디션|♨️
덤|야광 하트 각인|어두워지면 피부에 분홍색 하트 무늬가 비친다|야광 에디션|🌟
덤|감사관 과열 알림|수위가 넘어가면 루프 단말기로 경고가 뜬다|감사 에디션|🚨
덤|요정 가루 세척|사용이 끝나면 요정 가루로 알아서 깨끗이 닦인다|세척 에디션|🧚
덤|눈꽃 LED 발광|작동할 때마다 은은한 분홍 눈꽃 빛이 반짝인다|눈꽃 에디션|❄️
덤|최고 출력 캐럴|출력이 최대치에 달하면 징글벨이 작게 울린다|캐럴 에디션|🔔
덤|시나몬 향기|쓸수록 개발 실장 취향의 알싸한 향이 퍼진다|시나몬 에디션|🍂
덤|산타 웃음소리|전원을 끌 때마다 호호호 하는 웃음이 흘러나온다|산타 에디션|🎅
덤|루돌프 코 점등|부끄러워질수록 기기 끝부분이 빨갛게 빛난다|루돌프 에디션|🔴
덤|쿠○ 새벽 재배송|고장 나면 다음 날 새벽 문 앞에 새것이 놓인다|새벽 에디션|📦`;

  const SLOTS = ["형태", "작동", "노림수", "덤"];
  const SALT = { 형태: 0x9e3779b1, 작동: 0x85ebca6b, 노림수: 0xc2b2ae35, 덤: 0x27d4eb2f };
  const PER_DAY = 5;
  const NPCS = [
    { id: "noel", name: "노엘" },
    { id: "don", name: "도너" },
    { id: "holly", name: "홀리" },
    { id: "cin", name: "시나몬" },
    { id: "rup", name: "루프" },
  ];
  const josa = (w, a, b) => {
    const c = w.charCodeAt(w.length - 1) - 0xac00;
    return c >= 0 && c % 28 !== 0 ? a : b;
  };
  const ga = (w) => w + josa(w, "이", "가");

  const parts = useMemo(() => {
    const all = RAW.split("\n").map((line) => {
      const [slot, name, desc, frag, pic] = line.split("|");
      return { slot, name, desc, frag, pic };
    });
    const base = parseInt(seed, 10) || 1234;
    const out = {};
    SLOTS.forEach((slot) => {
      const a = all.filter((p) => p.slot === slot);
      let x = (base ^ SALT[slot]) >>> 0;
      for (let i = a.length - 1; i > 0; i--) {
        x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
        const j = x % (i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      out[slot] = a.slice(0, PER_DAY);
    });
    return out;
  }, [seed]);

  const fixed = NPCS.find((n) => n.id === ptn) || null;
  const [partner, setPartner] = useState(fixed);
  const [mode, setMode] = useState("build");
  const [tab, setTab] = useState("형태");
  const [pick, setPick] = useState({ 형태: null, 작동: null, 노림수: null, 덤: null });
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  const chosen = (slot) => (pick[slot] === null ? null : parts[slot][pick[slot]]);
  const allPicked = SLOTS.every((s) => pick[s] !== null);
  const productName = [chosen("작동"), chosen("형태"), chosen("덤")]
    .filter(Boolean)
    .map((p) => p.frag)
    .join(" ");

  const sentence = !partner
    ? "먼저 오늘 같이 할 담당을 고르세요"
    : mode === "build"
    ? `내가 조립한다 · 옆에서 ${ga(partner.name)} 돕는다`
    : `${partner.name}에게 맡긴다 · 나는 옆에서 본다`;

  const ready = partner && (mode === "delegate" || allPicked);

  const choose = (i) => {
    if (sent) return;
    setPick({ ...pick, [tab]: i });
    const next = SLOTS[SLOTS.indexOf(tab) + 1];
    if (next && pick[next] === null) setTab(next);
  };

  const send = () => {
    if (!ready || sent) return;
    setSent(true);
    const head = note.trim() ? [note.trim(), ""] : [];
    const setPtn = fixed ? [] : [`[OOC: 이 건의 담당은 ${partner.name}. 상태창 ptn을 ${partner.id}로 적는다.]`];
    const aim = goal.trim() ? [`[OOC: 이번 과제: ${goal.trim()}]`] : [];
    if (mode === "build") {
      const f = chosen("형태"), m = chosen("작동"), b = chosen("노림수"), x = chosen("덤");
      sendMessage(
        [
          ...head,
          `!조립: ${f.name} | ${m.name} | ${b.name} | ${x.name} → ${productName}`,
          `[OOC: 조립 실행. ${sentence}. 아래 네 부품을 빼거나 바꾸거나 더하지 말고 그대로 합친다. 완성품 이름은 「${productName}」.]`,
          ...setPtn,
          ...aim,
          `- 형태 · ${f.name}: ${f.desc}`,
          `- 작동 · ${m.name}: ${m.desc}`,
          `- 노림수 · ${b.name}: ${b.desc}`,
          `- 덤 · ${x.name}: ${x.desc}`,
          `[OOC: 부품마다 어떻게 붙고 움직이는지 장면 속 구체적인 순간 하나씩으로 보여 준다. 아직 써 보지 않고, 완성품을 손에 든 순간에 멈춘다. 응답 끝, 상태창 태그 바로 위에 갈림길 카드 NorthPoleGo(item="${productName}", ptn="${partner.id}")를 출력한다.]`,
        ].join("\n")
      );
    } else {
      const list = SLOTS.map((s) => `- ${s}: ${parts[s].map((p) => p.name).join(", ")}`);
      sendMessage(
        [
          ...head,
          `!위임: ${partner.name}`,
          `[OOC: 위임 실행. ${sentence}. ${ga(partner.name)} 자기 성향대로 형태·작동·노림수·덤 네 칸에서 하나씩 골라 조립하고, 고른 이유가 ${partner.name}답게 드러난다. 완성품 이름도 ${ga(partner.name)} 붙인다. 오늘 입고된 부품 안에서만 고른다.]`,
          ...setPtn,
          ...aim,
          ...list,
          `[OOC: 고른 네 부품과 완성품 이름을 장면 안에서 분명히 밝히고, 아직 써 보지 않은 채 완성품을 손에 든 순간에 멈춘다. 응답 끝, 상태창 태그 바로 위에 갈림길 카드 NorthPoleGo(item="(완성품 이름)", ptn="${partner.id}")를 출력한다.]`,
        ].join("\n")
      );
    }
  };

  const bg = chosen("노림수");
  const shape = chosen("형태");
  const motion = chosen("작동");
  const extra = chosen("덤");

  return (
    <Card className="w-full max-w-md border-pink-700/40 bg-zinc-950 text-zinc-100 text-xs">
      <CardHeader className="py-2.5 px-3 border-b border-zinc-800">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">시제품 조립대</CardTitle>
          <Badge variant="outline" className="text-[10px] border-pink-600/60 text-pink-300">
            {date} 입고 부품
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-3 space-y-3">
        {goal.trim() && (
          <div className="rounded border border-pink-800/60 bg-pink-950/30 px-2.5 py-2 space-y-0.5">
            <div className="text-[10px] font-semibold text-pink-300">🎯 이번 과제</div>
            <div className="text-[12px] leading-snug text-zinc-100">{goal}</div>
          </div>
        )}
        {fixed ? (
          <div className="text-[11px] text-zinc-300">
            오늘 담당: <b className="text-pink-200">{fixed.name}</b>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="text-[10px] text-zinc-400">오늘 같이 할 담당</div>
            <div className="flex gap-1">
              {NPCS.map((n) => (
                <Button
                  key={n.id}
                  size="sm"
                  variant={partner && partner.id === n.id ? "default" : "outline"}
                  className="h-6 px-1 text-[10px] flex-1"
                  disabled={sent}
                  onClick={() => setPartner(n)}
                >
                  {n.name}
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-1">
          <Button
            size="sm"
            variant={mode === "build" ? "default" : "outline"}
            className="h-7 text-[11px] flex-1"
            disabled={sent}
            onClick={() => setMode("build")}
          >
            내가 조립
          </Button>
          <Button
            size="sm"
            variant={mode === "delegate" ? "default" : "outline"}
            className="h-7 text-[11px] flex-1"
            disabled={sent}
            onClick={() => setMode("delegate")}
          >
            담당에게 맡기기
          </Button>
        </div>

        <div className="text-center text-[11px] text-pink-200 bg-pink-950/30 border border-pink-900/50 rounded py-1.5">
          {sentence}
        </div>

        {mode === "build" && (
          <>
            <div className="flex gap-3">
              <div className="relative w-28 h-28 shrink-0 rounded-lg bg-zinc-900 border border-zinc-700 overflow-hidden flex items-center justify-center">
                {bg && <div className="absolute inset-0 flex items-center justify-center text-6xl opacity-20">{bg.pic}</div>}
                <div
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center text-4xl ${
                    motion ? "ring-2 ring-pink-400/80 shadow-lg shadow-pink-500/30" : ""
                  }`}
                >
                  {shape ? shape.pic : <span className="text-zinc-600 text-sm">형태</span>}
                </div>
                {motion && <div className="absolute bottom-1 left-1 text-lg">{motion.pic}</div>}
                {extra && <div className="absolute top-1 right-1 text-lg">{extra.pic}</div>}
              </div>
              <div className="flex-1 space-y-1">
                <div className="text-[10px] text-zinc-400">제품명</div>
                <div className="text-sm font-semibold text-pink-200 min-h-[20px]">{productName || "—"}</div>
                {SLOTS.map((s) => (
                  <div key={s} className="text-[10px] text-zinc-400">
                    {s}: <span className="text-zinc-200">{chosen(s) ? chosen(s).name : "—"}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-1">
              {SLOTS.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={tab === s ? "default" : "outline"}
                  className="h-6 px-2 text-[11px] flex-1"
                  onClick={() => setTab(s)}
                >
                  {s}
                  {pick[s] !== null ? " ✓" : ""}
                </Button>
              ))}
            </div>

            <div className="space-y-1">
              {parts[tab].map((p, i) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => choose(i)}
                  className={`w-full text-left flex items-start gap-2 rounded px-2 py-1.5 border ${
                    pick[tab] === i ? "border-pink-500 bg-pink-950/40" : "border-zinc-800 bg-zinc-900/60"
                  }`}
                >
                  <span className="text-base leading-none pt-0.5">{p.pic}</span>
                  <span>
                    <span className="block text-zinc-100">{p.name}</span>
                    <span className="block text-[10px] text-zinc-400">{p.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={sent}
          rows={3}
          placeholder="같이 보낼 내 행동·대사 (비워 둬도 됨)"
          className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 resize-none"
        />

        <Button className="w-full h-8 text-xs" disabled={!ready || sent} onClick={send}>
          {sent
            ? "전송됨"
            : !partner
            ? "담당을 먼저 고르세요"
            : mode === "delegate"
            ? `${partner.name}에게 맡기기`
            : allPicked
            ? `완성: ${productName}`
            : "네 칸을 다 고르면 완성"}
        </Button>
      </CardContent>
    </Card>
  );
}
