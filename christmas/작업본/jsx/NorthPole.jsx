function NorthPole({
  turn = "1",
  date = "12/16",
  time = "08:52",
  yr = "1",
  mode = "기본",
  fav = "",
  here = "office",
  char = "",
  met = "",
  loc = "",
  aff = "noel:0|don:0|holly:0|cin:0|rup:0",
  stg = "noel:a|don:a|holly:a|cin:a|rup:a",
  mail = "3|0",
  ok = "0",
  coin = "0",
  ptn = "",
  seed = "3197",
  flag = "",
}) {
  const [open, setOpen] = useState(false);
  const [mapByNpc, setMapByNpc] = useState(false);
  const [jumpDate, setJumpDate] = useState("12/25");

  const NPCS = [
    { id: "noel", code: "c_noel", name: "노엘", role: "부서장", def: ["boss", "roof", "boss", "pub", "dorm"] },
    { id: "don", code: "c_don", name: "도너", role: "대리", def: ["office", "cafe", "hangar", "hangar", "dorm"] },
    { id: "holly", code: "c_holly", name: "홀리", role: "과장", def: ["office", "office", "ctrl", "office", "dorm"] },
    { id: "cin", code: "c_cin", name: "시나몬", role: "실장", def: ["lab", "lab", "lab", "lab", "lab"] },
    { id: "rup", code: "c_rup", name: "루프", role: "감사", def: ["office", "roof", "pantry", "roof", "dorm"] },
  ];

  const PLACES = {
    office: "부서 사무실", boss: "부서장실", lab: "개발실", ctrl: "관제실",
    hangar: "썰매 격납고", roof: "옥상 흡연 구역", pantry: "탕비실",
    cafe: "사내 식당", pub: "루돌프 포차", dorm: "직원 기숙사",
  };

  const SLOTS = ["오전", "점심", "오후", "퇴근 후", "심야"];

  const slotIdx = useMemo(() => {
    const [h, m] = String(time).split(":").map((n) => parseInt(n, 10) || 0);
    const t = h * 60 + m;
    if (t >= 510 && t < 720) return 0;
    if (t >= 720 && t < 780) return 1;
    if (t >= 780 && t < 1080) return 2;
    if (t >= 1080 && t < 1380) return 3;
    return 4;
  }, [time]);

  const affMap = useMemo(() => {
    const out = {};
    String(aff).split("|").forEach((p) => {
      const [k, v] = p.split(":");
      if (k) out[k] = Math.min(100, Math.max(-50, parseInt(v, 10) || 0));
    });
    return out;
  }, [aff]);

  const stgMap = useMemo(() => {
    const out = {};
    String(stg).split("|").forEach((p) => {
      const [k, v] = p.split(":");
      if (k && /^[abcd]$/i.test(String(v).trim())) out[k] = String(v).trim().toUpperCase();
    });
    return out;
  }, [stg]);

  const locMap = useMemo(() => {
    const ov = {};
    String(loc).split("|").forEach((p) => {
      const [k, v] = p.split(":");
      if (k && v) ov[k] = v;
    });
    const res = {};
    NPCS.forEach((n) => { res[n.id] = ov[n.id] || n.def[slotIdx]; });
    return res;
  }, [loc, slotIdx]);

  const activeCodes = useMemo(() => {
    const s = new Set(String(char).split("|").slice(1));
    if (s.has("c_alb")) s.add("c_cin");
    return s;
  }, [char]);
  const metSet = useMemo(() => new Set(String(met).split("|").filter(Boolean)), [met]);
  const [mailTotalRaw, mailDoneRaw] = String(mail).split("|");
  const mailTotal = parseInt(mailTotalRaw, 10) || 3;
  const mailDone = new Set(String(mailDoneRaw || "").split("").filter((d) => d >= "1" && d <= "3")).size;
  const favCode = fav === "c_alb" ? "c_cin" : fav;
  const favNpc = NPCS.find((n) => n.code === favCode);
  const ptnNpc = NPCS.find((n) => n.id === ptn);
  const stageOf = (v) => (v >= 60 ? "D" : v >= 30 ? "C" : v >= 10 ? "B" : "A");

  return (
    <Card className="w-full max-w-md border-red-900/40 bg-zinc-950 text-zinc-100 text-xs">
      <div
        className="flex items-center justify-between gap-2 px-3 py-2 cursor-pointer select-none"
        onClick={() => setOpen(!open)}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="destructive" className="text-[10px] px-1.5 py-0">{yr}년차 {date}</Badge>
          <span className="flex items-center gap-0.5 text-zinc-300"><Clock className="w-3 h-3" /> {time}</span>
          <span className="flex items-center gap-0.5 text-amber-300"><MapPin className="w-3 h-3" /> {PLACES[here] || here}</span>
          {ptnNpc && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-zinc-700 text-zinc-300">
              과제 중 · {ptnNpc.name}
            </Badge>
          )}
          {mode === "서사" && favNpc && (
            <Badge className="text-[10px] px-1.5 py-0 bg-rose-700">서사:{favNpc.name}</Badge>
          )}
        </div>
        <div className="flex items-center gap-1 text-zinc-400 shrink-0">
          <span className="text-amber-300 mr-1">🪙 {coin}</span>
          <Mail className="w-3 h-3" /> {mailDone}/{mailTotal}
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </div>

      {open && (
        <CardContent className="pt-0 px-3 pb-3 space-y-2">
          <Separator className="bg-zinc-800" />
          <div className="flex items-center justify-between text-[10px] text-zinc-400 px-0.5">
            <span>누적 <b className="text-zinc-200">{turn}턴</b> · 투하 <b className="text-zinc-200">{ok}건</b></span>
            {ptnNpc && <span>담당: <b className="text-amber-300">{ptnNpc.name}</b></span>}
            {mode === "서사" && (
              <Button size="sm" variant="outline" className="h-5 px-2 text-[10px]" onClick={() => sendMessage("!모드변경 [기본]")}>
                기본 모드
              </Button>
            )}
          </div>
          <Tabs defaultValue="status" className="w-full">
            <TabsList className="grid grid-cols-3 h-7 bg-zinc-900">
              <TabsTrigger value="status" className="text-[11px]">상태</TabsTrigger>
              <TabsTrigger value="map" className="text-[11px]">사내 지도</TabsTrigger>
              <TabsTrigger value="menu" className="text-[11px]">업무·메뉴</TabsTrigger>
            </TabsList>

            <TabsContent value="status" className="space-y-2 mt-2">
              {NPCS.map((n) => {
                const v = affMap[n.id] ?? 0;
                const st = stgMap[n.id] ?? stageOf(v);
                return (
                  <div key={n.id} className="space-y-1 bg-zinc-900/70 p-2 rounded">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold">{n.name}</span>
                        <span className="text-[10px] text-zinc-400">{n.role}</span>
                        {activeCodes.has(n.code) && <Badge className="text-[9px] px-1 py-0 bg-emerald-700">동석</Badge>}
                        {metSet.has(n.id) && <Badge variant="outline" className="text-[9px] px-1 py-0 border-amber-500 text-amber-300">1:1</Badge>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] flex items-center gap-0.5 ${v < 0 ? "text-sky-300" : "text-rose-300"}`}>
                          <Heart className="w-3 h-3" /> {v} · {st}단계
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 px-1.5 text-[10px] text-zinc-300"
                          onClick={() => sendMessage(`!모드변경 최애:${n.name} | [서사]`)}
                        >
                          서사
                        </Button>
                      </div>
                    </div>
                    <Progress value={Math.max(0, v)} className="h-1.5" />
                  </div>
                );
              })}
            </TabsContent>

            <TabsContent value="map" className="space-y-2 mt-2">
              <div className="flex items-center justify-between gap-1">
                <div className="flex gap-1 flex-wrap">
                  {SLOTS.map((s, i) => (
                    <Badge key={s} variant={i === slotIdx ? "destructive" : "outline"} className="text-[9px] px-1.5 py-0">{s}</Badge>
                  ))}
                </div>
                <Button size="sm" variant="outline" className="h-5 px-2 text-[10px]" onClick={() => setMapByNpc(!mapByNpc)}>
                  {mapByNpc ? "장소별" : "인물별"}
                </Button>
              </div>
              {mapByNpc ? (
                <div className="space-y-1">
                  {NPCS.map((n) => (
                    <div key={n.id} className="flex justify-between items-center bg-zinc-900/70 px-2 py-1.5 rounded">
                      <span><b>{n.name}</b> ({n.role})</span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-5 px-2 text-[10px]"
                        onClick={() => sendMessage(`*${PLACES[locMap[n.id]] || locMap[n.id]}(으)로 이동한다.*`)}
                      >
                        {PLACES[locMap[n.id]] || locMap[n.id]} 가기
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.entries(PLACES).map(([pid, pname]) => {
                    const hereNpcs = NPCS.filter((n) => locMap[n.id] === pid);
                    return (
                      <Button
                        key={pid}
                        variant={here === pid ? "secondary" : "outline"}
                        className="h-auto py-1.5 px-2 flex flex-col items-start gap-0.5 text-left"
                        onClick={() => sendMessage(`*${pname}(으)로 이동한다.*`)}
                      >
                        <span className="text-[11px] font-medium">{pname}</span>
                        <span className="text-[9px] text-amber-300">
                          {hereNpcs.length ? hereNpcs.map((n) => n.name).join("·") : "비어 있음"}
                        </span>
                      </Button>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="menu" className="space-y-2 mt-2">
              <div className="grid grid-cols-3 gap-1.5">
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => sendMessage("!명부함")}>
                  <Mail className="w-3 h-3 mr-1" /> 명부함
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => sendMessage("!메신저")}>
                  <MessageSquare className="w-3 h-3 mr-1" /> 메신저
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => sendMessage("!게시판")}>
                  게시판
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => sendMessage("!도움말")}>
                  도움말
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => sendMessage("!조립대")}>
                  조립대
                </Button>
                <Button size="sm" variant="destructive" className="h-7 text-[11px]" onClick={() => sendMessage("!다음날")}>
                  <Calendar className="w-3 h-3 mr-1" /> 다음날
                </Button>
              </div>
              <div className="flex gap-1 items-center">
                <input
                  value={jumpDate}
                  onChange={(e) => setJumpDate(e.target.value)}
                  placeholder="MM/DD"
                  className="w-20 bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-[11px]"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 h-7 text-[11px]"
                  onClick={() => jumpDate.trim() && sendMessage(`!이동:${jumpDate.trim()}`)}
                >
                  지정 날짜로 이동
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      )}
    </Card>
  );
}
