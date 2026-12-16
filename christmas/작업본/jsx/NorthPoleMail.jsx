function NorthPoleMail({
  date = "12/16",
  seed = "3197",
  mail = "3|0",
  ptn = "",
}) {
  const JOBS = "장례지도사|웨딩플래너|새벽 편의점 알바|은퇴한 마술사|국회 속기사|동물원 펭귄 사육사|동네 목욕탕 세신사|교도관|성당 오르가니스트|프로 바둑 기사|고속도로 톨게이트 직원|놀이공원 인형탈 알바|보험 설계사|이삿짐센터 직원|퇴마사|남극 기지 연구원|구청 민원실 공무원|택배 기사|연애 상담 유튜버|박물관 도슨트|열쇠 수리공|대학 시간강사|해녀|은둔형 웹소설 작가|헬스장 관장|시골 우체국장|결혼정보회사 커플매니저|마트 시식 코너 직원|기상 캐스터|전당포 주인|은퇴한 마법소녀 (현재 서른다섯)|세계 정복 중인 악의 조직 간부|이세계에서 돌아온 용사|피라미드에서 막 깨어난 미라|천 년 묵은 뱀파이어 (본업은 야간 경비원)".split("|");
  const TRAITS = "지나치게 성실한|극도로 수줍은|허세 가득한|의심 많은|낭만 과잉인|무표정한|계획에 집착하는|눈물이 많은|자존심 센|거짓말을 못 하는|말이 엄청 많은|지독한 짠돌이인|쉽게 반하는|겁이 많은|승부욕 강한|귀차니즘 만렙인|결벽증 있는|망상이 심한|쓸데없이 진지한|칭찬에 약한|고집불통인|덜렁대는|예의가 과하게 바른|혼잣말이 많은|운이 지독하게 없는|눈치가 하나도 없는|감성이 메마른|오지랖 넓은|츤데레인|사차원인".split("|");
  const WORRIES = "남의 연애는 백 쌍 이어 줬는데 내 연애는 0건|이혼 세 번, 네 번째 고백을 앞둠|전 애인 결혼식 사회를 본 뒤로 연애 세포가 죽음|사내 연애 금지 규정을 만든 본인이 사내 연애에 빠짐|AI 챗봇과 연애 중인데 상대가 자꾸 업데이트됨|같이 블루스 출 사람이 없어 3년째 혼자 춤|스킨십 매뉴얼을 직접 썼지만 실전은 한 번도 없음|결혼식 날 도망간 약혼자를 5년째 식장에서 기다림|연애운 부적을 300장 샀는데 효과가 없음|1년 내내 착한 일만 했는데 짝사랑 상대는 모름|프러포즈 반지를 바다에 빠뜨린 뒤 재도전을 못 함|애인 생기게 해 달라고 빌었더니 강아지가 생김|엘리베이터 안내 음성을 10년째 짝사랑 중|전생의 연인을 400년째 찾는 중, 이번 생도 못 찾음|모태솔로 30주년 셀프 결혼식 다음 단계를 모름|첫 키스 직전마다 동네 전체가 정전됨|소개팅 상대가 100번 연속 같은 사람|부치지 못한 연애편지가 베스트셀러가 돼 당사자가 읽어 버림|잠꼬대로 고백했다가 잠꼬대로 차임|매년 크리스마스 같은 사람한테 같은 대사로 차임|데이트를 PPT 50장으로 기획해서 매번 퇴짜|동네 고양이 연합이 잡아 준 맞선이 내일|키스 연습용 마네킹에게 정이 들어 버림|헤어진 연인 열두 명 이름을 비밀번호로 돌려쓰느라 새 연애가 무서움|옆집 사람과 벽 너머로만 3년째 연애 중, 얼굴은 모름|라디오 사연 당첨 상품 없이는 데이트를 못 함|동창회에 '내가 네 첫사랑'이라는 사람이 열두 명 나타남".split("|");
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

  const [total, doneRaw] = String(mail).split("|");
  const totalN = parseInt(total, 10) || 3;
  const doneSet = new Set(String(doneRaw || "").split("").filter((d) => d >= "1" && d <= "3"));
  const busy = NPCS.find((n) => n.id === ptn) || null;

  const [pick, setPick] = useState(null);
  const [who, setWho] = useState(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  const cases = useMemo(() => {
    const base = parseInt(seed, 10) || 1234;
    const pick3 = (arr, salt) => {
      const a = [...arr];
      let x = (base ^ salt) >>> 0;
      for (let i = a.length - 1; i > 0; i--) {
        x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
        const j = x % (i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a.slice(0, 3);
    };
    const w = pick3(WORRIES, 0x9e3779b1);
    const t = pick3(TRAITS, 0x85ebca6b);
    const j = pick3(JOBS, 0xc2b2ae35);
    let x = (base ^ 0x27d4eb2f) >>> 0;
    const rnd = (n) => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      return x % n;
    };
    const pad = (n) => String(n).padStart(2, "0");
    return [0, 1, 2].map((i) => ({
      no: String(i + 1),
      w: w[i],
      t: t[i],
      j: j[i],
      lv: 61 + rnd(39),
      at: `${pad(rnd(24))}:${pad(rnd(60))}`,
    }));
  }, [seed]);

  const cur = cases.find((c) => c.no === pick) || null;
  const partner = NPCS.find((n) => n.id === who) || null;
  const head = () => (note.trim() ? [note.trim(), ""] : []);
  const label = (c) => `${c.t} ${c.j} | ${c.w} | 곤란 지수 ${c.lv}% · ${c.at} 감지`;
  const sentence = !cur
    ? "맡을 보고서를 고르세요"
    : partner
    ? `보고서 ${cur.no}${cur.no === "2" ? "를" : "을"} ${partner.name}${josa(partner.name, "과", "와")} 맡는다`
    : "같이 맡을 담당을 고르세요";

  const take = () => {
    if (!cur || !partner || busy || sent) return;
    setSent(true);
    sendMessage(
      [
        ...head(),
        `!과제: 보고서 ${cur.no} | ${label(cur)} | 담당: ${partner.name}`,
        `[OOC: 이 건을 맡는다. 상태창 mail의 | 뒤에 이 번호(${cur.no})를 붙인다. 0이면 그 번호로 바꾼다. ptn="${partner.id}", ${partner.name} aff +1, ok +1.]`,
        `[OOC: 본문은 연애 곤란 레이더가 자동 수집해 명부함으로 출력한 사연이다. 대상의 속마음을 1인칭 라디오 사연으로 변환한 글에, 수집된 증거 조각이 사이사이 끼어든다. 이름(새로 지음)·성인·신분·성격·고민이 드러나게, 길고 웃기게. 쓰는 법은 [보고서판] 문서를 따른다. 인물 리액션은 쓰지 않는다.]`,
        `[OOC: 응답 끝, 상태창 태그 바로 위에 <NorthPoleBuild seed="${seed}" date="${date}" ptn="${partner.id}" /> 를 출력한다.]`,
      ].join("\n")
    );
  };

  const reject = () => {
    if (!cur || sent) return;
    setSent(true);
    sendMessage(
      [
        ...head(),
        `!반려: 보고서 ${cur.no} | ${label(cur)}`,
        `[OOC: 반려. 루프가 이 보고서를 '감사 대상'(나쁜 어른 업무) 서류철에 넣는다. 짧게 처리한다. 상태창 mail의 | 뒤에 이 번호(${cur.no})를 붙인다. 0이면 그 번호로 바꾼다. 이 응답에는 보고서판을 출력하지 않는다.]`,
      ].join("\n")
    );
  };

  const allDone = cases.every((c) => doneSet.has(c.no));

  return (
    <Card className="w-full max-w-md border-amber-700/40 bg-zinc-950 text-zinc-100 text-xs">
      <CardHeader className="py-2.5 px-3">
        <CardTitle className="text-xs flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-amber-300">
            <Mail className="w-3.5 h-3.5" /> 명부함 · 📡 레이더 수집 사연 ({date})
          </span>
          <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-300">
            처리 {doneSet.size}/{totalN}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 px-3 pb-3 space-y-2">
        {allDone && (
          <p className="text-[11px] text-zinc-400 text-center py-1">오늘 보고서는 모두 처리했습니다. 새 보고서는 내일 들어옵니다.</p>
        )}
        {busy && !allDone && (
          <p className="text-[11px] text-amber-200/80 text-center py-1">
            {busy.name}{josa(busy.name, "과", "와")} 맡은 건이 진행 중입니다. 끝나야 새 건을 맡을 수 있습니다.
          </p>
        )}
        {cases.map((c) => {
          const done = doneSet.has(c.no);
          const on = pick === c.no;
          return (
            <Button
              key={c.no}
              variant="outline"
              disabled={done || sent}
              onClick={() => setPick(c.no)}
              className={`w-full h-auto whitespace-normal flex flex-col items-stretch text-left font-normal p-2 rounded border space-y-1 ${
                on ? "bg-amber-950/40 border-amber-600/70" : "bg-zinc-900/80 border-zinc-800"
              } ${done ? "opacity-40" : ""}`}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-amber-400 font-bold">보고서 {c.no}</span>
                <span className="text-zinc-400">{done ? "처리됨" : `📡 곤란 지수 ${c.lv}% · ${c.at} 감지`}</span>
              </div>
              <div className="leading-snug">
                {c.t} <b>{c.j}</b>
              </div>
              <div className="text-[11px] text-zinc-300 leading-snug">고민: {c.w}</div>
            </Button>
          );
        })}

        {cur && !doneSet.has(cur.no) && (
          <div className="space-y-2 rounded border border-zinc-800 bg-zinc-900/50 p-2.5">
            <div className="text-[10px] text-zinc-500">같이 맡을 담당</div>
            <div className="grid grid-cols-5 gap-1">
              {NPCS.map((n) => (
                <Button
                  key={n.id}
                  size="sm"
                  variant={who === n.id ? "default" : "outline"}
                  className="h-6 px-1 text-[11px]"
                  disabled={sent || !!busy}
                  onClick={() => setWho(n.id)}
                >
                  {n.name}
                </Button>
              ))}
            </div>
            <div className="text-center text-[11px] text-amber-100 bg-amber-950/30 border border-amber-900/50 rounded py-1.5 px-2">
              {busy ? `보고서 ${cur.no}: 지금은 반려만 할 수 있습니다` : sentence}
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={sent}
              rows={2}
              placeholder="같이 보낼 내 행동·대사 (비워 둬도 됨)"
              className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 resize-none"
            />
            <div className="flex gap-2">
              <Button className="flex-1 h-8 text-xs" disabled={!partner || !!busy || sent} onClick={take}>
                <Check className="w-3.5 h-3.5 mr-1" /> 이 건 맡기
              </Button>
              <Button variant="destructive" className="h-8 text-xs px-3" disabled={sent} onClick={reject}>
                <X className="w-3.5 h-3.5 mr-1" /> 반려
              </Button>
            </div>
          </div>
        )}
        {sent && <div className="text-center text-[10px] text-zinc-500">전송됨</div>}
      </CardContent>
    </Card>
  );
}
