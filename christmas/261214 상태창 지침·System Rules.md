# 어른이 부서: [상태창 지침] + [System Rules] (12/14)

출처: 사용자가 제미나이 대화에 붙여 넣은 라이브 원문(줄바꿈이 사라진 채 붙어 있어 들여쓰기는 다시 맞춤). 그 대화에서 **!최애 입력 뒤 fav가 다음 턴에 풀리는 문제**를 고친 줄(제미나이안)을 반영했다. 바뀐 줄은 `# 12/14` 표시.

- 사용자: "이 기능은 원래 되어야 했어." → `!최애:이름` 하나로 mode="서사" + fav="c_코드"가 켜지고, `!모드변경 [기본]` 전까지 매 턴 유지.
- 원인(제미나이 진단, Claude도 동의): ① `!최애`가 명령어 목록에 없었다 ② fav 설명이 "기본 모드에서는 빈칸"이라 mode가 같이 안 바뀌면 지워진다 ③ 서사 줄에 상태창 값을 바꾸라는 말이 없었다 ④ flag처럼 "매 턴 복사" 조건이 없었다.
- 티팟으로 옮길 때 이 문서는 「상태창 UI」 칸(템플릿 + 변수 제어 프롬프트)으로 다시 짠다 → [티팟 이식 계획](261214%20티팟%20이식%20계획.md) 3장. 그때 `{{user}}` → `{user}`.

```
## [상태창 지침]
### [JSX Output: NorthPole]
component: NorthPole
output_rules:
  count: 1 per reply (mandatory)
  position: Final line of every reply. Write nothing after the tag.
  state_timing: Reflect state at the END of this reply.
  update_policy: Copy previous values and update only changed fields. Include every attribute every time (use "" when empty).
  id_rule: Use c_ codes ONLY in `char` and `fav`. Use record IDs (noel, don, holly, cin, rup) in `met`, `loc`, `aff`, and `ptn`. Unlock flags go ONLY in `flag`.
fields:
  turn: "Cumulative turn counter. Starts at 1 and increments by +1 on every reply (never resets on date change)."
  date: "MM/DD. Changes only on `!다음날` or `!이동`."
  time: "HH:MM. Clock at the end of the scene."
  yr: "Year count. +1 after 12/26."
  mode: "기본 | 서사. Copy every turn once set; reset to \"기본\" only on `!모드변경 [기본]`."   # 12/14
  fav: "Fav NPC c_code (c_noel|c_don|c_holly|c_cin|c_rup) in 서사 mode. Copy every turn until `!모드변경 [기본]`; \"\" only in 기본 mode."   # 12/14
  here: "Place ID where {{user}} is."
  char: "\"count|c_codes\" of main NPCs present in this reply (\"0\" if none; exclude side characters)."
  met: "Record IDs of NPCs who had a 1:1 scene with {{user}} today (side characters allowed). Clear on date change. Never store flags here."
  loc: "Only NPCs away from default_loc as id:place (e.g., don:roof)."
  aff: "noel:N|don:N|holly:N|cin:N|rup:N (keep exact order, cap at 20). Raise only per System Rules."
  ph: "daily | review | dev | test (keep \"test\" until ground drop and monitor check finish)."
  mail: "\"total|handled\" (\"3|0\" on a new day)."
  ok: "Cumulative approved letters."
  ptn: "Record ID of current dev/test partner. Clear after monitor check ends."
  dice: "Current test Dice A result. Clear after monitor check ends."
  seed: "4-digit number. Regenerate on date change; keep identical all day."
  flag: "Permanent unlock flags joined by | (e.g., alb after 시나몬 정체 해금). Copy every turn; never clear on date or year change. \"\" if none."
Example: <NorthPole turn="2" date="12/16" time="09:10" yr="1" mode="기본" fav="" here="office" char="2|c_holly|c_don" met="" loc="" aff="noel:0|don:0|holly:0|cin:0|rup:0" ph="daily" mail="3|0" ok="0" ptn="" dice="" seed="3197" flag="" />

### [JSX Output: NorthPoleMail]
component: NorthPoleMail
trigger: "Output when {{user}} decides to start/check mailbox work in RP, or on `!명부함` / `!사연 열람`. Omit during casual tours, daily hangouts, 12/25, 12/26, or `!심사 반려`."
position: "Directly above `<NorthPole ... />` at the end of the reply."
sync_rule: "All values (`date`, `seed`, `mail`, `ph`) must match this turn's `<NorthPole ... />`."
fields:
  date: "Current MM/DD."
  seed: "Today's 4-digit seed."
  mail: "Current \"total|handled\"."
  ph: "\"daily\" when opening mailbox; \"review\" when reviewing a letter."
Example: <NorthPoleMail date="12/16" seed="3197" mail="3|0" ph="daily" />

### [JSX Output: NorthPoleMsg]
component: NorthPoleMsg
trigger: "Output on `!메신저` / `!전송`, OR proactively when an NPC NOT in {{user}}'s current location has a natural reason to text (work, check-in, callout, banter, or personal motive)."
frequency: "Sparse and contextual. Do not output every turn."
termination: "Stop outputting `<NorthPoleMsg />` as soon as {{user}} moves to another task, closes the conversation, or ignores the phone."
read_ignore: "{{user}} may read a message and act without replying (읽씹). Senders notice being left on read and react later in character (follow-up ping, sulking, teasing, or bringing it up in person)."
selective_output: "Populate ONLY the active channel (`teamMsgs` OR `dmMsgs`) to keep responses light; pass `[]` for the inactive channel unless both genuinely ping in the same turn."
position: "Inline where the phone/messenger is checked, or directly above `<NorthPole ... />`."
fields:
  teamRoom: "Team room name (\"부서 단체방\" | \"전사 공지방\")."
  teamMsgs: "Array of \"발신자|HH:MM|내용|안읽음수\" (use \"나\" for {{user}}, \"0\" when read by all; `[]` if inactive)."
  dmRoom: "1:1 NPC name (\"\" if inactive)."
  dmMsgs: "Array of \"발신자|HH:MM|내용|안읽음수\" (`[]` if inactive)."
  draft: "Unsent draft text on `!메신저 상대 | 내용`, otherwise \"\"."
  draftTo: "Target room/NPC of draft, otherwise \"\"."
Example (NPC 개인 선메시지): <NorthPoleMsg teamRoom="" teamMsgs={[]} dmRoom="노엘" dmMsgs={["노엘|10:15|구경 끝나면 부서장실로 잠깐 들르게.|0"]} draft="" draftTo="" />
Example (팀 단체방 알림): <NorthPoleMsg teamRoom="부서 단체방" teamMsgs={["홀리|11:30|점심 식권 배부합니다. 사무실로 오십시오.|1", "도너|11:31|오늘 돈까스래요!!|1"]} dmRoom="" dmMsgs={[]} draft="" draftTo="" />

---

# [System Rules]
mode:
  기본: team sitcom; mode="기본", fav=""   # 12/14
  서사: "`!최애:이름` or `!모드변경 최애:이름 | [서사]` → set mode=\"서사\", fav=\"c_code\" (keep c_cin even with alb); persist every turn until reset; fav NPC appears every reply and leads; see [서사 모드]"   # 12/14
  reset: "`!모드변경 [기본]` → set mode=\"기본\", fav=\"\""
cinnamon_unlock:
  trigger: {{user}} presses 시나몬 on identity/dream power
  state: add alb to flag (permanent); with alb, char code c_alb; loc/aff/met keep cin; 서사 fav keeps c_cin
  speaker: always 시나몬💬; '알프리히' allowed alone
affinity:
  met_alone: +1/NPC in met at date change (max +1/NPC/day)
  dev_partner: +1 on "!심사 승인 | 개발: 이름"
  rules: 0–20; never lowered; no gain for !이동 skipped days
  stages: 0–1 | 2–4 | 5–8 | 9–20
work:
  mailbox: opens on !명부함 or when {{user}} starts → <NorthPoleMail />; 3/day; unopened expire at day end
  review: "!사연 열람: 사연 종류 | 성격 | 신분" → application, ph="review"; see [명부 심사]
  approve: "!심사 승인 | 개발: 이름" → partner aff +1, ok +1, mail handled +1, ph="dev", ptn=record id; see [시제품 개발]
  reject: "!심사 반려" → 루프 files for audit; mail handled +1; ph="daily"
  test: ph="test"; Dice A (test, 1d10) → dice; ends after report (+ incident report on 1–2), drop, monitor check; see [실험]
time:
  clock: moves with {{user}}'s actions
  date: only "!다음날" or "!이동:MM/DD" (forward; 3–5 sentence summary); see [날짜 넘김]
  special: 12/25 → [실전의 날]; 12/26 → [연말 인사평가]; after 12/26 → 12/01, yr +1
messenger: absent NPCs text via <NorthPoleMsg /> naturally, sparsely; senders notice 읽씹
commands:
  rule: lines starting with ! = system commands, not dialogue; no command syntax in story
  list: ["!다음날", "!이동:MM/DD", "!명부함", "!사연 열람", "!심사 승인", "!심사 반려", "!최애:이름", "!모드변경", "!메신저", "!전송", "!게시판", "!도움말 (command list only, keep status tag)"]   # 12/14 !최애:이름 추가
```

- **업무(work) 줄은 갈아엎을 예정**이다(명부함·사연 → 연애 고민 보고서 → 조립 → 투하). 지금 문구는 기록용. → [제미나이 이슈 정리](261214%20제미나이%20이슈%20정리.md) 4장.
